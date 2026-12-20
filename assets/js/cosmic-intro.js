import * as THREE from 'three';

const PALETTE = ['#ffffff', '#b6d5ff', '#7b8dff', '#a474ff', '#52e7ff'];
const vertexShader = `
  attribute vec3 aDirection;
  attribute vec3 aGalaxy;
  attribute float aSpeed;
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uGather;
  uniform float uBlast;
  uniform float uGalaxy;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 gathered = aDirection * mix(5.5, 0.12, uGather);
    vec3 burst = aDirection * (uBlast * aSpeed);
    vec3 galaxy = aGalaxy;
    float angle = uTime * 0.035;
    galaxy.xy = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * galaxy.xy;
    galaxy.z += sin(uTime * 0.22 + aSpeed) * 0.035;
    vec3 position = mix(gathered + burst, galaxy, uGalaxy);
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = clamp(aSize * (260.0 / max(1.0, -viewPosition.z)), 1.0, 15.0);
    vColor = aColor;
    vAlpha = uOpacity * (0.42 + 0.58 * (1.0 - uGalaxy));
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float radius = length(gl_PointCoord - 0.5) * 2.0;
    if (radius > 1.0) discard;
    float glow = exp(-radius * radius * 5.2);
    float core = exp(-radius * radius * 38.0);
    gl_FragColor = vec4(vColor * (0.72 + core * 2.1), glow * vAlpha);
  }
`;

function randomUnitVector() {
  const z = Math.random() * 2 - 1;
  const angle = Math.random() * Math.PI * 2;
  const planar = Math.sqrt(1 - z * z);
  return [planar * Math.cos(angle), planar * Math.sin(angle), z];
}

function galaxyPoint(armCount) {
  const arm = Math.floor(Math.random() * armCount);
  const radius = Math.pow(Math.random(), 0.62) * 10;
  const angle = (arm / armCount) * Math.PI * 2 + radius * 0.48 + (Math.random() - 0.5) * 0.72;
  return [
    Math.cos(angle) * radius,
    Math.sin(angle) * radius,
    (Math.random() - 0.5) * (1.5 - radius * 0.08),
  ];
}

