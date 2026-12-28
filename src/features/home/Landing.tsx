// The landing. A bottle drops into a white room and its colour runs out over the
// floor and up the wall, around the raised word. Scrolling turns it into the next
// bottle, whose colour runs out in turn and swaps the word for a note in that bottle.
// Each bottle says one thing the site does.
//
// It is one rendered sequence (scripts/bottles/landing.py): frames 1 to 60 are the
// landing, played by a clock; every 36 after that are one turn, driven by the scroll.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import type { NotePosition } from '@/domain/types';
import { NOTES, NOTES_LIST } from '@/data/notes';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { RELATIONSHIPS, RELATIONSHIP_BY_ORIGINAL } from '@/data/relationships';
import { Blotter } from '@/shared/ui/Blotter';
import { Icon } from '@/shared/ui/Icon';

const INTRO = 60;
const TURN = 36;
const LAST = INTRO + 3 * TURN;
const INTRO_FPS = 36;
/** Share of each scroll step the bottle spends standing still, on either side. */
const REST = 0.2;

const src = (name: string) => `${import.meta.env.BASE_URL}landing/${name}.webp`;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

const pair = RELATIONSHIP_BY_ORIGINAL['sauvage'];
const match = PERFUME_BY_ID[pair.cloneId];

interface Stop {
  id?: string;
  /** The note spelled out on the wall, as rendered. */
  note?: string;
  title: string;
  text: string;
  to: string;
  action: string;
}

// The bottles, in the order they are rendered. The last one is the visitor's own.
const STOPS: Stop[] = [
  {
    id: 'baccarat-rouge-540',
    title: `See what is inside ${PERFUMES.length} perfumes`,
    text: 'Look up the notes in a bottle, find what else smells like it, or blend your own',
    to: '/library',
    action: 'Browse the library',
  },
  {
    id: 'acqua-di-gio-profumo',
    note: 'bergamot',
    title: 'Every note, from the first spray to the last trace',
    text: 'Each perfume is laid out in the order you smell it, with how long it lasts and how far it carries',
    to: '/s/acqua-di-gio-profumo',
    action: 'Open this one',
  },
  {
    id: 'sauvage',
    note: 'lavender',
    title: 'Find the one that smells like it',
    text: `${match.name} by ${match.brand} is ${Math.round(pair.similarity.overall)}% alike. ${RELATIONSHIPS.length} scents are matched with the original behind them`,
    to: '/discover',
    action: 'Compare perfumes',
  },
  {
    note: 'jasmine',
    title: 'Then blend your own',
    text: `Pick from ${NOTES_LIST.length} notes, name it, and see which real perfumes it lands beside`,
    to: '/atelier',
    action: 'Open the atelier',
  },
];

const TIERS: { id: NotePosition; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'heart', label: 'Heart' },
  { id: 'base', label: 'Base' },
];

/** What is in the bottle on show, the note on the wall first in its row. The
 *  visitor's own bottle has one strip dipped and two still dry. */
