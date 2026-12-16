interface SharpnessPipsProps {
  /** 1 to 5. */
  pips: number;
  className?: string;
}

const MAX_PIPS = 5;

/** How sharp an opponent plays, as five thin blades (lit up to `pips`). */
export default function SharpnessPips({
  pips,
  className = "",
}: SharpnessPipsProps) {
  return (
    <span
      role="img"
      aria-label={`Sharpness ${pips} of ${MAX_PIPS}`}
      className={`inline-flex items-end gap-1 ${className}`}
    >
      {Array.from({ length: MAX_PIPS }, (_, i) => (
        <span
          key={i}
          className={`block w-[3px] -skew-x-12 ${
            ["h-2", "h-2.5", "h-3", "h-3.5", "h-4"][i]
          } ${i < pips ? "bg-[#ff3b1f]" : "bg-[#262b33]"}`}
        />
      ))}
    </span>
  );
}
