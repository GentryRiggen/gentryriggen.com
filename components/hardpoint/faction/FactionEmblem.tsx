import type { CardFaction } from "@/lib/hardpoint/battle/types";
import { factionStyle } from "./factionStyle";

interface FactionEmblemProps {
  faction: CardFaction;
  className?: string;
  /** Line weight, in sixteenths of the emblem: finer when it is big. */
  weight?: number;
}

/** Each emblem as bare lines (0.26.0): light draws it, nothing is filled. */
const LINES: Readonly<Record<CardFaction, readonly string[]>> = {
  // A crenellated shield with a chevron.
  brass: [
    "M2.5 2.2h2.4v1.9h2V2.2h2.2v1.9h2V2.2h2.4v5.9c0 3.3-2.4 5.2-5.5 6.4-3.1-1.2-5.5-3.1-5.5-6.4z",
    "M5 10.1 8 7.5l3 2.6",
  ],
  // A bolt.
  rattlers: ["M9.7 1.4 3.3 9.2h4.1L6.3 14.6l6.4-7.8H8.6z"],
  // A closing eye.
  quiet: [
    "M1.4 8C3.4 5 5.6 3.6 8 3.6S12.6 5 14.6 8c-2 3-4.2 4.4-6.6 4.4S3.4 11 1.4 8z",
    "M5 8h6",
  ],
  // A signal going up from a mast, in a badge.
  overwatch: [
    "M8 1.4 14 3.7v4.7c0 3.3-2.6 5.2-6 6.3-3.4-1.1-6-3-6-6.3V3.7z",
    "M8 9.6v2",
    "M6.3 8.1a2.4 2.4 0 0 1 3.4 0",
    "M4.7 6.2a4.7 4.7 0 0 1 6.6 0",
  ],
  // A hex nut.
  neutral: [
    "M8 1.5 13.6 4.75v6.5L8 14.5l-5.6-3.25v-6.5z",
    "M10.3 8a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0z",
  ],
};

/**
 * A faction's emblem, drawn in thin lines of its neon: Brass a crenellated
 * shield, the Rattlers a bolt, the Quiet a closing eye, Overwatch a
 * signal over a mast in a badge, Neutral a hex nut. The same drawing is the small mark
 * beside a name and the big one on a card's back.
 */
export default function FactionEmblem({
  faction,
  className = "size-3.5",
  weight = 1.4,
}: FactionEmblemProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      data-testid={`hp-emblem-${faction}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={`shrink-0 ${factionStyle(faction).text} ${className}`}
    >
      {LINES[faction].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