function Recipe({ id, note }: Stop) {
  const p = id ? PERFUME_BY_ID[id] : undefined;
  return (
    <>
      <p className="font-display text-[24px] leading-7">{p ? p.name : 'Yours'}</p>
      <p className="text-[14px] leading-5">{p ? `${p.brand}, ${p.year}` : 'Not blended yet'}</p>
      <ul className="mt-3">
        {TIERS.map((t) => {
          const notes = p
            ? [...p.pyramid[t.id]]
                .sort((a, b) => Number(b.noteId === note) - Number(a.noteId === note) || b.intensity - a.intensity)
                .slice(0, 2)
            : note && t.id === 'heart'
              ? [{ noteId: note, intensity: 0.7 }]
              : [];
          return (
            <li key={t.id} className="landing-tier">
              <span>{t.label}</span>
              {notes.length ? (
                <Blotter noteId={notes[0].noteId} strength={notes[0].intensity} />
              ) : (
                <span aria-hidden className="blotter" />
              )}
              <span>{notes.length ? notes.map((n) => NOTES[n.noteId]?.name).join(', ') : 'You choose'}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Where the picture goes. The word stays whole and clear of the menu and the
 *  bottle stays above the fold; whatever is left over is filled from its edges. */
function place(W: number, H: number) {
  if (W / H < 0.8) {
    const w = Math.max(W, Math.min((H * 2) / 3, W / 0.68));
    const h = w * 1.5;
    return { set: 't', mode: 'below', x: (W - w) / 2, y: 0, w, h, foot: 0.628 * h, side: 0, left: 0 } as const;
  }
  const w = Math.min(W, ((H - 96) / 0.66) * (4 / 3));
  const h = w * 0.75;
  const x = (W - w) / 2;
  const y = 72 - 0.19 * h;
  return {
    set: 'w',
    mode: W / H < 1.25 || W < 900 ? 'below' : 'side',
    x,
    y,
    w,
    h,
    foot: y + 0.835 * h,
    side: x + 0.57 * w,
    left: x + 0.275 * w,
  } as const;
}

// The landing plays once per visit; coming back to Home finds the bottle standing.
let landed = false;

export function Landing() {
  const reduce = useReducedMotion() ?? false;
  const section = useRef<HTMLElement>(null);
  const fold = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const edge = useRef<HTMLCanvasElement>(null);
  const copies = useRef<(HTMLDivElement | null)[]>([]);
  const recipes = useRef<(HTMLDivElement | null)[]>([]);
  const cue = useRef<HTMLParagraphElement>(null);
  const [set, setSet] = useState<'t' | 'w'>(() => place(window.innerWidth, window.innerHeight).set);
  const [mode, setMode] = useState<'side' | 'below'>(() => place(window.innerWidth, window.innerHeight).mode);

  const pictures = useRef(new Map<string, HTMLImageElement>());
  const m = useRef({ intro: 0, pos: 0, rest: 0, raf: 0, last: 0, waited: 0, drawn: '', copy: '', set: 'w' as 't' | 'w' });

  /** Paints one picture and carries its edges out to the sides and the bottom. */
  const draw = useCallback((img: HTMLImageElement, alpha = 1) => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || !fold.current) return;
    const box = place(fold.current.clientWidth, fold.current.clientHeight);
    const k = el.width / el.clientWidth;
    const [x, y, w, h] = [box.x * k, box.y * k, box.w * k, box.h * k];
    const [iw, ih] = [img.naturalWidth, img.naturalHeight];
    const [right, bottom] = [el.width - (x + w), el.height - (y + h)];
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x, y, w, h);
    // Averaged down first: a stretched row of film grain would show as streaks.
    const carry = (cut: [number, number, number, number], cols: number, rows: number, to: [number, number, number, number]) => {
      const e = (edge.current ??= document.createElement('canvas'));
      e.width = cols;
      e.height = rows;
      const ec = e.getContext('2d')!;
      ec.imageSmoothingQuality = 'high';
      ec.drawImage(img, ...cut, 0, 0, cols, rows);
      ctx.drawImage(e, ...to);
    };
    if (x > 0) carry([0, 0, 8, ih], 1, 96, [-1, y, x + 2, h]);
    if (right > 0) carry([iw - 8, 0, 8, ih], 1, 96, [x + w - 1, y, right + 2, h]);
    if (bottom > 0) carry([0, ih - 8, iw, 8], 48, 1, [x, y + h - 1, w, bottom + 2]);
    ctx.globalAlpha = 1;
  }, []);

  const paint = useCallback(() => {
    const c = m.current;
    const get = (name: string) => pictures.current.get(`${c.set}/${name}`);
    const still = c.intro >= INTRO && c.pos % 1 === 0 ? get(`still-${c.pos + 1}`) : c.intro === 0 ? get('still-0') : undefined;

    if (still) {
      const settled = c.rest > 220 || c.intro === 0 || !c.drawn;
      const key = `still ${c.pos} ${c.intro}`;
      if (!settled || c.drawn !== key) {
        draw(still, settled ? 1 : 0.3);
        if (settled) c.drawn = key;
      }
    } else {
      const want = Math.round(c.intro < INTRO ? Math.max(1, c.intro) : INTRO + c.pos * TURN);
      for (let d = 0; d <= 8; d += 1) {
        const n = [want - d, want + d].find((f) => f >= 1 && f <= LAST && get(String(f).padStart(3, '0')));
        if (n === undefined) continue;
        if (c.drawn !== `frame ${n}`) draw(get(String(n).padStart(3, '0'))!);
        c.drawn = `frame ${n}`;
        break;
      }
    }

    // The words hand over while the bottle is edge-on.
    const key = c.pos.toFixed(3);
    if (key !== c.copy) {
      c.copy = key;
      [copies.current, recipes.current].forEach((group) =>
        group.forEach((el, i) => {
          if (!el) return;
          const d = c.pos - i;
          const v = 1 - smooth((Math.abs(d) - 0.12) / 0.3);
          el.style.opacity = v.toFixed(3);
          el.style.visibility = v <= 0.01 ? 'hidden' : 'visible';
          el.style.transform = `translateY(${(-d * 40).toFixed(1)}px)`;
        }),
      );
      if (cue.current) cue.current.style.opacity = String(1 - smooth(c.pos / 0.2));
    }
  }, [draw]);

  /** Scroll distance as a bottle number: whole numbers stand still, the rest turn. */
  const target = useCallback(() => {
    const el = section.current;
    if (!el || !fold.current) return 0;
    const steps = STOPS.length - 1;
    const room = el.offsetHeight - window.innerHeight;
    const s = clamp01((window.scrollY - el.offsetTop) / Math.max(1, room)) * steps;
    if (reduce) return Math.round(s);
    const i = Math.min(steps - 1, Math.floor(s));
    return i + clamp01((s - i - REST) / (1 - 2 * REST));
  }, [reduce]);

  const wake = useCallback(() => {
    const c = m.current;
    if (c.raf) return;
    c.last = 0;
    const tick = (now: number) => {
      const dt = Math.min(50, now - (c.last || now));
      c.last = now;
      const goal = target();
      let busy = false;

      if (c.intro < INTRO) {
        // start once every other frame is here, or give up waiting and skip it
        const have = [...Array(INTRO / 2).keys()].filter((i) => pictures.current.has(`${c.set}/${String(i * 2 + 2).padStart(3, '0')}`));
        c.waited += dt;
        if (c.intro > 0 || have.length === INTRO / 2) {
          c.intro = Math.min(INTRO, c.intro + (dt / 1000) * INTRO_FPS * (goal > 0 ? 3 : 1));
        } else if (c.waited > 4000 && pictures.current.has(`${c.set}/still-1`)) c.intro = INTRO;
        if (c.intro >= INTRO) landed = true;
        busy = true;
      } else if (c.pos !== goal) {
        c.pos += (goal - c.pos) * (reduce ? 1 : 1 - Math.exp(-dt / 80));
        if (Math.abs(goal - c.pos) < 0.002) c.pos = goal;
        c.rest = 0;
        busy = true;
      } else if (c.rest <= 260) {
        c.rest += dt;
        busy = true;
      }
      paint();
      c.raf = busy ? requestAnimationFrame(tick) : 0;
    };
    c.raf = requestAnimationFrame(tick);
  }, [paint, reduce, target]);

  // size, scroll, and the see-through menu while the landing is behind it
  useEffect(() => {
    const c = m.current;
    const root = document.documentElement;
    if (reduce || landed || window.scrollY > 80) c.intro = INTRO;
    const onScroll = () => {
      const el = section.current;
      if (el) root.toggleAttribute('data-over-landing', window.scrollY < el.offsetTop + el.offsetHeight - 64);
      wake();
    };
    const onSize = () => {
      const [el, f] = [canvas.current, fold.current];
      if (!el || !f) return;
      const box = place(f.clientWidth, f.clientHeight);
      c.set = box.set;
      setSet(box.set);
      setMode(box.mode);
      const k = Math.min(window.devicePixelRatio || 1, 2400 / el.clientWidth, 2);
      el.width = Math.round(el.clientWidth * k);
      el.height = Math.round(el.clientHeight * k);
      for (const [name, v] of Object.entries({ foot: box.foot, side: box.side, left: box.left })) f.style.setProperty(`--${name}`, `${Math.round(v)}px`);
      c.drawn = '';
      c.copy = '';
      onScroll();
    };
    const ro = new ResizeObserver(onSize);
    ro.observe(fold.current!);
    window.addEventListener('scroll', onScroll, { passive: true });
    onSize();
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      root.removeAttribute('data-over-landing');
      cancelAnimationFrame(c.raf);
      c.raf = 0;
    };
  }, [reduce, wake]);

  // The room, then the landing, then the turns, coarse to fine.
  useEffect(() => {
    let live = true;
    const store = pictures.current;
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const n3 = (i: number) => String(i).padStart(3, '0');
    const queue: string[] = [];
    const add = (name: string) => {
      if (!queue.includes(name) && !store.has(`${set}/${name}`)) queue.push(name);
    };
    const quick = m.current.intro >= INTRO;
    if (!quick) add('still-0');
    if (quick) add(`still-${Math.round(target()) + 1}`);
    if (!reduce && !saving) {
      if (!quick) for (let i = 2; i <= INTRO; i += 2) add(n3(i));
      add('still-1');
      if (!quick && set === 'w') for (let i = 1; i <= INTRO; i += 2) add(n3(i));
      for (const step of set === 'w' ? [6, 2, 1] : [6, 2]) for (let i = INTRO; i <= LAST; i += step) add(n3(i));
    }
    for (let i = 1; i <= STOPS.length; i += 1) add(`still-${i}`);

    const next = async () => {
      while (live && queue.length) {
        const name = queue.shift()!;
        const img = new Image();
        img.src = src(`${set}/${name}`);
        try {
          await img.decode();
          store.set(`${set}/${name}`, img);
          if (live) {
            m.current.rest = Math.min(m.current.rest, 200);
            wake();
          }
        } catch {
          /* a missing picture just leaves its neighbour up */
        }
      }
    };
    for (let n = 0; n < 6; n += 1) void next();
    return () => {
      live = false;
    };
  }, [set, reduce, target, wake]);

  return (
    <section ref={section} aria-label="What you can do here" className="landing" data-mode={mode}>
      <div className="landing-stage">
        <canvas ref={canvas} aria-hidden />
        <div ref={fold} className="landing-fold">
          {STOPS.map((s, i) => {
            const Title = i === 0 ? 'h1' : 'h2';
            return (
              <div key={s.to} ref={(el) => void (copies.current[i] = el)} className="landing-copy" style={i ? { opacity: 0, visibility: 'hidden' } : undefined}>
                <Title className="text-balance">{s.title}</Title>
                <p>{s.text}</p>
                <div className="flex flex-wrap gap-2">
                  <Link to={s.to} className="btn btn-lg btn-primary">
                    {s.action}
                  </Link>
                  {i === 0 && (
                    <Link to="/finder" className="btn btn-lg btn-quiet">
                      Find a scent
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
          {mode === 'side' &&
            STOPS.map((s, i) => (
              <div key={s.to} ref={(el) => void (recipes.current[i] = el)} className="landing-recipe" style={i ? { opacity: 0, visibility: 'hidden' } : undefined}>
                <Recipe {...s} />
              </div>
            ))}
          <p ref={cue} aria-hidden className="landing-cue">
            Scroll for the next bottle
            <Icon name="down" />
          </p>
        </div>
      </div>
    </section>
  );
}
