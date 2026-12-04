import * as THREE from 'three';

// ---------- helpers ----------
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cnv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

export let maxAniso = 8;
export function setAniso(a) { maxAniso = a; }

function tex(c, { repeat = [1, 1], srgb = true, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = maxAniso;
  return t;
}

function makeNoise(seed) {
  const r = rng(seed);
  const N = 512;
  const p = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) p[i] = r();
  return (x, y, per = N) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const m = (v) => ((v % per) + per) % per;
    const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1);
    const a = p[y0 * N + x0], b = p[y0 * N + x1], c = p[y1 * N + x0], d = p[y1 * N + x1];
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
// tileable fbm: x,y in [0, per)
function fbm(n, x, y, per, oct = 4) {
  let s = 0, a = 0.5, f = 1, t = 0;
  for (let i = 0; i < oct; i++) {
    s += a * n(x * f, y * f, Math.min(512, per * f));
    t += a; f *= 2; a *= 0.5;
  }
  return s / t;
}
const clamp = (v, a = 0, b = 255) => (v < a ? a : v > b ? b : v);

// ---------- wood planks ----------
export function woodTexture({
  w = 1024, h = 1024, planks = 6, base = [150, 95, 55], vary = 0.16, seed = 3,
  repeat = [1, 1], vertical = false, gapDark = 0.45, grain = 1, joints = true,
} = {}) {
  const [c, ctx] = cnv(w, h);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const n = makeNoise(seed);
  const r = rng(seed + 11);
  const L = vertical ? h : w; // along plank
  const A = vertical ? w : h; // across planks
  const ph = A / planks;
  const tints = [], jx = [], offs = [];
  for (let i = 0; i < planks; i++) {
    const lum = 1 + (r() - 0.5) * 2 * vary, hue = (r() - 0.5) * 0.06;
    tints.push([lum * (1 + hue), lum, lum * (1 - hue)]);
    jx.push(joints ? Math.floor(r() * L) : -100);
    offs.push(r() * 50);
  }
  for (let a = 0; a < A; a++) {
    const pi = Math.min(planks - 1, Math.floor(a / ph));
    const la = a - pi * ph;
    const t = tints[pi];
    for (let l = 0; l < L; l++) {
      const right = l > jx[pi];
      const o = offs[pi] + (right ? 13.7 : 0);
      const wob = fbm(n, (l / L) * 6, (a / A) * planks * 2 + o * 3, 6, 3);
      const g = Math.sin(la * 0.45 + wob * 22 + o);
      const fine = n((l / L) * 400, a * 0.7 + o * 9, 400);
      let k = 0.86 + 0.1 * g * grain + 0.1 * (fine - 0.5) * grain;
      k *= 0.92 + 0.16 * fbm(n, (l / L) * 3, o, 3, 2);
      if (la < 1.6 || la > ph - 1.6) k *= gapDark;
      if (joints && Math.abs(l - jx[pi]) < 1.5) k *= 0.5;
      const x = vertical ? a : l, y = vertical ? l : a;
      const idx = (y * w + x) * 4;
      d[idx] = clamp(base[0] * t[0] * k);
      d[idx + 1] = clamp(base[1] * t[1] * k);
      d[idx + 2] = clamp(base[2] * t[2] * k);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return tex(c, { repeat });
}

// ---------- generic noisy surface ----------
export function noiseTexture({ w = 512, h = 512, base = [230, 220, 200], amp = 18, scale = 8, fine = 10, seed = 5, repeat = [1, 1], blotch = 0 } = {}) {
  const [c, ctx] = cnv(w, h);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const n = makeNoise(seed);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const f = fbm(n, (x / w) * scale, (y / h) * scale, scale, 5);
    const g = n((x / w) * 256, (y / h) * 256, 256);
    let v = (f - 0.5) * amp * 2 + (g - 0.5) * fine;
    if (blotch) v += (fbm(n, (x / w) * 3 + 50, (y / h) * 3, 3, 3) - 0.5) * blotch;
    const i = (y * w + x) * 4;
    d[i] = clamp(base[0] + v); d[i + 1] = clamp(base[1] + v); d[i + 2] = clamp(base[2] + v * 0.9); d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return tex(c, { repeat });
}

// ---------- stone wall ----------
export function stoneTexture({ repeat = [1, 1] } = {}) {
  const [c, ctx] = cnv(512, 512);
  const r = rng(77);
  ctx.fillStyle = '#8f8676'; ctx.fillRect(0, 0, 512, 512);
  let y = 0;
  while (y < 512) {
    const rh = 30 + r() * 26;
    let x = -r() * 60;
    while (x < 512) {
      const rw = 40 + r() * 70;
      const v = 150 + r() * 60;
      ctx.fillStyle = `rgb(${v + 20},${v + 10},${v - 10})`;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, rw - 4, rh - 4, 8);
      ctx.fill();
      // shading
      const g = ctx.createLinearGradient(0, y, 0, y + rh);
      g.addColorStop(0, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = g; ctx.fill();
      x += rw;
    }
    y += rh;
  }
  // grain
  const img = ctx.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) { const k = (r() - 0.5) * 22; img.data[i] += k; img.data[i + 1] += k; img.data[i + 2] += k; }
  ctx.putImageData(img, 0, 0);
  return tex(c, { repeat });
}

// ---------- azulejo ----------
export function azulejoTexture({ repeat = [1, 1] } = {}) {
  const [c, ctx] = cnv(256, 256);
  const blue = '#23509a';
  ctx.fillStyle = '#f2efe6'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = blue; ctx.fillStyle = blue;
  // corner quarter flowers
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) {
    ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
  }
  // center flower
  ctx.save(); ctx.translate(128, 128);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath(); ctx.ellipse(0, -40, 12, 30, 0, 0, Math.PI * 2);
    i % 2 ? ctx.fill() : (ctx.lineWidth = 5, ctx.stroke());
  }
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fillStyle = '#f2efe6'; ctx.fill();
  ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  // diamonds on edges
  ctx.fillStyle = blue;
  for (const [x, y] of [[128, 0], [128, 256], [0, 128], [256, 128]]) {
    ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x + 18, y); ctx.lineTo(x, y + 18); ctx.lineTo(x - 18, y); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,120,120,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, 256, 256);
  return tex(c, { repeat });
}

