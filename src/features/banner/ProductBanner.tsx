// The product banner. One flacon turns half way round and is the next perfume:
// new glass, new liquid, new label. The name melts into the next one, the three
// blotters dry out and are dipped again, and everything runs off a single clock
// so picture and words can never drift apart.
//
// The turn is a rendered sequence, 36 frames per perfume, already eased. A timer
// can play it or a hand can drag it; both only ever move one number.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import type { NotePosition } from '@/domain/types';
import { FAMILY_COLOR, NOTES } from '@/data/notes';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { useIsMobile } from '@/shared/hooks/useMediaQuery';
import { Icon } from '@/shared/ui/Icon';

// Order and labels are baked into the render: change both together.
const STOPS = ['baccarat-rouge-540', 'acqua-di-gio-profumo', 'sauvage', 'acqua-di-parma-colonia-essenza'].map(
  (id) => PERFUME_BY_ID[id],
);
const TIERS: { id: NotePosition; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'heart', label: 'Heart' },
  { id: 'base', label: 'Base' },
];
const PER_TURN = 36;
const FRAMES = PER_TURN * STOPS.length;
const HOLD = 2400;
const TURN = 1350;

const src = (name: string) => `${import.meta.env.BASE_URL}banner/${name}.webp`;
const frameSrc = (i: number) => src(String(i).padStart(3, '0'));
const mod = (n: number, m: number) => ((n % m) + m) % m;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

/** Two notes a tier, strongest first, and how strong the first one is. */
const RECIPES = STOPS.map((p) =>
  TIERS.map(({ id }) => {
    const [first, second] = [...p.pyramid[id]].sort((a, b) => b.intensity - a.intensity);
    return {
      text: [first, second].filter(Boolean).map((n) => NOTES[n.noteId]?.name).join(', '),
      color: NOTES[first.noteId]?.color ?? 'var(--muted)',
      reach: 34 + first.intensity * 46,
    };
  }),
);

/** Each tab's strip is dipped in the liquid of its bottle. */
const LIQUID = STOPS.map((p) => FAMILY_COLOR[p.accords[0].family]);

