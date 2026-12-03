import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';
import { groundY } from './environment.js';

export const DECK_Y = 0.3;
// Everything below is built in a local "floor plan" frame:
//   +X = towards the sea (right side of the plan), +Z = towards the calçadão (bottom of the plan).
// The group is rotated so local +X points to world -Z, where the ocean is.
export const REST_ROT = Math.PI / 2;
export const REST_POS = new THREE.Vector3(0, 0, -5.0);
const _Y = new THREE.Vector3(0, 1, 0);
export function toWorld(v) { return v.clone().applyAxisAngle(_Y, REST_ROT).add(REST_POS); }

// hero table: plan position (1080, 550), next to the deck, facing the sea
export const HERO = { x: 5.32, z: 0.98, rot: -1.15, w: 1.4, d: 1.0, top: DECK_Y + 0.76 };
// point in the hero-table frame -> local frame
export function heroLocal(ox, oy, oz) {
  const c = Math.cos(HERO.rot), s = Math.sin(HERO.rot);
  return new THREE.Vector3(HERO.x + ox * c + oz * s, oy, HERO.z - ox * s + oz * c);
}
const ROOF = { x0: -8.9, x1: 7.35, z0: -6.6, z1: 5.85 };

export function roofH(x, z) {
  return 3.95 + 0.4 * Math.sin(((x - ROOF.x0) / (ROOF.x1 - ROOF.x0)) * Math.PI * 1.5 - 0.3) + z * 0.01;
}

const M = {}; // shared materials
function initMaterials() {
  M.deckOut = new THREE.MeshStandardMaterial({ map: T.woodTexture({ planks: 8, base: [150, 104, 70], vary: 0.18, vertical: false, seed: 4, repeat: [2, 8] }), roughness: 0.75 });
  M.deck = new THREE.MeshStandardMaterial({ map: T.woodTexture({ planks: 8, base: [176, 122, 78], vary: 0.2, vertical: true, seed: 2, repeat: [14, 5] }), roughness: 0.62 });
  M.roofWood = new THREE.MeshStandardMaterial({ map: T.woodTexture({ planks: 10, base: [196, 146, 98], vary: 0.12, grain: 0.6, seed: 5, repeat: [2, 18], gapDark: 0.4 }), roughness: 0.8, side: THREE.BackSide });
  M.roofTop = new THREE.MeshStandardMaterial({ color: 0x6d5a4a, roughness: 0.9 });
  M.beam = new THREE.MeshStandardMaterial({ map: T.woodTexture({ planks: 2, base: [140, 88, 48], seed: 7, repeat: [3, 1], joints: false }), roughness: 0.7 });
  M.post = M.beam;
  M.stucco = new THREE.MeshStandardMaterial({ map: T.noiseTexture({ base: [232, 220, 198], amp: 10, scale: 6, fine: 16, seed: 3, blotch: 14, repeat: [0.35, 0.35] }), roughness: 0.95 });
  M.stone = new THREE.MeshStandardMaterial({ map: T.stoneTexture({ repeat: [1, 1] }), roughness: 0.95 });
  M.tableWood = new THREE.MeshStandardMaterial({ map: T.woodTexture({ w: 1024, h: 1024, planks: 5, base: [178, 118, 62], vary: 0.07, grain: 0.45, seed: 13, joints: false, gapDark: 0.55 }), roughness: 0.32, metalness: 0 });
  M.chairWood = new THREE.MeshStandardMaterial({ color: 0x9a6a3e, roughness: 0.55 });
  M.rattan = new THREE.MeshStandardMaterial({ map: T.rattanTexture({ repeat: [3, 2] }), roughness: 0.8, side: THREE.DoubleSide });
  M.cushion = new THREE.MeshStandardMaterial({ map: T.fabricTexture(), color: 0xf3ece0, roughness: 0.95 });
  M.plate = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.25 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, envMapIntensity: 1.5, depthWrite: false });
  M.metal = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 1, roughness: 0.25 });
  M.placemat = new THREE.MeshStandardMaterial({ map: T.placematTexture(), transparent: true, alphaTest: 0.2, roughness: 0.9 });
  M.azulejo = new THREE.MeshStandardMaterial({ map: T.azulejoTexture({ repeat: [30, 6] }), roughness: 0.3 });
  M.azulejoSplash = new THREE.MeshStandardMaterial({ map: T.azulejoTexture({ repeat: [30, 2.6] }), roughness: 0.3 });
  M.barTop = new THREE.MeshStandardMaterial({ map: T.woodTexture({ w: 512, h: 512, planks: 2, base: [150, 92, 50], vary: 0.05, grain: 0.5, seed: 21, joints: false, repeat: [1, 6] }), roughness: 0.45 });
  M.rope = new THREE.MeshStandardMaterial({ color: 0xc9b089, roughness: 1 });
  M.fabric = new THREE.MeshStandardMaterial({ map: T.fabricTexture(), color: 0xfff6e6, roughness: 0.9, side: THREE.DoubleSide });
  M.terracotta = new THREE.MeshStandardMaterial({ map: T.noiseTexture({ w: 256, h: 256, base: [196, 120, 76], amp: 10, fine: 18, seed: 44 }), roughness: 0.9 });
  M.banana = new THREE.MeshStandardMaterial({ map: T.broadLeafTexture({ kind: 'banana' }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.65 });
  M.banana2 = new THREE.MeshStandardMaterial({ map: T.broadLeafTexture({ kind: 'banana', seed: 9 }), color: 0xc8e6a0, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 });
  M.stem = new THREE.MeshStandardMaterial({ color: 0x5f7d32, roughness: 0.8 });
  M.palmLeaf = new THREE.MeshStandardMaterial({ map: T.frondTexture(7), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 });
  M.heart = new THREE.MeshStandardMaterial({ map: T.broadLeafTexture({ kind: 'heart' }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
  M.heliconia = new THREE.MeshStandardMaterial({ map: T.heliconiaTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.8 });
  M.lampShade = new THREE.MeshStandardMaterial({
    map: T.rattanTexture({ alpha: true, cell: 24, color: [214, 166, 104] }), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8,
    emissive: 0xffa045, emissiveIntensity: 0.55,
  });
  M.lampShade.emissiveMap = M.lampShade.map;
  M.bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.75, 0.42).multiplyScalar(12) });
  M.cord = new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.8 });
  M.strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.7, 0.38).multiplyScalar(5) });
  M.barBack = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.6, emissive: 0xff9a40, emissiveIntensity: 0.18 });
}

