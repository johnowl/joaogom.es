// camera speed and turn rate per story-time step through the intro (deterministic, no rendering timing involved)
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage();
await p.setViewport({ width: 1512, height: 945 });
await p.goto('http://localhost:5173/?t=0&freeze', { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true && window.__debug', { timeout: 60000 });
const rows = await p.evaluate(() => {
  const { camera, state, updateCamera } = window.__debug; const out = []; const dt = 1 / 60;
  let pp = null, pq = null, pv = 0, pw = 0;
  for (let t = 0; t < 15; t += dt) {
    state.t = t; updateCamera(dt);
    const pos = camera.position.clone(), q = camera.quaternion.clone();
    if (pp) {
      const v = pos.distanceTo(pp) / dt, w = 2 * Math.acos(Math.min(1, Math.abs(q.dot(pq)))) * 180 / Math.PI / dt;
      out.push({ t: +t.toFixed(2), v: +v.toFixed(3), w: +w.toFixed(1), dv: +((v - pv) / dt).toFixed(2), dw: +((w - pw) / dt).toFixed(0) }); pv = v; pw = w;
    }
    pp = pos; pq = q;
  }
  return out;
});
for (const r of rows.filter((_, i) => i % 15 === 0)) console.log(JSON.stringify(r));
console.log('accel spikes', JSON.stringify(rows.filter((r) => Math.abs(r.dv) > 6 || Math.abs(r.dw) > 400).slice(0, 30)));
await b.close();
