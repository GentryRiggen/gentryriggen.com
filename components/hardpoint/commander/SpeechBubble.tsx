import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { COMMANDER_VOICES } from "@/lib/hardpoint/commander/commanderLines";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import FactionBadge from "../faction/FactionBadge";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";
import { followVoice } from "./followVoice";
import SpokenText from "./SpokenText";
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
 * tapping the chip) hangs over the board. A spoken line is all there from
 * the start, dim, and lights up as it is said (0.58.0). Never takes a tap
 * (pointer-events-none): the board underneath still plays.
 */
export default function SpeechBubble({
  commander,
  bubble,
  position = "top-[4.75rem]",
}: SpeechBubbleProps) {
  const isCard = bubble.kind === "card";
  const isReduced = usePrefersReducedMotion();
  const { text, voice } = bubble;
  const [said, setSaid] = useState(0);
  useEffect(() => {
    if (!voice) return;
    const showAll = () => setSaid(text.length);
    return followVoice(voice, text, {
      onLetters: setSaid,
      onEnd: showAll,
      onSilence: showAll,
    });
  }, [text, voice]);
  return (
    <div
      role="status"
      data-testid="hp-speech"
      data-kind={bubble.kind}
      className={`hp-pop pointer-events-none absolute ${position} left-1 z-40 origin-top-left ${
        isCard ? "max-w-[85%]" : "max-w-[min(22rem,calc(100%-0.5rem))]"
      }`}
    >
      <div
        className={`rounded-[6px] border bg-[#0a1017]/75 text-white ${factionStyle(commander.faction).border} ${
          isCard ? "flex flex-col gap-1.5 p-3" : "px-2.5 py-1"
        }`}
      >
        {isCard && (
          <>
            <p className={`${DISPLAY} text-2xl leading-none font-bold`}>
              {commander.name}
            </p>
            <p className="text-xs leading-tight text-[#a9b4c2]">
              {commander.title} · {COMMANDER_VOICES[commander.id].personality}
            </p>
            <p
              data-testid="hp-speech-faction"
              className="flex flex-wrap items-center gap-2 text-xs text-[#a9b4c2]"
            >
              <FactionBadge faction={commander.faction} size="small" isFull />
              {FACTIONS[commander.faction].traitName}
            </p>
            <p className="text-[13px] leading-snug">“{commander.taunt}”</p>
          </>
        )}
        <p
          data-testid="hp-speech-text"
          className={`${DISPLAY} font-semibold ${
            isCard
              ? "text-lg leading-tight"
              : "line-clamp-2 text-base leading-4 text-pretty"
          }`}
        >
          <SpokenText
            text={text}
            shown={voice && !isReduced ? said : text.length}
            isDim
          />
        </p>
      </div>
    </div>
  );
}
