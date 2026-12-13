import { COMMANDER_VOICES } from "@/lib/hardpoint/run/commanderLines";
import type { Commander } from "@/lib/hardpoint/run/commanders";
import { MODULES } from "@/lib/hardpoint/run/modules";
import { DISPLAY } from "../styles";
import type { Bubble } from "./useChatter";

interface SpeechBubbleProps {
  commander: Commander;
  bubble: Bubble;
}

/**
 * What the commander just said, hanging from their chip. Never takes a tap
 * (pointer-events-none): the board underneath still plays.
 */
export default function SpeechBubble({ commander, bubble }: SpeechBubbleProps) {
  const isCard = bubble.kind === "card";
  return (
    <div
      role="status"
      data-testid="hp-speech"
      data-kind={bubble.kind}
      className="hp-pop pointer-events-none absolute top-[4.6rem] left-1 z-40 max-w-[85%] origin-top-left"
    >
      <span
        aria-hidden="true"
        className="absolute -top-1.5 left-5 block size-3 rotate-45 border-t-2 border-l-2 border-[#fca5a5] bg-[#fff7ed]"
      />
      <div className="rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-3 py-2 text-[#1a2028] shadow-[0_8px_24px_rgba(0,0,0,.55)]">
        {isCard && (
          <>
            <p
              className={`${DISPLAY} text-sm leading-tight font-bold text-[#991b1b] uppercase`}
            >
              {commander.name}
            </p>
            <p className="text-xs leading-tight text-[#1a2028]/70">
              {commander.isElite ? "Elite · " : ""}
              {commander.title} · {COMMANDER_VOICES[commander.id].personality}
            </p>
            <p className="mt-1 text-xs leading-snug text-[#1a2028]/80 italic">
              “{commander.taunt}”
            </p>
            {commander.modules.map((id) => (
              <p
                key={id}
                data-testid="hp-speech-module"
                className="mt-1 text-xs leading-snug text-[#1a2028]/85"
              >
                <span
                  className={`${DISPLAY} font-bold text-[#991b1b] uppercase`}
                >
                  {MODULES[id].name}:
                </span>{" "}
                {MODULES[id].effect}
              </p>
            ))}
          </>
        )}
        <p
          className={`${DISPLAY} text-[15px] leading-snug font-bold ${isCard ? "mt-1" : ""}`}
        >
          {bubble.text}
        </p>
      </div>
    </div>
  );
}
