/* =========================================================
   GetRoomVibe — hero 3D scene
   A floating architectural pavilion in champagne gold,
   smoked glass and dark stone. Three.js (ES module).
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const hero = document.querySelector('.hero');
const canvas = document.getElementById('hero-canvas');
if (hero && canvas) initHero();

function initHero() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    hero.classList.add('no-webgl');
    canvas.style.display = 'none';
    return;
  }

  const isSmall = window.matchMedia('(max-width: 900px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070709, 0.042);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  camera.position.set(0, 0.85, 9.4);
  camera.lookAt(0.9, 0.15, 0);

  /* ---------- Environment (soft studio reflections for the metals) ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envTexture = pmrem.fromScene(envScene, 0.04).texture;
  scene.environment = envTexture;
  pmrem.dispose();

  /* ---------- Materials ---------- */
  const matGold = new THREE.MeshStandardMaterial({ color: 0xd0ab6e, metalness: 1, roughness: 0.2, envMapIntensity: 1.5 });
  const matGoldSoft = new THREE.MeshStandardMaterial({ color: 0xa8834c, metalness: 0.95, roughness: 0.38, envMapIntensity: 1.15 });
  const matStone = new THREE.MeshStandardMaterial({ color: 0x191920, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.85 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x0c0c11, metalness: 0.7, roughness: 0.3, envMapIntensity: 0.7 });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0x4a4032, metalness: 0.15, roughness: 0.08, transparent: true, opacity: 0.3,
    envMapIntensity: 1.9, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, depthWrite: false
  });
  const matGlow = new THREE.MeshBasicMaterial({ color: 0xf3dcae });
  const matSlab = new THREE.MeshStandardMaterial({ color: 0x1c1a1f, metalness: 0.5, roughness: 0.35, envMapIntensity: 0.9 });

  /* ---------- Lights ---------- */
  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x08080c, 0.5));
  const keyLight = new THREE.DirectionalLight(0xffd9a6, 2.4);
  keyLight.position.set(4.5, 6.5, 5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x9fb2ff, 1.2);
  rimLight.position.set(-6, 2.5, -5);
  scene.add(rimLight);
  const warmPoint = new THREE.PointLight(0xffb468, 6, 8, 2);
  warmPoint.position.set(0.3, 0.5, 0.9);
  scene.add(warmPoint);

  /* ---------- The structure ---------- */
  const structure = new THREE.Group();
  scene.add(structure);

  // Base platform
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.85, 0.2, 72), matStone);
  base.position.y = -1.72;
  structure.add(base);
  const baseRim = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.028, 14, 96), matGold);
  baseRim.rotation.x = Math.PI / 2;
  baseRim.position.y = -1.61;
  structure.add(baseRim);
  const baseInlay = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.014, 10, 96), matGoldSoft);
  baseInlay.rotation.x = Math.PI / 2;
  baseInlay.position.y = -1.615;
  structure.add(baseInlay);

  // Steps leading to the arch
  for (let i = 0; i < 5; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.5 - i * 0.34, 0.11, 0.36), matSlab);
    step.position.set(0, -1.61 - i * 0.13, 1.25 + i * 0.35);
    structure.add(step);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.5 - i * 0.34, 0.016, 0.03), matGoldSoft);
    edge.position.set(0, -1.552 - i * 0.13, 1.25 + i * 0.35 + 0.17);
    structure.add(edge);
  }

  // Helper: a standing arch (half torus + two posts)
  function makeArch(radius, tube, postHeight, mat, z) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 20, 80, Math.PI), mat);
    g.add(arc);
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(tube, tube * 1.08, postHeight, 20), mat);
      post.position.set(side * radius, -postHeight / 2, 0);
      g.add(post);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(tube * 1.9, tube * 2.2, tube * 1.6, 20), mat);
      foot.position.set(side * radius, -postHeight + tube * 0.4, 0);
      g.add(foot);
    }
    g.position.set(0, 0.02, z);
    return g;
  }
  const archFront = makeArch(1.78, 0.055, 1.6, matGold, 0);
  structure.add(archFront);
  const archMid = makeArch(1.48, 0.04, 1.55, matGoldSoft, -0.62);
  archMid.position.y = -0.03;
  structure.add(archMid);
  const archBack = makeArch(1.16, 0.03, 1.5, matGold, -1.18);
  archBack.position.y = -0.08;
  structure.add(archBack);

  // Glass monolith tower inside the arches
  const tower = new THREE.Group();
  const towerH = 2.55;
  const towerW = 1.22;
  const towerY = -0.33;
  const towerZ = -0.6;
  const glassBody = new THREE.Mesh(new THREE.BoxGeometry(towerW, towerH, towerW), matGlass);
  glassBody.position.set(0, towerY, towerZ);
  glassBody.renderOrder = 2;
  tower.add(glassBody);
  const innerCore = new THREE.Mesh(new THREE.BoxGeometry(0.5, towerH * 0.82, 0.5), matDark);
  innerCore.position.set(0, towerY - 0.06, towerZ);
  tower.add(innerCore);
  // Gold corner fins
  const finH = towerH + 0.1;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, finH, 0.04), matGold);
      fin.position.set(sx * (towerW / 2 + 0.012), towerY, towerZ + sz * (towerW / 2 + 0.012));
      tower.add(fin);
    }
  }
  // Gold bands
  [-0.86, towerY, 0.86].forEach(function (y) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.1, 0.042, towerW + 0.1), matGold);
    band.position.set(0, y, towerZ);
    tower.add(band);
  });
  // Crown
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.07, 0.86), matDark);
  crown.position.set(0, towerY + towerH / 2 + 0.08, towerZ);
  tower.add(crown);
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 12, 60), matGold);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.set(0, towerY + towerH / 2 + 0.2, towerZ);
  tower.add(crownRing);
  // Warm light slit on the core
  for (let i = 0; i < 3; i++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.26, 0.035), matGlow);
    slit.position.set(0, 0.35 - i * 0.36, towerZ + 0.26);
    tower.add(slit);
  }
  structure.add(tower);

  // Floating satellite slabs
  const satellites = [];
  const satSpecs = [
    { size: [0.5, 0.07, 0.5], pos: [-2.5, 1.15, 0.9], mat: matGold, speed: 0.75, phase: 0 },
    { size: [0.38, 0.05, 0.38], pos: [2.55, 1.75, -0.4], mat: matGoldSoft, speed: 0.6, phase: 1.4 },
    { size: [0.3, 0.22, 0.3], pos: [-2.1, -0.7, -1.4], mat: matGlass, speed: 0.9, phase: 2.3 },
    { size: [0.62, 0.05, 0.62], pos: [2.35, -1.05, 1.1], mat: matSlab, speed: 0.65, phase: 3.1 },
    { size: [0.2, 0.2, 0.2], pos: [0.1, 2.45, -0.9], mat: matGold, speed: 0.85, phase: 4.2 }
  ];
  satSpecs.forEach(function (s) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]), s.mat);
    mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
    mesh.rotation.set(0.3, s.phase, 0.18);
    structure.add(mesh);
    satellites.push({ mesh: mesh, baseY: s.pos[1], speed: s.speed, phase: s.phase, baseRot: s.phase });
  });

  // Slow orbiting gold rings
  const rings = new THREE.Group();
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.032, 16, 120), matGold);
  ringA.rotation.x = 1.18;
  rings.add(ringA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.018, 12, 120), matGoldSoft);
  ringB.rotation.x = 1.34;
  ringB.rotation.y = 0.5;
  rings.add(ringB);
  rings.position.set(0, 0.1, -0.4);
  structure.add(rings);

  // Gold dust particles
  const dustCount = 240;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = 3 + Math.random() * 5.5;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 5.5;
    dustPos[i * 3] = Math.cos(theta) * r;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = Math.sin(theta) * r - 0.8;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xeacf9c, size: 0.045, sizeAttenuation: true, transparent: true, opacity: 0.72,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  structure.add(dust);

  // Dark reflective floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshStandardMaterial({
    color: 0x09090c, metalness: 0.7, roughness: 0.62, envMapIntensity: 0.3
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.84;
  structure.add(floor);

  /* ---------- Layout / resize ---------- */
  const state = { baseY: 0, baseScale: 1, baseZ: 9.4 };
  function layout() {
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const narrow = window.matchMedia('(max-width: 900px)').matches;
    if (narrow) {
      structure.position.x = 0.1;
      state.baseY = aspect < 0.8 ? 0.55 : 0.7;
      state.baseScale = aspect < 0.8 ? 0.68 : 0.8;
      state.baseZ = aspect < 0.8 ? 12.8 : 11.6;
    } else {
      structure.position.x = 2.45;
      state.baseY = -0.02;
      state.baseScale = 0.92;
      state.baseZ = 9.6;
    }
    structure.position.y = state.baseY;
    structure.scale.setScalar(state.baseScale);
  }
  layout();
  window.addEventListener('resize', layout);

  /* ---------- Pointer + scroll ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', function (e) {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const scroll = { p: 0 };
  function readScroll() {
    scroll.p = Math.min(Math.max(window.scrollY / Math.max(hero.offsetHeight, 1), 0), 1.2);
  }
  readScroll();
  window.addEventListener('scroll', readScroll, { passive: true });

  /* ---------- Render loop ---------- */
  let running = true;
  let visible = true;
  let lastT = 0;
  let elapsed = 0;

  function renderFrame(t) {
    const dt = Math.min((t - lastT) / 1000 || 0, 0.05);
    lastT = t;
    elapsed += dt;

    // Smooth pointer
    pointer.x += (pointer.tx - pointer.x) * 0.055;
    pointer.y += (pointer.ty - pointer.y) * 0.055;

    // Gentle idle rotation + pointer-driven rotation
    structure.rotation.y = 0.18 + elapsed * 0.075 + pointer.x * 0.32 + scroll.p * 0.7;
    structure.rotation.x = 0.015 - pointer.y * 0.1;
    structure.position.y = state.baseY + Math.sin(elapsed * 0.55) * 0.075 - pointer.y * 0.08 - scroll.p * 0.4;

    // Rings turn independently
    rings.rotation.z = elapsed * 0.1;
    rings.rotation.x = Math.sin(elapsed * 0.32) * 0.12;
    rings.position.y = 0.1 + Math.sin(elapsed * 0.5 + 1) * 0.1;

    // Satellites float
    satellites.forEach(function (s) {
      s.mesh.position.y = s.baseY + Math.sin(elapsed * s.speed + s.phase) * 0.16;
      s.mesh.rotation.y = s.baseRot + elapsed * 0.16 * s.speed;
      s.mesh.rotation.x = 0.3 + Math.sin(elapsed * s.speed * 0.6 + s.phase) * 0.18;
    });

    // Dust drifts
    dust.rotation.y = elapsed * 0.022;
    dust.position.y = Math.sin(elapsed * 0.3) * 0.12;

    // Warm light breathes
    warmPoint.intensity = 6 + Math.sin(elapsed * 1.1) * 1.4;

    // Camera parallax + scroll travel
    camera.position.x = pointer.x * 0.6;
    camera.position.y = 0.85 - pointer.y * 0.32 + scroll.p * 0.9;
    camera.position.z = state.baseZ + scroll.p * 1.8;
    camera.lookAt(1.05, 0.05 - scroll.p * 0.25, 0);

    renderer.render(scene, camera);
  }

  function loop(t) {
    if (!running) return;
    renderFrame(t);
    requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;
    running = true;
    lastT = performance.now();
    requestAnimationFrame(loop);
  }
  function stop() { running = false; }

  if (reduceMotion) {
    renderFrame(0);
    window.addEventListener('resize', function () { renderFrame(0); });
  } else {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) start(); else stop();
      }, { threshold: 0.02 }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (visible) start();
    });
    lastT = performance.now();
    requestAnimationFrame(loop);
  }

  // Expose for debugging / future tweaks
  window.__grvHero = { scene, camera, renderer, structure };
}
