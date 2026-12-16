export function calculateSteeringAngle({
  input,
  steeringLock,
  speed,
  maxLateralG,
  wheelbase = 2.7,
  direction = 1,
  toe = 0
}) {
  const values = [input, steeringLock, speed, maxLateralG, wheelbase, direction, toe];
  if (!values.every(Number.isFinite) || steeringLock < 0 || speed < 0 ||
      maxLateralG <= 0 || wheelbase <= 0) {
    throw new RangeError('Steering requires finite values and positive wheelbase and lateral capacity.');
  }

  const maximumLateralAcceleration = maxLateralG * 9.81 * 1.8;
  const speedLimitedAngle = Math.atan(maximumLateralAcceleration * wheelbase / Math.max(speed ** 2, 1));
  const speedSensitiveLock = Math.min(steeringLock, speedLimitedAngle);
  return Math.max(-1, Math.min(1, input)) * speedSensitiveLock *
    direction * (1 + toe * 0.4);
}

export function calculateSurfaceGrip(lateralOffset) {
  if (!Number.isFinite(lateralOffset)) {
    throw new RangeError('Surface grip requires a finite lateral offset.');
  }
  const transition = Math.max(0, Math.min(1, (Math.abs(lateralOffset) - 8.5) / 4.5));
  const smoothTransition = transition ** 2 * (3 - 2 * transition);
  return 1 - smoothTransition * 0.45;
}

export function calculateRearAxleForces({
  lateralVelocity,
  forwardSpeed,
  yawRate,
  rearAxle,
  trackWidth,
  rearForceLimit,
  corneringStiffness,
  diffLock,
  driveDemand,
  handbrakeGrip = 1
}) {
  const values = [
    lateralVelocity, forwardSpeed, yawRate, rearAxle, trackWidth,
    rearForceLimit, corneringStiffness, diffLock, driveDemand, handbrakeGrip
  ];
  if (!values.every(Number.isFinite) || forwardSpeed < 0 || rearAxle < 0 ||
      trackWidth <= 0 || rearForceLimit < 0 || corneringStiffness < 0 ||
      driveDemand < 0 || handbrakeGrip < 0 || handbrakeGrip > 1) {
    throw new RangeError('Rear axle forces require finite values and valid tire and geometry limits.');
  }

  const lock = Math.max(0, Math.min(1, diffLock / 100));
  const halfTrack = trackWidth / 2;
  // Approximate rear load transfer at 20% of lateral acceleration, capped at 30%.
  const loadTransfer = Math.min(0.3, Math.abs(forwardSpeed * yawRate) / 9.81 * 0.2);
  const outerSide = yawRate >= 0 ? -1 : 1;
  const wheelLoadShares = [-1, 1].map((side) =>
    0.5 + (side === outerSide ? loadTransfer : -loadTransfer)
  );
  const loadAdjustedShares = wheelLoadShares.map((share) => share ** 0.9);
  const shareTotal = loadAdjustedShares[0] + loadAdjustedShares[1];
  const wheelLimits = loadAdjustedShares.map((share) =>
    rearForceLimit * handbrakeGrip * share / shareTotal
  );

  const wheels = [-1, 1].map((side, index) => {
    const localForwardSpeed = Math.max(1, forwardSpeed - side * yawRate * halfTrack);
    const slipAngle = -Math.atan2(lateralVelocity - rearAxle * yawRate, localForwardSpeed);
    const lateralRequest = Math.max(
      -wheelLimits[index],
      Math.min(wheelLimits[index], slipAngle * corneringStiffness)
    );
    const speedMismatch = lock * (forwardSpeed - localForwardSpeed);
    const scrubRequest = speedMismatch / Math.max(forwardSpeed, 5) * corneringStiffness;
    const scrubForce = Math.max(-wheelLimits[index], Math.min(wheelLimits[index], scrubRequest));
    return {
      side,
      localForwardSpeed,
      wheelLimit: wheelLimits[index],
      lateralRequest,
      scrubForce
    };
  });

  const openDriveLimit = 2 * Math.min(wheels[0].wheelLimit, wheels[1].wheelLimit);
  const lockedDriveLimit = wheels[0].wheelLimit + wheels[1].wheelLimit;
  const lockedLeftShare = lockedDriveLimit > 0
    ? wheels[0].wheelLimit / lockedDriveLimit
    : 0.5;
  const leftDriveShare = 0.5 + (lockedLeftShare - 0.5) * lock;
  const rightDriveShare = 1 - leftDriveShare;
  const driveForce = Math.min(
    driveDemand,
    openDriveLimit + (lockedDriveLimit - openDriveLimit) * lock
  );

  let lateralForce = 0;
  let longitudinalForce = 0;
  let differentialYawMoment = 0;
  for (const [index, wheel] of wheels.entries()) {
    const driveShare = index === 0 ? leftDriveShare : rightDriveShare;
    const longitudinal = Math.max(
      -wheel.wheelLimit,
      Math.min(wheel.wheelLimit, wheel.scrubForce + driveForce * driveShare)
    );
    const lateralLimit = Math.sqrt(Math.max(0, wheel.wheelLimit ** 2 - longitudinal ** 2));
    const lateral = Math.max(-lateralLimit, Math.min(lateralLimit, wheel.lateralRequest));
    wheel.longitudinalForce = longitudinal;
    wheel.lateralForce = lateral;
    lateralForce += lateral;
    longitudinalForce += longitudinal;
    differentialYawMoment -= wheel.side * longitudinal * halfTrack;
  }

  return {
    lateralForce,
    longitudinalForce,
    differentialYawMoment,
    wheelSpeedDifference: Math.abs(yawRate) * trackWidth * (1 - lock),
    wheels
  };
}
