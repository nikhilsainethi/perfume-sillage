import type nozzles from './nozzles.json';

export type EditionFamily = keyof typeof nozzles;
export type Atomizer = (typeof nozzles)[EditionFamily];
export const pressTime = 305;
export const revealTime = 485;
export const endTime = 1180;

export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const smooth = (a: number, b: number, t: number) => {
  const p = clamp((t - a) / (b - a));
  return p * p * (3 - 2 * p);
};

export function uncap(jet: Atomizer, ms: number) {
  const settle = smooth(0, pressTime, ms);
  const pull = smooth(pressTime + 50, 755, ms);
  return {
    scale: 1 - .2 * settle + .54 * pull ** 2,
    y: .1 * settle + .06 * pull,
    roll: -jet.lean * .87 * settle + 8 * pull,
    blur: pull * 16,
    alpha: 1 - smooth(375, 620, ms),
  };
}

// Project the Blender nozzle position into the rotated browser composition.
// Coordinates are fractions of the 4:5 bottle box, before device pixel ratio.
export function releasePoint(jet: Atomizer) {
  const pose = uncap(jet, pressTime);
  const u = (jet.port[0] + jet.stroke[0] - .5) * .8;
  const v = jet.port[1] + jet.stroke[1] - .5;
  const a = pose.roll * Math.PI / 180;
  return {
    x: .5 + (u * Math.cos(a) - v * Math.sin(a)) * pose.scale / .8,
    y: .5 + pose.y + (u * Math.sin(a) + v * Math.cos(a)) * pose.scale,
  };
}

export function actuate(el: HTMLElement, jet: Atomizer, ms: number) {
  const lift = 1 - (1 - clamp((ms - 56) / 214)) ** 3;
  const fly = smooth(310, 655, ms);
  const travel = 13 * lift + 17 * fly;
  const stroke = smooth(228, pressTime, ms) - smooth(388, 485, ms);
  const [x, y] = jet.stroke;
  const pump = el.children[1] as HTMLElement;
  const cap = el.children[2] as HTMLElement;
  pump.style.transform = `translate3d(${x * 100 * stroke}%,${y * 100 * stroke}%,0)`;
  cap.style.transformOrigin = `${jet.port[0] * 100}% ${jet.port[1] * 100}%`;
  cap.style.transform = `translate3d(${-x * 100 * travel}%,${-y * 100 * travel}%,0) rotate(${lift * 8 + fly * 36}deg)`;
  cap.style.opacity = String(1 - smooth(302, 498, ms));
}