// ---------- rattan weave ----------
export function rattanTexture({ alpha = false, repeat = [1, 1], color = [196, 150, 92], cell = 32, w = 512 } = {}) {
  const [c, ctx] = cnv(w, w);
  if (!alpha) { ctx.fillStyle = 'rgb(70,45,25)'; ctx.fillRect(0, 0, w, w); }
  const r = rng(9);
  const n = w / cell;
  const sw = cell * (alpha ? 0.62 : 0.86);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const horiz = (i + j) % 2 === 0;
    const x = i * cell + cell / 2, y = j * cell + cell / 2;
    const k = 0.85 + r() * 0.3;
    const col = (m) => `rgb(${clamp(color[0] * k * m)},${clamp(color[1] * k * m)},${clamp(color[2] * k * m)})`;
    const g = horiz ? ctx.createLinearGradient(0, y - sw / 2, 0, y + sw / 2) : ctx.createLinearGradient(x - sw / 2, 0, x + sw / 2, 0);
    g.addColorStop(0, col(0.55)); g.addColorStop(0.45, col(1.12)); g.addColorStop(1, col(0.5));
    ctx.fillStyle = g;
    ctx.beginPath();
    if (horiz) ctx.roundRect(x - cell * 0.62, y - sw / 2, cell * 1.24, sw, sw / 2);
    else ctx.roundRect(x - sw / 2, y - cell * 0.62, sw, cell * 1.24, sw / 2);
    ctx.fill();
  }
  return tex(c, { repeat });
}

// ---------- calçadão mosaic ----------
export function mosaicTexture({ wave = false, repeat = [1, 1] } = {}) {
  const W = 2048, H = 1024;
  const [c, ctx] = cnv(W, H);
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const r = rng(wave ? 31 : 32);
  const cs = 16;
  const gx = W / cs, gy = H / cs;
  const pts = [];
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) pts.push([(i + 0.15 + r() * 0.7) * cs, (j + 0.15 + r() * 0.7) * cs, r()]);
  const band = (x) => H / 2 + Math.sin((x / W) * Math.PI * 2) * 230; // two waves per tile
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ci = Math.floor(x / cs), cj = Math.floor(y / cs);
    let b1 = 1e9, b2 = 1e9, best = null;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + gx) % gx, jj = (cj + dj + gy) % gy;
      const p = pts[jj * gx + ii];
      let px = p[0] + (ci + di - ii) * cs, py = p[1] + (cj + dj - jj) * cs;
      const dd = (x - px) ** 2 + (y - py) ** 2;
      if (dd < b1) { b2 = b1; b1 = dd; best = [p, px, py]; } else if (dd < b2) b2 = dd;
    }
    const edge = Math.sqrt(b2) - Math.sqrt(b1);
    const [p, px, py] = best;
    let dark = false;
    if (wave) { const by = band(px); dark = Math.abs(py - by) < 52; }
    let v = dark ? 45 + p[2] * 30 : 205 + p[2] * 40;
    const tint = dark ? [1, 1, 1.05] : [1.02, 1.0, 0.94];
    if (edge < 2.6) v *= dark ? 0.6 : 0.62;
    const i = (y * W + x) * 4;
    d[i] = clamp(v * tint[0]); d[i + 1] = clamp(v * tint[1]); d[i + 2] = clamp(v * tint[2]); d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return tex(c, { repeat });
}

