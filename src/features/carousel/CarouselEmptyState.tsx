export function CarouselEmptyState({
  matchMode,
  onMatchAny,
  onClear,
}: {
  matchMode: 'exact' | 'partial';
  onMatchAny: () => void;
  onClear: () => void;
}) {
  const exact = matchMode === 'exact';
  return (
    <div className="max-w-[46ch] rounded-card border border-line bg-card p-8">
      <h3 className="font-display text-[24px] leading-7 text-ink">
        {exact ? 'No perfume has all of these notes' : 'Nothing matches these filters'}
      </h3>
      <p className="mt-2 text-ink-2">
        {exact
          ? 'Remove a note, or show perfumes that share at least one of them.'
          : 'Try a shorter search, or remove one of the filters.'}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {exact && (
          <button type="button" onClick={onMatchAny} className="btn btn-primary">
            Match any note
          </button>
        )}
        <button type="button" onClick={onClear} className={`btn ${exact ? 'btn-quiet' : 'btn-primary'}`}>
          Clear filters
        </button>
      </div>
    </div>
  );
}
