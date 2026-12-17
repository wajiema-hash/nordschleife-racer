export const DEFAULT_GAME_SETTINGS = Object.freeze({
  quality: 'high',
  resolution: 'native',
  aspectRatio: 'auto',
  renderScale: 1,
  antialias: true,
  msaaSamples: 4,
  shadows: 'high',
  shadowDistance: 600,
  upscaler: 'bilinear',
  dynamicResolution: false,
  dynamicResolutionTarget: 60,
  textureFiltering: 'trilinear',
  anisotropy: 1,
  renderDistance: 4000,
  fogEnabled: true,
  fpsCounter: false,
  fpsLimit: 60,
  fxaa: false,
  sharpening: 0,
  chromaticAberration: 0,
  filmGrain: 0,
  bloom: false,
  gamma: 1,
  engineVolume: 0.7,
  soundEnabled: true,
  speedUnits: 'mph',
  steeringSensitivity: 1,
  maxSteeringAngle: 40,
  steeringSpeedSensitivity: 2.6,
  cameraFov: 58,
  hudScale: 1
});

const qualityOptions = new Set(['performance', 'balanced', 'high', 'ultra', 'custom']);
const shadowOptions = new Set(['off', 'very-low', 'low', 'medium', 'high', 'ultra', 'cinematic']);
const resolutionOptions = new Set(['native', '720p', '1080p', '1440p', '2160p']);
const aspectRatioOptions = new Set(['auto', '16:9', '21:9', '4:3', '32:9']);
const speedUnitOptions = new Set(['mph', 'kmh']);
const upscalers = new Set(['bilinear', 'fsr1']);
const textureFilteringOptions = new Set(['bilinear', 'trilinear']);
const renderScales = [0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 4];
const msaaOptions = [0, 2, 4, 8];
const shadowDistances = [150, 300, 600, 1200, 2400];
const renderDistances = [1000, 2000, 4000, 8000, 16000];
const fpsLimits = [0, 30, 60, 90, 120, 144];
const dynamicResolutionTargets = [30, 45, 60, 90, 120];
const anisotropyOptions = [1, 2, 4, 8, 16];
const postProcessStrengths = [0, 0.25, 0.5, 0.75, 1];
const gammaOptions = [0.8, 0.9, 1, 1.1, 1.2];
const steeringSensitivities = [0.6, 0.8, 1, 1.2, 1.4];
const steeringAngles = [30, 35, 40, 45, 50];
const steeringSpeedSensitivities = [1.8, 2.2, 2.6, 3, 3.4];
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
    resolution: resolutionOptions.has(settings.resolution) ? settings.resolution : DEFAULT_GAME_SETTINGS.resolution,
    aspectRatio: aspectRatioOptions.has(settings.aspectRatio) ? settings.aspectRatio : DEFAULT_GAME_SETTINGS.aspectRatio,
    renderScale: nearestOption(boundedNumber(settings.renderScale, DEFAULT_GAME_SETTINGS.renderScale, 0.5, 4), renderScales, DEFAULT_GAME_SETTINGS.renderScale),
    antialias: msaaSamples > 0,
    msaaSamples,
    shadows: shadowOptions.has(settings.shadows) ? settings.shadows : DEFAULT_GAME_SETTINGS.shadows,
    shadowDistance: nearestOption(boundedNumber(settings.shadowDistance, DEFAULT_GAME_SETTINGS.shadowDistance, 150, 2400), shadowDistances, DEFAULT_GAME_SETTINGS.shadowDistance),
    upscaler: upscalers.has(settings.upscaler) ? settings.upscaler : DEFAULT_GAME_SETTINGS.upscaler,
    dynamicResolution: typeof settings.dynamicResolution === 'boolean' ? settings.dynamicResolution : DEFAULT_GAME_SETTINGS.dynamicResolution,
    dynamicResolutionTarget: nearestOption(boundedNumber(settings.dynamicResolutionTarget, DEFAULT_GAME_SETTINGS.dynamicResolutionTarget, 30, 120), dynamicResolutionTargets, DEFAULT_GAME_SETTINGS.dynamicResolutionTarget),
    textureFiltering: textureFilteringOptions.has(settings.textureFiltering) ? settings.textureFiltering : DEFAULT_GAME_SETTINGS.textureFiltering,
    anisotropy: nearestOption(boundedNumber(settings.anisotropy, DEFAULT_GAME_SETTINGS.anisotropy, 1, 16), anisotropyOptions, DEFAULT_GAME_SETTINGS.anisotropy),
    renderDistance: nearestOption(boundedNumber(settings.renderDistance, DEFAULT_GAME_SETTINGS.renderDistance, 1000, 16000), renderDistances, DEFAULT_GAME_SETTINGS.renderDistance),
    fogEnabled: typeof settings.fogEnabled === 'boolean' ? settings.fogEnabled : DEFAULT_GAME_SETTINGS.fogEnabled,
    fpsCounter: typeof settings.fpsCounter === 'boolean' ? settings.fpsCounter : DEFAULT_GAME_SETTINGS.fpsCounter,
    fpsLimit: nearestOption(boundedNumber(settings.fpsLimit, DEFAULT_GAME_SETTINGS.fpsLimit, 0, 144), fpsLimits, DEFAULT_GAME_SETTINGS.fpsLimit),
    fxaa: typeof settings.fxaa === 'boolean' ? settings.fxaa : DEFAULT_GAME_SETTINGS.fxaa,
    sharpening: nearestOption(boundedNumber(settings.sharpening, DEFAULT_GAME_SETTINGS.sharpening, 0, 1), postProcessStrengths, DEFAULT_GAME_SETTINGS.sharpening),
    chromaticAberration: nearestOption(boundedNumber(settings.chromaticAberration, DEFAULT_GAME_SETTINGS.chromaticAberration, 0, 1), postProcessStrengths, DEFAULT_GAME_SETTINGS.chromaticAberration),
    filmGrain: nearestOption(boundedNumber(settings.filmGrain, DEFAULT_GAME_SETTINGS.filmGrain, 0, 1), postProcessStrengths, DEFAULT_GAME_SETTINGS.filmGrain),
    bloom: typeof settings.bloom === 'boolean' ? settings.bloom : DEFAULT_GAME_SETTINGS.bloom,
    gamma: nearestOption(boundedNumber(settings.gamma, DEFAULT_GAME_SETTINGS.gamma, 0.8, 1.2), gammaOptions, DEFAULT_GAME_SETTINGS.gamma),
    engineVolume: boundedNumber(settings.engineVolume, DEFAULT_GAME_SETTINGS.engineVolume, 0, 1),
    soundEnabled: typeof settings.soundEnabled === 'boolean' ? settings.soundEnabled : DEFAULT_GAME_SETTINGS.soundEnabled,
    speedUnits: speedUnitOptions.has(settings.speedUnits) ? settings.speedUnits : DEFAULT_GAME_SETTINGS.speedUnits,
    steeringSensitivity: nearestOption(boundedNumber(settings.steeringSensitivity, DEFAULT_GAME_SETTINGS.steeringSensitivity, 0.6, 1.4), steeringSensitivities, DEFAULT_GAME_SETTINGS.steeringSensitivity),
    maxSteeringAngle: nearestOption(boundedNumber(settings.maxSteeringAngle, DEFAULT_GAME_SETTINGS.maxSteeringAngle, 30, 50), steeringAngles, DEFAULT_GAME_SETTINGS.maxSteeringAngle),
    steeringSpeedSensitivity: nearestOption(boundedNumber(settings.steeringSpeedSensitivity, DEFAULT_GAME_SETTINGS.steeringSpeedSensitivity, 1.8, 3.4), steeringSpeedSensitivities, DEFAULT_GAME_SETTINGS.steeringSpeedSensitivity),
    cameraFov: nearestOption(boundedNumber(settings.cameraFov, DEFAULT_GAME_SETTINGS.cameraFov, 50, 82), cameraFieldsOfView, DEFAULT_GAME_SETTINGS.cameraFov),
    hudScale: nearestOption(boundedNumber(settings.hudScale, DEFAULT_GAME_SETTINGS.hudScale, 0.8, 1.2), hudScales, DEFAULT_GAME_SETTINGS.hudScale)
  };
}
