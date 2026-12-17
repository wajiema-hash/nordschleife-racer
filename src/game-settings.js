export const DEFAULT_GAME_SETTINGS = Object.freeze({
  quality: 'high',
  renderScale: 1,
  antialias: true,
  msaaSamples: 4,
  shadows: 'high',
  upscaler: 'bilinear',
  textureFiltering: 'trilinear',
  renderDistance: 4000,
  fpsCounter: false,
  fpsLimit: 60,
  engineVolume: 0.7,
  soundEnabled: true,
  speedUnits: 'mph',
  steeringSensitivity: 1,
  cameraFov: 58,
  hudScale: 1
});

const qualityOptions = new Set(['performance', 'balanced', 'high', 'ultra', 'custom']);
const shadowOptions = new Set(['off', 'very-low', 'low', 'medium', 'high', 'ultra', 'cinematic']);
const speedUnitOptions = new Set(['mph', 'kmh']);
const upscalers = new Set(['bilinear', 'fsr1']);
const textureFilteringOptions = new Set(['bilinear', 'trilinear']);
const renderScales = [0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 4];
const msaaOptions = [0, 2, 4, 8];
const renderDistances = [1000, 2000, 4000, 8000, 16000];
const fpsLimits = [0, 30, 60, 90, 120, 144];
const steeringSensitivities = [0.6, 0.8, 1, 1.2, 1.4];
const cameraFieldsOfView = [50, 58, 66, 74, 82];
const hudScales = [0.8, 0.9, 1, 1.1, 1.2];

function boundedNumber(value, fallback, min, max) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function nearestOption(value, options, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return options.reduce((nearest, option) =>
    Math.abs(option - parsed) < Math.abs(nearest - parsed) ? option : nearest
  );
}

export function normalizeGameSettings(input = {}) {
  const settings = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const legacyMsaa = typeof settings.antialias === 'boolean' ? (settings.antialias ? 4 : 0) : DEFAULT_GAME_SETTINGS.msaaSamples;
  const msaaSamples = nearestOption(
    boundedNumber(settings.msaaSamples, legacyMsaa, 0, 8),
    msaaOptions,
    DEFAULT_GAME_SETTINGS.msaaSamples
  );
  return {
    quality: qualityOptions.has(settings.quality) ? settings.quality : DEFAULT_GAME_SETTINGS.quality,
    renderScale: nearestOption(boundedNumber(settings.renderScale, DEFAULT_GAME_SETTINGS.renderScale, 0.5, 4), renderScales, DEFAULT_GAME_SETTINGS.renderScale),
    antialias: msaaSamples > 0,
    msaaSamples,
    shadows: shadowOptions.has(settings.shadows) ? settings.shadows : DEFAULT_GAME_SETTINGS.shadows,
    upscaler: upscalers.has(settings.upscaler) ? settings.upscaler : DEFAULT_GAME_SETTINGS.upscaler,
    textureFiltering: textureFilteringOptions.has(settings.textureFiltering) ? settings.textureFiltering : DEFAULT_GAME_SETTINGS.textureFiltering,
    renderDistance: nearestOption(boundedNumber(settings.renderDistance, DEFAULT_GAME_SETTINGS.renderDistance, 1000, 16000), renderDistances, DEFAULT_GAME_SETTINGS.renderDistance),
    fpsCounter: typeof settings.fpsCounter === 'boolean' ? settings.fpsCounter : DEFAULT_GAME_SETTINGS.fpsCounter,
    fpsLimit: nearestOption(boundedNumber(settings.fpsLimit, DEFAULT_GAME_SETTINGS.fpsLimit, 0, 144), fpsLimits, DEFAULT_GAME_SETTINGS.fpsLimit),
    engineVolume: boundedNumber(settings.engineVolume, DEFAULT_GAME_SETTINGS.engineVolume, 0, 1),
    soundEnabled: typeof settings.soundEnabled === 'boolean' ? settings.soundEnabled : DEFAULT_GAME_SETTINGS.soundEnabled,
    speedUnits: speedUnitOptions.has(settings.speedUnits) ? settings.speedUnits : DEFAULT_GAME_SETTINGS.speedUnits,
    steeringSensitivity: nearestOption(boundedNumber(settings.steeringSensitivity, DEFAULT_GAME_SETTINGS.steeringSensitivity, 0.6, 1.4), steeringSensitivities, DEFAULT_GAME_SETTINGS.steeringSensitivity),
    cameraFov: nearestOption(boundedNumber(settings.cameraFov, DEFAULT_GAME_SETTINGS.cameraFov, 50, 82), cameraFieldsOfView, DEFAULT_GAME_SETTINGS.cameraFov),
    hudScale: nearestOption(boundedNumber(settings.hudScale, DEFAULT_GAME_SETTINGS.hudScale, 0.8, 1.2), hudScales, DEFAULT_GAME_SETTINGS.hudScale)
  };
}
