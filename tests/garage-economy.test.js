import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateResaleValue } from '../src/garage-economy.js';

test('repairing a junkyard car can create a resale profit without inflating new-car value', () => {
  const vehicle = { price: 32000 };
  const stockEngine = { id: 'stock', cost: 8000 };
  const stockKit = { id: 'na', cost: 0 };
  const salvage = {
    id: 'coupe',
    condition: 51,
    engine: 'stock',
    inductionKit: 'na'
  };
  const damagedValue = calculateResaleValue(salvage, vehicle, 32000, stockEngine, stockKit, 'stock', 'na');
  const repairedValue = calculateResaleValue(
    { ...salvage, condition: 100 }, vehicle, 32000, stockEngine, stockKit, 'stock', 'na'
  );
  assert.ok(repairedValue > damagedValue);
  assert.ok(repairedValue < vehicle.price);
  assert.ok(repairedValue > 12500 + (100 - salvage.condition) * 130);
});

test('installed upgrade value is partially reflected in the sale offer', () => {
  const car = { id: 'coupe', condition: 80, engine: 'upgrade', inductionKit: 'turbo' };
  const base = calculateResaleValue(
    { ...car, engine: 'stock', inductionKit: 'na' },
    { price: 50000 }, 50000, { id: 'stock', cost: 0 }, { id: 'na', cost: 0 }, 'stock', 'na'
  );
  const upgraded = calculateResaleValue(
    car, { price: 50000 }, 50000, { id: 'upgrade', cost: 10000 }, { id: 'turbo', cost: 8000 }, 'stock', 'na'
  );
  assert.ok(upgraded > base);
  assert.throws(() => calculateResaleValue(null, {}, 1, {}, {}, '', ''), RangeError);
});
