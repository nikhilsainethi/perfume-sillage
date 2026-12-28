import { Suspense, lazy, useMemo, useState } from 'react';
import type { FragranceNote } from '@/domain/types';
import { FragranceWheel } from '@/features/discover/FragranceWheel';
import { NoteSelector } from '@/features/discover/NoteSelector';
import { useWebGLCapability } from '@/shared/webgl/useWebGLCapability';
import { useIsMobile } from '@/shared/hooks/useMediaQuery';
import { Icon } from '@/shared/ui/Icon';
import { Segmented } from '@/shared/ui/Segmented';

const NoteConstellation = lazy(() => import('./constellation/NoteConstellation'));

type View = 'wheel' | 'list' | 'orbit';
const LABEL: Record<View, string> = { wheel: 'Wheel', list: 'List', orbit: '3D' };

/** One way to pick notes, used by Discover and the Atelier. */
export function NotePicker({
  notes,
  wheelNotes,
  selectedIds,
  onToggle,
  initialView = 'wheel',
}: {
  notes: FragranceNote[]; // every note, for the list
  wheelNotes: FragranceNote[]; // the common ones, for the wheel and 3D
  selectedIds: string[];
  onToggle: (id: string) => void;
  initialView?: View;
}) {
  const canRender3D = useWebGLCapability();
  const isMobile = useIsMobile();
  const [chosen, setChosen] = useState<View>(initialView);
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const found = useMemo(
    () => (q ? notes.filter((n) => [n.name, ...(n.synonyms ?? [])].some((s) => s.toLowerCase().includes(q))) : notes),
    [notes, q],
  );

  const options: View[] = isMobile ? ['list'] : canRender3D ? ['wheel', 'list', 'orbit'] : ['wheel', 'list'];
  const view: View = q || isMobile ? 'list' : options.includes(chosen) ? chosen : 'wheel';

  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Find a note"
            placeholder="Find a note"
            className="field !h-10 pl-10 !text-[16px] sm:!text-[15px]"
          />
        </div>
        {options.length > 1 && (
          <Segmented<View>
            label="Show notes as"
            value={view}
            onChange={(v) => {
              setQuery('');
              setChosen(v);
            }}
            options={options.map((v) => ({ value: v, label: LABEL[v] }))}
          />
        )}
      </div>

      <div className="mt-6">
        {view === 'orbit' ? (
          <Suspense fallback={<div className="h-[600px] rounded-panel bg-raised" aria-busy="true" />}>
            <NoteConstellation notes={wheelNotes} selectedIds={selectedIds} onToggle={onToggle} height={600} />
          </Suspense>
        ) : view === 'wheel' ? (
          <FragranceWheel notes={wheelNotes} selectedIds={selectedIds} onToggle={onToggle} />
        ) : found.length ? (
          <NoteSelector key={q ? 'found' : 'all'} notes={found} selectedIds={selectedIds} onToggle={onToggle} collapsible={isMobile && !q} />
        ) : (
          <p className="text-ink-2">No note called “{query.trim()}”</p>
        )}
      </div>
    </div>
  );
}
