import { Link } from 'react-router-dom';
import { PHOTO_CREDITS } from '@/data/photoCredits';
import { PERFUME_BY_ID } from '@/data/perfumes';
import { Footer } from '@/shared/ui/Footer';

export function CreditsPage() {
  return (
    <>
      <main className="shell pt-10 sm:pt-12">
        <h1 className="h-page">Credits</h1>
        <p className="mt-4 max-w-[62ch] text-[17px] leading-7 text-ink-2">
          The photographs come from Wikimedia Commons and Flickr. Each bottle was cut out of its original picture and placed on
          this site’s own backdrop. Pictures under a share-alike licence stay under that licence in this edited form.
        </p>

        <h2 className="mt-12 font-display text-[24px] leading-8 text-ink">Photographs</h2>
        <ul className="mt-3 border-t border-line text-[15px] leading-6">
          {Object.entries(PHOTO_CREDITS).map(([id, c]) => (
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
            The archive flacons and the opening shot were modelled and rendered for this site. They are not the makers’
            bottles.
          </p>
          <p>
            Four interface components are adapted from{' '}
            <a href="https://reactbits.dev" target="_blank" rel="noreferrer" className="link">
              React Bits
            </a>{' '}
            by David Haz.
          </p>
          <p>Perfume and house names belong to their owners. This site is not connected to any of them.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
