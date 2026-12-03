// seated view at 2x, cropped around the flowers, to inspect the depth-of-field edges
import puppeteer from 'puppeteer-core';
const out = process.argv[2] || 'shots/dof.png';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage();
await p.setViewport({ width: 1512, height: 945, deviceScaleFactor: 2 });
await p.goto('http://localhost:5173/?t=20&q=high', { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 60000 });
await new Promise((r) => setTimeout(r, 4500));
await p.screenshot({ path: out, clip: { x: 560, y: 180, width: 420, height: 320 } });
await b.close();
