import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { NOTES } from '@/data/notes';
import { photographed as order } from '@/data/featured';
import { PERFUME_BY_ID } from '@/data/perfumes';
import { useDiscovery } from '@/store/discoveryStore';
import { carryBottle } from '@/shared/motion/carryBottle';
import { MorphText } from '@/shared/motion/MorphText';
import { Icon } from '@/shared/ui/Icon';
import { SavePerfume } from '@/shared/ui/SavePerfume';
import { TiltBottle } from '@/shared/ui/TiltBottle';
import { bottleSrc } from '@/shared/ui/bottle';
import { PerfumeDetailPanel } from '@/features/detail/PerfumeDetailPanel';
import { useGallerySwipe } from './useGallerySwipe';
import { selectionTick } from '@/shared/motion/selectionTick';

const wrap = (i: number) => (i % order.length + order.length) % order.length;
const display = (n: number) => String(n).padStart(2, '0');

/** One continuous photographic bench. Only the three visible bottles and
 * their immediate neighbours are mounted, even as the collection grows. */
export function BottleGallery({ home = false }: { home?: boolean }) {
  const { gallery, track, slot, settle } = useGallerySwipe();
  const index = wrap(slot);
  const [detail, setDetail] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  // A mobile browser can start all five lazy images a full screen early.
  // Give the first swipes the bandwidth until the gallery approaches.
  const near = useInView(stage, { once: true, margin: '0px 0px 128px 0px' });
  const navigate = useNavigate();
  const p = PERFUME_BY_ID[order[index]];
  const change = (delta: number, e?: React.MouseEvent) => {
    settle(slot + delta);
    if (e) selectionTick((e.nativeEvent as PointerEvent).pointerType);
  };
  const open = () => carryBottle(p.id, true, () => setDetail(p.id));
  const Heading = home ? 'h3' : 'h1';
  const notes = [p.pyramid.top, p.pyramid.heart, p.pyramid.base]
    .map((tier) => NOTES[tier[0]?.noteId]?.name).filter(Boolean);
  const select = (id: string) => {
    const next = order.indexOf(id);
    if (next >= 0) settle(next, true);
    setDetail(id);
  };

  // If the focused bottle moved to the side, Enter should open the new
  // centre bottle. Leave focus alone when using the separate pager.
  useEffect(() => {
    const el = stage.current;
    if (!detail && el?.contains(document.activeElement)) {
      el.querySelector<HTMLButtonElement>('[data-position="0"]')?.focus({ preventScroll: true });
    }
  }, [index, detail]);

  return (
    <section className="gallery" ref={gallery} aria-roledescription="carousel" aria-label="Photographed perfumes"
      aria-description="Swipe, drag or use the arrow keys to change perfumes. Select the centre bottle for notes."
      onKeyDown={(e) => {
        if (detail || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          change(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      <div className="gallery-stage" ref={stage}>
        <span className="gallery-cue" aria-hidden>
          <Icon name="drag" />
          <span>Swipe to browse</span><span>Drag to browse</span>
        </span>
        <div className="gallery-track" ref={track}>
          {[-2, -1, 0, 1, 2].map((offset) => {
            const item = PERFUME_BY_ID[order[wrap(index + offset)]];
            const { large, srcSet, product } = bottleSrc(item);
            const hidden = Math.abs(offset) === 2;
            return (
              <button type="button" key={item.id}
                className="gallery-bottle" data-position={offset} data-product={product || undefined}
                style={{ '--slot': slot + offset } as CSSProperties}
                aria-hidden={hidden} tabIndex={offset === 0 ? 0 : -1}
                aria-label={offset ? `Show ${item.name}` : `Open ${item.name} by ${item.brand}`}
                onClick={(e) => offset ? change(offset, e) : open()}>
                <span data-bottle={offset ? undefined : item.id} className="block h-full">
                  <TiltBottle className="gallery-print">
                    {(!home || near) && <img src={large} srcSet={srcSet} sizes={srcSet && '(max-width: 640px) 60vw, 480px'}
                      onLoad={(e) => { e.currentTarget.dataset.focus = ''; }}
                      alt="" draggable={false} width={880} height={1100}
                      loading={hidden ? 'lazy' : 'eager'} fetchPriority={!offset ? 'high' : 'auto'} />}
                  </TiltBottle>
                </span>
                <span className="gallery-caption">{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="gallery-plaque shell">
        <div className="gallery-pager">
          <button type="button" className="round-control" aria-label="Previous bottle" onClick={(e) => change(-1, e)}>
            <Icon name="left" />
          </button>
          <span className="tabular-nums">
            <span className="gallery-count" key={index}>{display(index + 1)}</span>
            {' '}<span className="text-muted">/</span> {order.length}
          </span>
          <button type="button" className="round-control" aria-label="Next bottle" onClick={(e) => change(1, e)}>
            <Icon name="right" />
          </button>
        </div>
        <div className="gallery-title" aria-live="polite" aria-atomic="true">
          <div>
            <p>{p.brand}{p.year ? ` · ${p.year}` : ''}</p>
            <Heading className={p.name.length > 22 ? 'extended' : p.name.length > 10 ? 'long' : ''}>
              <MorphText>{p.name}</MorphText>
            </Heading>
            <p>{notes.join('  ·  ')}</p>
          </div>
        </div>
        <div className="gallery-actions">
          <button type="button" aria-label="View notes" className="inline-flex min-h-11 items-center gap-2 font-medium hover:text-accent" onClick={open}>
            <span className="notes-label">View notes</span> <Icon name="open" />
          </button>
          <SavePerfume id={p.id} />
        </div>
      </div>
      {detail && (
        <PerfumeDetailPanel
          perfume={PERFUME_BY_ID[detail]}
          siblings={order}
          onClose={() => carryBottle(detail, false, () => setDetail(null))}
          onOpen={select}
          onCompare={(a, b) => {
            useDiscovery.getState().setComparisonOriginal(a);
            useDiscovery.getState().setComparisonClone(b);
            setDetail(null);
            navigate('/discover', { state: { scrollTo: 'compare' } });
          }}
        />
      )}
    </section>
  );
}
