import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';
import { HERO } from './restaurant.js';

// Items on the hero table. Each interactive item is a Group with userData.section
export function createTableItems(parent) {
  const root = new THREE.Group();
  root.position.set(HERO.x, HERO.top, HERO.z);
  root.rotation.y = HERO.rot;
  parent.add(root);
  const items = [];
  const lights = {};

  const mk = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };

  // woven placemat (round, big) under the book
  const pm = mk(new THREE.CircleGeometry(0.36, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: T.placematTexture(), transparent: true, alphaTest: 0.2, roughness: 0.95 }), false);
  pm.position.set(0.04, 0.002, -0.02);
  root.add(pm);

  // ---------- leather menu → experience ----------
  {
    const g = new THREE.Group();
    const leather = T.leatherTexture();
    const side = new THREE.MeshStandardMaterial({ color: 0x4a2414, roughness: 0.6 });
    const front = new THREE.MeshStandardMaterial({ map: leather, roughness: 0.5, metalness: 0.05 });
    const pages = new THREE.MeshStandardMaterial({ color: 0xf0e8d6, roughness: 0.9 });
    const W = 0.34, D = 0.46;
    const cover = mk(new RoundedBoxGeometry(W, 0.014, D, 2, 0.006), side);
    // RoundedBox uses one group per face like BoxGeometry
    cover.position.y = 0.012;
    const top = mk(new THREE.PlaneGeometry(W - 0.004, D - 0.004).rotateX(-Math.PI / 2), front);
    top.position.y = 0.0195;
    const inner = mk(new THREE.BoxGeometry(W - 0.012, 0.008, D - 0.01), pages);
    inner.position.set(0.004, 0.004, 0);
    const back = mk(new THREE.BoxGeometry(W, 0.004, D), side); back.position.y = 0.002;
    g.add(back, inner, cover, top);
    g.position.set(-0.42, 0, 0.13);
    g.rotation.y = 0.1;
    g.userData = { section: 'experience', label: 'Experience' };
    items.push(g); root.add(g);
  }

  // ---------- book → projects ----------
  {
    const g = new THREE.Group();
    const W = 0.25, D = 0.33, H = 0.05;
    const coverTex = T.bookCoverTexture();
    const coverMat = new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.75 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xd9cfb8, roughness: 0.8 });
    const pageTex = T.pagesTexture();
    const pageMat = new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.95 });
    const pageMat2 = pageMat.clone(); pageMat2.map = pageTex.clone(); pageMat2.map.rotation = Math.PI / 2; pageMat2.map.center.set(0.5, 0.5);
    const block = mk(new THREE.BoxGeometry(W - 0.01, H - 0.008, D - 0.012), [pageMat, clothMat, pageMat, pageMat, pageMat2, pageMat2]);
    block.position.set(0.004, H / 2, 0);
    const c1 = mk(new THREE.BoxGeometry(W, 0.004, D), [clothMat, clothMat, coverMat, clothMat, clothMat, clothMat]);
    c1.position.y = H - 0.002;
    const c2 = mk(new THREE.BoxGeometry(W, 0.004, D), clothMat); c2.position.y = 0.002;
    const spine = mk(new THREE.BoxGeometry(0.008, H, D), clothMat); spine.position.set(-W / 2 + 0.002, H / 2, 0);
    g.add(block, c1, c2, spine);
    g.position.set(0.04, 0.003, 0.02);
    g.rotation.y = -0.08;
    g.userData = { section: 'projects', label: 'Projects' };
    items.push(g); root.add(g);
  }

  // ---------- phone → skills ----------
  {
    const g = new THREE.Group();
    const W = 0.0716, D = 0.1476, H = 0.0079, R = 0.0105;
    const rr = (w, d, r) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 + r, -d / 2); sh.lineTo(w / 2 - r, -d / 2); sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
      sh.lineTo(w / 2, d / 2 - r); sh.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); sh.lineTo(-w / 2 + r, d / 2);
      sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); sh.lineTo(-w / 2, -d / 2 + r); sh.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
      return sh;
    };
    // titanium frame (extruded rounded rectangle with a small bevel)
    const frameG = new THREE.ExtrudeGeometry(rr(W - 0.002, D - 0.002, R), { depth: H - 0.002, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 3, curveSegments: 10 });
    frameG.rotateX(-Math.PI / 2);
    const frame = mk(frameG, new THREE.MeshStandardMaterial({ color: 0x9a9690, metalness: 1, roughness: 0.28 }));
    frame.position.y = 0.001;
    // black glass front + lit screen
    const glassG = new THREE.ShapeGeometry(rr(W - 0.0016, D - 0.0016, R - 0.0008), 10); glassG.rotateX(-Math.PI / 2);
    const glass = mk(glassG, new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.2 }), false);
    glass.position.y = H + 0.0012;
    const scrW = W - 0.0055, scrD = D - 0.0055;
    const scrG = new THREE.ShapeGeometry(rr(scrW, scrD, R - 0.0028), 10);
    const uv = scrG.attributes.uv, pp = scrG.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / scrW + 0.5, pp.getY(i) / scrD + 0.5);
    scrG.rotateX(-Math.PI / 2);
    const lock = T.phoneLockTexture();
    const screenMat = new THREE.MeshPhysicalMaterial({ map: lock, emissiveMap: lock, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.5 });
    const screen = mk(scrG, screenMat, false);
    screen.position.y = H + 0.0014;
    // side buttons
    const btnM = new THREE.MeshStandardMaterial({ color: 0x8d8984, metalness: 1, roughness: 0.3 });
    const b1 = mk(new THREE.BoxGeometry(0.0012, 0.0035, 0.018), btnM); b1.position.set(W / 2 + 0.0004, H / 2 + 0.001, -0.02);
    const b2 = mk(new THREE.BoxGeometry(0.0012, 0.0035, 0.011), btnM); b2.position.set(-W / 2 - 0.0004, H / 2 + 0.001, -0.032);
    const b3 = b2.clone(); b3.position.z = -0.018;
    g.add(frame, glass, screen, b1, b2, b3);
    g.position.set(0.36, 0, -0.1);
    g.rotation.y = -0.32;
    g.userData = { section: 'skills', label: 'Skills', screen: screenMat };
    items.push(g); root.add(g);
  }

  // ---------- envelope → contact ----------
  {
    const g = new THREE.Group();
    const kraft = T.kraftTexture();
    const mat = new THREE.MeshStandardMaterial({ map: kraft, roughness: 0.9 });
    const W = 0.25, D = 0.165;
    const env = mk(new THREE.BoxGeometry(W, 0.005, D), [mat, mat, mat, mat, mat, mat]);
    env.position.y = 0.0025;
    // flap slightly raised
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-W / 2, 0); flapShape.lineTo(W / 2, 0); flapShape.lineTo(0, -D * 0.58); flapShape.closePath();
    const flapG = new THREE.ShapeGeometry(flapShape); flapG.rotateX(-Math.PI / 2);
    // shape uv in metres -> remap to texture space
    const uv = flapG.attributes.uv, p = flapG.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + W / 2) / W, 1 - (p.getZ(i) + D / 2) / D + 0.0);
    const flapMat = mat.clone(); flapMat.color = new THREE.Color(0.96, 0.95, 0.93);
    const flap = mk(flapG, flapMat);
    flap.position.set(0, 0.0056, -D / 2);
    flap.rotation.x = 0.03;
    g.add(env, flap);
    g.position.set(0.37, 0, 0.12);
    g.rotation.y = -0.22;
    g.userData = { section: 'contact', label: 'Contact' };
    items.push(g); root.add(g);
  }

  // ---------- salt & pepper mills (turned wood) ----------
  {
    const grain = T.woodTexture({ w: 256, h: 512, planks: 1, base: [120, 66, 34], vary: 0, grain: 1.4, seed: 31, joints: false, gapDark: 1, vertical: true });
    const wood = new THREE.MeshPhysicalMaterial({ map: grain, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const dark = new THREE.MeshPhysicalMaterial({ map: grain, color: 0x6a4a36, roughness: 0.3, clearcoat: 0.6 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xcfd2d4, metalness: 1, roughness: 0.22 });
    const V = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
    // body: flared foot, slim waist, rounded belly
    const body = new THREE.LatheGeometry(V([[0, 0], [0.019, 0], [0.0205, 0.002], [0.0205, 0.006], [0.018, 0.009], [0.0145, 0.018], [0.0135, 0.03], [0.0155, 0.045], [0.0185, 0.062], [0.019, 0.072], [0.0175, 0.082], [0.0155, 0.086], [0, 0.086]]), 40);
    // head: collar, dome cap and knob
    const head = new THREE.LatheGeometry(V([[0, 0], [0.0165, 0], [0.0175, 0.004], [0.0172, 0.01], [0.0158, 0.016], [0.012, 0.022], [0.0075, 0.025], [0.0045, 0.026], [0.0042, 0.03], [0.0062, 0.033], [0.0058, 0.037], [0.003, 0.039], [0, 0.0395]]), 40);
    const ring = new THREE.CylinderGeometry(0.0158, 0.0158, 0.0035, 40);
    const mill = (x, z, mat, scale, letter) => {
      const g = new THREE.Group();
      const b1 = mk(body, mat); g.add(b1);
      const r1 = mk(ring, steel, false); r1.position.y = 0.0875; g.add(r1);
      const h1 = mk(head, mat); h1.position.y = 0.089; g.add(h1);
      g.position.set(x, 0, z); g.scale.setScalar(scale);
      root.add(g);
    };
    mill(-0.31, -0.33, wood, 1.0);   // salt (lighter)
    mill(-0.255, -0.36, dark, 0.93); // pepper (darker)
  }

  // ---------- flower vase with hibiscus ----------
  {
    const g = new THREE.Group();
    const vprof = [[0, 0], [0.045, 0], [0.05, 0.02], [0.052, 0.1], [0.04, 0.14], [0.03, 0.16], [0.034, 0.17]].map(([x, y]) => new THREE.Vector2(x, y));
    const vase = mk(new THREE.LatheGeometry(vprof, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 2, depthWrite: false }), false);
    g.add(vase);
    const water = mk(new THREE.CylinderGeometry(0.047, 0.043, 0.09, 24), new THREE.MeshPhysicalMaterial({ color: 0xd8eef0, roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false }), false);
    water.position.y = 0.05; g.add(water);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4a7a2a, roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({ map: T.broadLeafTexture({ kind: 'ovate', seed: 3 }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
    const flower = (hue, pos, tilt, scale) => {
      const f = new THREE.Group();
      const petalMat = new THREE.MeshStandardMaterial({ map: T.petalTexture(hue), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55 });
      const pg = new THREE.PlaneGeometry(0.075, 0.08, 4, 6); pg.translate(0, 0.04, 0);
      const pp = pg.attributes.position;
      for (let i = 0; i < pp.count; i++) { const y = pp.getY(i), x = pp.getX(i); pp.setZ(i, (y / 0.08) ** 2 * 0.025 - x * x * 3); }
      pg.computeVertexNormals();
      for (let i = 0; i < 5; i++) {
        const piv = new THREE.Group(); piv.rotation.y = (i / 5) * Math.PI * 2;
        const pt = mk(pg, petalMat); pt.rotation.x = -1.05; piv.add(pt); f.add(piv);
      }
      const stamen = mk(new THREE.CylinderGeometry(0.002, 0.003, 0.07, 6), new THREE.MeshStandardMaterial({ color: 0xd04020 }));
      stamen.position.y = 0.035; stamen.rotation.x = 0.3; f.add(stamen);
      const tip = mk(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffc020, emissive: 0x402000 }));
      tip.position.set(0, 0.067, 0.01); f.add(tip);
      f.position.copy(pos); f.rotation.set(tilt[0], tilt[1], tilt[2]); f.scale.setScalar(scale);
      // stem
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(pos.x * 0.3, pos.y * 0.6, pos.z * 0.3), pos.clone());
      g.add(mk(new THREE.TubeGeometry(curve, 8, 0.003, 5), stemMat, false));
      g.add(f);
    };
    flower(6, new THREE.Vector3(-0.02, 0.27, 0.03), [0.6, 0.3, 0.2], 1.25);
    flower(18, new THREE.Vector3(0.07, 0.23, 0.02), [0.5, -0.5, -0.6], 1.05);
    flower(24, new THREE.Vector3(-0.07, 0.21, -0.03), [0.2, 1.2, 0.6], 0.95);
    flower(10, new THREE.Vector3(0.02, 0.2, 0.08), [1.0, 0.2, -0.2], 0.8);
    const lgeo = new THREE.PlaneGeometry(0.06, 0.15); lgeo.translate(0, 0.075, 0);
    for (let i = 0; i < 9; i++) {
      const l = mk(lgeo, leafMat); const a = (i / 9) * Math.PI * 2;
      l.position.set(Math.cos(a) * 0.02, 0.14, Math.sin(a) * 0.02);
      l.rotation.set(0.7 + (i % 3) * 0.2, -a + Math.PI / 2, 0, 'YXZ');
      l.rotation.order = 'YXZ'; l.rotation.y = -a + Math.PI / 2; l.rotation.x = 0.7 + (i % 3) * 0.25;
      g.add(l);
    }
    g.position.set(-0.07, 0, -0.32);
    root.add(g);
  }

  // ---------- candle in faceted amber glass ----------
  {
    const g = new THREE.Group();
    const prof = [[0, 0], [0.045, 0], [0.05, 0.02], [0.052, 0.06], [0.047, 0.1], [0.04, 0.11], [0.038, 0.105]].map(([x, y]) => new THREE.Vector2(x, y));
    const glass = mk(new THREE.LatheGeometry(prof, 10), new THREE.MeshPhysicalMaterial({ color: 0xffb060, roughness: 0.15, transparent: true, opacity: 0.55, emissive: 0xff8a20, emissiveIntensity: 0.9, flatShading: true, depthWrite: false }), false);
    g.add(glass);
    const rim = mk(new THREE.TorusGeometry(0.039, 0.003, 6, 30).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 1, roughness: 0.3 }), false);
    rim.position.y = 0.108; g.add(rim);
    const candle = mk(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffa040, emissiveIntensity: 0.6 }), false);
    candle.position.y = 0.025; g.add(candle);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glowTexture('rgba(255,230,170,1)'), color: 0xffd08a, blending: THREE.AdditiveBlending, depthWrite: false }));
    flame.scale.set(0.05, 0.08, 1); flame.position.y = 0.065; g.add(flame);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glowTexture('rgba(255,170,80,0.6)'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }));
    halo.scale.set(0.3, 0.3, 1); halo.position.y = 0.07; g.add(halo);
    const light = new THREE.PointLight(0xffa850, 0.1, 0.9, 2);
    light.position.y = 0.12; g.add(light);
    g.position.set(0.17, 0, -0.3);
    root.add(g);
    lights.candle = light; lights.flame = flame; lights.halo = halo;
  }

  return { root, items, lights };
}
