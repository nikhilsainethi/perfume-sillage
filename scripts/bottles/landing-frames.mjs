// Encodes the renders from landing.py for the web, into <out>/w (wide) and <out>/t (tall).
// node landing-frames.mjs <renders dir> <out>   (needs sharp)
// Renders: LW/l001..l168 wide frames, LT/l002..l168 every other tall frame,
// LWS and LTS the five stills: the empty room (1) and each bottle at rest (60, 96, 132, 168)
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';

const [renders, out] = process.argv.slice(2);
const n3 = (n) => String(n).padStart(3, '0');
const jobs = [];
for (const [set, frames, stills, step] of [['w', 'LW', 'LWS', 1], ['t', 'LT', 'LTS', 2]]) {
  mkdirSync(`${out}/${set}`, { recursive: true });
  for (let i = step; i <= 168; i += step) jobs.push([`${frames}/l${n3(i)}.png`, `${set}/${n3(i)}`, 1.2, 76]);
  [1, 60, 96, 132, 168].forEach((f, i) => jobs.push([`${stills}/l${n3(f)}.png`, `${set}/still-${i}`, 2.2, 88]));
}

// Plain walls band when they are compressed; a little grain keeps them smooth.
async function encode([file, name, grain, quality]) {
  if (!existsSync(`${renders}/${file}`)) return name;
  const { data, info } = await sharp(`${renders}/${file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let r = 1;
  for (let i = 0; i < data.length; i += 3) {
    r = (r * 16807) % 2147483647;
    const d = (((r % 1000) / 1000) * 2 - 1) * grain;
    for (let k = 0; k < 3; k += 1) data[i + k] = Math.max(0, Math.min(255, Math.round(data[i + k] + d)));
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
    .webp({ quality, smartSubsample: true })
    .toFile(`${out}/${name}.webp`);
}

const missing = [];
const worker = async () => {
  while (jobs.length) {
    const m = await encode(jobs.shift());
    if (m) missing.push(m);
  }
};
await Promise.all(Array.from({ length: 4 }, worker));
for (const set of ['w', 't']) {
  const files = readdirSync(`${out}/${set}`);
  console.log(set, files.length, 'files', (files.reduce((s, f) => s + statSync(`${out}/${set}/${f}`).size, 0) / 1e6).toFixed(2), 'MB');
}
if (missing.length) console.log('not rendered yet:', missing.length);
