import type { AccordOverlapEntry } from '@/domain/types';
import { FAMILY_COLOR, FAMILY_LABEL } from '@/data/notes';

/** Mirrored bars: the first perfume grows left, the second grows right. */
export function AccordOverlap({ overlap, names }: { overlap: AccordOverlapEntry[]; names: [string, string] }) {
  const max = Math.max(...overlap.flatMap((o) => [o.originalWeight, o.cloneWeight]), 0.01);
  const bar = (v: number, color: string, side: 'left' | 'right') => (
    <span className={`flex items-center gap-2 ${side === 'left' ? 'flex-row-reverse' : ''}`}>
      <span className="h-4 rounded-[3px]" style={{ width: `${(v / max) * 74}%`, background: color }} />
      <span className="text-[13px] tabular-nums text-ink-2">{v > 0 ? `${Math.round(v * 100)}%` : ''}</span>
    </span>
  );
  const row = 'grid grid-cols-[1fr_80px_1fr] items-center gap-2';

  return (
    <div>
      <div className={`${row} mb-2 text-[14px] text-ink`}>
        <span className="truncate text-right">{names[0]}</span>
        <span />
        <span className="truncate">{names[1]}</span>
      </div>
      {overlap.map((o) => (
        <div key={o.family} className={`${row} h-9 border-t border-line`}>
          {bar(o.originalWeight, FAMILY_COLOR[o.family], 'left')}
          <span className="text-center text-[14px] text-ink">{FAMILY_LABEL[o.family]}</span>
          {bar(o.cloneWeight, FAMILY_COLOR[o.family], 'right')}
        </div>
      ))}
    </div>
  );
}
