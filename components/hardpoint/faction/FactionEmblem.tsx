import type { CardFaction } from "@/lib/hardpoint/battle/types";
import { factionStyle } from "./factionStyle";

interface FactionEmblemProps {
  faction: CardFaction;
  className?: string;
}

/**
 * A faction's small emblem in its colours (a placeholder the art pass
 * redraws): Brass a crenellated shield, the Rattlers a bolt, the Quiet a
 * closing eye, Overwatch a radar dish in a badge (0.19.1, like its
 * crest), Neutral a plain hex nut.
 */
export default function FactionEmblem({
  faction,
  className = "size-3.5",
}: FactionEmblemProps) {
  const { text, accent } = factionStyle(faction);
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      data-testid={`hp-emblem-${faction}`}
      className={`shrink-0 ${text} ${className}`}
    >
      {faction === "brass" && (
        <>
          <path
            d="M2 2h3v2h2V2h2v2h2V2h3v6c0 3.5-2.6 5.6-6 7-3.4-1.4-6-3.5-6-7z"
            fill="currentColor"
          />
          <path d="M8 6.5v6" stroke="#2a0f14" strokeWidth={1.6} />
          <circle
            cx={8}
            cy={8}
            r={1.4}
            className={accent}
            fill="currentColor"
          />
        </>
      )}
      {faction === "rattlers" && (
        <>
          <path d="M9.5 1 3 9h4l-1 6 7-8.5H9z" fill="currentColor" />
          <path
            d="M9.5 1 3 9h4"
            fill="none"
            className={accent}
            stroke="currentColor"
            strokeWidth={0.8}
          />
        </>
      )}
      {faction === "quiet" && (
        <>
          <path
            d="M1 8c2-3.2 4.4-4.8 7-4.8S13 4.8 15 8c-2 1.6-4.4 2.4-7 2.4S3 9.6 1 8z"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.4}
          />
          <path
            d="M3 8.6c1.6 1 3.2 1.4 5 1.4s3.4-.4 5-1.4"
            fill="currentColor"
          />
          <circle
            cx={8}
            cy={7.6}
            r={1.2}
            className={accent}
            fill="currentColor"
          />
        </>
      )}
      {faction === "overwatch" && (
        <>
          <path
            d="M8 1 14.5 3.5v5c0 3.6-2.8 5.6-6.5 6.9C4.3 14.1 1.5 12.1 1.5 8.5v-5z"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.3}
            strokeLinejoin="round"
          />
          <path d="M4 6.2Q4.8 11 10.4 10.2z" fill="currentColor" />
          <path
            d="M7 8.6 9.6 6"
            stroke="currentColor"
            strokeWidth={0.9}
            strokeLinecap="round"
          />
          <circle
            cx={9.9}
            cy={5.7}
            r={1.2}
            className={accent}
            fill="currentColor"
          />
        </>
      )}
      {faction === "neutral" && (
        <>
          <path
            d="M8 1.5 13.6 4.75v6.5L8 14.5 2.4 11.25v-6.5z"
            fill="currentColor"
          />
          <circle cx={8} cy={8} r={2.2} fill="#1a232d" />
        </>
      )}
    </svg>
  );
}
