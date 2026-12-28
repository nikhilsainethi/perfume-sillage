import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import type { NotePosition, Perfume } from '@/domain/types';
import { FAMILY_LABEL, NOTES, NOTES_LIST } from '@/data/notes';
import { PERFUMES } from '@/data/perfumes';
import { useDiscovery } from '@/store/discoveryStore';
import { useAtelier } from '@/store/atelierStore';
import { Blotter } from '@/shared/ui/Blotter';
import { Flacon } from '@/shared/ui/BottleVisual';
import { Footer } from '@/shared/ui/Footer';
import { PerfumeCard } from '@/shared/ui/PerfumeCard';

const TIERS: NotePosition[] = ['top', 'heart', 'base'];
const TIER_WEIGHT: Record<NotePosition, number> = { heart: 1, base: 0.9, top: 0.7 };
const TIER_TEXT: Record<NotePosition, string> = { top: 'In the top', heart: 'In the heart', base: 'In the base' };
const FIRST = 20;

interface Carrier {
  perfume: Perfume;
  tier: NotePosition;
  strength: number;
}

function carriersOf(noteId: string): Carrier[] {
  return PERFUMES.flatMap((perfume) => {
    const uses = TIERS.flatMap((tier) =>
      perfume.pyramid[tier]
        .filter((r) => r.noteId === noteId)
        .map((r) => ({ perfume, tier, strength: r.intensity * TIER_WEIGHT[tier] })),
    ).sort((a, b) => b.strength - a.strength);
    return uses.slice(0, 1);
  }).sort((a, b) => b.strength - a.strength || a.perfume.name.localeCompare(b.perfume.name));
}

export function NotePage() {
  const { noteId } = useParams<{ noteId: string }>();
  const navigate = useNavigate();
  const showOnly = useDiscovery((s) => s.showOnly);
  const draft = useAtelier((s) => s.draft);
  const toggleDraftNote = useAtelier((s) => s.toggleDraftNote);
  const note = noteId ? NOTES[noteId] : undefined;
  const carriers = useMemo(() => (note ? carriersOf(note.id) : []), [note]);
  const [showAll, setShowAll] = useState(false);

  if (!note) return <Navigate to="/" replace />;

  const inTier = (t: NotePosition) => carriers.filter((c) => c.tier === t).length;
  const most = Math.max(1, ...TIERS.map(inTier));
  const kindred = NOTES_LIST.filter((n) => n.family === note.family && n.id !== note.id).slice(0, 12);
  const inDraft = TIERS.some((t) => draft.pyramid[t].some((n) => n.noteId === note.id));

  const showInLibrary = () => {
    showOnly({ notes: [note.id] });
    navigate('/library');
  };
  const compose = () => {
    if (!inDraft) toggleDraftNote(note.id);
    navigate('/atelier');
  };

  return (
    <>
      <main>
        <div className="shell grid items-center gap-8 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:pt-10">
          <div className="aspect-square overflow-hidden rounded-panel lg:aspect-[4/5] lg:max-h-[620px] lg:w-full">
            <Flacon shape="vial" family={note.family} label={note.name} sizes="(min-width: 1024px) 540px, 100vw" />
          </div>
          <div>
            <p className="text-[15px] text-ink-2">{FAMILY_LABEL[note.family]} note</p>
            <h1 className="h-page mt-1 lg:!text-[72px]">{note.name}</h1>
            <p className="mt-4 max-w-[48ch] text-[18px] leading-7 text-ink-2">{note.description}</p>
            {(note.synonyms?.length ?? 0) > 0 && (
              <p className="mt-2 text-[14px] text-muted">Also listed as {note.synonyms!.join(', ')}</p>
            )}

            <p className="mt-8 text-[15px] text-ink">
              Found in <span className="tabular-nums">{carriers.length}</span> of {PERFUMES.length} perfumes
            </p>
            <ul className="mt-2 max-w-[460px]">
              {TIERS.map((t) => (
                <li key={t} className="grid h-9 grid-cols-[104px_1fr_32px] items-center gap-3 border-t border-line text-[15px]">
                  <span className="text-ink-2">{TIER_TEXT[t]}</span>
                  <span aria-hidden className="h-1.5 rounded-[3px] bg-raised">
                    <span
                      className="block h-full rounded-[3px]"
                      style={{ width: `${(inTier(t) / most) * 100}%`, background: note.color }}
                    />
                  </span>
                  <span className="text-right tabular-nums text-ink">{inTier(t)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-2">
              <button type="button" onClick={showInLibrary} className="btn btn-lg btn-primary">
                Show in the library
              </button>
              <button type="button" onClick={compose} className="btn btn-lg btn-quiet">
                {inDraft ? 'Open your blend' : 'Use it in a blend'}
              </button>
            </div>
          </div>
        </div>

        <section className="shell pt-20 sm:pt-24">
          <h2 className="h-section">Where it is strongest</h2>
          {carriers.length === 0 ? (
            <p className="mt-3 text-ink-2">No perfume in the library lists it yet</p>
          ) : (
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5">
              {(showAll ? carriers : carriers.slice(0, FIRST)).map(({ perfume, tier }) => (
                <li key={perfume.id} className="min-w-0">
                  <PerfumeCard
                    perfume={perfume}
                    onOpen={(id) => navigate(`/s/${id}`)}
                    sizes="(min-width: 1024px) 240px, 46vw"
                    meta={TIER_TEXT[tier]}
                  />
                </li>
              ))}
            </ul>
          )}
          {!showAll && carriers.length > FIRST && (
            <button type="button" onClick={() => setShowAll(true)} className="btn btn-quiet mt-10">
              Show all {carriers.length}
            </button>
          )}
        </section>

        {kindred.length > 0 && (
          <section className="shell pt-20 sm:pt-24">
            <h2 className="h-section">Other {FAMILY_LABEL[note.family].toLowerCase()} notes</h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
              {kindred.map((k) => (
                <li key={k.id} className="border-t border-line">
                  <Link
                    to={`/n/${k.id}`}
                    className="flex h-11 items-center gap-3 text-[15px] text-ink transition-colors hover:text-accent"
                  >
                    <Blotter noteId={k.id} />
                    {k.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
