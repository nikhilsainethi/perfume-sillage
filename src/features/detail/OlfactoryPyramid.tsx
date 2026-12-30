import { useNavigate } from 'react-router-dom';
import type { NotePosition, NotePyramid } from '@/domain/types';
import { NOTES } from '@/data/notes';
import { useDiscovery } from '@/store/discoveryStore';
import { Blotter } from '@/shared/ui/Blotter';

const TIERS: { id: NotePosition; label: string; when: string }[] = [
  { id: 'top', label: 'Top', when: 'first minutes' },
  { id: 'heart', label: 'Heart', when: 'the hours after' },
  { id: 'base', label: 'Base', when: 'what stays on skin' },
];

/** The three tiers as rows of dipped blotters. In a comparison the shared notes
 *  stay in full ink and the rest step back, and each row registers its element
 *  so the connecting lines can find it. */
export function OlfactoryPyramid({
  pyramid,
  layout = 'columns',
  mirrored = false,
  highlightNoteIds,
  registerNoteRef,
}: {
  pyramid: NotePyramid;
  layout?: 'columns' | 'stack' | 'journal';
  /** put the blotter on the far side, so two pyramids face each other */
  mirrored?: boolean;
  highlightNoteIds?: string[];
  registerNoteRef?: (noteId: string, el: HTMLElement | null) => void;
}) {
  const highlight = highlightNoteIds && new Set(highlightNoteIds);
  const navigate = useNavigate();
  const closeDetail = useDiscovery((s) => s.closeDetail);
  const openNote = (noteId: string) => {
    closeDetail(); // or the panel would reopen on the way back
    navigate(`/n/${noteId}`);
  };

  if (layout === 'journal') {
    return (
      <dl className="journal-notes">
        {TIERS.map(({ id, label, when }) => (
          <div key={id}>
            <dt title={when}>{label}</dt>
            <dd>
              {pyramid[id].length === 0 && <span className="text-muted">None listed</span>}
              {pyramid[id].map(({ noteId, intensity }) => (
                <button key={noteId} type="button" onClick={() => openNote(noteId)} className="hover:text-accent">
                  <Blotter noteId={noteId} strength={intensity} />
                  {NOTES[noteId]?.name ?? noteId}
                </button>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <div
      className={
        layout === 'columns' ? 'grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-5' : 'flex flex-col gap-6'
      }
    >
      {TIERS.map(({ id, label, when }) => (
        <div key={id} className="min-w-0">
          <p className={`mb-1 flex flex-wrap items-baseline gap-x-2 border-b border-line pb-2 ${mirrored ? 'flex-row-reverse' : ''}`}>
            <span className="label">{label}</span>
            <span className="text-[13px] text-muted">{when}</span>
          </p>
          <ul>
            {pyramid[id].length === 0 && <li className="flex h-9 items-center text-[14px] text-muted">None listed</li>}
            {pyramid[id].map((n) => {
              const name = NOTES[n.noteId]?.name ?? n.noteId;
              const quiet = highlight && !highlight.has(n.noteId);
              return (
                <li key={n.noteId} className={`flex ${mirrored ? 'justify-end' : ''}`}>
                  <button
                    type="button"
                    ref={(el) => registerNoteRef?.(n.noteId, el)}
                    onClick={() => openNote(n.noteId)}
                    title={`Every perfume with ${name}`}
                    className={`flex min-h-11 min-w-0 items-center gap-2 rounded-control py-1 text-[14px] leading-5 sm:gap-3 sm:text-[15px] transition-colors hover:text-accent ${
                      mirrored ? 'flex-row-reverse text-right' : 'text-left'
                    } ${quiet ? 'text-muted' : 'text-ink'}`}
                  >
                    <Blotter
                      noteId={n.noteId}
                      strength={n.intensity}
                      className={`max-sm:!w-6 ${mirrored ? 'scale-x-[-1]' : ''} ${quiet ? 'opacity-40' : ''}`}
                    />
                    <span className="break-words">{name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
