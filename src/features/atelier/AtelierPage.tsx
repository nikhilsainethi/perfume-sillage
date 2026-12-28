import { NOTES, NOTES_LIST, WHEEL_NOTES } from '@/data/notes';
import { PERFUMES } from '@/data/perfumes';
import type { NotePyramid } from '@/domain/types';
import { TIER_CAP, allRefs } from '@/domain/creation';
import { useAtelier } from '@/store/atelierStore';
import { Footer } from '@/shared/ui/Footer';
import { Icon } from '@/shared/ui/Icon';
import { useDraftPerfume } from './useDraftPerfume';
import { NotePicker } from './NotePicker';
import { CompositionPanel } from './CompositionPanel';
import { AnalysisPanel } from './AnalysisPanel';
import { AtlasPlacement } from './AtlasPlacement';

export function AtelierPage() {
  const toggleDraftNote = useAtelier((s) => s.toggleDraftNote);
  const pyramid = useAtelier((s) => s.draft.pyramid);
  const loadDecoded = useAtelier((s) => s.loadDecoded);
  const analysis = useDraftPerfume();

  const startFromClassic = () => {
    const p = PERFUMES[Math.floor(Math.random() * PERFUMES.length)];
    const copy = (tier: keyof NotePyramid) => p.pyramid[tier].slice(0, TIER_CAP).map((n) => ({ ...n }));
    loadDecoded({
      name: `After ${p.name}`.slice(0, 60),
      description: undefined,
      pyramid: { top: copy('top'), heart: copy('heart'), base: copy('base') },
      droppedNoteIds: [],
    });
  };

  return (
    <>
      <main className="shell pt-10 sm:pt-12">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <h1 className="h-page">Blend your own</h1>
            <p className="mt-3 max-w-[56ch] text-[17px] leading-7 text-ink-2">
              Pick notes, set how strong each one is, and see which real perfumes your blend lands beside
            </p>
          </div>
          <button type="button" onClick={startFromClassic} className="btn btn-quiet">
            Start from a random perfume
          </button>
        </header>

        <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <NotePicker
              notes={NOTES_LIST}
              wheelNotes={WHEEL_NOTES}
              selectedIds={allRefs(pyramid).map((n) => n.noteId)}
              onToggle={toggleDraftNote}
            />
          </div>
          <div id="composition" className="flex flex-col gap-14">
            <CompositionPanel draftPerfume={analysis.perfume} />
            {analysis.count > 0 && (
              <AnalysisPanel
                perfume={analysis.perfume}
                line={analysis.line}
                sparks={analysis.sparks}
                cautions={analysis.cautions}
              />
            )}
            <AtlasPlacement neighbors={analysis.neighbors} creation={analysis.perfume} />
          </div>
        </div>
      </main>
      <div className="pb-14 lg:pb-0">
        <Footer />
      </div>
      <PhoneBar pyramid={pyramid} />
    </>
  );
}

/** On a phone the blend sits below the whole note list. This bar shows what has
 *  landed so far and jumps to it. */
function PhoneBar({ pyramid }: { pyramid: NotePyramid }) {
  const refs = allRefs(pyramid);
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page lg:hidden">
      <div className="flex h-14 items-center justify-between gap-3 px-5">
        <span className="min-w-0 truncate text-[14px] text-ink-2">
          {refs.length === 0 ? 'No notes yet' : refs.map((r) => NOTES[r.noteId]?.name).join(', ')}
        </span>
        <button
          type="button"
          onClick={() => document.getElementById('composition')?.scrollIntoView({ behavior: 'smooth' })}
          className="btn btn-primary !h-9"
        >
          Your blend
          <Icon name="down" />
        </button>
      </div>
    </div>
  );
}