// ---------- palm logo (canvas path) ----------
export function drawPalmLogo(ctx, cx, cy, s, color, { swoosh = true } = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color; ctx.strokeStyle = color;
  // trunk
  ctx.beginPath();
  ctx.moveTo(-0.07 * s, 0.42 * s);
  ctx.quadraticCurveTo(0.02 * s, 0.1 * s, -0.02 * s, -0.22 * s);
  ctx.lineTo(0.02 * s, -0.22 * s);
  ctx.quadraticCurveTo(0.07 * s, 0.1 * s, 0.03 * s, 0.42 * s);
  ctx.closePath(); ctx.fill();
  // fronds
  const fronds = [
    [-0.42, -0.08, -0.2], [-0.33, -0.32, -0.1], [-0.08, -0.46, 0.05],
    [0.2, -0.42, 0.1], [0.4, -0.18, 0.15], [0.44, 0.02, 0.2], [-0.4, 0.06, -0.25],
  ];
  for (const [tx, ty, bend] of fronds) {
    const x0 = 0, y0 = -0.22 * s, x1 = tx * s, y1 = ty * s;
    const mx = (x0 + x1) / 2 + bend * s * 0.1, my = Math.min(y0, y1) - 0.12 * s;
    const nx = -(y1 - y0), ny = x1 - x0; const nl = Math.hypot(nx, ny);
    const wv = 0.07 * s;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx + (nx / nl) * wv, my + (ny / nl) * wv, x1, y1);
    ctx.quadraticCurveTo(mx - (nx / nl) * wv * 0.2, my - (ny / nl) * wv * 0.2, x0, y0);
    ctx.fill();
  }
  if (swoosh) {
    ctx.beginPath();
    ctx.moveTo(-0.5 * s, 0.5 * s);
    ctx.quadraticCurveTo(0, 0.3 * s, 0.5 * s, 0.44 * s);
    ctx.quadraticCurveTo(0, 0.38 * s, -0.5 * s, 0.5 * s);
    ctx.fill();
  }
  ctx.restore();
}

function drawWave(ctx, cx, cy, w, color) {
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.bezierCurveTo(cx - w / 4, cy + w * 0.12, cx + w / 6, cy - w * 0.12, cx + w / 2, cy - w * 0.02);
  ctx.bezierCurveTo(cx + w / 6, cy - w * 0.06, cx - w / 4, cy + w * 0.17, cx - w / 2, cy);
  ctx.fill(); ctx.restore();
}

// ---------- restaurant sign (transparent, baked shadow) ----------
export function signTexture({ color = '#4a2e1a', w = 1024, h = 1024, light = true } = {}) {
  const [c, ctx] = cnv(w, h);
  ctx.shadowColor = 'rgba(40,20,5,0.55)';
  ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 10; ctx.shadowBlur = 12;
  drawPalmLogo(ctx, w / 2, h * 0.27, w * 0.36, color);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = `600 ${w * 0.115}px "Playfair Display", Georgia, serif`;
  ctx.fillText('Restaurante', w / 2, h * 0.57);
  ctx.fillText('Brasileiro', w / 2, h * 0.7);
  drawWave(ctx, w / 2, h * 0.81, w * 0.5, color);
  const t = tex(c, { wrap: false });
  return t;
}

// ---------- chalkboard ----------
export function chalkboardTexture() {
  const W = 768, H = 1024;
  const [c, ctx] = cnv(W, H);
  const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 700);
  g.addColorStop(0, '#2f3332'); g.addColorStop(1, '#1d201f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(4);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(255,255,255,${r() * 0.035})`;
    ctx.beginPath(); ctx.ellipse(r() * W, r() * H, 20 + r() * 90, 8 + r() * 30, r() * 3, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#f4f1e8'; ctx.strokeStyle = '#f4f1e8';
  ctx.textAlign = 'center';
  ctx.font = '700 92px "Caveat", cursive';
  ctx.fillText('Brazilian Food', W / 2, 130);
  // fish doodle
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(W / 2, 205, 70, 24, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2 + 68, 205); ctx.lineTo(W / 2 + 110, 180); ctx.lineTo(W / 2 + 110, 230); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2 - 42, 200, 5, 0, 7); ctx.fill();
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(W / 2 - 10 + i * 20, 205, 16, -0.9, 0.9); ctx.stroke(); }
  ctx.textAlign = 'left';
  ctx.font = '600 74px "Caveat", cursive';
  const items = ['- Moqueca', '- Bobó de Camarão', '- Peixe Grelhado', '- Feijoada', '- Picanha'];
  items.forEach((t, i) => ctx.fillText(t, 70, 340 + i * 112));
  // palm doodle
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(610, 830); ctx.quadraticCurveTo(630, 720, 600, 640); ctx.stroke();
  for (const [dx, dy] of [[-80, 20], [-60, -40], [0, -60], [60, -40], [85, 15]]) {
    ctx.beginPath(); ctx.moveTo(600, 640); ctx.quadraticCurveTo(600 + dx * 0.5, 640 + dy - 30, 600 + dx, 640 + dy + 20); ctx.stroke();
  }
  // waves
  ctx.lineWidth = 4;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let x = 380; x <= 720; x += 4) { const y = 860 + k * 26 + Math.sin(x * 0.05) * 7; x === 380 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  }
  return tex(c, { wrap: false });
}

