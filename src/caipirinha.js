import * as THREE from 'three';
import * as T from './textures.js';

// Easter egg: a caipirinha in a rocks glass (crushed ice, muddled lime wedges, a lime wheel on the rim,
// a striped paper straw and a cork coaster). Built hidden; main.js pops it onto the table.
export function createCaipirinha() {
  const g = new THREE.Group();
  const mk = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  const r = T.rng(42);

  // cork coaster
  const cork = mk(new THREE.CylinderGeometry(0.052, 0.052, 0.004, 40), new THREE.MeshStandardMaterial({ map: T.noiseTexture({ base: [176, 132, 86], amp: 30, scale: 24, fine: 40, seed: 8 }), roughness: 1 }), false);
  cork.position.y = 0.002; g.add(cork);

  // rocks glass: thick heavy base, straight walls
  const R = 0.04, H = 0.085;
  const prof = [[0, 0.004], [R - 0.003, 0.004], [R, 0.007], [R + 0.002, H], [R - 0.001, H], [R - 0.003, 0.016], [0, 0.016]].map(([x, y]) => new THREE.Vector2(x, y));
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.2, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
  const glass = mk(new THREE.LatheGeometry(prof, 40), glassMat, false);
  glass.renderOrder = 3; g.add(glass);

  // the drink: pale, slightly cloudy lime-green
  const liquid = mk(new THREE.CylinderGeometry(R - 0.004, R - 0.005, 0.055, 32), new THREE.MeshPhysicalMaterial({ color: 0xd9ecb0, roughness: 0.1, transparent: true, opacity: 0.5, depthWrite: false }), false);
  liquid.position.y = 0.016 + 0.0275; liquid.renderOrder = 2; g.add(liquid);

  // muddled lime wedges (half-moons) at the bottom and tumbling in the ice
  const limeTex = T.limeTexture();
  const wedgeR = 0.022;
  const shape = new THREE.Shape(); shape.absarc(0, 0, wedgeR, 0, Math.PI, false); shape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 14 });
  wedgeGeo.translate(0, 0, -0.006);
  const flesh = new THREE.MeshStandardMaterial({ map: limeTex, roughness: 0.45 });
  flesh.map.repeat.set(1 / (2 * wedgeR), 1 / (2 * wedgeR)); flesh.map.offset.set(0.5, 0.5);
  const rind = new THREE.MeshStandardMaterial({ color: 0x3f7a1c, roughness: 0.5 });
  const wedges = [[0.012, 0.03, 0.01, 0.4, 0.2, 2.1], [-0.016, 0.034, -0.008, -0.5, 1.4, 0.3], [0.004, 0.06, -0.016, 1.2, 0.8, -0.6], [-0.01, 0.07, 0.016, 0.3, -1.0, 2.6]];
  for (const [x, y, z, rx, ry, rz] of wedges) {
    const w = mk(wedgeGeo, [flesh, rind], false); w.position.set(x, y, z); w.rotation.set(rx, ry, rz); g.add(w);
  }

  // crushed ice: one instanced mesh of irregular shards, heaped a little above the rim
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xf2f8fa, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.78, flatShading: true, envMapIntensity: 1.6 });
  const N = 70;
  const ice = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0085, 0), iceMat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const y = 0.03 + (i / N) * 0.07;
    const maxR = y > H ? (R - 0.01) * Math.max(0.15, 1 - (y - H) / 0.02) : R - 0.01;
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * maxR;
    p.set(Math.cos(a) * d, y, Math.sin(a) * d);
    q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6));
    s.set(0.7 + r() * 0.8, 0.6 + r() * 0.6, 0.7 + r() * 0.7);
    ice.setMatrixAt(i, m.compose(p, q, s));
  }
  ice.castShadow = true; ice.renderOrder = 1; g.add(ice);

  // lime wheel slit onto the rim
  const wheel = new THREE.Shape(); wheel.absarc(0, 0, 0.026, 0, Math.PI * 2, false);
  const wheelGeo = new THREE.ExtrudeGeometry(wheel, { depth: 0.005, bevelEnabled: false, curveSegments: 28 });
  const flesh2 = flesh.clone(); flesh2.map = limeTex.clone(); flesh2.map.repeat.set(1 / 0.052, 1 / 0.052); flesh2.map.offset.set(0.5, 0.5); flesh2.map.needsUpdate = true;
  const lw = mk(wheelGeo, [flesh2, rind]);
  lw.position.set(R + 0.004, H - 0.006, 0.0); lw.rotation.set(0, Math.PI / 2 + 0.25, 0.08);
  g.add(lw);

  // striped paper straw, leaning out of the ice
  const straw = mk(new THREE.CylinderGeometry(0.0032, 0.0032, 0.15, 12, 1, true), new THREE.MeshStandardMaterial({ map: T.strawTexture(), roughness: 0.7, side: THREE.DoubleSide }));
  straw.position.set(-0.012, 0.1, 0.008); straw.rotation.set(0.12, 0, 0.32);
  g.add(straw);

  return g;
}
