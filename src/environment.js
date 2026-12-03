import * as THREE from 'three';
import * as T from './textures.js';

export const SUN_DIR = new THREE.Vector3(0.5, 0.34, -0.8).normalize();
export const WATER_Y = -0.35;
const SAND_SLOPE = 0.042;
const SAND_FLAT_Z = -12;

const GLSL_NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=.5;} return s; }
`;

const GLSL_SKY = /* glsl */ `
uniform vec3 uSunDir;
uniform float uTime;
vec3 skyBase(vec3 d){
  float h = max(d.y, 0.0);
  vec3 zenith = vec3(0.025, 0.15, 0.52);
  vec3 mid = vec3(0.10, 0.36, 0.80);
  vec3 horizon = vec3(0.50, 0.72, 0.90);
  vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
  col = mix(col, zenith, smoothstep(0.2, 0.95, h));
  float s = max(dot(d, uSunDir), 0.0);
  col += vec3(1.0, 0.70, 0.40) * pow(s, 5.0) * 0.55 * (1.0 - h);
  col += vec3(1.0, 0.85, 0.6) * pow(s, 80.) * 0.9;
  return col;
}
vec3 skyFull(vec3 d){
  vec3 col = skyBase(d);
  if (d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.10);
    uv = uv * 0.55 + vec2(uTime * 0.004, 0.0);
    float w = fbm(uv * 0.6);
    float n = fbm(uv * 1.1 + w * 1.4);
    float region = smoothstep(0.35, 0.65, fbm(uv * 0.18 + 3.0));
    float cov = smoothstep(0.50 - region * 0.12, 0.80, n);
    cov *= smoothstep(0.0, 0.05, d.y) * (1.0 - smoothstep(0.55, 0.9, d.y) * 0.6);
    float sunSide = dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z)));
    float lit = smoothstep(0.45, 0.85, n) ;
    vec3 shadowC = vec3(0.55, 0.62, 0.74);
    vec3 litC = mix(vec3(1.35, 1.33, 1.30), vec3(1.5, 1.2, 0.9), max(sunSide, 0.0) * 0.6);
    float edge = smoothstep(0.5, 0.9, n);
    vec3 cl = mix(litC, shadowC, edge * 0.6);
    col = mix(col, cl, cov * 0.96);
  }
  return col;
}
`;

export function createSky(scene) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSunDir: { value: SUN_DIR }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: /* glsl */ `varying vec3 vDir; ${GLSL_NOISE} ${GLSL_SKY}
      void main(){ vec3 d = normalize(vDir); vec3 c = skyFull(d);
        if (d.y < 0.0) c = mix(vec3(0.6,0.74,0.84), vec3(0.05,0.2,0.35), smoothstep(0.0,-0.3,d.y));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  return sky;
}

