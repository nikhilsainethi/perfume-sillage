import { useLayoutEffect, useRef } from 'react';

// One threshold for the app. It brings the overlapping, blurred edges back
// into focus while the old word flows into the next one.
export function MorphFilter() {
  return (
    <svg width="0" height="0" aria-hidden className="absolute pointer-events-none">
      <defs>
        <filter id="sillage-morph" colorInterpolationFilters="sRGB" x="-15%" width="130%" y="-60%" height="220%">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 12 -4" />
        </filter>
      </defs>
    </svg>
  );
}

/** The real text changes immediately, including for assistive technology.
 * The old word is paint only and never contributes to layout or selection. */
export function MorphText({ children, still = false }: { children: string; still?: boolean }) {
  const previous = useRef(children);
  const oldWord = useRef<HTMLSpanElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = children;
    const old = oldWord.current, next = word.current;
    if (!old || !next || still || from === children || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = next.parentElement!;
    old.dataset.text = from;
    wrap.style.filter = 'url(#sillage-morph)';
    const frames = [
      { opacity: 1, filter: 'blur(0px)' },
      { opacity: .78, filter: 'blur(1.6px)', offset: .42 },
      { opacity: .42, filter: 'blur(4px)', offset: .6 },
      { opacity: 0, filter: 'blur(9px)' },
    ];
    const out = old.animate(frames, 400);
    const into = next.animate(frames, { duration: 400, direction: 'reverse' });
    into.onfinish = () => { wrap.style.filter = ''; };
    return () => {
      out.cancel();
      into.cancel();
      wrap.style.filter = '';
    };
  }, [children, still]);

  return (
    <span className="morph-text">
      <span ref={oldWord} aria-hidden className="morph-old" />
      <span ref={word}>{children}</span>
    </span>
  );
}
