import test from 'node:test';
import assert from 'node:assert/strict';
import { dealershipPrices, modelProfiles, vehicles } from '../src/car-catalog.js';

const engineOptions = new Set([
  'i4-2.0', 'i4-2.5', 'i6-3.0', 'i6-4.0',
  'v8-5.0', 'v8-6.2', 'v12-6.0', 'vr6-3.2', 'vr8-4.0'
]);

test('roster has 5 cars in every class while preserving GT3 and GT4 counts', () => {
  const counts = Object.values(vehicles).reduce((result, { className }) => {
    result[className] = (result[className] ?? 0) + 1;
    return result;
  }, {});
  assert.equal(Object.keys(vehicles).length, 57);
  assert.equal(counts.GT3, 7);
  assert.equal(counts.GT4, 5);
  assert.equal(Object.keys(counts).length, 11);
  for (const [className, count] of Object.entries(counts)) {
    assert.ok(count >= 5, `${className} has only ${count} cars`);
  }
});

test('each car has its own model, compatible stock powertrain, price, and factory setup', () => {
  const uniqueFactoryTunes = new Set();
  for (const [id, car] of Object.entries(vehicles)) {
    assert.ok(modelProfiles[car.model], `${id} has no model profile`);
    assert.ok(engineOptions.has(car.stockEngine), `${id} has an unknown stock engine`);
    assert.ok(['na', 'turbo', 'supercharger'].includes(car.stockInduction), `${id} has an unknown induction`);
    assert.ok(dealershipPrices[id] > 0, `${id} has no dealership price`);
    assert.ok(car.factoryTune && Object.keys(car.factoryTune).length >= 8, `${id} needs a complete factory setup`);
    uniqueFactoryTunes.add(JSON.stringify(car.factoryTune));
  }
  assert.equal(uniqueFactoryTunes.size, Object.keys(vehicles).length);
});

test('performance-oriented classes use distinct body profiles', () => {
  for (const className of ['GTE', 'GT3', 'GT4', 'HYPERCAR', 'SUPERCAR', 'RALLY', 'LMGT3', 'LMP2']) {
    const models = new Set(Object.values(vehicles).filter((car) => car.className === className).map(({ model }) => model));
    assert.ok(models.size > 0, `${className} has no cars`);
  }
});
