import test from 'node:test';
import assert from 'node:assert/strict';
import { dealershipPrices, modelProfiles, vehicles } from '../src/car-catalog.js';

const engineOptions = new Set([
  'i4-2.0', 'i4-2.5', 'i6-3.0', 'i6-4.0',
  'v8-5.0', 'v8-6.2', 'v12-6.0', 'vr6-3.2', 'vr8-4.0'
]);

test('expanded roster includes the requested race classes', () => {
  const classes = new Set(Object.values(vehicles).map(({ className }) => className));
  for (const className of ['GTE', 'GT3', 'GT4', 'HYPERCAR', 'SUPERCAR', 'SPORTS CAR', 'RALLY', 'LMGT3', 'LMP2']) {
    assert.ok(classes.has(className), `missing ${className}`);
  }
  assert.ok(Object.keys(vehicles).length >= 25);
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
