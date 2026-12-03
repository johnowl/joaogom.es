// 1) slow machine (CPU throttled): the governor should lower resolution / drop effects
// 2) with a section open the scene should stop being redrawn
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
await p.goto('http://localhost:5173/?t=20', { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true && window.__debug', { timeout: 60000 });
const snap = () => p.evaluate(() => { const d = window.__debug; return { pr: +d.renderer.getPixelRatio().toFixed(2), bokeh: d.bokeh.enabled, bloom: d.bloom.enabled, shadowEvery: d.Q.shadowEvery }; });
console.log('tier', await p.evaluate(() => window.__debug.tierInfo.name), 'start', await snap());
const cdp = await p.createCDPSession();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 20 });
for (let i = 0; i < 4; i++) { await new Promise((r) => setTimeout(r, 4000)); console.log('throttled', i, await snap()); }
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
// modal pause: count renders
await p.evaluate(() => { const d = window.__debug; window.__renders = 0; const r = d.composer.render.bind(d.composer); d.composer.render = (...a) => { window.__renders++; return r(...a); }; });
await p.click('.label[data-section="projects"]');
await new Promise((r) => setTimeout(r, 1500));
const a = await p.evaluate(() => window.__renders); await new Promise((r) => setTimeout(r, 2000));
const c = await p.evaluate(() => window.__renders);
console.log('renders during 2s with modal open:', c - a);
await p.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 1000));
const d0 = await p.evaluate(() => window.__renders); await new Promise((r) => setTimeout(r, 1000));
console.log('renders during 1s after closing:', (await p.evaluate(() => window.__renders)) - d0, 'errors', errs);
await b.close();
