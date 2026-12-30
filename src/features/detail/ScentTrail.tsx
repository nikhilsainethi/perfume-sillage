import { useEffect, useRef, useState } from 'react';
import type { Perfume } from '@/domain/types';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Icon } from '@/shared/ui/Icon';
import { drawTrail, makeTrail, TRAIL_MS } from './trail';

/** The trail is decorative. It never captures a gesture or delays the journal.
 * Release the canvas as soon as the short opening has finished. */
export function ScentTrail({ perfume }: { perfume: Perfume }) {
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)');
  const canvas = useRef<HTMLCanvasElement>(null);
  const [replay, setReplay] = useState(0);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) {
      setSupported(false);
      return;
    }
    let frame = 0;
    let start = 0;
    let stopped = false;
    const points = makeTrail(perfume, el.clientWidth < 420 ? 2 : 3);
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio, 2);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
    });

    const stop = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      el.width = el.height = 1;
      el.removeAttribute('data-playing');
      document.removeEventListener('visibilitychange', stop);
    };
    const paint = (now: number) => {
      if (stopped) return;
      if (!start) start = now;
      const t = (now - start) / TRAIL_MS;
      if (t >= 1 || document.hidden) return stop();
      drawTrail(ctx, points, t);
      frame = requestAnimationFrame(paint);
    };
    const begin = () => {
      if (stopped) return;
      resize.observe(el);
      el.setAttribute('data-playing', '');
      document.addEventListener('visibilitychange', stop);
      frame = requestAnimationFrame(paint);
    };
    // Let the shared element finish moving so its snapshot stays clean.
    const transition = document.activeViewTransition;
    if (transition) void transition.finished.then(begin, begin);
    else begin();
    return stop;
  }, [perfume, reduce, replay]);

  if (reduce || !supported || !perfume.accords.length) return null;
  return (
    <>
      <canvas ref={canvas} aria-hidden className="scent-trail" />
      <button type="button" onClick={() => setReplay((n) => n + 1)}
        aria-label="Replay scent trail" title="Replay scent trail" className="trail-replay round-control">
        <Icon name="replay" />
      </button>
    </>
  );
}
