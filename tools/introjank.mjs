// logs long frames during the intro walk (frame time + story time + camera step)
import puppeteer from 'puppeteer-core';
const url = process.argv[2] || 'http://localhost:5173/';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage();
await p.setViewport({ width: 1512, height: 945, deviceScaleFactor: 2 });
await p.evaluateOnNewDocument(() => {
  window.__frames = []; let last = 0;
  const f = (t) => { if (last) window.__frames.push([+(t - last).toFixed(1), +(performance.now() / 1000).toFixed(2)]); last = t; requestAnimationFrame(f); };
  requestAnimationFrame(f);
});
await p.goto(url, { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 60000 });
const t0 = await p.evaluate(() => performance.now() / 1000);
await new Promise((r) => setTimeout(r, 16000));
const fr = await p.evaluate((t0) => window.__frames.filter((f) => f[1] >= t0), t0);
const long = fr.filter((f) => f[0] > 25).map(([ms, t]) => `${ms}ms @${(t - t0).toFixed(2)}s`);
const avg = fr.reduce((s, f) => s + f[0], 0) / fr.length;
console.log(`frames ${fr.length}, avg ${avg.toFixed(1)}ms, long(>25ms) ${long.length}:`, long.join(', '));
await b.close();