function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---------------- furniture ----------------
let G = null;
function initGeos() {
  G = {};
  G.leg = new THREE.CylinderGeometry(0.018, 0.014, 0.46, 8); G.leg.translate(0, 0.23, 0);
  G.backPost = new THREE.CylinderGeometry(0.017, 0.017, 0.5, 8); G.backPost.translate(0, 0.25, 0);
  G.seatFrame = new THREE.BoxGeometry(0.46, 0.04, 0.44);
  G.cushion = new RoundedBoxGeometry(0.44, 0.07, 0.42, 3, 0.03);
  G.back = new THREE.CylinderGeometry(0.6, 0.6, 0.3, 12, 1, true, -0.33, 0.66);
  G.backRail = new RoundedBoxGeometry(0.43, 0.032, 0.028, 2, 0.008);
  const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  G.plate = lathe([[0, 0], [0.09, 0.002], [0.1, 0.008], [0.13, 0.016], [0.135, 0.02], [0.128, 0.018], [0.095, 0.01], [0, 0.008]], 32);
  G.glass = lathe([[0, 0], [0.035, 0.002], [0.036, 0.006], [0.006, 0.012], [0.005, 0.1], [0.02, 0.11], [0.04, 0.15], [0.038, 0.2], [0.036, 0.205]], 20);
  G.tumbler = lathe([[0, 0], [0.033, 0], [0.036, 0.12], [0.034, 0.12], [0.031, 0.004], [0, 0.004]], 20);
  G.vase = lathe([[0, 0], [0.05, 0], [0.055, 0.04], [0.05, 0.14], [0.035, 0.2], [0.04, 0.22]], 20);
  G.placemat = new THREE.CircleGeometry(0.19, 40); G.placemat.rotateX(-Math.PI / 2);
  G.knife = new THREE.BoxGeometry(0.012, 0.003, 0.2);
  G.napkin = new THREE.BoxGeometry(0.07, 0.008, 0.18);
  G.heliconia = new THREE.PlaneGeometry(0.28, 0.56); G.heliconia.translate(0, 0.28, 0);
  G.bottle = lathe([[0, 0], [0.04, 0], [0.041, 0.2], [0.035, 0.23], [0.014, 0.27], [0.013, 0.33], [0.015, 0.335], [0, 0.335]], 14);
  G.bottleShort = lathe([[0, 0], [0.045, 0], [0.046, 0.14], [0.03, 0.17], [0.016, 0.19], [0.016, 0.24], [0, 0.24]], 14);
  G.shade = lathe([[0.03, 0.0], [0.1, -0.02], [0.22, -0.09], [0.32, -0.2], [0.39, -0.34], [0.42, -0.46], [0.425, -0.5]], 32);
  G.shadeSmall = lathe([[0.03, 0.0], [0.08, -0.02], [0.17, -0.1], [0.23, -0.24], [0.26, -0.4], [0.27, -0.44]], 28);
  G.pot = lathe([[0, 0], [0.22, 0], [0.3, 0.12], [0.33, 0.35], [0.32, 0.5], [0.35, 0.52], [0.35, 0.56], [0.3, 0.56], [0.28, 0.5], [0, 0.5]], 24);
}

export function createChair() {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) {
    const l = mesh(G.leg, M.chairWood); l.position.set(x, 0, z); l.rotation.x = z * 0.25; l.rotation.z = -x * 0.2; g.add(l);
  }
  const sf = mesh(G.seatFrame, M.chairWood); sf.position.y = 0.46; g.add(sf);
  const cu = mesh(G.cushion, M.cushion); cu.position.y = 0.515; g.add(cu);
  // backrest: posts + top/bottom rails with the rattan panel framed between them
  const bk = new THREE.Group(); bk.position.set(0, 0.46, 0.2); bk.rotation.x = 0.12;
  for (const x of [-0.2, 0.2]) { const bp = mesh(G.backPost, M.chairWood); bp.position.x = x; bk.add(bp); }
  for (const y of [0.49, 0.16]) { const rail = mesh(G.backRail, M.chairWood); rail.position.y = y; bk.add(rail); }
  const back = mesh(G.back, M.rattan); back.position.set(0, 0.325, -0.6); bk.add(back);
  g.add(bk);
  return g;
}

export function createTable(w = 1.2, d = 0.8) {
  const g = new THREE.Group();
  const top = mesh(new RoundedBoxGeometry(w, 0.05, d, 2, 0.012), M.tableWood);
  top.position.y = 0.735; g.add(top);
  const apron = mesh(new THREE.BoxGeometry(w - 0.16, 0.08, d - 0.16), M.chairWood); apron.position.y = 0.67; g.add(apron);
  const lg = new THREE.BoxGeometry(0.06, 0.71, 0.06); lg.translate(0, 0.355, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = mesh(lg, M.chairWood); l.position.set(sx * (w / 2 - 0.09), 0, sz * (d / 2 - 0.09)); g.add(l); }
  return g;
}

function placeSetting(fork = true) {
  const g = new THREE.Group();
  const pm = mesh(G.placemat, M.placemat, { cast: false }); pm.position.y = 0.002; g.add(pm);
  const p = mesh(G.plate, M.plate); p.position.y = 0.004; g.add(p);
  const p2 = mesh(G.plate, M.plate); p2.scale.setScalar(0.72); p2.position.y = 0.024; g.add(p2);
  const gl = mesh(G.glass, M.glass, { cast: false }); gl.position.set(0.15, 0, -0.14); g.add(gl);
  const k = mesh(G.knife, M.metal, { cast: false }); k.position.set(0.17, 0.004, 0); g.add(k);
  if (fork) { const f = mesh(G.knife, M.metal, { cast: false }); f.position.set(-0.17, 0.004, 0); g.add(f); }
  return g;
}

export function flowerVase() {
  const g = new THREE.Group();
  const v = mesh(G.vase, M.glass, { cast: false }); g.add(v);
  for (let i = 0; i < 2; i++) { const p = mesh(G.heliconia, M.heliconia); p.position.y = 0.05; p.rotation.y = i * Math.PI / 2 + 0.3; g.add(p); }
  return g;
}