// ---------- leather menu ----------
export function leatherTexture() {
  const W = 768, H = 1024;
  const [c, ctx] = cnv(W, H);
  const img = ctx.createImageData(W, H);
  const n = makeNoise(21);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = fbm(n, x / 40, y / 40, 512, 4);
    const g = n(x / 3, y / 3, 512);
    const v = 0.75 + f * 0.35 + (g - 0.5) * 0.12;
    const ex = Math.min(x, W - x, y, H - y);
    const edge = Math.min(1, ex / 70) * 0.25 + 0.75;
    const i = (y * W + x) * 4;
    img.data[i] = 98 * v * edge; img.data[i + 1] = 52 * v * edge; img.data[i + 2] = 30 * v * edge; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // stitching
  ctx.strokeStyle = 'rgba(214,160,110,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([16, 10]);
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.setLineDash([]);
  // gold logo + text
  const gold = ctx.createLinearGradient(0, 300, 0, 700);
  gold.addColorStop(0, '#fbe3a2'); gold.addColorStop(0.5, '#d9a649'); gold.addColorStop(1, '#a87628');
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowOffsetY = 3; ctx.shadowBlur = 4;
  drawPalmLogo(ctx, W / 2, 330, 210, gold, { swoosh: false });
  ctx.fillStyle = gold; ctx.textAlign = 'center';
  ctx.font = '500 92px "Playfair Display", Georgia, serif';
  ctx.fillText('Restaurante', W / 2, 520);
  ctx.fillText('Brasileiro', W / 2, 620);
  drawWave(ctx, W / 2, 680, 360, gold);
  return tex(c, { wrap: false });
}

