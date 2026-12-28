import type { FragranceNote } from '@/domain/types';
import { Blotter } from '@/shared/ui/Blotter';

export function NoteChip({ note, selected, onToggle }: { note: FragranceNote; selected: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={note.description}
      onClick={onToggle}
      className={`flex h-10 w-full min-w-0 items-center gap-2.5 rounded-control px-2.5 text-left text-[14px] transition-colors ${
        selected ? 'bg-ink text-white' : 'text-ink hover:bg-raised'
      }`}
    >
      <Blotter color={note.color} className="!w-8" />
      <span className="truncate">{note.name}</span>
    </button>
  );
}
