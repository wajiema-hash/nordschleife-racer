import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEngineOutput,
  engines,
  inductionKits,
  legacyInductionKit,
  nitrousKits,
  powertrainInstallCost
} from '../src/powertrain-catalog.js';

test('powertrain catalog contains broad regional engine and forced-induction choices', () => {
  assert.equal(Object.keys(engines).length, 129);
  assert.equal(Object.values(engines).filter(({ id }) => id).length, 120);
  assert.equal(Object.values(engines).filter(({ id }) => !id).length, 9);
  for (const id of [
    'toyota-2jz-gte', 'toyota-g16e-gts', 'nissan-rb26dett', 'mitsubishi-4g63t',
    'mitsubishi-6g74', 'bmw-s54b32', 'gm-ls3', 'ford-5.0-coyote', 'ford-yb-cosworth',
    'ferrari-f136', 'renault-f4rt', 'vw-vr6-2.8', 'audi-5.0-v10tt', 'mclaren-m838t',
    'cosworth-v12'
  ]) {
    assert.ok(engines[id], `missing ${id}`);
  }
  for (const id of [
    'koenigsegg-tfg-2.0-i3', 'koenigsegg-5.0-v8-agera', 'koenigsegg-5.0-v8-jesko',
    'bugatti-w16-8.0-veyron', 'bugatti-w16-8.0-chiron', 'bugatti-w16-8.0-ss300',
    'vw-ea888-gen3', 'vw-ea888-evo4', 'vw-vr6-3.6-fsi', 'vw-w8-4.0', 'vw-w12-6.0',
    'vaz-2106-1.6', 'vaz-21126-1.6', 'vaz-21179-1.8', 'zmz-406-2.3', 'zmz-405-2.5',
    'zmz-409-2.7', 'gaz-53-4.25-v8', 'zil-130-6.0-v8', 'bmw-s58-3.0', 'bmw-s63-4.4',
    'toyota-v35a-3.4', 'honda-k20c1-2.0', 'subaru-fa24f-2.4', 'nissan-vr30ddtt-3.0',
    'porsche-ma1-4.0-gt3', 'gm-lt2-6.2', 'ford-3.5-ecoboost', 'audi-ea839-2.9'
  ]) {
    assert.ok(engines[id], `missing new engine ${id}`);
  }
  assert.equal(engines['koenigsegg-tfg-2.0-i3'].origin, 'Sweden');
  assert.equal(engines['bugatti-w16-8.0-chiron'].layout, 'W16');
  assert.equal(engines['vw-ea888-evo4'].origin, 'Germany');
  assert.equal(engines['zmz-406-2.3'].origin, 'Russia');
  assert.ok(Object.values(inductionKits).filter(({ type }) => type === 'turbo').length >= 8);
  assert.ok(Object.values(inductionKits).filter(({ type }) => type === 'supercharger').length >= 8);
  assert.ok(Object.values(nitrousKits).length >= 5);
  assert.ok(inductionKits['centrifugal-procharger']);
  assert.ok(inductionKits['compressed-air-5l']);
  assert.ok(inductionKits['compressed-air-10l']);
  assert.ok(inductionKits['compressed-air-20l']);
  assert.equal(legacyInductionKit('turbo'), 'legacy-turbo');
  assert.equal(legacyInductionKit('supercharger'), 'legacy-supercharger');
  assert.equal(legacyInductionKit('na'), 'na');
  for (const [id, engine] of Object.entries(engines)) {
    assert.ok(engine.safePower >= engine.power, `${id} has an invalid internal-limit estimate`);
    assert.ok(engine.mass > 0 && engine.cost >= 0, `${id} has invalid mass or cost`);
    assert.ok(Number.isFinite(engine.safeBoostPsi) && engine.safeBoostPsi >= 0, `${id} has invalid boost reference`);
  }
});

test('compressed-air bottles provide shift-activated peak power with increasing boost settings', () => {
  const engine = engines['toyota-2jz-gte'];
  const kit = inductionKits['compressed-air-10l'];
  const lowBoost = calculateEngineOutput({ engine, kit, boostPsi: 4, tune: {}, condition: 100 });
  const highBoost = calculateEngineOutput({ engine, kit, boostPsi: 12, tune: {}, condition: 100 });
  assert.equal(lowBoost.power, highBoost.power, 'compressed-air power is not delivered until activated');
  assert.ok(highBoost.peakPower > lowBoost.peakPower);
  assert.equal(highBoost.peakPower, Math.round(engine.power * (1 + 12 * kit.boostPerPsi)));
  assert.ok(highBoost.peakTorque > lowBoost.peakTorque);
});

test('engine estimates respect induction boost and hardware ceilings while reporting internal-limit risk', () => {
  const engine = engines['toyota-2jz-gte'];
  const naturallyAspirated = calculateEngineOutput({
    engine,
    kit: inductionKits.na,
    boostPsi: 40,
    tune: {},
    condition: 100
  });
  const boosted = calculateEngineOutput({
    engine,
    kit: inductionKits['turbo-race'],
    boostPsi: 48,
    tune: { fuel: 0, cooling: 50 },
    condition: 100
  });
  assert.equal(naturallyAspirated.boostPsi, 0);
  assert.equal(naturallyAspirated.power, 320);
  assert.ok(boosted.power > naturallyAspirated.power);
  assert.equal(boosted.overloaded, true);
  assert.equal(boosted.maxBoostPsi, 52);

  const hardwareLimited = calculateEngineOutput({
    engine: {
      id: 'test-high-output',
      power: 1000,
      torque: 700,
      safePower: 100,
      safeBoostPsi: 30
    },
    kit: inductionKits['turbo-small'],
    boostPsi: 18,
    tune: { ecu: 15, intake: 15, exhaust: 15, camshaft: 15, fuel: 15, ignition: 15 },
    condition: 100
  });
  assert.equal(hardwareLimited.power, inductionKits['turbo-small'].maxPower);
  assert.equal(hardwareLimited.overloaded, true);
});

test('supporting fuel and cooling setup raises the estimated build envelope', () => {
  const engine = engines['nissan-rb26dett'];
  const kit = inductionKits['turbo-large'];
  const basic = calculateEngineOutput({
    engine,
    kit,
    boostPsi: 38,
    tune: { fuel: 0, cooling: 50 },
    condition: 100
  });
  const supported = calculateEngineOutput({
    engine,
    kit,
    boostPsi: 38,
    tune: { fuel: 15, cooling: 100 },
    condition: 100
  });
  assert.equal(supported.safePower, basic.safePower);
  assert.ok(supported.supportedPower > basic.supportedPower);
});

test('removing forced induction is free and does not waive a separate engine purchase', () => {
  const engineId = 'toyota-2jz-gte';
  assert.equal(powertrainInstallCost(engineId, 'turbo-medium', engineId, 'na'), 0);
  assert.equal(
    powertrainInstallCost(engineId, 'turbo-medium', 'gm-ls3', 'na'),
    engines['gm-ls3'].cost
  );
  assert.equal(
    powertrainInstallCost(engineId, 'na', engineId, 'turbo-medium'),
    inductionKits['turbo-medium'].cost
  );
});
