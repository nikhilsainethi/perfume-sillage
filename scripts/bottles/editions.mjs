// Build the still and six-column turn sheets for each family. Run from the project
// root with Blender, FFmpeg and cwebp on PATH. Keep intermediate PNGs out of Git.
// node scripts/bottles/editions.mjs /path/to/work [amber fresh floral woody]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve(process.argv[2]);
const out = resolve('public/editions');
const all = ['amber', 'fresh', 'floral', 'woody'];
const sprayOnly = process.argv.includes('--spray');
const touchOnly = process.argv.includes('--touch');
const chosen = sprayOnly || touchOnly ? all : process.argv.length > 3 ? process.argv.slice(3) : all;
const run = (file, ...args) => execFileSync(file, args, { stdio: 'inherit' });
mkdirSync(out, { recursive: true });
if (!sprayOnly && !touchOnly) run(process.execPath, 'scripts/bottles/edition-labels.mjs', target);
const poses = JSON.parse(readFileSync('src/features/home/angles.json','utf8'));
const touch = JSON.parse(readFileSync('src/features/home/angles-touch.json','utf8'));
const render = (family, height, samples, frames) => run(
  'blender', '-b', '--python-exit-code', '1', '-P', 'scripts/bottles/editions.py',
  '--', target, family, String(height), String(samples), frames,
);
const webp = (file, quality, name) => run('cwebp', '-quiet', '-m', '5', '-q', String(quality), file, '-o', out+'/'+name+'.webp');
for (const name of chosen) {
  if (!all.includes(name)) throw new Error(name);
  if (sprayOnly || touchOnly) continue;
  render(name, 1500, 88, '-14');
  webp(target+'/objects/'+name+'_-14.png', 91, name);
}
for (const name of chosen) {
  if (sprayOnly) continue;
  if (!touchOnly) render(name, 600, 24, poses.join(','));
  for (const angles of touchOnly ? [touch] : [poses, touch]) {
    const compact = angles === touch;
    const file = name + (compact ? '-touch-turn' : '-turn');
    const manifest = target+'/'+file+'.txt';
    writeFileSync(manifest, angles.map((angle) => "file 'objects/"+name+"_"+angle+".png'").join('\n'));
    const sheet = target+'/'+file+'.png';
    const filter = (compact ? 'scale=240:300:flags=lanczos,' : '') + 'tile=6x' + angles.length/6;
    run('ffmpeg','-loglevel','error','-y','-f','concat','-i',manifest,'-vf',filter,'-frames:v','1',sheet);
    webp(sheet, compact ? 73 : 78, file);
  }
}
if (touchOnly) process.exit(0);
const jets = 'src/features/home/nozzles.json';
const nozzle = chosen === all ? {} : JSON.parse(readFileSync(jets,'utf8'));
for (const name of chosen) {
  render(name, 1000, 48, 'spray');
  nozzle[name] = JSON.parse(readFileSync(target+'/'+name+'-jet.json','utf8'));
  const sheet = target+'/'+name+'-spray.png';
  const layers = ['open','pump','cap'].flatMap((part) => ['-i',target+'/objects/'+name+'_'+part+'.png']);
  run('ffmpeg','-loglevel','error','-y',...layers,'-filter_complex','hstack=inputs=3','-frames:v','1',sheet);
  webp(sheet, 87, name+'-spray');
}
writeFileSync(jets, JSON.stringify(nozzle,null,2)+'\n');
