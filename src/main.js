import * as THREE from 'three';
import './style.css';
import { dealershipPrices, junkyardListings, modelProfiles, vehicles } from './car-catalog.js';
import { compressedAirRefillCost, consumeCompressedAir, normalizeCompressedAir } from './compressed-air.js';
import {
  calculateEngineOutput,
  engines,
  inductionKits,
  inductionTypes,
  legacyInductionKit,
  nitrousKits,
  powertrainInstallCost
} from './powertrain-catalog.js';
import { tracks } from './track-layout.js';
import { selectRivalEntries, updateStartGate } from './race-logic.js';
import { dragEvents } from './drag-events.js';
import { createDragRaceState, dragActiveTime, stepDragRace } from './drag-logic.js';
import { parseDragRecords, recordDragTime } from './race-records.js';
import { consumeNos, normalizeNos, nosRefillCost } from './nitrous.js';
import { calculateResaleValue } from './garage-economy.js';
import { createSalvageBuild } from './salvage.js';
import { createTransmission, gearSpeedLimit, gearboxTypes } from './transmission.js';
import { accumulateFixedSteps } from './simulation-clock.js';
import { DEFAULT_GAME_SETTINGS, normalizeGameSettings } from './game-settings.js';
import { bilinearUpscaleFragmentShader, fsr1EasuFragmentShader, upscaleVertexShader } from './fsr1-upscaler.js';
import { postProcessFragmentShader, postProcessVertexShader } from './post-process.js';
import {
  calculateAxleForces,
  calculateDrivetrainSplit,
  calculatePowerLimitedDriveForce,
  calculateSteeringAngle,
  calculateSurfaceGrip
} from './handling.js';

let canvas = document.querySelector('#game');
const mapCanvas = document.querySelector('#minimap');
const mapContext = mapCanvas.getContext('2d');
const speedElement = document.querySelector('#speed');
const speedUnitElement = document.querySelector('.speed-unit');
const speedFill = document.querySelector('#speed-fill');
const carLabel = document.querySelector('#car-label');
const classLabel = document.querySelector('#class-label');
const racePositionElement = document.querySelector('#race-position');
const raceConditionElement = document.querySelector('#race-condition');
const carSelect = document.querySelector('#car-select');
const opponentSelect = document.querySelector('#opponent-select');
const raceModeSelect = document.querySelector('#race-mode-select');
const circuitControls = document.querySelector('#circuit-controls');
const dragControls = document.querySelector('#drag-controls');
const dragEventSelect = document.querySelector('#drag-event-select');
const dragEventDetail = document.querySelector('#drag-event-detail');
const dragTree = document.querySelector('#drag-tree');
const dragTreeLabel = document.querySelector('#drag-tree-label');
const dragTreeLights = [...dragTree.querySelectorAll('.drag-tree-lights i')];
const dragDistanceReadout = document.querySelector('#drag-distance-readout');
const touchControls = document.querySelector('#touch-controls');
const touchCameraButton = document.querySelector('#touch-camera-button');
const touchPauseButton = document.querySelector('#touch-pause-button');
const engineSelect = document.querySelector('#engine-select');
const inductionSelect = document.querySelector('#induction-select');
const trackSelect = document.querySelector('#track-select');
const trackLengthElement = document.querySelector('#track-length');
const trackTurnsElement = document.querySelector('#track-turns');
const tuningPanel = document.querySelector('#tuning-controls');
const tuneReadout = document.querySelector('#tune-readout');
const applyTuneButton = document.querySelector('#apply-tune-button');
const gearboxSelect = document.querySelector('#gearbox-select');
const tunePowerElement = document.querySelector('#tune-power');
const tunePowerDeltaElement = document.querySelector('#tune-power-delta');
const tuneTorqueElement = document.querySelector('#tune-torque');
const tuneTorqueDeltaElement = document.querySelector('#tune-torque-delta');
const tune060Element = document.querySelector('#tune-060');
const tune0100Element = document.querySelector('#tune-0100');
const aeroEffectElement = document.querySelector('#aero-effect');
const creditsElement = document.querySelector('#credits');
const engineOutputElement = document.querySelector('#engine-output');
const engineLimitDetail = document.querySelector('#engine-limit-detail');
const conditionElement = document.querySelector('#condition-label');
const installEngineButton = document.querySelector('#install-engine-button');
const repairButton = document.querySelector('#repair-button');
const nosButton = document.querySelector('#nos-button');
const nosKitSelect = document.querySelector('#nos-kit-select');
const nosGarageDetail = document.querySelector('#nos-garage-detail');
const airBoostButton = document.querySelector('#air-boost-button');
const airBoostDetail = document.querySelector('#air-boost-detail');
const nosMeter = document.querySelector('#nos-meter');
const nosFill = document.querySelector('#nos-fill');
const nosStatus = document.querySelector('#nos-status');
const airMeter = document.querySelector('#air-meter');
const airFill = document.querySelector('#air-fill');
const airStatus = document.querySelector('#air-status');
const sellCarButton = document.querySelector('#sell-car-button');
const raceSetup = document.querySelector('#race-setup');
const marketPanel = document.querySelector('#market-panel');
const marketList = document.querySelector('#market-list');
const marketDescription = document.querySelector('#market-description');
const marketSearch = document.querySelector('#market-search');
const marketClassFilter = document.querySelector('#market-class-filter');
const marketResultCount = document.querySelector('#market-result-count');
const marketEmpty = document.querySelector('#market-empty');
const lapElement = document.querySelector('#lap-time');
const timeLabel = document.querySelector('#time-label');
const bestElement = document.querySelector('#best-time');
const gearElement = document.querySelector('#gear');
const cornerElement = document.querySelector('#corner-name');
const startScreen = document.querySelector('#start-screen');
const pauseScreen = document.querySelector('#pause-screen');
const finishScreen = document.querySelector('#finish-screen');
const finishTitle = document.querySelector('#finish-title');
const finishDetail = document.querySelector('#finish-detail');
const toast = document.querySelector('#toast');
const settingsDialog = document.querySelector('#settings-dialog');
const settingsGraphicsStatus = document.querySelector('#settings-graphics-status');
const settingsDisplayInfo = document.querySelector('#settings-display-info');
const settingsRefreshRate = document.querySelector('#settings-refresh-rate');
const fpsCounterElement = document.querySelector('#fps-counter');
let lastRenderedAt = 0;
let fpsWindowStart = 0;
let renderedFramesInWindow = 0;
let refreshSampleStart = 0;
let refreshFrameCount = 0;
let lastRefreshSampleTime = 0;

function readLocalStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`Unable to read saved setting "${key}".`, error);
    return null;
  }
}

