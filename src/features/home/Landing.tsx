import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FAMILY_LABEL } from '@/data/notes';
import { useDiscovery } from '@/store/discoveryStore';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Icon } from '@/shared/ui/Icon';
import { usePageTurn } from '@/shared/motion/usePageTurn';
import { selectionTick } from '@/shared/motion/selectionTick';
import { MorphText } from '@/shared/motion/MorphText';
import { horizontalWheel } from '@/shared/motion/horizontalWheel';
import { editions, prepareAction } from './editions';
import { FlaconTurn } from './FlaconTurn';
import { LightPlate } from './LightPlate';
import { Vapour } from './Vapour';
import { endTime, pressTime, releasePoint, revealTime } from './atomizer';
import nozzles from './nozzles.json';

const last = editions.length - 1;
const wrap = (n: number) => (n + editions.length) % editions.length;
const limit = (n: number) => Math.min(1, Math.max(-1, n));

export function Landing() {
  const turn = usePageTurn();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bottle = useRef<HTMLAnchorElement>(null);
  const input = useRef({ x: 0, y: 0, drag: 0, drift: 0, pointerX: 0, pointerY: 0, touched: 0, originX: 0, originY: 0 });
  const target = useRef({ x: 0, y: 0, drag: 0, drift: 0 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const ignoreClick = useRef(false);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hover = useMediaQuery('(any-hover: hover) and (any-pointer: fine)');
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const still = reduced || !!saving;
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const playing = !still && !paused;
  const [{ index, from, direction, at, pressed }, setPose] = useState({
    index: 0, from: -1, direction: 0, at: 0, pressed: true,
  });
  const current = useRef(0);
  const skip = useRef(false);
  const edition = editions[index];
  const priming = playing && from >= 0 && !pressed;
  const caption = priming ? editions[from] : edition;
  const family = FAMILY_LABEL[caption.family];

  useLayoutEffect(() => {
    if (from < 0 || !playing) return;
    const { x, y } = releasePoint(nozzles[editions[from].family]);
    const rect = bottle.current!.getBoundingClientRect();
    const area = stage.current!.getBoundingClientRect();
    input.current.originX = rect.left - area.left + x * rect.width;
    input.current.originY = rect.top - area.top + y * rect.height;
  }, [from, at, playing]);

  const change = useCallback((index: number, direction: number) => {
    if (index === current.current) return;
    const at = performance.now();
    setPose((previous) => {
      // One pressure release for a fast trackpad flick across several
      // editions. The last requested bottle always wins.
      if (previous.from >= 0 && at - previous.at < revealTime && previous.from !== index) {
        return { ...previous, index, direction };
      }
      return { index, from: previous.index, direction, at, pressed: false };
    });
    current.current = index;
  }, []);

  useEffect(() => {
    if (from === -1) return;
    const reveal = window.setTimeout(() => setPose((s) => ({ ...s, pressed: true })), pressTime);
    const finish = window.setTimeout(() => setPose((s) => ({ ...s, from: -1 })), endTime);
    return () => { window.clearTimeout(reveal); window.clearTimeout(finish); };
  }, [from, at]);

  // No wheel hijacking. The pinned area is a native scroll range. Manual
  // choices also move its playhead so the next scroll continues from there.
  const choose = useCallback((next: number) => {
    const n = wrap(next);
    const el = section.current!;
    const travel = el.offsetHeight - stage.current!.offsetHeight;
    skip.current = false;
    change(n, Math.sign(next - current.current));
    target.current.drift = 0;
    if (travel > 0) {
      const top = el.getBoundingClientRect().top + window.scrollY + n / last * travel;
      window.scrollTo({ top, behavior: 'instant' });
    }
  }, [change]);

  useEffect(() => {
    // A trackpad swipe fires many wheel events, including a long tail.
    // Turn through the gesture and release the atomizer just once.
    const scene = stage.current!;
    let total = 0;
    let fired = false;
    let timer = 0;
    const release = () => {
      total = 0;
      fired = false;
      if (!start.current) target.current.drag = 0;
    };
    const horizontal = (e: WheelEvent) => {
      if (start.current || !document.documentElement.hasAttribute('data-over-landing')) return;
      const dx = horizontalWheel(e, scene.clientWidth);
      if (!dx) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(release, 140);
      if (fired && Math.sign(dx) === Math.sign(total)) return;
      if (Math.sign(dx) !== Math.sign(total)) release();
      total += dx;
      if (Math.abs(total) < 64) {
        target.current.drag = -total / 168;
        return;
      }
      target.current.drag = 0;
      fired = true;
      choose(current.current + Math.sign(total));
    };
    scene.addEventListener('wheel', horizontal, { passive: false });
    return () => {
      window.clearTimeout(timer);
      scene.removeEventListener('wheel', horizontal);
    };
  }, [choose]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      if (e.target !== document.body && e.target !== document.querySelector('.nav nav > a') &&
          !section.current?.contains(e.target as Node)) return;
      if (!document.documentElement.hasAttribute('data-over-landing')) return;
      e.preventDefault();
      choose(current.current + (e.key === 'ArrowLeft' ? -1 : 1));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [choose]);

  useLayoutEffect(() => {
    const el = section.current!;
    const scene = stage.current!;
    const root = document.documentElement;
    let inView = true;
    let driftTimer = 0;
    const visibility = () => setVisible(inView && !document.hidden);
    const update = () => {
      const box = el.getBoundingClientRect();
      root.toggleAttribute('data-over-landing', box.bottom >= scene.offsetHeight - 2 && box.top < 64);
      const exit = Math.max(0, Math.min(1, 1 - box.bottom / scene.offsetHeight));
      scene.style.setProperty('--departure', String(exit));
      const range = el.offsetHeight - scene.offsetHeight;
      if (range <= 0) return;
      if (skip.current) {
        if (exit < .99) return;
        skip.current = false;
      }
      const pos = Math.min(last, Math.max(0, -box.top / range * last));
      // A small dead zone stops a trackpad settling on a boundary from
      // toggling the same two scenes repeatedly.
      if (Math.abs(pos - current.current) > .54) change(Math.round(pos), Math.sign(pos - current.current));
      target.current.drift = pos - current.current;
      // A reader can stop between scroll thresholds. Return from the turn
      // sheet to the high-resolution exposure whenever the scroll rests.
      window.clearTimeout(driftTimer);
      driftTimer = window.setTimeout(() => { target.current.drift = 0; }, 140);
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      visibility();
    });
    const ro = new ResizeObserver(update);
    const resume = () => { skip.current = false; };
    io.observe(el);
    ro.observe(el);
    ro.observe(scene);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('wheel', resume, { passive: true });
    window.addEventListener('touchstart', resume, { passive: true });
    document.addEventListener('visibilitychange', visibility);
    update();
    visibility();
    return () => {
      root.removeAttribute('data-over-landing');
      window.clearTimeout(driftTimer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('wheel', resume);
      window.removeEventListener('touchstart', resume);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [change]);

  useEffect(() => {
    if (!playing || !visible) return;
    let frame = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const ease = 1 - Math.exp(-Math.min(64, now - lastTime) / 96);
      lastTime = now;
      const v = input.current, t = target.current;
      v.x += (t.x - v.x) * ease;
      v.y += (t.y - v.y) * ease;
      v.drag += (t.drag - v.drag) * ease;
      v.drift += (t.drift - v.drift) * ease;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible]);

  const browse = (e: React.MouseEvent<HTMLAnchorElement>) => {
    useDiscovery.getState().showOnly({ families: [edition.family] });
    turn(e, '/library');
  };
  const resetDrag = () => {
    start.current = null;
    target.current.drag = 0;
  };
  const pick = (e: React.MouseEvent, next: number) => {
    if (wrap(next) !== index) selectionTick((e.nativeEvent as PointerEvent).pointerType);
    choose(next);
  };

  return (
    <section className="landing" ref={section} aria-label="Explore Sillage" aria-roledescription="carousel"
      data-still={still || undefined} data-paused={paused || undefined} data-family={edition.family}>
      <div ref={stage} className="landing-stage"
        onPointerMove={(e) => {
          if (!playing) return;
          const rect = e.currentTarget.getBoundingClientRect();
          input.current.pointerX = e.clientX - rect.left;
          input.current.pointerY = e.clientY - rect.top;
          input.current.touched = performance.now();
          // WebKit sends a compatibility mousemove after a touch tap.
          // Don't let it hold the bottle at a low-resolution turn angle.
          if (e.pointerType === 'touch' || e.buttons || !hover) return;
          if ((e.target as Element).closest('.landing-tools,.landing-actions')) {
            target.current.x = target.current.y = 0;
            return;
          }
          target.current.x = e.clientX < rect.width * .4 ? 0 : limit((e.clientX / rect.width - .7) * 3.6);
          target.current.y = limit((e.clientY - rect.top) / rect.height * 2 - 1);
        }}
        onPointerLeave={() => { target.current.x = target.current.y = 0; }}>
        <LightPlate index={index} at={at} playing={playing} visible={visible} input={input} />
        <div className="landing-layout">
          <div className="landing-copy" data-exiting={priming || undefined} aria-live="polite" aria-atomic="true">
            <h1 key={caption.family}><span>{caption.title[0]}</span> <em>{caption.title[1]}</em></h1>
            <p key={caption.description}>{caption.description}</p>
          </div>
          <div className="landing-actions">
            <Link to={caption.to} state={caption.target ? { scrollTo: caption.target } : undefined}
              onClick={(e) => { prepareAction(caption); turn(e, caption.to, caption.target); }} className="landing-primary">
              <span key={caption.action}>{caption.action}</span><Icon name="right" />
            </Link>
            <Link to="/library" className="landing-secondary" onClick={(e) => {
              useDiscovery.getState().showOnly({});
              turn(e, '/library');
            }}>
              Browse library <Icon name="open" />
            </Link>
          </div>
          <div className="landing-exhibit"
            onPointerDown={(e) => {
              ignoreClick.current = false;
              if (e.isPrimary && e.button === 0) start.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (!start.current || !e.isPrimary) return;
              const dx = e.clientX - start.current.x;
              if (Math.abs(dx) > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.setPointerCapture(e.pointerId);
              }
              target.current.drag = limit(dx / Math.min(240, e.currentTarget.clientWidth * .5));
            }}
            onPointerCancel={resetDrag}
            onLostPointerCapture={(e) => {
              // Touch transfers implicit capture from the bottle link to
              // the stage. Its bubbling lost event must not end the swipe.
              if (e.currentTarget === e.target) resetDrag();
            }}
            onPointerUp={(e) => {
              const p = start.current;
              if (!p) return;
              const dx = e.clientX - p.x;
              if (Math.abs(dx) > Math.max(41, Math.abs(e.clientY - p.y) * 1.25)) {
                ignoreClick.current = true;
                choose(index + (dx < 0 ? 1 : -1));
                selectionTick(e.pointerType);
              }
              resetDrag();
            }}
            onClickCapture={(e) => {
              if (ignoreClick.current && e.detail) { e.preventDefault(); e.stopPropagation(); }
              ignoreClick.current = false;
            }}>
            <Link to="/library" ref={bottle} onClick={browse} className="landing-bottle" draggable={false} aria-label={`Explore ${FAMILY_LABEL[edition.family]} perfumes`}>
              {playing && from >= 0 && (
                <FlaconTurn key={from} family={editions[from].family} input={input} at={at} direction={direction} playing={playing} visible={visible} leaving />
              )}
              <FlaconTurn key={index} family={edition.family} input={input} at={at} direction={direction} playing={playing} visible={visible} />
              {playing && visible && from >= 0 && <Vapour family={editions[from].family} at={at} />}
            </Link>
          </div>
          <div className="landing-tools">
            <div className="landing-picker">
              <button type="button" aria-label="Previous scent family" onClick={(e) => pick(e, index-1)}><Icon name="left" /></button>
              <div className="landing-progress">
                <span key={index}>0{index+1}</span>
                {editions.map((item, i) => (
                  <button key={item.family} type="button" onClick={(e) => pick(e, i)}
                    aria-label={`Show ${FAMILY_LABEL[item.family]}`} aria-pressed={i === index} />
                ))}
                <span>0{editions.length}</span>
              </div>
              <button type="button" aria-label="Next scent family" onClick={(e) => pick(e, index+1)}><Icon name="right" /></button>
            </div>
            <button type="button" className="landing-skip"
              onClick={() => {
                skip.current = true;
                const gallery = document.getElementById('home-collection');
                gallery?.focus({ preventScroll: true });
                gallery?.scrollIntoView({ behavior: playing ? 'smooth' : 'instant' });
              }}>
              Scroll to explore <Icon name="scroll" />
            </button>
            <Link to="/library" onClick={browse} className="landing-family">
              <span><MorphText still={!playing}>{family}</MorphText><Icon name="open" /></span>
              <span key={caption.notes}>{caption.notes}</span>
            </Link>
            {!still && (
              <button className="landing-pause" type="button" onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play motion' : 'Pause motion'}>
                <Icon name={paused ? 'play' : 'pause'} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
