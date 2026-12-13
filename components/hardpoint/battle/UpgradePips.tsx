interface UpgradePipsProps {
  /** Steps on the track (0 draws nothing). */
  steps: number;
  track: "guns" | "plating";
  className?: string;
}

/**
 * Upgrade badges: amber chevrons for Guns, steel-blue plates for Plating,
 * one per step. Decorative: the card's label says it in words.
 */
export default function UpgradePips({
  steps,
  track,
  className = "",
}: UpgradePipsProps) {
  if (steps <= 0) return null;
  return (
    <span aria-hidden="true" className={`flex gap-px ${className}`}>
      {Array.from({ length: steps }, (_, i) =>
        track === "guns" ? (
          <svg key={i} viewBox="0 0 10 8" className="h-[0.45em] w-[0.6em]">
            <path
              d="M0 8 L5 1 L10 8 L7 8 L5 5 L3 8 Z"
              className="fill-[#d97706]"
            />
          </svg>
        ) : (
          <span
            key={i}
            className="h-[0.45em] w-[0.6em] rounded-[2px] border border-[#0c4a6e] bg-[#38bdf8]"
          />
        )
      )}
    </span>
  );
}
