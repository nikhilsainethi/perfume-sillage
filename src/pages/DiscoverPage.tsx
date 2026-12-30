import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NOTES, NOTES_LIST, WHEEL_NOTES } from '@/data/notes';
import { useDiscovery } from '@/store/discoveryStore';
import { useActivePerfume, useMatches } from '@/store/selectors';
import { BottleGallery } from '@/features/discover/BottleGallery';
import { NoteBand } from '@/features/discover/NoteBand';
import { NotePicker } from '@/features/atelier/NotePicker';
import { ComparisonMatrix } from '@/features/compare/ComparisonMatrix';
import { PerfumeDetailPanel } from '@/features/detail/PerfumeDetailPanel';
import { AnimatedNumber } from '@/shared/ui/AnimatedNumber';
import { Blotter } from '@/shared/ui/Blotter';
import { Footer } from '@/shared/ui/Footer';
import { Icon } from '@/shared/ui/Icon';
import { PerfumeCard } from '@/shared/ui/PerfumeCard';
import { Segmented } from '@/shared/ui/Segmented';

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

function Results() {
  const s = useDiscovery();
  const matches = useMatches();
  const ids = s.selectedNoteIds;
  const otherFilters = s.searchQuery.trim() || s.selectedAccords.length > 0 || s.typeFilter !== 'all';

  const clearOthers = () => {
    s.setSearch('');
    s.selectedAccords.forEach((f) => s.toggleAccord(f));
    s.setTypeFilter('all');
  };

  if (ids.length === 0)
    return (
      <div className="rounded-panel bg-raised p-6 sm:p-8">
        <h3 className="font-display text-[24px] leading-7 text-ink">Your matches appear here</h3>
        <p className="mt-2 max-w-[40ch] text-ink-2">
          Pick one or more notes. A note in the heart of a perfume counts for more than one that is gone in minutes.
        </p>
        <p className="mt-6 text-[14px] text-ink-2">Try a pair of notes</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {[
            ['rose', 'oud'],
            ['vanilla', 'tobacco'],
            ['bergamot', 'vetiver'],
          ].map((pair) => (
            <li key={pair.join()}>
              <button type="button" onClick={() => pair.forEach((id) => s.toggleNote(id))} className="btn btn-quiet">
                {pair.map((id) => NOTES[id].name).join(' and ')}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => s.toggleNote(id)}
            aria-label={`Remove ${NOTES[id]?.name}`}
            className="flex h-8 items-center gap-2 rounded-control border border-line bg-card pl-3 pr-2 text-[14px] text-ink transition-colors hover:bg-raised"
          >
            <Blotter noteId={id} className="!w-7" />
            {NOTES[id]?.name}
            <Icon name="x" className="!h-4 !w-4 text-muted" />
          </button>
        ))}
        <button type="button" onClick={s.clearNotes} className="btn btn-text !h-8">
          Clear
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[16px] text-ink">
          <AnimatedNumber value={matches.length} /> {matches.length === 1 ? 'perfume' : 'perfumes'}
        </p>
        {ids.length > 1 && (
          <Segmented
            label="Match notes"
            value={s.matchMode}
            onChange={s.setMatchMode}
            options={[
              { value: 'partial', label: 'Any of them' },
              { value: 'exact', label: 'All of them' },
            ]}
          />
        )}
      </div>
      {otherFilters && (
        <p className="mt-2 text-[14px] text-ink-2">
          Filters from the library still apply.{' '}
          <button type="button" onClick={clearOthers} className="link">
            Remove them
          </button>
        </p>
      )}

      {matches.length === 0 ? (
        <p className="mt-6 rounded-card bg-raised p-6 text-ink-2">No perfume has all of these notes. Remove one, or match any of them.</p>
      ) : (
        <>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {matches.slice(0, 6).map(({ perfume, matchedNoteIds }) => (
              <li key={perfume.id} className="min-w-0">
                <PerfumeCard
                  perfume={perfume}
                  onOpen={s.openDetail}
                  sizes="200px"
                  meta={ids.length > 1 ? `${matchedNoteIds.length} of ${ids.length} notes` : undefined}
                />
              </li>
            ))}
          </ul>
          <Link to="/library" className="btn btn-lg btn-primary mt-8">
            See all {matches.length} in the library
          </Link>
        </>
      )}
    </div>
  );
}

export function DiscoverPage() {
  const location = useLocation();
  const activePerfume = useActivePerfume();
  const s = useDiscovery();

  // links from other pages can ask for the comparison
  useEffect(() => {
    const target = (location.state as { scrollTo?: string } | null)?.scrollTo;
    if (!target) return;
    const frame = requestAnimationFrame(() => scrollToId(target));
    return () => cancelAnimationFrame(frame);
  }, [location.state]);

  const onCompare = (a: string, b: string) => {
    s.setComparisonOriginal(a);
    s.setComparisonClone(b);
    s.closeDetail();
    requestAnimationFrame(() => scrollToId('compare'));
  };

  return (
    <>
      <main>
        <BottleGallery />
        <NoteBand />
        <section id="discover" aria-labelledby="discover-title" className="shell mt-14 sm:mt-20">
          <h2 id="discover-title" className="h-section">
            Search by smell
          </h2>
          <p className="mt-3 max-w-[56ch] text-[17px] leading-7 text-ink-2">
            Pick the notes you like and see which perfumes carry them
          </p>
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] lg:gap-16">
            <div className="min-w-0">
              <NotePicker
                notes={NOTES_LIST}
                wheelNotes={WHEEL_NOTES}
                selectedIds={s.selectedNoteIds}
                onToggle={s.toggleNote}
              />
            </div>
            <div id="note-results" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              {s.selectedNoteIds.length > 0 && (
                <button type="button" className="link mb-3 min-h-11 lg:hidden" onClick={() => scrollToId('discover')}>
                  Choose more notes
                </button>
              )}
              <Results />
            </div>
          </div>
        </section>
        <ComparisonMatrix />
      </main>
      <Footer />

      {activePerfume && (
        <PerfumeDetailPanel
          perfume={activePerfume}
          onClose={s.closeDetail}
          onOpen={s.openDetail}
          onCompare={onCompare}
        />
      )}
    </>
  );
}
