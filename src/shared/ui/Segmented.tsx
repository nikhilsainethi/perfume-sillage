import RubberSegment from '@/shared/reactbits/RubberSegment';

/** The one segmented control in the app: click it, use arrows, or drag the thumb. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <RubberSegment
      aria-label={label}
      items={options}
      value={value}
      onChange={(v) => onChange(v as T)}
      trackColor="var(--raised)"
      thumbColor="var(--card)"
      textColor="var(--ink)"
      activeTextColor="var(--ink)"
      radius={8}
      inset={3}
      stretch={60}
      squash={0}
      equalSlots={false}
      className={className}
    />
  );
}