function writeLocalStorage(key, value, failureMessage) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Unable to save "${key}".`, error);
    if (failureMessage) showToast(failureMessage);
    return false;
  }
}

function loadGameSettings() {
  const saved = readLocalStorage('nordschleife-settings');
  if (!saved) return normalizeGameSettings(DEFAULT_GAME_SETTINGS);
  try {
    return normalizeGameSettings(JSON.parse(saved));
  } catch (error) {
    console.warn('Saved game settings could not be read; using defaults.', error);
    return normalizeGameSettings(DEFAULT_GAME_SETTINGS);
  }
}

let gameSettings = loadGameSettings();
let dynamicRenderScale = gameSettings.renderScale;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9baea9);
scene.fog = new THREE.FogExp2(0x9baea9, 0.00155);

const forcedAspectRatios = {
  '16:9': 16 / 9,
  '21:9': 21 / 9,
  '4:3': 4 / 3,
  '32:9': 32 / 9
};

function gameViewportSize() {
  const aspect = forcedAspectRatios[gameSettings.aspectRatio] ?? innerWidth / innerHeight;
  const windowAspect = innerWidth / innerHeight;
  const width = windowAspect > aspect ? innerHeight * aspect : innerWidth;
  const height = windowAspect > aspect ? innerHeight : innerWidth / aspect;
  canvas.style.inset = 'auto';
  canvas.style.left = `${(innerWidth - width) / 2}px`;
  canvas.style.top = `${(innerHeight - height) / 2}px`;
  canvas.style.right = 'auto';
  canvas.style.bottom = 'auto';
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  return { width, height, aspect };
}

function requestedResolutionSize(renderer, viewport) {
  const heightByPreset = { '720p': 720, '1080p': 1080, '1440p': 1440, '2160p': 2160 };
  const presetHeight = heightByPreset[gameSettings.resolution];
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  let width = presetHeight ? Math.round(presetHeight * viewport.aspect) : Math.round(viewport.width * pixelRatio);
  let height = presetHeight || Math.round(viewport.height * pixelRatio);
  const edgeLimit = maximumRenderEdge(renderer);
  const capScale = Math.min(1, edgeLimit / Math.max(width, height));
  width = Math.max(1, Math.floor(width * capScale));
  height = Math.max(1, Math.floor(height * capScale));
  return { width, height };
}

const initialViewport = gameViewportSize();
const camera = new THREE.PerspectiveCamera(gameSettings.cameraFov, initialViewport.aspect, 0.1, gameSettings.renderDistance);
camera.position.set(0, 9, 21);

function maximumRenderEdge(renderer) {
  const gl = renderer.getContext();
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  return Math.min(
    renderer.capabilities.maxTextureSize,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    viewport[0],
    viewport[1],
    16384
  );
}

function createRenderer(targetCanvas) {
  const nextRenderer = new THREE.WebGLRenderer({
    canvas: targetCanvas,
    antialias: false,
    powerPreference: 'high-performance'
  });
  nextRenderer.setPixelRatio(1);
  const viewport = gameViewportSize();
  const outputSize = requestedResolutionSize(nextRenderer, viewport);
  nextRenderer.setSize(outputSize.width, outputSize.height, false);
  nextRenderer.shadowMap.enabled = gameSettings.shadows !== 'off';
  nextRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
  nextRenderer.outputColorSpace = THREE.SRGBColorSpace;
  nextRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  nextRenderer.toneMappingExposure = 1.05;
  return nextRenderer;
}

let renderer = createRenderer(canvas);
function createSceneRenderTarget() {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    format: THREE.RGBAFormat,
    minFilter: gameSettings.upscaler === 'fsr1' ? THREE.NearestFilter : THREE.LinearFilter,
    magFilter: gameSettings.upscaler === 'fsr1' ? THREE.NearestFilter : THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false
  });
  const maxSamples = renderer.getContext().getParameter(renderer.getContext().MAX_SAMPLES);
  target.samples = Math.min(gameSettings.msaaSamples, maxSamples);
  return target;
}

let sceneRenderTarget = createSceneRenderTarget();
const postProcessTarget = new THREE.WebGLRenderTarget(1, 1, {
  format: THREE.RGBAFormat,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: false,
  stencilBuffer: false
});
let useDirectRender = false;
const upscaleScene = new THREE.Scene();
const upscaleCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const upscaleMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uInput: { value: sceneRenderTarget.texture },
    uInputSize: { value: new THREE.Vector2(1, 1) },
    uOutputSize: { value: new THREE.Vector2(1, 1) }
  },
  vertexShader: upscaleVertexShader,
  fragmentShader: bilinearUpscaleFragmentShader,
  depthTest: false,
  depthWrite: false,
  toneMapped: false
});
const upscaleQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), upscaleMaterial);
upscaleScene.add(upscaleQuad);
const postProcessScene = new THREE.Scene();
const postProcessMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uInput: { value: postProcessTarget.texture },
    uTexelSize: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uFxaa: { value: 0 },
    uSharpen: { value: 0 },
    uChromatic: { value: 0 },
    uFilmGrain: { value: 0 },
    uBloom: { value: 0 },
    uGamma: { value: 1 }
  },
  vertexShader: postProcessVertexShader,
  fragmentShader: postProcessFragmentShader,
  depthTest: false,
  depthWrite: false,
  toneMapped: false
});
postProcessScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postProcessMaterial));
let lastRenderDimensions = { inputWidth: 1, inputHeight: 1, outputWidth: 1, outputHeight: 1 };

function effectiveRenderScale() {
  return gameSettings.dynamicResolution ? dynamicRenderScale : gameSettings.renderScale;
}

function recreateSceneRenderTarget() {
  sceneRenderTarget.dispose();
  sceneRenderTarget = createSceneRenderTarget();
  upscaleMaterial.uniforms.uInput.value = sceneRenderTarget.texture;
  upscaleMaterial.fragmentShader = gameSettings.upscaler === 'fsr1'
    ? fsr1EasuFragmentShader
    : bilinearUpscaleFragmentShader;
  upscaleMaterial.needsUpdate = true;
}

function resizeRenderTargets() {
  const maxEdge = maximumRenderEdge(renderer);
  const viewport = gameViewportSize();
  camera.aspect = viewport.aspect;
  camera.updateProjectionMatrix();
  const outputSize = requestedResolutionSize(renderer, viewport);
  const { width: outputWidth, height: outputHeight } = outputSize;
  const renderScale = effectiveRenderScale();
  const targetScale = Math.min(renderScale, maxEdge / Math.max(outputWidth, outputHeight));
  renderer.setPixelRatio(1);
  renderer.setSize(outputWidth, outputHeight, false);
  postProcessTarget.setSize(outputWidth, outputHeight);
  postProcessMaterial.uniforms.uTexelSize.value.set(1 / outputWidth, 1 / outputHeight);
  useDirectRender = gameSettings.upscaler === 'bilinear' &&
    gameSettings.msaaSamples === 0 &&
    targetScale === 1 &&
    !hasPostProcessing();
  if (useDirectRender) {
    lastRenderDimensions = {
      inputWidth: outputWidth,
      inputHeight: outputHeight,
      outputWidth,
      outputHeight
    };
    return;
  }
  const inputWidth = Math.max(1, Math.floor(outputWidth * targetScale));
  const inputHeight = Math.max(1, Math.floor(outputHeight * targetScale));
  sceneRenderTarget.setSize(inputWidth, inputHeight);
  upscaleMaterial.uniforms.uInputSize.value.set(inputWidth, inputHeight);
  upscaleMaterial.uniforms.uOutputSize.value.set(outputWidth, outputHeight);
  lastRenderDimensions = { inputWidth, inputHeight, outputWidth, outputHeight };
}

function hasPostProcessing() {
  return gameSettings.fxaa ||
    gameSettings.sharpening > 0 ||
    gameSettings.chromaticAberration > 0 ||
    gameSettings.filmGrain > 0 ||
    gameSettings.bloom ||
    gameSettings.gamma !== 1;
}

function renderFrame() {
  if (useDirectRender) {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    return;
  }
  renderer.setRenderTarget(sceneRenderTarget);
  renderer.render(scene, camera);
  renderer.setRenderTarget(hasPostProcessing() ? postProcessTarget : null);
  renderer.render(upscaleScene, upscaleCamera);
  if (hasPostProcessing()) {
    postProcessMaterial.uniforms.uTime.value = performance.now() * 0.001;
    renderer.setRenderTarget(null);
    renderer.render(postProcessScene, upscaleCamera);
  }
}

function applyTextureFiltering() {
  const minFilter = gameSettings.textureFiltering === 'trilinear'
    ? THREE.LinearMipmapLinearFilter
    : THREE.LinearFilter;
  scene.traverse((object) => {
    if (!object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (!value?.isTexture) continue;
        value.generateMipmaps = gameSettings.textureFiltering === 'trilinear';
        value.minFilter = minFilter;
        value.magFilter = THREE.LinearFilter;
        value.anisotropy = Math.min(gameSettings.anisotropy, renderer.capabilities.getMaxAnisotropy());
        value.needsUpdate = true;
      }
    }
  });
}

scene.add(new THREE.HemisphereLight(0xe4f1ed, 0x263823, 2.0));
const sun = new THREE.DirectionalLight(0xffefd4, 3.2);
sun.position.set(-120, 180, 90);
sun.castShadow = gameSettings.shadows !== 'off';
function shadowMapSize(quality) {
  return ({
    'very-low': 256,
    low: 512,
    medium: 1024,
    high: 2048,
    ultra: 4096,
    cinematic: 8192
  })[quality] ?? 2048;
}
const initialShadowResolution = Math.min(shadowMapSize(gameSettings.shadows), renderer.capabilities.maxTextureSize);
sun.shadow.mapSize.set(initialShadowResolution, initialShadowResolution);
sun.shadow.camera.left = -260;
sun.shadow.camera.right = 260;
sun.shadow.camera.top = 260;
sun.shadow.camera.bottom = -260;
sun.shadow.bias = -0.00015;
scene.add(sun);

function updateShadowSettings() {
  const enabled = gameSettings.shadows !== 'off';
  renderer.shadowMap.enabled = enabled;
  sun.castShadow = enabled;
  const resolution = Math.min(shadowMapSize(gameSettings.shadows), renderer.capabilities.maxTextureSize);
  if (sun.shadow.mapSize.x !== resolution || sun.shadow.mapSize.y !== resolution) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(resolution, resolution);
  }
  const shadowRadius = gameSettings.shadowDistance / 2;
  sun.shadow.camera.left = -shadowRadius;
  sun.shadow.camera.right = shadowRadius;
  sun.shadow.camera.top = shadowRadius;
  sun.shadow.camera.bottom = -shadowRadius;
  sun.shadow.camera.far = gameSettings.shadowDistance + 300;
  sun.shadow.camera.updateProjectionMatrix();
}

function updateRenderDistance() {
  camera.far = gameSettings.renderDistance;
  camera.updateProjectionMatrix();
  if (gameSettings.fogEnabled) {
    if (!scene.fog) scene.fog = new THREE.FogExp2(0x9baea9, 0.00155);
    scene.fog.density = 2.2 / gameSettings.renderDistance;
  } else {
    scene.fog = null;
  }
}

function applyPostProcessSettings() {
  postProcessMaterial.uniforms.uFxaa.value = gameSettings.fxaa ? 1 : 0;
  postProcessMaterial.uniforms.uSharpen.value = gameSettings.sharpening;
  postProcessMaterial.uniforms.uChromatic.value = gameSettings.chromaticAberration;
  postProcessMaterial.uniforms.uFilmGrain.value = gameSettings.filmGrain;
  postProcessMaterial.uniforms.uBloom.value = gameSettings.bloom ? 1 : 0;
  postProcessMaterial.uniforms.uGamma.value = gameSettings.gamma;
}

function applyGraphicsSettings(previousSettings) {
  if (previousSettings.msaaSamples !== gameSettings.msaaSamples ||
      previousSettings.upscaler !== gameSettings.upscaler) {
    recreateSceneRenderTarget();
  }
  resizeRenderTargets();
  updateShadowSettings();
  updateRenderDistance();
  applyPostProcessSettings();
  camera.fov = gameSettings.cameraFov;
  camera.updateProjectionMatrix();
  lastRenderedAt = 0;
  updateGraphicsStatus();
}

function updateGraphicsStatus() {
  const { inputWidth, inputHeight, outputWidth, outputHeight } = lastRenderDimensions;
  const edgeLimit = maximumRenderEdge(renderer);
  const renderScale = (inputWidth / outputWidth).toFixed(2);
  const method = gameSettings.upscaler === 'fsr1' ? 'FSR 1 EASU' : 'bilinear';
  const aa = sceneRenderTarget.samples ? `${sceneRenderTarget.samples}× MSAA` : 'MSAA off';
  const limited = gameSettings.renderScale - inputWidth / outputWidth > 0.01
    ? ' · capped by GPU edge limit'
    : '';
  const maximumResolution = edgeLimit >= 16384 ? '16K-capable' : '16K not supported on this GPU';
  const requestedShadowSize = shadowMapSize(gameSettings.shadows);
  const appliedShadowSize = Math.min(requestedShadowSize, renderer.capabilities.maxTextureSize);
  const shadowLimit = appliedShadowSize < requestedShadowSize ? ` · shadow map capped to ${appliedShadowSize}px` : '';
  settingsGraphicsStatus.textContent = `${method} · ${outputWidth}×${outputHeight} output · scene ${inputWidth}×${inputHeight} (${renderScale}×) · ${aa} · shadows ${gameSettings.shadows} (${appliedShadowSize}²${shadowLimit}, ${gameSettings.shadowDistance}m range) · view ${gameSettings.renderDistance / 1000} km · ${gameSettings.fpsLimit || 'uncapped'} FPS limit${gameSettings.dynamicResolution ? ` · dynamic ${effectiveRenderScale().toFixed(2)}×` : ''}. GPU edge cap: ${edgeLimit.toLocaleString()}px · ${maximumResolution}.`;
}

function updateDisplayRefreshEstimate(timestamp) {
  if (!refreshSampleStart) refreshSampleStart = timestamp;
  refreshFrameCount++;
  const elapsed = timestamp - refreshSampleStart;
  if (elapsed < 1000) return;
  const refreshRate = Math.round((refreshFrameCount - 1) * 1000 / elapsed);
  const physicalWidth = Math.round(screen.width * (window.devicePixelRatio || 1));
  const physicalHeight = Math.round(screen.height * (window.devicePixelRatio || 1));
  settingsRefreshRate.textContent = `~${refreshRate} Hz · browser cadence`;
  settingsDisplayInfo.textContent = `Display ${physicalWidth}×${physicalHeight} physical pixels · browser animation refresh estimate ${refreshRate} Hz; display mode is system-controlled.`;
  refreshSampleStart = timestamp;
  refreshFrameCount = 0;
}

function updateDynamicResolution(fps) {
  if (!gameSettings.dynamicResolution) return;
  const targetFps = Math.min(
    gameSettings.dynamicResolutionTarget,
    gameSettings.fpsLimit || gameSettings.dynamicResolutionTarget
  );
  const scaleSteps = [0.5, 0.67, 0.75, 0.85, 1, 1.25, 1.5, 2, 4];
  const currentIndex = scaleSteps.indexOf(dynamicRenderScale);
  const nextIndex = fps < targetFps - 3
    ? Math.max(0, currentIndex - 1)
    : fps > targetFps + 6
      ? Math.min(scaleSteps.length - 1, currentIndex + 1)
      : currentIndex;
  if (nextIndex === currentIndex) return;
  dynamicRenderScale = scaleSteps[nextIndex];
  resizeRenderTargets();
  updateGraphicsStatus();
}

const storedTrackId = readLocalStorage('nordschleife-track');
const selectedTrackId = tracks[storedTrackId] ? storedTrackId : 'nordschleife';
const selectedTrack = tracks[selectedTrackId];
trackSelect.value = selectedTrackId;
trackLengthElement.textContent = `${(selectedTrack.length / 1000).toFixed(1)} KM`;
trackTurnsElement.textContent = selectedTrackId === 'nordschleife' ? '73 TURNS' : selectedTrack.category ?? 'CUSTOM LAYOUT';
document.querySelector('#track-stamp-name').innerHTML = `${selectedTrack.name.toUpperCase()}<br />${selectedTrack.length / 1000} KM`;
document.querySelector('#track-stamp-length').textContent = selectedTrackId === 'nordschleife'
  ? 'EST. 1927'
  : selectedTrack.category ? `${selectedTrack.category} · ORIGINAL LAYOUT` : 'CUSTOM CIRCUIT';
const pathCurve = new THREE.CatmullRomCurve3(selectedTrack.controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.18);
const samples = 1600;
const spacedPath = pathCurve.getSpacedPoints(samples);
const startOffset = Math.floor(samples * selectedTrack.startGateProgress);
const path = Array.from({ length: samples }, (_, index) => spacedPath[(index + startOffset) % samples].clone());
let geometricLength = 0;
for (let i = 0; i < samples; i++) {
 geometricLength += path[i].distanceTo(path[(i + 1) % samples]);
}
const worldScale = selectedTrack.length / geometricLength;
path.forEach((point) => point.multiplyScalar(worldScale));
const trackLength = selectedTrack.length;

function elevationProfile(t) {
  const { base, long, medium, short, ripple, crest: crestHeight, dip: dipDepth, rise } = selectedTrack.elevation;
  const wave = (cycles, phase, amplitude) => Math.sin(t * Math.PI * 2 * cycles + phase) * amplitude;
  const bell = (center, width) => {
    const wrapped = Math.abs(((t - center + 0.5) % 1 + 1) % 1 - 0.5);
    return Math.exp(-((wrapped / width) ** 2));
  };
  const crest = bell(0.19, 0.022) * crestHeight;
  const dip = bell(0.47, 0.035) * dipDepth;
  const finalRise = bell(0.82, 0.05) * rise;
  return base + wave(1, 0.35, long) + wave(4, 1.1, medium) + wave(11, 2.4, short) + wave(27, 0.2, ripple) + crest - dip + finalRise;
}

path.forEach((point, index) => {
  point.y = elevationProfile(index / samples);
});

function computeFrameAt(index) {
  const wrapped = (index % samples + samples) % samples;
  const point = path[wrapped];
  const previous = path[(wrapped - 2 + samples) % samples];
  const next = path[(wrapped + 2) % samples];
  const before = path[(wrapped - 1 + samples) % samples];
  const after = path[(wrapped + 1) % samples];
  const tangent = new THREE.Vector3().subVectors(next, previous).normalize();
  const beforeHeading = Math.atan2(point.x - before.x, point.z - before.z);
  const afterHeading = Math.atan2(after.x - point.x, after.z - point.z);
  const angleDelta = Math.atan2(Math.sin(afterHeading - beforeHeading), Math.cos(afterHeading - beforeHeading));
  const horizontalDistance = Math.hypot(after.x - before.x, after.z - before.z);
  const curvature = horizontalDistance > 0 ? angleDelta / horizontalDistance : 0;
  const bankAngle = THREE.MathUtils.clamp(-Math.atan(curvature * selectedTrack.banking), -0.4, 0.4);
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize().applyAxisAngle(tangent, bankAngle);
  const up = new THREE.Vector3().crossVectors(normal, tangent).normalize();
  return { point, tangent, normal, up, y: point.y, curvature, bankAngle };
}

const frameCache = Array.from({ length: samples }, (_, index) => computeFrameAt(index));
function frameAt(index) {
  return frameCache[(index % samples + samples) % samples];
}

function makeStrip(width, heightOffset, material, options = {}) {
  const positions = [];
  const uv = [];
  const indices = [];
  const sides = options.sides ?? 1;
  for (let i = 0; i <= samples; i++) {
    const index = i % samples;
    const { point, normal, up, y } = frameAt(index);
    for (let side = 0; side <= sides; side++) {
      const ratio = side / sides;
      const lateral = (ratio - 0.5) * width;
      positions.push(
        point.x + normal.x * lateral + up.x * heightOffset,
        y + normal.y * lateral + up.y * heightOffset,
        point.z + normal.z * lateral + up.z * heightOffset
      );
      uv.push(ratio * 3, i / samples * 80);
    }
  }
  for (let i = 0; i < samples; i++) {
    for (let side = 0; side < sides; side++) {
      const a = i * (sides + 1) + side;
      const b = a + sides + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  scene.add(mesh);
  return mesh;
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(24000, 24000),
  new THREE.MeshStandardMaterial({ color: selectedTrack.groundColor ?? 0x3e603d, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -28;
ground.receiveShadow = true;
scene.add(ground);

const roadHalfWidth = (selectedTrack.roadWidth ?? 18.5) / 2;
const trackSurface = selectedTrack.surface ?? 'asphalt';
const shoulderMaterial = new THREE.MeshStandardMaterial({
  color: selectedTrack.shoulderColor ?? 0x5e7650,
  roughness: 1,
  side: THREE.DoubleSide
});
makeStrip(170, -0.85, new THREE.MeshStandardMaterial({ color: selectedTrack.groundColor ?? 0x466344, roughness: 1, side: THREE.DoubleSide }));
makeStrip(35, -0.02, shoulderMaterial);
makeStrip(roadHalfWidth * 2, 0.025, new THREE.MeshStandardMaterial({
  color: selectedTrack.roadColor ?? 0x777a76,
  roughness: trackSurface === 'asphalt' ? 0.92 : 1,
  side: THREE.DoubleSide
}));

const kerbMatRed = new THREE.MeshStandardMaterial({
  color: trackSurface === 'asphalt' ? 0xc13e35 : 0x9a7850,
  roughness: 0.75,
  side: THREE.DoubleSide
});
const kerbMatWhite = new THREE.MeshStandardMaterial({
  color: trackSurface === 'asphalt' ? 0xe7e4dc : 0xb0a17e,
  roughness: 0.75,
  side: THREE.DoubleSide
});
const kerbWidth = 0.85;
const kerbBuffers = new Map([
  [kerbMatRed, { positions: [], indices: [] }],
  [kerbMatWhite, { positions: [], indices: [] }]
]);
for (let i = 0; i < samples; i += 4) {
  const stripe = Math.floor(i / 4) % 2 === 0;
  const material = stripe ? kerbMatRed : kerbMatWhite;
  for (const sign of [-1, 1]) {
    const center = sign * (roadHalfWidth + 0.3);
    const buffer = kerbBuffers.get(material);
    const vertexOffset = buffer.positions.length / 3;
    for (const [offsetIndex, lateral] of [[i, center - kerbWidth / 2], [i, center + kerbWidth / 2], [Math.min(i + 4, samples), center - kerbWidth / 2], [Math.min(i + 4, samples), center + kerbWidth / 2]]) {
      const index = offsetIndex % samples;
      const { point, normal, up } = frameAt(index);
      buffer.positions.push(
        point.x + normal.x * lateral + up.x * 0.08,
        point.y + normal.y * lateral + up.y * 0.08,
        point.z + normal.z * lateral + up.z * 0.08
      );
    }
    buffer.indices.push(
      vertexOffset, vertexOffset + 2, vertexOffset + 1,
      vertexOffset + 2, vertexOffset + 3, vertexOffset + 1
    );
  }
}
for (const [material, buffer] of kerbBuffers) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(buffer.positions, 3));
  geometry.setIndex(buffer.indices);
  geometry.computeVertexNormals();
  const kerb = new THREE.Mesh(geometry, material);
  kerb.receiveShadow = false;
  kerb.castShadow = false;
  scene.add(kerb);
}

const barrierMaterial = new THREE.MeshStandardMaterial({ color: 0x9b9c96, roughness: 0.55, metalness: 0.45 });
const barrierPostMaterial = new THREE.MeshStandardMaterial({ color: 0x777b76, roughness: 0.6, metalness: 0.35 });
const postGeometry = new THREE.BoxGeometry(0.18, 1.05, 0.18);
const railGeometry = new THREE.BoxGeometry(0.2, 0.19, 3.2);
const postMesh = new THREE.InstancedMesh(postGeometry, barrierPostMaterial, 1900);
const railMesh = new THREE.InstancedMesh(railGeometry, barrierMaterial, 1900);
postMesh.castShadow = false;
railMesh.castShadow = false;
const transform = new THREE.Object3D();
let postCount = 0;
let railCount = 0;
for (let i = 0; i < samples; i += 3) {
  const { point, normal, up, tangent } = frameAt(i);
  const basis = new THREE.Matrix4().makeBasis(normal.clone().negate(), up, tangent);
  transform.quaternion.setFromRotationMatrix(basis);
  for (const sign of [-1, 1]) {
    const barrierOffset = roadHalfWidth + 3.25;
    const x = point.x + normal.x * sign * barrierOffset;
    const offsetY = point.y + normal.y * sign * barrierOffset;
    const z = point.z + normal.z * sign * barrierOffset;
    transform.position.set(x, offsetY + up.y * 0.48, z + up.z * 0.48);
    transform.position.x += up.x * 0.48;
    transform.updateMatrix();
    postMesh.setMatrixAt(postCount++, transform.matrix);
    transform.position.addScaledVector(up, 0.92 - 0.48);
    transform.scale.set(1, 1, 0.65);
    transform.updateMatrix();
    railMesh.setMatrixAt(railCount++, transform.matrix);
    transform.scale.set(1, 1, 1);
  }
}
postMesh.count = postCount;
railMesh.count = railCount;
scene.add(postMesh, railMesh);

const treeTrunkGeometry = new THREE.CylinderGeometry(0.12, 0.2, 2.4, 5);
const treeCrownGeometry = new THREE.ConeGeometry(1.3, 4.3, 6);
const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x43382a, roughness: 1 });
const foliageMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x244328, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: 0x315331, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: 0x3c5b36, roughness: 1 })
];
const trunkMesh = new THREE.InstancedMesh(treeTrunkGeometry, trunkMaterial, 1700);
const crownMeshes = foliageMaterials.map((material) => new THREE.InstancedMesh(treeCrownGeometry, material, 600));
let treeCount = 0;
const crownCounts = [0, 0, 0];
let seed = 8723;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
for (let i = 0; i < samples; i += 2) {
  const { point, normal, up } = frameAt(i);
  for (const sign of [-1, 1]) {
    const lateral = sign * (17 + random() * 45);
    const x = point.x + normal.x * lateral;
    const z = point.z + normal.z * lateral;
    const scale = 0.75 + random() * 0.75;
    transform.position.set(x, point.y + normal.y * lateral + scale * 1.2 - 0.2, z);
    transform.scale.set(scale, scale, scale);
    transform.rotation.set(0, random() * Math.PI, 0);
    transform.updateMatrix();
    trunkMesh.setMatrixAt(treeCount++, transform.matrix);
    const crownIndex = Math.floor(random() * crownMeshes.length);
    transform.position.y = point.y + normal.y * lateral + scale * 3.6;
    transform.updateMatrix();
    crownMeshes[crownIndex].setMatrixAt(crownCounts[crownIndex]++, transform.matrix);
  }
}
trunkMesh.count = treeCount;
trunkMesh.castShadow = false;
trunkMesh.receiveShadow = false;
scene.add(trunkMesh);
crownMeshes.forEach((mesh, index) => {
  mesh.count = crownCounts[index];
  mesh.castShadow = false;
  scene.add(mesh);
});

const trackWorldObjects = scene.children.filter((child) => child.isMesh || child.isInstancedMesh);
const garageEnvironment = new THREE.Group();
const garageFloorMat = new THREE.MeshStandardMaterial({ color: 0x202723, metalness: 0.28, roughness: 0.72 });
const garageWallMat = new THREE.MeshStandardMaterial({ color: 0x353c38, metalness: 0.18, roughness: 0.82 });
const garageAccentMat = new THREE.MeshStandardMaterial({ color: 0xd5ff39, emissive: 0x42520d, emissiveIntensity: 0.35, roughness: 0.5 });
const garageFloor = new THREE.Mesh(new THREE.PlaneGeometry(34, 30), garageFloorMat);
garageFloor.rotation.x = -Math.PI / 2;
garageFloor.position.y = -0.65;
garageFloor.receiveShadow = true;
garageEnvironment.add(garageFloor);
const garageBackWall = new THREE.Mesh(new THREE.BoxGeometry(34, 10, 0.7), garageWallMat);
garageBackWall.position.set(0, 4.3, -13);
garageEnvironment.add(garageBackWall);
for (const x of [-16.5, 16.5]) {
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10, 26), garageWallMat);
  sideWall.position.set(x, 4.3, 0);
  garageEnvironment.add(sideWall);
}
const liftBase = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.3, 64), garageAccentMat);
liftBase.position.y = -0.42;
garageEnvironment.add(liftBase);
const displayPad = new THREE.Mesh(new THREE.CylinderGeometry(4.95, 4.95, 0.35, 64), garageFloorMat);
displayPad.position.y = -0.22;
garageEnvironment.add(displayPad);
const lightStripMat = new THREE.MeshStandardMaterial({ color: 0xf0f0d7, emissive: 0xdde8c2, emissiveIntensity: 1.4 });
for (const x of [-9, -3, 3, 9]) {
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 8), lightStripMat);
  strip.position.set(x, 9.2, -4);
  garageEnvironment.add(strip);
}
scene.add(garageEnvironment);
garageEnvironment.visible = true;

const DRAG_GRID_START_Z = 0;
const DRAG_LANES = [-7.5, -2.5, 2.5, 7.5];
const dragEnvironment = new THREE.Group();
const longestDragDistance = Math.max(...dragEvents.map(({ distance }) => distance));
const dragRoadLength = longestDragDistance + 120;
const dragRoadCenter = longestDragDistance / 2 - 10;
const dragGrass = new THREE.Mesh(
  new THREE.PlaneGeometry(520, dragRoadLength + 100),
  new THREE.MeshStandardMaterial({ color: 0x29432c, roughness: 1 })
);
dragGrass.rotation.x = -Math.PI / 2;
dragGrass.position.set(0, -0.8, dragRoadCenter);
dragGrass.receiveShadow = true;
dragEnvironment.add(dragGrass);
const dragAsphalt = new THREE.Mesh(
  new THREE.PlaneGeometry(26, dragRoadLength),
  new THREE.MeshStandardMaterial({ color: 0x343936, roughness: 0.94 })
);
dragAsphalt.rotation.x = -Math.PI / 2;
dragAsphalt.position.set(0, -0.04, dragRoadCenter);
dragAsphalt.receiveShadow = true;
dragEnvironment.add(dragAsphalt);
const dragBarrierMaterial = new THREE.MeshStandardMaterial({ color: 0x777e78, metalness: 0.45, roughness: 0.55 });
for (const x of [-13.4, 13.4]) {
  const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, dragRoadLength), dragBarrierMaterial);
  barrier.position.set(x, 0.55, dragRoadCenter);
  barrier.castShadow = true;
  dragEnvironment.add(barrier);
}
const laneLineMaterial = new THREE.MeshStandardMaterial({ color: 0xd8ded5, roughness: 0.8 });
for (const x of [-10.2, -5, 0, 5, 10.2]) {
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, dragRoadLength), laneLineMaterial);
  line.position.set(x, 0.005, dragRoadCenter);
  dragEnvironment.add(line);
}
const startLine = new THREE.Group();
for (let index = 0; index < 32; index++) {
  const tile = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.035, 0.6),
    new THREE.MeshStandardMaterial({ color: index % 2 ? 0xf0f0e9 : 0x171a18, roughness: 0.8 })
  );
  tile.position.set(-12.4 + index * 0.8, 0.015, DRAG_GRID_START_Z);
  startLine.add(tile);
}
dragEnvironment.add(startLine);
const dragFinishMarker = new THREE.Group();
for (let index = 0; index < 32; index++) {
  const tile = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.035, 0.6),
    new THREE.MeshStandardMaterial({ color: index % 2 ? 0x171a18 : 0xf0f0e9, roughness: 0.8 })
  );
  tile.position.set(-12.4 + index * 0.8, 0.015, 0);
  dragFinishMarker.add(tile);
}
const finishFrameMaterial = new THREE.MeshStandardMaterial({ color: 0xd5ff39, metalness: 0.38, roughness: 0.34 });
for (const x of [-12.2, 12.2]) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.2, 0.28), finishFrameMaterial);
  post.position.set(x, 3.1, 0);
  dragFinishMarker.add(post);
}
const finishBeam = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.32, 0.34), finishFrameMaterial);
finishBeam.position.y = 6.15;
dragFinishMarker.add(finishBeam);
dragEnvironment.add(dragFinishMarker);
const treePoleMaterial = new THREE.MeshStandardMaterial({ color: 0x343934, metalness: 0.35, roughness: 0.7 });
const treeHead = new THREE.Group();
const treePole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.2, 0.16), treePoleMaterial);
treePole.position.set(11.6, 2.6, -8);
treeHead.add(treePole);
const treeHousing = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.5), treePoleMaterial);
treeHousing.position.set(11.6, 5.25, -8);
treeHead.add(treeHousing);
for (let index = 0; index < 4; index++) {
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshStandardMaterial({
      color: [0xff493d, 0xffbd39, 0xffbd39, 0xd5ff39][index],
      emissive: [0x6a0904, 0x614308, 0x614308, 0x41590a][index],
      emissiveIntensity: 0.9
    })
  );
  bulb.position.set(11.2 + index * 0.28, 5.25, -7.72);
  treeHead.add(bulb);
}
dragEnvironment.add(treeHead);
scene.add(dragEnvironment);
dragEnvironment.visible = false;

const car = new THREE.Group();
scene.add(car);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8dbd4, metalness: 0.68, roughness: 0.26, side: THREE.DoubleSide });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x111515, metalness: 0.35, roughness: 0.4 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x20363c, metalness: 0.65, roughness: 0.18, side: THREE.DoubleSide });
const redMat = new THREE.MeshStandardMaterial({ color: 0xd72b1e, emissive: 0x6a0802, emissiveIntensity: 0.7 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f0e9, emissive: 0x46443d, emissiveIntensity: 0.15 });
const rubberMat = new THREE.MeshStandardMaterial({ color: 0x101212, roughness: 0.94 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xa9aea9, metalness: 0.82, roughness: 0.24 });
const grilleMat = new THREE.MeshStandardMaterial({ color: 0x090c0c, roughness: 0.72 });
function createCarShell(modelId) {
  const profile = modelProfiles[modelId] ?? modelProfiles['911'];
  const [nose, frontArch, frontDoor, center, rearDoor, rearArch, tail, rearClip] = profile.widths;
  const stations = [
    { z: -2.2, width: nose, low: 0.56, high: 0.86 },
    { z: -1.85, width: frontArch, low: 0.53, high: 0.98 },
    { z: -1.1, width: frontDoor, low: 0.52, high: 1.04 },
    { z: 0, width: center, low: 0.52, high: 1.02 },
    { z: 0.85, width: rearDoor, low: 0.54, high: 0.9 },
    { z: 1.55, width: rearArch, low: 0.55, high: 0.82 },
    { z: 1.98, width: tail, low: 0.57, high: 0.77 },
    { z: 2.2, width: rearClip, low: 0.6, high: 0.72 }
  ].map((station) => ({
    z: station.z * profile.length,
    width: station.width,
    low: station.low,
    high: station.low + (station.high - station.low) * profile.roofHeight
  }));
  const outline = [[-0.82, 0], [0.82, 0], [1, 0.12], [0.98, 0.72], [0.78, 1], [-0.78, 1], [-0.98, 0.72], [-1, 0.12]];
  const vertices = [];
  const indices = [];
  for (const { z, width, low, high } of stations) {
    for (const [xRatio, yRatio] of outline) {
      vertices.push(xRatio * width, low + (high - low) * yRatio, z);
    }
  }
  for (let station = 0; station < stations.length - 1; station++) {
    for (let edge = 0; edge < outline.length; edge++) {
      const next = (edge + 1) % outline.length;
      const a = station * outline.length + edge;
      const b = (station + 1) * outline.length + edge;
      const c = station * outline.length + next;
      const d = (station + 1) * outline.length + next;
      indices.push(a, b, c, c, b, d);
    }
  }
  const rearCenter = vertices.length / 3;
  vertices.push(0, (stations[0].low + stations[0].high) / 2, stations[0].z);
  const frontCenter = vertices.length / 3;
  const lastStation = stations[stations.length - 1];
  vertices.push(0, (lastStation.low + lastStation.high) / 2, lastStation.z);
  const frontRing = (stations.length - 1) * outline.length;
  for (let edge = 0; edge < outline.length; edge++) {
    const next = (edge + 1) % outline.length;
    indices.push(rearCenter, next, edge);
    indices.push(frontCenter, frontRing + edge, frontRing + next);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function carPart(geometry, material, position, parent = car) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function carQuad(parent, vertices, material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices.flat(), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildCarModel(parent, paint, modelId = '911') {
  const wheels = [];
  const profile = modelProfiles[modelId] ?? modelProfiles['911'];
  const part = (geometry, material, position, target = parent) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    target.add(mesh);
    return mesh;
  };
  part(createCarShell(modelId), paint, [0, 0, 0]);
  const frontGlassZ = profile.cabinZ + profile.cabinLength * 0.47;
  const rearGlassZ = profile.cabinZ - profile.cabinLength * 0.48;
  const frontRoofZ = profile.cabinZ + profile.cabinLength * 0.24;
  const rearRoofZ = profile.cabinZ - profile.cabinLength * 0.24;
  const roofY = 1.11 + 0.32 * profile.roofHeight;
  const beltY = 1.02;
  const roofHalfWidth = profile.cabinWidth * 0.82;
  const beltHalfWidth = profile.cabinWidth;
  if (profile.bodyStyle === 'wagon') {
    part(new THREE.BoxGeometry(roofHalfWidth * 2, 0.075, profile.cabinLength * 0.76), paint, [0, roofY, profile.cabinZ - profile.cabinLength * 0.035]);
    for (const sign of [-1, 1]) {
      part(new THREE.BoxGeometry(0.035, 0.055, profile.cabinLength * 0.76), rimMat, [sign * roofHalfWidth * 0.78, roofY + 0.045, profile.cabinZ - profile.cabinLength * 0.035]);
    }
  }
  const canopy = part(new THREE.SphereGeometry(1, 20, 12), glassMat, [0, roofY - 0.2, profile.cabinZ]);
  canopy.scale.set(roofHalfWidth, 0.23 * profile.roofHeight, profile.cabinLength * 0.39);
  carQuad(parent, [
    [-beltHalfWidth, beltY, frontGlassZ], [beltHalfWidth, beltY, frontGlassZ],
    [roofHalfWidth, roofY, frontRoofZ], [-roofHalfWidth, roofY, frontRoofZ]
  ], glassMat);
  carQuad(parent, [
    [beltHalfWidth, beltY, rearGlassZ], [-beltHalfWidth, beltY, rearGlassZ],
    [-roofHalfWidth, roofY, rearRoofZ], [roofHalfWidth, roofY, rearRoofZ]
  ], glassMat);
  for (const sign of [-1, 1]) {
    carQuad(parent, [
      [sign * beltHalfWidth, beltY, frontGlassZ], [sign * beltHalfWidth, beltY, rearGlassZ],
      [sign * roofHalfWidth, roofY, rearRoofZ], [sign * roofHalfWidth, roofY, frontRoofZ]
    ], glassMat);
    part(new THREE.BoxGeometry(0.2, 0.11, 0.28), paint, [sign * (profile.widths[2] + 0.04), 1.08, frontGlassZ - 0.12]);
  }
  const frontZ = 2.18 * profile.length;
  const rearZ = -2.15 * profile.length;
  const noseWidth = profile.widths[0];
  const noseY = 0.8;
  part(new THREE.BoxGeometry(1.85 * profile.widths[2], 0.1, 0.12), darkMat, [0, 0.57, frontZ - 0.04]);
  part(new THREE.BoxGeometry(1.95 * profile.widths[5], 0.15, 0.17), darkMat, [0, 0.54, rearZ + 0.08]);
  part(new THREE.BoxGeometry(1.8 * profile.widths[5], 0.1, 0.34), darkMat, [0, 0.56, rearZ]);

  const grilleWidth = profile.grille.includes('kidney') ? 0.78 : profile.grille === 'panamericana' ? 0.8 : 1.18 * noseWidth;
  const grilleHeight = profile.grille === 'kidney-tall' ? 0.48 : profile.grille === 'panamericana' ? 0.55 : 0.3;
  const grilleY = profile.grille.includes('kidney') ? 0.76 : 0.7;
  if (profile.grille.includes('kidney')) {
    for (const x of [-0.22, 0.22]) {
      part(new THREE.BoxGeometry(0.36, grilleHeight, 0.08), grilleMat, [x, grilleY, frontZ - 0.03]);
      for (let slat = -1; slat <= 1; slat++) {
        part(new THREE.BoxGeometry(0.025, grilleHeight * 0.82, 0.025), rimMat, [x + slat * 0.09, grilleY, frontZ + 0.015]);
      }
    }
  } else {
    part(new THREE.BoxGeometry(grilleWidth, grilleHeight, 0.08), grilleMat, [0, grilleY, frontZ - 0.03]);
    const slatCount = profile.grille === 'panamericana' ? 7 : profile.grille === 'triple' ? 3 : 0;
    for (let slat = 0; slat < slatCount; slat++) {
      const x = (slat - (slatCount - 1) / 2) * (grilleWidth / (slatCount + 1));
      part(new THREE.BoxGeometry(profile.grille === 'panamericana' ? 0.035 : 0.025, grilleHeight * 0.84, 0.025), rimMat, [x, grilleY, frontZ + 0.015]);
    }
    if (profile.grille === 'mustang') {
      part(new THREE.BoxGeometry(0.32, 0.035, 0.03), rimMat, [0, grilleY, frontZ + 0.035]);
      part(new THREE.BoxGeometry(0.32, 0.035, 0.03), rimMat, [0, grilleY - 0.09, frontZ + 0.035]);
    }
  }
  part(new THREE.BoxGeometry(1.9 * profile.widths[2], 0.08, 0.36), darkMat, [0, 0.55, frontZ + 0.03]);

  for (const sign of [-1, 1]) {
    const x = sign * noseWidth * 0.69;
    if (profile.nose === 'round' || profile.nose === 'gtr') {
      const light = part(new THREE.SphereGeometry(profile.nose === 'gtr' ? 0.17 : 0.14, 14, 10), whiteMat, [x, noseY, frontZ - 0.14]);
      light.scale.set(1, 0.65, 0.32);
    } else {
      const headlight = part(
        new THREE.BoxGeometry(profile.nose === 'mustang' ? 0.44 : 0.38, 0.085, 0.1),
        whiteMat,
        [x, noseY, frontZ - 0.14]
      );
      headlight.rotation.z = sign * (profile.nose === 'swept' || profile.nose === 'angular' ? -0.16 : 0);
    }
    if (profile.nose === 'gtr') {
      part(new THREE.BoxGeometry(0.2, 0.2, 0.08), whiteMat, [sign * 0.43, 0.68, frontZ - 0.12]);
    }
    if (profile.tail === 'quad-round') {
      for (const dx of [-0.13, 0.13]) {
        const lamp = part(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 16), redMat, [sign * 0.68 + dx, 0.84, rearZ - 0.015]);
        lamp.rotation.x = Math.PI / 2;
      }
    } else if (profile.tail === 'tri-bar') {
      for (let bar = 0; bar < 3; bar++) {
        part(new THREE.BoxGeometry(0.075, 0.24, 0.07), redMat, [sign * 0.75 + sign * bar * 0.09, 0.84, rearZ - 0.015]);
      }
    } else if (profile.tail === 'civic-c') {
      part(new THREE.BoxGeometry(0.08, 0.29, 0.08), redMat, [sign * 0.87, 0.86, rearZ - 0.015]);
      part(new THREE.BoxGeometry(0.2, 0.07, 0.08), redMat, [sign * 0.77, 0.99, rearZ - 0.015]);
      part(new THREE.BoxGeometry(0.2, 0.07, 0.08), redMat, [sign * 0.77, 0.73, rearZ - 0.015]);
    } else {
      part(new THREE.BoxGeometry(profile.tail === 'lightbar' ? 0.9 : 0.42, 0.105, 0.08), redMat, [sign * (profile.tail === 'lightbar' ? 0.42 : 0.67), 0.85, rearZ - 0.015]);
    }
  }
  if (profile.tail === 'lightbar') part(new THREE.BoxGeometry(0.82, 0.07, 0.08), redMat, [0, 0.87, rearZ - 0.015]);
  if (profile.tail === 'wagon-bar') {
    part(new THREE.BoxGeometry(1.42, 0.13, 0.08), redMat, [0, 0.89, rearZ - 0.015]);
    part(new THREE.BoxGeometry(0.13, 0.25, 0.08), redMat, [-0.69, 0.76, rearZ - 0.015]);
    part(new THREE.BoxGeometry(0.13, 0.25, 0.08), redMat, [0.69, 0.76, rearZ - 0.015]);
    part(new THREE.BoxGeometry(profile.cabinWidth * 1.45, 0.12, 0.09), darkMat, [0, 0.96, rearZ + 0.08]);
  }

  const frontAxleZ = profile.wheelbase;
  const rearAxleZ = -profile.wheelbase;
  for (const sign of [-1, 1]) {
    if (profile.side === '911-intake' || profile.side === 'gtr-intake' || profile.side === 'mid-intake') {
      const intakeZ = profile.side === '911-intake' ? rearAxleZ + 0.48 : profile.side === 'mid-intake' ? 0.05 : -0.1;
      part(new THREE.BoxGeometry(0.075, 0.24, profile.side === 'gtr-intake' ? 0.56 : 0.38), grilleMat, [sign * (profile.widths[5] + 0.01), 0.79, intakeZ]);
      part(new THREE.BoxGeometry(0.035, 0.12, 0.25), rimMat, [sign * (profile.widths[5] + 0.025), 0.79, intakeZ]);
    } else if (profile.side === 'gill') {
      for (let gill = 0; gill < 3; gill++) {
        const trim = part(new THREE.BoxGeometry(0.045, 0.18, 0.055), rimMat, [sign * 1.01, 0.83, 0.2 - gill * 0.12]);
        trim.rotation.y = sign * 0.2;
      }
    } else if (profile.side === 'mustang-scoop') {
      part(new THREE.BoxGeometry(0.07, 0.2, 0.48), darkMat, [sign * 1.02, 0.82, -0.25]);
    }
    if (profile.side === 'four-door') {
      for (const seamZ of [-0.38, 0.55]) {
        part(new THREE.BoxGeometry(0.025, 0.35, 0.025), darkMat, [sign * 1.015, 0.82, seamZ]);
      }
    }
    const skirt = part(new THREE.BoxGeometry(0.075, 0.11, 1.48 * profile.length), darkMat, [sign * (profile.widths[3] + 0.015), 0.59, -0.05]);
    skirt.rotation.y = sign * 0.015;
    part(new THREE.BoxGeometry(0.07, 0.1, 0.28), paint, [sign * (profile.widths[1] + 0.025), 0.76, frontAxleZ]);
    part(new THREE.BoxGeometry(0.07, 0.1, 0.28), paint, [sign * (profile.widths[5] + 0.025), 0.76, rearAxleZ]);
    part(new THREE.BoxGeometry(0.055, 0.08, 0.58), darkMat, [sign * (profile.cabinWidth + 0.02), 0.66, profile.cabinZ]);
    part(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10), darkMat, [sign * (profile.cabinWidth + 0.14), roofY - 0.03, rearGlassZ + 0.08]);
  }
  if (profile.wing !== 'lip') {
    const wingHeight = profile.wing === 'hatch' ? 1.72 : profile.wing === 'cup' ? 1.38 : 1.48;
    const wingWidth = profile.wing === 'hatch' ? 1.72 : profile.wing === 'swan' ? 1.82 : 2.06;
    const wing = part(new THREE.BoxGeometry(wingWidth, 0.11, profile.wing === 'hatch' ? 0.26 : 0.38), paint, [0, wingHeight, rearZ + 0.22]);
    wing.rotation.x = -0.06;
    parent.userData.wing = wing;
    for (const x of [-0.62, 0.62]) {
      part(new THREE.BoxGeometry(0.075, wingHeight - 1.03, 0.08), darkMat, [x, (wingHeight + 1.03) / 2, rearZ + 0.28]);
    }
  } else {
    const wing = part(new THREE.BoxGeometry(1.68, 0.1, 0.22), paint, [0, 1.02, rearZ + 0.25]);
    parent.userData.wing = wing;
  }
  if (profile.grille.includes('kidney') || profile.grille === 'panamericana') {
    for (const sign of [-1, 1]) {
      const canard = part(new THREE.BoxGeometry(0.13, 0.19, 0.08), paint, [sign * 0.91, 0.7, frontZ + 0.01]);
      canard.rotation.z = sign * 0.18;
    }
  }
  if (profile.nose === 'gtr' || profile.nose === 'mustang') {
    part(new THREE.BoxGeometry(0.16, 0.13, 1.08), paint, [0, 1.08, 0.7]);
  }

  const tireGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 20);
  const hubGeometry = new THREE.CylinderGeometry(0.21, 0.21, 0.315, 16);
  for (const x of [-profile.track, profile.track]) {
    for (const z of [rearAxleZ, frontAxleZ]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.47, z);
      parent.add(pivot);
      const tire = part(tireGeometry, rubberMat, [0, 0, 0], pivot);
      tire.rotation.z = Math.PI / 2;
      const hub = part(hubGeometry, rimMat, [0, 0, 0], pivot);
      hub.rotation.z = Math.PI / 2;
      wheels.push({ pivot, tire, isFront: z === frontAxleZ });
    }
  }
  return wheels;
}

let wheelMeshes = buildCarModel(car, bodyMat, '911');

function createRival(index, count, rivalId, rivalVehicle) {
  const group = new THREE.Group();
  const color = [0x1767a6, 0xd13826, 0xe6e1d3, 0x4c6c47, 0x8e3f77, 0xc28b27][index % 6];
  const rivalBody = new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.35, side: THREE.DoubleSide });
  const wheels = buildCarModel(group, rivalBody, rivalVehicle.model);
  scene.add(group);
  const distance = (index - (count - 1) / 2) * 11;
  const lane = index % 2 === 0 ? -3.1 : 3.1;
  const pace = Math.min(vehicle.maxSpeed * (0.94 + random() * 0.13), rivalVehicle.maxSpeed * (1.01 + random() * 0.04));
  return {
    group,
    wheels,
    trackPose: createTrackPose(),
    material: rivalBody,
    distance,
    lane,
    speed: 0,
    acceleration: rivalVehicle.acceleration,
    power: rivalVehicle.power,
    mass: rivalVehicle.mass,
    tireForceLimit: rivalVehicle.mass * 9.81 * rivalVehicle.maxLateralG,
    targetSpeed: pace,
    carId: rivalId
  };
}

function disposeRival(rival) {
  scene.remove(rival.group);
  rival.group.traverse((object) => object.geometry?.dispose());
  rival.material.dispose();
}

function setGrid() {
  rivals.forEach(disposeRival);
  const classEntries = Object.entries(vehicles).filter(([, rivalVehicle]) => rivalVehicle.className === vehicle.className);
  const requestedRivals = Math.max(0, Number(opponentSelect.value) - 1);
  const rivalEntries = selectRivalEntries(classEntries, activeGarageCar.id, requestedRivals);
  rivals = rivalEntries.map(([rivalId, rivalVehicle], index) =>
    createRival(index, rivalEntries.length, rivalId, rivalVehicle)
  );
}

function setDragGrid() {
  rivals.forEach(disposeRival);
  const classEntries = Object.entries(vehicles).filter(([, rivalVehicle]) => rivalVehicle.className === vehicle.className);
  const rivalEntries = selectRivalEntries(classEntries, activeGarageCar.id, DRAG_LANES.length - 1);
  rivals = rivalEntries.map(([rivalId, rivalVehicle], index) =>
    createRival(index, rivalEntries.length, rivalId, rivalVehicle)
  );
  rivals.forEach((rival, index) => {
    rival.distance = 0;
    rival.speed = 0;
    rival.dragLane = DRAG_LANES[index];
    rival.group.position.set(rival.dragLane, 0.02, DRAG_GRID_START_Z);
    rival.group.rotation.set(0, 0, 0);
  });
}

function updateRivals(dt) {
  for (const rival of rivals) {
    const requestedForce = rival.acceleration * rival.mass;
    const driveForce = calculatePowerLimitedDriveForce({
      powerHp: rival.power,
      speed: rival.speed,
      requestedForce,
      tireForceLimit: rival.tireForceLimit
    });
    rival.speed = Math.min(rival.targetSpeed, rival.speed + driveForce / rival.mass * dt);
    rival.distance += rival.speed * dt;
    const pose = pointAtProgress(rival.distance / trackLength, rival.trackPose);
    rival.group.position.set(
      pose.point.x + pose.normal.x * rival.lane,
      pose.y + pose.normal.y * rival.lane + 0.12,
      pose.point.z + pose.normal.z * rival.lane
    );
    rival.group.rotation.set(
      -Math.atan2(pose.tangent.y, Math.hypot(pose.tangent.x, pose.tangent.z)),
      Math.atan2(pose.tangent.x, pose.tangent.z),
      pose.bankAngle
    );
    for (const wheel of rival.wheels) wheel.tire.rotation.x -= rival.speed * dt / 0.42;
  }
}

function updateDragRivals(dt) {
  for (const rival of rivals) {
    const requestedForce = rival.acceleration * rival.mass;
    const driveForce = calculatePowerLimitedDriveForce({
      powerHp: rival.power,
      speed: rival.speed,
      requestedForce,
      tireForceLimit: rival.tireForceLimit
    });
    rival.speed = Math.min(rival.targetSpeed, rival.speed + driveForce / rival.mass * dt);
    rival.distance += rival.speed * dt;
    rival.group.position.set(rival.dragLane, 0.02, DRAG_GRID_START_Z + rival.distance);
    for (const wheel of rival.wheels) wheel.tire.rotation.x -= rival.speed * dt / 0.42;
  }
}

const signMat = new THREE.MeshStandardMaterial({ color: 0xd4e1d4, roughness: 0.8 });
const signPoleMat = new THREE.MeshStandardMaterial({ color: 0x585f59, roughness: 0.8 });
for (let i = 0; i < 80; i++) {
  const index = Math.floor(i / 80 * samples);
  const { point, normal, y } = frameAt(index);
  const sign = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.13), signMat);
  board.position.y = 2.5;
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.6, 0.09), signPoleMat);
  pole.position.y = 0.9;
  sign.add(board, pole);
  sign.position.set(point.x + normal.x * 17, y + normal.y * 17, point.z + normal.z * 17);
  sign.rotation.y = Math.atan2(normal.x, normal.z);
  scene.add(sign);
}

const nordschleifeCorners = [
  ['HATZENBACH', 0.015], ['QUERENBACH', 0.055], ['FLUGPLATZ', 0.092], ['SCHWEDENKREUZ', 0.14],
  ['AREMBERG', 0.18], ['FUCHSRÖHRE', 0.23], ['ADENAUER FORST', 0.285], ['METZGESFELD', 0.34],
  ['KALLENHARD', 0.39], ['WEHRSEIFEN', 0.44], ['BREIDSCHEID', 0.49], ['EX-MÜHLE', 0.54],
  ['BERGWERK', 0.59], ['KLOSTERTAL', 0.65], ['HOHE ACHT', 0.7], ['WIPPERMANN', 0.75],
  ['BRÜNNCHEN', 0.8], ['PFLANZGARTEN', 0.84], ['SCHWALBENSCHWANZ', 0.89], ['DOTTTINGER HÖHE', 0.94]
];
const corners = selectedTrackId === 'nordschleife'
  ? nordschleifeCorners
  : Array.from({ length: 14 }, (_, index) => [`${selectedTrack.name.split(' ')[0].toUpperCase()} TURN ${index + 1}`, index / 14]);

const inductions = inductionTypes;
const tireCompounds = [
  { name: 'Road', grip: 0.92 },
  { name: 'Sport', grip: 1 },
  { name: 'Slick', grip: 1.13 }
];
const tuneSpecs = [
  { group: 'Engine', key: 'ecu', label: 'ECU calibration', min: -5, max: 15, step: 1, value: 0, unit: '%' },
  { group: 'Engine', key: 'intake', label: 'Intake flow', min: 0, max: 10, step: 1, value: 0, unit: '%' },
  { group: 'Engine', key: 'exhaust', label: 'Exhaust flow', min: 0, max: 15, step: 1, value: 0, unit: '%' },
  { group: 'Engine', key: 'camshaft', label: 'Camshaft profile', min: -5, max: 15, step: 1, value: 0, unit: '%' },
  { group: 'Engine', key: 'fuel', label: 'Fuel system', min: -5, max: 15, step: 1, value: 0, unit: '%' },
  { group: 'Engine', key: 'ignition', label: 'Ignition timing', min: -5, max: 15, step: 1, value: 0, unit: '°' },
  { group: 'Engine', key: 'boost', label: 'Boost pressure', min: 0, max: 60, step: 1, value: 0, unit: ' psi' },
  { group: 'Engine', key: 'cooling', label: 'Cooling capacity', min: 0, max: 100, step: 1, value: 50, unit: '%' },
  { group: 'Tires', key: 'compound', label: 'Tire compound', min: 0, max: 2, step: 1, value: 1, options: tireCompounds.map(({ name }) => name) },
  { group: 'Tires', key: 'pressure', label: 'Cold pressure', min: 18, max: 38, step: 1, value: 27, unit: ' psi' },
  { group: 'Tires', key: 'tireWidth', label: 'Tire width', min: 225, max: 345, step: 5, value: 275, unit: ' mm' },
  { group: 'Suspension', key: 'springRate', label: 'Spring rate', min: -30, max: 30, step: 1, value: 0, unit: '%' },
  { group: 'Suspension', key: 'damper', label: 'Damper stiffness', min: 10, max: 100, step: 1, value: 50, unit: '%' },
  { group: 'Suspension', key: 'antiRollBar', label: 'Anti-roll bars', min: 0, max: 100, step: 1, value: 50, unit: '%' },
  { group: 'Suspension', key: 'rideHeight', label: 'Ride height', min: 60, max: 140, step: 1, value: 100, unit: ' mm' },
  { group: 'Suspension', key: 'camber', label: 'Wheel camber', min: -4, max: 0, step: 0.1, value: -1.5, unit: '°' },
  { group: 'Suspension', key: 'toe', label: 'Wheel toe', min: -0.3, max: 0.3, step: 0.05, value: 0, unit: '°' },
  { group: 'Drivetrain', key: 'driveLayout', label: 'Driven wheels', min: 0, max: 10, step: 1, value: 0, options: [
    'RWD', 'FWD', 'AWD 50:50', 'AWD 40:60', 'AWD 60:40', 'AWD 30:70',
    'AWD 70:30', 'AWD 20:80', 'AWD 80:20', 'AWD 10:90', 'AWD 90:10'
  ] },
  { group: 'Drivetrain', key: 'frontDiffType', label: 'Front differential type', min: 0, max: 3, step: 1, value: 0, options: ['Open', 'Clutch LSD', 'Torsen LSD', 'Welded'] },
  { group: 'Drivetrain', key: 'frontDiffLock', label: 'Front LSD lock', min: 0, max: 100, step: 1, value: 35, unit: '%' },
  { group: 'Drivetrain', key: 'rearDiffType', label: 'Rear differential type', min: 0, max: 3, step: 1, value: 1, options: ['Open', 'Clutch LSD', 'Torsen LSD', 'Welded'] },
  { group: 'Drivetrain', key: 'rearDiffLock', label: 'Rear LSD lock', min: 0, max: 100, step: 1, value: 35, unit: '%' },
  { group: 'Drivetrain', key: 'finalDrive', label: 'Final drive ratio', min: 0.75, max: 1.3, step: 0.01, value: 1, unit: '×' },
  { group: 'Drivetrain', key: 'gearSpacing', label: 'Gear spacing', min: 0.8, max: 1.2, step: 0.01, value: 1, unit: '×' },
  { group: 'Drivetrain', key: 'clutchCapacity', label: 'Clutch capacity', min: 250, max: 900, step: 25, value: 550, unit: ' Nm' },
  { group: 'Brakes', key: 'brakeBias', label: 'Front brake bias', min: 45, max: 70, step: 1, value: 60, unit: '%' },
  { group: 'Brakes', key: 'brakePressure', label: 'Brake pressure', min: 70, max: 120, step: 1, value: 100, unit: '%' },
  { group: 'Brakes', key: 'brakePads', label: 'Brake pad compound', min: 0, max: 2, step: 1, value: 1, options: ['Street', 'Sport', 'Race'] },
  { group: 'Aerodynamics', key: 'frontDownforce', label: 'Front aero load', min: 0, max: 100, step: 1, value: 35, unit: '%' },
  { group: 'Aerodynamics', key: 'rearDownforce', label: 'Rear aero load', min: 0, max: 100, step: 1, value: 45, unit: '%' },
  { group: 'Aerodynamics', key: 'wingAngle', label: 'Rear wing tilt', min: -5, max: 20, step: 1, value: 5, unit: '°' }
];
const defaultTune = Object.fromEntries(tuneSpecs.map(({ key, value }) => [key, value]));

function normalizeTune(savedTune = {}, factoryTune = defaultTune) {
  return Object.fromEntries(tuneSpecs.map((spec) => {
    const legacyRearLock = savedTune?.diffLock ?? factoryTune?.diffLock;
    const raw = Number(
      savedTune?.[spec.key] ??
      (spec.key === 'rearDiffLock' ? legacyRearLock : undefined) ??
      factoryTune?.[spec.key] ??
      spec.value
    );
    const value = Number.isFinite(raw) ? THREE.MathUtils.clamp(raw, spec.min, spec.max) : spec.value;
    const steps = Math.round((value - spec.min) / spec.step);
    return [spec.key, Number((spec.min + steps * spec.step).toFixed(4))];
  }));
}

function formatTuneValue(spec, value) {
  return spec.options ? spec.options[value] : `${Number(value.toFixed(2))}${spec.unit ?? ''}`;
}

let draftTransmission = createTransmission();

function buildRatioControls(transmission) {
  const fieldset = tuningPanel.querySelector('[data-ratio-controls]');
  fieldset.replaceChildren();
  const legend = document.createElement('legend');
  legend.textContent = 'Gear ratios';
  fieldset.append(legend);
  transmission.ratios.forEach((ratio, index) => {
    const label = document.createElement('label');
    label.className = 'tune-control';
    const heading = document.createElement('span');
    heading.textContent = transmission.ratios.length === 1 ? 'CVT drive ratio' : `Gear ${index + 1} ratio`;
    const output = document.createElement('output');
    output.dataset.ratioOutput = String(index);
    output.value = `${ratio.toFixed(2)}:1`;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0.4';
    input.max = '4.5';
    input.step = '0.01';
    input.value = String(ratio);
    input.dataset.gearRatio = String(index);
    input.setAttribute('aria-label', heading.textContent);
    label.append(heading, output, input);
    fieldset.append(label);
  });
}

function createTuningControls() {
  const groups = new Map();
  gearboxSelect.replaceChildren(...Object.entries(gearboxTypes).map(([id, definition]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = definition.name;
    return option;
  }));
  for (const spec of tuneSpecs) {
    if (!groups.has(spec.group)) {
      const fieldset = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = spec.group;
      fieldset.append(legend);
      groups.set(spec.group, fieldset);
      tuningPanel.append(fieldset);
    }
    const label = document.createElement('label');
    label.className = 'tune-control';
    const heading = document.createElement('span');
    heading.textContent = spec.label;
    if (spec.key === 'frontDiffType' || spec.key === 'rearDiffType') {
      heading.title = 'Open: smooth and predictable but limited by the lower-grip tire. Clutch LSD: adjustable lock and torque transfer. Torsen LSD: progressive torque bias. Welded: fixed coupling with extra tire scrub in tight turns.';
    }
    const output = document.createElement('output');
    output.dataset.tuneOutput = spec.key;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    input.dataset.tuneInput = spec.key;
    input.setAttribute('aria-label', spec.label);
    if (spec.key === 'frontDiffType' || spec.key === 'rearDiffType') {
      input.title = heading.title;
      input.setAttribute('aria-description', heading.title);
    }
    label.append(heading, output, input);
    groups.get(spec.group).append(label);
  }
  const ratioControls = document.createElement('fieldset');
  ratioControls.dataset.ratioControls = '';
  groups.get('Drivetrain').append(ratioControls);
  buildRatioControls(draftTransmission);
}

function selectedTune() {
  return Object.fromEntries(tuneSpecs.map((spec) => [
    spec.key,
    Number(tuningPanel.querySelector(`[data-tune-input="${spec.key}"]`).value)
  ]));
}

function selectedTransmission() {
  return createTransmission(
    gearboxSelect.value,
    [...tuningPanel.querySelectorAll('[data-gear-ratio]')].map((input) => Number(input.value))
  );
}

function previewTune() {
  const requested = selectedTune();
  draftTransmission = selectedTransmission();
  for (const spec of tuneSpecs) {
    const output = tuningPanel.querySelector(`[data-tune-output="${spec.key}"]`);
    output.value = formatTuneValue(spec, requested[spec.key]);
    if (spec.key === 'boost') {
      const input = tuningPanel.querySelector(`[data-tune-input="${spec.key}"]`);
      const selectedKit = inductionKits[inductionSelect.value] ?? inductionKits[activeGarageCar.inductionKit];
      input.max = String(selectedKit.maxBoostPsi);
      if (Number(input.value) > selectedKit.maxBoostPsi) input.value = String(selectedKit.maxBoostPsi);
      requested.boost = Number(input.value);
      input.disabled = selectedKit.type === 'na';
      output.value = `${input.value} psi${input.disabled ? ' · NATURALLY ASPIRATED' : ''}`;
    }
    if (spec.key === 'frontDiffLock' || spec.key === 'rearDiffLock') {
      const axle = spec.key === 'frontDiffLock' ? 'front' : 'rear';
      const differentialType = ['open', 'clutch-lsd', 'torsen', 'welded'][
        requested[`${axle}DiffType`]
      ];
      const input = tuningPanel.querySelector(`[data-tune-input="${spec.key}"]`);
      input.disabled = !['clutch-lsd', 'torsen'].includes(differentialType);
      if (input.disabled) output.value += differentialType === 'open' ? ' · OPEN' : ' · FIXED';
    }
  }
  for (const input of tuningPanel.querySelectorAll('[data-gear-ratio]')) {
    tuningPanel.querySelector(`[data-ratio-output="${input.dataset.gearRatio}"]`).value = `${Number(input.value).toFixed(2)}:1`;
  }
  const previewCar = {
    ...activeGarageCar,
    engine: engines[engineSelect.value] ? engineSelect.value : activeGarageCar.engine,
    inductionKit: inductionKits[inductionSelect.value] ? inductionSelect.value : activeGarageCar.inductionKit,
    induction: inductionKits[inductionSelect.value]?.type ?? activeGarageCar.induction
  };
  updatePowertrainReadout(previewCar, previewCar.engine, previewCar.inductionKit, requested);
  const before = installedPerformance(activeGarageCar, activeGarageCar.tune);
  const after = installedPerformance(previewCar, requested);
  const beforeIsAirBoosted = inductionKits[activeGarageCar.inductionKit].type === 'compressed-air';
  const afterIsAirBoosted = inductionKits[previewCar.inductionKit].type === 'compressed-air';
  const beforePower = beforeIsAirBoosted ? before.peakPower : before.power;
  const afterPower = afterIsAirBoosted ? after.peakPower : after.power;
  const beforeTorque = beforeIsAirBoosted ? before.peakTorque : before.torque;
  const afterTorque = afterIsAirBoosted ? after.peakTorque : after.torque;
  tunePowerElement.parentElement.querySelector('span').textContent =
    beforeIsAirBoosted || afterIsAirBoosted ? 'POWER / AIR PEAK' : 'POWER';
  tuneTorqueElement.parentElement.querySelector('span').textContent =
    beforeIsAirBoosted || afterIsAirBoosted ? 'TORQUE / AIR PEAK' : 'TORQUE';
  tunePowerElement.textContent = `${beforePower} → ${afterPower} HP`;
  const powerDelta = afterPower - beforePower;
  tunePowerDeltaElement.textContent = `${signedDelta(powerDelta)} HP`;
  tunePowerDeltaElement.dataset.change = powerDelta > 0 ? 'up' : powerDelta < 0 ? 'down' : 'same';
  tuneTorqueElement.textContent = `${beforeTorque} → ${afterTorque} lb-ft`;
  const torqueDelta = afterTorque - beforeTorque;
  tuneTorqueDeltaElement.textContent = `${signedDelta(torqueDelta)} lb-ft`;
  tuneTorqueDeltaElement.dataset.change = torqueDelta > 0 ? 'up' : torqueDelta < 0 ? 'down' : 'same';
  const stats = calculateVehicleStats(previewCar, requested, draftTransmission);
  const zeroToSixty = accelerationTime(60, stats);
  const zeroToHundred = accelerationTime(100, stats);
  tune060Element.textContent = Number.isFinite(zeroToSixty) ? `${zeroToSixty.toFixed(2)} sec` : 'N/A';
  tune0100Element.textContent = Number.isFinite(zeroToHundred) ? `${zeroToHundred.toFixed(2)} sec` : 'N/A';
  const balancePercent = Math.round(Math.abs(stats.aeroBalance) * 100);
  const aeroEffect = balancePercent < 2 ? 'NEUTRAL' : stats.aeroBalance < 0 ? `UNDERSTEER +${balancePercent}%` : `OVERSTEER +${balancePercent}%`;
  aeroEffectElement.textContent = `AERO BALANCE · ${aeroEffect} · AFFECTS HIGH-SPEED GRIP & DRAG`;
  aeroEffectElement.dataset.balance = balancePercent < 2 ? 'neutral' : stats.aeroBalance < 0 ? 'understeer' : 'oversteer';
  tuneReadout.textContent = 'FREE TUNING · SAVE TO THIS CAR';
  applyTuneButton.textContent = 'SAVE SETUP';
  applyTuneButton.disabled = false;
}

let vehicle = vehicles['911-gt3'];
let garageState;
try {
  garageState = JSON.parse(readLocalStorage('nordschleife-garage')) ?? null;
} catch (error) {
  console.warn('Saved garage data could not be read; starting a fresh garage.', error);
}
if (!garageState || !Array.isArray(garageState.cars) || !garageState.cars.some((carState) => carState && vehicles[carState.id])) {
  garageState = {
    credits: 80000,
    activeCar: '911-gt3',
    cars: [{ id: '911-gt3', condition: 100, engine: 'i6-3.0', induction: 'na', inductionKit: 'na', nosKit: 'nos-100', nosInstalled: false, nosCharge: 0, airCharge: 0 }]
  };
}
garageState.cars = garageState.cars
  .filter((carState) => carState && vehicles[carState.id])
  .map((carState) => {
    const condition = Number(carState.condition);
    const inductionKit = inductionKits[carState.inductionKit]
      ? carState.inductionKit
      : legacyInductionKit(inductions[carState.induction] ? carState.induction : vehicles[carState.id].stockInduction);
    const kit = inductionKits[inductionKit];
    return {
      id: carState.id,
      condition: THREE.MathUtils.clamp(Number.isFinite(condition) ? condition : 100, 1, 100),
      engine: engines[carState.engine] ? carState.engine : vehicles[carState.id].stockEngine,
      inductionKit,
      induction: kit.type ??
        (inductions[carState.induction] ? carState.induction : vehicles[carState.id].stockInduction),
      nosKit: nitrousKits[carState.nosKit] ? carState.nosKit : 'nos-100',
      transmission: createTransmission(carState.transmission?.type, carState.transmission?.ratios),
      ...normalizeNos(carState.nosInstalled, carState.nosCharge, nitrousKits[carState.nosKit]?.capacitySeconds ?? nitrousKits['nos-100'].capacitySeconds),
      ...normalizeCompressedAir(kit.type === 'compressed-air', carState.airCharge, kit.capacitySeconds ?? 10),
      tune: normalizeTune(carState.tune, { ...defaultTune, ...vehicles[carState.id].factoryTune })
    };
  });
if (!garageState.salvageBuilds || typeof garageState.salvageBuilds !== 'object' || Array.isArray(garageState.salvageBuilds)) {
  garageState.salvageBuilds = {};
}
function isValidSalvageBuild(build) {
  return Boolean(
    build &&
    engines[build.engine] &&
    inductionKits[build.inductionKit] &&
    nitrousKits[build.nosKit] &&
    gearboxTypes[build.transmission?.type] &&
    Array.isArray(build.transmission?.ratios) &&
    build.transmission.ratios.length === gearboxTypes[build.transmission.type].gears &&
    build.transmission.ratios.every((ratio) => Number.isFinite(ratio)) &&
    typeof build.nosInstalled === 'boolean' &&
    Number.isFinite(build.nosCharge) &&
    Number.isFinite(build.airCharge) &&
    build.tune &&
    build.tune.boost <= inductionKits[build.inductionKit].maxBoostPsi &&
    tuneSpecs.every(({ key, min, max }) =>
      Number.isFinite(build.tune[key]) && build.tune[key] >= min && build.tune[key] <= max
    )
  );
}
for (const listing of junkyardListings) {
  const savedBuild = garageState.salvageBuilds[listing.id];
  if (isValidSalvageBuild(savedBuild)) continue;
  garageState.salvageBuilds[listing.id] = createSalvageBuild({
    engineIds: Object.keys(engines),
    inductionKitIds: Object.keys(inductionKits),
    nitrousKitIds: Object.keys(nitrousKits),
    gearboxIds: Object.keys(gearboxTypes),
    tuneSpecs,
    inductionKits,
    nitrousKits
  });
}
const savedCredits = Number(garageState.credits);
garageState.credits = Math.max(0, Math.floor(Number.isFinite(savedCredits) ? savedCredits : 80000));
let activeGarageCar = garageState.cars.find((carState) => carState.id === garageState.activeCar) ?? garageState.cars[0];
garageState.activeCar = activeGarageCar.id;

function saveGarage() {
  writeLocalStorage('nordschleife-garage', JSON.stringify(garageState), 'GARAGE SAVE FAILED');
}

function installedPerformance(carState, tune = carState.tune ?? defaultTune) {
  const engine = engines[carState.engine];
  const kit = inductionKits[carState.inductionKit] ?? inductionKits[legacyInductionKit(carState.induction)];
  return calculateEngineOutput({ engine, kit, boostPsi: tune.boost, tune, condition: carState.condition });
}

function installedPower(carState) {
  return installedPerformance(carState).power;
}

function signedDelta(value) {
  return `${value > 0 ? '+' : ''}${value}`;
}

function calculateVehicleStats(carState, tune = carState.tune, transmission = carState.transmission) {
  const base = vehicles[carState.id];
  const engine = engines[carState.engine];
  const power = installedPerformance(carState, tune).power;
  const gearbox = createTransmission(transmission?.type, transmission?.ratios);
  const gearboxDefinition = gearboxTypes[gearbox.type];
  const inductionKit = inductionKits[carState.inductionKit] ?? inductionKits[legacyInductionKit(carState.induction)];
  const mass = base.mass + engine.mass - 205 + inductionKit.mass;
  const powerRatio = power / base.power;
  const brakeEfficiency = Math.max(0.82, 1 - Math.abs(tune.brakeBias - 60) * 0.006);
  const brakePadMultiplier = [0.92, 1, 1.12][tune.brakePads];
  const clutchGrip = 0.9 + Math.min(1, tune.clutchCapacity / Math.max(1, power)) * 0.1;
  const tirePressureGrip = Math.max(0.82, 1 - Math.abs(tune.pressure - 27) * 0.008);
  const camberGrip = Math.max(0.88, 1 - Math.abs(tune.camber + 2.2) * 0.025);
  const rideHeightGrip = 1 + (100 - tune.rideHeight) * 0.0008;
  const springGrip = 1 + tune.springRate * 0.001 + (tune.antiRollBar - 50) * 0.00035;
  const tireWidthGrip = 1 + (tune.tireWidth - 275) * 0.00045;
  const aeroDrag = (tune.frontDownforce + tune.rearDownforce) * 0.00025 + Math.max(0, tune.wingAngle) * 0.001;
  const frontLoad = base.frontWeight * 100 + tune.frontDownforce;
  const rearLoad = (1 - base.frontWeight) * 100 + tune.rearDownforce;
  const aeroBalance = frontLoad / (frontLoad + rearLoad) - base.frontWeight;
  const firstGearMultiplier = gearboxDefinition.type === 'cvt'
    ? gearbox.ratios[0] / 2.8
    : gearbox.ratios[0] / 3.2;
  const topGearMultiplier = gearboxDefinition.type === 'cvt'
    ? 2.8 / gearbox.ratios[0]
    : 0.8 / gearbox.ratios.at(-1);
  const gearboxResponse = gearboxDefinition.type === 'dct' ? 1.04 : gearboxDefinition.type === 'automatic' ? 0.98 : 1;
  return {
    power,
    mass,
    aeroDrag,
    aeroBalance,
    maxSpeed: base.maxSpeed * Math.sqrt(powerRatio) * (1.15 - tune.finalDrive * 0.15) *
      (0.95 + tune.gearSpacing * 0.05) * (1 - aeroDrag) * topGearMultiplier,
    acceleration: base.acceleration * powerRatio * base.mass / mass * tune.finalDrive *
      (1.3 - tune.gearSpacing * 0.3) * clutchGrip *
      firstGearMultiplier * gearboxResponse,
    braking: base.braking * Math.sqrt(base.mass / mass) * brakeEfficiency * brakePadMultiplier * tune.brakePressure / 100,
    maxLateralG: base.maxLateralG * (0.72 + carState.condition * 0.0028) *
      tireCompounds[tune.compound].grip * tirePressureGrip * camberGrip * rideHeightGrip * springGrip * tireWidthGrip
  };
}

function accelerationTime(mph, stats) {
  const targetSpeed = mph * 0.44704;
  if (stats.maxSpeed < targetSpeed || stats.acceleration <= 0) return Infinity;
  const averageAcceleration = stats.acceleration * (mph <= 60 ? 0.88 : 0.72);
  const aeroPenalty = 1 + stats.aeroDrag * (mph / 100) ** 2;
  return targetSpeed / averageAcceleration * aeroPenalty;
}

function installationCost(engineId, inductionKitId, carState = activeGarageCar) {
  return powertrainInstallCost(carState.engine, carState.inductionKit, engineId, inductionKitId);
}

function installationLabel(engineId, inductionKitId, cost, carState = activeGarageCar) {
  const engineChanged = engineId !== carState.engine;
  const removesForcedInduction = inductionKitId === 'na' &&
    inductionKits[carState.inductionKit].type !== 'na';
  if (!engineChanged && removesForcedInduction) return 'REMOVE FORCED INDUCTION · FREE';
  if (engineChanged && removesForcedInduction) {
    return `INSTALL ENGINE · €${engines[engineId].cost.toLocaleString('en-US')} · INDUCTION REMOVAL FREE`;
  }
  return cost
    ? `INSTALL ENGINE / BOOSTER · €${cost.toLocaleString('en-US')}`
    : 'KEEP INSTALLED ENGINE';
}

function populatePowertrainOptions() {
  const regionOrder = ['Japan', 'United States', 'Germany', 'Italy', 'France', 'United Kingdom', 'Sweden', 'Russia', 'Generic'];
  engineSelect.replaceChildren(...regionOrder.map((region) => {
    const group = document.createElement('optgroup');
    group.label = region;
    for (const [id, engine] of Object.entries(engines).filter(([, item]) => item.origin === region)) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = `${engine.name} · ${engine.power} hp · ${engine.years}`;
      group.append(option);
    }
    return group;
  }).filter((group) => group.children.length));
  inductionSelect.replaceChildren(...[
    ['Naturally aspirated', 'na'],
    ['Turbochargers', 'turbo'],
    ['Superchargers / centrifugal', 'supercharger'],
    ['Compressed-air injection bottles', 'compressed-air']
  ].map(([label, type]) => {
    const group = document.createElement('optgroup');
    group.label = label;
    for (const [id, kit] of Object.entries(inductionKits).filter(([, item]) => item.type === type)) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = `${kit.name} · up to ${kit.maxBoostPsi} psi`;
      group.append(option);
    }
    return group;
  }));
  nosKitSelect.replaceChildren(...Object.entries(nitrousKits).map(([id, kit]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = `${kit.name} · ${kit.capacitySeconds}s · €${kit.cost.toLocaleString('en-US')}`;
    return option;
  }));
}

function updatePowertrainReadout(
  carState,
  engineId = carState.engine,
  inductionKitId = carState.inductionKit,
  tune = carState.tune
) {
  const engine = engines[engineId];
  const kit = inductionKits[inductionKitId];
  const build = calculateEngineOutput({
    engine,
    kit,
    boostPsi: tune.boost,
    tune,
    condition: carState.condition
  });
  const airPeakLabel = kit.type === 'compressed-air' ? ` · ${build.peakPower} HP BURST` : '';
  engineOutputElement.textContent =
    `${engine.name.toUpperCase()} · ${kit.name.toUpperCase()} · ${build.power} HP${airPeakLabel}`;
  const powerOver = build.powerOverLimit
    ? `POWER ${Math.round((build.power / build.supportedPower - 1) * 100)}% OVER ESTIMATE`
    : '';
  const boostOver = build.boostOverLimit
    ? `BOOST ${Math.round((build.boostPsi / Math.max(1, build.safeBoostPsi) - 1) * 100)}% OVER REFERENCE`
    : '';
  engineLimitDetail.textContent =
    `${engine.years} · ${engine.origin} · STOCK-INTERNAL REF. ~${build.safePower} HP / ${build.safeBoostPsi} PSI · SUPPORTED BUILD ~${build.supportedPower} HP · ${powerOver || boostOver ? [powerOver, boostOver].filter(Boolean).join(' · ') : 'OUTPUT WITHIN ESTIMATE'} · HARDWARE LIMIT ${kit.maxPower} HP${kit.type === 'compressed-air' ? ` · ${kit.capacitySeconds} SEC BOTTLE` : ''}`;
  engineLimitDetail.dataset.overloaded = String(build.overloaded);
}

function repairCost(carState) {
  return Math.ceil((100 - carState.condition) * 130);
}

function carResaleValue(carState) {
  const definition = vehicles[carState.id];
  return calculateResaleValue(
    carState,
    definition,
    dealershipPrices[carState.id],
    engines[carState.engine],
    inductionKits[carState.inductionKit],
    definition.stockEngine,
    legacyInductionKit(definition.stockInduction)
  );
}

function updateVehicleStats() {
  const base = vehicles[activeGarageCar.id];
  const tune = activeGarageCar.tune;
  vehicle = { ...base, ...calculateVehicleStats(activeGarageCar, tune, activeGarageCar.transmission) };
}

function rebuildPlayerModel() {
  for (const child of [...car.children]) {
    child.traverse((object) => object.geometry?.dispose());
    car.remove(child);
  }
  bodyMat.color.setHex(vehicle.color);
  wheelMeshes = buildCarModel(car, bodyMat, vehicle.model);
  const tireWidthScale = activeGarageCar.tune.tireWidth / 275;
  for (const wheel of wheelMeshes) wheel.tire.scale.y = tireWidthScale;
}

function formatDistance(distance) {
  return distance >= 1000 ? `${(distance / 1000).toFixed(2)} km` : `${Math.round(distance)} m`;
}

function updateRaceSetup() {
  activeRaceMode = raceModeSelect.value;
  activeDragEvent = dragEvents.find(({ id }) => id === dragEventSelect.value) ?? dragEvents[0];
  const isDrag = activeRaceMode === 'drag';
  circuitControls.classList.toggle('hidden', isDrag);
  dragControls.classList.toggle('hidden', !isDrag);
  dragEventDetail.classList.toggle('hidden', !isDrag);
  const eligible = activeDragEvent.classes.includes(vehicle.className);
  bestElement.textContent = isDrag ? formatStoredTime(dragBestTimes[activeDragEvent.id]) : formatStoredTime(bestLap);
  dragEventDetail.textContent = `${activeDragEvent.classes.join(' / ')} · ${formatDistance(activeDragEvent.distance)} · ${activeDragEvent.description}${
    eligible ? '' : ` · SELECT A ${vehicle.className} CAR TO ENTER`
  }`;
  dragFinishMarker.position.z = DRAG_GRID_START_Z + activeDragEvent.distance;

  const startButton = document.querySelector('#start-button');
  startButton.disabled = isDrag && !eligible;
  startButton.querySelector('span').textContent = isDrag ? 'START DRAG EVENT' : 'START YOUR LAP';
  document.querySelector('#garage-overline').innerHTML = isDrag
    ? '<span></span> MEASURED-DISTANCE STRIP RACING'
    : '<span></span> THE LEGENDARY GREEN HELL';
  document.querySelector('#start-title').innerHTML = isDrag
    ? 'STANDING<br /><em>START.</em>'
    : 'ONE LAP.<br /><em>NO MERCY.</em>';
  document.querySelector('#start-description').textContent = isDrag
    ? 'Stage on the strip, wait for the tree, and race your class over a measured distance.'
    : 'Build your garage. Tune your engine. Then take your own machine to the Green Hell.';
  timeLabel.textContent = isDrag ? 'RACE TIME' : 'LAP TIME';
  if (isDrag) {
    trackLengthElement.textContent = formatDistance(activeDragEvent.distance).toUpperCase();
    trackTurnsElement.textContent = 'DRAG RUN';
    document.querySelector('#track-stamp-name').textContent = 'DRAG STRIP';
    document.querySelector('#track-stamp-length').textContent = `${formatDistance(activeDragEvent.distance).toUpperCase()} · STANDING START`;
  } else {
    const track = tracks[trackSelect.value] ?? selectedTrack;
    trackLengthElement.textContent = `${(track.length / 1000).toFixed(1)} KM`;
    trackTurnsElement.textContent = trackSelect.value === 'nordschleife' ? '73 TURNS' : track.category ?? 'CUSTOM LAYOUT';
    document.querySelector('#track-stamp-name').innerHTML = `${track.name.toUpperCase()}<br />${(track.length / 1000).toFixed(1)} KM`;
    document.querySelector('#track-stamp-length').textContent = trackSelect.value === 'nordschleife'
      ? 'EST. 1927'
      : track.category ? `${track.category} · ORIGINAL LAYOUT` : 'CUSTOM CIRCUIT';
  }
}

function refreshGarage() {
  activeGarageCar = garageState.cars.find((carState) => carState.id === garageState.activeCar) ?? garageState.cars[0];
  if (!activeGarageCar) return;
  updateVehicleStats();
  const classSize = Object.values(vehicles).filter(({ className }) => className === vehicle.className).length;
  for (const option of opponentSelect.options) {
    const gridSize = Number(option.value);
    const limited = gridSize > classSize;
    option.disabled = limited;
    option.textContent = gridSize === 0 ? 'Free drive' : `${gridSize} cars${limited ? ' · CLASS LIMIT' : ''}`;
  }
  if (Number(opponentSelect.value) > classSize) {
    const availableGridSize = [...opponentSelect.options]
      .map(({ value }) => Number(value))
      .filter((size) => size > 0 && size <= classSize)
      .sort((a, b) => b - a)[0] ?? 0;
    opponentSelect.value = String(availableGridSize);
  }
  creditsElement.textContent = garageState.credits.toLocaleString('en-US');
  carSelect.replaceChildren(...garageState.cars.map((carState) => {
    const option = document.createElement('option');
    option.value = carState.id;
    option.textContent = `${vehicles[carState.id].name} · ${carState.condition}%`;
    option.selected = carState.id === activeGarageCar.id;
    return option;
  }));
  engineSelect.value = activeGarageCar.engine;
  inductionSelect.value = activeGarageCar.inductionKit;
  nosKitSelect.value = activeGarageCar.nosKit;
  const requestedEngine = engineSelect.value;
  const requestedKit = inductionSelect.value;
  const installCost = installationCost(requestedEngine, requestedKit);
  updatePowertrainReadout(activeGarageCar);
  installEngineButton.textContent = installationLabel(requestedEngine, requestedKit, installCost);
  installEngineButton.disabled = requestedEngine === activeGarageCar.engine &&
    requestedKit === activeGarageCar.inductionKit || installCost > garageState.credits;
  conditionElement.textContent = `CONDITION ${activeGarageCar.condition}%`;
  raceConditionElement.textContent = `CAR ${Math.floor(activeGarageCar.condition)}%`;
  repairButton.classList.toggle('hidden', activeGarageCar.condition >= 100);
  repairButton.textContent = `RESTORE TO 100% · €${repairCost(activeGarageCar).toLocaleString('en-US')}`;
  repairButton.disabled = repairCost(activeGarageCar) > garageState.credits;
  sellCarButton.textContent = `SELL CAR · €${carResaleValue(activeGarageCar).toLocaleString('en-US')}`;
  sellCarButton.disabled = garageState.cars.length <= 1;
  nosWasActive = false;
  nosSaveAccumulator = 0;
  airWasActive = false;
  airSaveAccumulator = 0;
  refreshNosControls();
  refreshAirBoostControls();
  carLabel.textContent = vehicle.name;
  classLabel.textContent = vehicle.className;
  for (const spec of tuneSpecs) {
    tuningPanel.querySelector(`[data-tune-input="${spec.key}"]`).value = String(activeGarageCar.tune[spec.key]);
  }
  draftTransmission = createTransmission(activeGarageCar.transmission.type, activeGarageCar.transmission.ratios);
  gearboxSelect.value = draftTransmission.type;
  buildRatioControls(draftTransmission);
  previewTune();
  rebuildPlayerModel();
  saveGarage();
  updateRaceSetup();
}

function renderMarket(view) {
  const junkyard = view === 'junkyard';
  marketDescription.textContent = junkyard
    ? 'Every salvage listing has its own persistent randomized engine, induction, gearbox, differential setup, and tune. Repair, race, or resell it.'
    : 'Factory-fresh machines, fully serviced and ready to race.';
  const listings = junkyard
    ? junkyardListings.map((listing) => {
      const build = garageState.salvageBuilds[listing.id];
      const driveLayouts = tuneSpecs.find(({ key }) => key === 'driveLayout').options;
      const differentialNames = ['OPEN', 'CLUTCH LSD', 'TORSEN LSD', 'WELDED'];
      const nosLabel = build.nosInstalled ? `${nitrousKits[build.nosKit].shotHp} HP NOS` : 'NO NOS';
      return {
        ...listing,
        used: true,
        salvageBuild: build,
        description: `${listing.description} · ${engines[build.engine].name} · ${inductionKits[build.inductionKit].name} · ${gearboxTypes[build.transmission.type].name} · ${driveLayouts[build.tune.driveLayout]} · ${differentialNames[build.tune.frontDiffType]}/${differentialNames[build.tune.rearDiffType]} · ${nosLabel} · RANDOM TUNE`
      };
    })
    : Object.entries(dealershipPrices).map(([id, price]) => ({
      id, price, condition: 100, used: false,
      description: `${vehicles[id].power} hp · ${engines[vehicles[id].stockEngine].name}`
    }));
  const searchTerm = marketSearch.value.trim().toLocaleLowerCase();
  const classFilter = marketClassFilter.value;
  const filteredListings = listings.filter((listing) => {
    const definition = vehicles[listing.id];
    const text = `${definition.name} ${definition.className} ${listing.description}`.toLocaleLowerCase();
    return (!classFilter || definition.className === classFilter) && (!searchTerm || text.includes(searchTerm));
  });
  marketResultCount.textContent = `SHOWING ${filteredListings.length} OF ${listings.length} CARS`;
  marketEmpty.classList.toggle('hidden', filteredListings.length > 0);
  marketList.replaceChildren(...filteredListings.map((listing) => {
    const definition = vehicles[listing.id];
    const owned = garageState.cars.some((carState) => carState.id === listing.id);
    const affordable = garageState.credits >= listing.price;
    const card = document.createElement('article');
    card.className = 'market-card';
    const title = document.createElement('h3');
    title.textContent = definition.name;
    const detail = document.createElement('p');
    detail.textContent = `${definition.className} · ${listing.description}${listing.used ? ` · ${listing.condition}% condition` : ''}`;
    const price = document.createElement('strong');
    price.textContent = `€${listing.price.toLocaleString('en-US')}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.buyCar = listing.id;
    button.dataset.used = String(listing.used);
    button.textContent = owned ? 'ALREADY OWNED' : affordable ? 'BUY CAR' : 'NOT ENOUGH CREDITS';
    button.disabled = owned || !affordable;
    card.append(title, detail, price, button);
    return card;
  }));
}

