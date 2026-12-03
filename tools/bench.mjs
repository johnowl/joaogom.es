// GPU cost per frame (forced sync) for the seated view, toggling features one by one
import puppeteer from 'puppeteer-core';
const [W, H, DPR] = (process.argv[2] || '1920,1080,2').split(',').map(Number);
const url = process.argv[3] || 'http://localhost:5173/?t=20';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage();
await p.setViewport({ width: W, height: H, deviceScaleFactor: DPR });
await p.goto(url, { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true && window.__debug', { timeout: 60000 });
await new Promise((r) => setTimeout(r, 3000));
const res = await p.evaluate(() => {
  const { composer, renderer, bokeh, bloom, scene } = window.__debug;
  const gl = renderer.getContext(); const px = new Uint8Array(4);
  const time = (n = 40) => { for (let i = 0; i < 5; i++) composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now(); for (let i = 0; i < n; i++) { composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / n).toFixed(2); };
  const out = { pr: renderer.getPixelRatio(), calls: 0, tris: 0 };
  renderer.info.autoReset = true; composer.render(); out.calls = renderer.info.render.calls; out.tris = renderer.info.render.triangles;
  out.full = time();
  renderer.shadowMap.autoUpdate = false; out.noShadowUpdate = time(); renderer.shadowMap.autoUpdate = true;
  const be = bokeh.enabled; bokeh.enabled = false; out.noBokeh = time(); bokeh.enabled = be;
  bloom.enabled = false; out.noBloom = time(); bloom.enabled = true;
  const pls = []; scene.traverse((o) => { if (o.isPointLight || o.isSpotLight) pls.push(o); });
  out.lights = pls.length; pls.forEach((l) => (l.visible = false)); out.noPointSpot = time(); pls.forEach((l) => (l.visible = true));
  return out;
});
console.log(JSON.stringify(res));
await b.close();
