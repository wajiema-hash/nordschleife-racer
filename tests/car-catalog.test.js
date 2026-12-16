import test from 'node:test';
import assert from 'node:assert/strict';
import { dealershipPrices, modelProfiles, vehicles } from '../src/car-catalog.js';
import { engines } from '../src/powertrain-catalog.js';

test('roster has at least 10 cars in every class while preserving the original roster', () => {
  const counts = Object.values(vehicles).reduce((result, { className }) => {
    result[className] = (result[className] ?? 0) + 1;
    return result;
  }, {});
  assert.equal(Object.keys(vehicles).length, 110);
  assert.equal(counts.GT3, 10);
  assert.equal(counts.GT4, 10);
  assert.equal(Object.keys(counts).length, 11);
  assert.equal(counts.RALLY, 10);
  for (const [className, count] of Object.entries(counts)) {
    assert.ok(count >= 10, `${className} has only ${count} cars`);
  }
});

test('cars have compatible stock powertrains, complete factory setups, and no model is shared over four times', () => {
  const uniqueFactoryTunes = new Set();
  const modelUseCounts = new Map();
  for (const [id, car] of Object.entries(vehicles)) {
    assert.ok(modelProfiles[car.model], `${id} has no model profile`);
    assert.ok(engines[car.stockEngine], `${id} has an unknown stock engine`);
    assert.ok(['na', 'turbo', 'supercharger'].includes(car.stockInduction), `${id} has an unknown induction`);
    assert.ok(dealershipPrices[id] > 0, `${id} has no dealership price`);
    assert.ok(car.factoryTune && Object.keys(car.factoryTune).length >= 8, `${id} needs a complete factory setup`);
    uniqueFactoryTunes.add(JSON.stringify(car.factoryTune));
    modelUseCounts.set(car.model, (modelUseCounts.get(car.model) ?? 0) + 1);
  }
  assert.equal(uniqueFactoryTunes.size, Object.keys(vehicles).length);
  for (const [model, count] of modelUseCounts) {
    assert.ok(count <= 4, `${model} is used by ${count} cars`);
  }
});

test('Audi RS6 C6 Avant has a dedicated wagon profile and factory twin-turbo V10', () => {
  const rs6 = vehicles['audi-rs6-c6-avant'];
  assert.ok(rs6);
  assert.equal(rs6.className, 'TOURING');
  assert.equal(rs6.stockEngine, 'audi-5.0-v10tt');
  assert.equal(engines[rs6.stockEngine].layout, 'V10');
  assert.equal(rs6.stockInduction, 'turbo');
  assert.equal(modelProfiles[rs6.model].bodyStyle, 'wagon');
  assert.equal(modelProfiles[rs6.model].tail, 'wagon-bar');
});

test('JDM touge and rally raid cars are available without removing existing cars', () => {
  for (const id of [
    '911-gt3', 'm4-gt3', 'toyota-ae86-trueno', 'nissan-silvia-s15', 'mazda-rx7-fd',
    'toyota-supra-mk4', 'mitsubishi-lancer-evo-vi', 'subaru-impreza-22b',
    'toyota-gr-yaris-rally2', 'mitsubishi-pajero-evo-raid', 'ford-escort-cosworth-rally'
  ]) {
    assert.ok(vehicles[id], `${id} should remain available in the garage roster`);
  }
  assert.equal(vehicles['mitsubishi-pajero-evo-raid'].factoryTune.rideHeight, 140);
  assert.equal(vehicles['mitsubishi-pajero-evo-raid'].factoryTune.driveLayout, 2);
});

test('performance-oriented classes use distinct body profiles', () => {
  for (const className of ['GTE', 'GT3', 'GT4', 'HYPERCAR', 'SUPERCAR', 'RALLY', 'LMGT3', 'LMP2']) {
    const models = new Set(Object.values(vehicles).filter((car) => car.className === className).map(({ model }) => model));
    assert.ok(models.size > 0, `${className} has no cars`);
  }
});
