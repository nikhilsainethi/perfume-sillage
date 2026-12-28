import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toPerfume, noteCount } from '@/domain/creation';
import { encodeCreation } from '@/domain/shareCodec';
import { NOTES, FAMILY_COLOR, FAMILY_LABEL } from '@/data/notes';
import { useAtelier } from '@/store/atelierStore';
import { BottleVisual, Flacon } from '@/shared/ui/BottleVisual';
import { Footer } from '@/shared/ui/Footer';

export function ShelfPage() {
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
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <h1 className="h-page">
            My shelf
            {creations.length > 0 && (
              <span className="ml-4 align-baseline font-sans text-[16px] tracking-normal text-ink-2">
                {creations.length} {creations.length === 1 ? 'blend' : 'blends'}
              </span>
            )}
          </h1>
          <div className="flex items-center gap-2">
            {importNote && (
              <span role="status" className="mr-2 text-[14px] text-ink-2">
                {importNote}
              </span>
            )}
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-quiet">
              Import
            </button>
            {creations.length > 0 && (
              <button type="button" onClick={exportAll} className="btn btn-quiet">
                Export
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

        {creations.length === 0 ? (
          <div className="mt-10 grid items-center overflow-hidden rounded-panel bg-stage md:grid-cols-2">
            <span className="block aspect-square">
              <Flacon shape="atelier" family="fresh" label="Yours" sizes="(min-width: 768px) 640px, 100vw" />
            </span>
            <div className="p-6 sm:p-12">
              <h2 className="h-section">Nothing here yet</h2>
              <p className="mt-3 max-w-[40ch] text-[16px] leading-6 text-ink-2">
                Blends you save in the Atelier are kept on this shelf, in this browser only.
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
