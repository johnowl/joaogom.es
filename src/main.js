import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { DofPass } from './dof.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import * as T from './textures.js';
import { SUN_DIR, createSky, createWater, createSand, createIslands, createVegetation, createPavement } from './environment.js';
import { createRestaurant, HERO, DECK_Y, toWorld, heroLocal } from './restaurant.js';
import { createTableItems } from './tableItems.js';
import { createCaipirinha } from './caipirinha.js';
import { initUI } from './ui.js';
import { createAudio } from './audio.js';
import { TIERS, detectTier, createGovernor } from './quality.js';
const audio = createAudio();
import './style.css';

const params = new URLSearchParams(location.search);
// dev-only helpers: ?t=<seconds>&freeze and ?cam=x,y,z,lx,ly,lz
const DEV = import.meta.env.DEV;
const DEBUG_T = DEV && params.has('t') ? parseFloat(params.get('t')) : null;
const FREEZE = DEV && params.has('freeze');
const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
const tierInfo = detectTier(isMobile, params.get('q'));
const Q = { ...TIERS[tierInfo.name] };
Q.prCap = Math.min(Q.prCap, isMobile ? 1.5 : Q.prCap, devicePixelRatio || 1);
Q.prMin = Math.min(Q.prMin, Q.prCap);

const loaderEl = document.getElementById('loader');
const progressEl = document.getElementById('progress-bar');
const setProgress = (p) => { progressEl.style.width = `${Math.round(p * 100)}%`; };
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.prCap);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = Q.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
// the scene is almost static: shadow maps are redrawn only every few frames or when something moves
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
document.getElementById('app').appendChild(renderer.domElement);
T.setAniso(renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const fogColor = new THREE.Color().setRGB(0.58, 0.75, 0.9);
scene.fog = new THREE.FogExp2(fogColor, 0.0014);
const camera = new THREE.PerspectiveCamera(isMobile ? 62 : 50, innerWidth / innerHeight, 0.05, 6000);

async function build() {
  await Promise.all([
    document.fonts.load('600 40px "Playfair Display"'),
    document.fonts.load('500 40px "Playfair Display"'),
    document.fonts.load('700 40px "Caveat"'),
    document.fonts.load('600 40px "Caveat"'),
    document.fonts.load('700 40px "Manrope"'),
    document.fonts.load('500 40px "Manrope"'),
  ]).catch(() => {});
  setProgress(0.1); await frame();

  // lights
  const hemi = new THREE.HemisphereLight(0xbcd8f4, 0xb07e4e, 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcf96, 3.8);
  sun.position.copy(SUN_DIR).multiplyScalar(70).add(new THREE.Vector3(3, 0, -3));
  sun.target.position.set(3, 0, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(Math.min(Q.sunShadow, isMobile ? 2048 : 4096), Math.min(Q.sunShadow, isMobile ? 2048 : 4096));
  const sc = sun.shadow.camera;
  sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 10; sc.far = 160;
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);

  const sky = createSky(scene);
  const water = createWater(scene, scene.fog);
  setProgress(0.2); await frame();
  createSand(scene);
  createIslands(scene);
  setProgress(0.35); await frame();
  const veg = createVegetation(scene, toWorld);
  setProgress(0.5); await frame();
  const rest = createRestaurant(scene);
  createPavement(rest.frame);
  setProgress(0.75); await frame();
  const table = createTableItems(rest.frame);

  // a few real point lights (the rest of the lamps glow via emissive + bloom)
  const near = rest.lights
    .map((p) => ({ p, d: p.distanceTo(new THREE.Vector3(HERO.x, 2, HERO.z)) }))
    .sort((a, b) => a.d - b.d).slice(0, Q.lamps).map((o) => o.p);
  for (const p of near) {
    const l = new THREE.PointLight(0xffb066, 6, 7, 2);
    l.position.copy(p);
    rest.frame.add(l);
  }
  // warm low "sun shaft" grazing the hero table from the beach side
  const shaft = new THREE.SpotLight(0xffc27a, 9, 16, 0.4, 0.9, 1.6);
  shaft.position.set(8.0, 3.4, 2.4);
  shaft.target.position.set(HERO.x, HERO.top, HERO.z);
  shaft.castShadow = Q.spotShadow; shaft.shadow.mapSize.set(1024, 1024); shaft.shadow.bias = -0.0005; shaft.shadow.camera.near = 3;
  rest.frame.add(shaft, shaft.target);
  const facade = new THREE.PointLight(0xffc080, 5, 6, 2); facade.position.set(-4.9, 2.2, 6.3); rest.frame.add(facade);

  // environment map from the sky
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(49, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a6a48 }));
  ground.position.y = -3; envScene.add(ground);
  scene.environment = pmrem.fromScene(envScene, 0.02, 0.1, 200).texture;
  scene.environmentIntensity = 0.55;
  setProgress(0.9); await frame();

  if (DEV && params.has('noroof')) {
    scene.traverse((o) => { if (o.isMesh && (o.material === rest.M.roofTop || o.material === rest.M.roofWood)) o.visible = false; });
    veg.palms.forEach((p) => (p.visible = false)); veg.trees.forEach((t) => (t.visible = false));
  }
  return { sky, water, veg, rest, table, sun };
}

