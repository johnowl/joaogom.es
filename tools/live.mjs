import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 900 });
const logs = []; page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(m.text()); }); page.on('pageerror', e => logs.push('pageerror '+e.message));
await page.goto(process.argv[2] || 'http://localhost:5173/', { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 60000 });
await new Promise(r => setTimeout(r, 17500));
const seated = await page.evaluate(() => document.body.classList.contains('seated'));
await page.screenshot({ path: 'shots/live-seated.png' });
// click the book via its label & then close with Escape
await page.click('.label[data-section="projects"]'); await new Promise(r => setTimeout(r, 1200));
const open = await page.evaluate(() => document.getElementById('modal').classList.contains('open'));
await page.screenshot({ path: 'shots/live-projects.png' });
await page.keyboard.press('Escape'); await new Promise(r => setTimeout(r, 600));
const closed = !(await page.evaluate(() => document.getElementById('modal').classList.contains('open')));
// click directly on the envelope in 3D
const r = await page.evaluate(() => { const b = document.querySelector('.label[data-section="contact"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height + 60]; });
let kind0 = '';
for (const dy of [20, 40, 70, 100, 130]) {
  await page.mouse.move(r[0], r[1] - 60 + dy); await new Promise(q => setTimeout(q, 900));
  const p = await page.evaluate(() => document.body.style.cursor || document.querySelector('canvas').style.cursor);
  if (p === 'pointer') { await page.mouse.click(r[0], r[1] - 60 + dy); kind0 = 'hit@' + dy; break; }
}
console.log('pointer test', kind0);
await new Promise(q => setTimeout(q, 1200));
const kind = await page.evaluate(() => document.getElementById('modal').dataset.kind);
console.log({ seated, open, closed, clickedKind: kind, logs });
await browser.close();