function smallTableSet(x, z, rot = 0) {
  const g = new THREE.Group();
  g.add(createTable(0.75, 0.75));
  for (const sz of [-1, 1]) {
    const c = createChair();
    c.position.set(0, 0, sz * 0.58);
    c.rotation.y = (sz > 0 ? 0 : Math.PI) + Math.sin(x * 7 + z * 3 + sz) * 0.12;
    g.add(c);
    const st = placeSetting(false);
    st.position.set(0, 0.76, sz * 0.17);
    st.rotation.y = sz > 0 ? 0 : Math.PI;
    st.scale.setScalar(0.85);
    g.add(st);
  }
  const fv = flowerVase(); fv.position.set(0.22, 0.76, 0); fv.scale.setScalar(0.8); g.add(fv);
  g.position.set(x, DECK_Y, z);
  g.rotation.y = rot;
  return g;
}

// slender areca palm in a pot
function arecaPlant(scale = 1, seed = 1) {
  const r = T.rng(seed + 40);
  const g = new THREE.Group();
  const pot = mesh(G.pot, M.terracotta); pot.scale.set(0.9, 1.2, 0.9); g.add(pot);
  const stemM = new THREE.MeshStandardMaterial({ color: 0x6f7a35, roughness: 0.8 });
  const lg = bentLeafGeo(0.5, 1.6, 0.9);
  for (let i = 0; i < 7; i++) {
    const h = 0.9 + r() * 0.9;
    const stem = mesh(new THREE.CylinderGeometry(0.015, 0.025, h, 5), stemM);
    const a = r() * Math.PI * 2, lean = 0.1 + r() * 0.25;
    const piv = new THREE.Group(); piv.position.y = 0.55; piv.rotation.set(Math.cos(a) * lean, 0, Math.sin(a) * lean);
    stem.position.y = h / 2; piv.add(stem);
    for (let j = 0; j < 3; j++) {
      const leaf = mesh(lg, M.palmLeaf);
      const lp = new THREE.Group(); lp.position.y = h - 0.05; lp.rotation.y = a + (j - 1) * 0.9 + r() * 0.3;
      leaf.rotation.x = 0.5 + r() * 0.4; leaf.scale.setScalar(0.7 + r() * 0.3);
      lp.add(leaf); piv.add(lp);
    }
    g.add(piv);
  }
  g.scale.setScalar(scale);
  return g;
}

function planterBox(len, rot = 0, seed = 1) {
  const g = new THREE.Group();
  const box = mesh(new THREE.BoxGeometry(len, 0.42, 0.42), M.beam); box.position.y = 0.21; g.add(box);
  const soil = mesh(new THREE.BoxGeometry(len - 0.06, 0.02, 0.36), M.dark); soil.position.y = 0.42; g.add(soil);
  const r = T.rng(seed);
  for (let x = -len / 2 + 0.3; x < len / 2 - 0.1; x += 0.5) {
    const b = bush(0.55 + r() * 0.2, Math.floor(seed * 13 + x * 10)); b.position.set(x, 0.4, (r() - 0.5) * 0.1); g.add(b);
    if (r() < 0.45) { const h = mesh(G.heliconia, M.heliconia); h.position.set(x + 0.15, 0.4, 0); h.rotation.y = r() * 3; h.scale.setScalar(1.6); g.add(h); }
  }
  g.rotation.y = rot;
  return g;
}

function tableSet(x, z, rot = 0) {
  const g = new THREE.Group();
  g.add(createTable());
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const c = createChair();
    c.position.set(sx * 0.3, 0, sz * 0.62);
    c.rotation.y = sz > 0 ? 0 : Math.PI;
    c.rotation.y += (Math.sin(x * 3 + z * 5 + sx) * 0.08);
    g.add(c);
    const s = placeSetting();
    s.position.set(sx * 0.3, 0.76, sz * 0.2);
    s.rotation.y = sz > 0 ? 0 : Math.PI;
    g.add(s);
  }
  const fv = flowerVase(); fv.position.set(0, 0.76, 0); g.add(fv);
  g.position.set(x, DECK_Y, z);
  g.rotation.y = rot;
  return g;
}

// ---------------- plants ----------------
function bentLeafGeo(w, l, bend = 0.5, seg = 8) {
  const g = new THREE.PlaneGeometry(w, l, 4, seg);
  g.translate(0, l / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i);
    const t = y / l;
    p.setZ(i, t * t * l * bend - Math.abs(x) * 0.35 + Math.sin(t * 9 + x * 20) * 0.006);
    p.setY(i, y * (1 - t * bend * 0.3));
  }
  g.computeVertexNormals();
  return g;
}

export function pottedPlant(scale = 1, seed = 1) {
  const r = T.rng(seed);
  const g = new THREE.Group();
  const pot = mesh(G.pot, M.terracotta); g.add(pot);
  const soil = mesh(new THREE.CircleGeometry(0.3, 16).rotateX(-Math.PI / 2), M.dark); soil.position.y = 0.5; g.add(soil);
  if (!G.leafA) { G.leafA = bentLeafGeo(0.36, 1.0, 0.75, 10); G.leafB = bentLeafGeo(0.3, 0.8, 0.35, 10); G.stem = new THREE.CylinderGeometry(0.008, 0.013, 1, 5); G.stem.translate(0, 0.5, 0); }
  const n = 14;
  for (let i = 0; i < n; i++) {
    const inner = i < 5;
    const pv = new THREE.Group();
    pv.position.set((r() - 0.5) * 0.12, 0.48, (r() - 0.5) * 0.12);
    pv.rotation.y = (i / n) * Math.PI * 2 * 2.3 + r() * 0.5;
    const tilt = inner ? 0.1 + r() * 0.25 : 0.45 + r() * 0.5;
    const len = inner ? 0.35 + r() * 0.25 : 0.25 + r() * 0.3;
    const st = mesh(G.stem, M.stem); st.scale.set(1, len, 1); st.rotation.x = tilt; pv.add(st);
    const l = mesh(inner ? G.leafB : G.leafA, r() < 0.5 ? M.banana : M.banana2);
    l.position.set(0, Math.cos(tilt) * len, Math.sin(tilt) * len);
    l.rotation.x = tilt + (inner ? 0.1 : 0.25);
    l.rotation.y = (r() - 0.5) * 0.4;
    l.scale.setScalar(inner ? 0.75 + r() * 0.3 : 0.8 + r() * 0.45);
    pv.add(l); g.add(pv);
  }
  g.scale.setScalar(scale);
  return g;
}

