import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GAME_SETTINGS, normalizeGameSettings } from '../src/game-settings.js';

test('game settings use stable defaults for missing or invalid values', () => {
  assert.deepEqual(normalizeGameSettings(), DEFAULT_GAME_SETTINGS);
  assert.deepEqual(normalizeGameSettings({ quality: 'cinematic', antialias: 'yes', speedUnits: 'knots' }), DEFAULT_GAME_SETTINGS);
  assert.deepEqual(normalizeGameSettings(null), DEFAULT_GAME_SETTINGS);
});

test('game settings clamp numeric values to supported ranges', () => {
  assert.deepEqual(normalizeGameSettings({
    renderScale: 10,
    engineVolume: -1,
    steeringSensitivity: 0,
    cameraFov: 100,
    hudScale: 0.1
  }), {
    ...DEFAULT_GAME_SETTINGS,
    renderScale: 4,
    engineVolume: 0,
    steeringSensitivity: 0.6,
    cameraFov: 82,
    hudScale: 0.8
  });
});

test('discrete settings normalize to selectable menu values', () => {
  const settings = normalizeGameSettings({ renderScale: 0.8, steeringSensitivity: 1.08, cameraFov: 68, hudScale: 1.08 });
  assert.equal(settings.renderScale, 0.75);
  assert.equal(settings.steeringSensitivity, 1);
  assert.equal(settings.cameraFov, 66);
  assert.equal(settings.hudScale, 1.1);
});

test('upscalers and texture filtering only accept implemented browser modes', () => {
  assert.deepEqual(normalizeGameSettings({
    upscaler: 'dlss',
    textureFiltering: 'anisotropic'
  }), DEFAULT_GAME_SETTINGS);
  assert.equal(normalizeGameSettings({ upscaler: 'fsr1' }).upscaler, 'fsr1');
  assert.equal(normalizeGameSettings({ textureFiltering: 'bilinear' }).textureFiltering, 'bilinear');
});

test('4x render scaling supports the 16K supersampling setting', () => {
  assert.equal(normalizeGameSettings({ renderScale: 4 }).renderScale, 4);
});