export function createWater(scene, fog) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, fog: false,
    uniforms: {
      uSunDir: { value: SUN_DIR }, uTime: { value: 0 },
      uFogColor: { value: fog.color }, uFogDensity: { value: fog.density },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld; varying float vCrest;
      uniform float uTime;
      ${GLSL_NOISE}
      float sandHv(vec2 p){
        float y = 0.0;
        if (p.y < ${SAND_FLAT_Z.toFixed(1)}) y -= (${SAND_FLAT_Z.toFixed(1)} - p.y) * ${SAND_SLOPE};
        y += sin(p.x*0.031)*0.07 + sin(p.x*0.011+1.3)*0.12;
        return y;
      }
      void main(){
        vec4 w = modelMatrix * vec4(position,1.);
        float t = uTime;
        float d = (${WATER_Y.toFixed(2)} - sandHv(w.xz)) / ${SAND_SLOPE};
        // open-sea swell
        float swell = sin(dot(w.xz, vec2(0.10, 0.95)) * 0.35 + t * 0.9) * 0.10
                    + sin(dot(w.xz, vec2(-0.55, 0.83)) * 0.7 + t * 1.3) * 0.05;
        // breakers rolling towards the beach
        float phase = fract(d * 0.075 + t * 0.075 + noise(w.xz * 0.05) * 0.6);
        float crest = smoothstep(0.0, 0.04, phase) * (1.0 - smoothstep(0.04, 0.3, phase));
        float amp = 0.32 * (1.0 - smoothstep(10.0, 40.0, d)) * smoothstep(1.0, 5.0, d);
        w.y += swell * smoothstep(0.0, 12.0, d) + crest * amp;
        vCrest = crest * amp;
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld; varying float vCrest;
      uniform vec3 uFogColor; uniform float uFogDensity;
      ${GLSL_NOISE} ${GLSL_SKY}
      float sandH(vec2 p){
        float y = 0.0;
        if (p.y < ${SAND_FLAT_Z.toFixed(1)}) y -= (${SAND_FLAT_Z.toFixed(1)} - p.y) * ${SAND_SLOPE};
        y += sin(p.x*0.031)*0.07 + sin(p.x*0.011+1.3)*0.12;
        return y;
      }
      float wh(vec2 p, float t){
        float h = 0.0;
        h += sin(dot(p, vec2(0.10, 0.95))*0.55 + t*1.0)*0.55;
        h += sin(dot(p, vec2(-0.55, 0.83))*1.3 + t*1.5)*0.28;
        h += sin(dot(p, vec2(0.85, 0.35))*2.6 + t*2.2)*0.14;
        h += (noise(p*0.9 + vec2(t*0.25, t*0.1)) - 0.5)*0.5;
        h += (noise(p*3.1 - vec2(t*0.5, 0.)) - 0.5)*0.18;
        return h;
      }
      void main(){
        float t = uTime;
        vec2 p = vWorld.xz;
        float dist = length(cameraPosition - vWorld);
        float e = 0.08 + dist * 0.002;
        float strength = 0.22 / (1.0 + dist * 0.015);
        float hx = wh(p + vec2(e,0.), t) - wh(p - vec2(e,0.), t);
        float hz = wh(p + vec2(0.,e), t) - wh(p - vec2(0.,e), t);
        vec3 n = normalize(vec3(-hx * strength / e, 1.0, -hz * strength / e));
        vec3 v = normalize(cameraPosition - vWorld);
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 r = reflect(-v, n); r.y = abs(r.y);
        vec3 sky = skyBase(normalize(r));
        float depth = ${WATER_Y.toFixed(2)} - sandH(p);   // water depth
        float dShore = depth / ${SAND_SLOPE};              // meters from shoreline
        vec3 shallow = vec3(0.10, 0.62, 0.62);
        vec3 midc = vec3(0.03, 0.40, 0.56);
        vec3 deep = vec3(0.015, 0.17, 0.38);
        vec3 water = mix(shallow, midc, smoothstep(0.0, 25.0, dShore));
        water = mix(water, deep, smoothstep(20.0, 220.0, dShore));
        // light scattering towards the sun side
        water += vec3(0.0, 0.08, 0.06) * smoothstep(0.0, 1.0, dot(v, -uSunDir));
        vec3 col = mix(water, sky, fres * 0.85);
        float spec = pow(max(dot(r, uSunDir), 0.0), 350.0);
        col += vec3(1.0, 0.88, 0.65) * spec * 6.0;
        col += vec3(1.0, 0.85, 0.6) * pow(max(dot(r, uSunDir), 0.0), 20.0) * 0.12;
        // shore waves / foam
        float wave = fract(dShore * 0.075 + t * 0.075 + noise(p * 0.05) * 0.6);
        float band = smoothstep(0.0, 0.03, wave) * (1.0 - smoothstep(0.03, 0.16, wave));
        col += vec3(0.05, 0.12, 0.1) * vCrest * 3.0;
        float foamN = noise(p * vec2(1.3, 2.6) + vec2(t * 0.4, 0.0));
        float foamMask = (1.0 - smoothstep(6.0, 30.0, dShore)) * smoothstep(0.5, 3.0, dShore);
        float foam = band * foamMask * smoothstep(0.25, 0.7, foamN);
        float swash = sin(t * 0.55 + p.x * 0.02) * 0.9;
        foam += (1.0 - smoothstep(0.0, 1.6, dShore + swash)) * smoothstep(0.2, 0.6, foamN + 0.2);
        foam += smoothstep(0.62, 0.9, noise(p * 0.7 + t * 0.2)) * (1.0 - smoothstep(10.0, 40.0, dShore)) * 0.25;
        col = mix(col, vec3(1.02, 1.04, 1.04), clamp(foam, 0.0, 1.0) * 0.9);
        float alpha = smoothstep(-0.6, 0.6, dShore + swash);
        // fog
        float f = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, f);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // dense grid near the beach (vertex waves) + a coarse plane out to the horizon
  const near = new THREE.PlaneGeometry(700, 300, 350, 220);
  near.rotateX(-Math.PI / 2);
  near.translate(0, 0, -14 - 150);
  const water = new THREE.Mesh(near, mat);
  water.position.y = WATER_Y;
  water.renderOrder = 1;
  water.frustumCulled = false;
  scene.add(water);
  const farG = new THREE.PlaneGeometry(8000, 4000, 8, 8);
  farG.rotateX(-Math.PI / 2);
  farG.translate(0, 0, -2000 - 300);
  const far = new THREE.Mesh(farG, mat);
  far.position.y = WATER_Y - 0.02;
  far.renderOrder = 1;
  scene.add(far);
  // side strips so the dense patch never shows an edge
  for (const sx of [-1, 1]) {
    const sg = new THREE.PlaneGeometry(3650, 300, 8, 60);
    sg.rotateX(-Math.PI / 2);
    sg.translate(sx * (350 + 1825), 0, -14 - 150);
    const sm = new THREE.Mesh(sg, mat); sm.position.y = WATER_Y - 0.01; sm.renderOrder = 1; scene.add(sm);
  }
  return water;
}

export function createSand(scene) {
  const geo = new THREE.PlaneGeometry(1400, 700, 280, 140);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -200);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y = 0;
    if (z < SAND_FLAT_Z) y = -(SAND_FLAT_Z - z) * SAND_SLOPE + Math.sin(x * 0.031) * 0.07 + Math.sin(x * 0.011 + 1.3) * 0.12;
    else y = (Math.sin(x * 0.031) * 0.07 + Math.sin(x * 0.011 + 1.3) * 0.12) * 0 ;
    // smooth blend at the flat border
    if (z < SAND_FLAT_Z && z > SAND_FLAT_Z - 4) y *= (SAND_FLAT_Z - z) / 4;
    y = Math.max(y, -4);
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  const map = T.noiseTexture({ w: 512, h: 512, base: [226, 204, 160], amp: 14, scale: 8, fine: 26, seed: 91, repeat: [220, 110] });
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.95, color: 0xffffff });
  const sand = new THREE.Mesh(geo, mat);
  sand.receiveShadow = true;
  scene.add(sand);
  return sand;
}

