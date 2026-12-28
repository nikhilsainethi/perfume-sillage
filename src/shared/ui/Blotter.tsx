import type { CSSProperties } from 'react';
import { NOTES } from '@/data/notes';

/** A paper blotter dipped in one note. How far the stain climbs the paper is
 *  the note's strength in the blend, so the strip carries data. */
export function Blotter({
  noteId,
  color,
  strength = 0.6,
  className,
}: {
  noteId?: string;
  color?: string;
  strength?: number;
  className?: string;
}) {
  const stain = color ?? (noteId ? NOTES[noteId]?.color : undefined) ?? 'var(--muted)';
  const reach = `${Math.round(30 + Math.max(0, Math.min(1, strength)) * 52)}%`;
  return (
    <span aria-hidden className={`blotter ${className ?? ''}`}>
      <i style={{ '--stain': stain, '--reach': reach } as CSSProperties} />
    </span>
  );
}
