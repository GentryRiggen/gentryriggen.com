import { TOP_TIER, tierName } from "@/lib/hardpoint/service/records";

interface ServiceMarkProps {
  /** The card's service tier: 0 draws nothing. */
  tier: number;
  className?: string;
  /** Says the tier's name to a screen reader (off where words say it). */
  isLabelled?: boolean;
}

/** Each chevron, top first, in a 12 by 12 box. */
const CHEVRONS = [
  "M2.2 4.6 6 1.8l3.8 2.8",
  "M2.2 7.6 6 4.8l3.8 2.8",
  "M2.2 10.6 6 7.8l3.8 2.8",
];

/** A small five-point star, filled. */
const STAR =
  "M6 .9l1.5 3.2 3.5.4-2.6 2.4.7 3.5L6 8.7 2.9 10.4l.7-3.5L1 4.5l3.5-.4z";

/**
 * A card's service (0.77.0): one, two or three chevrons for Blooded,
 * Seasoned and Veteran, a filled star for Decorated. Static, in whatever
 * colour it sits in; never on an enemy's card.
 */
export default function ServiceMark({
  tier,
  className = "size-3",
  isLabelled = true,
}: ServiceMarkProps) {
  if (tier < 1) return null;
  const name = tierName(tier);
  const label =
    isLabelled && name
      ? { role: "img", "aria-label": name }
      : { "aria-hidden": true };
  return (
    <svg
      viewBox="0 0 12 12"
      data-testid="hp-service-mark"
      data-tier={tier}
      {...label}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {tier >= TOP_TIER ? (
        <path d={STAR} fill="currentColor" strokeWidth={0.6} />
      ) : (
        // Fewer chevrons sit in the middle of the box.
        <g transform={`translate(0 ${(CHEVRONS.length - tier) * 1.5})`}>
          {CHEVRONS.slice(0, tier).map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}
    </svg>
  );
}