const classFilterOptions = [...new Set(Object.values(vehicles).map(({ className }) => className))].sort();
for (const className of classFilterOptions) {
  const option = document.createElement('option');
  option.value = className;
  option.textContent = className;
  marketClassFilter.append(option);
}
for (const event of dragEvents) {
  const option = document.createElement('option');
  option.value = event.id;
  option.textContent = `${event.name} · ${formatDistance(event.distance)}`;
  dragEventSelect.append(option);
}
let garageView = 'race';

function setGarageView(view) {
  garageView = view;
  const marketView = view === 'dealership' || view === 'junkyard';
  raceSetup.classList.toggle('hidden', marketView);
  marketPanel.classList.toggle('hidden', !marketView);
  document.querySelectorAll('[data-garage-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.garageView === view);
  });
  if (marketView) renderMarket(view);
}
const startPoint = frameAt(0);
const startGateTangentLength = Math.hypot(startPoint.tangent.x, startPoint.tangent.z) || 1;
const playerTrackPose = createTrackPose();
let currentTrackPoint = startPoint;
let progress = 0;
let raceDistance = 0;
let raceRouteDistance = 0;
let startGateArmed = false;
const playerPosition = startPoint.point.clone();
let heading = Math.atan2(startPoint.tangent.x, startPoint.tangent.z);
let lateralVelocity = 0;
let speed = 0;
let steer = 0;
let yawRate = 0;
let lateralAcceleration = 0;
let longitudinalAcceleration = 0;
let engineBoost = 0;
let engineTemperature = 75;
let lapStarted = false;
let paused = false;
let raceFinished = false;
let raceHudAccumulator = 0;
let minimapAccumulator = 0;
let crashContact = false;
let currentGear = 1;
let cameraMode = 0;
let garageMode = true;
let garageOrbit = { yaw: 0.62, pitch: 0.12, distance: 9.5 };
let elapsed = 0;
const savedBestLap = readLocalStorage('nordschleife-best-lap');
let bestLap = savedBestLap === null ? Number.NaN : Number(savedBestLap);
const dragBestStorageKey = 'nordschleife-drag-bests';
let dragBestTimes;
try {
  dragBestTimes = parseDragRecords(readLocalStorage(dragBestStorageKey), dragEvents.map(({ id }) => id));
} catch (error) {
  console.warn('Saved drag-race records could not be read; ignoring invalid records.', error);
  dragBestTimes = {};
}
let currentLap = 1;
let toastTimeout;
let rivals = [];
let activeRaceMode = 'circuit';
let activeDragEvent = dragEvents[0];
let dragRaceState = null;
let dragTreeStage = '';
let dragReadoutAccumulator = 0;
bestElement.textContent = formatStoredTime(bestLap);