// keep JS sand height identical to what the mesh does
export function groundY(x, z) {
  let y = 0;
  if (z < SAND_FLAT_Z) {
    y = -(SAND_FLAT_Z - z) * SAND_SLOPE + Math.sin(x * 0.031) * 0.07 + Math.sin(x * 0.011 + 1.3) * 0.12;
    if (z > SAND_FLAT_Z - 4) y *= (SAND_FLAT_Z - z) / 4;
  }
  return y;
}

export function createIslands(scene) {
  const group = new THREE.Group();
  const defs = [
    // x, z, sx, sy, sz, seed, color
    [-520, -620, 260, 70, 120, 1, 0x3f6a3a],
    [-260, -520, 150, 46, 80, 2, 0x45713c],
    [180, -460, 110, 38, 60, 3, 0x406c38],
    [420, -700, 240, 85, 120, 4, 0x3b6536],
    [720, -380, 260, 60, 150, 5, 0x456f3b],
    [60, -900, 200, 50, 80, 6, 0x4a7240],
    [-900, -300, 300, 90, 200, 7, 0x3f6a3a],
  ];
  for (const [x, z, sx, sy, sz, seed, color] of defs) {
    const geo = new THREE.SphereGeometry(1, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = geo.attributes.position;
    const r = T.rng(seed);
    const ph = [r() * 6, r() * 6, r() * 6, r() * 6];
    const colors = [];
    const base = new THREE.Color(color);
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const a = Math.atan2(pz, px);
      const k = 1 + 0.18 * Math.sin(a * 3 + ph[0]) + 0.1 * Math.sin(a * 7 + ph[1]) + 0.05 * Math.sin(a * 15 + ph[2]);
      const ky = 1 + 0.25 * Math.sin(a * 2 + ph[3]) + 0.12 * Math.sin(a * 5 + ph[1]);
      px *= k; pz *= k; py = Math.pow(py, 0.85) * ky;
      pos.setXYZ(i, px, py, pz);
      const c = base.clone().multiplyScalar(0.8 + r() * 0.35 + py * 0.15);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    m.scale.set(sx, sy * 0.7, sz);
    m.position.set(x, WATER_Y - 2, z);
    group.add(m);
  }
  scene.add(group);
  return group;
}

// ---------- palms ----------
let frondGeos = null, frondMats = null, trunkMat = null;
function initPalmAssets() {
  frondGeos = [];
  for (let v = 0; v < 3; v++) {
    const L = 3.4 + v * 0.35, W = 1.5;
    const g = new THREE.PlaneGeometry(W, L, 6, 16);
    g.translate(0, L / 2, 0);
    g.rotateX(-Math.PI / 2); // now along -z ... flip to +z
    g.rotateY(Math.PI);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const t = z / L;
      const y = 0.6 * t - (1.5 + v * 0.3) * t * t - Math.abs(x) * 0.35;
      p.setY(i, y);
    }
    g.computeVertexNormals();
    frondGeos.push(g);
  }
  frondMats = [1, 2, 3].map((s) => new THREE.MeshStandardMaterial({ map: T.frondTexture(s), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }));
  trunkMat = new THREE.MeshStandardMaterial({ map: T.trunkTexture(), roughness: 0.95 });
}

