import { Icon } from '@/shared/ui/Icon';

export function CarouselControls({
  total,
  activeIndex,
  onPrev,
  onNext,
  onJump,
}: {
  total: number;
  activeIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onJump: (i: number) => void;
}) {
  if (total === 0) return null;
  return (
    <div className="mx-auto mt-4 flex max-w-[520px] items-center gap-4">
      <button type="button" onClick={onPrev} disabled={activeIndex <= 0} aria-label="Previous perfume" className="btn btn-quiet btn-icon">
        <Icon name="prev" />
      </button>
      <input
        type="range"
        min={0}
        max={total - 1}
        value={Math.min(activeIndex, total - 1)}
        onChange={(e) => onJump(Number(e.target.value))}
        aria-label="Position in the list"
        className="h-1 min-w-0 flex-1 cursor-pointer accent-[var(--ink)]"
      />
      <span className="w-20 text-right text-[14px] tabular-nums text-ink-2">
        {activeIndex + 1} of {total}
      </span>
      <button type="button" onClick={onNext} disabled={activeIndex >= total - 1} aria-label="Next perfume" className="btn btn-quiet btn-icon">
        <Icon name="next" />
      </button>
    </div>
  );
}
