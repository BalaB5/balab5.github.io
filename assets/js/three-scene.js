import * as THREE from 'three';

const canvas = document.querySelector('#three-canvas');
if (!canvas) throw new Error('The space scene needs #three-canvas in the page.');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const phoneQuery = window.matchMedia('(max-width: 720px)');
const tabletQuery = window.matchMedia('(max-width: 991px)');
const deviceLimited = (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
let phone = phoneQuery.matches;
let tablet = tabletQuery.matches;
let lowEnd = tablet || deviceLimited;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#02040b');
scene.fog = new THREE.Fog('#02040b', 64, 150);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
let renderer;

try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowEnd,
    alpha: false,
    powerPreference: lowEnd ? 'low-power' : 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1 : lowEnd ? 1.15 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !lowEnd;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
} catch (error) {
  canvas.hidden = true;
  document.body.classList.add('space-fallback');
  console.error('WebGL is unavailable; the portfolio remains usable without the 3D space scene.', error);
}

const v3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const stops = [
  { anchor: 'hero', camera: { position: [-1.55, 1.9, 19.55], target: [-1.28, 1.13, 13.65], fov: 46 } },
  { anchor: 'about', camera: { position: [-2.2, 4.45, 3.3], target: [-2.2, 4.45, -4.7], fov: 40 } },
  { anchor: 'works', camera: { position: [2, 1.8, -6], target: [2, -3, -13], fov: 40 } },
  { anchor: 'experience', camera: { position: [0.99, 5.81, 0.29], target: [13.37, 3.14, -5.74], fov: 40 } },
  { anchor: 'contact', camera: { position: [6.55, 3.64, 19.93], target: [3, 1, 15.7], fov: 42 } },
];
const phoneStops = [
  { anchor: 'hero', camera: { position: [-0.9, 2.4, 23.85], target: [0, -2.08, 14], fov: 72 } },
  { anchor: 'about', camera: { position: [-2.2, 4.45, 3.3], target: [-2.2, 4.45, -4.7], fov: 55 } },
  { anchor: 'works', camera: { position: [0, 1, -7], target: [0, -5.5, -13], fov: 49 } },
  { anchor: 'experience', camera: { position: [-0.18, 6.06, 0.5], target: [14.16, 3.75, -2.01], fov: 46 } },
  { anchor: 'contact', camera: { position: [6.55, 3.64, 19.93], target: [3, 1, 15.7], fov: 53 } },
];
const travelPoints = [
  [
    [-1.72, 2.08, 17.35], [-1.56, 2.42, 14.55], [-0.88, 2.87, 11.86],
    [-2.06, 4.31, 10.35], [-2.2, 4.45, 8.96], [-2.2, 4.45, 7.55],
    [-2.2, 4.45, 6.43], [-2.2, 4.45, 5.5], [-2.2, 4.45, 4.35],
  ],
  [],
  [[4.5, 8, 4]],
  [[6, 6.8, 6], [11, 5, 12], [10, 4, 17]],
];
const targetPoints = [
  [
    [-1.03, 1.92, 12.15], [-0.7, 2.54, 9.52], [-1.85, 3.92, 7.25],
    [-2.25, 4.55, 4.8], [-2.2, 4.45, 3.96], [-2.2, 4.45, 2.55],
    [-2.2, 4.45, 1.43], [-2.2, 4.45, 0.5], [-2.2, 4.45, -2.15],
  ],
  [],
  [[11.93, -0.19, -9.5]],
  [[12, 2.8, 3], [7, 2, 9], [3, 1.3, 14]],
];
const phoneTravelPoints = [
  [
    [-1.54, 2.23, 20.05], [-1.65, 2.47, 15.86], [-1.18, 2.95, 12.58],
    [-2.06, 4.31, 10.35], [-2.2, 4.45, 8.96], [-2.2, 4.45, 7.55],
    [-2.2, 4.45, 6.43], [-2.2, 4.45, 5.5], [-2.2, 4.45, 4.35],
  ],
  ...travelPoints.slice(1),
];

function buildCurves(keyframes, waypoints) {
  return keyframes.slice(0, -1).map((stop, i) => {
    const next = keyframes[i + 1];
    return {
      position: new THREE.CatmullRomCurve3(
        [v3(stop.camera.position), ...waypoints[i].map(v3), v3(next.camera.position)],
        false,
        'centripetal',
      ),
      target: new THREE.CatmullRomCurve3(
        [v3(stop.camera.target), ...targetPoints[i].map(v3), v3(next.camera.target)],
        false,
        'centripetal',
      ),
    };
  });
}

const curves = buildCurves(stops, travelPoints);
const phoneCurves = buildCurves(phoneStops, phoneTravelPoints);
const connection = new THREE.CatmullRomCurve3([
  [-2.2, 4.45, -4.7], [-0.52, 3.78, -5.17], [1.18, 2.82, -5.73],
  [1.32, 0.94, -8.67], [0, -3.2, -16],
].map(v3));
const anchors = stops.map(({ anchor }) => document.getElementById(anchor)).filter(Boolean);
const anchorPositions = [];
const timelineItems = document.querySelectorAll('.timeline-item');
const skillsSection = document.querySelector('.profile-focus');
const projectsSection = document.getElementById('works');
const experienceSection = document.getElementById('experience');
const contactSection = document.getElementById('contact');
const goal = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 46 };
const rig = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 46, yaw: 0, pitch: 0 };
const cameraOffset = new THREE.Vector3();
const cameraAxis = new THREE.Vector3();
const worldUp = new THREE.Vector3(0, 1, 0);
const cameraForward = new THREE.Vector3();
const cameraRight = new THREE.Vector3();
const cameraUp = new THREE.Vector3();
const sunDirection = new THREE.Vector3();
const look = new THREE.Vector3();
const fromPosition = new THREE.Vector3();
const toPosition = new THREE.Vector3();
const toTarget = new THREE.Vector3();
const pointer = { x: 0, y: 0, active: false };
const clock = new THREE.Clock();
const journeyState = { stop: 0, travel: 0 };
let frameId = 0;
let width = 0;
let height = 0;
let lastMeteorAt = 0;
let selectedInfo = null;
let hoverObject = null;
let pickTargets = [];
let planetGroups = {};
let spaceObjects = {};
let infoPanel;
let infoTitle;
let infoDescription;

function smoothstep(a, b, x) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function measureAnchors() {
  const scrollY = window.scrollY;
  anchorPositions.length = 0;
  for (const element of anchors) {
    const rect = element.getBoundingClientRect();
    anchorPositions.push(scrollY + rect.top + rect.height * 0.5);
  }
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  phone = phoneQuery.matches;
  tablet = tabletQuery.matches;
  lowEnd = tablet || deviceLimited;
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1 : lowEnd ? 1.15 : 1.6));
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
  syncMobilePlanets();
  measureAnchors();
  renderOnce();
}

function syncMobilePlanets() {
  ['Mars', 'Jupiter'].forEach((name) => {
    if (planetGroups[name]) planetGroups[name].visible = !phone;
  });
}

