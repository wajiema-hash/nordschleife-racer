const differentialTypes = new Set(['open', 'clutch-lsd', 'torsen', 'welded']);

export function calculateDrivetrainSplit(layout) {
  const splits = {
    rwd: { front: 0, rear: 1 },
    fwd: { front: 1, rear: 0 },
    awd: { front: 0.5, rear: 0.5 },
    'awd-rear': { front: 0.4, rear: 0.6 },
    'awd-front-60': { front: 0.6, rear: 0.4 },
    'awd-rear-70': { front: 0.3, rear: 0.7 },
    'awd-front-70': { front: 0.7, rear: 0.3 },
    'awd-rear-80': { front: 0.2, rear: 0.8 },
    'awd-front-80': { front: 0.8, rear: 0.2 },
    'awd-rear-90': { front: 0.1, rear: 0.9 },
    'awd-front-90': { front: 0.9, rear: 0.1 }
  };
  const split = splits[layout];
  if (!split) throw new RangeError('Drivetrain layout must be RWD, FWD, or a supported AWD torque split.');
  return split;
}

export function calculatePowerLimitedDriveForce({
  powerHp,
  speed,
  requestedForce,
  tireForceLimit,
  drivetrainEfficiency = 0.86
}) {
  const values = [powerHp, speed, requestedForce, tireForceLimit, drivetrainEfficiency];
  if (!values.every(Number.isFinite) || powerHp < 0 || speed < 0 || requestedForce < 0 ||
      tireForceLimit < 0 || drivetrainEfficiency < 0 || drivetrainEfficiency > 1) {
    throw new RangeError('Drive force requires finite, non-negative power, speed, and force values.');
  }
  const powerLimitedForce = powerHp * 745.7 * drivetrainEfficiency / Math.max(speed, 5);
  return Math.min(requestedForce, tireForceLimit, powerLimitedForce);
}

function allocateOpenDifferential(demand, capacities) {
  const perWheelDemand = demand / 2;
  return capacities.map((capacity) => Math.min(perWheelDemand, capacity));
}

function allocateLimitedSlipDifferential(demand, capacities, torqueBiasRatio) {
  const lowIndex = capacities[0] <= capacities[1] ? 0 : 1;
  const highIndex = 1 - lowIndex;
  const lowCapacity = capacities[lowIndex];
  const highCapacity = capacities[highIndex];
  const total = Math.min(demand, lowCapacity + highCapacity, lowCapacity * (1 + torqueBiasRatio));
  let lowForce = Math.min(lowCapacity, total / (1 + torqueBiasRatio));
  let highForce = Math.min(highCapacity, total - lowForce);
  if (lowForce + highForce < total) {
    lowForce += Math.min(lowCapacity - lowForce, total - lowForce - highForce);
  }
  const forces = [0, 0];
  forces[lowIndex] = lowForce;
  forces[highIndex] = highForce;
  return forces;
}