// ---------------- post-processing ----------------
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: isMobile ? Math.min(2, Q.msaa) : Q.msaa });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(renderer.getPixelRatio());
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.55, 1.0);
composer.addPass(bloom);
const bokeh = new DofPass(scene, camera, { focus: 0.8, aperture: 0.0016, maxblur: 0.006 });
bokeh.enabled = false;
const useBokeh = () => !isMobile && Q.bokeh;
composer.addPass(bokeh);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb * vec3(1.03, 1.0, 0.95);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 1.08);
      gl_FragColor = vec4(max(col, 0.0), c.a); }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

// ---------------- camera choreography ----------------
const P = (x, y, z) => new THREE.Vector3(x, y, z);
// L(): point in the restaurant's floor-plan frame (+X sea, +Z street) -> world
const L = (x, y, z) => toWorld(P(x, y, z));
const H = (x, y, z) => toWorld(heroLocal(x, y, z)); // point relative to the hero table
const posCurve = new THREE.CatmullRomCurve3([
  L(-1.0, 1.7, 15.5), L(-1.0, 1.72, 11.5), L(-0.98, 1.78, 7.6), L(-0.95, 1.95, 5.4), L(-0.9, 1.95, 3.6), L(0.6, 1.93, 2.85), L(2.2, 1.92, 2.75), L(2.9, 1.9, 2.4), H(-0.75, 1.82, 2.2),
], false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3([
  L(-4.2, 2.6, 5.4), L(-3.0, 2.4, 3.5), L(-1.4, 1.9, -3.0), L(2.0, 1.7, -4.0), L(8.0, 1.6, -1.0), L(12.0, 1.4, 1.5), H(0.05, HERO.top - 0.15, 0.25),
], false, 'centripetal');
const SEAT_POS_L = H(0.02, DECK_Y + 1.2, 0.98);
const SEAT_LOOK_L = H(-0.05, HERO.top - 0.1, -1.05);
// portrait phones: a narrow screen can't fit the whole table at eye level with a normal lens, so sit a little
// further back with a wider lens, still at seated eye height, so the sea stays visible above the table
const [PE_Y, PE_Z, PL_Y, PL_Z, P_FOV] = (DEV && params.get('pseat')?.split(',').map(Number)) || [0.6, 1.3, -0.22, -0.35, 80];
const SEAT_POS_P = H(0.02, HERO.top + PE_Y, PE_Z);
const SEAT_LOOK_P = H(0.0, HERO.top + PL_Y, PL_Z);
const HERO_W = H(0, HERO.top, 0);
const BASE_FOV = camera.fov;
const SEAT_POS = new THREE.Vector3(), SEAT_LOOK = new THREE.Vector3();
function updateSeat() {
  // portrait screens: step back and look down so all items fit
  const k = THREE.MathUtils.clamp((1.25 - camera.aspect) / 0.75, 0, 1);
  SEAT_POS.lerpVectors(SEAT_POS_L, SEAT_POS_P, k);
  SEAT_LOOK.lerpVectors(SEAT_LOOK_L, SEAT_LOOK_P, k);
  state.seatK = k;
}
// on narrow screens the four items move closer together so the camera can sit nearer and show them bigger
function compactTable(k) {
  const f = 1 - 0.3 * k;
  if (caipirinha) caipirinha.position.x = CAIPI_X * f;
  for (const item of world.table.items) {
    if (item.userData.baseX === undefined) item.userData.baseX = item.position.x;
    item.position.x = item.userData.baseX * f;
  }
}
const TL = { hold: 2.6, walk: 10, sit: 2.6 };
const TOTAL = TL.hold + TL.walk + TL.sit;

const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
const tmpM = new THREE.Matrix4();
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
function lookQuat(pos, target, out) { tmpM.lookAt(pos, target, camera.up); return out.setFromRotationMatrix(tmpM); }

const state = { seatK: 0, t: DEBUG_T ?? 0, seated: false, skipping: false, pointer: new THREE.Vector2(), seatT: 0, yaw: 0, pitch: 0, focusItem: null };
updateSeat();

const DEBUG_CAM = DEV ? params.get('cam')?.split(',').map(Number) : null;
// the visitor's chair waits pulled out from the table and slides in as they sit
const CHAIR_DIR = new THREE.Vector3();
function setChairPull(k) {
  const ch = world.rest.heroChair;
  if (!ch.userData.base) { ch.userData.base = ch.position.clone(); ch.userData.rot = ch.rotation.y; }
  CHAIR_DIR.set(Math.sin(HERO.rot), 0, Math.cos(HERO.rot));
  ch.position.copy(ch.userData.base).addScaledVector(CHAIR_DIR, 0.42 * k);
  ch.rotation.y = ch.userData.rot + 0.22 * k;
  ch.visible = true;
}
function updateCamera(dt) {
  if (DEBUG_CAM) { camera.position.copy(L(DEBUG_CAM[0], DEBUG_CAM[1], DEBUG_CAM[2])); camera.lookAt(L(DEBUG_CAM[3], DEBUG_CAM[4], DEBUG_CAM[5])); return; }
  const t = state.t;
  if (t < TL.hold + TL.walk) {
    state.sitFrom = null;
    // one continuous walk: the slow start of the ease is the "pause at the entrance", with no stop in between
    setChairPull(1);
    const raw = t / (TL.hold + TL.walk);
    const p = easeInOut(raw);
    const pos = posCurve.getPointAt(Math.min(1, p)).clone();
    const speed = Math.sin(Math.PI * raw);
    pos.y += Math.sin(p * posCurve.getLength() * 2 * Math.PI / 1.4) * 0.018 * speed;
    camera.position.copy(pos);
    lookQuat(pos, lookCurve.getPoint(easeSine(raw)), qA);
    // damp the head turn so kinks in the look path never show up as a jerk
    if (dt > 0 && raw > 0.002) camera.quaternion.slerp(qA, 1 - Math.exp(-dt / 0.28));
    else camera.quaternion.copy(qA);
  } else {
    const raw = Math.min(1, (t - TL.hold - TL.walk) / TL.sit);
    const p = easeInOut(raw);
    const from = posCurve.getPointAt(1);
    const pos = from.clone().lerp(SEAT_POS, p);
    pos.y -= Math.sin(Math.PI * p) * 0.08;
    camera.position.copy(pos);
    // start the sit from wherever the (damped) walk left the head, so there is no snap
    if (!state.sitFrom) state.sitFrom = raw < 0.05 && dt > 0 ? camera.quaternion.clone() : lookQuat(from, lookCurve.getPoint(1), new THREE.Quaternion());
    qA.copy(state.sitFrom);
    lookQuat(SEAT_POS, SEAT_LOOK, qB);
    camera.quaternion.slerpQuaternions(qA, qB, p);
    if (raw >= 1 && !state.seated) onSeated();
    const fov = BASE_FOV + (P_FOV - BASE_FOV) * (state.seatK || 0) * p;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    setChairPull(1 - p);
    // portrait: the camera sits behind the chair, so its backrest would fill the bottom of the screen
    if ((state.seatK || 0) > 0.5 && p > 0.85) world.rest.heroChair.visible = false;
    if (state.seated) {
      // gentle look-around following the pointer
      // ease the look-around in after sitting so the view doesn't jump towards wherever the mouse is
      state.seatT += dt;
      const ease = THREE.MathUtils.smoothstep(state.seatT, 0.3, 2.2);
      const ty = -state.pointer.x * 0.2 * ease, tp = state.pointer.y * 0.09 * ease;
      state.yaw += (ty - state.yaw) * Math.min(1, dt * 3);
      state.pitch += (tp - state.pitch) * Math.min(1, dt * 3);
      const qy = new THREE.Quaternion().setFromAxisAngle(P(0, 1, 0), state.yaw);
      const qp = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), state.pitch);
      camera.quaternion.copy(qy).multiply(qB).multiply(qp);
    }
  }
}