// ---------- book cover ----------
export function bookCoverTexture(title = 'PROJECTS', subtitle = 'HISTORY · CODE · LANDSCAPES') {
  const W = 768, H = 1024;
  const [c, ctx] = cnv(W, H);
  ctx.fillStyle = '#e6dcc6'; ctx.fillRect(0, 0, W, H);
  // title
  ctx.fillStyle = '#2a2622'; ctx.textAlign = 'center';
  ctx.font = '600 118px "Playfair Display", Georgia, serif';
  ctx.fillText(title, W / 2, 170);
  ctx.font = '500 26px "Playfair Display", Georgia, serif';
  ctx.fillText(subtitle, W / 2, 222);
  // illustration area
  const iy = 300, ih = 680;
  const sky = ctx.createLinearGradient(0, iy, 0, iy + ih);
  sky.addColorStop(0, '#d9d2c2'); sky.addColorStop(0.5, '#cfc6b3'); sky.addColorStop(1, '#a59c8a');
  ctx.fillStyle = sky; ctx.fillRect(0, iy, W, ih);
  // clouds
  const r = rng(12);
  for (let i = 0; i < 18; i++) { ctx.fillStyle = `rgba(250,245,235,${0.25 + r() * 0.3})`; ctx.beginPath(); ctx.ellipse(r() * W, iy + 30 + r() * 140, 40 + r() * 80, 10 + r() * 20, 0, 0, 7); ctx.fill(); }
  // far mountains
  ctx.fillStyle = '#8d8676';
  ctx.beginPath(); ctx.moveTo(0, iy + 360);
  for (let x = 0; x <= W; x += 8) ctx.lineTo(x, iy + 330 - Math.sin(x * 0.01) * 30 - Math.sin(x * 0.033) * 12);
  ctx.lineTo(W, iy + 420); ctx.lineTo(0, iy + 420); ctx.fill();
  // sugarloaf
  ctx.fillStyle = '#4d4840';
  ctx.beginPath(); ctx.moveTo(380, iy + 380);
  ctx.bezierCurveTo(420, iy + 230, 470, iy + 120, 520, iy + 115);
  ctx.bezierCurveTo(575, iy + 110, 600, iy + 250, 640, iy + 300);
  ctx.bezierCurveTo(670, iy + 270, 700, iy + 260, 740, iy + 300);
  ctx.lineTo(W, iy + 380); ctx.lineTo(380, iy + 400); ctx.fill();
  // left hills
  ctx.fillStyle = '#5d574d';
  ctx.beginPath(); ctx.moveTo(0, iy + 300);
  ctx.bezierCurveTo(80, iy + 250, 180, iy + 280, 260, iy + 360);
  ctx.lineTo(260, iy + 420); ctx.lineTo(0, iy + 420); ctx.fill();
  // sea
  const sea = ctx.createLinearGradient(0, iy + 380, 0, iy + ih);
  sea.addColorStop(0, '#9b937f'); sea.addColorStop(1, '#6f6857');
  ctx.fillStyle = sea;
  ctx.beginPath(); ctx.moveTo(0, iy + 400); ctx.lineTo(W, iy + 380); ctx.lineTo(W, iy + ih); ctx.lineTo(0, iy + ih); ctx.fill();
  ctx.strokeStyle = 'rgba(230,225,210,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const y = iy + 410 + r() * 260; const x = r() * W; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 + r() * 50, y); ctx.stroke(); }
  // beach curve and city
  ctx.fillStyle = '#d8cfbb';
  ctx.beginPath(); ctx.moveTo(0, iy + 470);
  ctx.quadraticCurveTo(250, iy + 460, 520, iy + 395); ctx.lineTo(540, iy + 400);
  ctx.quadraticCurveTo(260, iy + 500, 0, iy + 560); ctx.fill();
  for (let i = 0; i < 34; i++) {
    const t = i / 34; const bx = t * 520; const by = iy + 470 - t * 75 - (1 - t) * 10;
    const bh = 30 + r() * 70 * (1 - t * 0.6); const bw = 10 + r() * 14;
    ctx.fillStyle = `rgb(${110 + r() * 50},${105 + r() * 45},${95 + r() * 40})`;
    ctx.fillRect(bx, by - bh, bw, bh);
  }
  // grain
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) { const k = (r() - 0.5) * 16; img.data[i] += k; img.data[i + 1] += k; img.data[i + 2] += k * 0.9; }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(60,50,40,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(1, iy, W - 2, ih);
  return tex(c, { wrap: false });
}

export function pagesTexture() {
  const [c, ctx] = cnv(64, 256);
  ctx.fillStyle = '#f1eadb'; ctx.fillRect(0, 0, 64, 256);
  for (let x = 0; x < 64; x += 2) { ctx.fillStyle = `rgba(120,100,70,${0.08 + Math.random() * 0.12})`; ctx.fillRect(x, 0, 1, 256); }
  return tex(c, { wrap: false });
}

export function kraftTexture() {
  const W = 768, H = 512;
  const [c, ctx] = cnv(W, H);
  const img = ctx.createImageData(W, H);
  const n = makeNoise(41);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = fbm(n, x / 30, y / 30, 512, 4), g = n(x / 1.5, y / 1.5, 512);
    const v = 0.9 + (f - 0.5) * 0.18 + (g - 0.5) * 0.08;
    const i = (y * W + x) * 4;
    img.data[i] = 210 * v; img.data[i + 1] = 176 * v; img.data[i + 2] = 128 * v; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // flap
  ctx.strokeStyle = 'rgba(110,80,40,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2, H * 0.58); ctx.lineTo(W, 0); ctx.stroke();
  ctx.fillStyle = 'rgba(80,55,25,0.08)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2, H * 0.58); ctx.lineTo(W, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(110,80,40,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W * 0.42, H * 0.5); ctx.moveTo(W, H); ctx.lineTo(W * 0.58, H * 0.5); ctx.stroke();
  return tex(c, { wrap: false });
}

