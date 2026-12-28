import { useMemo, useRef } from 'react';
import type { ComparisonResult } from '@/domain/types';
import { NOTES } from '@/data/notes';
import { useIsMobile } from '@/shared/hooks/useMediaQuery';
import { OlfactoryPyramid } from '@/features/detail/OlfactoryPyramid';
import { NoteConnectionMap } from './NoteConnectionMap';

/** The two pyramids face each other and a line joins every note they share. */
export function PairedPyramids({ result }: { result: ComparisonResult }) {
  const { original, clone, layers } = result;
  const isMobile = useIsMobile();
  const host = useRef<HTMLDivElement>(null);
  const left = useRef(new Map<string, HTMLElement>());
  const right = useRef(new Map<string, HTMLElement>());

  const registerLeft = (id: string, el: HTMLElement | null) => {
    if (el) left.current.set(id, el);
    else left.current.delete(id);
  };
  const registerRight = (id: string, el: HTMLElement | null) => {
    if (el) right.current.set(id, el);
    else right.current.delete(id);
  };

  const sharedIds = useMemo(() => [...new Set(layers.flatMap((l) => l.shared.map((n) => n.noteId)))], [layers]);
  const matches = useMemo(
    () => sharedIds.map((id) => ({ noteId: id, color: NOTES[id]?.color ?? 'var(--ink)' })),
    [sharedIds],
  );

  return (
    <div ref={host} className="relative grid grid-cols-2 gap-6 sm:gap-24 lg:gap-56">
      <div className="min-w-0">
        <p className="mb-4 truncate text-[16px] text-ink sm:text-right">{original.name}</p>
        <OlfactoryPyramid
          pyramid={original.pyramid}
          layout="stack"
          mirrored={!isMobile}
          highlightNoteIds={sharedIds}
          registerNoteRef={registerLeft}
        />
      </div>
      <div className="min-w-0">
        <p className="mb-4 truncate text-[16px] text-ink">{clone.name}</p>
        <OlfactoryPyramid
          pyramid={clone.pyramid}
          layout="stack"
          highlightNoteIds={sharedIds}
          registerNoteRef={registerRight}
        />
      </div>
      {!isMobile && (
        <NoteConnectionMap
          containerRef={host}
          originalRefs={left}
          cloneRefs={right}
          matches={matches}
          revision={`${original.id}-${clone.id}`}
        />
      )}
      <p className="sr-only">
        {sharedIds.length} shared notes: {sharedIds.map((id) => NOTES[id]?.name ?? id).join(', ')}
      </p>
    </div>
  );
}