const keys = new Set();
const activeTouchKeys = new Map();
const clock = new THREE.Clock();
let audioContext;
let oscillator;
let gainNode;
let soundEnabled = gameSettings.soundEnabled;
let nosWasActive = false;
let nosSaveAccumulator = 0;
let airWasActive = false;
let airSaveAccumulator = 0;

function startEngineAudio() {
  if (!audioContext) {
    const AudioContextConstructor = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextConstructor) {
      soundEnabled = false;
      const soundToggle = document.querySelector('#sound-toggle');
      soundToggle.innerHTML = '♫ <span>SOUND UNAVAILABLE</span>';
      soundToggle.disabled = true;
      console.warn('Web Audio is unavailable; continuing without engine audio.');
      return;
    }
    try {
      audioContext = new AudioContextConstructor();
      oscillator = audioContext.createOscillator();
      gainNode = audioContext.createGain();
      oscillator.type = 'sawtooth';
      gainNode.gain.value = 0.018 * gameSettings.engineVolume;
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start();
    } catch (error) {
      soundEnabled = false;
      audioContext = null;
      oscillator = null;
      gainNode = null;
      const soundToggle = document.querySelector('#sound-toggle');
      soundToggle.innerHTML = '♫ <span>SOUND UNAVAILABLE</span>';
      soundToggle.disabled = true;
      console.warn('Engine audio could not be initialized; continuing without sound.', error);
      return;
    }
  }
  audioContext.resume().catch((error) => {
    console.warn('Engine audio could not be resumed.', error);
  });
  updateEngineAudio();
}