function updateCameraGoal() {
  const phoneLayout = width <= 720;
  const keyframes = phoneLayout ? phoneStops : stops;
  const paths = phoneLayout ? phoneCurves : curves;
  if (reducedMotion.matches || anchorPositions.length < 2) {
    journeyState.stop = 0;
    journeyState.travel = 0;
    goal.position.fromArray(keyframes[0].camera.position);
    goal.target.fromArray(keyframes[0].camera.target);
    goal.fov = keyframes[0].camera.fov;
    return;
  }

  const y = window.scrollY + window.innerHeight * 0.5;
  let index = 0;
  while (index < anchorPositions.length - 2 && y > anchorPositions[index + 1]) index++;
  const start = anchorPositions[index];
  const end = Math.max(start + 1, anchorPositions[index + 1]);
  const raw = THREE.MathUtils.clamp((y - start) / (end - start), 0, 1);
  journeyState.stop = index;
  journeyState.travel = raw;
  const t = smoothstep(0, 1, raw);

  if (index === 1) {
    const approach = smoothstep(0, 0.4, raw);
    const settle = smoothstep(0.59, 0.97, raw);
    const along = Math.max(0, t - 0.155);
    const brake = Math.max(0, along - 0.34);
    const distance = along - brake + 0.12 * (1 - Math.exp(-brake / 0.12));
    connection.getPointAt(distance, goal.position);
    goal.position.y += 0.46;
    goal.position.z += 0.5;
    fromPosition.fromArray(keyframes[index].camera.position);
    toPosition.fromArray(keyframes[index + 1].camera.position);
    goal.position.lerp(fromPosition, 1 - approach).lerp(toPosition, settle);
    connection.getPointAt(t, goal.target);
    goal.target.y += 0.13 * approach;
    toTarget.fromArray(keyframes[index + 1].camera.target);
    goal.target.lerp(toTarget, smoothstep(0.72, 1, raw));
    goal.fov = THREE.MathUtils.lerp(keyframes[index].camera.fov, keyframes[index + 1].camera.fov, t) +
      (phoneLayout ? 1 : 4) * approach * (1 - settle);
  } else {
    const sample = index === 0 ? 'getPoint' : 'getPointAt';
    paths[index].position[sample](t, goal.position);
    paths[index].target[sample](t, goal.target);
    goal.fov = THREE.MathUtils.lerp(keyframes[index].camera.fov, keyframes[index + 1].camera.fov, t);
  }
}

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function canvasTexture(canvasElement) {
  const texture = new THREE.CanvasTexture(canvasElement);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function drawPolygon(context, width, height, points, fill, stroke) {
  context.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x * width, y * height);
    else context.lineTo(x * width, y * height);
  });
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = 3;
    context.stroke();
  }
}

