import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useMotionValue, useMotionValueEvent } from 'framer-motion';
import { selectionTick } from '@/shared/motion/selectionTick';
import { horizontalWheel } from '@/shared/motion/horizontalWheel';
import { snapBottle } from './galleryMotion';

/** Keep one continuous position through the seam between the last bottle and the first.
 * React only swaps photographs when the nearest whole slot changes. */
export function useGallerySwipe() {
  const gallery = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState(0);
  const position = useMotionValue(0);
  const timer = useRef<number | undefined>(undefined);
  const selected = useRef(0);

  useMotionValueEvent(position, 'change', (value) => {
    track.current?.style.setProperty('--center', String(value));
  });

  const select = useCallback((value: number) => {
    if (selected.current === value) return;
    selected.current = value;
    setSlot(value);
  }, []);

  const settle = useCallback((to: number, instant = false) => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    gallery.current?.removeAttribute('data-scrubbing');
    select(to);
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(to - position.get()) > 1.8) {
      position.jump(to);
    } else {
      animate(position, to, { type: 'spring', stiffness: 330, damping: 28, mass: .85, restDelta: .0001, restSpeed: .002 });
    }
  }, [position, select]);

  useEffect(() => {
    const el = gallery.current!;
    const row = track.current!;
    let press: { x: number; y: number; id: number; t: number } | null = null;
    let swiped = false;
    let start = 0, step = 1, distance = 0, speed = 0;
    const begin = () => {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      position.stop();
      start = position.get();
      step = Math.max(1, row.offsetWidth);
      distance = speed = 0;
      el.setAttribute('data-scrubbing', '');
      el.setAttribute('data-explored', '');
    };
    const scrub = (pixels: number) => {
      distance = pixels;
      const value = start + distance / step;
      position.set(value);
      select(Math.round(value));
    };
    const end = (cancelled: boolean, pointer?: string) => {
      const next = cancelled ? Math.round(start) : snapBottle(start, distance, speed, step);
      settle(next);
      if (next !== Math.round(start)) selectionTick(pointer);
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      swiped = false;
      const hit = (e.target as Element).closest<HTMLElement>('.gallery-stage, .gallery-bottle, .gallery-title');
      if (!hit) return;
      // Keep ordinary clicks on the original button and catch fast mouse
      // drags that leave the gallery before a second move event arrives.
      if (e.pointerType === 'mouse') hit.setPointerCapture(e.pointerId);
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      if (!press || press.id !== e.pointerId) return;
      const dx = press.x - e.clientX;
      const dy = press.y - e.clientY;
      if (!swiped) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        // A vertical drag is not a tap either. Do not prevent the browser
        // from scrolling, but ignore a subsequent compatibility click.
        swiped = true;
        if (Math.abs(dx) < Math.abs(dy) * 1.15) { press = null; return; }
        el.setPointerCapture(e.pointerId);
        begin();
      }
      const dt = Math.max(8, e.timeStamp - press.t);
      speed = .45 * speed + .55 * (dx - distance) / dt;
      press.t = e.timeStamp;
      scrub(dx);
    };
    const release = (e: PointerEvent) => {
      if (!press || press.id !== e.pointerId) return;
      // Touch transfers its implicit capture from the image to this section.
      if (e.type === 'lostpointercapture' && e.target !== el) return;
      if (swiped) {
        if (e.timeStamp - press.t > 85) speed = 0;
        end(e.type !== 'pointerup', e.pointerType);
      }
      press = null;
    };
    const cancel = () => {
      if (press && swiped) end(true);
      press = null;
    };
    const click = (e: MouseEvent) => {
      if (swiped && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
      swiped = false;
    };
    const wheel = (e: WheelEvent) => {
      if (press) return;
      const dx = horizontalWheel(e, row.offsetWidth);
      if (!dx) return;
      if (timer.current === undefined) begin();
      scrub(distance + dx);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => end(false), 105);
    };
    const controller = new AbortController();
    const { signal } = controller;
    el.addEventListener('wheel', wheel, { passive: false, signal });
    el.addEventListener('pointerdown', down, { signal });
    el.addEventListener('pointermove', move, { signal });
    el.addEventListener('pointerup', release, { signal });
    el.addEventListener('pointercancel', release, { signal });
    el.addEventListener('lostpointercapture', release, { signal });
    el.addEventListener('click', click, { capture: true, signal });
    window.addEventListener('blur', cancel, { signal });
    return () => {
      window.clearTimeout(timer.current);
      position.stop();
      controller.abort();
    };
  }, [position, select, settle]);

  return { gallery, track, slot, settle };
}