function updateEngineAudio() {
  if (!gainNode || !audioContext) return;
  const active = soundEnabled && lapStarted && !paused && !raceFinished;
  gainNode.gain.setTargetAtTime(active ? 0.014 * gameSettings.engineVolume : 0, audioContext.currentTime, 0.08);
}

const qualityPresets = {
  performance: { renderScale: 0.67, msaaSamples: 0, antialias: false, shadows: 'off', renderDistance: 2000 },
  balanced: { renderScale: 0.75, msaaSamples: 2, antialias: true, shadows: 'low', renderDistance: 4000 },
  high: { renderScale: 1, msaaSamples: 4, antialias: true, shadows: 'high', renderDistance: 8000 },
  ultra: { renderScale: 1.5, msaaSamples: 8, antialias: true, shadows: 'ultra', renderDistance: 16000 }
};

function syncSettingsControls() {
  document.querySelector('#settings-quality').value = gameSettings.quality;
  document.querySelector('#settings-resolution').value = gameSettings.resolution;
  document.querySelector('#settings-aspect-ratio').value = gameSettings.aspectRatio;
  document.querySelector('#settings-render-scale').value = String(gameSettings.renderScale);
  document.querySelector('#settings-upscaler').value = gameSettings.upscaler;
  document.querySelector('#settings-dynamic-resolution').value = gameSettings.dynamicResolution ? 'on' : 'off';
  document.querySelector('#settings-dynamic-target').value = String(gameSettings.dynamicResolutionTarget);
  document.querySelector('#settings-texture-filtering').value = gameSettings.textureFiltering;
  document.querySelector('#settings-anisotropy').value = String(gameSettings.anisotropy);
  document.querySelector('#settings-msaa').value = String(gameSettings.msaaSamples);
  document.querySelector('#settings-shadows').value = gameSettings.shadows;
  document.querySelector('#settings-shadow-distance').value = String(gameSettings.shadowDistance);
  document.querySelector('#settings-fog').value = gameSettings.fogEnabled ? 'on' : 'off';
  document.querySelector('#settings-render-distance').value = String(gameSettings.renderDistance);
  document.querySelector('#settings-fps-limit').value = String(gameSettings.fpsLimit);
  document.querySelector('#settings-fps-counter').value = gameSettings.fpsCounter ? 'on' : 'off';
  document.querySelector('#settings-fxaa').value = gameSettings.fxaa ? 'on' : 'off';
  document.querySelector('#settings-sharpening').value = String(gameSettings.sharpening);
  document.querySelector('#settings-chromatic').value = String(gameSettings.chromaticAberration);
  document.querySelector('#settings-film-grain').value = String(gameSettings.filmGrain);
  document.querySelector('#settings-bloom').value = gameSettings.bloom ? 'on' : 'off';
  document.querySelector('#settings-gamma').value = String(gameSettings.gamma);
  fpsCounterElement.classList.toggle('hidden', !gameSettings.fpsCounter);
  document.querySelector('#settings-volume').value = String(Math.round(gameSettings.engineVolume * 100));
  document.querySelector('#settings-volume-output').value = `${Math.round(gameSettings.engineVolume * 100)}%`;
  document.querySelector('#settings-units').value = gameSettings.speedUnits;
  document.querySelector('#settings-steering').value = String(gameSettings.steeringSensitivity);
  document.querySelector('#settings-max-steering-angle').value = String(gameSettings.maxSteeringAngle);
  document.querySelector('#settings-steering-speed').value = String(gameSettings.steeringSpeedSensitivity);
  document.querySelector('#settings-fov').value = String(gameSettings.cameraFov);
  document.querySelector('#settings-hud-scale').value = String(gameSettings.hudScale);
  document.documentElement.style.setProperty('--hud-scale', String(gameSettings.hudScale));
  speedUnitElement.textContent = gameSettings.speedUnits === 'kmh' ? 'KM/H' : 'MPH';
  document.querySelector('#sound-toggle').innerHTML = `♫ <span>SOUND ${soundEnabled ? 'ON' : 'OFF'}</span>`;
}

function saveGameSettings() {
  writeLocalStorage('nordschleife-settings', JSON.stringify(gameSettings), 'SETTINGS COULD NOT BE SAVED');
}

function commitGameSettings(nextSettings) {
  const previousSettings = gameSettings;
  gameSettings = normalizeGameSettings(nextSettings);
  if (previousSettings.renderScale !== gameSettings.renderScale ||
      previousSettings.dynamicResolution !== gameSettings.dynamicResolution) {
    dynamicRenderScale = gameSettings.renderScale;
  }
  const graphicsChanged = previousSettings.renderScale !== gameSettings.renderScale ||
    previousSettings.resolution !== gameSettings.resolution ||
    previousSettings.aspectRatio !== gameSettings.aspectRatio ||
    previousSettings.msaaSamples !== gameSettings.msaaSamples ||
    previousSettings.upscaler !== gameSettings.upscaler ||
    previousSettings.shadows !== gameSettings.shadows ||
    previousSettings.shadowDistance !== gameSettings.shadowDistance ||
    previousSettings.renderDistance !== gameSettings.renderDistance ||
    previousSettings.fogEnabled !== gameSettings.fogEnabled ||
    previousSettings.fpsLimit !== gameSettings.fpsLimit ||
    previousSettings.dynamicResolution !== gameSettings.dynamicResolution ||
    previousSettings.dynamicResolutionTarget !== gameSettings.dynamicResolutionTarget ||
    previousSettings.fxaa !== gameSettings.fxaa ||
    previousSettings.sharpening !== gameSettings.sharpening ||
    previousSettings.chromaticAberration !== gameSettings.chromaticAberration ||
    previousSettings.filmGrain !== gameSettings.filmGrain ||
    previousSettings.bloom !== gameSettings.bloom ||
    previousSettings.gamma !== gameSettings.gamma ||
    previousSettings.cameraFov !== gameSettings.cameraFov;
  try {
    if (graphicsChanged) applyGraphicsSettings(previousSettings);
    if (previousSettings.textureFiltering !== gameSettings.textureFiltering ||
        previousSettings.anisotropy !== gameSettings.anisotropy) applyTextureFiltering();
    if (previousSettings.fpsLimit !== gameSettings.fpsLimit) lastRenderedAt = 0;
    soundEnabled = gameSettings.soundEnabled;
    syncSettingsControls();
    saveGameSettings();
    updateEngineAudio();
  } catch (error) {
    console.error('Game settings could not be applied.', error);
    gameSettings = previousSettings;
    soundEnabled = previousSettings.soundEnabled;
    syncSettingsControls();
    showToast('SETTINGS COULD NOT BE APPLIED');
  }
}

