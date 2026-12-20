import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const canvas = document.querySelector('#three-canvas');
if (!canvas) throw new Error('The 3D world needs #three-canvas in the page.');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#100d26');
scene.fog = new THREE.Fog('#100d26', 30, 110);

const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
} catch (error) {
  canvas.hidden = true;
  console.error('WebGL is unavailable; the portfolio content remains available without the 3D background.', error);
}

scene.add(new THREE.HemisphereLight('#d9d9ff', '#17152d', 1.45));
const keyLight = new THREE.DirectionalLight('#ffffff', 2.2);
keyLight.position.set(-5, 12, 12);
scene.add(keyLight);
const rimLight = new THREE.PointLight('#f04479', 16, 25, 2);
rimLight.position.set(1, 4, -10);
scene.add(rimLight);
const coolLight = new THREE.PointLight('#5c78ff', 22, 38, 2);
coolLight.position.set(10, 8, 2);
scene.add(coolLight);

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

const v3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
function buildCurves(keyframes, waypoints) {
  return keyframes.slice(0, -1).map((stop, i) => {
    const next = keyframes[i + 1];
    return {
      position: new THREE.CatmullRomCurve3([v3(stop.camera.position), ...waypoints[i].map(v3), v3(next.camera.position)], false, 'centripetal'),
      target: new THREE.CatmullRomCurve3([v3(stop.camera.target), ...targetPoints[i].map(v3), v3(next.camera.target)], false, 'centripetal'),
    };
  });
}
const curves = buildCurves(stops, travelPoints);
const phoneCurves = buildCurves(phoneStops, phoneTravelPoints);
const lossPosition = [4, -3, -13];
const lossEdgeX = -4;
const connection = new THREE.CatmullRomCurve3([
  [-2.2, 4.45, -4.7], [-0.52, 3.78, -5.17], [1.18, 2.82, -5.73],
  [1.32, 0.94, -8.67],
  [lossPosition[0] + lossEdgeX, lossPosition[1] + elevation(lossEdgeX) + 0.035, lossPosition[2] + bend(lossEdgeX)],
].map(v3));

const anchors = stops.map(({ anchor }) => document.getElementById(anchor)).filter(Boolean);
const anchorPositions = [];
const goal = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 46 };
const look = new THREE.Vector3();
const fromPosition = new THREE.Vector3();
const toPosition = new THREE.Vector3();
const toTarget = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();
const cameraAxis = new THREE.Vector3();
const pathOffset = new THREE.Vector3();
const worldUp = new THREE.Vector3(0, 1, 0);
const pointer = { x: 0, y: 0, inside: false };
const rig = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 46, yaw: 0, pitch: 0 };
const clock = new THREE.Clock();
const projectCards = document.querySelectorAll('#works .work-card');
const journeyState = { stop: 0, travel: 0 };
let width = 0;
let height = 0;
let scrollProgress = 0;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
  updateHeroPosition();
  measureAnchors();
}

function updateHeroPosition() {
  const x = window.innerWidth < 1000 ? 0 : 0.65;
  heroCore.position.x = x;
  if (loaded.hero) loaded.hero.position.x = x;
  if (loaded.network) loaded.network.position.x = x;
}

function measureAnchors() {
  const y = window.scrollY;
  anchorPositions.length = 0;
  for (const element of anchors) {
    const rect = element.getBoundingClientRect();
    anchorPositions.push(y + rect.top + rect.height * 0.5);
  }
}

function smoothstep(a, b, x) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function updateScroll() {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  scrollProgress = THREE.MathUtils.clamp(window.scrollY / max, 0, 1);
}