export function calculateAxleForces({
  axle,
  lateralVelocity,
  forwardSpeed,
  yawRate,
  axlePosition,
  trackWidth,
  axleForceLimit,
  corneringStiffness,
  steeringAngle = 0,
  diffType = 'open',
  diffLock = 0,
  driveDemand = 0,
  handbrakeGrip = 1
}) {
  const values = [
    lateralVelocity, forwardSpeed, yawRate, axlePosition, trackWidth,
    axleForceLimit, corneringStiffness, steeringAngle, diffLock, driveDemand, handbrakeGrip
  ];
  if (!values.every(Number.isFinite) || !['front', 'rear'].includes(axle) ||
      !differentialTypes.has(diffType) || forwardSpeed < 0 || axlePosition < 0 ||
      trackWidth <= 0 || axleForceLimit < 0 || corneringStiffness < 0 ||
      driveDemand < 0 || handbrakeGrip < 0 || handbrakeGrip > 1) {
    throw new RangeError('Axle forces require a valid axle, differential, and finite tire and geometry limits.');
  }

  const lockSetting = Math.max(0, Math.min(1, diffLock / 100));
  const coupling = diffType === 'open' ? 0
    : diffType === 'welded' ? 1
      : diffType === 'torsen' ? 0.2 + lockSetting * 0.8
        : lockSetting;
  const halfTrack = trackWidth / 2;
  const lateralAcceleration = Math.abs(forwardSpeed * yawRate);
  const loadTransfer = Math.min(0.28, lateralAcceleration / 9.81 * 0.14);
  const outerSide = yawRate >= 0 ? 1 : -1;
  const wheelLoadShares = [-1, 1].map((side) =>
    0.5 + (side === outerSide ? loadTransfer : -loadTransfer)
  );
  const normalizedShares = wheelLoadShares.map((share) => share ** 0.9);
  const shareTotal = normalizedShares[0] + normalizedShares[1];
  const wheelLimits = normalizedShares.map((share) =>
    axleForceLimit * handbrakeGrip * share / shareTotal
  );

  const localLateralVelocity = axle === 'front'
    ? lateralVelocity + axlePosition * yawRate
    : lateralVelocity - axlePosition * yawRate;
  const slipAngle = (axle === 'front' ? steeringAngle : 0) -
    Math.atan2(localLateralVelocity, Math.max(forwardSpeed, 1));
  const corneringDemand = Math.min(1, Math.abs(localLateralVelocity) / Math.max(forwardSpeed, 3));
  const powerDemand = axleForceLimit > 0 ? Math.min(1, driveDemand / axleForceLimit) : 0;
  const scrubCoefficient = diffType === 'welded' ? 0.14
    : diffType === 'clutch-lsd' ? 0.045
      : diffType === 'torsen' ? 0.025
        : 0;
  const lateralGrip = 1 - Math.min(0.18, scrubCoefficient * coupling * corneringDemand * powerDemand);
  const wheels = [-1, 1].map((side, index) => {
    const wheelLimit = wheelLimits[index];
    const localForwardSpeed = Math.max(0.1, forwardSpeed - side * yawRate * halfTrack);
    const lateralRequest = slipAngle * corneringStiffness * normalizedShares[index] / shareTotal;
    const lateralForce = Math.max(
      -wheelLimit * lateralGrip,
      Math.min(wheelLimit * lateralGrip, lateralRequest)
    );
    const driveCapacity = Math.sqrt(Math.max(0, wheelLimit ** 2 - lateralForce ** 2));
    return { side, localForwardSpeed, wheelLimit, lateralForce, driveCapacity, longitudinalForce: 0 };
  });

  const wheelCapacities = wheels.map(({ driveCapacity }) => driveCapacity);
  const boundedDemand = Math.min(driveDemand, wheelCapacities[0] + wheelCapacities[1]);
  let wheelDriveForces;
  if (diffType === 'open') {
    wheelDriveForces = allocateOpenDifferential(boundedDemand, wheelCapacities);
  } else {
    const torqueBiasRatio = diffType === 'welded' ? 100
      : diffType === 'torsen' ? 1 + coupling * 3.5
        : 1 + coupling * 2.5;
    wheelDriveForces = allocateLimitedSlipDifferential(boundedDemand, wheelCapacities, torqueBiasRatio);
  }

  let lateralForce = 0;
  let longitudinalForce = 0;
  for (const [index, wheel] of wheels.entries()) {
    wheel.longitudinalForce = wheelDriveForces[index];
    lateralForce += wheel.lateralForce;
    longitudinalForce += wheel.longitudinalForce;
  }

  const wheelSpeedCoupling = diffType === 'open' ? 0 : coupling;
  return {
    lateralForce,
    longitudinalForce,
    differentialYawMoment: 0,
    wheelSpeedDifference: Math.abs(yawRate) * trackWidth * (1 - wheelSpeedCoupling),
    lateralGrip,
    wheels
  };
}

export function calculateSteeringAngle({
  input,
  steeringLock,
  speed,
  maxLateralG,
  wheelbase = 2.7,
  direction = 1,
  toe = 0,
  speedSensitivity = 1.8
}) {
  const values = [input, steeringLock, speed, maxLateralG, wheelbase, direction, toe, speedSensitivity];
  if (!values.every(Number.isFinite) || steeringLock < 0 || speed < 0 ||
      maxLateralG <= 0 || wheelbase <= 0 || speedSensitivity <= 0) {
    throw new RangeError('Steering requires finite values and positive wheelbase and lateral capacity.');
  }

  const maximumLateralAcceleration = maxLateralG * 9.81 * speedSensitivity;
  const speedLimitedAngle = Math.atan(maximumLateralAcceleration * wheelbase / Math.max(speed ** 2, 1));
  const speedSensitiveLock = Math.min(steeringLock, speedLimitedAngle);
  const toeAdjustedInput = Math.max(-1, Math.min(1, input)) * (1 + toe * 0.4);
  return Math.max(-1, Math.min(1, toeAdjustedInput)) * speedSensitiveLock * direction;
}

export function calculateSurfaceGrip(lateralOffset, roadHalfWidth = 9.25) {
  if (!Number.isFinite(lateralOffset) || !Number.isFinite(roadHalfWidth) || roadHalfWidth <= 0) {
    throw new RangeError('Surface grip requires a finite offset and positive road half-width.');
  }
  const transition = Math.max(0, Math.min(1, (Math.abs(lateralOffset) - (roadHalfWidth - 0.75)) / 4.5));
  const smoothTransition = transition ** 2 * (3 - 2 * transition);
  return 1 - smoothTransition * 0.45;
}