function readSettingsControls(changedControlId) {
  const updated = { ...gameSettings };
  updated.renderScale = Number(document.querySelector('#settings-render-scale').value);
  updated.resolution = document.querySelector('#settings-resolution').value;
  updated.aspectRatio = document.querySelector('#settings-aspect-ratio').value;
  updated.upscaler = document.querySelector('#settings-upscaler').value;
  updated.dynamicResolution = document.querySelector('#settings-dynamic-resolution').value === 'on';
  updated.dynamicResolutionTarget = Number(document.querySelector('#settings-dynamic-target').value);
  updated.textureFiltering = document.querySelector('#settings-texture-filtering').value;
  updated.anisotropy = Number(document.querySelector('#settings-anisotropy').value);
  updated.msaaSamples = Number(document.querySelector('#settings-msaa').value);
  updated.antialias = updated.msaaSamples > 0;
  updated.shadows = document.querySelector('#settings-shadows').value;
  updated.shadowDistance = Number(document.querySelector('#settings-shadow-distance').value);
  updated.fogEnabled = document.querySelector('#settings-fog').value === 'on';
  updated.renderDistance = Number(document.querySelector('#settings-render-distance').value);
  updated.fpsLimit = Number(document.querySelector('#settings-fps-limit').value);
  updated.fpsCounter = document.querySelector('#settings-fps-counter').value === 'on';
  updated.fxaa = document.querySelector('#settings-fxaa').value === 'on';
  updated.sharpening = Number(document.querySelector('#settings-sharpening').value);
  updated.chromaticAberration = Number(document.querySelector('#settings-chromatic').value);
  updated.filmGrain = Number(document.querySelector('#settings-film-grain').value);
  updated.bloom = document.querySelector('#settings-bloom').value === 'on';
  updated.gamma = Number(document.querySelector('#settings-gamma').value);
  updated.engineVolume = Number(document.querySelector('#settings-volume').value) / 100;
  updated.speedUnits = document.querySelector('#settings-units').value;
  updated.steeringSensitivity = Number(document.querySelector('#settings-steering').value);
  updated.maxSteeringAngle = Number(document.querySelector('#settings-max-steering-angle').value);
  updated.steeringSpeedSensitivity = Number(document.querySelector('#settings-steering-speed').value);
  updated.cameraFov = Number(document.querySelector('#settings-fov').value);
  updated.hudScale = Number(document.querySelector('#settings-hud-scale').value);
  if ([
    'settings-resolution', 'settings-aspect-ratio', 'settings-render-scale', 'settings-upscaler',
    'settings-msaa', 'settings-shadows', 'settings-render-distance', 'settings-fxaa',
    'settings-dynamic-resolution', 'settings-bloom'
  ].includes(changedControlId)) updated.quality = 'custom';
  commitGameSettings(updated);
}

function selectedNosKit(carState = activeGarageCar) {
  return nitrousKits[carState?.nosKit] ?? nitrousKits['nos-100'];
}

function nitrousPowerFactor(carState) {
  const power = Math.max(1, installedPower(carState));
  return (power + selectedNosKit(carState).shotHp) / power;
}

function compressedAirPowerFactor(carState) {
  const performance = installedPerformance(carState);
  return performance.power > 0 ? performance.peakPower / performance.power : 1;
}

function activeBoostPowerFactor(nosActive, airActive) {
  return (nosActive ? nitrousPowerFactor(activeGarageCar) : 1) *
    (airActive ? compressedAirPowerFactor(activeGarageCar) : 1);
}

function updateAirDisplay(active = false) {
  const kit = inductionKits[activeGarageCar?.inductionKit];
  const installed = kit?.type === 'compressed-air';
  const charge = installed ? activeGarageCar.airCharge : 0;
  const capacity = installed ? kit.capacitySeconds : 1;
  airFill.style.width = `${installed ? charge / capacity * 100 : 0}%`;
  airStatus.textContent = !installed
    ? 'NO AIR BOOST'
    : active
      ? 'ACTIVE'
      : charge > 0
        ? `${charge.toFixed(1)} SEC`
        : 'EMPTY';
  airMeter.setAttribute('aria-valuenow', String(charge));
  airMeter.setAttribute('aria-valuemax', String(capacity));
  airMeter.dataset.active = String(active);
}

function updateNosDisplay(active = false) {
  const charge = activeGarageCar?.nosCharge ?? 0;
  const installed = activeGarageCar?.nosInstalled === true;
  const capacity = selectedNosKit().capacitySeconds;
  nosFill.style.width = `${installed ? charge / capacity * 100 : 0}%`;
  nosStatus.textContent = !installed
    ? 'NO KIT'
    : active
      ? 'ACTIVE'
      : charge > 0
        ? `${charge.toFixed(1)} SEC`
        : 'EMPTY';
  nosMeter.setAttribute('aria-valuenow', String(charge));
  nosMeter.setAttribute('aria-valuemax', String(capacity));
  nosMeter.dataset.active = String(active);
}

function refreshNosControls() {
  const installed = activeGarageCar.nosInstalled;
  const requestedKit = nitrousKits[nosKitSelect.value] ? nosKitSelect.value : activeGarageCar.nosKit;
  const requestedDefinition = nitrousKits[requestedKit];
  const kitChanged = installed && requestedKit !== activeGarageCar.nosKit;
  const cost = !installed || kitChanged
    ? requestedDefinition.cost
    : nosRefillCost(activeGarageCar.nosCharge, requestedDefinition.capacitySeconds);
  nosButton.disabled = cost === 0 || cost > garageState.credits;
  nosButton.textContent = !installed || kitChanged
    ? `${installed ? 'UPGRADE' : 'INSTALL'} NOS · €${cost.toLocaleString('en-US')}`
    : cost > 0
      ? `REFILL NOS · €${cost.toLocaleString('en-US')}`
      : `NOS READY · ${requestedDefinition.capacitySeconds.toFixed(1)} SEC`;
  nosGarageDetail.textContent = installed
    ? `${selectedNosKit().shotHp} HP SHOT · BOTTLE ${activeGarageCar.nosCharge.toFixed(1)} / ${selectedNosKit().capacitySeconds.toFixed(1)} SEC · HOLD SHIFT`
    : `${requestedDefinition.shotHp} HP SHOT · ${requestedDefinition.capacitySeconds.toFixed(1)} SEC · KIT FITS ANY CAR`;
  updateNosDisplay();
}

function refreshAirBoostControls() {
  const kit = inductionKits[activeGarageCar.inductionKit];
  const installed = kit.type === 'compressed-air';
  airBoostButton.classList.toggle('hidden', !installed);
  airBoostDetail.classList.toggle('hidden', !installed);
  if (!installed) {
    airBoostButton.disabled = true;
    airBoostDetail.textContent = 'Compressed-air kits provide a short, shift-activated boost.';
    updateAirDisplay();
    return;
  }
  const cost = compressedAirRefillCost(activeGarageCar.airCharge, kit.capacitySeconds, kit.refillCost);
  airBoostButton.disabled = cost === 0 || cost > garageState.credits;
  airBoostButton.textContent = cost
    ? `REFILL AIR BOTTLE · €${cost.toLocaleString('en-US')}`
    : `AIR BOTTLE READY · ${kit.capacitySeconds.toFixed(1)} SEC`;
  airBoostDetail.textContent =
    `${kit.name} · ${activeGarageCar.airCharge.toFixed(1)} / ${kit.capacitySeconds.toFixed(1)} SEC · ${kit.maxBoostPsi} PSI MAX · HOLD SHIFT UNDER THROTTLE`;
  updateAirDisplay();
}

function applyNitrous(dt, throttle) {
  const previousActive = nosWasActive;
  const capacitySeconds = selectedNosKit().capacitySeconds;
  const result = consumeNos(activeGarageCar, {
    dt,
    throttle,
    activated: keys.has('shift'),
    capacitySeconds
  });
  activeGarageCar.nosCharge = result.nosCharge;
  nosWasActive = result.active;
  updateNosDisplay(result.active);

  if (result.active && !previousActive) showToast('NOS ENGAGED · POWER BOOST');
  if (previousActive && !result.active && result.nosCharge === 0) showToast('NOS EMPTY · REFILL IN GARAGE');
  if (result.active) {
    nosSaveAccumulator += dt;
    if (nosSaveAccumulator >= 1) {
      nosSaveAccumulator %= 1;
      saveGarage();
    }
  } else {
    if (previousActive) saveGarage();
    nosSaveAccumulator = 0;
  }
  return result.active;
}

function applyCompressedAir(dt, throttle) {
  const previousActive = airWasActive;
  const kit = inductionKits[activeGarageCar.inductionKit];
  const installed = kit.type === 'compressed-air';
  const result = consumeCompressedAir(activeGarageCar, {
    dt,
    throttle,
    activated: keys.has('shift'),
    installed,
    capacitySeconds: kit.capacitySeconds ?? 10
  });
  activeGarageCar.airCharge = result.airCharge;
  airWasActive = result.active;
  updateAirDisplay(result.active);

  if (result.active && !previousActive) showToast('COMPRESSED-AIR BOOST ACTIVE');
  if (previousActive && !result.active && result.airCharge === 0) showToast('AIR BOTTLE EMPTY · REFILL IN GARAGE');
  if (result.active) {
    airSaveAccumulator += dt;
    if (airSaveAccumulator >= 1) {
      airSaveAccumulator %= 1;
      saveGarage();
    }
  } else {
    if (previousActive) saveGarage();
    airSaveAccumulator = 0;
  }
  return result.active;
}

function clearDrivingKeys() {
  keys.clear();
  for (const { button } of activeTouchKeys.values()) button.classList.remove('pressed');
  activeTouchKeys.clear();
}

function togglePause() {
  if (!lapStarted || raceFinished) return;
  paused = !paused;
  if (paused) clearDrivingKeys();
  else {
    clock.getDelta();
    document.activeElement?.blur?.();
  }
  pauseScreen.classList.toggle('hidden', !paused);
  updateEngineAudio();
}

function recoverToTrack() {
  if (!lapStarted || paused || raceFinished) return;
  clearDrivingKeys();
  speed = 0;
  lateralVelocity = 0;
  yawRate = 0;
  lateralAcceleration = 0;
  longitudinalAcceleration = 0;
  steer = 0;
  crashContact = false;

  if (activeRaceMode === 'drag') {
    if (dragRaceState) dragRaceState = { ...dragRaceState, speed: 0 };
    playerPosition.set(DRAG_LANES[3], 0, DRAG_GRID_START_Z + raceDistance);
    heading = 0;
    car.position.set(
      DRAG_LANES[3],
      0.12 + (activeGarageCar.tune.rideHeight - 100) * 0.0015,
      DRAG_GRID_START_Z + raceDistance
    );
    car.rotation.set(0, 0, 0);
    showToast('DRAG STRIP RECOVERY · SPEED RESET');
    return;
  }

  const point = projectToTrack(playerPosition, playerTrackPose);
  currentTrackPoint = point;
  playerPosition.copy(point.point);
  progress = ((point.index / samples) % 1 + 1) % 1;
  heading = Math.atan2(point.tangent.x, point.tangent.z);
  startGateArmed = false;
  showToast('TRACK RECOVERY · RACE PROGRESS KEPT');
}

