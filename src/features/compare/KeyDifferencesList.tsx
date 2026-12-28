export function KeyDifferencesList({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-4 max-w-[72ch]">
      {items.map((item) => (
        <li key={item} className="border-t border-line py-3 text-[16px] leading-6 text-ink-2">
          {item}
        </li>
      ))}
    </ul>
  );
}
