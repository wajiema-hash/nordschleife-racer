import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRearAxleForces,
  calculateSteeringAngle,
  calculateSurfaceGrip
} from '../src/handling.js';

const steering = (overrides = {}) => calculateSteeringAngle({
  input: 1,
  steeringLock: 0.56,
  speed: 0,
  maxLateralG: 1.35,
  ...overrides
});

test('steering lock scales down smoothly with speed while retaining front tire authority', () => {
  const slow = steering({ speed: 5 });
  const medium = steering({ speed: 20 });
  const fast = steering({ speed: 40 });
  assert.ok(slow > medium && medium > fast);
  assert.ok(fast > 0);
  assert.ok(steering({ speed: 30 }) > 0.06, 'high-speed full input should reach the tire-force limit');

  assert.ok(fast > Math.atan(1.35 * 9.81 * 2.7 / 40 ** 2));
});

test('steering input and reverse direction affect wheel angle predictably', () => {
  assert.equal(steering({ input: 0 }), 0);
  assert.ok(steering({ input: 0.5 }) > 0);
  assert.ok(steering({ direction: -1 }) < 0);
});

test('off-track tire grip fades progressively without removing steering authority', () => {
  const roadGrip = calculateSurfaceGrip(0);
  const edgeGrip = calculateSurfaceGrip(9.25);
  const offTrackGrip = calculateSurfaceGrip(15);
  assert.equal(roadGrip, 1);
  assert.ok(edgeGrip < roadGrip && edgeGrip > offTrackGrip);
  assert.ok(offTrackGrip >= 0.55);
  assert.ok(steering({ speed: 25 }) > 0, 'steering remains available off the road');
});

test('open rear differential allows different wheel speeds without scrub forces', () => {
  const result = calculateRearAxleForces({
    lateralVelocity: 0.5,
    forwardSpeed: 18,
    yawRate: 0.3,
    rearAxle: 1.52,
    trackWidth: 1.6,
    rearForceLimit: 5000,
    corneringStiffness: 5000 / 0.12,
    diffLock: 0,
    driveDemand: 0
  });
  assert.ok(result.wheelSpeedDifference > 0);
  assert.notEqual(result.wheels[0].localForwardSpeed, result.wheels[1].localForwardSpeed);
  assert.equal(result.longitudinalForce, 0);
  assert.equal(result.differentialYawMoment, 0);
});

test('locked rear differential couples wheel speeds and shares drive across tire limits', () => {
  const setup = {
    lateralVelocity: 1.5,
    forwardSpeed: 18,
    yawRate: 0.3,
    rearAxle: 1.52,
    trackWidth: 1.6,
    rearForceLimit: 5000,
    corneringStiffness: 5000 / 0.12,
    driveDemand: 9000
  };
  const open = calculateRearAxleForces({ ...setup, diffLock: 0 });
  const locked = calculateRearAxleForces({ ...setup, diffLock: 100 });
  assert.equal(locked.wheelSpeedDifference, 0);
  assert.ok(Math.abs(locked.differentialYawMoment) > 0);
  assert.ok(locked.longitudinalForce > open.longitudinalForce);
  assert.ok(Math.abs(locked.lateralForce) < Math.abs(open.lateralForce));
  for (const wheel of locked.wheels) {
    assert.ok(
      wheel.longitudinalForce ** 2 + wheel.lateralForce ** 2 <= wheel.wheelLimit ** 2 + 1e-6,
      'each tire must stay within its combined-force limit'
    );
  }
});

test('invalid steering physics values are rejected', () => {
  assert.throws(() => steering({ speed: -1 }), RangeError);
  assert.throws(() => steering({ wheelbase: 0 }), RangeError);
  assert.throws(() => calculateSurfaceGrip(Number.NaN), RangeError);
  assert.throws(() => calculateRearAxleForces({
    lateralVelocity: 0,
    forwardSpeed: 10,
    yawRate: 0,
    rearAxle: 1.5,
    trackWidth: 0,
    rearForceLimit: 3000,
    corneringStiffness: 20000,
    diffLock: 50,
    driveDemand: 0
  }), RangeError);
});
