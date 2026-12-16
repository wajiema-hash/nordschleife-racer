import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSteeringAngle, calculateSurfaceGrip } from '../src/handling.js';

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

test('invalid steering physics values are rejected', () => {
  assert.throws(() => steering({ speed: -1 }), RangeError);
  assert.throws(() => steering({ wheelbase: 0 }), RangeError);
  assert.throws(() => calculateSurfaceGrip(Number.NaN), RangeError);
});
