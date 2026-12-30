import { DATASET_CREDIT, PHOTO_CREDITS } from '@/data/photoCredits';
import { BOTTLE_LINKS } from '@/data/productImages';
import type { Perfume } from '@/domain/types';
import { Icon } from './Icon';

/** Keep the distinction between a bottle photo and an illustration visible even
 * when the two appear side by side in a comparison. */
export function BottleCaption({ perfume, compact = false }: { perfume: Perfume; compact?: boolean }) {
  const credit = perfume.photo && PHOTO_CREDITS[perfume.id];
  const link = BOTTLE_LINKS[perfume.id];
  if (!credit) {
    if (perfume.id.startsWith('creation:')) return <>Illustrated blend</>;
    return link ? (
      <>
        Illustration{compact && <br />}
        <a href={link} className="link inline-flex items-center gap-0.5" target="_blank" rel="noreferrer"
          aria-label={`View actual bottle of ${perfume.name} (opens in a new tab)`}>
          View actual bottle <Icon name="open" className="!h-3.5 !w-3.5" />
        </a>
      </>
    ) : <>Illustration · Unconfirmed listing</>;
  }
  const fullImage = (
    <a href={perfume.photo} className="link inline-flex items-center gap-0.5" target="_blank" rel="noreferrer"
      aria-label={`Open full bottle photo of ${perfume.name} (opens in a new tab)`}>
      {compact ? 'Bottle photo' : 'Full photo'} <Icon name="open" className="!h-3.5 !w-3.5" />
    </a>
  );
  if (compact) return fullImage;
  const dataset = credit === DATASET_CREDIT;
  return (
    <>
      <span>
        <a href={credit.source} target="_blank" rel="noreferrer" className="link">
          {dataset ? 'doevent/perfume' : credit.author}
        </a>
        {' · '}
        {credit.licenceUrl
          ? <a href={credit.licenceUrl} target="_blank" rel="noreferrer" className="link">{credit.licence}</a>
          : credit.licence}
      </span>
      {fullImage}
    </>
  );
}
