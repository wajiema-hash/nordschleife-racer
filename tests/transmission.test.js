import test from 'node:test';
import assert from 'node:assert/strict';
import { createTransmission, gearSpeedLimit, gearboxTypes } from '../src/transmission.js';

test('gearbox catalog includes 4–8 speed automatics and manuals, CVT, and 6–8 speed DCTs', () => {
  assert.deepEqual(Object.keys(gearboxTypes), [
    'automatic-4', 'automatic-5', 'automatic-6', 'automatic-7', 'automatic-8',
    'manual-4', 'manual-5', 'manual-6', 'manual-7', 'manual-8',
    'cvt', 'dct-6', 'dct-7', 'dct-8'
  ]);
  for (const [id, gearbox] of Object.entries(gearboxTypes)) {
    assert.equal(gearbox.ratios.length, gearbox.gears, `${id} ratio count matches gear count`);
    assert.ok(gearbox.ratios.every((ratio) => ratio > 0), `${id} ratios are positive`);
  }
});

test('saved ratios are normalized to the selected gearbox and clamped safely', () => {
  assert.deepEqual(createTransmission('manual-4', [5, 2.1, 1.5, 0.7]), {
    type: 'manual-4',
    ratios: [4.5, 2.1, 1.5, 0.7]
  });
  assert.deepEqual(createTransmission('cvt', [0.1, 2]), {
    type: 'cvt',
    ratios: [0.4]
  });
  assert.equal(createTransmission('invalid').type, 'automatic-6');
});

test('gear ratios constrain per-gear top speed while CVT uses its full range', () => {
  const manual = createTransmission('manual-4');
  assert.ok(gearSpeedLimit(100, manual, 1) < gearSpeedLimit(100, manual, 4));
  assert.equal(gearSpeedLimit(100, createTransmission('cvt'), 1), 100);
});
