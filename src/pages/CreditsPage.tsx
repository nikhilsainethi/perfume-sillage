import { Link } from 'react-router-dom';
import { DATASET_CREDIT, STUDIO_CREDITS } from '@/data/photoCredits';
import { PRODUCT_IMAGES } from '@/data/productImages';
import { PERFUME_BY_ID } from '@/data/perfumes';
import { Footer } from '@/shared/ui/Footer';

export function CreditsPage() {
  return (
    <>
      <main className="shell pt-10 sm:pt-12">
        <h1 className="h-page">Credits</h1>
        <h2 className="mt-10 font-display text-[24px] leading-8 text-ink">Product images</h2>
        <div className="mt-3 max-w-[62ch] space-y-3 text-[16px] leading-6 text-ink-2">
          <p>
            {Object.keys(PRODUCT_IMAGES).length} bottle images come from{' '}
            <a className="link" href={DATASET_CREDIT.source} target="_blank" rel="noreferrer">doevent/perfume</a>,
            compiled by {DATASET_CREDIT.author} in 2024. The collection is published under the MIT licence.
            It doesn’t list individual photographers or separate image rights. Packaging can vary by year and size.
          </p>
          <p className="flex flex-wrap gap-x-6">
            <a className="link" href={DATASET_CREDIT.licenceUrl}>Source and licence</a>
            <a className="link" href={`${import.meta.env.BASE_URL}bottles/catalog/sources.csv`} download>Download image credits (CSV)</a>
          </p>
        </div>
        <h2 className="mt-12 font-display text-[24px] leading-8 text-ink">Individual photographs</h2>
        <p className="mt-3 max-w-[62ch] text-[16px] leading-6 text-ink-2">
          These photographs come from Wikimedia Commons and Flickr. Each bottle was cut out of its original picture and placed on
          this site’s own backdrop. Pictures under a share-alike licence stay under that licence in this edited form.
        </p>

        <ul className="mt-3 border-t border-line text-[15px] leading-6">
          {Object.entries(STUDIO_CREDITS).map(([id, c]) => (
            <li key={id} className="grid gap-x-6 border-b border-line py-3 sm:grid-cols-[1.2fr_1fr_1fr]">
              <Link to={`/s/${id}`} className="text-ink transition-colors hover:text-accent">
                {PERFUME_BY_ID[id]?.name ?? id}
              </Link>
              <a href={c.source} target="_blank" rel="noreferrer" className="link justify-self-start">
                {c.author}
              </a>
              {c.licenceUrl ? (
                <a href={c.licenceUrl} target="_blank" rel="noreferrer" className="link justify-self-start">
                  {c.licence}
                </a>
              ) : (
                <span className="text-ink-2">{c.licence}</span>
              )}
            </li>
          ))}
        </ul>

        <h2 className="mt-12 font-display text-[24px] leading-8 text-ink">Everything else</h2>
        <div className="mt-3 flex max-w-[62ch] flex-col gap-3 text-[16px] leading-6 text-ink-2">
          <p>
            250 of the note pyramids come from the Parfumo community dataset, published under CC0. Their performance
            figures are estimated from the notes.
          </p>
          <p>
            We modelled the opening shot and the illustrated bottles. Their shapes represent concentration and
            their colours represent scent families.
          </p>
          <p>
            Four interface components are adapted from{' '}
            <a href="https://reactbits.dev" target="_blank" rel="noreferrer" className="link">
              React Bits
            </a>{' '}
            by David Haz. The desktop pointer uses{' '}
            <a href="https://magicui.design/docs/components/smooth-cursor" target="_blank" rel="noreferrer" className="link">
              Magic UI’s Smooth Cursor
            </a>{' '}
            (<a className="link" href={`${import.meta.env.BASE_URL}licenses/magic-ui.txt`}>MIT licence</a>).
          </p>
          <p>Perfume and house names belong to their owners. This site is not connected to any of them.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
