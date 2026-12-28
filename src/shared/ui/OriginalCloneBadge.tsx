import type { PerfumeType } from '@/domain/types';

/** Quiet text, not a ribbon: an interpretation is not a lesser bottle. */
export function OriginalCloneBadge({ type }: { type: PerfumeType; size?: 'sm' | 'md' }) {
  return <span className="text-[13px] leading-5 text-muted">{type === 'original' ? 'Original' : 'Inspired'}</span>;
}
