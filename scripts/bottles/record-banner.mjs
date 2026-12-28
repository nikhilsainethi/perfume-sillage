// Records the live banner to video, one stepped frame at a time, so nothing is
// dropped and the loop closes exactly. Three browsers each take a third.
// node record-banner.mjs <url of /#/banner> <out.mp4> <width> <height> [scale]
// Needs playwright-core, Chrome and ffmpeg.
import { chromium } from 'playwright-core';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, out, w, h, scale = '1'] = process.argv.slice(2);
const FPS = 30;
const FRAMES = 451; // four perfumes, each 2.4 s still and 1.36 s turning
const WORKERS = 3;
const dir = mkdtempSync(join(process.env.WORK_DIR ?? tmpdir(), 'banner-'));
const at = (i) => Math.round((i * 1000) / FPS);

async function part(n) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({
    viewport: { width: Math.round(w / scale), height: Math.round(h / scale) },
    deviceScaleFactor: Number(scale),
  });
  const page = await context.newPage();
  const pictures = new Set();
  page.on('requestfinished', (r) => /banner\/(\d{3}|still-\d)\.webp/.test(r.url()) && pictures.add(r.url()));
  await page.clock.install({ time: 0 });
  await page.goto(url, { waitUntil: 'load' });
  await page.clock.pauseAt(1500);
  await page.addStyleTag({ content: '.banner-hint,.banner-play{display:none!important}' });
  // The page's own clock is stopped, so the pictures are counted from out here.
  for (let k = 0; pictures.size < 148; k += 1) {
    if (k > 100) throw new Error(`only ${pictures.size} of 148 pictures arrived`);
    await new Promise((done) => setTimeout(done, 200));
  }
  await new Promise((done) => setTimeout(done, 1200)); // time to decode the last few
  // Line every browser up on the same moment: the middle of the first turn.
  const current = () => page.evaluate(() => [...document.querySelectorAll('.banner-tabs [aria-pressed]')].findIndex((b) => b.ariaPressed === 'true'));
  for (let k = 0; (await current()) !== 1; k += 1) {
    if (k > 400) throw new Error('the banner never turned');
    await page.clock.runFor(16);
  }
  await page.clock.runFor(11984); // three more turns, to the first bottle at rest
  const from = Math.floor((FRAMES * n) / WORKERS);
  const to = Math.floor((FRAMES * (n + 1)) / WORKERS);
  if (from) await page.clock.runFor(at(from));
  for (let i = from; i < to; i += 1) {
    await page.screenshot({ type: 'jpeg', quality: 97, path: join(dir, `${String(i).padStart(4, '0')}.jpg`) });
    await page.clock.runFor(at(i + 1) - at(i));
  }
  await browser.close();
}

await Promise.all(Array.from({ length: WORKERS }, (_, n) => part(n)));
const run = (args) => {
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed');
};
run(['-framerate', String(FPS), '-i', join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-tune', 'grain', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-vf', `scale=${w}:${h}`, out]);
run(['-i', join(dir, '0040.jpg'), '-frames:v', '1', out.replace(/\.mp4$/, '.png')]);
if (!process.env.KEEP) rmSync(dir, { recursive: true });
console.log(out.split('/').pop(), FRAMES, 'frames');