function bush(scale = 1, seed = 1) {
  const r = T.rng(seed);
  const g = new THREE.Group();
  const lg = bentLeafGeo(0.35, 0.9, 0.6);
  for (let i = 0; i < 12; i++) {
    const pv = new THREE.Group();
    pv.rotation.y = r() * Math.PI * 2;
    pv.position.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5);
    const l = mesh(lg, r() < 0.5 ? M.banana : M.heart);
    l.rotation.x = 0.3 + r() * 0.8;
    l.scale.setScalar(0.6 + r() * 0.6);
    pv.add(l); g.add(pv);
  }
  g.scale.setScalar(scale);
  return g;
}

// cascading pothos (instanced leaves)
function hangingPlants(spots) {
  const leaf = new THREE.PlaneGeometry(0.11, 0.11);
  const count = spots.length * 220;
  const inst = new THREE.InstancedMesh(leaf, M.heart, count);
  const r = T.rng(17);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  let k = 0;
  const g = new THREE.Group();
  for (const [x, y, z, len] of spots) {
    const pot = mesh(G.pot, M.terracotta); pot.scale.setScalar(0.4); pot.position.set(x, y - 0.25, z); g.add(pot);
    const vines = 9;
    for (let v = 0; v < vines; v++) {
      const a = r() * Math.PI * 2, rad = 0.06 + r() * 0.1;
      const L = len * (0.4 + r() * 0.7);
      const per = Math.floor(220 / vines);
      for (let j = 0; j < per && k < count; j++) {
        const t = j / per;
        const out = rad + t * 0.25 + Math.sin(t * 6 + v) * 0.05;
        p.set(x + Math.cos(a) * out, y - 0.05 - t * L, z + Math.sin(a) * out);
        e.set(r() * 1.2 - 0.6 + 0.5, a + r(), r() - 0.5);
        q.setFromEuler(e);
        const sc = 0.7 + r() * 0.6; s.set(sc, sc, sc);
        m.compose(p, q, s);
        inst.setMatrixAt(k, m);
        col.setHSL(0.26 + r() * 0.05, 0.55, 0.4 + r() * 0.2);
        inst.setColorAt(k, col);
        k++;
      }
    }
  }
  inst.count = k;
  inst.castShadow = true;
  g.add(inst);
  return g;
}

// ---------------- lamps ----------------
function pendant(x, z, drop, small = false, lights = []) {
  const g = new THREE.Group();
  const top = roofH(x, z) - 0.05;
  const y = top - drop;
  const cord = mesh(new THREE.CylinderGeometry(0.006, 0.006, drop, 5), M.cord, { cast: false });
  cord.position.set(x, top - drop / 2, z); g.add(cord);
  const shade = mesh(small ? G.shadeSmall : G.shade, M.lampShade, { cast: false, receive: false });
  shade.position.set(x, y, z); g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(small ? 0.045 : 0.06, 12, 8), M.bulb);
  bulb.position.set(x, y - (small ? 0.2 : 0.26), z); g.add(bulb);
  lights.push(new THREE.Vector3(x, y - 0.3, z));
  return g;
}

// ---------------- building ----------------
function wallShape(points) {
  const s = new THREE.Shape();
  points.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  return s;
}
function box(root, mat, x0, x1, y0, y1, z0, z1, opts) {
  const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, opts);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  root.add(m);
  return m;
}

function building(root) {
  const H = 3.45;
  box(root, M.stucco, -8.6, -3.78, 0, H, -6.4, -1.8);   // kitchen
  box(root, M.stucco, -8.6, -4.9, 0, H, -1.8, 5.15);    // storage + restrooms
  box(root, M.stucco, -3.78, 1.5, 0, H, -6.4, -6.1);    // bar back wall
  // street facade with the sign (top follows the wavy roof)
  const fp = [[-8.6, 0], [-1.6, 0]];
  for (let i = 0; i <= 20; i++) { const x = -1.6 + ((-8.6 + 1.6) * i) / 20; fp.push([x, roofH(x, 5.45) - 0.05]); }
  const front = new THREE.ExtrudeGeometry(wallShape(fp), { depth: 0.3, bevelEnabled: false });
  front.translate(0, 0, 5.15);
  root.add(mesh(front, M.stucco));
  // stone pillar + plinth: same brick size on every face (8 courses = 1.35 m), plinth is 3 courses tall
  const COURSE = 1.35 / 8;
  stoneBox(root, -2.75, -1.58, 0, COURSE * 8, 5.1, 5.53);
  stoneBox(root, -8.6, -2.75, 0, COURSE * 3, 5.42, 5.53);
}

// box whose UVs are in metres, so the stone texture keeps its real brick size whatever the box size
const STONE_TILE = [1.17, 1.35]; // the texture covers 1.17 m × 1.35 m (8 courses)
function stoneBox(root, x0, x1, y0, y1, z0, z1) {
  const m = box(root, M.stone, x0, x1, y0, y1, z0, z1);
  const g = m.geometry, uv = g.attributes.uv, w = x1 - x0, h = y1 - y0, d = z1 - z0;
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 vertices each); size of each face in (u, v)
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, uv.getX(k) * faces[f][0] / STONE_TILE[0], uv.getY(k) * faces[f][1] / STONE_TILE[1]);
  }
  uv.needsUpdate = true;
  return m;
}

function signPlane(tex, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, depthWrite: false }));
  m.renderOrder = 2;
  m.receiveShadow = true;
  return m;
}

function sconce(root, pos, normal, glowTex, lights) {
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.5 }));
  g.add(body);
  const gm = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffc98a });
  const up = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.1), gm); up.position.set(0, 0.45, -0.06); g.add(up);
  const dn = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), gm); dn.position.set(0, -0.38, -0.06); g.add(dn);
  g.position.copy(pos).addScaledVector(normal, 0.08);
  g.lookAt(g.position.clone().add(normal));
  root.add(g);
  lights?.push(pos.clone().addScaledVector(normal, 0.4));
}

function stool(root, x, z) {
  const st = new THREE.Group();
  const seat = mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.06, 20), M.rattan); seat.position.y = 0.75; st.add(seat);
  const leg = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.75, 8), M.chairWood); leg.position.y = 0.375; st.add(leg);
  const ring = mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 20).rotateX(Math.PI / 2), M.chairWood); ring.position.y = 0.3; st.add(ring);
  st.position.set(x, DECK_Y, z); root.add(st);
}

