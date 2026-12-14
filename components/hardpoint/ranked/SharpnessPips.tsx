interface SharpnessPipsProps {
  /** 1 to 5. */
  pips: number;
  className?: string;
}

const MAX_PIPS = 5;

/** How sharp an opponent plays, as five small blades (filled up to `pips`). */
export default function SharpnessPips({
  pips,
  className = "",
}: SharpnessPipsProps) {
  return (
    <span
      role="img"
      aria-label={`Sharpness ${pips} of ${MAX_PIPS}`}
      className={`inline-flex items-end gap-0.5 ${className}`}
    >
      {Array.from({ length: MAX_PIPS }, (_, i) => (
        <span
          key={i}
          className={`block w-1.5 -skew-x-12 rounded-[1px] ${
            ["h-2", "h-2.5", "h-3", "h-3.5", "h-4"][i]
          } ${i < pips ? "bg-[#f87171]" : "bg-[#334155]"}`}
        />
      ))}
    </span>
  );
}