function cameraGoal() {
  const phone = width <= 720;
  const keyframes = phone ? phoneStops : stops;
  const paths = phone ? phoneCurves : curves;
  if (reducedMotion.matches || anchorPositions.length < 2) {
    journeyState.stop = 0;
    journeyState.travel = 0;
    const first = keyframes[0].camera;
    goal.position.fromArray(first.position);
    goal.target.fromArray(first.target);
    goal.fov = first.fov;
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
      (phone ? 1 : 4) * approach * (1 - settle);
  } else {
    const path = paths[index];
    const sample = index === 0 ? 'getPoint' : 'getPointAt';
    path.position[sample](t, goal.position);
    path.target[sample](t, goal.target);
    goal.fov = THREE.MathUtils.lerp(keyframes[index].camera.fov, keyframes[index + 1].camera.fov, t);
  }

  const sectionProgress = getWorksSectionProgress();
  const follow = smoothstep(0.08, 0.2, sectionProgress) * (1 - smoothstep(0.8, 0.97, sectionProgress));
  if (follow > 0) {
    const x = -4 + getProjectProgress() * 8;
    const dx = x + 4;
    const dy = -0.29 * x - 0.13 * Math.sin(1.5 * x);
    const dz = 0.88 * Math.sin(0.95 * x);
    pathOffset.set(dx, dy, dz).multiplyScalar(follow);
    goal.position.add(pathOffset);
    goal.target.add(pathOffset);
  }
}

function addGrid() {
  const vertices = [];
  const size = 48;
  const half = size / 2;
  for (let i = -half; i <= half; i++) {
    if (i % 4 !== 0) {
      vertices.push(i, -5, -half, i, -5, half, -half, -5, i, half, -5, i);
    }
  }
  const fine = new THREE.BufferGeometry();
  fine.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const fineLines = new THREE.LineSegments(fine, new THREE.LineBasicMaterial({
    color: '#8190ff', transparent: true, opacity: 0.055, depthWrite: false,
  }));
  scene.add(fineLines);

  const major = [];
  for (let i = -half; i <= half; i += 4) {
    major.push(i, -4.998, -half, i, -4.998, half, -half, -4.998, i, half, -4.998, i);
  }
  const coarse = new THREE.BufferGeometry();
  coarse.setAttribute('position', new THREE.Float32BufferAttribute(major, 3));
  scene.add(new THREE.LineSegments(coarse, new THREE.LineBasicMaterial({
    color: '#9aa5ff', transparent: true, opacity: 0.105, depthWrite: false,
  })));
}

function addSignal() {
  const points = [
    [-2.2, 4.45, 5.5], [-3.4, 5.9, 1.9], [-5.5, 6.5, -2.7], [-2.2, 4.45, -4.7],
    [-0.52, 3.78, -5.17], [1.18, 2.82, -5.73], [1.32, 0.94, -8.67],
    [10.4, -1.5, -11.5], [13, 1, -8], [14, 3, -2], [11, 2.6, 4],
    [8, 1.5, 9], [4, 1.2, 12], [3, 1, 15.7],
  ].map(v3);
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(360));
  const strand = new THREE.Line(geometry, new THREE.LineBasicMaterial({
    color: '#cabdc4', transparent: true, opacity: 0.42, depthWrite: false,
  }));
  scene.add(strand);

  const pulse = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#ff4678', toneMapped: false }),
  );
  const halo = new THREE.PointLight('#f23d76', 2.5, 3.5, 2);
  pulse.add(halo);
  scene.add(pulse);

  const nodes = points.map((point, index) => {
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(index === 0 || index === points.length - 1 ? 0.12 : 0.075, 12, 10),
      new THREE.MeshBasicMaterial({ color: '#b8c5ff', toneMapped: false }),
    );
    node.position.copy(point);
    scene.add(node);
    return node;
  });
  return { curve, pulse, nodes, strand };
}

function addHeroCore() {
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(0.342, 48),
    new THREE.MeshStandardMaterial({
      color: '#17152d',
      emissive: '#353e73',
      emissiveIntensity: 0.55,
      metalness: 0.28,
      roughness: 0.3,
    }),
  );
  core.position.set(0, 1, 14.01);
  core.scale.setScalar(1.58);
  scene.add(core);
  return core;
}

function bend(x) {
  return 0.88 * Math.sin(x * 0.95);
}

function elevation(x) {
  return -0.29 * x - 0.13 * Math.sin(1.5 * x);
}

function terrainY(x, z) {
  const dz = z - bend(x);
  return elevation(x) + (dz > 0 ? 0.34 : 1) * (1 - Math.exp(-dz * dz * 0.29)) *
    (1.42 + 0.62 * Math.cos(x * 1.35 + z * 0.55) + 0.45 * Math.sin(z * 1.8));
}