// U-shaped bar (plan: centre-top), bartender area inside, bottles on the back wall
function bar(root, lights) {
  const Y = DECK_Y, wallZ = -6.1;
  // right arm (runs along Z), faces the dining room (+X)
  const rx = -0.51, rz0 = -4.6, rz1 = -0.64, rL = rz1 - rz0;
  box(root, M.chairWood, rx - 0.31, rx + 0.31, Y, Y + 1.02, rz0, rz1);
  const f1 = mesh(new THREE.PlaneGeometry(rL, 0.92), M.azulejoR); f1.rotation.y = Math.PI / 2; f1.position.set(rx + 0.312, Y + 0.5, (rz0 + rz1) / 2); root.add(f1);
  const t1 = mesh(new RoundedBoxGeometry(0.8, 0.06, rL + 0.1, 2, 0.015), M.barTop); t1.position.set(rx + 0.07, Y + 1.05, (rz0 + rz1) / 2); root.add(t1);
  // bottom arm (runs along X), faces +Z
  const bz = -0.95, bx0 = -2.85, bx1 = rx - 0.31, bL = bx1 - bx0;
  box(root, M.chairWood, bx0, bx1, Y, Y + 1.02, bz - 0.31, bz + 0.31);
  const f2 = mesh(new THREE.PlaneGeometry(bL, 0.92), M.azulejoB); f2.position.set((bx0 + bx1) / 2, Y + 0.5, bz + 0.312); root.add(f2);
  const t2 = mesh(new RoundedBoxGeometry(bL + 0.1, 0.06, 0.8, 2, 0.015), M.barTop); t2.position.set((bx0 + bx1) / 2 - 0.05, Y + 1.05, bz + 0.07); root.add(t2);
  // back bar: cabinet, tiles, backlit shelves full of bottles
  const sx0 = -2.75, sx1 = -0.45, L = sx1 - sx0, xc = (sx0 + sx1) / 2;
  box(root, M.chairWood, sx0, sx1, Y, Y + 0.9, wallZ, wallZ + 0.42);
  const bt = mesh(new RoundedBoxGeometry(L + 0.04, 0.04, 0.46, 2, 0.01), M.tableWood); bt.position.set(xc, Y + 0.92, wallZ + 0.23); root.add(bt);
  const splash = mesh(new THREE.PlaneGeometry(L, 0.4), M.azulejoSplash); splash.position.set(xc, Y + 1.15, wallZ + 0.01); root.add(splash);
  box(root, M.barBack, sx0, sx1, Y + 1.35, Y + 3.05, wallZ, wallZ + 0.04);
  box(root, M.dark, bx0 + 0.1, bx1 - 0.1, Y, Y + 0.012, wallZ + 0.5, bz - 0.4, { cast: false });
  const bottleMats = [
    new THREE.MeshPhysicalMaterial({ color: 0x2f5a22, roughness: 0.12, transparent: true, opacity: 0.85 }),
    new THREE.MeshPhysicalMaterial({ color: 0x8a4a12, roughness: 0.12, transparent: true, opacity: 0.85 }),
    new THREE.MeshPhysicalMaterial({ color: 0xc9a05a, roughness: 0.08, transparent: true, opacity: 0.8, emissive: 0x402008 }),
    new THREE.MeshPhysicalMaterial({ color: 0x3a1418, roughness: 0.15, transparent: true, opacity: 0.9 }),
  ];
  const r = T.rng(5);
  const insts = bottleMats.map((m, i) => new THREE.InstancedMesh(i % 2 ? G.bottleShort : G.bottle, m, 160));
  const counts = [0, 0, 0, 0];
  const mm = new THREE.Matrix4();
  [1.42, 1.8, 2.18, 2.56].forEach((h) => {
    box(root, M.beam, sx0, sx1, Y + h - 0.035, Y + h, wallZ, wallZ + 0.3);
    const st = new THREE.Mesh(new THREE.BoxGeometry(L, 0.012, 0.02), M.strip); st.position.set(xc, Y + h - 0.045, wallZ + 0.27); root.add(st);
    for (let xx = sx0 + 0.07; xx < sx1 - 0.06; xx += 0.065 + r() * 0.035) {
      const k = Math.floor(r() * 4);
      mm.makeTranslation(xx, Y + h, wallZ + 0.12 + r() * 0.08);
      if (counts[k] < 160) insts[k].setMatrixAt(counts[k]++, mm);
    }
  });
  insts.forEach((im, i) => { im.count = counts[i]; root.add(im); });
  box(root, M.beam, sx0 - 0.05, sx1 + 0.05, Y + 3.05, Y + 3.13, wallZ, wallZ + 0.34);
  for (let xx = sx0 + 0.3; xx < sx1; xx += 0.9) { const p = pottedPlant(0.3, Math.floor(xx * 10 + 99)); p.position.set(xx, Y + 3.13, wallZ + 0.18); root.add(p); }
  lights.push(new THREE.Vector3(-1.6, Y + 2.3, -3.6));
  // counter dressing
  const cy = Y + 1.08;
  for (let zz = rz0 + 0.9; zz < rz1 - 0.3; zz += 0.5 + r() * 0.3) { const t = mesh(r() < 0.5 ? G.tumbler : G.glass, M.glass, { cast: false }); t.position.set(rx + 0.12, cy, zz); root.add(t); }
  for (let xx = bx0 + 0.3; xx < bx1 - 0.2; xx += 0.55) { const t = mesh(G.glass, M.glass, { cast: false }); t.position.set(xx, cy, bz + 0.15); root.add(t); }
  const cm = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.9, roughness: 0.3 });
  const machine = mesh(new RoundedBoxGeometry(0.42, 0.4, 0.55, 2, 0.03), cm); machine.position.set(rx - 0.05, cy + 0.2, rz0 + 0.45); root.add(machine);
  const bowl = mesh(new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.chairWood); bowl.position.set(bx0 + 0.5, cy + 0.12, bz); root.add(bowl);
  const fruitM = [new THREE.MeshStandardMaterial({ color: 0xff8a1a, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0x7fbf2a, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.5 })];
  for (let i = 0; i < 9; i++) { const f = mesh(new THREE.SphereGeometry(0.045, 10, 8), fruitM[i % 3]); f.position.set(bx0 + 0.5 + (r() - 0.5) * 0.16, cy + 0.06 + r() * 0.06, bz + (r() - 0.5) * 0.16); root.add(f); }
  const shaker = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 14), cm); shaker.position.set(rx + 0.1, cy + 0.1, -1.6); root.add(shaker);
  // stools on both sides of the U
  for (const z of [-4.0, -3.2, -2.4, -1.6]) stool(root, rx + 0.72, z);
  for (const x of [-2.45, -1.65]) stool(root, x, bz + 0.72);
  // planter column with tall plants on the left of the bar (plan)
  const pb = planterBox(5.0, Math.PI / 2, 77); pb.position.set(-3.35, DECK_Y, -3.55); root.add(pb);
  [[-3.35, -5.4], [-3.35, -3.4], [-3.35, -1.4]].forEach(([x, z], i) => { const a = arecaPlant(0.95, 60 + i); a.position.set(x, DECK_Y + 0.2, z); root.add(a); });
}

