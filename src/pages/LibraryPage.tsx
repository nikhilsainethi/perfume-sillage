import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { AccordFamily } from '@/domain/types';
import { useDiscovery, type BrowseView, type SortMode, type TypeFilter } from '@/store/discoveryStore';
import { useOrderedPerfumes } from '@/store/selectors';
import { carryBottle } from '@/shared/motion/carryBottle';
import { useIsMobile } from '@/shared/hooks/useMediaQuery';
import { FAMILY_COLOR, FAMILY_LABEL, FAMILY_ORDER, NOTES } from '@/data/notes';
import { MERGED_INTO } from '@/data/importFixes';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { BrowseGrid } from '@/features/carousel/BrowseGrid';
import { CarouselEmptyState } from '@/features/carousel/CarouselEmptyState';
import { FanningCarousel } from '@/features/carousel/FanningCarousel';
import { PerfumeDetailPanel } from '@/features/detail/PerfumeDetailPanel';
import { AnimatedNumber } from '@/shared/ui/AnimatedNumber';
import { Blotter } from '@/shared/ui/Blotter';
import { flaconSrc, SHAPE_MEANING } from '@/shared/ui/bottle';
import { Footer } from '@/shared/ui/Footer';
import { Icon } from '@/shared/ui/Icon';
import { Segmented } from '@/shared/ui/Segmented';

const SORTS: { value: SortMode; label: string }[] = [
  { value: 'relevance', label: 'Best match' },
  { value: 'year', label: 'Oldest first' },
  { value: 'name', label: 'Name' },
  { value: 'house', label: 'House' },
];

const carries = (family: AccordFamily) =>
  PERFUMES.filter((p) => p.accords.some((a) => a.family === family && a.weight >= 0.15)).length;
const FAMILY_COUNT = Object.fromEntries(FAMILY_ORDER.map((f) => [f, carries(f)])) as Record<AccordFamily, number>;

function Tag({ children, onRemove, label }: { children: React.ReactNode; onRemove: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className="flex h-8 items-center gap-2 rounded-control border border-line bg-card pl-3 pr-2 text-[14px] text-ink transition-colors hover:bg-raised"
    >
      {children}
      <Icon name="x" className="!h-4 !w-4 text-muted" />
    </button>
  );
}

