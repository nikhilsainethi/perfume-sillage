import type { FragranceNote } from '@/domain/types';
import { Blotter } from '@/shared/ui/Blotter';

export function NoteChip({ note, selected, onToggle }: { note: FragranceNote; selected: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={note.description}
      onClick={onToggle}
      className={`flex min-h-11 w-full min-w-0 items-center gap-2 rounded-control px-2.5 py-1 text-left text-[14px] leading-5 transition-colors ${
        selected ? 'bg-ink text-white' : 'text-ink hover:bg-raised'
      }`}
    >
      <Blotter color={note.color} className="!w-6 sm:!w-8" />
      <span className="break-words">{note.name}</span>
    </button>
  );
}
