import type { Perfume } from '@/domain/types';
import { FAMILY_COLOR } from '@/data/notes';
import { profileShares } from './profile';

export const TRAIL_MS = 3400;
const tau = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Seed the positions once per scent so a replay has the same character. Each
// group of 100 points carries the exact colours and shares shown by the orbit.
export function makeTrail({ id, accords }: Pick<Perfume, 'id' | 'accords'>, layers: number) {
  let state = 1;
  for (const letter of id) state = (Math.imul(state, 31) + letter.charCodeAt(0)) >>> 0;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }

  return profileShares(accords).flatMap(({ family, percent }) =>
    Array.from({ length: layers * percent }, () => {
      const height = random();
      const strand = Math.floor(random() * 3);
      return {
        color: FAMILY_COLOR[family],
        angle: height * tau * 1.35 + strand * tau / 3 + (random() - .5) * .85,
        orbit: .26 + random() * .17,
        level: height * .73 + random() * .07,
        spin: 2.6 + random() * 1.6,
        lift: .29 + random() * .31,
        size: .0016 + Math.pow(random(), 3) * .0075,
        phase: random() * tau,
      };
    }),
  );
}

type Particle = ReturnType<typeof makeTrail>[number];

/** Rotate around the bottle in normalised 3D space, then project through a
 * fixed lens. Keep the printed label clear, even as the front arc passes. */
export function projectParticle(p: Particle, t: number) {
  const angle = p.angle + p.spin * t;
  const radius = p.orbit * (.78 + .30 * Math.sin(Math.PI * t));
  const z = Math.sin(angle) * radius;
  const scale = 1.34 / (1.34 - z);
  const x = Math.cos(angle) * radius * scale;
  const y = (.52 - p.level - p.lift * t + .032 * Math.sin(t * 8 + p.phase)) * scale;
  const edge = clamp((.5 - Math.max(Math.abs(x), Math.abs(y))) / .07);
  const clearance = clamp((Math.hypot(x, y * .8) - .115) / .14);
  const alpha = edge * clearance * (.62 + .76 * z) * clamp(t * 8) * clamp((1 - t) * 3.8);
  return { x: x + .5, y: y + .5, z, radius: p.size * scale, alpha, color: p.color };
}

export function drawTrail(ctx: CanvasRenderingContext2D, points: Particle[], t: number) {
  const { width, height } = ctx.canvas;
  const short = Math.min(width, height);
  ctx.clearRect(0, 0, width, height);
  const visible = points.map((p) => projectParticle(p, t)).filter((p) => p.alpha > .015);
  visible.sort((a, b) => a.z - b.z);
  for (const p of visible) {
    const x = p.x * width, y = p.y * height, r = p.radius * short;
    ctx.fillStyle = p.color;
    // The nearest droplets have a diffuse rim and a small reflected highlight.
    if (p.z > 0 && r > .004 * short) {
      ctx.globalAlpha = p.alpha * .17;
      ctx.beginPath();
      ctx.arc(x, y, r * 2, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
    if (p.z > .08 && r > .005 * short) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x - r * .3, y - r * .35, r * .27, 0, tau);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
