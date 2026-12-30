import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { decodeCreation } from '@/domain/shareCodec';
import { toPerfume } from '@/domain/creation';
import { characterLine } from '@/domain/creationInsights';
import { NOTES, FAMILY_COLOR } from '@/data/notes';
import { useAtelier } from '@/store/atelierStore';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { Footer } from '@/shared/ui/Footer';
import { OlfactoryPyramid } from '@/features/detail/OlfactoryPyramid';
import { ScentProfile } from '@/features/detail/ScentProfile';
import { PerformanceMeters } from '@/features/detail/PerformanceMeters';
import { ScentTrail } from '@/features/detail/ScentTrail';

/** A blend opened from a link. The link holds the whole recipe; nothing is stored. */
export function SharedCreationPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const loadDecoded = useAtelier((s) => s.loadDecoded);
  const decoded = useMemo(() => (code ? decodeCreation(code, NOTES) : null), [code]);

  if (!decoded)
    return (
      <main className="shell grid min-h-[70vh] place-items-center">
        <div className="max-w-[420px]">
          <h1 className="h-section">This link is incomplete</h1>
          <p className="mt-3 text-ink-2">Part of the recipe is missing. Ask for the link again, or make a blend of your own.</p>
          <Link to="/atelier" className="btn btn-lg btn-primary mt-6">
            Make a blend
          </Link>
        </div>
      </main>
    );

  const perfume = toPerfume(
    { id: 'shared', name: decoded.name, description: decoded.description, pyramid: decoded.pyramid },
    NOTES,
    FAMILY_COLOR,
  );
  const line = characterLine(decoded.pyramid, perfume.accords, perfume.context.seasons, NOTES);
  const dropped = decoded.droppedNoteIds.length;

  return (
    <>
      <main className="shell grid gap-10 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:pt-10">
        <div className="relative aspect-[4/5] self-start overflow-hidden rounded-panel lg:sticky lg:top-24">
          <BottleVisual perfume={perfume} sizes="(min-width: 1024px) 540px, 100vw" priority />
          <ScentTrail perfume={perfume} />
        </div>
        <div className="flex flex-col gap-12">
          <header>
            <p className="text-[15px] text-ink-2">A blend shared with you</p>
            <h1 className="h-page mt-1">{decoded.name}</h1>
            {line && <p className="mt-4 max-w-[52ch] text-[17px] leading-7 text-ink-2">{line}</p>}
            {decoded.description && <p className="mt-3 max-w-[52ch] text-[16px] leading-6 text-ink-2">{decoded.description}</p>}
            {dropped > 0 && (
              <p className="mt-3 text-[14px] text-muted">
                {dropped} {dropped === 1 ? 'note is' : 'notes are'} not in this version of the library
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  loadDecoded(decoded);
                  navigate('/atelier');
                }}
                className="btn btn-lg btn-primary"
              >
                Make my own version
              </button>
              <Link to="/library" className="btn btn-lg btn-quiet">
                Browse the library
              </Link>
            </div>
          </header>
          <OlfactoryPyramid pyramid={decoded.pyramid} />
          <ScentProfile key={code} perfume={perfume} />
          <PerformanceMeters performance={perfume.performance} />
        </div>
      </main>
      <Footer />
    </>
  );
}
