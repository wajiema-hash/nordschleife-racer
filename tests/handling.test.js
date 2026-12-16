import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSteeringAngle } from '../src/handling.js';

const steering = (overrides = {}) => calculateSteeringAngle({
  input: 1,
  steeringLock: 0.56,
  speed: 0,
  maxLateralG: 1.35,
  ...overrides
});

test('steering lock scales down smoothly with speed to stay within available tire grip', () => {
  const slow = steering({ speed: 5 });
  const medium = steering({ speed: 20 });
  const fast = steering({ speed: 40 });
  assert.ok(slow > medium && medium > fast);
  assert.ok(fast > 0);

  for (const speed of [5, 20, 40]) {
    const angle = steering({ speed });
    const lateralAcceleration = speed ** 2 * Math.tan(angle) / 2.7;
    assert.ok(lateralAcceleration <= 1.35 * 9.81 * 0.92 + 1e-8);
  }
});

test('steering input, reverse direction, and tire grip affect the wheel angle predictably', () => {
  assert.equal(steering({ input: 0 }), 0);
  assert.ok(steering({ input: 0.5 }) > 0);
  assert.ok(steering({ direction: -1 }) < 0);
  assert.ok(steering({ speed: 20, surfaceGrip: 0.5 }) < steering({ speed: 20 }));
});

test('invalid steering physics values are rejected', () => {
  assert.throws(() => steering({ speed: -1 }), RangeError);
  assert.throws(() => steering({ wheelbase: 0 }), RangeError);
});
