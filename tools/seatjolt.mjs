// measures how much the view rotates per frame around the moment of sitting, with the mouse off-centre
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage();
await p.setViewport({ width: 1400, height: 800 });
await p.goto('http://localhost:5173/?t=13.6', { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true && window.__debug', { timeout: 45000 });
await p.mouse.move(80, 80); // pointer in the top-left corner
const samples = await p.evaluate(() => new Promise((res) => {
  const { camera, state, bokeh } = window.__debug; const out = []; let prev = camera.quaternion.clone();
  const f = () => {
    const q = camera.quaternion; const ang = 2 * Math.acos(Math.min(1, Math.abs(prev.dot(q)))) * 180 / Math.PI;
    out.push({ t: +state.t.toFixed(2), seated: state.seated, degPerFrame: +ang.toFixed(3), blur: +bokeh.uniforms.maxblur.value.toFixed(4) });
    prev = q.clone();
    if (out.length < 400) requestAnimationFrame(f); else res(out);
  };
  requestAnimationFrame(f);
}));
const first = samples.findIndex((s) => s.seated);
console.log('max deg/frame before seat:', Math.max(...samples.slice(5, first).map((s) => s.degPerFrame)));
console.log('max deg/frame after seat :', Math.max(...samples.slice(first).map((s) => s.degPerFrame)));
console.log(samples.filter((_, i) => i >= first - 3 && i < first + 150 && i % 15 === 0 || i === first));
await b.close();