let ui, world;
function onSeated() {
  state.seated = true;
  state.seatT = 0; state.yaw = 0; state.pitch = 0;
  bokeh.enabled = useBokeh();
  ui.onSeated();
}

// ---------------- interaction ----------------
const raycaster = new THREE.Raycaster();
let hovered = null;
function setHover(item) {
  if (hovered === item) return;
  if (hovered) hovered.userData.hover = false;
  hovered = item;
  if (item) audio.play('hover');
  if (hovered) hovered.userData.hover = true;
  renderer.domElement.style.cursor = item ? 'pointer' : '';
  ui.setHover(item?.userData.section ?? null);
}
function pick(clientX, clientY) {
  const v = new THREE.Vector2((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(v, camera);
  const hits = raycaster.intersectObjects(world.table.items, true);
  if (!hits.length) return null;
  let o = hits[0].object;
  while (o && !o.userData.section) o = o.parent;
  return o;
}

addEventListener('pointermove', (e) => {
  state.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (!state.seated || ui.isOpen()) return;
  if (e.pointerType === 'mouse') setHover(pick(e.clientX, e.clientY));
});
renderer.domElement.addEventListener('click', (e) => {
  if (!state.seated || ui.isOpen()) return;
  const item = pick(e.clientX, e.clientY);
  if (item) openItem(item.userData.section);
});

function openItem(section) {
  const item = world.table.items.find((i) => i.userData.section === section);
  state.focusItem = item;
  setHover(null);
  audio.play(section);
  ui.open(section);
}

// ---------------- easter egg: Konami code → caipirinha ----------------
// ↑ ↑ ↓ ↓ ← → ← → B A on a keyboard; on touch screens swipe the arrows, then tap twice
const CAIPI_X = 0.33;
let caipirinha = null, caipT = -1, caipWiggle = -1;
const KONAMI = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'];
let konamiPos = 0;
function konamiStep(k) {
  konamiPos = k === KONAMI[konamiPos] ? konamiPos + 1 : k === KONAMI[0] ? 1 : 0;
  if (konamiPos === KONAMI.length) { konamiPos = 0; serveCaipirinha(); }
}
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', b: 'b', B: 'b', a: 'a', A: 'a' };
addEventListener('keydown', (e) => { if (KEYMAP[e.key]) konamiStep(KEYMAP[e.key]); else if (!['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) konamiPos = 0; });
let touch0 = null;
addEventListener('touchstart', (e) => { const t = e.touches[0]; touch0 = { x: t.clientX, y: t.clientY }; }, { passive: true });
addEventListener('touchend', (e) => {
  if (!touch0) return;
  const t = e.changedTouches[0], dx = t.clientX - touch0.x, dy = t.clientY - touch0.y; touch0 = null;
  if (Math.hypot(dx, dy) < 30) { if (konamiPos >= 8) konamiStep(konamiPos === 8 ? 'b' : 'a'); return; }
  konamiStep(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
}, { passive: true });
function serveCaipirinha() {
  if (!world) return;
  audio.play('caipirinha');
  if (caipT < 0) caipT = 0; else caipWiggle = 0; // already served: give it a little clink
}
function animateCaipirinha(dt) {
  let busy = false;
  if (caipT >= 0 && caipT < 1) {
    caipT = Math.min(1, caipT + dt / 0.9);
    const k = caipT, c1 = 1.70158, c3 = c1 + 1;
    const back = 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); // ease-out-back: overshoot then settle
    caipirinha.scale.setScalar(Math.max(1e-4, back));
    caipirinha.position.y = 0.09 * Math.pow(1 - Math.min(1, k * 1.6), 2);
    caipirinha.rotation.y = (1 - k) * 1.8;
    busy = true;
  }
  if (caipWiggle >= 0) {
    caipWiggle += dt;
    caipirinha.rotation.z = Math.sin(caipWiggle * 28) * 0.05 * Math.exp(-caipWiggle * 5);
    if (caipWiggle > 1) { caipWiggle = -1; caipirinha.rotation.z = 0; }
    busy = true;
  }
  return busy;
}

// ---------------- labels ----------------
function updateLabels() {
  const v = new THREE.Vector3();
  for (const item of world.table.items) {
    const el = ui.labels[item.userData.section];
    if (!el) continue;
    item.getWorldPosition(v); v.y += 0.1; v.z -= 0.05;
    v.project(camera);
    const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }
}

// ---------------- quality governor ----------------
function setRatio(pr) {
  renderer.setPixelRatio(pr);
  composer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  needsRender = true;
}
const governor = createGovernor({
  tier: Q,
  getRatio: () => renderer.getPixelRatio(),
  setRatio,
  levers: [
    () => { Q.bokeh = false; bokeh.enabled = false; },
    () => { Q.shadowEvery = Infinity; },
    () => { bloom.enabled = false; },
  ],
});

// ---------------- loop ----------------
const clock = new THREE.Clock();
let frameNo = 0, needsRender = true, openSince = -1;
function animate(now) {
  requestAnimationFrame(animate);
  const raw = clock.getDelta();
  const dt = Math.min(raw, 0.05);
  const time = clock.elapsedTime;
  if (!FREEZE) state.t += dt * (state.skipping ? 6 : 1);
  if (state.t >= TOTAL) state.skipping = false;
  updateCamera(dt);

  world.sky.material.uniforms.uTime.value = time;
  world.water.material.uniforms.uTime.value = time;
  for (const p of world.veg.palms) {
    const c = p.userData.crown; const s = p.userData.seed;
    c.rotation.z = Math.sin(time * 0.7 + s) * 0.035;
    c.rotation.x = Math.sin(time * 0.53 + s * 2) * 0.025;
  }
  // candle flicker
  const L = world.table.lights;
  const f = 0.85 + Math.sin(time * 13) * 0.06 + Math.sin(time * 23.7) * 0.05 + Math.random() * 0.05;
  L.candle.intensity = 0.1 * f; L.flame.scale.set(0.045 * (0.9 + f * 0.1), 0.075 * f, 1);
  // hover / focus animation for items
  let moving = state.t > TL.hold + TL.walk && !state.seated; // the chair slides in while sitting down
  if (animateCaipirinha(dt)) { moving = true; needsRender = true; }
  for (const item of world.table.items) {
    const target = item === state.focusItem && ui.isOpen() ? 0.06 : item.userData.hover ? 0.018 : 0;
    const tilt = item === state.focusItem && ui.isOpen() ? 0.25 : 0;
    if (Math.abs(target - item.position.y) > 1e-4 || Math.abs(tilt - item.rotation.x) > 1e-4) moving = true;
    item.position.y += (target - item.position.y) * Math.min(1, dt * 8);
    item.rotation.x += (tilt - item.rotation.x) * Math.min(1, dt * 6);
  }
  // while a section is open the scene sits behind a blurred backdrop: stop drawing once the item has settled
  if (ui.isOpen()) { if (openSince < 0) openSince = time; } else openSince = -1;
  const paused = openSince >= 0 && time - openSince > 0.9 && !moving;
  if (paused && !needsRender) return;
  if (bokeh.enabled) {
    const fd = camera.position.distanceTo(HERO_W);
    bokeh.uniforms.focus.value = fd;
    // fade the depth of field in instead of popping it on
    bokeh.uniforms.maxblur.value = 0.006 * THREE.MathUtils.smoothstep(state.seatT || 0, 0, 1.4);
  }
  if (state.seated) updateLabels();
  frameNo++;
  if (moving || frameNo % Q.shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
  composer.render();
  needsRender = false;
  if (!paused && !FREEZE) governor.sample(raw * 1000, now ?? performance.now());
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  updateSeat();
  if (world) compactTable(state.seatK);
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  needsRender = true;
});

(async () => {
  world = await build();
  // built up front (tiny) so its shaders compile with the rest and the reveal doesn't hitch
  caipirinha = createCaipirinha();
  caipirinha.position.set(CAIPI_X, 0, 0.35);
  caipirinha.scale.setScalar(1e-4);
  world.table.root.add(caipirinha);
  compactTable(state.seatK);
  ui = initUI({
    onSkip: () => { if (!state.seated) state.skipping = true; },
    onReplay: () => { state.t = 0; state.seated = false; bokeh.enabled = false; ui.onReplay(); },
    onOpen: (s) => openItem(s),
    onClose: () => { state.focusItem = null; },
    audio,
  });
  setProgress(1);
  updateCamera(0);
  renderer.compile(scene, camera);
  composer.render();
  await frame();
  loaderEl.classList.add('done');
  ui.onStart();
  clock.start();
  window.__ready = true;
  if (DEV) window.__debug = { serveCaipirinha, updateCamera, camera, state, bokeh, bloom, composer, renderer, scene, world, Q, tierInfo };
  if (DEV) console.info('quality', tierInfo, Q);
  animate();
})();
