import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toPerfume, noteCount } from '@/domain/creation';
import { encodeCreation } from '@/domain/shareCodec';
import { NOTES, FAMILY_COLOR, FAMILY_LABEL } from '@/data/notes';
import { useAtelier } from '@/store/atelierStore';
import { BottleVisual, Flacon } from '@/shared/ui/BottleVisual';
import { PERFUME_BY_ID } from '@/data/perfumes';
import { useBookmarks } from '@/store/bookmarks';
import { PerfumeCard } from '@/shared/ui/PerfumeCard';
import { SavePerfume } from '@/shared/ui/SavePerfume';
import { Footer } from '@/shared/ui/Footer';

export function ShelfPage() {
  const saved = useBookmarks((s) => s.ids);
  const creations = useAtelier((s) => s.creations);
  const loadCreation = useAtelier((s) => s.loadCreation);
  const deleteCreation = useAtelier((s) => s.deleteCreation);
  const duplicateCreation = useAtelier((s) => s.duplicateCreation);
  const importCreations = useAtelier((s) => s.importCreations);
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [importNote, setImportNote] = useState('');

  const openInAtelier = (id: string) => {
    loadCreation(id);
    navigate('/atelier');
  };

  const share = async (id: string) => {
    const c = creations.find((x) => x.id === id);
    if (!c) return;
    const code = encodeCreation({ name: c.name, description: c.description, pyramid: c.pyramid });
    const url = `${window.location.origin}${window.location.pathname}#/c/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt('Copy the link to this blend', url);
    }
  };

  const exportAll = () => {
    const blob = new Blob([JSON.stringify(creations, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sillage-creations.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onImportFile = async (file: File) => {
    const text = await file.text();
    const { added, skipped } = importCreations(text);
    setImportNote(
      added > 0
        ? `Imported ${added} ${added === 1 ? 'blend' : 'blends'}${skipped ? `, skipped ${skipped}` : ''}`
        : 'Nothing new in that file',
    );
    window.setTimeout(() => setImportNote(''), 3500);
  };

  return (
    <>
      <main className="shell pt-10 sm:pt-12">
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-4">
          <h1 className="h-page">
            My shelf
            {creations.length > 0 && (
              <span className="ml-4 align-baseline font-sans text-[16px] tracking-normal text-ink-2">
                {creations.length} {creations.length === 1 ? 'blend' : 'blends'}
              </span>
            )}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {importNote && (
              <span role="status" className="mr-2 text-[14px] text-ink-2">
                {importNote}
              </span>
            )}
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-quiet">
              Import blends
            </button>
            {creations.length > 0 && (
              <button type="button" onClick={exportAll} className="btn btn-quiet">
                Export blends
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              aria-label="Import blends from a file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onImportFile(f);
                e.target.value = '';
              }}
            />
          </div>
        </header>

        {saved.length > 0 && (
          <section className="mt-10" aria-labelledby="saved-perfumes">
            <h2 id="saved-perfumes" className="h-section">Saved perfumes</h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {saved.map((id) => (
                <li key={id} className="relative min-w-0">
                  <PerfumeCard perfume={PERFUME_BY_ID[id]} onOpen={(scent) => navigate('/s/' + scent, { state: { openedHere: true } })} />
                  <div className="absolute right-2 top-2 rounded-full bg-card"><SavePerfume id={id} /></div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {saved.length > 0 && creations.length > 0 && <h2 className="h-section mt-12">Your blends</h2>}
        {creations.length === 0 ? (
          <div className="mt-10 grid items-center overflow-hidden rounded-panel bg-stage md:grid-cols-2">
            <span className="block aspect-square">
              <Flacon shape="atelier" family="fresh" label="Yours" sizes="(min-width: 768px) 640px, 100vw" />
            </span>
            <div className="p-6 sm:p-12">
              <h2 className="h-section">{saved.length ? 'Create your first blend' : 'Your shelf is empty'}</h2>
              <p className="mt-3 max-w-[40ch] text-[16px] leading-6 text-ink-2">
                Bookmark a perfume or save a blend in the Atelier to keep it here in this browser.
              </p>
              <Link to="/atelier" className="btn btn-lg btn-primary mt-6">
                Make a blend
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {creations.map((c) => {
              const perfume = toPerfume(c, NOTES, FAMILY_COLOR);
              return (
                <li key={c.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => openInAtelier(c.id)}
                    aria-label={`Open ${c.name} in the Atelier`}
                    className="group block w-full rounded-card text-left"
                  >
                    <span className="block aspect-[4/5] overflow-hidden rounded-card">
                      <BottleVisual perfume={perfume} />
                    </span>
                    <span className="mt-3 block truncate font-display text-[20px] leading-6 text-ink transition-colors group-hover:text-accent">
                      {c.name}
                    </span>
                    <span className="block truncate text-[14px] leading-5 text-ink-2">
                      {noteCount(c.pyramid)} notes, mostly{' '}
                      {perfume.accords
                        .slice(0, 2)
                        .map((a) => FAMILY_LABEL[a.family].toLowerCase())
                        .join(' and ')}
                    </span>
                    <span className="block text-[13px] leading-5 text-muted">
                      Edited {new Date(c.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  </button>
                  <div className="-mx-2 mt-1 flex items-center">
                    <button type="button" onClick={() => share(c.id)} className="btn btn-text !h-9">
                      {copiedId === c.id ? 'Link copied' : 'Share'}
                    </button>
                    <button type="button" onClick={() => duplicateCreation(c.id)} className="btn btn-text !h-9">
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => (confirmingId === c.id ? deleteCreation(c.id) : setConfirmingId(c.id))}
                      onBlur={() => setConfirmingId(null)}
                      aria-label={confirmingId === c.id ? `Confirm deleting ${c.name}` : `Delete ${c.name}`}
                      className={`btn btn-text !h-9 ${confirmingId === c.id ? '!text-warn' : ''}`}
                    >
                      {confirmingId === c.id ? 'Delete for good' : 'Delete'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
