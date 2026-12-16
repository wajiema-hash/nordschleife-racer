export function calculateSteeringAngle({
  input,
  steeringLock,
  speed,
  maxLateralG,
  surfaceGrip = 1,
  wheelbase = 2.7,
  direction = 1,
  toe = 0
}) {
  const values = [input, steeringLock, speed, maxLateralG, surfaceGrip, wheelbase, direction, toe];
  if (!values.every(Number.isFinite) || steeringLock < 0 || speed < 0 ||
      maxLateralG <= 0 || surfaceGrip <= 0 || wheelbase <= 0) {
    throw new RangeError('Steering requires finite values and positive grip, wheelbase, and lateral capacity.');
  }

  const safeLateralAcceleration = maxLateralG * 9.81 * surfaceGrip * 0.92;
  const speedLimitedAngle = Math.atan(safeLateralAcceleration * wheelbase / Math.max(speed ** 2, 1));
  const speedSensitiveLock = Math.min(steeringLock, speedLimitedAngle);
  return Math.max(-1, Math.min(1, input)) * speedSensitiveLock *
    direction * (1 + toe * 0.4);
}