function addLandscape() {
  const geometry = new THREE.PlaneGeometry(18, 16, 112, 88);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrainY(pos.getX(i), pos.getZ(i)));
  geometry.computeVertexNormals();
  const terrain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: '#25284e', metalness: 0.28, roughness: 0.42, side: THREE.DoubleSide,
    transparent: true, opacity: 0.8,
  }));
  terrain.position.set(4, -3, -13);
  scene.add(terrain);

  const gridVertices = [];
  for (let x = -9; x <= 9; x += 0.75) {
    for (let z = -8; z < 8; z += 0.3) {
      gridVertices.push(x, terrainY(x, z) + 0.012, z, x, terrainY(x, z + 0.3) + 0.012, z + 0.3);
    }
  }
  for (let z = -8; z <= 8; z += 0.75) {
    for (let x = -9; x < 9; x += 0.3) {
      gridVertices.push(x, terrainY(x, z) + 0.012, z, x + 0.3, terrainY(x + 0.3, z) + 0.012, z);
    }
  }
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridVertices, 3));
  const contour = new THREE.LineSegments(gridGeometry, new THREE.LineBasicMaterial({
    color: '#8090ff', transparent: true, opacity: 0.26, depthWrite: false,
  }));
  contour.position.copy(terrain.position);
  scene.add(contour);

  const trailPoints = [];
  for (let i = 0; i <= 160; i++) {
    const x = -4 + (8 * i) / 160;
    trailPoints.push(new THREE.Vector3(x, terrainY(x, 0.88 * Math.sin(x * 0.95)) + 0.035, 0.88 * Math.sin(x * 0.95)));
  }
  const trail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trailPoints), 160, 0.025, 6, false),
    new THREE.MeshBasicMaterial({ color: '#f04479', toneMapped: false }),
  );
  trail.position.copy(terrain.position);
  scene.add(trail);

  const ball = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 32, 24),
    new THREE.MeshPhysicalMaterial({ color: '#dbe4ff', metalness: 0.94, roughness: 0.13, clearcoat: 1 }),
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.016, 6, 48),
    new THREE.MeshBasicMaterial({ color: '#ff396a', toneMapped: false }),
  );
  ring.rotation.set(0.65, 0.8, 0);
  ball.add(sphere, ring);
  scene.add(ball);
  return { ball, trail, terrain, contour };
}

const loaded = {};
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const modelAssets = [
  ['hero', 'hero_core.glb', [0, 1, 14], 1.6],
  ['network', 'input_network.glb', [0, 1, 14], 1],
  ['about', 'about_clusters.glb', [-2.2, 4.45, -4.7], 0.56],
  ['tools', 'tools.glb', [14, 3, -2], 0.42],
  ['contact', 'contact.glb', [3, 1, 15.7], 0.42],
];

for (const [key, file, position, scale] of modelAssets) {
  loader.load(
    `assets/models/${file}`,
    ({ scene: model }) => {
      model.position.fromArray(position);
      model.scale.setScalar(scale);
      model.traverse((object) => {
        if (object.isMesh && object.material) {
          object.material.envMapIntensity = 1.2;
          object.castShadow = false;
          object.receiveShadow = false;
        }
      });
      loaded[key] = model;
      scene.add(model);
      if (key === 'hero' || key === 'network') updateHeroPosition();
    },
    undefined,
    (error) => console.error(`Unable to load 3D scene asset "${file}".`, error),
  );
}

addGrid();
const signal = addSignal();
const heroCore = addHeroCore();
const landscape = addLandscape();

function updateBall(progress) {
  const x = -4 + progress * 8;
  const bend = 0.88 * Math.sin(x * 0.95);
  landscape.ball.position.set(4 + x, -3 + terrainY(x, bend) + 0.33, -13 + bend);
  landscape.ball.rotation.set(progress * Math.PI * 4, progress * Math.PI * 5, progress * Math.PI * 2);
}

