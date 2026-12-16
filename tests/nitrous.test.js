import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOS_CAPACITY_SECONDS,
  NOS_KIT_COST,
  consumeNos,
  normalizeNos,
  nosRefillCost
} from '../src/nitrous.js';

test('legacy cars remain unequipped while invalid installed charge is normalized', () => {
  assert.deepEqual(normalizeNos(undefined, undefined), { nosInstalled: false, nosCharge: 0 });
  assert.deepEqual(normalizeNos(true, 99), { nosInstalled: true, nosCharge: NOS_CAPACITY_SECONDS });
  assert.deepEqual(normalizeNos(true, Number.NaN), { nosInstalled: true, nosCharge: 0 });
  assert.equal(NOS_KIT_COST, 4500);
});

test('NOS only consumes charge while activated under throttle', () => {
  const car = { nosInstalled: true, nosCharge: 4 };
  assert.deepEqual(consumeNos(car, { dt: 1.5, throttle: 1, activated: true }), {
    active: true,
    nosCharge: 2.5
  });
  assert.deepEqual(consumeNos(car, { dt: 1.5, throttle: 0, activated: true }), {
    active: false,
    nosCharge: 4
  });
  assert.deepEqual(consumeNos({ nosInstalled: false, nosCharge: 4 }, { dt: 1, throttle: 1, activated: true }), {
    active: false,
    nosCharge: 0
  });
});

test('NOS refill pricing decreases with remaining charge', () => {
  assert.equal(nosRefillCost(0), 600);
  assert.equal(nosRefillCost(3), 300);
  assert.equal(nosRefillCost(NOS_CAPACITY_SECONDS), 0);
});

test('larger nitrous kits use their own bottle capacity and refill fraction', () => {
  const capacitySeconds = 10;
  assert.deepEqual(normalizeNos(true, 12, capacitySeconds), {
    nosInstalled: true,
    nosCharge: capacitySeconds
  });
  assert.equal(nosRefillCost(5, capacitySeconds), 300);
  assert.deepEqual(consumeNos(
    { nosInstalled: true, nosCharge: capacitySeconds },
    { dt: 2, throttle: 1, activated: true, capacitySeconds }
  ), { active: true, nosCharge: 8 });
});
