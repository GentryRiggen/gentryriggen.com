import { COMMANDER_VOICES } from "@/lib/hardpoint/commander/commanderLines";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import FactionBadge from "../faction/FactionBadge";
import { DISPLAY } from "../styles";
import type { Bubble } from "./useChatter";

interface SpeechBubbleProps {
  commander: Commander;
  bubble: Bubble;
  /**
   * Where it hangs: a line sits in its own lane above the board (0.18.1),
   * so it never hides a card; their card, opened on purpose, hangs over
   * the board under the top bar.
   */
  position?: string;
}

/**
 * What the commander just said, hanging below their chip under the top
 * bar, so both Walkers' hull and the deck counts stay readable (until
 * 0.13.2 a line sat over the top bar and hid their Walker). A line is at
 * most two lines and sits in a lane of its own above the board (until
 * 0.18.1 it covered the top of their back row); their card (opened by
 * tapping the chip) hangs over the board. Never takes a tap
 * (pointer-events-none): the board underneath still plays.
 */
export default function SpeechBubble({
  commander,
  bubble,
  position = "top-[4.6rem]",
}: SpeechBubbleProps) {
  const isCard = bubble.kind === "card";
  return (
    <div
      role="status"
      data-testid="hp-speech"
      data-kind={bubble.kind}
      className={`hp-pop pointer-events-none absolute ${position} left-1 z-40 origin-top-left ${
        isCard ? "max-w-[85%]" : "max-w-[min(22rem,calc(100%-0.5rem))]"
      }`}
    >
      <span
        aria-hidden="true"
        className="absolute -top-1.5 left-5 block size-3 rotate-45 border-t-2 border-l-2 border-[#fca5a5] bg-[#fff7ed]"
      />
      <div
        className={`rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] text-[#1a2028] shadow-[0_8px_24px_rgba(0,0,0,.55)] ${
          isCard ? "px-3 py-2" : "px-2.5 py-1"
        }`}
      >
        {isCard && (
          <>
            <p
              className={`${DISPLAY} text-sm leading-tight font-bold text-[#991b1b] uppercase`}
            >
              {commander.name}
            </p>
            <p className="text-xs leading-tight text-[#1a2028]/70">
              {commander.title} · {COMMANDER_VOICES[commander.id].personality}
            </p>
            <p className="mt-1 text-xs leading-snug text-[#1a2028]/80 italic">
              “{commander.taunt}”
            </p>
            <p
              data-testid="hp-speech-faction"
              className="mt-1 flex flex-wrap items-center gap-1 text-xs font-bold text-[#1a2028]/80"
            >
              <FactionBadge faction={commander.faction} size="small" isFull />
              {FACTIONS[commander.faction].traitName}
            </p>
          </>
        )}
        <p
          data-testid="hp-speech-text"
          className={`${DISPLAY} font-bold ${
            isCard
              ? "mt-1 text-[15px] leading-snug"
              : "line-clamp-2 text-[13px] leading-4 text-pretty"
          }`}
        >
          {bubble.text}
        </p>
      </div>
    </div>
  );
}