function BottleKey() {
  return (
    <div>
      <h2 className="label">How to read the bottles</h2>
      <p className="mt-1 text-[14px] leading-5 text-ink-2">
        Liquid colour is the leading family. Shape is the concentration.
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {(Object.keys(SHAPE_MEANING) as (keyof typeof SHAPE_MEANING)[]).map((s) => (
          <li key={s} className="flex items-center gap-3 text-[14px] text-ink-2">
            <img src={flaconSrc(s, 'amber', true)} alt="" width={36} height={45} loading="lazy" className="rounded-[6px]" />
            {SHAPE_MEANING[s]}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LibraryPage() {
  const ordered = useOrderedPerfumes();
  const navigate = useNavigate();
  const location = useLocation();

  // The address decides which sheet is open. Opening adds a history entry, so
  // Back closes the sheet; stepping between perfumes replaces it.
  const { scentId } = useParams<{ scentId: string }>();
  const activePerfume = scentId ? PERFUME_BY_ID[scentId] : undefined;
  const openedHere = Boolean((location.state as { openedHere?: boolean } | null)?.openedHere);
  const openScent = (id: string) => {
    if (scentId) navigate(`/s/${id}`, { replace: true, state: location.state });
    else carryBottle(id, true, () => navigate(`/s/${id}`, { state: { openedHere: true } }));
  };
  const closeScent = () => {
    if (!scentId) return;
    carryBottle(scentId, false, () => (openedHere ? navigate(-1) : navigate('/library', { replace: true })));
  };

  const isMobile = useIsMobile();
  const s = useDiscovery();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const ids = useMemo(() => ordered.map((p) => p.id), [ordered]);

  const onCompare = (originalId: string, cloneId: string) => {
    s.setComparisonOriginal(originalId);
    s.setComparisonClone(cloneId);
    navigate('/discover', { state: { scrollTo: 'compare' } });
  };

  const clearAll = () => s.showOnly({});

  const view: BrowseView = s.browseView ?? 'grid';
  const query = s.searchQuery.trim();
  const filterCount = (query ? 1 : 0) + s.selectedNoteIds.length + s.selectedAccords.length + (s.typeFilter !== 'all' ? 1 : 0);

  const filters = (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="label mb-2">Kind</h2>
        <Segmented<TypeFilter>
          label="Kind"
          value={s.typeFilter}
          onChange={s.setTypeFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'original', label: 'Originals' },
            { value: 'clone', label: 'Inspired' },
          ]}
        />
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[14px] leading-5 text-ink-2">
          <input
            type="checkbox"
            checked={s.linkClones}
            onChange={s.toggleLinkClones}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
          />
          Keep originals beside the scents they inspired
        </label>
      </div>

      <div>
        <h2 className="label mb-1">Family</h2>
        <ul>
          {FAMILY_ORDER.map((f) => {
            const on = s.selectedAccords.includes(f);
            return (
              <li key={f}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => s.toggleAccord(f)}
                  className={`-mx-2 flex h-9 w-[calc(100%+16px)] items-center gap-3 rounded-control px-2 text-[15px] transition-colors ${
                    on ? 'bg-ink text-white' : 'text-ink hover:bg-raised'
                  }`}
                >
                  <Blotter color={FAMILY_COLOR[f]} strength={0.7} className="!w-9" />
                  {FAMILY_LABEL[f]}
                  <span className={`ml-auto text-[14px] tabular-nums ${on ? 'text-white' : 'text-muted'}`}>
                    {FAMILY_COUNT[f]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h2 className="label">Notes</h2>
        {s.selectedNoteIds.length > 1 && (
          <Segmented
            label="Match notes"
            className="mt-2"
            value={s.matchMode}
            onChange={s.setMatchMode}
            options={[
              { value: 'partial', label: 'Any of them' },
              { value: 'exact', label: 'All of them' },
            ]}
          />
        )}
        <p className="mt-1 text-[14px] leading-5 text-ink-2">
          <Link to="/discover" className="link">
            {s.selectedNoteIds.length ? 'Change notes on the wheel' : 'Pick notes on the wheel'}
          </Link>
        </p>
      </div>

      <BottleKey />
    </div>
  );

  if (scentId && !activePerfume) {
    const kept = MERGED_INTO[scentId]; // a link to an entry that was a repeat
    return <Navigate to={kept ? `/s/${kept}` : '/library'} replace />;
  }

  return (
    <>
      <main className="shell pt-10 sm:pt-12">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <h1 className="h-page">
            Library
            <span className="ml-4 align-baseline font-sans text-[16px] tracking-normal text-ink-2">
              <AnimatedNumber value={ordered.length} /> {ordered.length === 1 ? 'perfume' : 'perfumes'}
            </span>
          </h1>
        </header>

        <div className="sticky top-16 z-20 -mx-5 mt-6 flex items-center gap-2 border-b border-line bg-page px-5 py-3 sm:-mx-8 sm:px-8">
          <div role="search" className="relative min-w-0 flex-1 sm:max-w-[420px]">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={s.searchQuery}
              onChange={(e) => s.setSearch(e.target.value)}
              aria-label="Search by perfume, house, perfumer or note"
              placeholder={isMobile ? 'Search' : 'Perfume, house, perfumer or note'}
              className="field !h-10 pl-10 !text-[16px] sm:!text-[15px]"
            />
          </div>
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((o) => !o)}
            className="btn btn-quiet lg:hidden"
          >
            <Icon name="sliders" />
            <span className="hidden sm:inline">Filters</span>
            {filterCount > 0 && <span className="tabular-nums">{filterCount}</span>}
          </button>
          <div className="ml-auto flex items-center gap-2">
            <label className="relative">
              <span className="sr-only">Sort by</span>
              <select
                value={s.sortMode}
                onChange={(e) => s.setSortMode(e.target.value as SortMode)}
                className="h-10 cursor-pointer appearance-none rounded-control border border-line bg-card pl-3 pr-9 text-[14px] text-ink transition-colors hover:border-[var(--line-strong)]"
              >
                {SORTS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <Icon name="down" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
            </label>
            <Segmented<BrowseView>
              label="Layout"
              className="!hidden sm:!inline-grid"
              value={view}
              onChange={s.setBrowseView}
              options={[
                { value: 'grid', label: 'Grid' },
                { value: 'fan', label: 'Fan' },
              ]}
            />
          </div>
        </div>

        {filtersOpen && <div className="mt-6 rounded-card border border-line bg-card p-5 lg:hidden">{filters}</div>}

        <div className="mt-8 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-12">
          <aside aria-label="Filters" className="hidden lg:block">
            {filters}
          </aside>

          <section id="browse" aria-label="Perfumes" className="min-w-0">
            {filterCount > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {query && (
                  <Tag label={query} onRemove={() => s.setSearch('')}>
                    {query}
                  </Tag>
                )}
                {s.selectedNoteIds.map((id) => (
                  <Tag key={id} label={NOTES[id]?.name ?? id} onRemove={() => s.toggleNote(id)}>
                    <Blotter noteId={id} className="!w-7" />
                    {NOTES[id]?.name ?? id}
                  </Tag>
                ))}
                {s.selectedAccords.map((f) => (
                  <Tag key={f} label={FAMILY_LABEL[f]} onRemove={() => s.toggleAccord(f)}>
                    {FAMILY_LABEL[f]}
                  </Tag>
                ))}
                {s.typeFilter !== 'all' && (
                  <Tag label="kind" onRemove={() => s.setTypeFilter('all')}>
                    {s.typeFilter === 'original' ? 'Originals' : 'Inspired'}
                  </Tag>
                )}
                <button type="button" onClick={clearAll} className="btn btn-text !h-8">
                  Clear all
                </button>
              </div>
            )}

            {ordered.length === 0 ? (
              <CarouselEmptyState
                matchMode={s.matchMode}
                onMatchAny={() => s.setMatchMode('partial')}
                onClear={clearAll}
              />
            ) : view === 'grid' ? (
              <BrowseGrid perfumes={ordered} onOpen={openScent} />
            ) : (
              <FanningCarousel perfumes={ordered} onOpen={openScent} />
            )}
          </section>
        </div>
      </main>
      <Footer />

      {/* No AnimatePresence: its exit callback proved unreliable on this portal
          and could leave an invisible overlay blocking the page. */}
      {activePerfume && (
        <PerfumeDetailPanel
          perfume={activePerfume}
          siblings={ids}
          onClose={closeScent}
          onOpen={openScent}
          onCompare={onCompare}
        />
      )}
    </>
  );
}
