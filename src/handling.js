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
