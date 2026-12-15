import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#game');
const mapCanvas = document.querySelector('#minimap');
const mapContext = mapCanvas.getContext('2d');
const speedElement = document.querySelector('#speed');
const speedFill = document.querySelector('#speed-fill');
const lapElement = document.querySelector('#lap-time');
const bestElement = document.querySelector('#best-time');
const gearElement = document.querySelector('#gear');
const cornerElement = document.querySelector('#corner-name');
const startScreen = document.querySelector('#start-screen');
const pauseScreen = document.querySelector('#pause-screen');
const toast = document.querySelector('#toast');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9baea9);
scene.fog = new THREE.FogExp2(0x9baea9, 0.00155);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0, 9, 21);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

scene.add(new THREE.HemisphereLight(0xe4f1ed, 0x263823, 2.0));
const sun = new THREE.DirectionalLight(0xffefd4, 3.2);
sun.position.set(-120, 180, 90);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -260;
sun.shadow.camera.right = 260;
sun.shadow.camera.top = 260;
sun.shadow.camera.bottom = -260;
sun.shadow.bias = -0.00015;
scene.add(sun);

const controlPoints = [
  [-80, 5], [-68, 34], [-48, 47], [-30, 43], [-18, 30], [-2, 28],
  [15, 40], [34, 49], [51, 41], [63, 24], [56, 8], [39, -1],
  [28, -17], [40, -34], [57, -43], [50, -60], [31, -66], [17, -56],
  [2, -50], [-12, -62], [-29, -70], [-46, -61], [-50, -44], [-38, -31],
  [-43, -15], [-62, -6], [-78, -16], [-94, -10], [-105, 5], [-101, 23],
  [-85, 32], [-79, 45], [-91, 61], [-78, 76], [-58, 75], [-43, 62],
  [-29, 68], [-12, 83], [7, 78], [17, 61], [10, 48], [-5, 40],
  [-20, 42], [-36, 54], [-51, 50], [-66, 39], [-80, 5]
];
const pathCurve = new THREE.CatmullRomCurve3(controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.18);
const samples = 1600;
const path = pathCurve.getSpacedPoints(samples);
let geometricLength = 0;
for (let i = 0; i < samples; i++) {
 geometricLength += path[i].distanceTo(path[(i + 1) % samples]);
}
const worldScale = 20800 / geometricLength;
path.forEach((point) => point.multiplyScalar(worldScale));
const trackLength = 20800;

function roadHeight(index) {
  const t = (index % samples) / samples;
  return 1.1 + Math.sin(t * Math.PI * 8) * 1.45 + Math.sin(t * Math.PI * 17 + 1) * 0.55;
}

function frameAt(index) {
  const point = path[index % samples];
  const next = path[(index + 1) % samples];
  const tangent = new THREE.Vector3().subVectors(next, point).setY(0).normalize();
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
  return { point, tangent, normal, y: roadHeight(index) };
}

