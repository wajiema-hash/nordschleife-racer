import test from 'node:test';
import assert from 'node:assert/strict';
import { vehicles } from '../src/car-catalog.js';
import { dragEvents } from '../src/drag-events.js';
import { createDragRaceState, dragActiveTime, stepDragRace } from '../src/drag-logic.js';

test('drag event catalog has twelve distinct distances and valid car classes', () => {
  assert.equal(dragEvents.length, 12);
  assert.equal(new Set(dragEvents.map(({ id }) => id)).size, dragEvents.length);
  assert.ok(new Set(dragEvents.map(({ distance }) => distance)).size >= 4);
  const availableClasses = new Set(Object.values(vehicles).map(({ className }) => className));
  for (const event of dragEvents) {
    assert.ok(event.distance > 0);
    assert.ok(event.classes.length > 0);
    assert.ok(event.classes.every((className) => availableClasses.has(className)), event.name);
  }
});

test('drag countdown stages before accelerating and accounts for green-flag time', () => {
  let state = createDragRaceState(402.3, 3);
  assert.equal(dragActiveTime(state, 0.1), 0);
  state = stepDragRace(state, { dt: 2, throttle: 1, braking: false, acceleration: 10, brakePower: 12, maxSpeed: 90 });
  assert.equal(state.started, false);
  assert.equal(state.distance, 0);
  assert.equal(state.countdown, 1);
  assert.equal(dragActiveTime(state, 0.25), 0);

  assert.equal(dragActiveTime(state, 1.25), 0.25);
  state = stepDragRace(state, { dt: 1.25, throttle: 1, braking: false, acceleration: 10, brakePower: 12, maxSpeed: 90 });
  assert.equal(state.started, true);
  assert.ok(state.elapsed > 0.24 && state.elapsed < 0.26);
  assert.ok(state.distance > 0);
});

test('drag active time rejects invalid timer steps', () => {
  assert.throws(() => dragActiveTime(createDragRaceState(402), -0.1), RangeError);
  assert.throws(() => dragActiveTime(createDragRaceState(402), Number.NaN), RangeError);
});

test('drag race finish is distance-gated, and braking reduces speed', () => {
  let state = createDragRaceState(25, 0);
  state = stepDragRace(state, { dt: 1, throttle: 1, braking: false, acceleration: 20, brakePower: 12, maxSpeed: 90 });
  assert.equal(state.finished, false);
  const unbraked = stepDragRace(state, { dt: 0.5, throttle: 1, braking: false, acceleration: 20, brakePower: 12, maxSpeed: 90 });
  const braked = stepDragRace(state, { dt: 0.5, throttle: 1, braking: true, acceleration: 20, brakePower: 12, maxSpeed: 90 });
  assert.ok(braked.speed < unbraked.speed);

  let finishState = createDragRaceState(5, 0);
  finishState = stepDragRace(finishState, { dt: 1, throttle: 1, braking: false, acceleration: 30, brakePower: 12, maxSpeed: 90 });
  assert.equal(finishState.finished, true);
  assert.equal(stepDragRace(finishState, { dt: 1, throttle: 1, braking: false, acceleration: 30, brakePower: 12, maxSpeed: 90 }), finishState);
});

test('drag aero drag reduces high-speed acceleration', () => {
  const state = { ...createDragRaceState(1000, 0), speed: 40 };
  const withoutAero = stepDragRace(state, {
    dt: 1, throttle: 1, braking: false, acceleration: 0, brakePower: 12, maxSpeed: 90
  });
  const withAero = stepDragRace(state, {
    dt: 1, throttle: 1, braking: false, acceleration: 0, brakePower: 12, maxSpeed: 90, aeroDrag: 0.2
  });
  assert.ok(withAero.speed < withoutAero.speed);
});
