// The scent sheet. The bottle holds the left side for as long as the sheet is
// open; everything known about it reads down the right. Previous and next step
// through whatever list the reader came from, so a filtered library can be
// walked bottle by bottle without closing anything.

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { Perfume } from '@/domain/types';
import { useDiscovery } from '@/store/discoveryStore';
import { NOTES } from '@/data/notes';
import { IMPORTED_IDS, PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { PHOTO_CREDITS } from '@/data/photoCredits';
import { LINES } from '@/data/lines';
import { compare } from '@/domain/comparison';
import { useFocusTrap } from '@/shared/hooks/useFocusTrap';
import { ease } from '@/shared/motion/motion';
import GlareHover from '@/shared/reactbits/GlareHover';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { SHAPE_MEANING } from '@/shared/ui/bottle';
import { Icon } from '@/shared/ui/Icon';
import { OlfactoryPyramid } from './OlfactoryPyramid';
import { AccordBar } from './AccordBar';
import { PerformanceMeters } from './PerformanceMeters';
import { InspiredByLink } from './InspiredByLink';

const CONCENTRATION: Record<string, string> = {
  extrait: 'Extrait',
  parfum: 'Parfum',
  edp: SHAPE_MEANING.edp,
  edt: SHAPE_MEANING.edt,
  edc: SHAPE_MEANING.edc,
};

const list = (items: string[]) => {
  const s = items.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

function Section({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex items-baseline gap-3">
        <h3 className="font-display text-[22px] leading-7 text-ink">{title}</h3>
        {aside && <span className="text-[13px] text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export function PerfumeDetailPanel({
  perfume,
  siblings,
  onClose,
  onOpen,
  onCompare,
}: {
  perfume: Perfume;
  /** ids of the list this sheet was opened from, in order */
  siblings?: string[];
  onClose: () => void;
  onOpen: (id: string) => void;
  onCompare: (originalId: string, cloneId: string) => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const trapRef = useFocusTrap<HTMLDivElement>(true, onClose);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const showOnly = useDiscovery((s) => s.showOnly);
  const closeDetail = useDiscovery((s) => s.closeDetail);
  const navigate = useNavigate();

  const at = siblings?.indexOf(perfume.id) ?? -1;
  const prevId = at > 0 ? siblings![at - 1] : undefined;
  const nextId = at >= 0 ? siblings![at + 1] : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft' && prevId) onOpen(prevId);
      if (e.key === 'ArrowRight' && nextId) onOpen(nextId);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prevId, nextId, onOpen]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    trapRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [perfume.id, trapRef]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const openPerfumer = (name: string) => {
    showOnly({ search: name });
    closeDetail();
    navigate('/library');
  };

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/s/${perfume.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      window.prompt('Copy the link to this perfume', url);
    }
  };

  const twins = useMemo(
    () =>
      PERFUMES.filter((p) => p.id !== perfume.id)
        .map((p) => ({ p, overall: compare(perfume, p, NOTES).similarity.overall }))
        .sort((a, b) => b.overall - a.overall)
        .slice(0, 5),
    [perfume],
  );

  const line = LINES.get(perfume.id);
  const flankers = line?.memberIds.filter((id) => id !== perfume.id && PERFUME_BY_ID[id]) ?? [];
  const imported = IMPORTED_IDS.has(perfume.id);
  const credit = perfume.photo ? PHOTO_CREDITS[perfume.id] : undefined;
  const perfumers = perfume.perfumer?.split(/,|&/).map((s) => s.trim()).filter(Boolean) ?? [];

  const facts: [string, React.ReactNode][] = [
    ...(perfumers.length
      ? ([
          [
            perfumers.length > 1 ? 'Perfumers' : 'Perfumer',
            perfumers.map((n, i) => (
              <span key={n}>
                {i > 0 && ', '}
                <button type="button" onClick={() => openPerfumer(n)} className="link">
                  {n}
                </button>
              </span>
            )),
          ],
        ] as [string, React.ReactNode][])
      : []),
    ['Concentration', perfume.concentration ? CONCENTRATION[perfume.concentration] : 'Not recorded'],
    ...(perfume.gender ? ([['Marketed as', list([perfume.gender])]] as [string, React.ReactNode][]) : []),
    ['Season', list(perfume.context.seasons)],
    ...(perfume.context.moods.length ? ([['Mood', list(perfume.context.moods)]] as [string, React.ReactNode][]) : []),
    ...(perfume.context.occasions.length
      ? ([['Occasion', list(perfume.context.occasions)]] as [string, React.ReactNode][])
      : []),
  ];

  const steps = siblings && siblings.length > 1 && at >= 0 && (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => prevId && onOpen(prevId)}
        disabled={!prevId}
        aria-label="Previous perfume"
        className="btn btn-quiet btn-icon"
      >
        <Icon name="prev" />
      </button>
      <button
        type="button"
        onClick={() => nextId && onOpen(nextId)}
        disabled={!nextId}
        aria-label="Next perfume"
        className="btn btn-quiet btn-icon"
      >
        <Icon name="next" />
      </button>
      <span className="ml-1 whitespace-nowrap text-[13px] tabular-nums text-ink-2">
        {at + 1} of {siblings.length}
      </span>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-50">
      <motion.button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 cursor-default bg-[rgba(29,28,25,0.42)]"
      />

      <motion.div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-label={`${perfume.name} by ${perfume.brand}`}
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.36, ease: ease.enter }}
        className="absolute inset-y-0 right-0 w-full overflow-y-auto bg-page shadow-e3 lg:grid lg:w-[min(1240px,94vw)] lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] lg:overflow-hidden"
      >
        {/* the bottle */}
        <div className="sheet-bottle relative aspect-[4/5] max-h-[68vh] w-full lg:aspect-auto lg:h-full lg:max-h-none">
          <GlareHover
            width="100%"
            height="100%"
            borderRadius="0px"
            variant="sheen"
            glareOpacity={0.55}
            glareSize={36}
            glareAngle={-60}
            softness={0.9}
            rimGlint={false}
            transitionDuration={1100}
          >
            <BottleVisual key={perfume.id} perfume={perfume} sizes="(min-width: 1024px) 760px, 100vw" priority />
          </GlareHover>
          <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 sm:inset-x-6 sm:bottom-6">
            {steps || <span />}
            <span className="max-w-[20ch] text-right text-[13px] leading-[18px] text-ink-2">
              {credit ? (
                <>
                  Photo{' '}
                  <a href={credit.source} target="_blank" rel="noreferrer" className="link">
                    {credit.author}
                  </a>
                  , {credit.licence}
                </>
              ) : (
                'Rendered flacon, not the maker’s bottle'
              )}
            </span>
          </div>
        </div>

        {/* everything known about it */}
        <div ref={scrollRef} className="scrollbar-thin min-w-0 lg:h-full lg:overflow-y-auto">
          <div className="flex flex-col gap-10 px-5 pb-16 pt-8 sm:px-8 lg:px-12 lg:pb-20 lg:pt-16">
            <header>
              <p className="text-[15px] text-ink-2">
                {perfume.brand}
                {perfume.year ? <span className="tabular-nums">, {perfume.year}</span> : null}
              </p>
              <h2 className="mt-1 text-balance pr-12 font-display text-[40px] leading-[1.04] tracking-[-0.02em] text-ink sm:text-[56px]">
                {perfume.name}
              </h2>
              <p className="mt-5 max-w-[56ch] text-[17px] leading-7 text-ink-2">{perfume.description}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <button type="button" onClick={() => onCompare(perfume.id, twins[0].p.id)} className="btn btn-primary">
                  Compare with its closest match
                </button>
                <button type="button" onClick={copyLink} className="btn btn-quiet">
                  <Icon name={linkCopied ? 'check' : 'link'} />
                  {linkCopied ? 'Link copied' : 'Copy link'}
                </button>
              </div>
            </header>

            <Section title="Notes" aside="A longer stain means a stronger note">
              <OlfactoryPyramid pyramid={perfume.pyramid} />
            </Section>

            <InspiredByLink perfume={perfume} onOpen={onOpen} onCompare={onCompare} />

            <div className="grid grid-cols-1 gap-10 sm:grid-cols-2">
              <Section title="Families">
                <AccordBar accords={perfume.accords} />
              </Section>
              <Section title="On skin" aside={imported ? 'Estimated from its notes' : undefined}>
                <PerformanceMeters performance={perfume.performance} />
              </Section>
            </div>

            <Section title="Details">
              <dl className="grid grid-cols-[132px_1fr] text-[15px] leading-6">
                {facts.map(([k, v]) => (
                  <div key={k} className="col-span-2 grid grid-cols-subgrid border-t border-line py-2">
                    <dt className="text-ink-2">{k}</dt>
                    <dd className="text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            {flankers.length > 0 && (
              <Section title={`Others in the ${line!.rootName} line`}>
                <ul className="flex flex-wrap gap-2">
                  {flankers.map((id) => (
                    <li key={id}>
                      <button type="button" onClick={() => onOpen(id)} className="btn btn-quiet">
                        {PERFUME_BY_ID[id].name}
                        <span className="tabular-nums text-muted">{PERFUME_BY_ID[id].year}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <Section title="Smells closest to">
              <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5">
                {twins.map(({ p, overall }) => (
                  <li key={p.id} className="min-w-0">
                    <button type="button" onClick={() => onOpen(p.id)} className="group block w-full rounded-control text-left">
                      <span className="block aspect-[4/5] overflow-hidden rounded-control">
                        <BottleVisual perfume={p} sizes="150px" />
                      </span>
                      <span className="mt-2 block truncate font-display text-[16px] leading-5 text-ink transition-colors group-hover:text-accent">
                        {p.name}
                      </span>
                      <span className="block truncate text-[13px] leading-5 text-ink-2">{p.brand}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCompare(perfume.id, p.id)}
                      aria-label={`Compare ${perfume.name} with ${p.name}, ${overall}% alike`}
                      className="link text-[13px] leading-5"
                    >
                      <span className="tabular-nums">{overall}% alike</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Section>

            {imported && (
              <p className="text-[13px] text-muted">Notes come from the Parfumo community dataset, CC0</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="btn btn-quiet btn-icon fixed right-4 top-4 z-10 lg:absolute lg:right-6 lg:top-6"
        >
          <Icon name="x" />
        </button>
      </motion.div>
    </div>,
    document.body,
  );
}
