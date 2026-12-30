/** Positions are in bottle spacings. Distances and velocities are in CSS
 * pixels and pixels/ms, so a short flick also works on a wide screen. */
export function snapBottle(start: number, distance: number, speed: number, step: number) {
  const here = start + distance / step;
  const momentum = Math.max(-.27, Math.min(.27, speed * 72 / step));
  const closest = Math.round(start);
  const projected = Math.round(here + momentum);
  if (projected !== closest) return projected;
  const flick = Math.abs(speed) > .38 && Math.abs(distance) >= 14;
  const deliberate = Math.abs(distance) >= Math.min(62, step * .25);
  if ((flick || deliberate) && speed * distance >= 0) return closest + Math.sign(distance);
  return closest;
}