function makeStrip(width, heightOffset, material, options = {}) {
  const positions = [];
  const uv = [];
  const indices = [];
  const sides = options.sides ?? 1;
  for (let i = 0; i <= samples; i++) {
    const index = i % samples;
    const { point, normal, y } = frameAt(index);
    for (let side = 0; side <= sides; side++) {
      const ratio = side / sides;
      const lateral = (ratio - 0.5) * width;
      positions.push(point.x + normal.x * lateral, y + heightOffset, point.z + normal.z * lateral);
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
  new THREE.MeshStandardMaterial({ color: 0x3e603d, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1;
ground.receiveShadow = true;
scene.add(ground);

makeStrip(35, -0.02, new THREE.MeshStandardMaterial({ color: 0x5e7650, roughness: 1, side: THREE.DoubleSide }));
makeStrip(18.5, 0.025, new THREE.MeshStandardMaterial({ color: 0x777a76, roughness: 0.92, side: THREE.DoubleSide }));

const kerbMatRed = new THREE.MeshStandardMaterial({ color: 0xc13e35, roughness: 0.75, side: THREE.DoubleSide });
const kerbMatWhite = new THREE.MeshStandardMaterial({ color: 0xe7e4dc, roughness: 0.75, side: THREE.DoubleSide });
const kerbWidth = 0.85;
for (let i = 0; i < samples; i += 4) {
  const stripe = Math.floor(i / 4) % 2 === 0;
  const material = stripe ? kerbMatRed : kerbMatWhite;
  for (const sign of [-1, 1]) {
    const center = sign * 9.55;
    const positions = [];
    for (const [offsetIndex, lateral] of [[i, center - kerbWidth / 2], [i, center + kerbWidth / 2], [Math.min(i + 4, samples), center - kerbWidth / 2], [Math.min(i + 4, samples), center + kerbWidth / 2]]) {
      const index = offsetIndex % samples;
      const { point, normal, y } = frameAt(index);
      positions.push(point.x + normal.x * lateral, y + 0.08, point.z + normal.z * lateral);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex([0, 2, 1, 2, 3, 1]);
    geometry.computeVertexNormals();
    const kerb = new THREE.Mesh(geometry, material);
    scene.add(kerb);
  }
}

const barrierMaterial = new THREE.MeshStandardMaterial({ color: 0x9b9c96, roughness: 0.55, metalness: 0.45 });
const barrierPostMaterial = new THREE.MeshStandardMaterial({ color: 0x777b76, roughness: 0.6, metalness: 0.35 });
const postGeometry = new THREE.BoxGeometry(0.18, 1.05, 0.18);
const railGeometry = new THREE.BoxGeometry(0.2, 0.19, 3.2);
const postMesh = new THREE.InstancedMesh(postGeometry, barrierPostMaterial, 1900);
const railMesh = new THREE.InstancedMesh(railGeometry, barrierMaterial, 1900);
postMesh.castShadow = true;
railMesh.castShadow = true;
const transform = new THREE.Object3D();
let postCount = 0;
let railCount = 0;
for (let i = 0; i < samples; i += 3) {
  const { point, normal, tangent, y } = frameAt(i);
  for (const sign of [-1, 1]) {
    const x = point.x + normal.x * sign * 12.5;
    const z = point.z + normal.z * sign * 12.5;
    transform.position.set(x, y + 0.48, z);
    transform.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
    transform.updateMatrix();
    postMesh.setMatrixAt(postCount++, transform.matrix);
    transform.position.set(x, y + 0.92, z);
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
  const { point, normal, y } = frameAt(i);
  for (const sign of [-1, 1]) {
    const lateral = sign * (17 + random() * 45);
    const x = point.x + normal.x * lateral;
    const z = point.z + normal.z * lateral;
    const scale = 0.75 + random() * 0.75;
    transform.position.set(x, y + scale * 1.2 - 0.2, z);
    transform.scale.set(scale, scale, scale);
    transform.rotation.set(0, random() * Math.PI, 0);
    transform.updateMatrix();
    trunkMesh.setMatrixAt(treeCount++, transform.matrix);
    const crownIndex = Math.floor(random() * crownMeshes.length);
    transform.position.y = y + scale * 3.6;
    transform.updateMatrix();
    crownMeshes[crownIndex].setMatrixAt(crownCounts[crownIndex]++, transform.matrix);
  }
}
trunkMesh.count = treeCount;
trunkMesh.castShadow = true;
trunkMesh.receiveShadow = true;
scene.add(trunkMesh);
crownMeshes.forEach((mesh, index) => {
  mesh.count = crownCounts[index];
  mesh.castShadow = true;
  scene.add(mesh);
});

const car = new THREE.Group();
scene.add(car);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8dbd4, metalness: 0.68, roughness: 0.26 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x111515, metalness: 0.35, roughness: 0.4 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x20363c, metalness: 0.65, roughness: 0.18 });
const redMat = new THREE.MeshStandardMaterial({ color: 0xd72b1e, emissive: 0x6a0802, emissiveIntensity: 0.7 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f0e9, emissive: 0x46443d, emissiveIntensity: 0.15 });

function carPart(geometry, material, position, parent = car) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

carPart(new THREE.BoxGeometry(2.15, 0.54, 4.35), bodyMat, [0, 0.82, 0]);
carPart(new THREE.BoxGeometry(1.75, 0.55, 2.05), glassMat, [0, 1.3, -0.13]);
carPart(new THREE.BoxGeometry(2.2, 0.12, 0.18), darkMat, [0, 0.53, -2.05]);
carPart(new THREE.BoxGeometry(2.25, 0.16, 0.19), darkMat, [0, 0.53, 2.05]);
carPart(new THREE.BoxGeometry(2.32, 0.1, 0.55), darkMat, [0, 0.63, -2.42]);
carPart(new THREE.BoxGeometry(1.84, 0.11, 0.24), darkMat, [0, 1.55, -0.5]);
for (const x of [-0.75, 0.75]) {
  carPart(new THREE.BoxGeometry(0.32, 0.1, 0.24), whiteMat, [x, 0.84, -2.2]);
  carPart(new THREE.BoxGeometry(0.42, 0.13, 0.16), redMat, [x, 0.83, 2.2]);
}
const wheelGeometry = new THREE.CylinderGeometry(0.43, 0.43, 0.3, 16);
const wheelMeshes = [];
for (const x of [-1.12, 1.12]) {
  for (const z of [-1.42, 1.42]) {
    const wheel = carPart(wheelGeometry, darkMat, [x, 0.48, z]);
    wheel.rotation.z = Math.PI / 2;
    wheelMeshes.push(wheel);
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
  sign.position.set(point.x + normal.x * 17, y, point.z + normal.z * 17);
  sign.rotation.y = Math.atan2(normal.x, normal.z);
  scene.add(sign);
}

const corners = [
  ['HATZENBACH', 0.015], ['QUERENBACH', 0.055], ['FLUGPLATZ', 0.092], ['SCHWEDENKREUZ', 0.14],
  ['AREMBERG', 0.18], ['FUCHSRÖHRE', 0.23], ['ADENAUER FORST', 0.285], ['METZGESFELD', 0.34],
  ['KALLENHARD', 0.39], ['WEHRSEIFEN', 0.44], ['BREIDSCHEID', 0.49], ['EX-MÜHLE', 0.54],
  ['BERGWERK', 0.59], ['KLOSTERTAL', 0.65], ['HOHE ACHT', 0.7], ['WIPPERMANN', 0.75],
  ['BRÜNNCHEN', 0.8], ['PFLANZGARTEN', 0.84], ['SCHWALBENSCHWANZ', 0.89], ['DOTTTINGER HÖHE', 0.94]
];

const startPoint = frameAt(0);
let progress = 0;
let lateral = 0;
let lateralVelocity = 0;
let speed = 0;
let steer = 0;
let lapStarted = false;
let paused = false;
let cameraMode = 0;
let elapsed = 0;
const savedBestLap = localStorage.getItem('nordschleife-best-lap');
let bestLap = savedBestLap === null ? Number.NaN : Number(savedBestLap);
let currentLap = 1;
let toastTimeout;
bestElement.textContent = Number.isFinite(bestLap) ? formatTime(bestLap) : '—:—.---';

const keys = new Set();
const clock = new THREE.Clock();
let audioContext;
let oscillator;
let gainNode;
let soundEnabled = true;

function startEngineAudio() {
  if (!audioContext) {
    audioContext = new AudioContext();
    oscillator = audioContext.createOscillator();
    gainNode = audioContext.createGain();
    oscillator.type = 'sawtooth';
    gainNode.gain.value = 0.018;
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.start();
  }
  audioContext.resume();
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${remainder.toFixed(3).padStart(6, '0')}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('visible'), 1800);
}

function nearestCorner(t) {
  let name = corners[0][0];
  for (const [corner, position] of corners) {
    if (t >= position) name = corner;
  }
  return name;
}

function pointAtProgress(t) {
  const scaled = ((t % 1) + 1) % 1 * samples;
  const index = Math.floor(scaled);
  const blend = scaled - index;
  const a = frameAt(index);
  const b = frameAt(index + 1);
  const point = a.point.clone().lerp(b.point, blend);
  point.y = THREE.MathUtils.lerp(a.y, b.y, blend);
  const tangent = a.tangent.clone().lerp(b.tangent, blend).normalize();
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
  return { point, tangent, normal, y: point.y, index };
}

function drawMap() {
  const width = mapCanvas.width;
  const height = mapCanvas.height;
  mapContext.clearRect(0, 0, width, height);
  mapContext.fillStyle = 'rgba(11, 15, 11, .45)';
  mapContext.fillRect(0, 0, width, height);
  const bounds = path.reduce((acc, point) => ({
    minX: Math.min(acc.minX, point.x), maxX: Math.max(acc.maxX, point.x),
    minZ: Math.min(acc.minZ, point.z), maxZ: Math.max(acc.maxZ, point.z)
  }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
  const scale = Math.min((width - 30) / (bounds.maxX - bounds.minX), (height - 24) / (bounds.maxZ - bounds.minZ));
  const xOffset = (width - (bounds.maxX - bounds.minX) * scale) / 2;
  const yOffset = (height - (bounds.maxZ - bounds.minZ) * scale) / 2;
  const mapPoint = (point) => [xOffset + (point.x - bounds.minX) * scale, height - yOffset - (point.z - bounds.minZ) * scale];
  mapContext.beginPath();
  path.forEach((point, index) => {
    const [x, y] = mapPoint(point);
    if (index === 0) mapContext.moveTo(x, y);
    else mapContext.lineTo(x, y);
  });
  mapContext.closePath();
  mapContext.lineJoin = 'round';
  mapContext.lineCap = 'round';
  mapContext.strokeStyle = 'rgba(255,255,255,.25)';
  mapContext.lineWidth = 6;
  mapContext.stroke();
  mapContext.strokeStyle = '#d5ff39';
  mapContext.lineWidth = 1.5;
  mapContext.stroke();
  const position = pointAtProgress(progress);
  const [x, y] = mapPoint(position.point);
  mapContext.beginPath();
  mapContext.arc(x, y, 4.2, 0, Math.PI * 2);
  mapContext.fillStyle = '#d5ff39';
  mapContext.shadowBlur = 9;
  mapContext.shadowColor = '#d5ff39';
  mapContext.fill();
  mapContext.shadowBlur = 0;
}

function placeCar() {
  const point = pointAtProgress(progress);
  const x = point.point.x + point.normal.x * lateral;
  const z = point.point.z + point.normal.z * lateral;
  car.position.set(x, point.y + 0.1, z);
  const baseYaw = Math.atan2(point.tangent.x, point.tangent.z);
  car.rotation.set(0, baseYaw - steer * Math.min(speed / 170, 1) * 0.14, 0);
  car.rotation.z = THREE.MathUtils.clamp(-lateralVelocity * 0.009, -0.13, 0.13);
  for (const wheel of wheelMeshes) wheel.rotation.x -= speed * 0.0008;
  return { point, x, z };
}

function updateCamera(dt, point) {
  const forward = point.tangent;
  const targetDistance = cameraMode === 0 ? 11 : cameraMode === 1 ? 17 : 7;
  const height = cameraMode === 0 ? 5.2 : cameraMode === 1 ? 8.5 : 2.7;
  const desired = new THREE.Vector3(
    car.position.x - forward.x * targetDistance,
    car.position.y + height,
    car.position.z - forward.z * targetDistance
  );
  camera.position.lerp(desired, 1 - Math.exp(-dt * 3));
  const lookAhead = cameraMode === 2 ? 10 : 14;
  camera.lookAt(
    car.position.x + forward.x * lookAhead,
    car.position.y + (cameraMode === 2 ? 1.25 : 0.9),
    car.position.z + forward.z * lookAhead
  );
}

function update(dt) {
  if (lapStarted && !paused) {
    elapsed += dt;
    const throttle = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    const steeringInput = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const braking = keys.has(' ');
    steer = THREE.MathUtils.damp(steer, steeringInput, 7.5, dt);
    const maxSpeed = 94;
    speed += throttle * (throttle > 0 ? 25 : 37) * dt;
    if (!throttle) speed = Math.max(0, speed - (braking ? 55 : 5.5) * dt);
    if (throttle < 0) speed = Math.max(0, speed - 36 * dt);
    if (braking && throttle > 0) speed = Math.max(0, speed - 31 * dt);
    speed = THREE.MathUtils.clamp(speed, 0, maxSpeed);

    lateralVelocity += steer * (1.8 + speed * 0.018) * dt;
    lateralVelocity *= Math.exp(-dt * (braking ? 3.2 : 1.65));
    lateral += lateralVelocity * dt * Math.min(speed / 16, 1.45);
    const outside = Math.max(0, Math.abs(lateral) - 7.4);
    if (outside > 0) {
      speed = Math.max(0, speed - (8 + outside * 3.5) * dt);
      lateralVelocity *= Math.exp(-dt * 2.2);
      if (Math.abs(lateral) > 13) {
        lateral = Math.sign(lateral) * 13;
        speed *= 0.96;
      }
    }
    const previousProgress = progress;
    progress = (progress + speed / trackLength * dt) % 1;
    if (previousProgress > 0.9 && progress < 0.1) {
      if (currentLap > 1 && elapsed < bestLap) {
        bestLap = elapsed;
        localStorage.setItem('nordschleife-best-lap', String(bestLap));
        bestElement.textContent = formatTime(bestLap);
        showToast('NEW PERSONAL BEST');
      } else {
        showToast(`LAP ${currentLap} COMPLETE`);
      }
      currentLap += 1;
      elapsed = 0;
      lateral = 0;
      lateralVelocity = 0;
    }
    if (audioContext && oscillator && gainNode) {
      oscillator.frequency.setTargetAtTime(58 + speed * 2.35, audioContext.currentTime, 0.08);
      gainNode.gain.setTargetAtTime(soundEnabled ? 0.012 + speed * 0.00008 : 0, audioContext.currentTime, 0.08);
    }
  }
  const carPose = placeCar();
  updateCamera(dt, carPose.point);
  const kmh = Math.round(speed * 3.6);
  speedElement.textContent = String(kmh).padStart(3, '0');
  speedFill.style.width = `${Math.min(100, speed / 94 * 100)}%`;
  gearElement.textContent = speed < 1 ? 'N' : `${Math.min(6, Math.floor(speed / 16) + 1)}TH`;
  lapElement.textContent = formatTime(elapsed);
  cornerElement.textContent = nearestCorner(progress);
  drawMap();
  renderer.render(scene, camera);
}

document.querySelector('#start-button').addEventListener('click', () => {
  startScreen.classList.add('hidden');
  lapStarted = true;
  startEngineAudio();
  showToast('LAP 1 · GREEN FLAG');
});

document.querySelector('#sound-toggle').addEventListener('click', (event) => {
  soundEnabled = !soundEnabled;
  event.currentTarget.innerHTML = `♫ <span>SOUND ${soundEnabled ? 'ON' : 'OFF'}</span>`;
  if (gainNode && audioContext) gainNode.gain.setTargetAtTime(soundEnabled ? 0.014 : 0, audioContext.currentTime, 0.08);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === 'escape' && lapStarted) {
    paused = !paused;
    pauseScreen.classList.toggle('hidden', !paused);
    if (!paused) clock.getDelta();
  }
  if (key === 'c' && lapStarted) {
    cameraMode = (cameraMode + 1) % 3;
    showToast(['CHASE CAM', 'HIGH CAM', 'CLOSE CAM'][cameraMode]);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
});

placeCar();
drawMap();
renderer.render(scene, camera);
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);
  update(dt);
}
animate();
