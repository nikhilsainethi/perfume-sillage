// Prints the words on the wall and the label of the visitor's own bottle.
// node words.mjs <labels dir>   (needs playwright-core and Chrome)
import { chromium } from 'playwright-core';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 5200, height: 1500 } });
await p.setContent(`<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@500&family=Newsreader:opsz,wght@6..72,500&display=block" rel="stylesheet"><style>body{margin:0;background:transparent}#w{position:absolute;padding:60px;background:#fff;color:#000;font:500 1000px/1.4 Newsreader;letter-spacing:-.035em}#l{position:absolute;left:0;top:0;width:1050px;height:1200px;box-sizing:border-box;background:#fbf9f3;border-radius:60px;color:#1d1c19;display:flex;flex-direction:column;align-items:center;justify-content:center;font:500 210px/1.02 Newsreader;letter-spacing:-.01em;text-align:center}small{font:500 62px/1.2 'Instrument Sans';letter-spacing:0;margin-top:.8em;color:#55524a}</style><div id="w">Sillage</div>`);
await p.evaluate(() => Promise.all([document.fonts.load('500 100px Newsreader'), document.fonts.load('500 62px "Instrument Sans"')]));
await p.waitForTimeout(200);
for (const [i, word] of ['Perfume', 'Bergamot', 'Lavender', 'Jasmine'].entries()) { await p.evaluate((t) => { document.getElementById('w').textContent = t; }, word); await p.locator('#w').screenshot({ path: `${out}/word${i}.png` }); }
await p.evaluate(() => { document.body.innerHTML = '<div id="l"><span>Your<br>own</span><small>Blended here</small></div>'; }); await p.waitForTimeout(100); await p.locator('#l').screenshot({ path: `${out}/e.png`, omitBackground: true });
await b.close();