function cycleCamera() {
  if (!lapStarted || paused || raceFinished) return;
  cameraMode = (cameraMode + 1) % 4;
  showToast(['CHASE CAM', 'HIGH CAM', 'CLOSE CAM', 'HOOD CAM'][cameraMode]);
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${remainder.toFixed(3).padStart(6, '0')}`;
}

function formatStoredTime(seconds) {
  return Number.isFinite(seconds) ? formatTime(seconds) : '—:—.---';
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('visible'), 1800);
}

function applyDamage(amount) {
  if (amount <= 0 || activeGarageCar.condition <= 1) return;
  const previousCondition = Math.floor(activeGarageCar.condition);
  activeGarageCar.condition = Math.max(1, activeGarageCar.condition - amount);
  const nextCondition = Math.floor(activeGarageCar.condition);
  raceConditionElement.textContent = `CAR ${nextCondition}%`;
  if (nextCondition < previousCondition) {
    updateVehicleStats();
    saveGarage();
  }
}

function finishRace(lapTime) {
  const position = 1 + rivals.filter((rival) => rival.distance > raceDistance).length;
  const prize = [0, 15000, 10500, 7500][position] ?? 3500;
  garageState.credits += prize;
  creditsElement.textContent = garageState.credits.toLocaleString('en-US');
  saveGarage();
  racePositionElement.textContent = `P${position} / ${rivals.length + 1}`;
  finishTitle.textContent = `P${position}`;
  const eventSummary = activeRaceMode === 'drag'
    ? `${activeDragEvent.name} · ${formatDistance(activeDragEvent.distance)}`
    : `${vehicle.className} · ${rivals.length + 1} CARS`;
  let recordSummary = '';
  if (activeRaceMode === 'drag') {
    const record = recordDragTime(dragBestTimes, activeDragEvent.id, lapTime);
    dragBestTimes = record.records;
    bestElement.textContent = formatStoredTime(record.best);
    if (record.improved) {
      recordSummary = ' · PERSONAL BEST';
      writeLocalStorage(dragBestStorageKey, JSON.stringify(dragBestTimes), 'DRAG RECORD SAVE FAILED');
    }
  }
  finishDetail.textContent = `${eventSummary} · ${formatTime(lapTime)}${recordSummary} · +€${prize.toLocaleString('en-US')}`;
  finishScreen.classList.remove('hidden');
  paused = true;
  raceFinished = true;
  clearDrivingKeys();
  updateEngineAudio();
}

function updateDragRace(dt) {
  const throttle = keys.has('w') || keys.has('arrowup') ? 1 : 0;
  const braking = keys.has('s') || keys.has('arrowdown') || keys.has(' ');
  const activeTime = dragActiveTime(dragRaceState, dt);
  const nosActive = activeTime > 0 && applyNitrous(activeTime, throttle);
  const airActive = activeTime > 0 && applyCompressedAir(activeTime, throttle);
  const boostPowerFactor = activeBoostPowerFactor(nosActive, airActive);
  const gearbox = gearboxTypes[activeGarageCar.transmission.type];
  const gearRatio = activeGarageCar.transmission.ratios[Math.min(currentGear - 1, activeGarageCar.transmission.ratios.length - 1)];
  const induction = inductionKits[activeGarageCar.inductionKit];
  engineBoost = induction.lag
    ? THREE.MathUtils.damp(engineBoost, throttle > 0 ? 1 : 0, 1 / induction.lag, dt)
    : throttle;
  const powerDelivery = induction.lag ? 0.62 + engineBoost * 0.38 : 1;
  const previousSpeed = speed;
  const gearMultiplier = gearbox.type === 'cvt'
    ? gearRatio / 2.8 * 1.12
    : gearRatio / activeGarageCar.transmission.ratios[0];
  const accelerationDemand = vehicle.acceleration * gearMultiplier *
    powerDelivery * boostPowerFactor;
  const dragDriveForce = calculatePowerLimitedDriveForce({
    powerHp: vehicle.power * boostPowerFactor,
    speed: Math.abs(speed),
    requestedForce: vehicle.mass * accelerationDemand,
    tireForceLimit: vehicle.mass * vehicle.maxLateralG * 9.81
  });
  dragRaceState = stepDragRace(dragRaceState, {
    dt,
    throttle,
    braking,
    acceleration: dragDriveForce / vehicle.mass,
    brakePower: vehicle.braking * 1.55,
    maxSpeed: gearSpeedLimit(vehicle.maxSpeed, activeGarageCar.transmission, currentGear),
    aeroDrag: vehicle.aeroDrag
  });
  speed = dragRaceState.speed;
  elapsed = dragRaceState.elapsed;
  raceDistance = dragRaceState.distance;
  longitudinalAcceleration = dt > 0 ? (speed - previousSpeed) / dt : 0;
  playerPosition.set(DRAG_LANES[3], 0, DRAG_GRID_START_Z + raceDistance);
  car.position.set(
    DRAG_LANES[3],
    0.12 + (activeGarageCar.tune.rideHeight - 100) * 0.0015,
    DRAG_GRID_START_Z + raceDistance
  );
  car.rotation.set(THREE.MathUtils.clamp(-longitudinalAcceleration * 0.003, -0.06, 0.06), 0, 0);
  if (car.userData.wing) car.userData.wing.rotation.x = -THREE.MathUtils.degToRad(activeGarageCar.tune.wingAngle);
  for (const wheel of wheelMeshes) {
    wheel.pivot.rotation.y = 0;
    wheel.tire.rotation.x -= speed * dt / 0.42;
  }
  if (dragRaceState.started) updateDragRivals(dt);

  let nextStage = 'green';
  let nextLabel = 'GREEN';
  let litIndex = 3;
  if (!dragRaceState.started) {
    if (dragRaceState.countdown > 2) {
      nextStage = 'staging';
      nextLabel = 'STAGING';
      litIndex = 0;
    } else if (dragRaceState.countdown > 1) {
      nextStage = 'amber-one';
      nextLabel = 'AMBER';
      litIndex = 1;
    } else {
      nextStage = 'amber-two';
      nextLabel = 'AMBER';
      litIndex = 2;
    }
  }
  if (nextStage !== dragTreeStage) {
    dragTreeLights.forEach((light, index) => light.classList.toggle('lit', index === litIndex));
    dragTreeLabel.textContent = nextLabel;
    dragTreeStage = nextStage;
  }
  dragReadoutAccumulator += dt;
  if (dragReadoutAccumulator >= 0.1) {
    dragReadoutAccumulator %= 0.1;
    dragDistanceReadout.textContent = `${formatDistance(raceDistance).toUpperCase()} / ${formatDistance(activeDragEvent.distance).toUpperCase()}`;
  }

  if (dragRaceState.started) {
    const engineHeat = Math.max(0, vehicle.power - 300) * 0.07 + activeGarageCar.tune.boost * 0.8;
    const targetTemperature = 75 + engineHeat * (1 - activeGarageCar.tune.cooling / 130) +
      (nosActive ? 15 : 0) - speed * 0.08;
    engineTemperature = THREE.MathUtils.damp(engineTemperature, targetTemperature, 0.45 + activeGarageCar.tune.cooling / 100 * 0.9, dt);
    if (engineTemperature > 120) applyDamage((engineTemperature - 120) * 0.00035 * dt);
    if (audioContext && oscillator && gainNode && !raceFinished) {
      const rpm = 850 + Math.min(6400, speed / vehicle.maxSpeed * 6400 + throttle * 450);
      oscillator.frequency.setTargetAtTime(34 + rpm / 42, audioContext.currentTime, 0.08);
      gainNode.gain.setTargetAtTime(soundEnabled ? (0.012 + rpm * 0.0000014) * gameSettings.engineVolume : 0, audioContext.currentTime, 0.08);
    }
  }
  if (dragRaceState.finished && !raceFinished) finishRace(elapsed);
}

function nearestCorner(t) {
  let name = corners[0][0];
  for (const [corner, position] of corners) {
    if (t >= position) name = corner;
  }
  return name;
}

function createTrackPose() {
  return {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    normal: new THREE.Vector3(),
    up: new THREE.Vector3(),
    y: 0,
    index: 0,
    curvature: 0,
    bankAngle: 0
  };
}

function pointAtProgress(t, target = createTrackPose()) {
  const scaled = ((t % 1) + 1) % 1 * samples;
  const index = Math.floor(scaled);
  const blend = scaled - index;
  const a = frameAt(index);
  const b = frameAt(index + 1);
  target.point.copy(a.point).lerp(b.point, blend);
  target.point.y = THREE.MathUtils.lerp(a.y, b.y, blend);
  target.tangent.copy(a.tangent).lerp(b.tangent, blend).normalize();
  target.normal.copy(a.normal).lerp(b.normal, blend).normalize();
  target.up.copy(a.up).lerp(b.up, blend).normalize();
  target.y = target.point.y;
  target.index = index;
  target.curvature = THREE.MathUtils.lerp(a.curvature, b.curvature, blend);
  target.bankAngle = THREE.MathUtils.lerp(a.bankAngle, b.bankAngle, blend);
  return target;
}

function projectToTrack(position, target = createTrackPose()) {
  let bestProgress = progress * samples;
  let bestDistanceSquared = Infinity;
  let bestProgressDistance = Infinity;
  const search = (center, radius) => {
    for (let offset = -radius; offset <= radius; offset++) {
      const index = ((center + offset) % samples + samples) % samples;
      const next = (index + 1) % samples;
      const a = path[index];
      const b = path[next];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lengthSquared = dx * dx + dz * dz;
      const blend = lengthSquared === 0 ? 0 : THREE.MathUtils.clamp(((position.x - a.x) * dx + (position.z - a.z) * dz) / lengthSquared, 0, 1);
      const px = a.x + dx * blend;
      const pz = a.z + dz * blend;
      const distanceSquared = (position.x - px) ** 2 + (position.z - pz) ** 2;
      const candidateProgress = (index + blend) / samples;
      const wrappedDelta = ((candidateProgress - progress + 1.5) % 1) - 0.5;
      const progressDistance = Math.abs(wrappedDelta);
      if (distanceSquared < bestDistanceSquared - 1e-5 ||
          (Math.abs(distanceSquared - bestDistanceSquared) <= 1e-5 && progressDistance < bestProgressDistance)) {
        bestDistanceSquared = distanceSquared;
        bestProgressDistance = progressDistance;
        bestProgress = index + blend;
      }
    }
  };
  search(Math.round(progress * samples), 96);
  if (bestDistanceSquared > 4900) {
    bestDistanceSquared = Infinity;
    bestProgressDistance = Infinity;
    search(0, Math.floor(samples / 2));
  }
  const pose = pointAtProgress(bestProgress / samples, target);
  pose.distanceSquared = bestDistanceSquared;
  return pose;
}

const mapBounds = path.reduce((bounds, point) => ({
  minX: Math.min(bounds.minX, point.x), maxX: Math.max(bounds.maxX, point.x),
  minZ: Math.min(bounds.minZ, point.z), maxZ: Math.max(bounds.maxZ, point.z)
}), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
const mapWidth = mapCanvas.width;
const mapHeight = mapCanvas.height;
const mapScale = Math.min((mapWidth - 30) / (mapBounds.maxX - mapBounds.minX), (mapHeight - 24) / (mapBounds.maxZ - mapBounds.minZ));
const mapXOffset = (mapWidth - (mapBounds.maxX - mapBounds.minX) * mapScale) / 2;
const mapYOffset = (mapHeight - (mapBounds.maxZ - mapBounds.minZ) * mapScale) / 2;
const mapPoint = (point) => [mapXOffset + (point.x - mapBounds.minX) * mapScale, mapHeight - mapYOffset - (point.z - mapBounds.minZ) * mapScale];
const trackMapPath = new Path2D();
path.forEach((point, index) => {
  const [x, y] = mapPoint(point);
  if (index === 0) trackMapPath.moveTo(x, y);
  else trackMapPath.lineTo(x, y);
});
trackMapPath.closePath();

function drawMap() {
  mapContext.clearRect(0, 0, mapWidth, mapHeight);
  mapContext.fillStyle = 'rgba(11, 15, 11, .45)';
  mapContext.fillRect(0, 0, mapWidth, mapHeight);
  mapContext.lineJoin = 'round';
  mapContext.lineCap = 'round';
  mapContext.strokeStyle = 'rgba(255,255,255,.25)';
  mapContext.lineWidth = 6;
  mapContext.stroke(trackMapPath);
  mapContext.strokeStyle = '#d5ff39';
  mapContext.lineWidth = 1.5;
  mapContext.stroke(trackMapPath);
  const [x, y] = mapPoint(playerPosition);
  mapContext.beginPath();
  mapContext.arc(x, y, 4.2, 0, Math.PI * 2);
  mapContext.fillStyle = '#d5ff39';
  mapContext.shadowBlur = 9;
  mapContext.shadowColor = '#d5ff39';
  mapContext.fill();
  mapContext.shadowBlur = 0;
}

const cameraForward = new THREE.Vector3();
const cameraDesired = new THREE.Vector3();
const cameraHoodPosition = new THREE.Vector3();

function placeCar(point, dt) {
  const offsetX = playerPosition.x - point.point.x;
  const offsetZ = playerPosition.z - point.point.z;
  const normalLength = Math.hypot(point.normal.x, point.normal.z) || 1;
  const lateralOffset = (offsetX * point.normal.x + offsetZ * point.normal.z) / normalLength;
  const grade = Math.atan2(point.tangent.y, Math.hypot(point.tangent.x, point.tangent.z));
  car.position.set(
    playerPosition.x,
    point.y + point.normal.y * lateralOffset / normalLength + 0.12 + (activeGarageCar.tune.rideHeight - 100) * 0.0015,
    playerPosition.z
  );
  if (car.userData.wing) car.userData.wing.rotation.x = -THREE.MathUtils.degToRad(activeGarageCar.tune.wingAngle);
  car.rotation.set(-grade + THREE.MathUtils.clamp(longitudinalAcceleration * 0.004, -0.08, 0.08), heading, point.bankAngle + THREE.MathUtils.clamp(-lateralAcceleration * 0.004, -0.11, 0.11));
  const wheelSteerAngle = calculateSteeringAngle({
    input: steer,
    steeringLock: THREE.MathUtils.degToRad(gameSettings.maxSteeringAngle),
    speed: Math.abs(speed),
    maxLateralG: vehicle.maxLateralG,
    direction: speed < 0 ? -1 : 1,
    toe: activeGarageCar.tune.toe,
    speedSensitivity: gameSettings.steeringSpeedSensitivity
  });
  for (const wheel of wheelMeshes) {
    wheel.pivot.rotation.y = wheel.isFront ? wheelSteerAngle : 0;
    wheel.tire.rotation.x -= speed * dt / 0.42;
  }
  return point;
}

function updateCamera(dt, point) {
  if (garageMode) {
    const target = car.position;
    const horizontal = Math.cos(garageOrbit.pitch) * garageOrbit.distance;
    camera.position.set(
      target.x + Math.sin(garageOrbit.yaw) * horizontal,
      target.y + 2.4 + Math.sin(garageOrbit.pitch) * garageOrbit.distance,
      target.z + Math.cos(garageOrbit.yaw) * horizontal
    );
    camera.lookAt(target.x, target.y + 0.85, target.z);
    return;
  }
  if (activeRaceMode === 'drag') {
    const speedFraction = Math.min(1, Math.abs(speed) / vehicle.maxSpeed);
    const forward = cameraForward.set(Math.sin(heading), 0, Math.cos(heading));
    if (cameraMode === 3) {
      const hoodPosition = cameraHoodPosition.set(
        car.position.x + forward.x * 1.35,
        car.position.y + 1.35,
        car.position.z + forward.z * 1.35
      );
      camera.position.lerp(hoodPosition, 1 - Math.exp(-dt * 10));
      camera.lookAt(
        car.position.x + forward.x * 36,
        car.position.y + 1.1,
        car.position.z + forward.z * 36
      );
      return;
    }
    const targetDistance = (cameraMode === 0 ? 9.5 : cameraMode === 1 ? 16.5 : 6) + speedFraction * 0.8;
    const height = cameraMode === 0 ? 4.5 : cameraMode === 1 ? 7.8 : 2.5;
    const desired = cameraDesired.set(
      car.position.x,
      car.position.y + height,
      car.position.z - targetDistance
    );
    camera.position.lerp(desired, 1 - Math.exp(-dt * (5.5 + speedFraction * 2.5)));
    camera.lookAt(car.position.x, car.position.y + 0.9, car.position.z + (cameraMode === 2 ? 12 : 22));
    return;
  }
  const grade = Math.atan2(point.tangent.y, Math.hypot(point.tangent.x, point.tangent.z));
  const forward = cameraForward.set(
    Math.sin(heading) * Math.cos(grade),
    Math.sin(grade),
    Math.cos(heading) * Math.cos(grade)
  );
  const speedFraction = Math.min(1, Math.abs(speed) / vehicle.maxSpeed);
  if (cameraMode === 3) {
    const hoodPosition = cameraHoodPosition.set(
      car.position.x + forward.x * 1.5,
      car.position.y + 1.35 + forward.y,
      car.position.z + forward.z * 1.5
    );
    camera.position.lerp(hoodPosition, 1 - Math.exp(-dt * 10));
    camera.lookAt(
      car.position.x + forward.x * 36,
      car.position.y + 1.1 + forward.y * 36,
      car.position.z + forward.z * 36
    );
    return;
  }
  const targetDistance = (cameraMode === 0 ? 9.5 : cameraMode === 1 ? 15 : 5.8) + speedFraction * 0.9;
  const height = cameraMode === 0 ? 4.8 : cameraMode === 1 ? 7.8 : 2.4;
  const desired = cameraDesired.set(
    car.position.x - forward.x * targetDistance,
    car.position.y + height,
    car.position.z - forward.z * targetDistance
  );
  camera.position.lerp(desired, 1 - Math.exp(-dt * (5.5 + speedFraction * 2.5)));
  const lookAhead = cameraMode === 2 ? 10 : 14;
  camera.lookAt(
    car.position.x + forward.x * lookAhead,
    car.position.y + (cameraMode === 2 ? 1.25 : 0.9),
    car.position.z + forward.z * lookAhead
  );
}

function setGarageMode(enabled) {
  garageMode = enabled;
  document.body.classList.toggle('garage-mode', enabled);
  document.body.classList.toggle('drag-race', !enabled && activeRaceMode === 'drag');
  garageEnvironment.visible = enabled;
  dragEnvironment.visible = !enabled && activeRaceMode === 'drag';
  dragTree.classList.toggle('hidden', enabled || activeRaceMode !== 'drag');
  touchControls.classList.toggle('hidden', enabled);
  trackWorldObjects.forEach((object) => { object.visible = !enabled && activeRaceMode === 'circuit'; });
  rivals.forEach(({ group }) => { group.visible = !enabled; });
  if (enabled) {
    car.position.set(0, 0.02 + (activeGarageCar.tune.rideHeight - 100) * 0.0015, 0);
    car.rotation.set(0, 0.38, 0);
    cameraMode = 0;
  }
}

function update(dt) {
  let point = activeRaceMode === 'drag' ? startPoint : currentTrackPoint;
  if (lapStarted && !paused && activeRaceMode === 'drag') updateDragRace(dt);
  if (lapStarted && !paused && activeRaceMode === 'circuit') {
    elapsed += dt;
    const previousGateDistance = (
      (playerPosition.x - startPoint.point.x) * startPoint.tangent.x +
      (playerPosition.z - startPoint.point.z) * startPoint.tangent.z
    ) / startGateTangentLength;
    const throttle = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    const steeringInput = ((keys.has('a') || keys.has('arrowright') ? 1 : 0) - (keys.has('d') || keys.has('arrowleft') ? 1 : 0)) * gameSettings.steeringSensitivity;
    const braking = keys.has(' ');
    const nosActive = applyNitrous(dt, throttle);
    const airActive = applyCompressedAir(dt, throttle);
    const boostPowerFactor = activeBoostPowerFactor(nosActive, airActive);
    steer = THREE.MathUtils.damp(steer, steeringInput, 5.5, dt);

    const normalLength = Math.hypot(point.normal.x, point.normal.z) || 1;
    const sideOffset = ((playerPosition.x - point.point.x) * point.normal.x + (playerPosition.z - point.point.z) * point.normal.z) / normalLength;
    const surfaceGrip = calculateSurfaceGrip(sideOffset, roadHalfWidth) * (selectedTrack.surfaceGrip ?? 1);
    const onRoad = Math.abs(sideOffset) < roadHalfWidth;
    const speedBeforeUpdate = speed;
    const speedMagnitude = Math.abs(speed);
    const induction = inductionKits[activeGarageCar.inductionKit];
    engineBoost = induction.lag
      ? THREE.MathUtils.damp(engineBoost, throttle > 0 ? 1 : 0, 1 / induction.lag, dt)
      : throttle > 0 ? 1 : 0;
    const powerDelivery = induction.lag ? 0.62 + engineBoost * 0.38 : 1;
    const engineHeat = Math.max(0, vehicle.power - 300) * 0.07 + activeGarageCar.tune.boost * 0.8;
    const targetEngineTemperature = 75 + engineHeat * (1 - activeGarageCar.tune.cooling / 130) +
      (nosActive ? 15 : 0) + (airActive ? 10 : 0) - speedMagnitude * 0.08;
    engineTemperature = THREE.MathUtils.damp(
      engineTemperature,
      targetEngineTemperature,
      0.45 + activeGarageCar.tune.cooling / 100 * 0.9,
      dt
    );
    if (engineTemperature > 120) applyDamage((engineTemperature - 120) * 0.00035 * dt);
    const aeroDrag = (activeGarageCar.tune.frontDownforce + activeGarageCar.tune.rearDownforce) * 0.00025 +
      Math.max(0, activeGarageCar.tune.wingAngle) * 0.001;
    const grade = Math.atan2(point.tangent.y, Math.hypot(point.tangent.x, point.tangent.z));
    const drag = 0.12 + vehicle.power * 745.7 * 0.86 /
      (vehicle.mass * Math.max(vehicle.maxSpeed, 1)) *
      (speedMagnitude / Math.max(vehicle.maxSpeed, 1)) ** 2 *
      (1 + aeroDrag) * (onRoad ? 1 : 3.5);
    let driveDemand = 0;
    const oppositeThrottle = throttle !== 0 && speedBeforeUpdate !== 0 &&
      Math.sign(throttle) !== Math.sign(speedBeforeUpdate);
    if (throttle !== 0 && !oppositeThrottle) {
      const reverseFactor = speedBeforeUpdate < 0 ? 0.52 : 1;
      const transmission = activeGarageCar.transmission;
      const gearbox = gearboxTypes[transmission.type];
      const gearRatio = transmission.ratios[Math.min(currentGear - 1, transmission.ratios.length - 1)];
      const gearMultiplier = gearbox.type === 'cvt'
        ? gearRatio / 2.8 * 1.12
        : gearRatio / transmission.ratios[0];
      driveDemand = Math.abs(throttle) * vehicle.mass * vehicle.acceleration * reverseFactor *
        powerDelivery * gearMultiplier * boostPowerFactor;
    }
    const forwardSpeed = Math.abs(speedBeforeUpdate);
    const direction = speedBeforeUpdate < 0 ? -1 : 1;
    const steeringAngle = calculateSteeringAngle({
      input: steer,
      steeringLock: THREE.MathUtils.degToRad(gameSettings.maxSteeringAngle),
      speed: forwardSpeed,
      maxLateralG: vehicle.maxLateralG,
      direction,
      toe: activeGarageCar.tune.toe,
      speedSensitivity: gameSettings.steeringSpeedSensitivity
    });
    const frontAxle = 1.18;
    const rearAxle = 1.52;
    const yawInertia = vehicle.mass * 2.55;
    const brakingDemand = braking ? 0.88 : oppositeThrottle ? 0.48 : 0;
    const bankAngle = point.bankAngle;
    const bankedLoad = 9.81 * Math.cos(bankAngle) +
      Math.abs(speedBeforeUpdate * yawRate) * Math.sin(Math.abs(bankAngle));
    const tireForceLimit = vehicle.mass * bankedLoad * vehicle.maxLateralG * surfaceGrip *
      Math.sqrt(1 - brakingDemand ** 2);
    const aeroSpeed = (forwardSpeed / Math.max(vehicle.maxSpeed, 1)) ** 2;
    const frontForceLimit = tireForceLimit * vehicle.frontWeight * (1 + vehicle.aeroBalance * 0.55) *
      (1 + activeGarageCar.tune.frontDownforce * aeroSpeed * 0.001);
    const rearForceLimit = tireForceLimit * (1 - vehicle.frontWeight) * (1 - vehicle.aeroBalance * 0.55) *
      (1 + activeGarageCar.tune.rearDownforce * aeroSpeed * 0.001);
    const corneringStiffness = tireForceLimit / 0.12;
    const carProfile = modelProfiles[vehicles[activeGarageCar.id].model] ?? modelProfiles['911'];
    const trackWidth = carProfile.track * 1.45 / 1.08;
    const layout = [
      'rwd', 'fwd', 'awd', 'awd-rear', 'awd-front-60', 'awd-rear-70',
      'awd-front-70', 'awd-rear-80', 'awd-front-80', 'awd-rear-90', 'awd-front-90'
    ][activeGarageCar.tune.driveLayout];
    const driveSplit = calculateDrivetrainSplit(layout);
    const forceLimitedDemand = calculatePowerLimitedDriveForce({
      powerHp: vehicle.power * boostPowerFactor,
      speed: forwardSpeed,
      requestedForce: driveDemand,
      tireForceLimit: frontForceLimit * driveSplit.front + rearForceLimit * driveSplit.rear
    });
    const frontAxleForces = calculateAxleForces({
      axle: 'front',
      lateralVelocity,
      forwardSpeed,
      yawRate,
      axlePosition: frontAxle,
      trackWidth,
      axleForceLimit: frontForceLimit,
      corneringStiffness,
      steeringAngle: forwardSpeed > 2 ? steeringAngle : 0,
      diffType: ['open', 'clutch-lsd', 'torsen', 'welded'][activeGarageCar.tune.frontDiffType],
      diffLock: activeGarageCar.tune.frontDiffLock,
      driveDemand: forceLimitedDemand * driveSplit.front,
      handbrakeGrip: 1
    });
    const rearAxleForces = calculateAxleForces({
      axle: 'rear',
      lateralVelocity,
      forwardSpeed,
      yawRate,
      axlePosition: rearAxle,
      trackWidth,
      axleForceLimit: rearForceLimit,
      corneringStiffness,
      diffType: ['open', 'clutch-lsd', 'torsen', 'welded'][activeGarageCar.tune.rearDiffType],
      diffLock: activeGarageCar.tune.rearDiffLock,
      driveDemand: forceLimitedDemand * driveSplit.rear,
      handbrakeGrip: braking ? 0.35 : 1
    });
    const deliveredDriveForce = frontAxleForces.longitudinalForce + rearAxleForces.longitudinalForce;
    if (driveDemand > 0) speed += Math.sign(throttle) * deliveredDriveForce / vehicle.mass * dt;
    if (oppositeThrottle && speed !== 0) {
      speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - vehicle.braking * dt);
    }
    speed += -9.81 * Math.sin(grade) * (speed < 0 ? -1 : 1) * dt;
    speed -= Math.sign(speed) * drag * dt;
    if (braking && speed !== 0) speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - vehicle.braking * 1.55 * dt);
    speed = THREE.MathUtils.clamp(
      speed,
      -10,
      gearSpeedLimit(vehicle.maxSpeed, activeGarageCar.transmission, currentGear)
    );
    longitudinalAcceleration = dt > 0 ? (speed - speedBeforeUpdate) / dt : 0;

    if (forwardSpeed > 0.5) {
      const bankGravity = Math.sign(point.curvature) * 9.81 * Math.sin(Math.abs(bankAngle));
      lateralAcceleration = (frontAxleForces.lateralForce * Math.cos(steeringAngle) +
        rearAxleForces.lateralForce) / vehicle.mass - speedBeforeUpdate * yawRate + bankGravity;
      const yawAcceleration = (frontAxle * frontAxleForces.lateralForce * Math.cos(steeringAngle) -
        rearAxle * rearAxleForces.lateralForce) / yawInertia;
      lateralVelocity = THREE.MathUtils.clamp(lateralVelocity + lateralAcceleration * dt, -30, 30);
      yawRate += yawAcceleration * dt;
      yawRate *= Math.exp(-dt * (0.22 + forwardSpeed * 0.008) * (0.65 + activeGarageCar.tune.damper / 100 * 0.7));
      const yawLimit = vehicle.maxLateralG * 9.81 * surfaceGrip / Math.max(forwardSpeed, 2);
      yawRate = THREE.MathUtils.clamp(yawRate, -yawLimit, yawLimit);
    } else {
      lateralAcceleration = -lateralVelocity * 5;
      lateralVelocity = THREE.MathUtils.damp(lateralVelocity, 0, 5, dt);
      yawRate = THREE.MathUtils.damp(yawRate, 0, 4, dt);
    }
    heading += yawRate * dt;
    const forwardX = Math.sin(heading);
    const forwardZ = Math.cos(heading);
    playerPosition.x += (forwardX * speed + Math.cos(heading) * lateralVelocity) * dt;
    playerPosition.z += (forwardZ * speed - Math.sin(heading) * lateralVelocity) * dt;

    const previousProgress = progress;
    point = projectToTrack(playerPosition, playerTrackPose);
    currentTrackPoint = point;
    progress = ((point.index / samples) % 1 + 1) % 1;
    let progressDelta = progress - previousProgress;
    if (progressDelta < -0.5) progressDelta += 1;
    else if (progressDelta > 0.5) progressDelta -= 1;
    if (progressDelta > 0 && speed > 0) raceRouteDistance += progressDelta * trackLength;
    const updatedNormalLength = Math.hypot(point.normal.x, point.normal.z) || 1;
    const updatedSideOffset = ((playerPosition.x - point.point.x) * point.normal.x + (playerPosition.z - point.point.z) * point.normal.z) / updatedNormalLength;
    const roadEdge = Math.abs(updatedSideOffset);
    const hitBarrier = roadEdge > roadHalfWidth + 2.15 && forwardSpeed > 8;
    if (hitBarrier && !crashContact) {
      speed *= 0.62;
      lateralVelocity *= 0.35;
      longitudinalAcceleration = (speed - speedBeforeUpdate) / Math.max(dt, 0.001);
      showToast('BARRIER IMPACT · CAR DAMAGED');
    }
    crashContact = hitBarrier;
    if (roadEdge > roadHalfWidth) {
      const damagePerSecond = hitBarrier
        ? Math.max(0, Math.abs(speed) - 8) * 0.13
        : Math.max(0, Math.abs(speed) - 14) * 0.035;
      applyDamage(damagePerSecond * dt);
    }
    raceDistance += Math.max(0, speed) * dt;
    updateRivals(dt);
    const currentGateDistance = (
      (playerPosition.x - startPoint.point.x) * startPoint.tangent.x +
      (playerPosition.z - startPoint.point.z) * startPoint.tangent.z
    ) / startGateTangentLength;
    const gateLateralOffset = (
      (playerPosition.x - startPoint.point.x) * startPoint.normal.x +
      (playerPosition.z - startPoint.point.z) * startPoint.normal.z
    ) / (Math.hypot(startPoint.normal.x, startPoint.normal.z) || 1);
    const headingAlignment = Math.sin(heading) * startPoint.tangent.x / startGateTangentLength +
      Math.cos(heading) * startPoint.tangent.z / startGateTangentLength;
    const gateState = updateStartGate({ armed: startGateArmed }, {
      previousDistance: previousGateDistance,
      currentDistance: currentGateDistance,
      lateralOffset: gateLateralOffset,
      distanceTravelled: raceDistance,
      routeDistance: raceRouteDistance,
      speed,
      headingAlignment,
      trackLength
    });
    startGateArmed = gateState.armed;
    if (gateState.crossed && speed > 0) {
      const improvedBest = !Number.isFinite(bestLap) || elapsed < bestLap;
      if (improvedBest) {
        bestLap = elapsed;
        writeLocalStorage('nordschleife-best-lap', String(bestLap), 'BEST LAP SAVE FAILED');
        bestElement.textContent = formatTime(bestLap);
      }
      if (rivals.length) {
        finishRace(elapsed);
        if (improvedBest) showToast('NEW PERSONAL BEST');
      } else {
        const reward = 500;
        garageState.credits += reward;
        creditsElement.textContent = garageState.credits.toLocaleString('en-US');
        saveGarage();
        showToast(improvedBest ? `NEW PERSONAL BEST · +€${reward.toLocaleString('en-US')}` : `LAP ${currentLap} COMPLETE · +€${reward.toLocaleString('en-US')}`);
      }
      currentLap += 1;
      elapsed = 0;
    }
    if (audioContext && oscillator && gainNode && !raceFinished) {
      const rpm = 850 + Math.min(6400, Math.abs(speed) / vehicle.maxSpeed * 6400 + Math.abs(throttle) * 450);
      oscillator.frequency.setTargetAtTime(34 + rpm / 42, audioContext.currentTime, 0.08);
      gainNode.gain.setTargetAtTime(soundEnabled ? (0.012 + rpm * 0.0000014) * gameSettings.engineVolume : 0, audioContext.currentTime, 0.08);
    }
  }
  if (!garageMode && activeRaceMode === 'circuit') placeCar(point, dt);
  const transmission = activeGarageCar.transmission;
  const gearbox = gearboxTypes[transmission.type];
  if (speed > 0.5 && gearbox.type !== 'manual' && gearbox.type !== 'cvt') {
    const currentRatio = transmission.ratios[currentGear - 1];
    const topRatio = transmission.ratios.at(-1);
    const upshiftSpeed = vehicle.maxSpeed * topRatio / currentRatio * 0.92;
    if (speed > upshiftSpeed && currentGear < gearbox.gears) currentGear += 1;
    else if (currentGear > 1) {
      const lowerRatio = transmission.ratios[currentGear - 2];
      const downshiftSpeed = vehicle.maxSpeed * topRatio / lowerRatio * 0.72;
      if (speed < downshiftSpeed) currentGear -= 1;
    }
  }
  raceHudAccumulator += dt;
  if (raceHudAccumulator >= 1 / 15) {
    raceHudAccumulator %= 1 / 15;
    const displayedSpeed = Math.round(Math.abs(speed) * (gameSettings.speedUnits === 'kmh' ? 3.6 : 2.236936));
    speedElement.textContent = String(displayedSpeed).padStart(3, '0');
    speedFill.style.width = `${Math.min(100, Math.abs(speed) / vehicle.maxSpeed * 100)}%`;
    const gearSuffix = currentGear === 1 ? 'ST' : currentGear === 2 ? 'ND' : currentGear === 3 ? 'RD' : 'TH';
    gearElement.textContent = speed < -0.5 ? 'REV' : speed < 1 ? 'N' : gearbox.type === 'cvt' ? 'CVT' : `${currentGear}${gearSuffix}`;
    lapElement.textContent = formatTime(elapsed);
    cornerElement.textContent = activeRaceMode === 'drag' ? 'DRAG STRIP' : nearestCorner(progress);
    if (rivals.length) {
      let ahead = 0;
      for (const rival of rivals) if (rival.distance > raceDistance) ahead += 1;
      racePositionElement.textContent = `P${ahead + 1} / ${rivals.length + 1}`;
    }
  }
  if (activeRaceMode === 'circuit' && !garageMode) {
    minimapAccumulator += dt;
    if (minimapAccumulator >= 0.1) {
      minimapAccumulator %= 0.1;
      drawMap();
    }
  }
}

function previewEngineSetup() {
  const engineId = engineSelect.value;
  const kitId = inductionSelect.value;
  const previewCar = {
    ...activeGarageCar,
    engine: engineId,
    inductionKit: kitId,
    induction: inductionKits[kitId].type
  };
  updatePowertrainReadout(previewCar);
  const cost = installationCost(engineId, kitId);
  installEngineButton.textContent = installationLabel(engineId, kitId, cost);
  installEngineButton.disabled = engineId === activeGarageCar.engine &&
    kitId === activeGarageCar.inductionKit || cost > garageState.credits;
  previewTune();
}

function installTune() {
  const requested = selectedTune();
  activeGarageCar.tune = requested;
  activeGarageCar.transmission = selectedTransmission();
  refreshGarage();
  showToast('FREE SETUP SAVED TO THIS CAR');
}

document.querySelectorAll('[data-garage-view]').forEach((button) => {
  button.addEventListener('click', () => setGarageView(button.dataset.garageView));
});

carSelect.addEventListener('change', () => {
  garageState.activeCar = carSelect.value;
  refreshGarage();
});
raceModeSelect.addEventListener('change', updateRaceSetup);
dragEventSelect.addEventListener('change', updateRaceSetup);
engineSelect.addEventListener('change', previewEngineSetup);
inductionSelect.addEventListener('change', previewEngineSetup);
nosKitSelect.addEventListener('change', refreshNosControls);
tuningPanel.addEventListener('input', previewTune);
applyTuneButton.addEventListener('click', installTune);
gearboxSelect.addEventListener('change', () => {
  draftTransmission = createTransmission(gearboxSelect.value);
  buildRatioControls(draftTransmission);
  previewTune();
});

installEngineButton.addEventListener('click', () => {
  const kitId = inductionSelect.value;
  const cost = installationCost(engineSelect.value, kitId);
  if (cost > garageState.credits) {
    showToast('NOT ENOUGH CREDITS');
    return;
  }
  if (engineSelect.value === activeGarageCar.engine && kitId === activeGarageCar.inductionKit) return;
  const inductionChanged = kitId !== activeGarageCar.inductionKit;
  garageState.credits -= cost;
  activeGarageCar.engine = engineSelect.value;
  activeGarageCar.inductionKit = kitId;
  activeGarageCar.induction = inductionKits[kitId].type;
  if (inductionKits[kitId].type !== 'compressed-air') {
    activeGarageCar.airCharge = 0;
  } else if (inductionChanged) {
    activeGarageCar.airCharge = inductionKits[kitId].capacitySeconds;
  }
  refreshGarage();
  renderMarket(document.querySelector('[data-garage-view].active')?.dataset.garageView);
  showToast(`${engines[activeGarageCar.engine].name} INSTALLED`);
});

nosButton.addEventListener('click', () => {
  const kitId = nosKitSelect.value;
  const kit = nitrousKits[kitId];
  const installing = !activeGarageCar.nosInstalled || activeGarageCar.nosKit !== kitId;
  const cost = installing ? kit.cost : nosRefillCost(activeGarageCar.nosCharge, kit.capacitySeconds);
  if (cost === 0 || cost > garageState.credits) return;
  garageState.credits -= cost;
  activeGarageCar.nosInstalled = true;
  activeGarageCar.nosKit = kitId;
  activeGarageCar.nosCharge = kit.capacitySeconds;
  refreshGarage();
  showToast(installing ? `${kit.shotHp} HP NOS SYSTEM INSTALLED` : 'NOS BOTTLE REFILLED');
});

airBoostButton.addEventListener('click', () => {
  const kit = inductionKits[activeGarageCar.inductionKit];
  if (kit.type !== 'compressed-air') return;
  const cost = compressedAirRefillCost(activeGarageCar.airCharge, kit.capacitySeconds, kit.refillCost);
  if (cost === 0 || cost > garageState.credits) return;
  garageState.credits -= cost;
  activeGarageCar.airCharge = kit.capacitySeconds;
  refreshGarage();
  showToast('COMPRESSED-AIR BOTTLE REFILLED');
});

repairButton.addEventListener('click', () => {
  const cost = repairCost(activeGarageCar);
  if (cost > garageState.credits) {
    showToast('NOT ENOUGH CREDITS');
    return;
  }
  garageState.credits -= cost;
  activeGarageCar.condition = 100;
  refreshGarage();
  showToast('CAR REPAIRED · READY TO RACE');
});

sellCarButton.addEventListener('click', () => {
  if (garageState.cars.length <= 1) return;
  const soldCarId = activeGarageCar.id;
  const saleValue = carResaleValue(activeGarageCar);
  garageState.cars = garageState.cars.filter((carState) => carState.id !== soldCarId);
  garageState.credits += saleValue;
  if (garageState.activeCar === soldCarId) garageState.activeCar = garageState.cars[0].id;
  refreshGarage();
  renderMarket(document.querySelector('[data-garage-view].active')?.dataset.garageView);
  showToast(`CAR SOLD · +€${saleValue.toLocaleString('en-US')}`);
});

marketList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-buy-car]');
  if (!button || button.disabled) return;
  const id = button.dataset.buyCar;
  const used = button.dataset.used === 'true';
  const listing = used ? junkyardListings.find((item) => item.id === id) : { price: dealershipPrices[id] ?? 178000, condition: 100 };
  if (!listing || garageState.credits < listing.price || garageState.cars.some((carState) => carState.id === id)) return;
  const definition = vehicles[id];
  const build = used ? garageState.salvageBuilds[id] : null;
  const engine = build && engines[build.engine] ? build.engine : definition.stockEngine;
  const inductionKit = build && inductionKits[build.inductionKit]
    ? build.inductionKit
    : legacyInductionKit(definition.stockInduction);
  const kit = inductionKits[inductionKit];
  const nosKit = build && nitrousKits[build.nosKit] ? build.nosKit : 'nos-100';
  const nosCapacity = nitrousKits[nosKit].capacitySeconds;
  garageState.credits -= listing.price;
  const newCar = {
    id,
    condition: listing.condition,
    engine,
    induction: kit.type,
    inductionKit,
    nosKit,
    transmission: createTransmission(build?.transmission?.type, build?.transmission?.ratios),
    ...normalizeNos(build?.nosInstalled, build?.nosCharge, nosCapacity),
    ...normalizeCompressedAir(
      kit.type === 'compressed-air',
      build?.airCharge ?? (kit.type === 'compressed-air' ? kit.capacitySeconds : 0),
      kit.capacitySeconds ?? 10
    ),
    tune: normalizeTune(build?.tune, { ...defaultTune, ...definition.factoryTune })
  };
  garageState.cars.push(newCar);
  garageState.activeCar = id;
  refreshGarage();
  if (used && newCar.condition < 90) {
    setGarageView('race');
    showToast('PROJECT CAR ACQUIRED · RACE NOW OR REPAIR FOR PERFORMANCE');
  } else {
    renderMarket(document.querySelector('[data-garage-view].active')?.dataset.garageView);
    showToast('NEW CAR ADDED TO YOUR GARAGE');
  }
});
marketSearch.addEventListener('input', () => renderMarket(garageView));
marketClassFilter.addEventListener('change', () => renderMarket(garageView));

function startRace() {
  if (activeRaceMode === 'drag' && !activeDragEvent.classes.includes(vehicle.className)) return;
  document.activeElement?.blur?.();
  clearDrivingKeys();
  clock.getDelta();
  updateVehicleStats();
  raceDistance = 0;
  raceRouteDistance = 0;
  startGateArmed = false;
  progress = 0;
  currentTrackPoint = startPoint;
  currentLap = 1;
  elapsed = 0;
  raceHudAccumulator = 1 / 15;
  minimapAccumulator = 0.1;
  lapElement.textContent = formatTime(0);
  speed = 0;
  speedElement.textContent = '000';
  speedFill.style.width = '0%';
  engineBoost = 0;
  engineTemperature = 75;
  currentGear = 1;
  crashContact = false;
  raceFinished = false;
  paused = false;
  dragRaceState = activeRaceMode === 'drag' ? createDragRaceState(activeDragEvent.distance, 3) : null;
  finishScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  if (activeRaceMode === 'drag') {
    playerPosition.set(DRAG_LANES[3], 0, DRAG_GRID_START_Z);
    heading = 0;
  } else {
    playerPosition.copy(startPoint.point);
    heading = Math.atan2(startPoint.tangent.x, startPoint.tangent.z);
  }
  lateralVelocity = 0;
  yawRate = 0;
  lateralAcceleration = 0;
  longitudinalAcceleration = 0;
  if (activeRaceMode === 'drag') setDragGrid();
  else setGrid();
  const startingPosition = 1 + rivals.filter((rival) => rival.distance > raceDistance).length;
  racePositionElement.textContent = rivals.length ? `P${startingPosition} / ${rivals.length + 1}` : 'FREE DRIVE';
  if (activeRaceMode === 'drag') {
    car.position.set(DRAG_LANES[3], 0.12, DRAG_GRID_START_Z);
    camera.position.set(DRAG_LANES[3], 5, DRAG_GRID_START_Z - 13);
    camera.lookAt(DRAG_LANES[3], 1, DRAG_GRID_START_Z + 25);
    dragTreeLabel.textContent = 'STAGING';
    dragTreeStage = 'staging';
    dragReadoutAccumulator = 0;
    dragDistanceReadout.textContent = `0 M / ${formatDistance(activeDragEvent.distance).toUpperCase()}`;
    dragTreeLights.forEach((light) => light.classList.remove('lit'));
    dragTree.querySelector('.tree-red').classList.add('lit');
  } else {
    const startForward = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
    camera.position.set(
      playerPosition.x - startForward.x * 11,
      startPoint.y + 5.2,
      playerPosition.z - startForward.z * 11
    );
    camera.lookAt(
      playerPosition.x + startForward.x * 14,
      startPoint.y + 0.9,
      playerPosition.z + startForward.z * 14
    );
  }
  setGarageMode(false);
  startScreen.classList.add('hidden');
  lapStarted = true;
  startEngineAudio();
  showToast(activeRaceMode === 'drag'
    ? 'DRAG TREE · HOLD W FOR GREEN'
    : rivals.length ? `GREEN FLAG · ${rivals.length + 1} CAR GRID` : 'LAP 1 · GREEN FLAG');
}

document.querySelector('#start-button').addEventListener('click', startRace);

function returnToGarage() {
  finishScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  lapStarted = false;
  paused = false;
  raceFinished = false;
  speed = 0;
  engineBoost = 0;
  dragRaceState = null;
  racePositionElement.textContent = 'FREE DRIVE';
  clearDrivingKeys();
  clock.getDelta();
  setGarageMode(true);
  updateEngineAudio();
}

document.querySelector('#finish-button').addEventListener('click', returnToGarage);

trackSelect.addEventListener('change', () => {
  writeLocalStorage('nordschleife-track', trackSelect.value, 'TRACK PREFERENCE NOT SAVED');
  location.reload();
});

populatePowertrainOptions();
createTuningControls();
refreshGarage();
setGarageView('race');
syncSettingsControls();
applyGraphicsSettings(gameSettings);
applyTextureFiltering();

document.querySelector('#settings-quality').addEventListener('change', (event) => {
  const preset = qualityPresets[event.currentTarget.value];
  if (!preset) return;
  commitGameSettings({ ...gameSettings, ...preset, quality: event.currentTarget.value });
});
for (const controlId of [
  'settings-resolution',
  'settings-aspect-ratio',
  'settings-render-scale',
  'settings-upscaler',
  'settings-dynamic-resolution',
  'settings-dynamic-target',
  'settings-texture-filtering',
  'settings-anisotropy',
  'settings-msaa',
  'settings-shadows',
  'settings-shadow-distance',
  'settings-fog',
  'settings-render-distance',
  'settings-fps-limit',
  'settings-fps-counter',
  'settings-fxaa',
  'settings-sharpening',
  'settings-chromatic',
  'settings-film-grain',
  'settings-bloom',
  'settings-gamma',
  'settings-volume',
  'settings-units',
  'settings-steering',
  'settings-max-steering-angle',
  'settings-steering-speed',
  'settings-fov',
  'settings-hud-scale'
]) {
  const control = document.querySelector(`#${controlId}`);
  control.addEventListener(controlId === 'settings-volume' ? 'input' : 'change', () => readSettingsControls(controlId));
}
document.querySelector('#settings-reset-button').addEventListener('click', () => {
  commitGameSettings({ ...DEFAULT_GAME_SETTINGS });
});
document.querySelector('#settings-done-button').addEventListener('click', () => settingsDialog.close());
document.querySelector('#settings-close-button').addEventListener('click', () => settingsDialog.close());
let settingsPausedRace = false;
document.querySelector('#settings-open-button').addEventListener('click', () => {
  settingsPausedRace = lapStarted && !paused && !raceFinished;
  if (settingsPausedRace) togglePause();
  settingsDialog.showModal();
});
settingsDialog.addEventListener('close', () => {
  if (settingsPausedRace && paused && !raceFinished) togglePause();
  settingsPausedRace = false;
});

