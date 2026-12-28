import { useMemo, useState } from 'react';
import type { AccordFamily, FragranceNote } from '@/domain/types';
import { FAMILY_LABEL, FAMILY_ORDER } from '@/data/notes';
import { Icon } from '@/shared/ui/Icon';
import { NoteChip } from './NoteChip';

/** Every note by family. On a phone the families fold, so 108 notes do not
 *  stand between the reader and what they were building. */
export function NoteSelector({
  notes,
  selectedIds,
  onToggle,
  collapsible = false,
}: {
  notes: FragranceNote[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  collapsible?: boolean;
}) {
  const grouped = useMemo(
    () =>
      FAMILY_ORDER.map((family) => ({ family, items: notes.filter((n) => n.family === family) })).filter(
        (g) => g.items.length > 0,
      ),
    [notes],
  );
  const [open, setOpen] = useState<Set<AccordFamily>>(() => new Set(grouped[0] ? [grouped[0].family] : []));
  const toggle = (f: AccordFamily) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(f)) next.add(f);
      return next;
    });
  const selected = new Set(selectedIds);

  return (
    <div className={collapsible ? '' : 'flex flex-col gap-6'}>
      {grouped.map(({ family, items }) => {
        const isOpen = !collapsible || open.has(family);
        const picked = items.filter((n) => selected.has(n.id)).length;
        const count = (
          <span className="text-[14px] tabular-nums text-muted">{picked ? `${picked} of ${items.length}` : items.length}</span>
        );
        return (
          <div key={family} className={collapsible ? 'border-b border-line' : ''}>
            {collapsible ? (
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(family)}
                className="flex h-12 w-full items-center gap-3 text-left"
              >
                <span className="label">{FAMILY_LABEL[family]}</span>
                {count}
                <Icon name="down" className={`ml-auto text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
            ) : (
              <p className="mb-1 flex items-baseline gap-2 border-b border-line pb-2">
                <span className="label">{FAMILY_LABEL[family]}</span>
                {count}
              </p>
            )}
            {isOpen && (
              <ul className={`-mx-2.5 grid grid-cols-2 sm:grid-cols-3 ${collapsible ? 'pb-3' : ''}`}>
                {items.map((note) => (
                  <li key={note.id} className="min-w-0">
                    <NoteChip note={note} selected={selected.has(note.id)} onToggle={() => onToggle(note.id)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
