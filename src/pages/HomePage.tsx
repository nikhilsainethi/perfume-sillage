import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FAMILY_LABEL, FAMILY_ORDER, NOTES, NOTES_LIST } from '@/data/notes';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { PHOTO_CREDITS } from '@/data/photoCredits';
import { RELATIONSHIPS } from '@/data/relationships';
import { useDiscovery } from '@/store/discoveryStore';
import { useIsDesktop } from '@/shared/hooks/useMediaQuery';
import AccordionGallery from '@/shared/reactbits/AccordionGallery';
import DepthCarousel from '@/shared/reactbits/DepthCarousel';
import { Blotter } from '@/shared/ui/Blotter';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { bottleSrc, flaconSrc } from '@/shared/ui/bottle';
import { Footer } from '@/shared/ui/Footer';
import { Icon } from '@/shared/ui/Icon';
import { Landing } from '@/features/home/Landing';

const LED_BY = Object.fromEntries(
  FAMILY_ORDER.map((f) => [f, PERFUMES.filter((p) => p.accords[0]?.family === f).length]),
);

const PHOTOGRAPHED = [
  'chanel-no5', 'shalimar', 'terre-dhermes', 'le-male', 'coco-mademoiselle', 'eros', 'acqua-di-gio', 'the-one',
  '1-million', 'eau-sauvage', 'calvin-klein-obsession', 'guerlain-vetiver', 'hugo-boss-hugo', 'chanel-allure-homme',
  'cool-water', 'ultra-male', 'calvin-klein-ck-one', 'knize-ten-toilet-water', 'hugo-boss-boss-alive',
  'calvin-klein-obsession-for-men', 'paco-rabanne-million-lucky',
]
  .filter((id) => PHOTO_CREDITS[id])
  .map((id) => PERFUME_BY_ID[id])
  .filter(Boolean);

function Families() {
  const navigate = useNavigate();
  const showOnly = useDiscovery((s) => s.showOnly);
  const isDesktop = useIsDesktop();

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
        Every perfume leans towards one of nine. The colour of the liquid tells you which
      </p>
      {isDesktop ? (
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
      ) : (
        <ul className="mt-6 grid grid-cols-3 gap-2">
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
            {original.name} and {clone.name} are {Math.round(rel.similarity.overall)}% alike
          </h2>
          <p className="mt-3 max-w-[48ch] text-[16px] leading-6 text-ink-2">
            They share {rel.sharedNoteIds.length} notes. Put any two perfumes side by side to see where they meet and
            where they part. {RELATIONSHIPS.length} scents here are already matched with the original behind them.
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1">
            {rel.sharedNoteIds.map((id) => (
              <li key={id} className="flex h-8 items-center gap-2.5 text-[15px] text-ink">
                <Blotter noteId={id} />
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

function Photographs() {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const items = useMemo(() => PHOTOGRAPHED.map((p) => ({ image: bottleSrc(p).large, alt: `${p.name} by ${p.brand}` })), []);
  const [at, setAt] = useState(0);
  const p = PHOTOGRAPHED[at];

  return (
    <section aria-labelledby="photos" className="mt-24 overflow-hidden bg-raised py-20 sm:mt-32 sm:py-24">
      <div className="shell grid items-center gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div>
          <h2 id="photos" className="h-section">
            {PHOTOGRAPHED.length} bottles, photographed
          </h2>
          <p className="mt-3 max-w-[44ch] text-[16px] leading-6 text-ink-2">
            Real photographs, set on one bench so you can see the bottles next to each other. The other perfumes
            appear in flacons rendered for this site.
          </p>
          <div className="mt-8 border-t border-line pt-5" aria-live="polite">
            <p className="font-display text-[28px] leading-8 text-ink">{p.name}</p>
            <p className="mt-0.5 text-[15px] text-ink-2">
              {p.brand}
              {p.year ? <span className="tabular-nums">, {p.year}</span> : null}
            </p>
            <div className="mt-4 flex items-center gap-4">
              <Link to={`/s/${p.id}`} className="btn btn-primary">
                Open
              </Link>
              <span className="text-[14px] tabular-nums text-ink-2">
                {at + 1} of {PHOTOGRAPHED.length}
              </span>
            </div>
          </div>
        </div>
        <div className="h-[380px] sm:h-[600px] sm:pb-14">
          <DepthCarousel
            label="Photographed bottles"
            items={items}
            cardWidth={isDesktop ? 384 : 268}
            cardHeight={isDesktop ? 480 : 335}
            radius={12}
            tint="#ebe9e2"
            depth={130}
            spread={isDesktop ? 196 : 72}
            tilt={0}
            visibleCards={isDesktop ? 3 : 2}
            falloff={0.12}
            blur={0}
            duration={450}
            showIndicators={false}
            showControls={isDesktop}
            originX={isDesktop ? 30 : 40}
            onChange={setAt}
            onOpen={(i) => navigate(`/s/${PHOTOGRAPHED[i].id}`)}
          />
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
      <main>
        <Landing />
        <Families />
        <PairSection />
        <Photographs />
        <section aria-labelledby="ways" className="shell pt-24 sm:pt-32">
          <h2 id="ways" className="h-section">
            Not sure what to look for
          </h2>
          <ul className="mt-6 border-t border-line">
            {WAYS.map((w) => (
              <li key={w.to} className="border-b border-line">
                <Link to={w.to} className="group flex items-center gap-5 py-4 sm:gap-8">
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