export function sealTexture() {
  const [c, ctx] = cnv(256, 256);
  const g = ctx.createRadialGradient(110, 100, 10, 128, 128, 128);
  g.addColorStop(0, '#9a5a2c'); g.addColorStop(0.8, '#6e3518'); g.addColorStop(1, '#4a220e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(40,15,5,0.6)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(128, 128, 92, 0, 7); ctx.stroke();
  ctx.shadowColor = 'rgba(255,200,150,0.35)'; ctx.shadowOffsetY = -2; ctx.shadowOffsetX = -2;
  drawPalmLogo(ctx, 128, 132, 120, '#4a200c', { swoosh: true });
  return tex(c, { wrap: false });
}

export function placematTexture() {
  const S = 512;
  const [c, ctx] = cnv(S, S);
  ctx.clearRect(0, 0, S, S);
  const r = rng(8);
  for (let rad = 250; rad > 4; rad -= 9) {
    for (let a = 0; a < Math.PI * 2; a += 0.06) {
      const k = 0.8 + r() * 0.3;
      ctx.strokeStyle = `rgb(${190 * k},${150 * k},${100 * k})`;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(S / 2, S / 2, rad, a, a + 0.07); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(70,45,20,0.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, rad - 4.5, 0, 7); ctx.stroke();
  }
  return tex(c, { wrap: false });
}

// ---------- vegetation (alpha) ----------
export function frondTexture(seed = 1) {
  const W = 256, H = 1024;
  const [c, ctx] = cnv(W, H);
  const r = rng(seed);
  const N = 64;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const y = H - 30 - t * (H - 50);
    const len = Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95)) * 112 + 14;
    for (const side of [-1, 1]) {
      const a = (0.95 - t * 0.35) + (r() - 0.5) * 0.15;
      const tx = W / 2 + side * Math.sin(a) * len, ty = y - Math.cos(a) * len;
      const wv = 7 * (1 - t * 0.4);
      const h = 95 + r() * 20, s = 40 + r() * 15, l = 24 + r() * 14;
      ctx.fillStyle = `hsl(${h},${s}%,${l}%)`;
      ctx.beginPath();
      ctx.moveTo(W / 2, y);
      const mx = (W / 2 + tx) / 2, my = (y + ty) / 2;
      ctx.quadraticCurveTo(mx - side * wv * 0.3, my - wv, tx, ty);
      ctx.quadraticCurveTo(mx + side * wv * 0.3, my + wv, W / 2, y + 8);
      ctx.fill();
      ctx.strokeStyle = `hsla(${h},${s}%,${l + 14}%,0.5)`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.lineTo(tx, ty); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#7a7a3a'; ctx.lineCap = 'round';
  for (let i = 0; i < 20; i++) { const t0 = i / 20, t1 = (i + 1) / 20; ctx.lineWidth = 7 * (1 - t0) + 1.5; ctx.beginPath(); ctx.moveTo(W / 2, H - t0 * H); ctx.lineTo(W / 2, H - t1 * H); ctx.stroke(); }
  const t = tex(c, { wrap: false });
  return t;
}

export function trunkTexture() {
  const [c, ctx] = cnv(256, 512);
  const r = rng(3);
  ctx.fillStyle = '#857057'; ctx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 14 + r() * 8) {
    ctx.fillStyle = `rgba(50,35,20,${0.35 + r() * 0.3})`;
    ctx.fillRect(0, y, 256, 3 + r() * 3);
    ctx.fillStyle = `rgba(200,180,150,${0.1 + r() * 0.15})`;
    ctx.fillRect(0, y + 5, 256, 4);
  }
  for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.12})`; ctx.fillRect(r() * 256, r() * 512, 2 + r() * 10, 1 + r() * 4); }
  return tex(c);
}

export function broadLeafTexture({ kind = 'banana', seed = 2 } = {}) {
  const W = 256, H = kind === 'banana' ? 1024 : 256;
  const [c, ctx] = cnv(W, H);
  const r = rng(seed);
  if (kind === 'banana') {
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#2f6a24'); g.addColorStop(0.5, '#4f9a33'); g.addColorStop(1, '#2c6322');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(W / 2, H - 4);
    for (let i = 0; i <= 40; i++) { const t = i / 40; const w = Math.pow(Math.sin(Math.PI * t), 0.6) * 118; ctx.lineTo(W / 2 + w, H - 4 - t * (H - 8)); }
    for (let i = 40; i >= 0; i--) { const t = i / 40; const w = Math.pow(Math.sin(Math.PI * t), 0.6) * 118; ctx.lineTo(W / 2 - w, H - 4 - t * (H - 8)); }
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,230,140,0.35)'; ctx.lineWidth = 1.2;
    for (let y = 30; y < H - 30; y += 10) { ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.lineTo(4, y - 40); ctx.moveTo(W / 2, y); ctx.lineTo(W - 4, y - 40); ctx.stroke(); }
    ctx.strokeStyle = '#b9d58a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W / 2, H); ctx.lineTo(W / 2, 10); ctx.stroke();
    // tears
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 7; i++) { const y = 120 + r() * (H - 240); const s = r() < 0.5 ? -1 : 1; ctx.beginPath(); ctx.moveTo(W / 2 + s * (20 + r() * 50), y); ctx.lineTo(W / 2 + s * 130, y - 50); ctx.lineTo(W / 2 + s * 130, y - 40); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
  } else if (kind === 'heart') {
    ctx.fillStyle = '#3f8a2d';
    ctx.beginPath(); ctx.moveTo(128, 240);
    ctx.bezierCurveTo(20, 170, 0, 60, 70, 30); ctx.bezierCurveTo(100, 15, 125, 35, 128, 60);
    ctx.bezierCurveTo(131, 35, 156, 15, 186, 30); ctx.bezierCurveTo(256, 60, 236, 170, 128, 240); ctx.fill();
    ctx.fillStyle = 'rgba(220,240,150,0.35)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(70 + r() * 110, 70 + r() * 120, 8 + r() * 16, 4 + r() * 8, r() * 3, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(200,230,140,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(128, 60); ctx.lineTo(128, 232); ctx.stroke();
  } else { // ovate tree leaf
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#3e7a2a'); g.addColorStop(1, '#6fae3e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(128, 250);
    ctx.bezierCurveTo(30, 200, 40, 40, 128, 6); ctx.bezierCurveTo(216, 40, 226, 200, 128, 250); ctx.fill();
    ctx.strokeStyle = 'rgba(210,230,150,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(128, 250); ctx.lineTo(128, 10); ctx.stroke();
  }
  return tex(c, { wrap: false });
}

export function heliconiaTexture() {
  const W = 256, H = 512;
  const [c, ctx] = cnv(W, H);
  // leaves
  ctx.fillStyle = '#2f6e25';
  for (const [x0, x1, y1] of [[128, 30, 120], [128, 230, 90], [128, 60, 40]]) {
    ctx.beginPath(); ctx.moveTo(x0, H); ctx.quadraticCurveTo((x0 + x1) / 2 - 30, y1 + 150, x1, y1); ctx.quadraticCurveTo((x0 + x1) / 2 + 30, y1 + 200, x0 + 6, H); ctx.fill();
  }
  // stem
  ctx.strokeStyle = '#4e7a2a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(128, H); ctx.lineTo(128, 120); ctx.stroke();
  // bracts
  for (let i = 0; i < 6; i++) {
    const y = 330 - i * 40; const s = i % 2 ? 1 : -1; const len = 70 - i * 7;
    const g = ctx.createLinearGradient(128, y, 128 + s * len, y - 30);
    g.addColorStop(0, '#b3101a'); g.addColorStop(0.7, '#e8202a'); g.addColorStop(1, '#f0c040');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(128, y + 14);
    ctx.quadraticCurveTo(128 + s * len * 0.6, y + 20, 128 + s * len, y - 34);
    ctx.quadraticCurveTo(128 + s * len * 0.4, y - 8, 128, y - 10); ctx.fill();
  }
  return tex(c, { wrap: false });
}

export function petalTexture(hue = 8) {
  const [c, ctx] = cnv(256, 256);
  const g = ctx.createRadialGradient(128, 250, 4, 128, 250, 250);
  g.addColorStop(0, `hsl(${hue - 10},90%,22%)`); g.addColorStop(0.25, `hsl(${hue},92%,45%)`); g.addColorStop(1, `hsl(${hue + 14},96%,58%)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(128, 256);
  ctx.bezierCurveTo(10, 200, -10, 40, 80, 14); ctx.quadraticCurveTo(128, 30, 176, 14); ctx.bezierCurveTo(266, 40, 246, 200, 128, 256); ctx.fill();
  ctx.strokeStyle = `hsla(${hue + 20},100%,75%,0.25)`; ctx.lineWidth = 1.5;
  for (let a = -1; a <= 1; a += 0.15) { ctx.beginPath(); ctx.moveTo(128, 250); ctx.quadraticCurveTo(128 + a * 60, 150, 128 + a * 110, 40); ctx.stroke(); }
  return tex(c, { wrap: false });
}