function makePlanetTexture(type) {
  const width = 1024;
  const height = 512;
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  const context = image.getContext('2d');
  const random = seeded(type.length * 971 + 27);
  const ocean = context.createLinearGradient(0, 0, width, height);
  if (type === 'earth') {
    ocean.addColorStop(0, '#082753');
    ocean.addColorStop(0.5, '#12649b');
    ocean.addColorStop(1, '#061b3e');
    context.fillStyle = ocean;
    context.fillRect(0, 0, width, height);
    const continents = [
      [[.08, .27], [.13, .19], [.19, .18], [.22, .23], [.26, .24], [.28, .31], [.24, .34], [.23, .43], [.19, .48], [.18, .56], [.14, .55], [.13, .47], [.1, .42]],
      [[.21, .53], [.26, .52], [.29, .57], [.28, .64], [.25, .68], [.24, .79], [.21, .86], [.19, .78], [.2, .69], [.18, .62]],
      [[.41, .2], [.46, .17], [.5, .2], [.53, .25], [.6, .24], [.64, .29], [.7, .28], [.74, .34], [.81, .32], [.87, .37], [.89, .44], [.84, .48], [.78, .45], [.73, .49], [.68, .46], [.63, .51], [.59, .48], [.57, .55], [.52, .53], [.49, .47], [.45, .46], [.43, .39], [.39, .34]],
      [[.51, .54], [.56, .54], [.58, .6], [.56, .66], [.55, .75], [.52, .84], [.49, .78], [.49, .68]],
      [[.88, .62], [.92, .59], [.94, .64], [.92, .71], [.89, .73]],
    ];
    continents.forEach((land, index) => {
      drawPolygon(context, width, height, land, index % 2 ? '#766d4b' : '#557452', '#91a775');
    });
    const landTexture = context.createRadialGradient(width * .52, height * .45, 10, width * .52, height * .45, width * .7);
    landTexture.addColorStop(0, 'rgba(177,151,91,.12)');
    landTexture.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = landTexture;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 2500; i++) {
      const x = random() * width;
      const y = random() * height;
      context.fillStyle = random() > .5 ? 'rgba(75,150,194,.08)' : 'rgba(0,9,29,.08)';
      context.fillRect(x, y, 1 + random() * 5, 1 + random() * 3);
    }
  } else if (type === 'mars') {
    ocean.addColorStop(0, '#6d241a');
    ocean.addColorStop(.45, '#be5734');
    ocean.addColorStop(1, '#40151d');
    context.fillStyle = ocean;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 260; i++) {
      const x = random() * width;
      const y = random() * height;
      const r = 3 + random() * 34;
      const gradient = context.createRadialGradient(x - r * .25, y - r * .3, r * .08, x, y, r);
      gradient.addColorStop(0, 'rgba(224,136,82,.34)');
      gradient.addColorStop(.55, 'rgba(48,14,18,.3)');
      gradient.addColorStop(1, 'rgba(7,8,17,0)');
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
    for (let i = 0; i < 1800; i++) {
      context.fillStyle = random() > .5 ? 'rgba(245,165,104,.09)' : 'rgba(28,7,15,.11)';
      context.fillRect(random() * width, random() * height, 2 + random() * 11, 1 + random() * 3);
    }
  } else if (type === 'moon') {
    context.fillStyle = '#777c88';
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 380; i++) {
      const x = random() * width;
      const y = random() * height;
      const r = 2 + Math.pow(random(), 2) * 28;
      const crater = context.createRadialGradient(x - r * .28, y - r * .32, r * .15, x, y, r);
      crater.addColorStop(0, 'rgba(18,23,36,.48)');
      crater.addColorStop(.55, 'rgba(37,43,56,.32)');
      crater.addColorStop(.74, 'rgba(223,224,220,.3)');
      crater.addColorStop(1, 'rgba(30,36,49,.16)');
      context.fillStyle = crater;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
    for (let i = 0; i < 4200; i++) {
      context.fillStyle = random() > .5 ? 'rgba(235,236,231,.12)' : 'rgba(23,29,43,.12)';
      context.fillRect(random() * width, random() * height, 1 + random() * 4, 1 + random() * 3);
    }
  } else {
    const colors = type === 'saturn'
      ? ['#6c422c', '#d5a56e', '#f2d5a0', '#9c6643', '#e7c68d']
      : ['#7b3927', '#cb7651', '#e6bb83', '#9c5339', '#f2d29a'];
    const bandHeight = 5;
    for (let y = 0; y < height; y += bandHeight) {
      const wave = Math.sin(y * .037) * 18 + Math.sin(y * .011) * 14;
      context.fillStyle = colors[Math.floor((y + wave + height) / 42) % colors.length];
      context.fillRect(0, y, width, bandHeight + 1);
      context.fillStyle = 'rgba(22,16,24,.12)';
      context.fillRect(0, y + 2, width, 1);
    }
    for (let i = 0; i < 2200; i++) {
      context.fillStyle = random() > .5 ? 'rgba(255,230,174,.07)' : 'rgba(55,23,23,.09)';
      context.fillRect(random() * width, random() * height, 8 + random() * 80, 1 + random() * 4);
    }
    if (type === 'jupiter') {
      context.save();
      context.translate(width * .72, height * .58);
      context.rotate(-.08);
      const spot = context.createRadialGradient(0, 0, 5, 0, 0, 70);
      spot.addColorStop(0, '#a94b35');
      spot.addColorStop(.65, '#bf6340');
      spot.addColorStop(1, 'rgba(177,75,47,0)');
      context.fillStyle = spot;
      context.beginPath();
      context.ellipse(0, 0, 90, 42, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }
  return canvasTexture(image);
}

function makeCloudTexture() {
  const map = document.createElement('canvas');
  map.width = 1024;
  map.height = 512;
  const context = map.getContext('2d');
  const random = seeded(1743);
  for (let i = 0; i < 1500; i++) {
    const x = random() * map.width;
    const y = random() * map.height;
    const width = 10 + random() * 70;
    const height = 2 + random() * 9;
    context.fillStyle = `rgba(236,246,255,${.025 + random() * .1})`;
    context.beginPath();
    context.ellipse(x, y, width, height, random() * .2, 0, Math.PI * 2);
    context.fill();
  }
  return canvasTexture(map);
}

function makeSpriteTexture(color) {
  const image = document.createElement('canvas');
  image.width = 128;
  image.height = 128;
  const context = image.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 2, 64, 64, 63);
  gradient.addColorStop(0, `${color}cc`);
  gradient.addColorStop(.12, `${color}88`);
  gradient.addColorStop(.38, `${color}2b`);
  gradient.addColorStop(1, `${color}00`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return canvasTexture(image);
}

const planets = [];
const planetMeshes = [];
const spriteMaps = [];

function createPlanet({
  name, position, radius, texture, color,
  rotationSpeed = .1, cloudLayer = false, parent = scene,
}) {
  const group = new THREE.Group();
  group.position.set(...position);
  const geometry = new THREE.SphereGeometry(radius, phone ? 32 : lowEnd ? 48 : 96, phone ? 24 : lowEnd ? 32 : 64);
  const roughness = {
    Earth: .64, Moon: .96, Mars: .92, Saturn: .86, Jupiter: .78, Sun: .3,
  }[name] ?? .82;
  const material = new THREE.MeshStandardMaterial({
    map: texture || null,
    color: texture ? '#ffffff' : color,
    roughness,
    metalness: name === 'Sun' ? 0 : .01,
    emissive: name === 'Sun' ? new THREE.Color('#ff9d42') : new THREE.Color('#000000'),
    emissiveIntensity: name === 'Sun' ? .72 : 0,
  });
  const sphere = new THREE.Mesh(geometry, material);
  sphere.castShadow = !lowEnd;
  sphere.receiveShadow = !lowEnd;
  sphere.userData.planetName = name;
  group.add(sphere);
  planetMeshes.push(sphere);
  pickTargets.push(sphere);

  if (name === 'Sun') {
    const coronaMap = makeSpriteTexture('#ffae52');
    spriteMaps.push(coronaMap);
    const corona = new THREE.Sprite(new THREE.SpriteMaterial({
      map: coronaMap, color: '#ffc16b', transparent: true, blending: THREE.AdditiveBlending,
      depthWrite: false, opacity: .8,
    }));
    corona.scale.set(radius * 4.7, radius * 4.7, 1);
    group.add(corona);
  }

  let clouds = null;
  if (cloudLayer) {
    clouds = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.012, phone ? 24 : lowEnd ? 32 : 48, phone ? 16 : lowEnd ? 24 : 32),
      new THREE.MeshStandardMaterial({
        map: cloudLayer,
        transparent: true,
        opacity: .34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    clouds.userData.clouds = true;
    group.add(clouds);
  }

  parent.add(group);
  planets.push({ name, group, sphere, rotationSpeed, clouds });
  planetGroups[name] = group;
  return { group, sphere, material, geometry, clouds };
}

function makeNebulaTexture(colorA, colorB, seed) {
  const image = document.createElement('canvas');
  image.width = 512;
  image.height = 512;
  const context = image.getContext('2d');
  const random = seeded(seed);
  for (let i = 0; i < 22; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const r = 40 + random() * 190;
    const color = random() > .5 ? colorA : colorB;
    const gradient = context.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `${color}28`);
    gradient.addColorStop(.4, `${color}18`);
    gradient.addColorStop(1, `${color}00`);
    context.fillStyle = gradient;
    context.fillRect(x - r, y - r, r * 2, r * 2);
  }
  context.globalCompositeOperation = 'screen';
  for (let i = 0; i < 320; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const r = 4 + random() * 32;
    context.fillStyle = random() > .5 ? `${colorA}0c` : `${colorB}0b`;
    context.beginPath();
    context.ellipse(x, y, r, r * (.2 + random() * .55), random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  return canvasTexture(image);
}

function addNebulae() {
  const maps = [
    makeNebulaTexture('#663eff', '#27a7ff', 41),
    makeNebulaTexture('#993ee8', '#158dcb', 82),
    makeNebulaTexture('#df4b8c', '#294bd1', 123),
    makeNebulaTexture('#3b55dc', '#3ee2ed', 164),
  ].slice(0, phone ? 2 : 4);
  const placements = [
    { p: [-5, 7, 1], s: [26, 16], r: -.35 },
    { p: [4, 9, -10], s: [24, 14], r: .4 },
    { p: [17, 7, -13], s: [22, 13], r: -.3 },
    { p: [-4, 7, 17], s: [22, 14], r: .5 },
  ];
  placements.slice(0, phone ? 2 : placements.length).forEach(({ p, s, r }, index) => {
    const material = new THREE.MeshBasicMaterial({
      map: maps[index], transparent: true, opacity: .52, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...s), material);
    mesh.position.set(...p);
    mesh.rotation.z = r;
    scene.add(mesh);
    spaceObjects.nebulae.push(mesh);
  });
  spaceObjects.textures.push(...maps);
}

function addStarField() {
  const count = phone ? 1800 : lowEnd ? 4200 : 11000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const random = seeded(992341);
  const palette = ['#d3e2ff', '#ffffff', '#8fdfff', '#c8a9ff', '#80b8ff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    positions.set([
      (random() - .5) * 72,
      (random() - .5) * 46,
      (random() - .5) * 80 + 1,
    ], i * 3);
    const color = palette[Math.floor(random() * palette.length)];
    colors.set([color.r, color.g, color.b], i * 3);
    sizes[i] = .8 + Math.pow(random(), 4) * 4.5;
    phases[i] = random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize*uPixelRatio*(230.0/max(1.0,-mv.z)),1.0,9.0);
        vColor = aColor;
        vTwinkle = .56 + .44*sin(uTime*(.42+aSize*.18)+aPhase);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d=length(gl_PointCoord-.5)*2.0;
        if(d>1.0) discard;
        float glow=exp(-d*d*7.0);
        float pin=exp(-d*d*50.0);
        gl_FragColor=vec4(vColor*(.6+pin*1.6),glow*vTwinkle*.74);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(geometry, material);
  stars.frustumCulled = false;
  scene.add(stars);
  spaceObjects.stars = { stars, material };
}

function addGalaxy() {
  const count = phone ? 500 : lowEnd ? 1200 : 3000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const random = seeded(4711);
  const hues = ['#82eaff', '#8a81ff', '#d795ff', '#ffd9fa', '#81aaff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    const arm = Math.floor(random() * 4);
    const radius = Math.pow(random(), .58) * 4.8;
    const angle = arm * Math.PI * .5 + radius * .68 + (random() - .5) * .52;
    positions.set([
      Math.cos(angle) * radius,
      Math.sin(angle) * radius,
      (random() - .5) * (.5 + radius * .12),
    ], i * 3);
    const color = hues[Math.floor(random() * hues.length)];
    colors.set([color.r, color.g, color.b], i * 3);
    sizes[i] = 1.3 + random() * 2.5;
    phases[i] = random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSize; attribute float aPhase;
      uniform float uTime; uniform float uPixelRatio;
      varying vec3 vColor; varying float vAlpha;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(aSize*uPixelRatio*(300.0/max(1.0,-mv.z)),1.0,8.0);
        vColor=aColor; vAlpha=.62+.38*sin(uTime*.7+aPhase);
      }
    `,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main(){
        float d=length(gl_PointCoord-.5)*2.0;
        if(d>1.0) discard;
        float glow=exp(-d*d*5.0);
        gl_FragColor=vec4(vColor,glow*vAlpha*.75);
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const group = new THREE.Group();
  group.add(new THREE.Points(geometry, material));
  group.position.set(3, 1, 15.2);
  scene.add(group);
  const haloMap = makeSpriteTexture('#724dff');
  spriteMaps.push(haloMap);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloMap, color: '#8d74ff', transparent: true, opacity: .38,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  halo.scale.set(12, 12, 1);
  group.add(halo);
  spaceObjects.galaxy = { group, material, halo };
}

function createRingGeometry(innerRadius, outerRadius) {
  const radialSegments = lowEnd ? 112 : 192;
  const angularSegments = lowEnd ? 256 : 384;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let radial = 0; radial <= radialSegments; radial++) {
    const fraction = radial / radialSegments;
    const radius = THREE.MathUtils.lerp(innerRadius, outerRadius, fraction);
    for (let angular = 0; angular <= angularSegments; angular++) {
      const angle = angular / angularSegments * Math.PI * 2;
      positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      uvs.push(fraction, angular / angularSegments);
    }
  }

  for (let radial = 0; radial < radialSegments; radial++) {
    for (let angular = 0; angular < angularSegments; angular++) {
      const a = radial * (angularSegments + 1) + angular;
      const b = a + angularSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addSaturnRings(group, radius) {
  const textureLoader = new THREE.TextureLoader();
  const rings = new THREE.Mesh(
    createRingGeometry(radius * 1.12, radius * 2.08),
    new THREE.MeshStandardMaterial({
      color: '#cfb692', roughness: .96, metalness: .02,
      transparent: true, opacity: .76, alphaTest: .015,
      side: THREE.DoubleSide, depthWrite: false,
    }),
  );
  rings.rotation.set(1.19, .12, .17);
  rings.castShadow = !lowEnd;
  rings.receiveShadow = !lowEnd;
  group.add(rings);
  textureLoader.load(
    'assets/img/planets/saturn-ring.png',
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(1, 8);
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      rings.material.map = texture;
      rings.material.needsUpdate = true;
      spaceObjects.textures.push(texture);
    },
    undefined,
    (error) => console.error('Unable to load Saturn ring detail; using the shaded ring mesh.', error),
  );
  return rings;
}

function createNightLightLayer(radius) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uNightMap: { value: null },
      uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main(){
        vUv=uv;
        vWorldNormal=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uNightMap;
      uniform vec3 uSunDirection;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main(){
        float day=dot(normalize(vWorldNormal),normalize(uSunDirection));
        float night=1.0-smoothstep(-0.12,0.2,day);
        vec3 encodedLights=texture2D(uNightMap,vUv).rgb;
        vec3 lights=mix(
          encodedLights/12.92,
          pow((encodedLights+0.055)/1.055,vec3(2.4)),
          step(vec3(0.04045),encodedLights)
        );
        float intensity=max(lights.r,max(lights.g,lights.b));
        float visibility=night*smoothstep(0.035,0.18,intensity);
        gl_FragColor=vec4(lights*vec3(1.0,0.64,0.31)*night*1.45,visibility*0.8);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, lowEnd ? 48 : 96, lowEnd ? 32 : 64),
    material,
  );
  mesh.renderOrder = 1;
  return mesh;
}

function loadPlanetTexture(loader, url, label, onLoad, colorSpace = THREE.SRGBColorSpace) {
  loader.load(
    url,
    (texture) => {
      texture.colorSpace = colorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      onLoad(texture);
      spaceObjects.textures.push(texture);
    },
    undefined,
    (error) => console.error(`Unable to load ${label}; using its generated surface fallback.`, error),
  );
}

function addSun() {
  const sun = createPlanet({
    name: 'Sun', position: [-7, 7, 8], radius: 2.05, texture: null, color: '#ffd18a',
    rotationSpeed: .018,
  });
  const light = new THREE.PointLight('#ffb15c', 75, 75, 1.7);
  light.position.copy(sun.group.position);
  scene.add(light);
  const flareGroup = new THREE.Group();
  flareGroup.position.copy(sun.group.position);
  const flareCount = phone ? 3 : 5;
  for (let i = 0; i < flareCount; i++) {
    const points = [];
    const angle = (i / flareCount) * Math.PI * 2;
    for (let j = 0; j <= 32; j++) {
      const t = j / 32;
      const r = 2.1 + Math.sin(t * Math.PI) * (.25 + .2 * Math.sin(i * 3 + t * 9));
      points.push(new THREE.Vector3(
        Math.cos(angle + t * .55) * r,
        Math.sin(angle + t * .55) * r,
        Math.sin(t * 7 + i) * .12,
      ));
    }
    const flare = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, .025, 5, false),
      new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff8b44' : '#ffd78d', transparent: true, opacity: .65 }),
    );
    flareGroup.add(flare);
  }
  scene.add(flareGroup);
  spaceObjects.sun = { light, flareGroup };
}

function addPlanetSystem() {
  const earthTexture = makePlanetTexture('earth');
  const marsTexture = makePlanetTexture('mars');
  const moonTexture = makePlanetTexture('moon');
  const saturnTexture = makePlanetTexture('saturn');
  const fallbackJupiterTexture = makePlanetTexture('jupiter');
  const cloudTexture = makeCloudTexture();
  const earth = createPlanet({
    name: 'Earth', position: [.65, 1, 14], radius: 1.75, texture: earthTexture,
    rotationSpeed: .055, cloudLayer: cloudTexture,
  });
  const moon = createPlanet({
    name: 'Moon', position: [3.35, .2, .25], radius: .55, texture: moonTexture,
    rotationSpeed: .018, parent: planetGroups.Earth,
  });
  const saturn = createPlanet({
    name: 'Saturn', position: [5.6, 4.7, -5.7], radius: 1.75, texture: saturnTexture,
    rotationSpeed: .038,
  });
  spaceObjects.saturnRings = addSaturnRings(saturn.group, 2.05);
  const mars = createPlanet({
    name: 'Mars', position: [4, -3, -13], radius: 2.05, texture: marsTexture,
    rotationSpeed: .045,
  });
  const jupiter = createPlanet({
    name: 'Jupiter', position: [14, 3, -2], radius: 2.15, texture: fallbackJupiterTexture,
    rotationSpeed: .027,
  });
  const earthNightLayer = createNightLightLayer(1.75 * 1.006);
  earthNightLayer.visible = false;
  earth.group.add(earthNightLayer);
  earth.nightLayer = earthNightLayer;
  spaceObjects.earthNightLayer = earthNightLayer;

  const textureLoader = new THREE.TextureLoader();
  loadPlanetTexture(textureLoader, 'assets/img/moon-texture.jpg', 'the Moon surface texture', (texture) => {
    moon.material.map = texture;
    moon.material.bumpMap = texture;
    moon.material.bumpScale = .022;
    moon.material.needsUpdate = true;
  });
  loadPlanetTexture(textureLoader, 'assets/img/planets/earth-day.webp', 'the Earth day texture', (texture) => {
    earth.material.map = texture;
    earth.material.needsUpdate = true;
  });
  loadPlanetTexture(textureLoader, 'assets/img/planets/earth-normal.webp', 'the Earth relief texture', (texture) => {
    earth.material.normalMap = texture;
    earth.material.normalScale.set(.075, .075);
    earth.material.needsUpdate = true;
  }, THREE.NoColorSpace);
  loadPlanetTexture(textureLoader, 'assets/img/planets/earth-night.webp', 'Earth city lights', (texture) => {
    earthNightLayer.material.uniforms.uNightMap.value = texture;
    earthNightLayer.material.needsUpdate = true;
    earthNightLayer.visible = true;
  });
  loadPlanetTexture(textureLoader, 'assets/img/earth-clouds.png', 'the Earth cloud texture', (texture) => {
    earth.clouds.material.map = texture;
    earth.clouds.material.blending = THREE.NormalBlending;
    earth.clouds.material.opacity = .58;
    earth.clouds.renderOrder = 2;
    earth.clouds.material.needsUpdate = true;
  });
  loadPlanetTexture(textureLoader, 'assets/img/planets/mars-surface.webp', 'the Mars surface texture', (texture) => {
    mars.material.map = texture;
    mars.material.bumpMap = texture;
    mars.material.bumpScale = .034;
    mars.material.needsUpdate = true;
  });
  loadPlanetTexture(textureLoader, 'assets/img/planets/jupiter-surface.webp', 'the Jupiter surface texture', (texture) => {
    jupiter.material.map = texture;
    jupiter.material.bumpMap = texture;
    jupiter.material.bumpScale = .008;
    jupiter.material.needsUpdate = true;
  });
  loadPlanetTexture(textureLoader, 'assets/img/planets/saturn-surface.webp', 'the Saturn surface texture', (texture) => {
    saturn.material.map = texture;
    saturn.material.bumpMap = texture;
    saturn.material.bumpScale = .006;
    saturn.material.needsUpdate = true;
  });
  addSun();
  spaceObjects.textures.push(
    earthTexture, marsTexture, moonTexture, saturnTexture, fallbackJupiterTexture, cloudTexture,
  );
}

function addSatellite(parent, scale = 1) {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#c7d7e9', metalness: .82, roughness: .27 });
  const panel = new THREE.MeshStandardMaterial({
    color: '#3878bb', emissive: '#123b75', emissiveIntensity: .42,
    metalness: .3, roughness: .4, side: THREE.DoubleSide,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(.32, .3, .44), metal);
  body.castShadow = !lowEnd;
  group.add(body);
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.72, .035, .055), metal);
    arm.position.x = side * .51;
    group.add(arm);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(.62, .42, .025), panel);
    solar.position.x = side * .91;
    group.add(solar);
  });
  const dish = new THREE.Mesh(new THREE.ConeGeometry(.15, .16, 16), metal);
  dish.position.set(0, .23, 0);
  dish.rotation.x = Math.PI;
  group.add(dish);
  group.scale.setScalar(scale);
  parent.add(group);
  return group;
}

function addOrbitingSatellites() {
  const earthSatellite = addSatellite(planetGroups.Earth, .34);
  earthSatellite.position.set(0, 2.5, 0);
  const jupiterSatellite = addSatellite(planetGroups.Jupiter, .42);
  jupiterSatellite.position.set(0, 3.05, .2);
  spaceObjects.satellites = [earthSatellite, jupiterSatellite];
}

function makeRockTexture() {
  const image = document.createElement('canvas');
  image.width = 512;
  image.height = 256;
  const context = image.getContext('2d');
  const random = seeded(7081);
  context.fillStyle = '#777b7e';
  context.fillRect(0, 0, image.width, image.height);
  for (let i = 0; i < 36; i++) {
    const x = random() * image.width;
    const y = random() * image.height;
    const radius = 7 + random() * 38;
    const crater = context.createRadialGradient(x - radius * .2, y - radius * .22, radius * .14, x, y, radius);
    crater.addColorStop(0, 'rgba(215,211,198,.34)');
    crater.addColorStop(.58, 'rgba(102,99,94,.12)');
    crater.addColorStop(.76, 'rgba(33,34,37,.44)');
    crater.addColorStop(1, 'rgba(120,119,114,.06)');
    context.fillStyle = crater;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  for (let i = 0; i < 16000; i++) {
    const shade = random() > .5 ? 255 : 24;
    context.fillStyle = `rgba(${shade},${shade},${shade},${.035 + random() * .13})`;
    context.fillRect(random() * image.width, random() * image.height, 1 + random() * 3, 1 + random() * 2);
  }
  return canvasTexture(image);
}

function makeAsteroidGeometry(seed, flattening) {
  const geometry = new THREE.IcosahedronGeometry(.42, lowEnd ? 2 : 3);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const broad = Math.sin(x * 14.3 + seed) * Math.sin(y * 12.7 - seed * .7) * Math.sin(z * 16.1 + seed * 1.3);
    const sharp = Math.sin(x * 31.7 - seed) * Math.sin(y * 27.3 + seed) * Math.sin(z * 23.9 - seed * .4);
    const scale = .94 + broad * .12 + sharp * .055;
    positions.setXYZ(i, x * scale, y * scale * flattening, z * scale);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function addAsteroids() {
  const count = phone ? 18 : lowEnd ? 52 : 144;
  const material = new THREE.MeshStandardMaterial({
    map: makeRockTexture(), color: '#c0c5ca',
    metalness: .01, roughness: .96, flatShading: true, bumpScale: .075,
  });
  material.bumpMap = material.map;
  const flattening = [.76, 1, 1.18];
  const rocks = flattening.map((factor, index) => {
    const mesh = new THREE.InstancedMesh(
      makeAsteroidGeometry(index * 17 + 3, factor),
      material,
      Math.ceil(count / flattening.length),
    );
    mesh.count = 0;
    mesh.castShadow = !lowEnd;
    mesh.receiveShadow = !lowEnd;
    scene.add(mesh);
    return mesh;
  });
  const random = seeded(998877);
  const centers = [
    [1, 1, 14], [-1, 4, -5], [4, -3, -13], [14, 3, -2], [3, 1, 15],
  ];
  const records = [];
  const dummy = new THREE.Object3D();
  const colors = ['#bec9d5', '#b9a99a', '#a8b7c8', '#d0c0a9'].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    const center = centers[i % centers.length];
    const range = i % centers.length === 0 ? 4.7 : 5.8;
    const scale = .1 + Math.pow(random(), 2) * .58;
    const position = new THREE.Vector3(
      center[0] + (random() - .5) * range * 2,
      center[1] + (random() - .5) * range,
      center[2] + (random() - .5) * range * 2,
    );
    const phase = random() * Math.PI * 2;
    const velocity = .08 + random() * .2;
    dummy.position.copy(position);
    dummy.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    const variant = i % rocks.length;
    const instanceIndex = Math.floor(i / rocks.length);
    rocks[variant].setMatrixAt(instanceIndex, dummy.matrix);
    rocks[variant].setColorAt(instanceIndex, colors[Math.floor(random() * colors.length)]);
    rocks[variant].count = instanceIndex + 1;
    records.push({
      position, phase, velocity, scale, variant, instanceIndex,
      rotation: new THREE.Euler(random() * .4, random() * .4, random() * .4),
    });
  }
  rocks.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
  spaceObjects.asteroids = { rocks, records, dummy };
}

function addSkillOrbits() {
  const group = new THREE.Group();
  group.position.set(6.7, 4.2, -7.2);
  const colors = ['#55d8ff', '#b18aff', '#ff9678', '#68ffd1'];
  const labels = [
    { name: 'Flutter', color: colors[0] },
    { name: 'APIs', color: colors[1] },
    { name: 'AI', color: colors[2] },
    { name: 'Mobile', color: colors[3] },
  ];
  const center = new THREE.Mesh(
    new THREE.IcosahedronGeometry(.56, 2),
    new THREE.MeshStandardMaterial({
      color: '#172c54', emissive: '#31aaff', emissiveIntensity: 1.15,
      metalness: .56, roughness: .2,
    }),
  );
  group.add(center);
  const orbitRecords = [];
  labels.forEach((label, index) => {
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.5 + index * .17, .012, 6, 96),
      new THREE.MeshBasicMaterial({ color: label.color, transparent: true, opacity: .56 }),
    );
    orbit.rotation.set(index * .63, .36 + index * .28, index * .41);
    group.add(orbit);
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(.17 + index * .015, 1),
      new THREE.MeshStandardMaterial({
        color: label.color, emissive: label.color, emissiveIntensity: .75,
        metalness: .35, roughness: .24,
      }),
    );
    group.add(node);
    orbitRecords.push({ node, index });
  });
  const corona = new THREE.Mesh(
    new THREE.TorusGeometry(.78, .018, 8, 72),
    new THREE.MeshBasicMaterial({ color: '#49deff', transparent: true, opacity: .75 }),
  );
  corona.rotation.x = .8;
  group.add(corona);
  scene.add(group);
  spaceObjects.skills = { group, center, orbitRecords, corona };
}

function addProjectStations() {
  const group = new THREE.Group();
  const stations = [];
  const positions = [
    [0.8, -1.7, -13.6],
    [5.1, -.2, -12.1],
    [7.6, -4.4, -12.6],
  ];
  const accents = ['#63dfff', '#a184ff', '#ff9b71'];
  positions.forEach((position, index) => {
    const station = new THREE.Group();
    station.position.set(...position);
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(.76, .035, 8, 48),
      new THREE.MeshStandardMaterial({
        color: '#92a9c7', metalness: .78, roughness: .28,
        emissive: accents[index], emissiveIntensity: .22,
      }),
    );
    station.add(frame);
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(.46, 2),
      new THREE.MeshStandardMaterial({
        color: accents[index], emissive: accents[index], emissiveIntensity: .8,
        metalness: .4, roughness: .24,
      }),
    );
    station.add(core);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, .012, 5, 64),
      new THREE.MeshBasicMaterial({ color: accents[index], transparent: true, opacity: .72 }),
    );
    orbit.rotation.x = .62 + index * .25;
    orbit.rotation.y = .35 * index;
    station.add(orbit);
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(.018, .035, .68, 8),
      new THREE.MeshStandardMaterial({ color: '#b5c3d6', metalness: .75, roughness: .35 }),
    );
    antenna.position.y = .95;
    station.add(antenna);
    group.add(station);
    stations.push({ station, core, orbit, index });
  });
  scene.add(group);
  spaceObjects.projects = { group, stations };
}

function addExperienceOrbit() {
  const group = new THREE.Group();
  group.position.set(14, 3, -2);
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, .018, 8, 160),
    new THREE.MeshBasicMaterial({ color: '#80dfff', transparent: true, opacity: .64 }),
  );
  orbit.rotation.set(.85, .2, .24);
  group.add(orbit);
  const markers = [];
  const markerColors = ['#60deff', '#ad89ff', '#ff9e7a', '#77f5d0'];
  markerColors.forEach((color, index) => {
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(.17, 20, 16),
      new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: .8, metalness: .2, roughness: .25,
      }),
    );
    group.add(node);
    markers.push({ node, index });
  });
  scene.add(group);
  spaceObjects.experience = { group, orbit, markers };
}

function addContactPortal() {
  const group = new THREE.Group();
  group.position.set(3, 1, 15.7);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(.72, 48, 32),
    new THREE.MeshBasicMaterial({ color: '#02040b' }),
  );
  group.add(core);
  const halo = new THREE.PointLight('#4d74ff', 13, 12, 2);
  group.add(halo);
  const loops = [];
  for (let i = 0; i < 5; i++) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(1.25 + i * .27, .018 + (i % 2) * .009, 8, 120),
      new THREE.MeshBasicMaterial({
        color: ['#5ce4ff', '#786bff', '#bb76ff', '#4cbaff', '#dc8fff'][i],
        transparent: true, opacity: .78 - i * .08,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    loop.rotation.set(i * .51, .25 + i * .32, i * .4);
    group.add(loop);
    loops.push(loop);
  }
  const tunnel = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, .035, 10, 160),
    new THREE.MeshBasicMaterial({ color: '#57cfff', transparent: true, opacity: .42 }),
  );
  tunnel.scale.set(1.2, 1.2, 1);
  group.add(tunnel);
  scene.add(group);
  spaceObjects.portal = { group, core, loops, tunnel, halo };
}

function addComets() {
  const paths = [
    new THREE.CatmullRomCurve3([
      [-12, 8, 12], [-4, 10, 2], [4, 7, -4], [14, 5, -4], [23, 1, -9],
    ].map(v3)),
    new THREE.CatmullRomCurve3([
      [18, -5, 18], [9, -1, 12], [2, 5, 5], [-5, 8, -4], [-14, 4, -11],
    ].map(v3)),
  ];
  const comets = paths.slice(0, phone ? 1 : paths.length).map((path, index) => {
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(index === 0 ? .12 : .09, 16, 12),
      new THREE.MeshBasicMaterial({ color: index === 0 ? '#abedff' : '#d7c1ff' }),
    );
    const glowMap = makeSpriteTexture(index === 0 ? '#6fdcff' : '#ad7bff');
    spriteMaps.push(glowMap);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowMap, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.set(1.7, 1.7, 1);
    head.add(glow);
    const tailGeometry = new THREE.BufferGeometry();
    tailGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((phone ? 18 : 42) * 3), 3));
    const tailMaterial = new THREE.LineBasicMaterial({
      color: index === 0 ? '#69dfff' : '#b58aff', transparent: true, opacity: .56,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const tail = new THREE.Line(tailGeometry, tailMaterial);
    scene.add(tail, head);
    return { path, head, tail, tailGeometry, index };
  });
  spaceObjects.comets = comets;
}

function addMeteors() {
  const count = phone ? 1 : 3;
  const meteors = [];
  for (let i = 0; i < count; i++) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    const material = new THREE.LineBasicMaterial({
      color: i === 1 ? '#bd8eff' : '#a7eeff', transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const line = new THREE.Line(geometry, material);
    line.visible = false;
    scene.add(line);
    meteors.push({ line, material, geometry, started: -100, duration: .85, start: new THREE.Vector3(), direction: new THREE.Vector3() });
  }
  spaceObjects.meteors = meteors;
  lastMeteorAt = 3.5;
}

function addHologramDust() {
  const count = phone ? 140 : lowEnd ? 380 : 900;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const random = seeded(1752);
  const palette = ['#63ddff', '#b181ff', '#f9a4cd'].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 1.2 + random() * 3;
    positions.set([Math.cos(angle) * radius, (random() - .5) * 2, Math.sin(angle) * radius], i * 3);
    const color = palette[Math.floor(random() * palette.length)];
    colors.set([color.r, color.g, color.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: .045, vertexColors: true, transparent: true, opacity: .7,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  spaceObjects.skills.group.add(points);
  spaceObjects.skills.dust = points;
}

function setUpLights() {
  scene.add(new THREE.AmbientLight('#7a91c4', .42));
  const fill = new THREE.HemisphereLight('#a7c6ff', '#100d20', .62);
  scene.add(fill);
  const key = new THREE.DirectionalLight('#fff0d4', 2.45);
  key.position.set(-9, 12, 17);
  key.castShadow = !lowEnd;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -38;
  key.shadow.camera.right = 38;
  key.shadow.camera.top = 30;
  key.shadow.camera.bottom = -30;
  key.shadow.bias = -.0002;
  scene.add(key);
  const blue = new THREE.PointLight('#356bff', 24, 38, 2);
  blue.position.set(-2, 8, -8);
  scene.add(blue);
  const purple = new THREE.PointLight('#873cff', 22, 30, 2);
  purple.position.set(9, 8, 4);
  scene.add(purple);
  spaceObjects.lights = { key, blue, purple };
}

function showPlanetInfo(name) {
  if (!infoPanel) return;
  const info = {
    Earth: ['Earth', 'Home. A living blue world wrapped in ocean, cloud, and atmosphere.'],
    Moon: ['Moon', 'Earth’s quiet companion, shaped by impact craters and ancient dust.'],
    Mars: ['Mars', 'A rust-red desert world with a thin atmosphere and a deep geological past.'],
    Saturn: ['Saturn', 'A gas giant surrounded by rings of ice, rock, and fine dust.'],
    Jupiter: ['Jupiter', 'A vast gas giant whose banded atmosphere carries storms across its surface.'],
    Sun: ['Sun', 'The star at the centre of our solar system, radiating light and energy.'],
  }[name];
  if (!info) return;
  infoTitle.textContent = info[0];
  infoDescription.textContent = info[1];
  infoPanel.hidden = false;
  selectedInfo = name;
}

function bindPlanetInteraction() {
  infoPanel = document.querySelector('#space-discovery');
  infoTitle = infoPanel?.querySelector('[data-space-title]');
  infoDescription = infoPanel?.querySelector('[data-space-description]');
  infoPanel?.querySelector('[data-space-close]')?.addEventListener('click', () => {
    infoPanel.hidden = true;
    selectedInfo = null;
  });
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  window.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a,button,input,textarea,select')) return;
    ndc.set((event.clientX / Math.max(1, width)) * 2 - 1, -(event.clientY / Math.max(1, height)) * 2 + 1);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(pickTargets, false)[0];
    if (hit?.object.userData.planetName) showPlanetInfo(hit.object.userData.planetName);
  });
  window.addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / Math.max(1, width) - .5) * 2;
    pointer.y = (.5 - event.clientY / Math.max(1, height)) * 2;
    pointer.active = true;
    if (phone || event.pointerType === 'touch' || reducedMotion.matches) return;
    ndc.set(pointer.x, pointer.y);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(pickTargets, false)[0];
    hoverObject = hit?.object || null;
    document.body.classList.toggle('space-hover', !!hoverObject);
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    pointer.active = false;
    hoverObject = null;
    document.body.classList.remove('space-hover');
  });
}

function worksProgress() {
  const section = document.getElementById('works');
  if (!section) return 0;
  const rect = section.getBoundingClientRect();
  return THREE.MathUtils.clamp((window.innerHeight * .72 - rect.top) / Math.max(rect.height * .68, 1), 0, 1);
}

function isElementInView(element) {
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

function elementsProgress(elements) {
  if (elements.length < 2) return 0;
  const first = elements[0].getBoundingClientRect();
  const last = elements[elements.length - 1].getBoundingClientRect();
  const start = first.top + first.height * .5;
  const end = last.top + last.height * .5;
  return THREE.MathUtils.clamp((window.innerHeight * .5 - start) / Math.max(1, end - start), 0, 1);
}

function updateAsteroids(time) {
  const { rocks, records, dummy } = spaceObjects.asteroids;
  records.forEach((rock) => {
    const spinIndex = rock.instanceIndex * rocks.length + rock.variant;
    const drift = time * rock.velocity + rock.phase;
    dummy.position.set(
      rock.position.x + Math.sin(drift) * .16,
      rock.position.y + Math.cos(drift * .77) * .12,
      rock.position.z + Math.sin(drift * .59) * .17,
    );
    dummy.rotation.set(
      rock.rotation.x + time * .018 * (spinIndex % 5 + 1),
      rock.rotation.y + time * .026 * (spinIndex % 4 + 1),
      rock.rotation.z + time * .014,
    );
    dummy.scale.setScalar(rock.scale);
    dummy.updateMatrix();
    rocks[rock.variant].setMatrixAt(rock.instanceIndex, dummy.matrix);
  });
  rocks.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
}

function updateComets(time) {
  spaceObjects.comets.forEach((comet) => {
    const u = (time * (comet.index === 0 ? .025 : .019) + comet.index * .47) % 1;
    const point = comet.path.getPointAt(u);
    const tangent = comet.path.getTangentAt(u).normalize();
    comet.head.position.copy(point);
    const attribute = comet.tailGeometry.attributes.position;
    for (let i = 0; i < attribute.count; i++) {
      const behind = (i / (attribute.count - 1)) * 1.35;
      const tailPoint = comet.path.getPointAt(((u - behind) % 1 + 1) % 1);
      attribute.setXYZ(i, tailPoint.x, tailPoint.y, tailPoint.z);
    }
    attribute.needsUpdate = true;
    comet.tailGeometry.computeBoundingSphere();
    comet.head.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tangent);
  });
}

function updateMeteors(time) {
  if (time > lastMeteorAt) {
    const available = spaceObjects.meteors.find((meteor) => time - meteor.started > meteor.duration);
    if (available) {
      const random = seeded(Math.floor(time * 1000) + 73);
      available.started = time;
      available.start.set((random() - .5) * 28, 7 + random() * 12, (random() - .5) * 38);
      available.direction.set(-.65 - random() * .55, -.3 - random() * .55, -.35 + random() * .7).normalize();
      available.line.visible = true;
    }
    lastMeteorAt = time + 4 + Math.random() * 5;
  }
  spaceObjects.meteors.forEach((meteor) => {
    const age = time - meteor.started;
    if (age < 0 || age > meteor.duration) {
      meteor.line.visible = false;
      return;
    }
    const distance = age * 18;
    const head = meteor.start.clone().addScaledVector(meteor.direction, distance);
    const tail = head.clone().addScaledVector(meteor.direction, -2.8);
    const attribute = meteor.geometry.attributes.position;
    attribute.setXYZ(0, tail.x, tail.y, tail.z);
    attribute.setXYZ(1, head.x, head.y, head.z);
    attribute.needsUpdate = true;
    meteor.material.opacity = Math.sin(Math.PI * age / meteor.duration) * .8;
  });
}

function updateScene(time, delta) {
  updateCameraGoal();
  if (!rig.position.lengthSq()) {
    rig.position.copy(goal.position);
    rig.target.copy(goal.target);
    rig.fov = goal.fov;
  }
  if (!reducedMotion.matches) {
    const damping = 1 - Math.exp(-4 * delta);
    rig.position.lerp(goal.position, damping);
    rig.target.lerp(goal.target, damping);
    rig.fov = THREE.MathUtils.damp(rig.fov, goal.fov, 4, delta);
    const parallax = pointer.active && !phone ? .025 : 0;
    rig.yaw = THREE.MathUtils.damp(rig.yaw, pointer.x * parallax, 4, delta);
    rig.pitch = THREE.MathUtils.damp(rig.pitch, pointer.y * parallax, 4, delta);
    planets.forEach(({ group, rotationSpeed, clouds }) => {
      group.rotation.y += rotationSpeed * delta;
      if (clouds) clouds.rotation.y += rotationSpeed * 1.35 * delta;
    });
    spaceObjects.asteroids && updateAsteroids(time);
    spaceObjects.comets && updateComets(time);
    spaceObjects.meteors && updateMeteors(time);
    if (spaceObjects.stars) spaceObjects.stars.material.uniforms.uTime.value = time;
    if (spaceObjects.galaxy) {
      spaceObjects.galaxy.group.rotation.z = time * .018;
      spaceObjects.galaxy.group.rotation.y = Math.sin(time * .12) * .08;
      spaceObjects.galaxy.material.uniforms.uTime.value = time;
      spaceObjects.galaxy.halo.material.opacity = .29 + .06 * Math.sin(time * .5);
    }
    if (spaceObjects.sun) {
      spaceObjects.sun.light.intensity = 72 + Math.sin(time * 1.7) * 5;
      spaceObjects.sun.flareGroup.rotation.y = time * .035;
      spaceObjects.sun.flareGroup.rotation.z = Math.sin(time * .3) * .035;
    }
    if (spaceObjects.saturnRings) spaceObjects.saturnRings.rotation.y = Math.sin(time * .16) * .08;
    if (spaceObjects.skills) {
      spaceObjects.skills.group.rotation.y = time * .08;
      spaceObjects.skills.group.rotation.x = Math.sin(time * .18) * .035;
      spaceObjects.skills.center.rotation.y = -time * .15;
      spaceObjects.skills.corona.rotation.z = time * .22;
      spaceObjects.skills.orbitRecords.forEach(({ node, index }) => {
        const angle = time * (.22 + index * .025) + index * Math.PI * .5;
        node.position.set(Math.cos(angle) * (1.5 + index * .17), Math.sin(angle * .8) * .35, Math.sin(angle) * (1.5 + index * .17));
      });
      spaceObjects.skills.dust.rotation.y = -time * .12;
    }
    if (spaceObjects.projects) {
      const progress = worksProgress();
      const activeIndex = Math.round(progress * (spaceObjects.projects.stations.length - 1));
      spaceObjects.projects.stations.forEach(({ station, core, orbit, index }) => {
        station.rotation.y = time * (.035 + index * .008);
        station.position.y = [-1.7, -.2, -4.4][index] + Math.sin(time * .5 + index) * .09;
        const scale = index === activeIndex ? 1.18 : 1;
        station.scale.setScalar(THREE.MathUtils.damp(station.scale.x, scale, 4, delta));
        core.rotation.set(time * .12, time * .2, 0);
        orbit.rotation.z = time * .17 + index;
      });
    }
    if (spaceObjects.experience) {
      spaceObjects.experience.group.rotation.y = time * .045;
      spaceObjects.experience.markers.forEach(({ node, index }) => {
        const angle = time * .11 + index * Math.PI * .5;
        node.position.set(Math.cos(angle) * 3.35, Math.sin(angle) * 1.45, Math.sin(angle) * 3.05);
      });
      const progress = elementsProgress(timelineItems);
      spaceObjects.experience.markers.forEach(({ node, index }) => {
        const passed = progress > index / (spaceObjects.experience.markers.length - 1);
        const scale = passed ? 1.3 : .82;
        node.scale.setScalar(THREE.MathUtils.damp(node.scale.x, scale, 5, delta));
      });
    }
    if (spaceObjects.portal) {
      spaceObjects.portal.group.rotation.z = time * .035;
      spaceObjects.portal.loops.forEach((loop, index) => {
        loop.rotation.x = index * .51 + Math.sin(time * .23 + index) * .08;
        loop.rotation.y = .25 + index * .32 + time * (index % 2 ? .024 : -.018);
      });
      spaceObjects.portal.halo.intensity = 11 + Math.sin(time * 1.25) * 2;
    }
  } else {
    rig.position.copy(goal.position);
    rig.target.copy(goal.target);
    rig.fov = goal.fov;
  }
  const earthProgress = journeyState.stop === 0 ? THREE.MathUtils.clamp(journeyState.travel, 0, 1) : 1;
  planetGroups.Earth.position.set(
    THREE.MathUtils.lerp(.65, 1.2, smoothstep(.04, 1, earthProgress)),
    THREE.MathUtils.lerp(1, 4.45, smoothstep(.04, 1, earthProgress)),
    THREE.MathUtils.lerp(14, -4.7, smoothstep(.04, 1, earthProgress)),
  );
  if (spaceObjects.earthNightLayer && planetGroups.Sun) {
    sunDirection.subVectors(planetGroups.Sun.position, planetGroups.Earth.position).normalize();
    spaceObjects.earthNightLayer.material.uniforms.uSunDirection.value.copy(sunDirection);
  }
  cameraOffset.subVectors(rig.position, rig.target).applyAxisAngle(worldUp, rig.yaw);
  cameraAxis.crossVectors(cameraOffset, worldUp);
  if (cameraAxis.lengthSq()) cameraOffset.applyAxisAngle(cameraAxis.normalize(), rig.pitch);
  camera.position.copy(rig.target).add(cameraOffset);
  camera.lookAt(look.copy(rig.target));
  if (Math.abs(camera.fov - rig.fov) > .001) {
    camera.fov = rig.fov;
    camera.updateProjectionMatrix();
  }
  spaceObjects.skills.group.visible = isElementInView(skillsSection);
  spaceObjects.projects.group.visible = isElementInView(projectsSection);
  spaceObjects.experience.group.visible = isElementInView(experienceSection);
  spaceObjects.portal.group.visible = isElementInView(contactSection);
  if (spaceObjects.skills.group.visible) {
    camera.getWorldDirection(cameraForward);
    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    cameraUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    spaceObjects.skills.group.position.copy(camera.position)
      .addScaledVector(cameraForward, phone ? 12 : 15)
      .addScaledVector(cameraRight, phone ? 0 : 4.2)
      .addScaledVector(cameraUp, phone ? 1.8 : 0);
    spaceObjects.skills.group.lookAt(camera.position);
    if (!reducedMotion.matches) spaceObjects.skills.group.rotateZ(time * .045);
  }
  renderer.render(scene, camera);
}

function animate() {
  if (!renderer || document.hidden || reducedMotion.matches) return;
  frameId = window.requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), .05);
  updateScene(clock.elapsedTime, delta);
}

function renderOnce() {
  if (!renderer) return;
  updateScene(clock.elapsedTime, 0);
}

function initializeSpace() {
  width = window.innerWidth;
  height = window.innerHeight;
  spaceObjects = { nebulae: [], textures: [] };
  setUpLights();
  addNebulae();
  addStarField();
  addPlanetSystem();
  addOrbitingSatellites();
  addAsteroids();
  addSkillOrbits();
  addHologramDust();
  addProjectStations();
  addExperienceOrbit();
  addContactPortal();
  addComets();
  addGalaxy();
  addMeteors();
  bindPlanetInteraction();
  resize();
  updateCameraGoal();
  rig.position.copy(goal.position);
  rig.target.copy(goal.target);
  rig.fov = goal.fov;
  camera.position.copy(rig.position);
  camera.lookAt(rig.target);
  renderer.render(scene, camera);

  const layoutObserver = new ResizeObserver(() => measureAnchors());
  const main = document.getElementById('main');
  if (main) layoutObserver.observe(main);
  document.fonts?.ready.then(measureAnchors);
  window.addEventListener('resize', resize, { passive: true });
  phoneQuery.addEventListener('change', resize);
  tabletQuery.addEventListener('change', resize);
  window.addEventListener('scroll', measureAnchors, { passive: true });
  window.addEventListener('scroll', () => {
    if (reducedMotion.matches) renderOnce();
  }, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    } else if (!reducedMotion.matches) {
      clock.getDelta();
      animate();
    }
  });
  reducedMotion.addEventListener('change', () => {
    window.cancelAnimationFrame(frameId);
    frameId = 0;
    if (reducedMotion.matches) renderOnce();
    else animate();
  });
  if (!reducedMotion.matches) animate();
}

if (renderer) initializeSpace();
