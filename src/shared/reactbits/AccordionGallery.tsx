// Adapted from React Bits (reactbits.dev) by David Haz. MIT + Commons Clause, see ./LICENSE.md
import { useRef, useEffect, useState, useCallback, type KeyboardEvent } from 'react';
import { gsap } from 'gsap';

export interface AccordionGalleryItem {
  image: string;
  label?: string;
  detail?: string;
  alt?: string;
}

export interface AccordionGalleryProps {
  items?: AccordionGalleryItem[];
  defaultIndex?: number;
  height?: number;
  gap?: number;
  radius?: number;
  expandRatio?: number;
  orientation?: 'horizontal' | 'vertical';
  duration?: number;
  ease?: string;
  parallax?: number;
  tilt?: number;
  trigger?: 'hover' | 'click';
  showLabels?: boolean;
  className?: string;
  ariaLabel?: string;
  /** where the label sits, so it can land on something in the picture */
  labelTop?: string;
  onOpen?: (index: number) => void;
}

const DEFAULT_ITEMS: AccordionGalleryItem[] = [];

const AccordionGallery = ({
  items = DEFAULT_ITEMS,
  defaultIndex = 2,
  height = 460,
  gap = 10,
  radius = 16,
  expandRatio = 0.52,
  orientation = 'horizontal',
  duration = 0.6,
  ease = 'power3.out',
  parallax = 0.5,
  tilt = 8,
  trigger = 'hover',
  showLabels = true,
  className = '',
  ariaLabel = 'Image accordion',
  labelTop = '88%',
  onOpen
}: AccordionGalleryProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const mediaRefs = useRef<(HTMLElement | null)[]>([]);
  const barRefs = useRef<(HTMLElement | null)[]>([]);
  const textRefs = useRef<(HTMLElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const firstRunRef = useRef(true);
  const mediaSizeRef = useRef(320);

  const vertical = orientation === 'vertical';
  const count = items.length;
  const [active, setActive] = useState(Math.min(Math.max(defaultIndex, 0), count - 1));

  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const applyLayout = useCallback(
    (animate: boolean) => {
      const panels = panelRefs.current;
      if (!panels.length) return;

      const r = Math.min(Math.max(expandRatio, 0.2), 0.9);
      const grow = count > 1 ? (r * (count - 1)) / (1 - r) : 1;
      const mediaSize = mediaSizeRef.current;

      tlRef.current?.kill();
      const dur = animate && !prefersReduced ? duration : 0;
      const tl = gsap.timeline();

      panels.forEach((panel, i) => {
        if (!panel) return;
        const isActive = i === active;
        const media = mediaRefs.current[i];
        const bar = barRefs.current[i];
        const text = textRefs.current[i];

        const rot = isActive ? 0 : i < active ? tilt : -tilt;
        const rotProp = vertical ? { rotateX: -rot } : { rotateY: rot };

        tl.to(panel, { flexGrow: isActive ? grow : 1, ...rotProp, duration: dur, ease }, 0);

        if (media) {
          const drift = Math.max(-1.5, Math.min(1.5, active - i));
          const shift = drift * parallax * mediaSize * 0.06;
          tl.to(
            media,
            {
              xPercent: -50,
              yPercent: -50,
              x: vertical ? 0 : isActive ? 0 : shift,
              y: vertical ? (isActive ? 0 : shift) : 0,
              duration: dur,
              ease
            },
            0
          );
        }

        if (showLabels && bar && text) {
          if (isActive) {
            tl.to(text, { opacity: 1, duration: dur, delay: dur * 0.4, ease }, 0);
          } else {
            tl.to(text, { opacity: 0, x: 0, duration: dur * 0.3, ease }, 0);
          }
        }
      });

      tlRef.current = tl;
    },
    [
      active,
      count,
      expandRatio,
      duration,
      ease,
      vertical,
      tilt,
      parallax,
      showLabels,
      prefersReduced
    ]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const total = vertical ? rect.height : rect.width;
      const usable = Math.max(total - gap * (count - 1), 120);
      const size = Math.max(140, usable * Math.min(Math.max(expandRatio, 0.2), 0.9) * 1.22);
      mediaSizeRef.current = size;
      el.style.setProperty('--ag-media-size', `${size}px`);
      applyLayout(!firstRunRef.current);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyLayout, gap, count, expandRatio, vertical]);

  useEffect(() => {
    applyLayout(!firstRunRef.current);
    firstRunRef.current = false;
  }, [applyLayout]);

  useEffect(
    () => () => {
      tlRef.current?.kill();
    },
    []
  );

  const handleEnter = (i: number) => {
    if (trigger === 'hover') setActive(i);
  };

  const handleClick = (i: number) => {
    setActive(i);
    onOpen?.(i);
  };

  const handleKeyDown = (i: number, e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      panelRefs.current[(i + 1) % count]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      panelRefs.current[(i - 1 + count) % count]?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`flex ${vertical ? 'flex-col' : 'flex-row'} w-full max-w-full ${className}`}
      style={{ gap: `${gap}px`, height: vertical ? `${Math.round(height * 1.6)}px` : `${height}px` }}
      role="group"
      aria-label={ariaLabel}
    >
      {items.map((item, i) => {
        const isActive = i === active;
        return (
          <button
            key={item.label ?? i}
            type="button"
            ref={(el: HTMLElement | null) => {
              panelRefs.current[i] = el;
            }}
            className="relative block min-h-0 min-w-0 flex-[1_1_0] cursor-pointer overflow-hidden bg-stage text-left"
            style={{ borderRadius: `${radius}px`, willChange: 'flex-grow' }}
            onClick={() => handleClick(i)}
            onMouseEnter={() => handleEnter(i)}
            onFocus={() => setActive(i)}
            onKeyDown={e => handleKeyDown(i, e)}
            aria-label={[item.label, item.detail].filter(Boolean).join(', ')}
          >
            <span
              ref={(el: HTMLElement | null) => {
                mediaRefs.current[i] = el;
              }}
              className="absolute left-1/2 top-1/2"
              style={{
                width: vertical ? '100%' : 'var(--ag-media-size, 320px)',
                height: vertical ? 'var(--ag-media-size, 320px)' : '100%',
                willChange: 'transform'
              }}
            >
              <img src={item.image} alt="" draggable={false} loading="lazy" className="block h-full w-full select-none object-cover" />
            </span>
            {showLabels && (
              <span className="pointer-events-none absolute inset-x-1 z-[2] flex -translate-y-1/2 flex-col items-center whitespace-nowrap" style={{ top: labelTop }} aria-hidden="true">
                <span
                  ref={(el: HTMLElement | null) => {
                    barRefs.current[i] = el;
                  }}
                  className="font-display text-[20px] font-medium leading-6 text-ink"
                >
                  {item.label}
                </span>
                <span
                  ref={(el: HTMLElement | null) => {
                    textRefs.current[i] = el;
                  }}
                  className={`text-[13px] leading-4 text-ink-2 opacity-0 ${isActive ? '' : 'absolute top-full'}`}
                >
                  {item.detail}
                </span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default AccordionGallery;
