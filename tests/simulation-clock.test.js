import test from 'node:test';
import assert from 'node:assert/strict';
import { accumulateFixedSteps } from '../src/simulation-clock.js';

test('fixed simulation steps preserve elapsed time below the frame-gap cap', () => {
  const firstFrame = accumulateFixedSteps(0, 0.1, 1 / 60);
  assert.equal(firstFrame.steps, 6);
  assert.ok(Math.abs(firstFrame.remainder) < 1e-8);

  const secondFrame = accumulateFixedSteps(0, 1 / 120, 1 / 60);
  assert.equal(secondFrame.steps, 0);
  assert.ok(Math.abs(secondFrame.remainder - 1 / 120) < 1e-8);
});

test('large rendering stalls are capped without destabilizing the simulation timestep', () => {
  const timing = accumulateFixedSteps(0, 2, 1 / 60, 0.25);
  assert.equal(timing.steps, 15);
  assert.ok(timing.remainder < 1e-8);
});

test('invalid simulation timing values are rejected', () => {
  assert.throws(() => accumulateFixedSteps(-0.1, 0.02, 1 / 60), RangeError);
  assert.throws(() => accumulateFixedSteps(0, Number.NaN, 1 / 60), RangeError);
  assert.throws(() => accumulateFixedSteps(0, 0.02, 0), RangeError);
});