export function ProductBanner({ standalone = false }: { standalone?: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const isMobile = useIsMobile();
  const [playing, setPlaying] = useState(!reduce);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);

  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const melt = useRef<HTMLSpanElement>(null);
  const names = useRef<(HTMLSpanElement | null)[]>([]);
  const makers = useRef<(HTMLSpanElement | null)[]>([]);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const frames = useRef<(HTMLImageElement | undefined)[]>([]);
  const stills = useRef<(HTMLImageElement | undefined)[]>([]);
  const drawn = useRef('');

  // One number says everything: `pos` counts half turns. Whole numbers are
  // perfumes at rest; anything between is a bottle on its way round, whether a
  // timer or a hand is moving it.
  const m = useRef({
    pos: 0,
    rest: 0, // ms spent at rest
    turn: null as null | { from: number; to: number; t: number; ms: number },
    held: false,
    last: 0,
    raf: 0,
    onScreen: false,
  });

  const paint = useCallback(() => {
    const { pos, rest, held, turn } = m.current;
    const i = Math.floor(pos + 1e-6);
    const t = Math.max(0, pos - i);
    const from = mod(i, STOPS.length);
    const to = mod(i + 1, STOPS.length);

    // ---- picture: the turn as frames, the stops as sharper stills
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const { width, height } = ctx.canvas;
      const still = t === 0 && !held ? stills.current[from] : undefined;
      if (still) {
        const settled = rest > 240;
        if (!settled || drawn.current !== `still ${from}`) {
          ctx.globalAlpha = settled ? 1 : 0.25;
          ctx.drawImage(still, 0, 0, width, height);
          ctx.globalAlpha = 1;
          if (settled) drawn.current = `still ${from}`;
        }
      } else {
        const want = mod(Math.round(pos * PER_TURN), FRAMES);
        const pick = [0, 1, -1, 2, -2, 3, -3].map((d) => mod(want + d, FRAMES)).find((k) => frames.current[k]);
        if (pick !== undefined && drawn.current !== `frame ${pick}`) {
          ctx.drawImage(frames.current[pick]!, 0, 0, width, height);
          drawn.current = `frame ${pick}`;
        }
      }
    }

    // ---- name: blur both words together, then cut the blur back to a hard edge
    const f = smooth((t - 0.18) / 0.62);
    if (melt.current) melt.current.style.filter = f > 0 && f < 1 ? 'url(#banner-melt) blur(0.4px)' : '';
    names.current.forEach((el, k) => {
      if (!el) return;
      const v = k === from ? 1 - f : k === to ? f : 0;
      el.style.opacity = String(v <= 0 ? 0 : Math.pow(v, 0.4));
      el.style.filter = v > 0 && v < 1 ? `blur(${Math.min(0.09 / v - 0.09, 1.1).toFixed(3)}em)` : '';
    });
    makers.current.forEach((el, k) => {
      if (el) el.style.opacity = String(k === from ? 1 - smooth(t / 0.4) : k === to ? smooth((t - 0.6) / 0.4) : 0);
    });

    // ---- notes: each blotter dries, then is dipped in the next colour
    rows.current.forEach((row, r) => {
      if (!row) return;
      const lag = r * 0.07;
      const out = smooth((t - lag) / 0.34);
      const back = smooth((t - 0.5 - lag) / 0.34);
      const dipped = back > 0;
      const recipe = RECIPES[dipped ? to : from][r];
      row.style.setProperty('--stain', recipe.color);
      row.style.setProperty('--reach', `${(recipe.reach * (dipped ? back : 1 - out)).toFixed(1)}%`);
      row.querySelectorAll<HTMLElement>('[data-notes]').forEach((el, k) => {
        const v = k === from ? 1 - out : k === to ? back : 0;
        el.style.opacity = v.toFixed(3);
        el.style.transform = `translateY(${((k === from ? -out : 1 - back) * 6).toFixed(2)}px)`;
      });
    });

    // ---- tabs: the scent climbs the strip of the perfume being shown
    const shown = mod(Math.round(pos), STOPS.length);
    tabs.current.forEach((el, k) => {
      if (!el) return;
      const climb = k !== shown ? 0 : turn || held || t > 0 ? 0.12 : clamp01(rest / HOLD);
      el.style.setProperty('--reach', `${26 + climb * 56}%`);
    });
    setActive((v) => (v === shown ? v : shown));
  }, []);

  /** Frames arrive coarse first; a turn may start once every fourth is here. */
  const ready = (from: number, to: number) => {
    const [lo, hi] = [Math.min(from, to), Math.max(from, to)];
    for (let k = Math.floor(lo * PER_TURN); k <= hi * PER_TURN; k += 4) {
      const n = mod(Math.floor(k / 4) * 4, FRAMES);
      if (!frames.current[n]) return false;
    }
    return true;
  };

  const turnTo = (to: number, ms: number) => {
    const c = m.current;
    to = Math.round(to); // every destination is a perfume, never between two
    if (reduce || !ready(c.pos, to)) {
      c.pos = to;
      c.rest = 241;
      c.turn = null;
    } else c.turn = { from: c.pos, to, t: 0, ms };
  };

  useEffect(() => {
    const c = m.current;
    const tick = (now: number) => {
      const dt = Math.min(64, now - (c.last || now));
      c.last = now;
      if (c.turn) {
        c.turn.t += dt;
        const k = clamp01(c.turn.t / c.turn.ms);
        c.pos = c.turn.from + (c.turn.to - c.turn.from) * k;
        if (k === 1) {
          c.pos = c.turn.to;
          c.turn = null;
          c.rest = 0;
          // on the site it goes round once and then waits to be turned by hand
          if (playing && !standalone && c.pos >= STOPS.length) {
            c.pos = 0;
            setPlaying(false);
          }
        }
      } else if (!c.held) {
        c.rest += dt;
        if (playing && c.rest >= HOLD && ready(c.pos, c.pos + 1)) turnTo(c.pos + 1, TURN);
      }
      paint();
      const awake = c.onScreen && (c.turn || (!c.held && (playing || c.rest < HOLD)));
      c.raf = awake ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (c.raf || !c.onScreen) return;
      c.last = 0;
      c.raf = requestAnimationFrame(tick);
    };
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => {
      c.onScreen = e.isIntersecting;
      wake();
    });
    io.observe(el);
    el.addEventListener('banner:wake', wake);
    paint();
    return () => {
      io.disconnect();
      el.removeEventListener('banner:wake', wake);
      cancelAnimationFrame(c.raf);
      c.raf = 0;
    };
    // turnTo and ready only read refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, paint, standalone]);

  const wake = () => root.current?.dispatchEvent(new Event('banner:wake'));

  // pictures are fetched only when the banner is about to be seen
  useEffect(() => {
    let live = true;
    const load = async (url: string) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        STOPS.forEach((_, i) => {
          load(src(`still-${i}${isMobile ? '-s' : ''}`)).then(
            (img) => {
              stills.current[i] = img;
              if (!live) return;
              paint();
              wake();
            },
            () => undefined,
          );
        });
        if (reduce) return;
        const steps = isMobile ? [4, 2] : [4, 2, 1];
        const queue = steps.flatMap((step, n) =>
          Array.from({ length: FRAMES }, (_, i) => i).filter((i) => i % step === 0 && (n === 0 || i % steps[n - 1] !== 0)),
        );
        const next = async () => {
          while (live && queue.length) {
            const i = queue.shift()!;
            try {
              frames.current[i] = await load(frameSrc(i));
            } catch {
              /* a missing frame just shows its neighbour */
            }
          }
        };
        for (let n = 0; n < 6; n += 1) void next();
      },
      { rootMargin: '800px' },
    );
    io.observe(root.current!);
    return () => {
      live = false;
      io.disconnect();
    };
  }, [isMobile, reduce, paint]);

  /** The short way round, from wherever the bottle is, even halfway through a turn. */
  const go = (i: number) => {
    const c = m.current;
    if (c.held) return;
    const ahead = mod(i - c.pos, STOPS.length);
    if (ahead === 0) return;
    const step = ahead > STOPS.length / 2 ? ahead - STOPS.length : ahead;
    setPlaying(false);
    turnTo(c.pos + step, TURN * Math.min(1.5, Math.max(0.4, Math.abs(step))));
    paint();
    wake();
  };

  // ---- turning it by hand. The render eases into every stop, so the bottle
  // slows as a label comes to face you and feels as if it clicks into place.
  const grab = useRef({ id: -1, x: 0, pos: 0, trail: [] as [number, number][] });
  const reach = isMobile ? 240 : 460; // px for one half turn

  const onDown = (e: React.PointerEvent) => {
    if (reduce || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const c = m.current;
    c.turn = null;
    grab.current = { id: e.pointerId, x: e.clientX, pos: c.pos, trail: [[e.timeStamp, e.clientX]] };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = grab.current;
    const c = m.current;
    if (g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!c.held && Math.abs(dx) < 4) return;
    if (!c.held) {
      c.held = true;
      setPlaying(false);
      setTouched(true);
    }
    g.trail = [...g.trail.filter(([t]) => e.timeStamp - t < 90), [e.timeStamp, e.clientX]];
    c.pos = g.pos - Math.max(-1.9, Math.min(1.9, dx / reach));
    paint();
  };
  const onUp = (e: React.PointerEvent) => {
    const g = grab.current;
    const c = m.current;
    if (g.id !== e.pointerId) return;
    g.id = -1;
    if (c.held || c.pos % 1 !== 0) {
      const [t0, x0] = g.trail[0];
      const speed = (e.clientX - x0) / Math.max(16, e.timeStamp - t0); // px per ms
      const to = Math.round(c.pos - (speed * 220) / reach);
      c.held = false;
      turnTo(to, Math.max(320, TURN * Math.min(1, Math.abs(to - c.pos))));
    } else go(mod(c.pos + 1, STOPS.length)); // a tap turns it once
    wake();
  };

  const current = STOPS[active];
  const summary = useMemo(
    () => `${current.name} by ${current.brand}. ${TIERS.map((t, i) => `${t.label}: ${RECIPES[active][i].text}`).join('. ')}`,
    [active, current],
  );
  const cta = 'btn btn-lg btn-primary';
  const ctaText = `Browse all ${PERFUMES.length} perfumes`;

  return (
    <section ref={root} aria-label="Sillage" className="banner" data-standalone={standalone || undefined}>
      <svg aria-hidden className="absolute h-0 w-0">
        <filter id="banner-melt">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -5.6" />
        </filter>
      </svg>

      <div
        className="banner-picture"
        aria-hidden
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div>
          <img src={src('still-0')} srcSet={`${src('still-0-s')} 1600w, ${src('still-0')} 2400w`} sizes="100vw" alt="" width={2400} height={1350} draggable={false} loading={standalone ? 'eager' : 'lazy'} />
          <canvas ref={canvas} width={isMobile ? 1600 : 2400} height={isMobile ? 900 : 1350} />
        </div>
      </div>

      <div className="banner-copy shell">
        {standalone && <p className="banner-mark">Sillage</p>}
        <div>
          <p className="banner-lead">What is in</p>
          <h2 className="sr-only">What is in {current.name}</h2>
          <p className="banner-name" aria-hidden>
            <span ref={melt} className="banner-melt">
              {STOPS.map((p, i) => (
                <span key={p.id} ref={(el) => void (names.current[i] = el)} style={{ opacity: i ? 0 : 1 }}>
                  {p.name}
                </span>
              ))}
            </span>
          </p>
          <p className="banner-maker" aria-hidden>
            {STOPS.map((p, i) => (
              <span key={p.id} ref={(el) => void (makers.current[i] = el)} style={{ opacity: i ? 0 : 1 }}>
                {p.brand}, {p.year}
              </span>
            ))}
          </p>

          <ul className="banner-notes" aria-hidden>
            {TIERS.map((t, i) => (
              <li key={t.id} ref={(el) => void (rows.current[i] = el)}>
                <span className="banner-tier">{t.label}</span>
                <span className="blotter">
                  <i />
                </span>
                <span className="banner-stack">
                  {STOPS.map((p, k) => (
                    <span key={p.id} data-notes style={{ opacity: k ? 0 : 1 }}>
                      {RECIPES[k][i].text}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p className="sr-only">{summary}</p>

          <div className="banner-action">
            {standalone ? (
              <a href={`${window.location.origin}${import.meta.env.BASE_URL}#/library`} target="_blank" rel="noreferrer" className={cta}>
                {ctaText}
              </a>
            ) : (
              <Link to="/library" className={cta}>
                {ctaText}
              </Link>
            )}
          </div>
        </div>

        <div className="banner-foot">
          <div role="group" aria-label="Choose a perfume" className="banner-tabs">
            {STOPS.map((p, i) => (
              <button
                key={p.id}
                ref={(el) => void (tabs.current[i] = el)}
                type="button"
                aria-pressed={active === i}
                onClick={() => go(i)}
                style={{ '--stain': LIQUID[i] } as React.CSSProperties}
              >
                <span className="blotter">
                  <i />
                </span>
                <span className="banner-tab-name">{p.name}</span>
              </button>
            ))}
            {!reduce && (
              <button
                type="button"
                aria-label={playing ? 'Pause' : 'Play'}
                onClick={() => {
                  setPlaying((v) => !v);
                  wake();
                }}
                className="banner-play"
              >
                <Icon name={playing ? 'pause' : 'play'} />
              </button>
            )}
          </div>
          <p className="banner-hint">
            {!reduce && !touched && <span>Drag the bottle to turn it</span>}
            <span>Rendered flacons, not the makers’ bottles</span>
          </p>
        </div>
      </div>
    </section>
  );
}
