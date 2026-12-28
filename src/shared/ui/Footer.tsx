import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line sm:mt-32">
      <div className="shell flex flex-col gap-3 py-10 text-[14px] text-ink-2 sm:flex-row sm:items-baseline sm:justify-between">
        <span className="font-display text-[20px] text-ink">Sillage</span>
        <span>A reference shelf. Nothing here is for sale</span>
        <Link to="/credits" className="link">
          Photo and data credits
        </Link>
      </div>
    </footer>
  );
}
