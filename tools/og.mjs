// renders the social preview image (public/og.jpg) from the seated view, without the HTML overlay
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
await p.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await p.goto(`http://localhost:5173/?t=${process.argv[2] || 16}&freeze`, { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 45000 });
await new Promise(r => setTimeout(r, 3000));
await p.addStyleTag({ content: '#hud,#intro,#bottom,#labels,#loader{display:none!important}' });
await new Promise(r => setTimeout(r, 300));
await p.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 86 });
await b.close();