export function createPalm({ height = 8, lean = 1.2, leanDir = 0, seed = 1 } = {}) {
  if (!frondGeos) initPalmAssets();
  const r = T.rng(seed);
  const g = new THREE.Group();
  const dir = new THREE.Vector3(Math.cos(leanDir), 0, Math.sin(leanDir));
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, height * 0.35, 0),
    dir.clone().multiplyScalar(lean * 0.5).setY(height * 0.7),
    dir.clone().multiplyScalar(lean).setY(height),
  );
  const tubular = 30, radial = 10;
  const tg = new THREE.TubeGeometry(curve, tubular, 0.2, radial, false);
  const p = tg.attributes.position;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / (radial + 1));
    const t = j / tubular;
    curve.getPointAt(t, c);
    v.fromBufferAttribute(p, i).sub(c);
    const s = (1 - 0.45 * t) * (1 + 0.6 * Math.exp(-t * 18));
    v.multiplyScalar(s).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  tg.computeVertexNormals();
  const uv = tg.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * height * 0.6, uv.getY(i));
  const trunk = new THREE.Mesh(tg, trunkMat);
  trunk.castShadow = true; trunk.receiveShadow = true;
  trunkMat.map.repeat.set(1, 1);
  g.add(trunk);
  const crown = new THREE.Group();
  crown.position.copy(curve.getPoint(1));
  const N = 13 + Math.floor(r() * 4);
  for (let i = 0; i < N; i++) {
    const f = new THREE.Mesh(frondGeos[i % 3], frondMats[Math.floor(r() * 3)]);
    f.castShadow = true;
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / N) * Math.PI * 2 + r() * 0.3;
    f.rotation.x = -0.25 + r() * 0.55 - (i % 3 === 0 ? 0.35 : 0);
    f.rotation.z = (r() - 0.5) * 0.3;
    const s = 0.85 + r() * 0.35;
    f.scale.setScalar(s);
    pivot.add(f);
    crown.add(pivot);
  }
  // coconuts
  const cm = new THREE.MeshStandardMaterial({ color: 0x6b4a22, roughness: 0.7 });
  for (let i = 0; i < 5; i++) {
    const co = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), cm);
    const a = r() * 6.28;
    co.position.set(Math.cos(a) * 0.2, -0.25 - r() * 0.15, Math.sin(a) * 0.2);
    crown.add(co);
  }
  g.add(crown);
  g.userData.crown = crown;
  g.userData.seed = r() * 10;
  return g;
}

// broad-leaf beach tree (amendoeira) with branches overhanging
export function createBroadTree({ seed = 4, height = 7, spread = 6, leafCount = 2200 } = {}) {
  const g = new THREE.Group();
  const r = T.rng(seed);
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 });
  const ends = [];
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, height * 0.4, 0.2), new THREE.Vector3(0.1, height * 0.7, 0),
  ]);
  const tr = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.32, 8), barkMat);
  tr.castShadow = true; g.add(tr);
  const top = trunkCurve.getPoint(1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r();
    const len = spread * (0.5 + r() * 0.6);
    const end = new THREE.Vector3(Math.cos(a) * len, height * (0.85 + r() * 0.35), Math.sin(a) * len);
    const mid = top.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.8, 0));
    const br = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(top, mid, end), 10, 0.12, 6), barkMat);
    br.castShadow = true; g.add(br);
    ends.push(end, mid);
  }
  const leafGeo = new THREE.PlaneGeometry(0.3, 0.42);
  leafGeo.translate(0, 0.2, 0);
  const leafMat = new THREE.MeshStandardMaterial({ map: T.broadLeafTexture({ kind: 'ovate' }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
  const inst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < leafCount; i++) {
    const c = ends[i % ends.length];
    const rad = 1.0 + r() * 1.4;
    const pos = new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 0.9, (r() - 0.5) * 2).multiplyScalar(rad).add(c);
    e.set(r() * Math.PI, r() * Math.PI * 2, r() * Math.PI);
    q.setFromEuler(e);
    const sc = 0.8 + r() * 0.7; s.set(sc, sc, sc);
    m.compose(pos, q, s);
    inst.setMatrixAt(i, m);
    col.setHSL(0.24 + r() * 0.06, 0.5, 0.35 + r() * 0.2);
    if (r() < 0.06) col.setHSL(0.06 + r() * 0.04, 0.7, 0.45);
    inst.setColorAt(i, col);
  }
  inst.castShadow = true; inst.receiveShadow = true;
  g.add(inst);
  return g;
}