export function glowTexture(inner = 'rgba(255,220,160,1)', outer = 'rgba(255,160,60,0)') {
  const [c, ctx] = cnv(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, outer);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = tex(c, { wrap: false });
  return t;
}

export function fabricTexture() {
  return noiseTexture({ w: 256, h: 256, base: [236, 226, 204], amp: 6, scale: 4, fine: 14, seed: 66 });
}

export function phoneScreenTexture() {
  const [c, ctx] = cnv(256, 512);
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, '#0d1320'); g.addColorStop(0.5, '#05070b'); g.addColorStop(1, '#0a0f18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.lineTo(0, 260); ctx.fill();
  return tex(c, { wrap: false });
}

// phone lock screen: beach wallpaper, clock and a notification card
export function phoneLockTexture() {
  const W = 512, H = 1056;
  const [c, ctx] = cnv(W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#173f6b'); sky.addColorStop(0.42, '#e98a4f'); sky.addColorStop(0.55, '#f7c27a');
  sky.addColorStop(0.56, '#1f6f86'); sky.addColorStop(1, '#0c3346');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun + reflection
  const sg = ctx.createRadialGradient(W * 0.62, H * 0.53, 4, W * 0.62, H * 0.53, 120);
  sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(0.2, 'rgba(255,200,120,0.8)'); sg.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,210,140,0.55)';
  for (let i = 0; i < 26; i++) { const y = H * 0.565 + i * 9; const w = 70 - i * 2 + Math.random() * 30; ctx.fillRect(W * 0.62 - w / 2, y, w, 3); }
  // island + palm silhouette
  ctx.fillStyle = '#0d2530';
  ctx.beginPath(); ctx.moveTo(0, H * 0.56); ctx.quadraticCurveTo(W * 0.18, H * 0.5, W * 0.38, H * 0.56); ctx.fill();
  drawPalmLogo(ctx, W * 0.2, H * 0.74, 380, 'rgba(8,18,22,0.92)', { swoosh: false });
  // clock
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.textAlign = 'center';
  ctx.font = '600 34px "Manrope", system-ui, sans-serif';
  ctx.fillText('Wednesday, December 2', W / 2, 150);
  ctx.font = '700 150px "Manrope", system-ui, sans-serif';
  ctx.fillText('18:42', W / 2, 290);
  // dynamic island
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.roundRect(W / 2 - 70, 28, 140, 40, 20); ctx.fill();
  // notification
  ctx.fillStyle = 'rgba(245,240,235,0.82)'; ctx.beginPath(); ctx.roundRect(28, H - 300, W - 56, 128, 30); ctx.fill();
  ctx.fillStyle = '#d9a649'; ctx.beginPath(); ctx.roundRect(50, H - 276, 64, 64, 16); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 34px "Manrope", sans-serif'; ctx.fillText('JP', 82, H - 232);
  ctx.textAlign = 'left'; ctx.fillStyle = '#1d1d1f';
  ctx.font = '700 30px "Manrope", sans-serif'; ctx.fillText('Skills', 132, H - 250);
  ctx.font = '500 26px "Manrope", sans-serif'; ctx.fillStyle = '#3a3a3c'; ctx.fillText('Tap to see my stack ✨', 132, H - 212);
  ctx.textAlign = 'right'; ctx.font = '500 22px "Manrope", sans-serif'; ctx.fillStyle = '#6e6e73'; ctx.fillText('now', W - 52, H - 250);
  // home indicator
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(W / 2 - 80, H - 34, 160, 9, 5); ctx.fill();
  return tex(c, { wrap: false });
}

