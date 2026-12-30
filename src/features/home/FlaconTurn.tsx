import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { art } from './editions';
import { actuate, clamp, revealTime, smooth, uncap, type EditionFamily } from './atomizer';
import type { SceneInput } from './liquid';
import nozzles from './nozzles.json';
import angles from './angles.json';
import touchAngles from './angles-touch.json';

const rest = -14;
const columns = 6;

/** Use the full-resolution exposure at rest. During a turn, blend adjacent
 * camera views in premultiplied alpha so the silhouette remains solid. */
function drawAngle(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, poses: number[], yaw: number) {
  const w = sheet.width / columns;
  const h = sheet.height / (poses.length / columns);
  const next = poses.findIndex((angle) => angle >= yaw);
  const i = next === -1 ? poses.length - 2 : Math.max(0, next - 1);
  const weight = clamp((yaw - poses[i]) / (poses[i + 1] - poses[i]));
  const sample = (frame: number, opacity: number) => {
    ctx.globalAlpha = opacity;
    ctx.drawImage(sheet, frame % columns * w, Math.floor(frame / columns) * h, w, h, 0, 0, w, h);
  };
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  sample(i, 1 - weight);
  sample(i + 1, weight);
}

interface Props {
  family: EditionFamily;
  direction: number;
  at: number;
  playing: boolean;
  visible: boolean;
  leaving?: boolean;
  input: React.RefObject<SceneInput>;
}

