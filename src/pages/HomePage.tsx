import { lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FAMILY_LABEL, FAMILY_ORDER, NOTES, NOTES_LIST } from '@/data/notes';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { RELATIONSHIPS } from '@/data/relationships';
import { useDiscovery } from '@/store/discoveryStore';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { BottleGallery } from '@/features/discover/BottleGallery';
import { NoteBand } from '@/features/discover/NoteBand';
import { Blotter } from '@/shared/ui/Blotter';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { flaconSrc } from '@/shared/ui/bottle';
import { Footer } from '@/shared/ui/Footer';
import { Icon } from '@/shared/ui/Icon';
import { Landing } from '@/features/home/Landing';

const AccordionGallery = lazy(() => import('@/shared/reactbits/AccordionGallery'));

const LED_BY = Object.fromEntries(
  FAMILY_ORDER.map((f) => [f, PERFUMES.filter((p) => p.accords[0]?.family === f).length]),
);

function Families() {
  const navigate = useNavigate();
  const showOnly = useDiscovery((s) => s.showOnly);
  const expand = useMediaQuery('(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)');

  const open = (i: number) => {
    showOnly({ families: [FAMILY_ORDER[i]] });
    navigate('/library');
  };

  return (
    <section aria-labelledby="families" className="shell pt-24 sm:pt-32">
      <h2 id="families" className="h-section">
        Start with a family
      </h2>
      <p className="mt-2 max-w-[56ch] text-[16px] leading-6 text-ink-2">
        The colour of each bottle shows its leading scent family.
      </p>
      {expand ? (
        <Suspense fallback={<div className="mt-8 h-[440px] bg-stage" aria-busy="true" />}>
          <AccordionGallery
            className="mt-8"
            ariaLabel="Scent families"
            items={FAMILY_ORDER.map((f) => ({
              image: flaconSrc('vial', f),
              label: FAMILY_LABEL[f],
              detail: `${LED_BY[f]} perfumes`,
            }))}
            labelTop="72.3%"
            defaultIndex={6}
            height={440}
            gap={8}
            radius={12}
            expandRatio={0.28}
            tilt={0}
            parallax={0}
            duration={0.5}
            onOpen={open}
          />
        </Suspense>
      ) : (
        <ul className="mt-6 grid grid-cols-3 gap-2 lg:grid-cols-9">
          {FAMILY_ORDER.map((f, i) => (
            <li key={f}>
              <button type="button" onClick={() => open(i)} className="block w-full rounded-control text-left">
                <img
                  src={flaconSrc('vial', f, true)}
                  alt=""
                  width={264}
                  height={330}
                  loading="lazy"
                  className="block aspect-[4/5] w-full rounded-control"
                />
                <span className="mt-1.5 block text-[14px] leading-5 text-ink">{FAMILY_LABEL[f]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PairSection() {
  const original = PERFUME_BY_ID['aventus'];
  const clone = PERFUME_BY_ID['club-de-nuit-intense'];
  const rel = RELATIONSHIPS.find((r) => r.cloneId === clone.id)!;
  const navigate = useNavigate();
  const setOriginal = useDiscovery((s) => s.setComparisonOriginal);
  const setClone = useDiscovery((s) => s.setComparisonClone);

  const openCompare = () => {
    setOriginal(original.id);
    setClone(clone.id);
    navigate('/discover', { state: { scrollTo: 'compare' } });
  };

  return (
    <section aria-labelledby="pair" className="shell pt-24 sm:pt-32">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        {/* one continuous bench: both pictures share the same set */}
        <div className="grid grid-cols-2 overflow-hidden rounded-panel">
          {[original, clone].map((p) => (
            <Link key={p.id} to={`/s/${p.id}`} aria-label={`${p.name} by ${p.brand}`} className="block aspect-[4/5]">
              <BottleVisual perfume={p} sizes="(min-width: 1024px) 380px, 50vw" />
            </Link>
          ))}
        </div>
        <div>
          <h2 id="pair" className="h-section">
            {original.name} and {clone.name} share {rel.sharedNoteIds.length} notes
          </h2>
          <p className="mt-3 max-w-[48ch] text-[16px] leading-6 text-ink-2">
            Put any two perfumes side by side to see where they meet and
            where they part. {RELATIONSHIPS.length} scents here are already matched with the original behind them.
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-1 sm:gap-x-6">
            {rel.sharedNoteIds.map((id) => (
              <li key={id} className="flex min-h-8 items-center gap-2 text-[15px] text-ink">
                <Blotter noteId={id} className="max-sm:!w-7" />
                {NOTES[id]?.name}
              </li>
            ))}
          </ul>
          <button type="button" onClick={openCompare} className="btn btn-primary mt-6">
            Compare them
          </button>
        </div>
      </div>
    </section>
  );
}

const WAYS = [
  { to: '/finder', title: 'Answer five questions', text: 'The finder picks three perfumes and says why', src: flaconSrc('edt', 'fresh', true) },
  { to: '/discover', title: 'Pick notes on the wheel', text: `Choose from ${NOTES_LIST.length} notes and see which perfumes carry them`, src: flaconSrc('vial', 'floral', true) },
  { to: '/atelier', title: 'Blend your own', text: 'Build a pyramid and see which real perfumes it lands beside', src: flaconSrc('atelier', 'sweet', true) },
];

export function HomePage() {
  return (
    <>
      <main className="home">
        <Landing />
        <section id="home-collection" tabIndex={-1} aria-labelledby="photographs">
          <div className="shell collection-heading">
            <h2 id="photographs">{PERFUMES.filter((p) => p.photo).length} bottles, <em>photographed</em></h2>
            <Link to="/library" onClick={() => useDiscovery.getState().showOnly({})}>
              All {PERFUMES.length} perfumes <Icon name="open" />
            </Link>
          </div>
          <BottleGallery home />
        </section>
        <NoteBand home />
        <Families />
        <PairSection />
        <section aria-labelledby="ways" className="shell pt-24 sm:pt-32">
          <h2 id="ways" className="h-section">
            More ways to explore
          </h2>
          <ul className="mt-6 border-t border-line">
            {WAYS.map((w) => (
              <li key={w.to} className="border-b border-line">
                <Link to={w.to} state={w.to === '/discover' ? { scrollTo: 'discover' } : undefined} className="group flex items-center gap-5 py-4 sm:gap-8">
                  <img src={w.src} alt="" width={72} height={90} loading="lazy" className="rounded-control" />
                  <span className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:items-baseline sm:gap-8">
                    <span className="block font-display text-[22px] leading-7 text-ink transition-colors group-hover:text-accent sm:text-[26px]">
                      {w.title}
                    </span>
                    <span className="mt-1 block text-[15px] leading-6 text-ink-2 sm:mt-0">{w.text}</span>
                  </span>
                  <Icon name="right" className="text-ink-2 transition-colors group-hover:text-accent" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
