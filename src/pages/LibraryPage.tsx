import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { AccordFamily } from '@/domain/types';
import { useDiscovery, type BrowseView, type SortMode, type TypeFilter } from '@/store/discoveryStore';
import { useOrderedPerfumes } from '@/store/selectors';
import { carryBottle } from '@/shared/motion/carryBottle';
import { FAMILY_COLOR, FAMILY_LABEL, FAMILY_ORDER, NOTES } from '@/data/notes';
import { featuredFirst } from '@/data/featured';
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
      className="flex min-h-10 max-w-full items-center gap-2 break-all rounded-control border border-line bg-card pl-3 pr-2 text-[14px] text-ink transition-colors hover:bg-raised"
    >
      {children}
      <Icon name="x" className="!h-4 !w-4 text-muted" />
    </button>
  );
}

function BottleKey() {
  return (
    <div>
      <h2 className="label">Illustrated bottles</h2>
      <p className="mt-1 text-[14px] leading-5 text-ink-2">
        Where a photo is missing, the liquid shows the leading family and the shape shows concentration.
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
  const s = useDiscovery();
  const matches = useOrderedPerfumes();
  const query = s.searchQuery.trim();
  const filterCount = (query ? 1 : 0) + s.selectedNoteIds.length + s.selectedAccords.length + (s.typeFilter !== 'all' ? 1 : 0);
  const ordered = !filterCount && !s.linkClones && s.sortMode === 'relevance' ? featuredFirst : matches;
  const navigate = useNavigate();
  const location = useLocation();

  // Opening adds one history entry. Step immediately and replace just that
  // entry when paging settles, so holding an arrow cannot flood browser history.
  const { scentId } = useParams<{ scentId: string }>();
  const [step, setStep] = useState<{ key: string; id: string } | null>(null);
  const current = step?.key === location.key ? step.id : scentId;
  const activePerfume = current ? PERFUME_BY_ID[current] : undefined;
  const openedHere = Boolean((location.state as { openedHere?: boolean } | null)?.openedHere);
  useEffect(() => {
    if (!current || current === scentId) return;
    const timer = window.setTimeout(() => {
      navigate(`/s/${current}`, { replace: true, state: location.state });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [current, scentId, location.state, navigate]);

  const openScent = (id: string) => {
    if (scentId) setStep({ key: location.key, id });
    else carryBottle(id, true, () => navigate(`/s/${id}`, { state: { openedHere: true } }));
  };
  const closeScent = () => {
    if (!current) return;
    carryBottle(current, false, () => (openedHere ? navigate(-1) : navigate('/library', { replace: true })));
  };

  const [filtersOpen, setFiltersOpen] = useState(false);
  const revealResults = () => {
    setFiltersOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const search = (q: string) => {
    s.setSearch(q);
    revealResults();
  };

  const ids = useMemo(() => ordered.map((p) => p.id), [ordered]);

  const onCompare = (originalId: string, cloneId: string) => {
    s.setComparisonOriginal(originalId);
    s.setComparisonClone(cloneId);
    navigate('/discover', { state: { scrollTo: 'compare' } });
  };

  const clearAll = () => s.showOnly({});

  const view = s.browseView;
  const index = view === 'index';

  const filters = (
    <div className="library-filters flex flex-col gap-8">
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
        <ul className="-mx-2">
          {FAMILY_ORDER.map((f) => {
            const on = s.selectedAccords.includes(f);
            return (
              <li key={f}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => s.toggleAccord(f)}
                  className={`flex h-9 w-full items-center gap-3 rounded-control px-2 text-[15px] transition-colors ${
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
          <Link to="/discover" state={{ scrollTo: 'discover' }} className="link">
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

  const journal = activePerfume && (
    <PerfumeDetailPanel
      perfume={activePerfume}
      siblings={ids}
      onClose={closeScent}
      onOpen={openScent}
      onCompare={onCompare}
    />
  );
  // A shared link has no list to restore. Wait until the reader closes the
  // journal before loading the first 40 thumbnails behind it.
  if (journal && !openedHere) return journal;

  return (
    <>
      <main className={`shell library ${index ? 'library-index' : ''}`}>
        <header className="library-title">
          <h1>{index ? 'Perfume index' : 'Library'}</h1>
          <span aria-live="polite" aria-atomic="true">
            <AnimatedNumber value={ordered.length} /> {ordered.length === 1 ? 'perfume' : 'perfumes'}
          </span>
        </header>

        <div className="library-tools">
          <div role="search" className="library-search">
            <Icon name="search" className="text-ink-2" />
            <input
              type="search"
              id="library-search"
              value={s.searchQuery}
              onChange={(e) => search(e.target.value)}
              aria-label="Search by perfume, house, perfumer or note"
              placeholder="Perfume, house or note"
            />
            {query && <button type="button" aria-label="Clear search" className="btn btn-icon" onClick={() => search('')}>
              <Icon name="x" />
            </button>}
          </div>
          <button type="button" aria-label="Filters" aria-expanded={filtersOpen} aria-controls="library-filters"
            onClick={() => {
              setFiltersOpen((o) => !o);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            className={`btn btn-quiet library-filter-toggle ${index ? '' : 'lg:!hidden'}`}>
            <Icon name="sliders" />
            <span>Filters</span>
            {filterCount > 0 && <span className="tabular-nums">{filterCount}</span>}
          </button>
          <label className="library-sort relative">
            <span className="sr-only">Sort by</span>
            <select value={s.sortMode} onChange={(e) => {
              s.setSortMode(e.target.value as SortMode);
              revealResults();
            }}
              className="h-11 cursor-pointer appearance-none rounded-control border border-line bg-card pl-3 pr-9 text-[14px] text-ink transition-colors hover:border-[var(--line-strong)]">
              {SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <Icon name="down" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted" />
          </label>
          <Segmented<BrowseView>
            label="Layout"
            className="library-layout"
            value={view}
            onChange={(v) => {
              s.setBrowseView(v);
              revealResults();
            }}
            options={[
              { value: 'index', label: 'Index' },
              { value: 'grid', label: 'Grid' },
              { value: 'fan', label: 'Fan' },
            ]}
          />
        </div>

        <div className={index ? '' : 'mt-8 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-12'}>
          <aside aria-label="Filters" id="library-filters"
            className={`${filtersOpen ? 'block' : 'hidden'} ${index ? 'index-filters' : 'lg:block'}`}>
            {filters}
          </aside>

          <section id="browse" aria-label="Perfumes" className="min-w-0">
            {filterCount > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {query && (
                  <Tag label={query} onRemove={() => search('')}>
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
            ) : view !== 'fan' ? (
              <BrowseGrid index={index} perfumes={ordered} onOpen={openScent} />
            ) : (
              <FanningCarousel perfumes={ordered} onOpen={openScent} />
            )}
          </section>
        </div>
      </main>
      <Footer />

      {/* No AnimatePresence: its exit callback proved unreliable on this portal
          and could leave an invisible overlay blocking the page. */}
      {journal}
    </>
  );
}