// positions are given in the restaurant's floor-plan frame (+X sea, +Z street) and converted to world
export function createVegetation(scene, toWorld) {
  const palms = [];
  const spots = [
    // x, z, height, lean, leanDir
    [-11, -4, 9.5, 1.6, 2.6], [-10.5, 3, 8.5, 1.4, 3.4], [-12, 9.5, 9.8, 1.8, 2.2], [-14, -9, 8, 1.5, 3.0],
    [-4, -9.5, 9, 1.8, 1.4], [2, -9, 10, 1.4, 1.9], [6.5, -9.8, 8.5, 2.0, 1.2], [10.5, -8.5, 7.5, 2.2, 0.6], [-8.5, -8.5, 9.5, 1.6, 2.0],
    [-6.5, 17, 9, 1.4, 3.6], [3, 17.5, 8.5, 1.6, 4.4], [9.5, 16, 9.5, 1.6, 5.0],
    [11.5, -2, 8, 2.4, -0.3], [12.5, 6, 9, 2.6, 0.2], [11, 11.5, 7.5, 2.0, 0.5], [13.5, -11, 8.5, 2.2, -0.6],
    [12, -25, 9, 2, 0], [11, -40, 10, 2.4, 0.3], [13, 22, 8.5, 2.2, 0], [12, 33, 9.5, 1.8, 0.2],
    [-20, 2, 10, 1.5, 3], [-26, -12, 9, 1.8, 2.5], [-22, 14, 9, 1.4, 3.3], [-9.8, 6.9, 9.2, 1.6, 2.9],
  ];
  spots.forEach(([x, z, h, l, d], i) => {
    const p = createPalm({ height: h, lean: l, leanDir: d, seed: i + 3 });
    const w = toWorld(new THREE.Vector3(x, 0, z));
    p.position.set(w.x, groundY(w.x, w.z), w.z);
    p.rotation.y = Math.PI / 2;
    scene.add(p);
    palms.push(p);
  });
  // broad-leaf trees on the calçadão, framing the opening shot
  const trees = [];
  for (const [x, z, seed, h, sp, n] of [[-7.0, 16.5, 5, 6.5, 6.5, 2200], [6.5, 17.5, 9, 7, 5.5, 1600]]) {
    const t = createBroadTree({ seed, height: h, spread: sp, leafCount: n });
    t.position.copy(toWorld(new THREE.Vector3(x, 0, z)));
    scene.add(t); trees.push(t);
  }
  return { palms, trees };
}

// built inside the restaurant frame: the calçadão runs along the street side (+Z)
export function createPavement(scene) {
  const waveTex = T.mosaicTexture({ wave: true, repeat: [16, 1] });
  const plainTex = T.mosaicTexture({ wave: false, repeat: [16, 2] });
  const X0 = -60, X1 = 1.2, LEN = X1 - X0, XC = (X0 + X1) / 2;
  waveTex.repeat.set(LEN / 8, 1); plainTex.repeat.set(LEN / 8, 2);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 8), new THREE.MeshStandardMaterial({ map: waveTex, roughness: 0.85 }));
  band.rotation.x = -Math.PI / 2;
  band.position.set(XC, 0.012, 10.3);
  band.receiveShadow = true;
  scene.add(band);
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 16), new THREE.MeshStandardMaterial({ map: plainTex, roughness: 0.85 }));
  plain.rotation.x = -Math.PI / 2;
  plain.position.set(XC, 0.01, 22.3);
  plain.receiveShadow = true;
  scene.add(plain);
  // curb between pavement and the beach/restaurant
  const curb = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.12, 0.25), new THREE.MeshStandardMaterial({ color: 0xd9d2c3, roughness: 0.9 }));
  curb.position.set(XC, 0.06, 6.2);
  curb.receiveShadow = true;
  scene.add(curb);
  // a strip of light-stone walkway before the step
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 0.4), new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.9 }));
  strip.rotation.x = -Math.PI / 2; strip.position.set(XC, 0.014, 6.1); strip.receiveShadow = true;
  scene.add(strip);
}