// ---------------- roof ----------------
function roof(root) {
  const { x0, x1, z0, z1 } = ROOF;
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 60, 20);
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, roofH(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const top = mesh(geo, M.roofTop); top.position.y = 0.1; root.add(top);
  const under = mesh(geo.clone(), M.roofWood); root.add(under);
  const ribbon = (pts, h) => {
    const pos = [], idx = [];
    pts.forEach(([x, z], i) => { const y = roofH(x, z); pos.push(x, y + 0.14, z, x, y - h, z); if (i) { const b = i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uvs = []; pts.forEach((_, i) => uvs.push(i / 6, 1, i / 6, 0));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = mesh(g, M.beam); m.material = M.beam.clone(); m.material.side = THREE.DoubleSide;
    return m;
  };
  const N = 50;
  const front = [], back = [], right = [];
  for (let i = 0; i <= N; i++) { const x = x0 + ((x1 - x0) * i) / N; front.push([x, z1]); back.push([x, z0]); }
  for (let i = 0; i <= 20; i++) right.push([x1, z0 + ((z1 - z0) * i) / 20]);
  root.add(ribbon(front, 0.3), ribbon(back, 0.3), ribbon(right, 0.3));
  for (const bz of [5.45, 2.6, -0.85, -3.5, -6.25]) {
    const pts = []; for (let i = 0; i <= N; i++) pts.push([-3.78 + ((x1 + 3.78) * i) / N, bz]);
    const pos = [], idx = [], uvs = [];
    const w = 0.09, h = 0.22;
    pts.forEach(([x, z], i) => {
      const y = roofH(x, z) - 0.02;
      pos.push(x, y, z - w, x, y - h, z - w, x, y - h, z + w, x, y, z + w);
      uvs.push(i / 8, 0, i / 8, 0.3, i / 8, 0.6, i / 8, 1);
      if (i) { const b = i * 4, a = b - 4; for (let s = 0; s < 3; s++) idx.push(a + s, a + s + 1, b + s, a + s + 1, b + s + 1, b + s); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = mesh(g, M.beam); m.material = M.beam.clone(); m.material.side = THREE.DoubleSide; root.add(m);
  }
  for (let x = -3.2; x < x1; x += 1.1) {
    const a = new THREE.Vector3(x, roofH(x, z1) - 0.03, z1), b = new THREE.Vector3(x, roofH(x, z0) - 0.03, z0);
    const m = mesh(new THREE.BoxGeometry(0.07, 0.1, a.distanceTo(b)), M.beam);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.position.y -= 0.05;
    m.lookAt(b.x, b.y - 0.05, b.z);
    root.add(m);
  }
  const posts = [
    [7.07, -6.25], [7.07, -3.5], [7.07, -1.4], [7.07, 1.2], [7.07, 2.95], [7.07, 5.45],
    [1.5, -6.25], [3.35, -6.25], [5.2, -6.25],
    [-0.3, 5.45], [2.2, 5.45], [4.65, 5.45],
  ];
  for (const [x, z] of posts) {
    const h = roofH(x, z) - 0.15;
    const m = mesh(new THREE.BoxGeometry(0.2, h, 0.2), M.post); m.position.set(x, h / 2, z); root.add(m);
  }
}

// glass balustrade on the back (top of the plan)
function balustrade(root) {
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfefee, roughness: 0.05, transparent: true, opacity: 0.18, envMapIntensity: 1.5, depthWrite: false });
  const xs = [1.5, 3.35, 5.2, 7.07];
  for (let i = 1; i < xs.length; i++) {
    const g = mesh(new THREE.PlaneGeometry(xs[i] - xs[i - 1] - 0.2, 0.95), glass, { cast: false });
    g.position.set((xs[i] + xs[i - 1]) / 2, DECK_Y + 0.55, -6.25); root.add(g);
  }
  box(root, M.beam, 1.5, 7.07, DECK_Y + 1.02, DECK_Y + 1.08, -6.31, -6.19);
}

// rope railing around the outer deck
function railing(root) {
  const runs = [[], [], []];
  for (let z = -6.3; z <= 5.6; z += 1.98) runs[0].push([9.5, z]);
  runs[1].push([7.07, 5.6], [8.3, 5.6], [9.5, 5.6]);
  runs[2].push([7.07, -6.3], [8.3, -6.3], [9.5, -6.3]);
  const pg = new THREE.CylinderGeometry(0.07, 0.08, 1.05, 10); pg.translate(0, 0.525, 0);
  for (const run of runs) {
    run.forEach(([x, z]) => { const m = mesh(pg, M.chairWood); m.position.set(x, DECK_Y, z); root.add(m); });
    for (let i = 1; i < run.length; i++) {
      for (const h of [0.95, 0.55]) {
        const a = new THREE.Vector3(run[i - 1][0], DECK_Y + h, run[i - 1][1]);
        const b = new THREE.Vector3(run[i][0], DECK_Y + h, run[i][1]);
        const mid = a.clone().lerp(b, 0.5); mid.y -= 0.12;
        root.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 10, 0.016, 5), M.rope, { cast: false }));
      }
    }
  }
}

let UMB = null;
function umbrella(root, x, y, z, radius = 1.6) {
  if (!UMB) {
    const N = 12;
    const prof = [[0.0, 0.42], [0.08, 0.41], [0.45, 0.33], [0.9, 0.2], [1.3, 0.06], [1.6, -0.06], [1.62, -0.07]].map(([a, b]) => new THREE.Vector2(a, b));
    const canopy = new THREE.LatheGeometry(prof, N);
    // panels sag slightly between ribs
    const p = canopy.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vz = p.getZ(i), r = Math.hypot(vx, vz);
      const a = Math.atan2(vz, vx);
      const sag = Math.abs(Math.sin((a * N) / 2)) * 0.06 * (r / 1.6);
      p.setY(i, p.getY(i) - sag);
    }
    canopy.computeVertexNormals();
    const val = new THREE.CylinderGeometry(1.6, 1.62, 0.16, N * 2, 1, true);
    const ribs = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rib = new THREE.CylinderGeometry(0.008, 0.008, 1.62, 4);
      rib.rotateZ(Math.PI / 2 - 0.25); rib.translate(0.78, 0.2, 0); rib.rotateY(-a);
      ribs.push(rib);
    }
    const scallop = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = '#f3e7d0'; x.fillRect(0, 0, 512, 40);
      for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(32 + i * 64, 36, 32, 0, Math.PI); x.fill(); }
      x.fillStyle = 'rgba(150,110,60,0.5)'; x.fillRect(0, 6, 512, 3);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(N / 4, 1);
      return t;
    })();
    UMB = {
      canopy, val, ribs: mergeGeometries(ribs.map((r) => r.toNonIndexed())),
      valMat: new THREE.MeshStandardMaterial({ map: scallop, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }),
    };
  }
  const g = new THREE.Group();
  const pole = mesh(new THREE.CylinderGeometry(0.025, 0.03, 2.55, 10), M.chairWood); pole.position.y = 1.27; g.add(pole);
  const joint = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 10), M.chairWood); joint.position.y = 1.9; g.add(joint);
  const c = mesh(UMB.canopy, M.fabric); c.position.y = 2.3; g.add(c);
  const v = mesh(UMB.val, UMB.valMat); v.position.y = 2.17; g.add(v);
  const rb = mesh(UMB.ribs, M.chairWood); rb.position.y = 2.28; g.add(rb);
  const fin = mesh(new THREE.SphereGeometry(0.05, 10, 8), M.chairWood); fin.position.y = 2.74; g.add(fin);
  g.scale.set(radius / 1.6, 1, radius / 1.6);
  g.position.set(x, y, z); root.add(g);
}

