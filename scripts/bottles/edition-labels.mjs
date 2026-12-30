// Print original labels for the four family flacons. Run from the project root.
// node scripts/bottles/edition-labels.mjs <working-directory>
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const dir = resolve(process.argv[2]);
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1120 } });
const names = ['Amber', 'Fresh', 'Floral', 'Woody'];
const faces = await Promise.all(['newsreader', 'instrument-sans'].map(async (name) => {
  const data = await readFile('node_modules/@fontsource-variable/' + name + '/files/' + name + '-latin-standard-normal.woff2');
  return '@font-face{font-family:' + name + ';font-weight:100 900;src:url(data:font/woff2;base64,' + data.toString('base64') + ')}';
}));
await page.setContent(`<html lang="en"><style>
${faces.join('')}
body { margin:0; display:grid; place-content:center; background:#fcf8ee; color:#20170d; text-align:center }
svg { margin: 4px auto 20px; display:block }
h1 { font: 430 380px/1 Newsreader; font-optical-sizing:auto; letter-spacing:-.06em; margin:0 20px 20px 0; }
span { display:block; font:500 75px/1 instrument-sans; text-transform:uppercase; letter-spacing:.24em; padding-left:.24em; }
small { display:block; font:430 44px/1 instrument-sans; letter-spacing:.135em; padding-left:.135em; margin-top:88px; }
</style>
<div>
<svg width="220" height="220" viewBox="-120 -120 240 240" fill="none" stroke="#66461e" stroke-width="3">
${Array.from({length:48},(_,i)=>'<path transform="rotate('+(i*7.5)+')" d="M0,-42V-'+(i%6===0?114:i%2===0?94:78)+'"/>').join('')}
<circle r="28" stroke-width="6"/></svg>
<h1>Sillage</h1><span></span><small>EAU DE PARFUM</small>
</div></html>`);
await page.evaluate(() => document.fonts.ready);
for (const [i, name] of names.entries()) {
  await page.locator('span').evaluate((el, value) => { el.textContent = value; }, 'N° 0' + (i + 1) + '  ' + name);
  await page.screenshot({ path: resolve(dir, name.toLowerCase() + '.png') });
}
await browser.close();
