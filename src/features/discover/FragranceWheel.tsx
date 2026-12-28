// The note wheel, laid out the way a perfumer fans blotters over a bench: every
// note is a labelled paper strip dipped in its family's colour. Choosing one
// pulls its strip out of the fan.

import { useMemo, useState } from 'react';
import type { FragranceNote } from '@/domain/types';
import { FAMILY_LABEL, FAMILY_ORDER } from '@/data/notes';

const FAMILY_GAP = 0.8; // in strips

export function FragranceWheel({
  notes,
  selectedIds,
  onToggle,
}: {
  notes: FragranceNote[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const [focused, setFocused] = useState<FragranceNote | null>(null);
  const selected = new Set(selectedIds);

  const strips = useMemo(() => {
    const families = FAMILY_ORDER.map((f) => notes.filter((n) => n.family === f)).filter((g) => g.length);
    const step = 360 / (notes.length + families.length * FAMILY_GAP);
    const out: { note: FragranceNote; angle: number }[] = [];
    let at = -90 + step / 2;
    for (const family of families) {
      for (const note of family) {
        out.push({ note, angle: at });
        at += step;
      }
      at += FAMILY_GAP * step;
    }
    return out;
  }, [notes]);

  return (
    <div
      role="group"
      aria-label="Notes, fanned by family"
      className="blotter-fan relative mx-auto aspect-square w-full max-w-[700px]"
      onMouseLeave={() => setFocused(null)}
    >
      {strips.map(({ note, angle }) => {
        const on = selected.has(note.id);
        const a = ((angle % 360) + 360) % 360;
        const flip = a > 90 && a < 270;
        return (
          <button
            key={note.id}
            type="button"
            aria-pressed={on}
            aria-label={`${note.name}, ${FAMILY_LABEL[note.family].toLowerCase()} note`}
            onClick={() => onToggle(note.id)}
            onMouseEnter={() => setFocused(note)}
            onFocus={() => setFocused(note)}
            onBlur={() => setFocused(null)}
            className="fan-strip"
            data-on={on || undefined}
            style={{ '--a': `${angle}deg`, '--stain': note.color } as React.CSSProperties}
          >
            <span className="fan-paper">
              <span className="fan-name" style={flip ? { transform: 'rotate(180deg)', textAlign: 'right' } : undefined}>
                {note.name}
              </span>
            </span>
          </button>
        );
      })}

      <div className="pointer-events-none absolute left-1/2 top-1/2 flex w-[30%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
        {focused ? (
          <>
            <span className="font-display text-[26px] leading-7 text-ink">{focused.name}</span>
            <span className="mt-1 text-[13px] leading-[18px] text-ink-2">{focused.description}</span>
          </>
        ) : (
          <>
            <span className="font-display text-[44px] leading-none tabular-nums text-ink">{selectedIds.length}</span>
            <span className="mt-1 text-[14px] text-ink-2">{selectedIds.length === 1 ? 'note chosen' : 'notes chosen'}</span>
          </>
        )}
      </div>
    </div>
  );
}
