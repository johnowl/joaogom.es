import puppeteer from 'puppeteer-core';
const [,, outPrefix='shots/s', ...times] = process.argv;
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
const vp = (process.env.VP||'1600x900').split('x').map(Number);
await page.setViewport({ width: vp[0], height: vp[1], deviceScaleFactor: 1, isMobile: !!process.env.MOBILE, hasTouch: !!process.env.MOBILE });
const logs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(m.type()+': '+m.text()); });
page.on('pageerror', e => logs.push('pageerror: '+e.message));
for (const t of (times.length ? times : ['0'])) {
  const [tt, extra=''] = t.split('|');
  const t0 = Date.now();
  await page.goto(`http://localhost:5173/?t=${tt}&freeze${extra}`, { waitUntil: 'load' });
  try { await page.waitForFunction('window.__ready === true', { timeout: 45000 }); } catch (e) { logs.push('timeout ready'); }
  await new Promise(r => setTimeout(r, 2500));
  const fps = await page.evaluate(() => new Promise(res => { let n=0; const s=performance.now(); function f(){ n++; if (performance.now()-s<2000) requestAnimationFrame(f); else res(n/2); } requestAnimationFrame(f); }));
  const m = extra.match(/open=(\d)/);
  if (m) { await page.evaluate(i => document.querySelectorAll('.chip')[i].click(), +m[1]); await new Promise(r => setTimeout(r, 1500)); }
  const h = extra.match(/hover=(\d+),(\d+)/);
  if (h) { await page.mouse.move(+h[1], +h[2]); await new Promise(r => setTimeout(r, 800)); }
  await page.screenshot({ path: `${outPrefix}-${tt}${m ? '-o'+m[1] : ''}${h ? '-h' : ''}.png` });
  console.log(`t=${tt} load+wait ${(Date.now()-t0)/1000}s fps~${fps}`);
}
console.log(logs.slice(0,30).join('\n'));
await browser.close();