export function FlaconTurn({ family, at, direction, playing, visible, leaving, input }: Props) {
  const layer = useRef<HTMLSpanElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const parts = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLImageElement | null>(null);
  const nozzle = useRef<HTMLImageElement | null>(null);
  const entered = useRef(0);
  const yaw = useRef(rest);
  const [compact] = useState(() => matchMedia('(hover: none) and (pointer: coarse)').matches);
  // On a swipe, fetch the angles before the heavier still. Cap the wait
  // so even a stalled animation request never blocks the product photo.
  const [deferPhoto, setDeferPhoto] = useState(compact && !!direction && playing);

  useEffect(() => {
    if (!playing || !visible || leaving) return;
    let active = true;
    const load = async (suffix: string, ref: React.RefObject<HTMLImageElement | null>) => {
      if (ref.current) return;
      const image = new Image();
      image.decoding = 'async';
      image.fetchPriority = suffix === '-spray' || deferPhoto ? 'high' : 'low';
      image.src = art(family + suffix);
      try {
        await image.decode();
        if (active) ref.current = image;
      } catch { /* The still remains usable on a slow or failed connection. */ }
    };
    const expose = () => { if (active) setDeferPhoto(false); };
    const timer = deferPhoto ? window.setTimeout(expose, revealTime) : undefined;
    if (!deferPhoto) void load('-spray', nozzle);
    const sequence = load(compact ? '-touch-turn' : '-turn', sheet);
    if (deferPhoto) void sequence.then(expose);
    return () => { active = false; window.clearTimeout(timer); };
  }, [family, leaving, playing, visible, compact, deferPhoto]);

  useLayoutEffect(() => {
    const el = layer.current!;
    const view = canvas.current!;
    const mechanism = parts.current!;
    const jet = nozzles[family];
    if (!playing || !visible) {
      el.removeAttribute('style');
      el.removeAttribute('data-turning');
      el.removeAttribute('data-spraying');
      // Resume at rest. Keep the elapsed time finite for the damped turn.
      entered.current = performance.now() - 10000;
      return;
    }
    const ctx = view.getContext('2d');
    let frame = 0;
    let last = performance.now();
    const canSpray = leaving && nozzle.current;
    const still = photo.current!;
    let assemble = false;
    const startYaw = yaw.current;
    let previous = Number.NaN;
    const tick = (now: number) => {
      // Start the opening on the first available glass, even when a cold
      // connection takes longer to load than the whole cap animation.
      const ready = still.complete && still.naturalWidth > 0;
      if (!at && !entered.current) {
        if (!nozzle.current && !ready) {
          el.style.opacity = '0';
          frame = requestAnimationFrame(tick);
          return;
        }
        entered.current = now;
      }
      const seconds = now / 1000;
      const elapsed = Math.max(0, now - (at || entered.current));
      const dt = clamp((now - last) / 1000, .001, .08);
      last = now;
      const { x, y, drag, drift } = input.current;
      const lift = leaving ? uncap(jet, elapsed) : null;
      // On the very first entrance the stopper seats on the bottle.
      // Skip the assembly if its small exposure arrives after the reveal.
      if (!direction && elapsed < 160 && nozzle.current) assemble = true;
      const seal = assemble ? 1 - smooth(620, 1190, elapsed) : 0;
      // The seated parts can stand in for the full-resolution still while
      // it is downloading. This also covers a missing still.
      const rotating = !!(sheet.current && ctx && Math.abs(yaw.current - rest) > .35);
      const operating = (!!canSpray && elapsed >= 56) || seal > 0 || (!ready && !rotating && !!nozzle.current);
      if (operating && !mechanism.style.getPropertyValue('--parts')) {
        mechanism.style.setProperty('--parts', 'url("' + nozzle.current!.src + '")');
      }
      if (operating) {
        const seat = assemble ? 56 + 168 * (1 - smooth(420, 930, elapsed)) : 56;
        actuate(mechanism, jet, leaving ? elapsed : seat);
      }
      el.toggleAttribute('data-spraying', operating);

      // A new bottle turns towards the lens from deep in the plume.
      // The damped approach gives the heavy glass a single settling motion.
      const age = Math.max(0, elapsed - (direction ? revealTime : 0));
      const focus = smooth(0, direction ? 260 : 440, age);
      const flight = Math.exp(-age / 255) * Math.cos(age / 302);
      const turn = (1 - clamp(age / 1090)) ** 3;
      const target = rest + (x * 16 + drag * 63 + drift * 22) * focus * (1 - seal);
      if (leaving) {
        yaw.current = rest + (startYaw - rest) * (1 - smooth(0, 60, elapsed));
      } else if (turn > .001 && !assemble) {
        yaw.current = target + turn * (direction < 0 ? -62 : 84);
      } else {
        yaw.current += (target - yaw.current) * (1 - Math.exp(-dt * 15));
      }
      const showing = !!(!operating && sheet.current && ctx && (!ready || Math.abs(yaw.current - rest) > .35));
      if (showing && ctx && sheet.current && (!Number.isFinite(previous) || Math.abs(yaw.current - previous) > .06)) {
        drawAngle(ctx, sheet.current, compact ? touchAngles : angles, yaw.current);
        previous = yaw.current;
      }
      el.toggleAttribute('data-turning', showing);
      const control = lift ? 1 - smooth(0, 150, elapsed) : focus * (1 - seal);
      const tx = x * 2.5 * control;
      const ty = (y * 1.7 + Math.sin(seconds * 1.26) * .94 + drift * 6) * control +
        (lift ? lift.y * 100 : flight * (direction ? -14 : 11) + 10 * seal);
      const roll = (x * 3.2 + drag * 11 + Math.sin(seconds * .86) * .8) * control +
        (lift ? lift.roll : (direction || 1) * -42 * flight - jet.lean * seal);
      const scale = lift?.scale ?? 1 - flight * (direction ? .77 : .54) - .2 * seal + Math.abs(drag) * .06;
      const blur = lift?.blur ?? (1 - focus) * 9;
      el.style.filter = blur > .05 ? `blur(${blur}px)` : '';
      el.style.opacity = String(lift?.alpha ?? focus);
      el.style.transform = `translate3d(${tx}%,${ty}%,0) rotate(${roll}deg) scale(${scale})`;
      if (!lift || lift.alpha > 0) frame = requestAnimationFrame(tick);
    };
    tick(last);
    return () => cancelAnimationFrame(frame);
  }, [family, at, playing, visible, leaving, direction, input, compact]);

  return (
    <span className="flacon-turn" data-leaving={leaving || undefined} ref={layer} aria-hidden="true">
      <img ref={photo} src={playing && deferPhoto ? undefined : art(family)} width="1200" height="1500" alt="" draggable={false} fetchPriority="high" />
      <canvas width={compact ? 240 : 480} height={compact ? 300 : 600} ref={canvas} />
      <span ref={parts} className="flacon-parts"><span /><span /><span /></span>
    </span>
  );
}
