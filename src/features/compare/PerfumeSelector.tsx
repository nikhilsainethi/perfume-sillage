import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { ease } from '@/shared/motion/motion';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { Icon } from '@/shared/ui/Icon';
import { OriginalCloneBadge } from '@/shared/ui/OriginalCloneBadge';

const MAX_SHOWN = 48;

const ALL = [...PERFUMES].sort((a, b) =>
  `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`),
);

export function PerfumeSelector({
  role,
  value,
  onChange,
}: {
  role: 'original' | 'clone'; // left / right side (visual temperature)
  value: string | null;
  onChange: (id: string) => void;
}) {
  const selected = value ? PERFUME_BY_ID[value] ?? null : null;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const roleLabel = role === 'original' ? 'First perfume' : 'Second perfume';

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q
      ? ALL.filter((p) => `${p.name} ${p.brand}`.toLowerCase().includes(q))
      : ALL;
    return pool.slice(0, MAX_SHOWN);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  useEffect(() => {
    if (open) {
      // focus the filter box once the dropdown paints
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const show = () => {
    setQuery('');
    setHighlight(0);
    setOpen(true);
  };

  const choose = (id: string) => {
    onChange(id);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      show();
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const opt = options[highlight];
      if (opt) choose(opt.id);
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <span className="mb-1.5 block text-[14px] leading-5 text-ink-2">
        {roleLabel}
      </span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        className="flex min-h-[52px] py-1 w-full items-center justify-between gap-2 rounded-control border border-line bg-card pl-2 pr-3 text-left transition-colors hover:border-[var(--line-strong)]"
      >
        <span className="flex min-w-0 items-center gap-3">
          {selected ? (
            <>
              <span className="h-10 w-8 shrink-0 overflow-hidden rounded-[6px]">
                <BottleVisual perfume={selected} variant="thumb" />
              </span>
              <span className="min-w-0">
                <span className="block break-words font-display text-[18px] leading-tight text-ink">
                  {selected.name}
                </span>
                <span className="block break-words font-sans text-[13px] text-ink-2">
                  {selected.brand}
                </span>
              </span>
            </>
          ) : (
            <span className="truncate pl-1 text-[15px] text-muted">
              Choose a perfume
            </span>
          )}
        </span>
        <Icon name="down" className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: ease.enter }}
            className="absolute z-20 mt-2 w-full overflow-hidden rounded-control border border-[var(--line)] bg-card shadow-e2"
          >
            <div className="border-b border-[var(--line)] p-2">
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                placeholder="Name or house"
                aria-label={`Filter ${roleLabel} scents`}
                className="w-full rounded-control bg-raised px-3 py-2 font-sans text-[16px] sm:text-[14px] text-ink placeholder:text-muted outline-none"
              />
            </div>
            <ul
              role="listbox"
              aria-label={`${roleLabel} fragrances`}
              className="scrollbar-thin max-h-[300px] overflow-y-auto p-1.5"
            >
              {options.length === 0 && (
                <li className="px-3 py-4 text-center font-sans text-[13px] text-muted">
                  No perfume matches
                </li>
              )}
              {options.map((p, i) => {
                const isSelected = p.id === value;
                const isHigh = i === highlight;
                return (
                  <li key={p.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => choose(p.id)}
                      onMouseEnter={() => setHighlight(i)}
                      className="flex w-full items-center gap-2 rounded-control p-2 sm:gap-3 sm:px-3 text-left outline-none transition-colors"
                      style={{ background: isHigh ? 'var(--raised)' : 'transparent' }}
                    >
                      <span className="h-10 w-8 shrink-0 overflow-hidden rounded-[6px]">
                        <BottleVisual perfume={p} variant="thumb" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-display text-[17px] leading-tight text-ink">
                          {p.name}
                        </span>
                        <span className="block break-words font-sans text-[13px] text-ink-2">
                          {p.brand}
                        </span>
                      </span>
                      {p.type === 'clone' && <span className="hidden lg:block"><OriginalCloneBadge type="clone" /></span>}
                      {isSelected && (
                        <Icon name="check" className="text-accent" />
                      )}
                    </button>
                  </li>
                );
              })}
              {options.length === MAX_SHOWN && (
                <li className="px-3 py-2 text-center font-sans text-[13px] text-muted">
                  Keep typing to see more
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
