// The blend being built. The flask is live: its liquid takes the leading
// family's colour and its label carries the name as it is typed.

import { useState } from 'react';
import type { NotePosition, Perfume } from '@/domain/types';
import { TIER_CAP, TIERS, noteCount } from '@/domain/creation';
import { encodeCreation } from '@/domain/shareCodec';
import { NOTES } from '@/data/notes';
import { useAtelier } from '@/store/atelierStore';
import { Blotter } from '@/shared/ui/Blotter';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { Icon } from '@/shared/ui/Icon';
import { Segmented } from '@/shared/ui/Segmented';

const LABEL: Record<NotePosition, string> = { top: 'Top', heart: 'Heart', base: 'Base' };
const HINT: Record<NotePosition, string> = {
  top: 'gone in minutes, so keep it bright',
  heart: 'what the blend is about',
  base: 'what is left on skin',
};

export function CompositionPanel({ draftPerfume }: { draftPerfume: Perfume }) {
  const draft = useAtelier((s) => s.draft);
  const toggleDraftNote = useAtelier((s) => s.toggleDraftNote);
  const setNoteTier = useAtelier((s) => s.setNoteTier);
  const setNoteIntensity = useAtelier((s) => s.setNoteIntensity);
  const setActiveTier = useAtelier((s) => s.setActiveTier);
  const setDraftName = useAtelier((s) => s.setDraftName);
  const clearDraft = useAtelier((s) => s.clearDraft);
  const saveDraft = useAtelier((s) => s.saveDraft);

  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [over, setOver] = useState<NotePosition | null>(null);
  const empty = noteCount(draft.pyramid) === 0;

  const flash = (set: (v: boolean) => void) => {
    set(true);
    window.setTimeout(() => set(false), 2200);
  };
  const onSave = () => {
    if (saveDraft()) flash(setSaved);
  };
  const onShare = async () => {
    const code = encodeCreation({
      name: draft.name || 'Untitled',
      description: draft.description || undefined,
      pyramid: draft.pyramid,
    });
    const url = `${window.location.origin}${window.location.pathname}#/c/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      flash(setCopied);
    } catch {
      window.prompt('Copy the link to this blend', url);
    }
  };

  return (
    <section aria-label="Your blend" className="overflow-hidden rounded-panel border border-line bg-card">
      <div className="grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="aspect-[5/4] sm:aspect-[4/5]">
          <BottleVisual perfume={draftPerfume} sizes="(min-width: 1024px) 300px, 100vw" priority />
        </div>
        <div className="flex flex-col justify-end p-5 sm:p-6">
          <label className="block">
            <span className="text-[14px] text-ink-2">Name</span>
            <input
              value={draft.name}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Untitled"
              className="mt-1 w-full border-b border-line bg-transparent pb-2 font-display text-[30px] leading-9 tracking-[-0.01em] text-ink !outline-none transition-colors placeholder:text-muted focus:border-accent"
            />
          </label>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={onSave} disabled={empty} className="btn btn-primary">
              {saved ? 'Saved to your shelf' : draft.id ? 'Save changes' : 'Save to shelf'}
            </button>
            <button type="button" onClick={onShare} disabled={empty} className="btn btn-quiet">
              {copied ? 'Link copied' : 'Share'}
            </button>
            {!empty && (
              <button type="button" onClick={clearDraft} className="btn btn-text">
                Start over
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-line p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[14px] text-ink-2">New notes go to</span>
          <Segmented<NotePosition>
            label="New notes go to"
            value={draft.activeTier}
            onChange={setActiveTier}
            options={TIERS.map((t) => ({ value: t, label: LABEL[t] }))}
          />
        </div>

        {/* rows can be dragged between tiers; the tier buttons do the same by keyboard */}
        <div className="mt-6 flex flex-col gap-6">
          {TIERS.map((tier) => (
            <div
              key={tier}
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes('text/sillage-note')) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (over !== tier) setOver(tier);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver((t) => (t === tier ? null : t));
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/sillage-note');
                if (id) setNoteTier(id, tier);
                setOver(null);
              }}
              className={`-mx-2 rounded-control px-2 pb-1 transition-colors ${over === tier ? 'bg-accent-soft' : ''}`}
            >
              <p className="flex items-baseline gap-2 border-b border-line pb-2">
                <span className="label">{LABEL[tier]}</span>
                <span className="text-[13px] text-muted">{HINT[tier]}</span>
                <span className="ml-auto text-[13px] tabular-nums text-muted">
                  {draft.pyramid[tier].length} of {TIER_CAP}
                </span>
              </p>
              {draft.pyramid[tier].length === 0 && (
                <p className="flex h-12 items-center text-[14px] text-muted">
                  {draft.activeTier === tier ? 'Pick a note to add it here' : 'Empty'}
                </p>
              )}
              <ul>
                {draft.pyramid[tier].map((ref) => {
                  const name = NOTES[ref.noteId]?.name ?? ref.noteId;
                  return (
                    <li
                      key={ref.noteId}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/sillage-note', ref.noteId);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => setOver(null)}
                      className="flex h-12 cursor-grab items-center gap-3 active:cursor-grabbing"
                    >
                      <Blotter noteId={ref.noteId} strength={ref.intensity} />
                      <span className="w-[112px] shrink-0 truncate text-[15px] text-ink">{name}</span>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={Math.round(ref.intensity * 100)}
                        onChange={(e) => setNoteIntensity(ref.noteId, Number(e.target.value) / 100)}
                        aria-label={`Strength of ${name}`}
                        className="h-1 min-w-0 flex-1 cursor-pointer accent-[var(--ink)]"
                      />
                      <span role="group" aria-label={`Move ${name}`} className="hidden shrink-0 gap-0.5 sm:flex">
                        {TIERS.filter((t) => t !== tier).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setNoteTier(ref.noteId, t)}
                            title={`Move to ${LABEL[t].toLowerCase()}`}
                            className="h-8 rounded-[6px] px-2 text-[13px] text-muted transition-colors hover:bg-raised hover:text-ink"
                          >
                            {LABEL[t]}
                          </button>
                        ))}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleDraftNote(ref.noteId)}
                        aria-label={`Remove ${name}`}
                        className="-mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-[6px] text-muted transition-colors hover:bg-raised hover:text-ink"
                      >
                        <Icon name="x" className="!h-4 !w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