function frame() {
  requestAnimationFrame(frame);
  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  cameraGoal();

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
    const parallax = pointer.inside && width > 720 ? 0.035 : 0;
    rig.yaw = THREE.MathUtils.damp(rig.yaw, pointer.x * parallax, 4, delta);
    rig.pitch = THREE.MathUtils.damp(rig.pitch, pointer.y * parallax, 4, delta);
    if (loaded.hero) loaded.hero.rotation.y = 0.035 * Math.sin(time * 0.36);
    if (loaded.about) loaded.about.rotation.y = 0.035 * Math.sin(time * 0.28);
    if (loaded.tools) loaded.tools.rotation.y = 0.04 * Math.sin(time * 0.32);
    if (loaded.contact) loaded.contact.rotation.y = 0.055 * Math.sin(time * 0.27);
  }

  cameraOffset.subVectors(rig.position, rig.target).applyAxisAngle(worldUp, rig.yaw);
  cameraAxis.crossVectors(cameraOffset, worldUp);
  if (cameraAxis.lengthSq()) cameraOffset.applyAxisAngle(cameraAxis.normalize(), rig.pitch);
  camera.position.copy(rig.target).add(cameraOffset);
  camera.lookAt(look.copy(rig.target));
  if (Math.abs(camera.fov - rig.fov) > 0.001) {
    camera.fov = rig.fov;
    camera.updateProjectionMatrix();
  }

  const journey = reducedMotion.matches ? 0 : scrollProgress;
  const stage = journeyState.stop + journeyState.travel;
  heroCore.visible = stage < 0.78;
  if (loaded.hero) loaded.hero.visible = stage < 0.78;
  if (loaded.network) loaded.network.visible = (stage > 0.015 && stage < 0.74) || stage > 2.65;
  if (loaded.about) loaded.about.visible = stage > 0.42 && stage < 2.65;
  if (loaded.tools) loaded.tools.visible = stage > 2.4 && stage < 3.7;
  if (loaded.contact) loaded.contact.visible = stage > 3.3;
  signal.strand.visible = stage > 0.015;
  signal.strand.geometry.setDrawRange(0, Math.max(2, Math.ceil(journey * 360)));
  signal.nodes.forEach((node, index) => {
    node.visible = stage > 0.24 + index * 0.045;
  });
  landscape.terrain.visible = stage > 1.08 && stage < 2.85;
  landscape.contour.visible = landscape.terrain.visible;
  landscape.trail.visible = landscape.terrain.visible;
  landscape.ball.visible = landscape.terrain.visible;
  signal.pulse.position.copy(signal.curve.getPointAt((journey * 0.92 + time * 0.025) % 1));
  for (let i = 0; i < signal.nodes.length; i++) {
    signal.nodes[i].scale.setScalar(0.85 + 0.15 * Math.sin(time * 1.2 + i));
  }
  updateBall(reducedMotion.matches ? 0 : getProjectProgress());
  rimLight.intensity = reducedMotion.matches ? 0 : 14 + Math.sin(time * 1.4) * 2;
  renderer.render(scene, camera);
}

function getProjectProgress() {
  if (projectCards.length < 2) return 0;
  const first = projectCards[0].getBoundingClientRect();
  const last = projectCards[projectCards.length - 1].getBoundingClientRect();
  const start = first.top + first.height / 2;
  const end = last.top + last.height / 2;
  return THREE.MathUtils.clamp((window.innerHeight / 2 - start) / Math.max(1, end - start), 0, 1);
}

function getWorksSectionProgress() {
  const section = document.getElementById('works');
  if (!section) return 0;
  const rect = section.getBoundingClientRect();
  const top = rect.top + window.scrollY;
  return THREE.MathUtils.clamp((window.scrollY - top) / Math.max(rect.height, 1), 0, 1);
}

if (renderer && renderer.getContext()) {
  resize();
  const layoutObserver = new ResizeObserver(measureAnchors);
  layoutObserver.observe(document.getElementById('main'));
  document.fonts?.ready.then(measureAnchors);
  updateScroll();
  cameraGoal();
  rig.position.copy(goal.position);
  rig.target.copy(goal.target);
  rig.fov = goal.fov;
  camera.position.copy(rig.position);
  camera.lookAt(rig.target);
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('mousemove', (event) => {
    pointer.x = (event.clientX / Math.max(1, width) - 0.5) * 2;
    pointer.y = (0.5 - event.clientY / Math.max(1, height)) * 2;
    pointer.inside = true;
  }, { passive: true });
  window.addEventListener('mouseleave', () => { pointer.inside = false; });
  reducedMotion.addEventListener('change', () => {
    cameraGoal();
    if (reducedMotion.matches) {
      rig.position.copy(goal.position);
      rig.target.copy(goal.target);
      rig.fov = goal.fov;
    }
  });
  frame();
} else {
  console.error('WebGL is unavailable; the portfolio content remains available without the 3D background.');
  canvas.hidden = true;
}
