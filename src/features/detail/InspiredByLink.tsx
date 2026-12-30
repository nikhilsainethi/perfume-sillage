import type { Perfume } from '@/domain/types';
import { notesInCommon } from '@/domain/wording';
import { useCounterpart } from '@/store/selectors';
import { BottleVisual } from '@/shared/ui/BottleVisual';

/** The original behind an interpretation, or the best known interpretation of an original. */
export function InspiredByLink({
  perfume,
  onOpen,
  onCompare,
}: {
  perfume: Perfume;
  onOpen: (id: string) => void;
  onCompare: (originalId: string, cloneId: string) => void;
}) {
  const link = useCounterpart(perfume);
  if (!link) return null;
  const { counterpart, relationship } = link;

  return (
    <div className="inspiration flex items-center gap-4 rounded-card border border-line bg-card p-3">
      <button
        type="button"
        onClick={() => onOpen(counterpart.id)}
        className="group flex min-w-0 flex-1 items-center gap-4 rounded-control text-left"
      >
        <span className="h-20 w-16 shrink-0 overflow-hidden rounded-control">
          <BottleVisual perfume={counterpart} variant="thumb" />
        </span>
        <span className="min-w-0">
          <span className="block text-[13px] leading-5 text-muted">
            {perfume.type === 'clone' ? 'Inspired by' : 'Has an interpretation'}
          </span>
          <span className="block break-words font-display text-[20px] leading-6 text-ink transition-colors group-hover:text-accent">
            {counterpart.name}
          </span>
          <span className="block break-words text-[14px] leading-5 text-ink-2">
            {counterpart.brand}, {notesInCommon(relationship.sharedNoteIds.length)}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => onCompare(relationship.originalId, relationship.cloneId)}
        className="btn btn-quiet"
      >
        Compare
      </button>
    </div>
  );
}
