// types the Konami code once seated and screenshots the table
import puppeteer from 'puppeteer-core';
const [W, H] = (process.argv[2] || '1600,900').split(',').map(Number);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage(); const logs = [];
p.on('pageerror', (e) => logs.push(e.message)); p.on('console', (m) => m.type() === 'error' && logs.push(m.text()));
await p.setViewport({ width: W, height: H, deviceScaleFactor: 2, isMobile: W < 700, hasTouch: W < 700 });
await p.goto('http://localhost:5173/?t=20', { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 60000 });
await new Promise((r) => setTimeout(r, 2500));
for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await p.keyboard.press(k);
await new Promise((r) => setTimeout(r, 350));
await p.screenshot({ path: `shots/konami-mid-${W}.png` });
await new Promise((r) => setTimeout(r, 1500));
await p.screenshot({ path: `shots/konami-${W}.png` });
console.log('errors', logs);
await b.close();
