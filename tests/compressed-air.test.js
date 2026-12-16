import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compressedAirRefillCost,
  consumeCompressedAir,
  normalizeCompressedAir
} from '../src/compressed-air.js';

test('compressed-air bottle charge is bounded by the installed bottle size', () => {
  assert.deepEqual(normalizeCompressedAir(false, 8, 8), { airCharge: 0 });
  assert.deepEqual(normalizeCompressedAir(true, 12, 8), { airCharge: 8 });
  assert.deepEqual(normalizeCompressedAir(true, Number.NaN, 8), { airCharge: 0 });
});

test('compressed-air boost only consumes a charged bottle under throttle while activated', () => {
  const bottle = { airCharge: 5 };
  assert.deepEqual(consumeCompressedAir(bottle, {
    dt: 1.5, throttle: 1, activated: true, installed: true, capacitySeconds: 8
  }), { active: true, airCharge: 3.5 });
  assert.deepEqual(consumeCompressedAir(bottle, {
    dt: 1.5, throttle: 0, activated: true, installed: true, capacitySeconds: 8
  }), { active: false, airCharge: 5 });
  assert.deepEqual(consumeCompressedAir(bottle, {
    dt: 1.5, throttle: 1, activated: true, installed: false, capacitySeconds: 8
  }), { active: false, airCharge: 0 });
});

test('larger compressed-air bottles use their own proportional refill pricing', () => {
  assert.equal(compressedAirRefillCost(0, 8, 900), 900);
  assert.equal(compressedAirRefillCost(4, 8, 900), 450);
  assert.equal(compressedAirRefillCost(8, 8, 900), 0);
  assert.throws(() => normalizeCompressedAir(true, 0, 0), RangeError);
});
