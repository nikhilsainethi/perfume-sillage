// Sets each cut-out bottle on the rendered plaster stage and writes web sizes for everything.
// node compose.mjs <work dir> <repo>/public/bottles [photos]
//   <work dir>/bl/final  renders from flacons.py, including plate.png
//   <work dir>/cut       cut-outs from cut.swift, named <perfume id>.png
// Needs the sharp package.
import sharp from 'sharp'; import { readdirSync, mkdirSync, statSync } from 'node:fs';
const [S, OUT] = process.argv.slice(2); const W = 880, H = 1100, BASE = 957; // BASE: y where rendered bottles touch the ground
mkdirSync(OUT + '/photo', { recursive: true });
const HT = { 'coco-mademoiselle': 600, 'chanel-no5': 640, 'the-one': 640, 'knize-ten-toilet-water': 620, shalimar: 740, eros: 700, 'chanel-allure-homme': 660, 'calvin-klein-obsession-for-men': 690, 'eau-sauvage': 690, 'terre-dhermes': 690, 'guerlain-vetiver': 700,
  'a-men': 660, aventus: 680, 'bvlgari-aqva-pour-homme-marine': 540, 'byredo-oud-immortel': 620, 'calvin-klein-eternity-for-men': 640, 'hypnotic-poison': 620, 'luna-rossa-carbon': 680 };
// colour casts from the original light, eased back
const TONE = { shalimar: { saturation: .78, hue: -16 }, 'davidoff-cool-water-woman': { saturation: .78 } };
// how much of the bottle's width touches the ground, where it is not most of it
const FOOT = { 'bvlgari-aqva-pour-homme-marine': .42, 'hypnotic-poison': .62 };
const plate = await sharp(S + '/bl/final/plate.png').removeAlpha().toBuffer();
const skip = new Set(['light-blue', 'santal-33']);
const web = async (buf, name) => { await sharp(buf).webp({ quality: 82, smartSubsample: true }).toFile(`${OUT}/${name}.webp`); await sharp(buf).resize(264).sharpen({ sigma: .5 }).webp({ quality: 80 }).toFile(`${OUT}/${name}-s.webp`); };
const jobs = [];
for (const f of readdirSync(S + '/cut').filter(f => f.endsWith('.png'))) { const id = f.slice(0, -4); if (skip.has(id)) continue; jobs.push((async () => {
  let h = HT[id] ?? 760; const src = (TONE[id] ? sharp(await sharp(`${S}/cut/${f}`).modulate(TONE[id]).png().toBuffer()) : sharp(`${S}/cut/${f}`)).trim({ threshold: 1 }); const { info } = await src.toBuffer({ resolveWithObject: true });
  if (info.width / info.height * h > 610) h = Math.round(610 * info.height / info.width);
  // soften the cut edge by a hair so it does not read as scissors
  const b = await src.resize({ height: h, kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const { width: w, height: hh } = b.info;
  const al = await sharp(b.data, { raw: b.info }).extractChannel(3).blur(.7).linear(1.35, -46).raw().toBuffer(); for (let i = 0; i < al.length; i++) b.data[i * 4 + 3] = Math.min(b.data[i * 4 + 3], al[i]);
  const bottle = await sharp(b.data, { raw: b.info }).png().toBuffer();
  const x = Math.round((W - w) / 2), y = BASE - hh;
  const sh = (rx, ry, cx, cy, o, bl) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2b2620" fill-opacity="${o}"/></svg>`)).blur(bl).png().toBuffer();
  const cx = W / 2, g = w * (FOOT[id] ?? 1); const [a, c, d] = await Promise.all([sh(w * .62, 26, cx + w * .16, BASE + 2, .20, 22), sh(g * .50, 9, cx + 4, BASE - 1, .42, 7), sh(g * .47, 3, cx, BASE, .5, 2)]);
  const buf = await sharp(plate).composite([{ input: a }, { input: c }, { input: d }, { input: bottle, left: x, top: y }]).png().toBuffer();
  await web(buf, 'photo/' + id);
})()); }
if (process.argv[4] !== 'photos') for (const f of readdirSync(S + '/bl/final').filter(f => /^[a-z]+-[a-z]+\.png$/.test(f))) jobs.push(web(`${S}/bl/final/${f}`, f.slice(0, -4)));
await Promise.all(jobs);
const tot = (d) => readdirSync(d).reduce((s, f) => s + (statSync(`${d}/${f}`).isFile() ? statSync(`${d}/${f}`).size : 0), 0);
console.log('archive', readdirSync(OUT).length, (tot(OUT) / 1e6).toFixed(2) + 'MB', 'photo', readdirSync(OUT + '/photo').length, (tot(OUT + '/photo') / 1e6).toFixed(2) + 'MB');
