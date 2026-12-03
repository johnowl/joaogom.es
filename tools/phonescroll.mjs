// opens the Skills phone, scrolls its screen and checks the frame stays put
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage();
const [w, h] = (process.env.VP || '1600x900').split('x').map(Number);
await p.setViewport({ width: w, height: h, isMobile: !!process.env.MOBILE, hasTouch: !!process.env.MOBILE });
await p.goto('http://localhost:5173/?t=16&freeze', { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 45000 }); await new Promise(r => setTimeout(r, 2500));
await p.evaluate(() => document.querySelectorAll('.chip')[2].click()); await new Promise(r => setTimeout(r, 1200));
const top0 = await p.$eval('.phone', e => e.getBoundingClientRect().top);
const info = await p.$eval('.phone-app', e => { e.scrollTop = 160; return { scroll: e.scrollTop, sh: e.scrollHeight, ch: e.clientHeight }; });
await new Promise(r => setTimeout(r, 300));
const top1 = await p.$eval('.phone', e => e.getBoundingClientRect().top);
await p.screenshot({ path: `shots/phone-scroll${process.env.MOBILE ? '-m' : ''}.png` });
console.log({ frameMoved: top1 - top0, ...info });
await b.close();
