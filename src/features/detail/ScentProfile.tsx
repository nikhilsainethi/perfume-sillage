import { useId, useRef, useState, type CSSProperties } from 'react';
import { useInView } from 'framer-motion';
import { Cherry, Citrus, Droplets, Flame, Flower2, Gem, Layers, Sprout, Trees } from 'lucide-react';
import { FAMILY_COLOR, FAMILY_LABEL, NOTES } from '@/data/notes';
import type { Perfume } from '@/domain/types';
import { Icon } from '@/shared/ui/Icon';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { MorphText } from '@/shared/motion/MorphText';
import { selectionTick } from '@/shared/motion/selectionTick';
import { profileShares } from './profile';

const symbols = {
  citrus: Citrus, fresh: Droplets, floral: Flower2, woody: Trees, spicy: Flame,
  sweet: Cherry, aromatic: Sprout, amber: Gem, leather: Layers,
};

/** Each moving label activates its stationary button. Keyboard, touch and
 * screen-reader users get the same notes without having to chase a target. */
export function ScentProfile({ perfume }: { perfume: Perfume }) {
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const visible = useInView(plot);
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState(0);
  const shares = profileShares(perfume.accords);
  const active = shares[selected] ?? shares[0];
  if (!active) return null;
  const outer = shares.length <= 3 ? shares.length : Math.ceil(shares.length / 2);
  const rings = [shares.slice(0, outer), shares.slice(outer)].filter((group) => group.length);
  const notes = [...new Set([...perfume.pyramid.top, ...perfume.pyramid.heart, ...perfume.pyramid.base]
    .map((ref) => NOTES[ref.noteId]).filter((note) => note?.family === active.family)
    .map((note) => note.name))];

  return (
    <div className="scent-profile">
      <div className="profile-header">
        <h3 className="font-display text-[24px] leading-7 text-ink">Scent profile</h3>
        {!reduce && (
          <button type="button" className="round-control" aria-label={paused ? 'Play orbit' : 'Pause orbit'}
            onClick={() => setPaused(!paused)}>
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        )}
      </div>
      <div className="profile-body">
        <div className="profile-orbit" aria-hidden ref={plot} data-moving={visible && !paused && !reduce || undefined}>
          {rings.map((ring, layer) => (
            <div className="profile-ring" key={layer}>
              {ring.map(({ family: name, percent }, i) => {
                const Symbol = symbols[name];
                const angle = (layer ? 44 : -18) + (360 * i / ring.length);
                return (
                  <span className="profile-spoke" key={name} style={{ transform: `rotate(${angle}deg)` }}>
                    <label htmlFor={`${id}-${name}`} data-selected={active.family === name || undefined}
                      style={{
                        '--tone': FAMILY_COLOR[name],
                        '--glyph': name === 'leather' || name === 'woody' ? 'white' : 'var(--ink)',
                        '--diameter': Math.min(39, 23 + Math.sqrt(percent) * 2.1) + 'px',
                        rotate: `${-angle}deg`,
                      } as CSSProperties}>
                      <span><Symbol size={16} strokeWidth={1.65} /></span>
                    </label>
                  </span>
                );
              })}
            </div>
          ))}
          <div className="profile-centre">
            <span className="profile-share">{active.percent}<small>%</small></span>
            <MorphText>{FAMILY_LABEL[active.family]}</MorphText>
          </div>
        </div>
        <ul className="profile-key" aria-label="Scent families">
          {shares.map(({ family: name, percent }, i) => (
            <li key={name}>
              <button type="button" id={`${id}-${name}`} aria-pressed={active.family === name}
                style={{ '--tone': FAMILY_COLOR[name] } as CSSProperties}
                onClick={(e) => {
                  if (i !== selected) selectionTick((e.nativeEvent as PointerEvent).pointerType);
                  setSelected(i);
                }}>
                <span className="profile-dot" />
                <span>{FAMILY_LABEL[name]}</span>
                <span className="tabular-nums">{percent}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="profile-notes" aria-live="polite" aria-atomic="true">
        <strong>{FAMILY_LABEL[active.family]} notes</strong>
        <span key={active.family}>{notes.join(' · ')}</span>
      </div>
      <p className="mt-3 text-[13px] leading-5 text-ink-2">Each share reflects the weight of that family in the listed notes.</p>
    </div>
  );
}