function roundTableSet(x, z, n = 4, rot = 0) {
  const g = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.045, 32), M.tableWood); top.position.y = 0.737; g.add(top);
  const ped = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 10), M.chairWood); ped.position.y = 0.36; g.add(ped);
  const foot = mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.04, 16), M.chairWood); foot.position.y = 0.02; g.add(foot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const c = createChair(); c.position.set(Math.cos(a) * 0.74, 0, Math.sin(a) * 0.74); c.rotation.y = Math.PI / 2 - a + Math.sin(i + x) * 0.1; g.add(c);
    const st = placeSetting(); st.position.set(Math.cos(a) * 0.3, 0.76, Math.sin(a) * 0.3); st.rotation.y = Math.PI / 2 - a; st.scale.setScalar(0.85); g.add(st);
  }
  const fv = flowerVase(); fv.position.y = 0.76; g.add(fv);
  g.position.set(x, DECK_Y, z); g.rotation.y = rot;
  return g;
}

function longTableSet(x, z, rot = 0) {
  const g = new THREE.Group();
  g.add(createTable(1.8, 0.85));
  for (const sz of [-1, 1]) for (const sx of [-1, 0, 1]) {
    const c = createChair(); c.position.set(sx * 0.55, 0, sz * 0.65); c.rotation.y = (sz > 0 ? 0 : Math.PI) + Math.sin(sx + z) * 0.06; g.add(c);
    const st = placeSetting(); st.position.set(sx * 0.55, 0.76, sz * 0.22); st.rotation.y = sz > 0 ? 0 : Math.PI; st.scale.setScalar(0.9); g.add(st);
  }
  const fv = flowerVase(); fv.position.set(0, 0.76, 0); g.add(fv);
  g.position.set(x, DECK_Y, z); g.rotation.y = rot;
  return g;
}

// ---------------- static batching (fewer draw calls) ----------------
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export function batchStatic(root) {
  root.updateWorldMatrix(true, true);
  const buckets = new Map();
  const remove = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || o.material.transparent && o.renderOrder) return;
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, rec: o.receiveShadow, geos: [] });
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    buckets.get(key).geos.push(g);
    remove.push(o);
  });
  remove.forEach((o) => o.parent.remove(o));
  const out = new THREE.Group();
  for (const { mat, cast, rec, geos } of buckets.values()) {
    const anyNon = geos.some((g) => !g.index);
    const list = anyNon ? geos.map((g) => (g.index ? g.toNonIndexed() : g)) : geos;
    const merged = mergeGeometries(list, false);
    if (!merged) { console.warn('merge failed', mat); continue; }
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = cast; m.receiveShadow = rec;
    out.add(m);
  }
  return out;
}

