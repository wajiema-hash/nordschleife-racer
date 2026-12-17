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

test('graphics controls normalize MSAA, shadow tiers, render distance, FPS display, and frame limits', () => {
  const settings = normalizeGameSettings({
    msaaSamples: 8,
    shadows: 'cinematic',
    renderDistance: 16000,
    fpsCounter: true,
    fpsLimit: 120
  });
  assert.equal(settings.msaaSamples, 8);
  assert.equal(settings.antialias, true);
  assert.equal(settings.shadows, 'cinematic');
  assert.equal(settings.renderDistance, 16000);
  assert.equal(settings.fpsCounter, true);
  assert.equal(settings.fpsLimit, 120);
});

test('legacy anti-alias setting remains compatible and unsupported graphics modes are rejected', () => {
  assert.equal(normalizeGameSettings({ antialias: false }).msaaSamples, 0);
  assert.equal(normalizeGameSettings({ antialias: true }).msaaSamples, 4);
  const settings = normalizeGameSettings({
    msaaSamples: 3,
    shadows: 'raytraced',
    renderDistance: 50000,
    fpsCounter: 'yes',
    fpsLimit: 70
  });
  assert.equal(settings.msaaSamples, 2);
  assert.equal(settings.shadows, DEFAULT_GAME_SETTINGS.shadows);
  assert.equal(settings.renderDistance, 16000);
  assert.equal(settings.fpsCounter, false);
  assert.equal(settings.fpsLimit, 60);
});

test('4x render scaling supports the 16K supersampling setting', () => {
  assert.equal(normalizeGameSettings({ renderScale: 4 }).renderScale, 4);
});
