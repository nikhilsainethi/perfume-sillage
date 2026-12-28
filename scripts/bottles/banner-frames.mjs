// Encodes the renders from morph.py for the web.
// node banner-frames.mjs <renders dir> <output dir> [--master]   (needs sharp)
// Renders: <renders dir>/mfr/m001..m144.png and mstill/m001,m037,m073,m109.png
// --master keeps near-lossless frames, for recording videos rather than for the site.
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';

const [renders, out, flag] = process.argv.slice(2);
const master = flag === '--master';
mkdirSync(out, { recursive: true });
const n3 = (n) => String(n).padStart(3, '0');

// A plain wall is one long, shallow gradient. WebP flattens it into visible
// blocks unless a little grain gives it something to hold on to.
async function encode(file, name, grain, quality, width) {
  const { data, info } = await sharp(file).removeAlpha().resize(width).raw().toBuffer({ resolveWithObject: true });
  let r = 1;
  for (let i = 0; i < data.length; i += 3) {
    r = (r * 16807) % 2147483647;
    const d = (((r % 1000) / 1000) * 2 - 1) * grain;
    for (let k = 0; k < 3; k += 1) data[i + k] = Math.max(0, Math.min(255, Math.round(data[i + k] + d)));
  }
  // Only the plain dimensions: after a resize `info` also says "premultiplied",
  // and sharp would then divide the colours by an alpha channel that is not there.
  const raw = { width: info.width, height: info.height, channels: 3 };
  const to = `${out}/${name}.webp`;
  await sharp(data, { raw }).webp({ quality, smartSubsample: true }).toFile(to);
  const [a, b] = await Promise.all([file, to].map((f) => sharp(f).removeAlpha().stats()));
  a.channels.slice(0, 3).forEach((c, k) => {
    if (Math.abs(c.mean - b.channels[k].mean) > 2) throw new Error(`${name}: colour moved from the render`);
  });
}

const jobs = [1, 37, 73, 109].map((f, i) => [`mstill/m${n3(f)}.png`, `still-${i}`, 2.4, master ? 97 : 90]);
// phones draw at 1600 wide, so they get their own
if (!master) [1, 37, 73, 109].forEach((f, i) => jobs.push([`mstill/m${n3(f)}.png`, `still-${i}-s`, 2.4, 93, 1600]));
for (let i = 0; i < 144; i += 1) jobs.push([`mfr/m${n3(i + 1)}.png`, n3(i), master ? 2 : 1.3, master ? 96 : 82]);
const missing = jobs.filter(([f]) => !existsSync(`${renders}/${f}`));
if (missing.length) throw new Error(`${missing.length} renders missing, first ${missing[0][0]}`);

const worker = async () => {
  while (jobs.length) {
    const [f, ...rest] = jobs.shift();
    await encode(`${renders}/${f}`, ...rest);
  }
};
await Promise.all(Array.from({ length: 4 }, worker));
// The bare wall at the picture's left edge, for the banner to continue past it.
const edge = await sharp(`${renders}/mstill/m001.png`).removeAlpha().extract({ left: 0, top: 0, width: 60, height: 1350 }).resize(1, 270, { fit: 'fill' }).png().toBuffer();
await sharp(edge).blur(3).resize(8, 270, { fit: 'fill' }).webp({ lossless: true }).toFile(`${out}/wall.webp`);
const files = readdirSync(out);
console.log(files.length, 'files', (files.reduce((s, f) => s + statSync(`${out}/${f}`).size, 0) / 1e6).toFixed(2), 'MB');
