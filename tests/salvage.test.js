import test from 'node:test';
import assert from 'node:assert/strict';
import { createSalvageBuild } from '../src/salvage.js';
import { inductionKits, nitrousKits } from '../src/powertrain-catalog.js';
import { gearboxTypes } from '../src/transmission.js';

const tuneSpecs = [
  { key: 'driveLayout', min: 0, max: 10, step: 1 },
  { key: 'frontDiffType', min: 0, max: 3, step: 1 },
  { key: 'rearDiffType', min: 0, max: 3, step: 1 },
  { key: 'camshaft', min: -5, max: 15, step: 1 },
  { key: 'boost', min: 0, max: 60, step: 1 }
];

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildWith(seed) {
  return createSalvageBuild({
    engineIds: ['i4', 'v8'],
    inductionKitIds: ['na', 'compressed-air-10l', 'turbo-small'],
    nitrousKitIds: ['nos-50', 'nos-100'],
    gearboxIds: Object.keys(gearboxTypes),
    tuneSpecs,
    inductionKits,
    nitrousKits,
    random: seededRandom(seed)
  });
}

test('salvage builds randomize engines, induction, driveline and tune reproducibly', () => {
  const first = buildWith(11);
  assert.deepEqual(buildWith(11), first);
  assert.notDeepEqual(buildWith(12), first);
  assert.ok(['i4', 'v8'].includes(first.engine));
  assert.ok(inductionKits[first.inductionKit]);
  assert.ok(gearboxTypes[first.transmission.type]);
  assert.ok(first.transmission.ratios.length > 0);
  assert.notDeepEqual(
    first.transmission.ratios,
    gearboxTypes[first.transmission.type].ratios,
    'salvage transmissions should have randomized gearing'
  );
  assert.ok(first.tune.driveLayout >= 0 && first.tune.driveLayout <= 10);
  assert.ok(first.tune.frontDiffType >= 0 && first.tune.frontDiffType <= 3);
  assert.ok(first.tune.rearDiffType >= 0 && first.tune.rearDiffType <= 3);
  assert.ok(first.tune.camshaft >= -5 && first.tune.camshaft <= 15);
});