// ---------------- build all ----------------
export function createRestaurant(scene) {
  initMaterials();
  M.azulejoR = new THREE.MeshStandardMaterial({ map: T.azulejoTexture({ repeat: [26, 6] }), roughness: 0.3 });
  M.azulejoB = new THREE.MeshStandardMaterial({ map: T.azulejoTexture({ repeat: [13.5, 6] }), roughness: 0.3 });
  M.azulejoSplash.map.repeat.set(15, 2.6);
  initGeos();
  const frame = new THREE.Group();
  frame.rotation.y = REST_ROT; frame.position.copy(REST_POS);
  scene.add(frame);
  const root = new THREE.Group();
  frame.add(root);
  const lights = [];

  // floors: dining room (wood) + outer deck + street step
  box(root, M.deck, -8.6, 7.07, DECK_Y - 0.6, DECK_Y, -6.45, 5.5);
  box(root, M.deckOut, 7.07, 9.6, DECK_Y - 0.6, DECK_Y - 0.01, -6.45, 5.65);
  box(root, M.deck, -8.6, 9.6, 0, 0.15, 5.5, 6.05);

  building(root);
  roof(root);
  balustrade(root);
  railing(root);
  bar(root, lights);

  // ---- tables, positioned from the floor plan ----
  const rect = [[1.54, -1.82], [5.88, -1.47], [-0.14, 1.61], [-3.36, 2.03], [5.6, 3.57], [1.33, 4.2]];
  const round = [[2.31, -4.13, 5], [3.78, -1.68, 4], [1.96, 0.28, 4], [2.94, 2.1, 4]];
  rect.forEach(([x, z]) => root.add(tableSet(x, z, Math.sin(x * 1.7 + z) * 0.05)));
  round.forEach(([x, z, n]) => root.add(roundTableSet(x, z, n, x)));
  root.add(longTableSet(5.18, -3.78, 0.02));
  // outer deck: three tables under umbrellas
  for (const [x, z] of [[8.4, -3.15], [8.47, 0.77], [8.54, 3.57]]) { root.add(tableSet(x, z, Math.PI / 2)); umbrella(root, 8.4, DECK_Y, z, 1.1); }

  // hero table + chairs (camera sits on the +Z chair)
  const ht = createTable(HERO.w, HERO.d); ht.position.set(HERO.x, DECK_Y, HERO.z); ht.rotation.y = HERO.rot; root.add(ht);
  const hc1 = createChair(); hc1.position.copy(heroLocal(0, DECK_Y, 0.8)); hc1.rotation.y = HERO.rot;
  hc1.traverse((o) => { o.userData.keep = true; });
  const hc2 = createChair(); hc2.position.copy(heroLocal(0.05, DECK_Y, -0.8)); hc2.rotation.y = HERO.rot + Math.PI + 0.1; root.add(hc2);

  // planters: right edge (towards the deck, with a gap) and the street front
  for (const [z0, z1] of [[-6.0, -1.45], [1.25, 5.2]]) { const pb = planterBox(z1 - z0, Math.PI / 2, Math.floor(z0 * 7 + 40)); pb.position.set(6.85, DECK_Y, (z0 + z1) / 2); root.add(pb); }
  const fpb = planterBox(7.0, 0, 31); fpb.position.set(3.4, DECK_Y, 5.2); root.add(fpb);

  // pendant lamps over every table
  const lampRoot = new THREE.Group();
  rect.forEach(([x, z], i) => lampRoot.add(pendant(x, z, 1.25 + Math.sin(x * 3 + z) * 0.15, i % 2 === 0, lights)));
  round.forEach(([x, z], i) => lampRoot.add(pendant(x, z, 1.35, i % 2 === 1, lights)));
  lampRoot.add(pendant(5.18, -3.78, 1.3, false, lights));
  lampRoot.add(pendant(HERO.x, HERO.z, 1.3, false, lights));
  for (const [x, z] of [[-2.03, -2.66], [-0.98, -2.66], [-2.03, -1.75], [-0.98, -1.96]]) lampRoot.add(pendant(x, z, 1.3, false, []));
  root.add(lampRoot);

  // plants
  [[-7.9, 6.25, 1.3], [-5.9, 6.3, 1.0], [0.55, 6.35, 0.9], [-2.35, 4.7, 0.75], [-4.4, -1.3, 0.85], [0.9, -5.7, 0.95], [6.6, -5.9, 0.9], [6.6, 5.0, 0.9]].forEach(([x, z, s], i) => {
    const p = pottedPlant(s, i + 2); p.position.set(x, z > 6 ? 0 : DECK_Y, z); root.add(p);
  });
  [[-4.5, 4.7, 1.05], [-4.5, 2.9, 0.9], [9.2, 5.25, 1.0], [9.2, -5.95, 1.0]].forEach(([x, z, sc], i) => { const a = arecaPlant(sc, i); a.position.set(x, DECK_Y, z); root.add(a); });
  // lush vegetation behind the glass balustrade and along the street
  for (let x = -8.2; x < 7.5; x += 1.3) { const b = bush(1.25, Math.floor(x * 9 + 200)); b.position.set(x, 0, -7.1 + Math.sin(x) * 0.3); root.add(b); }
  for (let x = -14; x < -8.8; x += 1.6) { const b = bush(1.1, Math.floor(-x * 7)); b.position.set(x, 0, 6.0); root.add(b); }
  root.add(hangingPlants([
    [-2.6, roofH(-2.6, -5.6) - 0.2, -5.6, 1.1], [-0.9, roofH(-0.9, -5.6) - 0.2, -5.6, 1.0],
    [7.07, roofH(7.07, -3.5) - 0.25, -3.35, 2.4], [7.07, roofH(7.07, -1.4) - 0.25, -1.5, 2.2], [7.07, roofH(7.07, 2.95) - 0.25, 3.1, 2.4], [7.07, roofH(7.07, -6.25) - 0.25, -6.1, 2.2],
    [1.5, roofH(1.5, -6.25) - 0.2, -6.0, 1.2], [4.65, roofH(4.65, 5.45) - 0.2, 5.3, 1.4], [-2.2, roofH(-2.2, 3.6) - 0.2, 3.6, 1.0],
  ]));

  // signs, chalkboard, sconces (kept as separate meshes)
  const extras = new THREE.Group();
  frame.add(extras);
  const signTex = T.signTexture();
  const fs = signPlane(signTex, 2.7, 2.7); fs.position.set(-4.9, 2.05, 5.46); extras.add(fs);
  const ss = signPlane(signTex, 1.7, 1.7); ss.position.set(0.55, 2.25, -6.09); extras.add(ss);
  const glow = T.glowTexture('rgba(255,214,160,0.9)');
  sconce(extras, new THREE.Vector3(-6.7, 2.0, 5.45), new THREE.Vector3(0, 0, 1), glow, lights);
  sconce(extras, new THREE.Vector3(-3.1, 2.0, 5.45), new THREE.Vector3(0, 0, 1), glow, lights);
  sconce(extras, new THREE.Vector3(-0.25, 2.1, -6.1), new THREE.Vector3(0, 0, 1), glow, null);
  sconce(extras, new THREE.Vector3(1.35, 2.1, -6.1), new THREE.Vector3(0, 0, 1), glow, null);
  const cb = new THREE.Group();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ map: T.chalkboardTexture(), roughness: 0.9 }));
  board.position.x = 0.03; board.rotation.y = Math.PI / 2; cb.add(board);
  const fr = new THREE.BoxGeometry(0.05, 0.07, 1.34);
  for (const y of [-0.83, 0.83]) { const f = mesh(fr, M.beam); f.position.set(0.02, y, 0); cb.add(f); }
  const fr2 = new THREE.BoxGeometry(0.05, 1.73, 0.07);
  for (const z of [-0.635, 0.635]) { const f = mesh(fr2, M.beam); f.position.set(0.02, 0, z); cb.add(f); }
  cb.position.set(-4.88, 2.0, 0.9);
  extras.add(cb);

  // umbrellas + loungers on the sand beyond the deck
  for (const [x, z] of [[12.5, -3.5], [12.8, 2.8], [13.2, 9.0]]) {
    const w = toWorld(new THREE.Vector3(x, 0, z));
    umbrella(root, x, groundY(w.x, w.z), z);
  }

  const batched = batchStatic(root);
  scene.add(batched);
  frame.add(hc1);
  return { lights, M, heroChair: hc1, frame };
}