function makeParticleField(phone) {
  const count = phone ? 2400 : 5200;
  const directions = new Float32Array(count * 3);
  const galaxies = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const direction = randomUnitVector();
    const galaxy = galaxyPoint(5);
    directions.set(direction, i * 3);
    galaxies.set(galaxy, i * 3);
    speeds[i] = 4 + Math.pow(Math.random(), 0.56) * 25;
    sizes[i] = 2.2 + Math.random() * 4.8;
    color.set(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
    colors.set([color.r, color.g, color.b], i * 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aDirection', new THREE.BufferAttribute(directions, 3));
  geometry.setAttribute('aGalaxy', new THREE.BufferAttribute(galaxies, 3));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const uniforms = {
    uTime: { value: 0 },
    uGather: { value: 0 },
    uBlast: { value: 0 },
    uGalaxy: { value: 0 },
    uOpacity: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return { points: new THREE.Points(geometry, material), geometry, material, uniforms };
}

function makeRays() {
  const vertices = [];
  for (let i = 0; i < 96; i++) {
    const angle = Math.random() * Math.PI * 2;
    const z = (Math.random() - 0.5) * 0.45;
    const length = 9 + Math.random() * 13;
    vertices.push(Math.cos(angle) * 0.08, Math.sin(angle) * 0.08, z);
    vertices.push(Math.cos(angle) * length, Math.sin(angle) * length, z);
  }
  const geometry = new THREE.Float32BufferAttribute(vertices, 3);
  const buffer = new THREE.BufferGeometry();
  buffer.setAttribute('position', geometry);
  const material = new THREE.LineBasicMaterial({
    color: '#b7d9ff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rays = new THREE.LineSegments(buffer, material);
  rays.scale.setScalar(0.08);
  return { rays, geometry: buffer, material };
}

function makeWave(scene, color, radius, thickness) {
  const geometry = new THREE.TorusGeometry(radius, thickness, 8, 160);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wave = new THREE.Mesh(geometry, material);
  wave.scale.setScalar(0.01);
  scene.add(wave);
  return { wave, geometry, material };
}

function finish(intro, renderer, scene, field, rays, waves, frameId, safetyTimer) {
  window.clearTimeout(safetyTimer);
  window.cancelAnimationFrame(frameId);
  field.geometry.dispose();
  field.material.dispose();
  rays.geometry.dispose();
  rays.material.dispose();
  waves.forEach(({ geometry, material }) => {
    geometry.dispose();
    material.dispose();
  });
  renderer.dispose();
  renderer.forceContextLoss();
  scene.clear();
  intro.remove();
}

export function playCosmicIntro(intro) {
  let resolveCompletion;
  const completion = new Promise((resolve) => {
    resolveCompletion = resolve;
  });
  const canvas = intro.querySelector('#cosmic-canvas');
  const phone = window.matchMedia('(max-width: 720px)').matches;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 140);
  camera.position.z = 34;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !phone,
      powerPreference: phone ? 'low-power' : 'high-performance',
    });
  } catch (error) {
    throw new Error('WebGL is unavailable for the intro animation.', { cause: error });
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.15 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const field = makeParticleField(phone);
  scene.add(field.points);
  const rays = makeRays();
  scene.add(rays.rays);
  const waves = [
    makeWave(scene, '#8fcfff', 1, 0.012),
    makeWave(scene, '#9b82ff', 1.15, 0.009),
    makeWave(scene, '#58eaff', 0.82, 0.006),
  ];
  const clock = new THREE.Clock();
  const core = intro.querySelector('.cosmic-core');
  const shockwaves = [...intro.querySelectorAll('.cosmic-shockwave')];
  const title = intro.querySelector('.cosmic-title');
  let frameId = 0;
  let completed = false;
  let safetyTimer;
  const cleanup = () => {
    if (completed) return;
    completed = true;
    finish(intro, renderer, scene, field, rays, waves, frameId, safetyTimer);
    resolveCompletion();
  };
  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };
  const render = () => {
    field.uniforms.uTime.value = clock.getElapsedTime();
    renderer.render(scene, camera);
    frameId = window.requestAnimationFrame(render);
  };
  window.addEventListener('resize', resize, { passive: true });

  if (!window.gsap) {
    intro.classList.add('is-fallback');
    safetyTimer = window.setTimeout(() => {
      window.removeEventListener('resize', resize);
      cleanup();
    }, 4200);
    return completion;
  }

  render();
  const timeline = window.gsap.timeline({ onComplete: cleanup });
  const uniforms = field.uniforms;
  timeline
    .set(core, { scale: 0.45, opacity: 0.15 }, 0)
    .to(uniforms.uOpacity, { value: 0.58, duration: 0.5, ease: 'power1.out' }, 0.35)
    .to(core, { scale: 1.1, opacity: 1, duration: 0.75, ease: 'power2.inOut' }, 0.25)
    .to(camera.position, { z: 29, duration: 1.4, ease: 'power2.inOut' }, 0.65)
    .to(uniforms.uGather, { value: 1, duration: 1, ease: 'power3.in' }, 1)
    .to(core, { scale: 3.4, opacity: 0.95, duration: 0.65, ease: 'power2.in' }, 1.5)
    .to(uniforms.uBlast, { value: 1, duration: 1.75, ease: 'power2.out' }, 2)
    .to(uniforms.uGather, { value: 0, duration: 0.2, ease: 'none' }, 2)
    .to(core, { scale: 0, opacity: 0, duration: 0.38, ease: 'power4.in' }, 2)
    .to(rays.rays.scale, { x: 1, y: 1, z: 1, duration: 0.75, ease: 'power2.out' }, 2)
    .to(rays.material, { opacity: 0.45, duration: 0.12 }, 2)
    .to(rays.material, { opacity: 0, duration: 1.4, ease: 'power1.out' }, 2.6)
    .to(camera.position, { z: 37, duration: 2.5, ease: 'power2.out' }, 2.15)
    .to(uniforms.uGalaxy, { value: 1, duration: 1.1, ease: 'power2.inOut' }, 3.9)
    .to(uniforms.uOpacity, { value: 0.9, duration: 0.7, ease: 'power1.inOut' }, 4)
    .to(title, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out' }, 4.85)
    .to(shockwaves[0], { scale: 17, opacity: 0.72, duration: 1.25, ease: 'power2.out' }, 1.95)
    .to(shockwaves[0], { opacity: 0, duration: 0.7 }, 2.9)
    .to(shockwaves[1], { scale: 23, opacity: 0.56, duration: 1.5, ease: 'power2.out' }, 2.2)
    .to(shockwaves[1], { opacity: 0, duration: 0.8 }, 3.15)
    .to(waves[0].wave.scale, { x: 18, y: 18, z: 18, duration: 1.35, ease: 'power2.out' }, 2)
    .to(waves[0].material, { opacity: 0.68, duration: 0.12 }, 2)
    .to(waves[0].material, { opacity: 0, duration: 0.9 }, 2.65)
    .to(waves[1].wave.scale, { x: 26, y: 26, z: 26, duration: 1.7, ease: 'power2.out' }, 2.25)
    .to(waves[1].material, { opacity: 0.45, duration: 0.12 }, 2.25)
    .to(waves[1].material, { opacity: 0, duration: 0.9 }, 3.2)
    .to(waves[2].wave.scale, { x: 12, y: 12, z: 12, duration: 1.1, ease: 'power2.out' }, 2.45)
    .to(waves[2].material, { opacity: 0.32, duration: 0.12 }, 2.45)
    .to(waves[2].material, { opacity: 0, duration: 0.7 }, 3.05)
    .to(title, { opacity: 0, y: -8, duration: 0.35, ease: 'power1.in' }, 5.55)
    .to(uniforms.uOpacity, { value: 0, duration: 0.42, ease: 'power1.out' }, 5.55)
    .to(intro, { opacity: 0, duration: 0.48, ease: 'power1.out' }, 5.55);
  safetyTimer = window.setTimeout(() => {
    timeline.kill();
    window.removeEventListener('resize', resize);
    cleanup();
  }, 7500);
  timeline.eventCallback('onComplete', () => {
    window.removeEventListener('resize', resize);
    cleanup();
  });
  return completion;
}