document.querySelector('#sound-toggle').addEventListener('click', (event) => {
  commitGameSettings({ ...gameSettings, soundEnabled: !soundEnabled });
});
const fullscreenButton = document.querySelector('#fullscreen-toggle');
const fullscreenIcons = {
  enter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6" /></svg>',
  exit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h6V3M15 3v6h6M21 15h-6v6M9 21v-6H3" /></svg>'
};
function updateFullscreenButton() {
  const isFullscreen = Boolean(document.fullscreenElement);
  const label = isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
  fullscreenButton.innerHTML = isFullscreen ? fullscreenIcons.exit : fullscreenIcons.enter;
  fullscreenButton.setAttribute('aria-label', label);
  fullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
  fullscreenButton.title = label;
}
fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.warn('Fullscreen mode could not be changed.', error);
    showToast('FULLSCREEN IS NOT AVAILABLE');
  }
});
document.addEventListener('fullscreenchange', updateFullscreenButton);
updateFullscreenButton();
touchCameraButton.addEventListener('click', cycleCamera);
touchPauseButton.addEventListener('click', togglePause);
document.querySelector('#pause-resume-button').addEventListener('click', togglePause);
document.querySelector('#pause-restart-button').addEventListener('click', startRace);
document.querySelector('#pause-abandon-button').addEventListener('click', returnToGarage);

touchControls.addEventListener('pointerdown', (event) => {
  const control = event.target.closest('button');
  if (!control) return;
  event.preventDefault();
  const button = control.closest('[data-control-key]');
  if (!button || garageMode || paused || raceFinished || !lapStarted) return;
  const key = button.dataset.controlKey;
  activeTouchKeys.set(event.pointerId, { key, button });
  keys.add(key);
  button.classList.add('pressed');
});

function releaseTouchKey(event) {
  const active = activeTouchKeys.get(event.pointerId);
  if (!active) return;
  if (![...activeTouchKeys.entries()].some(([pointerId, value]) =>
    pointerId !== event.pointerId && value.key === active.key
  )) {
    keys.delete(active.key);
  }
  active.button.classList.remove('pressed');
  activeTouchKeys.delete(event.pointerId);
}
window.addEventListener('pointerup', releaseTouchKey);
window.addEventListener('pointercancel', releaseTouchKey);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (settingsDialog.open) return;
  if (event.target instanceof Element) {
    if (event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
    if (event.target.closest('button, a') && !['escape', 'c'].includes(key)) return;
  }
  if (event.repeat && ['escape', 'c', 'r', 'e', 'q'].includes(key)) return;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'r'].includes(key)) event.preventDefault();
  if ((key === 'e' || key === 'q') && lapStarted && !paused && !raceFinished &&
      gearboxTypes[activeGarageCar.transmission.type].type === 'manual') {
    event.preventDefault();
    const gearCount = activeGarageCar.transmission.ratios.length;
    currentGear = THREE.MathUtils.clamp(currentGear + (key === 'e' ? 1 : -1), 1, gearCount);
    return;
  }
  if (key === 'r') {
    recoverToTrack();
    return;
  }
  if (lapStarted && !paused && !raceFinished) keys.add(key);
  if (key === 'escape' && lapStarted && !raceFinished) {
    togglePause();
  }
  if (key === 'c' && lapStarted && !paused && !raceFinished) {
    cycleCamera();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', clearDrivingKeys);
window.addEventListener('pagehide', saveGarage);
let garagePointerId = null;
let lastGaragePointerX = 0;
window.addEventListener('pointerdown', (event) => {
  if (!garageMode || settingsDialog.open || event.target.closest('button, input, select, label')) return;
  garagePointerId = event.pointerId;
  lastGaragePointerX = event.clientX;
});
window.addEventListener('pointermove', (event) => {
  if (settingsDialog.open || garagePointerId !== event.pointerId) return;
  garageOrbit.yaw += (event.clientX - lastGaragePointerX) * 0.012;
  lastGaragePointerX = event.clientX;
});
window.addEventListener('pointerup', (event) => {
  if (garagePointerId === event.pointerId) garagePointerId = null;
});
window.addEventListener('wheel', (event) => {
  if (!garageMode || settingsDialog.open || event.target.closest('button, input, select, label')) return;
  garageOrbit.distance = THREE.MathUtils.clamp(garageOrbit.distance + event.deltaY * 0.008, 5.5, 15);
});
window.addEventListener('resize', () => {
  resizeRenderTargets();
  updateGraphicsStatus();
});

car.position.set(0, 0.02, 0);
car.rotation.y = 0.38;
setGarageMode(true);
drawMap();
renderFrame();
const simulationStep = 1 / 60;
let simulationRemainder = 0;
function renderAtConfiguredRate(timestamp) {
  const frameInterval = gameSettings.fpsLimit ? 1000 / gameSettings.fpsLimit : 0;
  if (frameInterval && lastRenderedAt && timestamp - lastRenderedAt < frameInterval - 0.5) return;
  renderFrame();
  lastRenderedAt = timestamp;
  if (!fpsWindowStart) fpsWindowStart = timestamp;
  renderedFramesInWindow++;
  const windowDuration = timestamp - fpsWindowStart;
  if (windowDuration >= 500) {
    const fps = Math.round(renderedFramesInWindow * 1000 / windowDuration);
    fpsCounterElement.textContent = `${fps} FPS · ${(1000 / Math.max(1, fps)).toFixed(1)} ms`;
    updateDynamicResolution(fps);
    renderedFramesInWindow = 0;
    fpsWindowStart = timestamp;
  }
}

function animate(rafTimestamp = performance.now()) {
  requestAnimationFrame(animate);
  updateDisplayRefreshEstimate(rafTimestamp);
  const frameDelta = clock.getDelta();
  if (garageMode) {
    updateCamera(Math.min(frameDelta, 0.1), currentTrackPoint);
    renderAtConfiguredRate(performance.now());
    return;
  }
  if (paused || raceFinished || !lapStarted) {
    updateCamera(Math.min(frameDelta, 0.1), activeRaceMode === 'drag' ? startPoint : currentTrackPoint);
    renderAtConfiguredRate(performance.now());
    return;
  }
  const timing = accumulateFixedSteps(simulationRemainder, frameDelta, simulationStep);
  simulationRemainder = timing.remainder;
  for (let step = 0; step < timing.steps; step++) update(simulationStep);
  updateCamera(Math.min(frameDelta, 0.1), activeRaceMode === 'drag' ? startPoint : currentTrackPoint);
  renderAtConfiguredRate(performance.now());
}
animate();
