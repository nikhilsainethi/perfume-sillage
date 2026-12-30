// The scent sheet. The bottle holds the left side for as long as the sheet is
// open; everything known about it reads down the right. Previous and next step
// through whatever list the reader came from, so a filtered library can be
// walked bottle by bottle without closing anything.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { Perfume } from '@/domain/types';
import { useDiscovery } from '@/store/discoveryStore';
import { NOTES } from '@/data/notes';
import { IMPORTED_IDS, PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { PHOTO_CREDITS } from '@/data/photoCredits';
import { LINES } from '@/data/lines';
import { closestTo } from '@/domain/comparison';
import { useFocusTrap } from '@/shared/hooks/useFocusTrap';
import { ease } from '@/shared/motion/motion';
import { SavePerfume } from '@/shared/ui/SavePerfume';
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
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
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
  const [immediate] = useState(() => reduce || !!document.activeViewTransition);
  const [copied, setCopied] = useState<string | null>(null);
  const linkCopied = copied === perfume.id;
  const showOnly = useDiscovery((s) => s.showOnly);
  const closeDetail = useDiscovery((s) => s.closeDetail);
  const navigate = useNavigate();

  const at = siblings?.indexOf(perfume.id) ?? -1;
  const previous = useRef(perfume.id);
  const prevId = at > 0 ? siblings![at - 1] : undefined;
  const nextId = at >= 0 ? siblings![at + 1] : undefined;

  useLayoutEffect(() => {
    const panel = trapRef.current;
    if (!panel) return;
    panel.scrollTo({ top: 0, behavior: 'instant' });
    // The first image is already travelling from its card. Only rack
    // focus when paging inside the open journal. A replaced image drops
    // its animation immediately, even on a held arrow key.
    if (!reduce && previous.current !== perfume.id) {
      panel.querySelector('.sheet-bottle > .bottle')?.animate([
        { opacity: .25, transform: 'scale(1.09)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' },
      ], { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
    previous.current = perfume.id;
    // A related perfume link disappears when the next entry replaces it.
    if (!panel.contains(document.activeElement) || document.activeElement?.matches(':disabled')) {
      panel.focus({ preventScroll: true });
    }
  }, [perfume.id, reduce, trapRef]);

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
      setCopied(perfume.id);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      window.prompt('Copy the link to this perfume', url);
    }
  };

  const closest = useMemo(() => closestTo(perfume, PERFUMES, NOTES, 5), [perfume]);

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
    <div className="journal-pager">
      <button type="button" onClick={() => prevId && onOpen(prevId)} disabled={!prevId}
        aria-label="Previous perfume" className="round-control">
        <Icon name="left" />
      </button>
      <span className="whitespace-nowrap text-[14px] tabular-nums">{at + 1} / {siblings.length}</span>
      <button type="button" onClick={() => nextId && onOpen(nextId)} disabled={!nextId}
        aria-label="Next perfume" className="round-control">
        <Icon name="right" />
      </button>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-50">
      <motion.button
        type="button"
        aria-hidden
        tabIndex={-1}
        onClick={onClose}
        initial={immediate ? false : { opacity: 0 }}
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
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          const id = e.key === 'ArrowLeft' ? prevId : e.key === 'ArrowRight' ? nextId : undefined;
          if (id) {
            e.preventDefault();
            onOpen(id);
          }
        }}
        initial={immediate ? false : { opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.36, ease: ease.enter }}
        className="journal shadow-e3 scrollbar-thin"
      >
        <div className="journal-folio">
          <span className="journal-marker">In focus</span>
          {steps}
          <button type="button" onClick={onClose} aria-label="Close" className="round-control journal-close">
            <Icon name="x" />
          </button>
        </div>
        <figure className="journal-figure">
          <div className="sheet-bottle">
            <BottleVisual key={perfume.id} perfume={perfume} sizes="(min-width: 900px) 620px, 100vw" priority />
          </div>
          <figcaption>
            {credit ? (
              <>
                Photo by <a href={credit.source} target="_blank" rel="noreferrer" className="link">{credit.author}</a>
                {' · '}
                {credit.licenceUrl ? <a href={credit.licenceUrl} target="_blank" rel="noreferrer" className="link">{credit.licence}</a> : credit.licence}
              </>
            ) : 'Rendered flacon · Colour shows the leading family'}
          </figcaption>
        </figure>
        <div className="journal-reading">
          <div className="journal-copy" key={perfume.id}>
            <header aria-live="polite">
              <p className="text-[16px] text-ink-2">
                {perfume.brand}
                {perfume.year ? <span className="tabular-nums"> · {perfume.year}</span> : null}
              </p>
              <h2 className={perfume.name.length > 12 ? 'long' : ''}>{perfume.name}</h2>
              <p className="max-w-[48ch] text-[17px] leading-7 text-ink-2">{perfume.description}</p>
            </header>

            <Section title="Notes" aside="A longer stain means a stronger note">
              <OlfactoryPyramid pyramid={perfume.pyramid} layout="journal" />
            </Section>
            <div className="journal-actions">
              <button type="button" onClick={() => onCompare(perfume.id, closest[0].perfume.id)} className="btn btn-primary">
                Compare closest match <Icon name="open" />
              </button>
              <button type="button" onClick={copyLink} className="btn btn-quiet">
                <Icon name={linkCopied ? 'check' : 'link'} />
                {linkCopied ? 'Link copied' : 'Copy link'}
              </button>
              <SavePerfume id={perfume.id} />
            </div>

            <InspiredByLink perfume={perfume} onOpen={onOpen} onCompare={onCompare} />

            <div className="journal-stats">
              <Section title="Families">
                <AccordBar accords={perfume.accords} />
              </Section>
              <Section title="On skin" aside={imported ? 'Estimated from its notes' : undefined}>
                <PerformanceMeters performance={perfume.performance} />
              </Section>
            </div>

            <Section title="Details">
              <dl className="grid grid-cols-[min(34%,132px)_minmax(0,1fr)] text-[15px] leading-6">
                {facts.map(([k, v]) => (
                  <div key={k} className="col-span-2 grid grid-cols-subgrid border-t border-line py-2">
                    <dt className="text-ink-2">{k}</dt>
                    <dd className="break-words text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            {flankers.length > 0 && (
              <Section title={`Others in the ${line!.rootName} line`}>
                <ul className="flex flex-wrap gap-2">
                  {flankers.map((id) => (
                    <li key={id}>
                      <button type="button" onClick={() => onOpen(id)} className="btn btn-quiet !h-auto min-h-11 !whitespace-normal break-words !py-2">
                        {PERFUME_BY_ID[id].name}
                        <span className="tabular-nums text-muted">{PERFUME_BY_ID[id].year}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <Section title="Closest by notes">
              <ul className="journal-related">
                {closest.map(({ perfume: p, shared }) => (
                  <li key={p.id} className="min-w-0">
                    <button type="button" onClick={() => onOpen(p.id)} className="group block w-full rounded-control text-left">
                      <span className="block aspect-[4/5] overflow-hidden rounded-control">
                        <BottleVisual perfume={p} sizes="150px" />
                      </span>
                      <span className="mt-2 block break-words font-display text-[16px] leading-5 text-ink transition-colors group-hover:text-accent">
                        {p.name}
                      </span>
                      <span className="block break-words text-[13px] leading-5 text-ink-2">{p.brand}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCompare(perfume.id, p.id)}
                      aria-label={`Compare ${perfume.name} with ${p.name}, ${shared} shared notes`}
                      className="link text-[13px] leading-5"
                    >
                      <span className="tabular-nums">{shared} shared {shared === 1 ? 'note' : 'notes'}</span>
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

      </motion.div>
    </div>,
    document.body,
  );
}