// ---------- caipirinha bits ----------
// lime cross-section: rind, white pith ring, juicy segments
export function limeTexture() {
  const [c, x] = cnv(256, 256);
  const cx = 128, cy = 128, R = 126;
  x.fillStyle = '#3f7a1c'; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#e9f3c8'; x.beginPath(); x.arc(cx, cy, R * 0.9, 0, Math.PI * 2); x.fill();
  const r = rng(11);
  const N = 9;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2 + 0.05, a1 = ((i + 1) / N) * Math.PI * 2 - 0.05;
    const g = x.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 0.85);
    g.addColorStop(0, '#d6eb8a'); g.addColorStop(1, '#a9cf45');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(cx + Math.cos((a0 + a1) / 2) * R * 0.1, cy + Math.sin((a0 + a1) / 2) * R * 0.1);
    x.arc(cx, cy, R * 0.83, a0, a1); x.closePath(); x.fill();
    // juice vesicles
    for (let k = 0; k < 40; k++) {
      const a = a0 + r() * (a1 - a0), d = R * (0.2 + r() * 0.6);
      x.fillStyle = `rgba(240,255,190,${0.25 + r() * 0.35})`;
      x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + r() * 3, 1 + r() * 1.5, a, 0, Math.PI * 2); x.fill();
    }
  }
  x.fillStyle = '#eef6d4'; x.beginPath(); x.arc(cx, cy, R * 0.1, 0, Math.PI * 2); x.fill();
  return tex(c, { wrap: false });
}

// green/white candy stripes for the paper straw
export function strawTexture() {
  const [c, x] = cnv(32, 128);
  x.fillStyle = '#f7f4ea'; x.fillRect(0, 0, 32, 128);
  x.fillStyle = '#3e9a3a';
  for (let i = 0; i < 4; i++) { x.save(); x.translate(0, i * 32); x.beginPath(); x.moveTo(0, 0); x.lineTo(32, 16); x.lineTo(32, 30); x.lineTo(0, 14); x.closePath(); x.fill(); x.restore(); }
  return tex(c, { repeat: [1, 3] });
}
