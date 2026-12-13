import { COMMANDER_VOICES } from "@/lib/hardpoint/commander/commanderLines";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import { doctrinesOf } from "@/lib/hardpoint/deck/rules";
import DoctrineChip from "../deck/DoctrineChip";
import { DISPLAY } from "../styles";
import type { Bubble } from "./useChatter";

interface SpeechBubbleProps {
  commander: Commander;
  bubble: Bubble;
}

/**
 * What the commander just said. A line sits beside their chip, over the
 * top bar, so it never hides a slot; their card (opened by tapping the
 * chip) hangs below it. Never takes a tap (pointer-events-none): the board
 * underneath still plays.
 */
export default function SpeechBubble({ commander, bubble }: SpeechBubbleProps) {
  const isCard = bubble.kind === "card";
  return (
    <div
      role="status"
      data-testid="hp-speech"
      data-kind={bubble.kind}
      className={`hp-pop pointer-events-none absolute z-40 ${
        isCard
          ? "top-[4.6rem] left-1 max-w-[85%] origin-top-left"
          : "top-0 left-[4.4rem] flex min-h-16 max-w-[calc(100%-7.75rem)] origin-left items-center"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute block size-3 rotate-45 border-[#fca5a5] bg-[#fff7ed] ${
          isCard
            ? "-top-1.5 left-5 border-t-2 border-l-2"
            : "top-1/2 -left-1.5 -mt-1.5 border-b-2 border-l-2"
        }`}
      />
      <div
        className={`rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] text-[#1a2028] shadow-[0_8px_24px_rgba(0,0,0,.55)] ${
          isCard ? "px-3 py-2" : "px-2.5 py-1.5"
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
              data-testid="hp-speech-doctrines"
              className="mt-1 flex flex-wrap gap-1"
            >
              {doctrinesOf(commander.deck).map((d) => (
                <DoctrineChip key={d} doctrine={d} size="small" />
              ))}
            </p>
          </>
        )}
        <p
          className={`${DISPLAY} font-bold ${
            isCard ? "mt-1 text-[15px] leading-snug" : "text-sm leading-tight"
          }`}
        >
          {bubble.text}
        </p>
      </div>
    </div>
  );
}
