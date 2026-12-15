import test from 'node:test';
import assert from 'node:assert/strict';
import { selectRivalEntries, updateStartGate } from '../src/race-logic.js';

const crossing = {
  previousDistance: -2,
  currentDistance: 2,
  lateralOffset: 0,
  distanceTravelled: 20_600,
  routeDistance: 20_600,
  speed: 30,
  headingAlignment: 1,
  trackLength: 20_800
};

test('a start-line crossing cannot finish a race before a lap distance is covered', () => {
  const result = updateStartGate({ armed: true }, { ...crossing, distanceTravelled: 100 });
  assert.equal(result.crossed, false);
  assert.equal(result.armed, true);
});

test('a shortcut cannot complete a race without covering the route', () => {
  const result = updateStartGate({ armed: true }, { ...crossing, routeDistance: 100 });
  assert.equal(result.crossed, false);
});

test('a near-complete route is not enough to finish the lap', () => {
  const result = updateStartGate({ armed: true }, { ...crossing, routeDistance: 20_000 });
  assert.equal(result.crossed, false);
});

test('a forward start-line crossing after a lap completes exactly once', () => {
  const result = updateStartGate({ armed: true }, crossing);
  assert.deepEqual(result, { armed: false, crossed: true });
  assert.equal(updateStartGate(result, crossing).crossed, false);
});

test('reverse, off-line, and wrong-way crossings do not finish a lap', () => {
  for (const overrides of [
    { speed: -10 },
    { lateralOffset: 9 },
    { headingAlignment: -1 }
  ]) {
    assert.equal(updateStartGate({ armed: true }, { ...crossing, ...overrides }).crossed, false);
  }
});

test('race grids exclude the player and do not duplicate available class cars', () => {
  const entries = [['player', {}], ['rival-a', {}], ['rival-b', {}], ['rival-c', {}], ['rival-d', {}]];
  const rivals = selectRivalEntries(entries, 'player', 5);
  assert.deepEqual(rivals.map(([id]) => id), ['rival-a', 'rival-b', 'rival-c', 'rival-d']);
  assert.deepEqual(selectRivalEntries(entries, 'player', 2).map(([id]) => id), ['rival-a', 'rival-b']);
});
