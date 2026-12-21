import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import FactionEmblem from "../faction/FactionEmblem";
import { DISPLAY } from "../styles";
import { Corners } from "./Reticle";
import type { Preview } from "./targeting";

/**
 * What an aimed shot or order would do, as one colour: a kill in the
 * damaged-hull red, a repair in purple, anything else in white.
 */
export type LockTone = "kill" | "heal" | "hit" | "info";

export function lockTone(preview: Preview): LockTone {
  if (preview.wrecks === "yes") return "kill";
  if (preview.tone === "heal") return "heal";
  if (preview.hit !== undefined) return "hit";
  return preview.tone === "info" ? "info" : "hit";
}

/** The hull it would be left with, or null when the preview changes none. */
export function hullAfter(
  preview: Preview,
  hull: number,
  max?: number
): number | null {
  if (preview.wrecks === "yes") return 0;
  if (preview.hit !== undefined) return Math.max(0, hull - preview.hit);
  if (preview.heal !== undefined) {
    const healed = hull + preview.heal;
    return max === undefined ? healed : Math.min(max, healed);
  }
  return null;
}

/** The hull number afterwards: red for a hit, purple for a repair. */
export const AFTER_TEXT: Record<LockTone, string> = {
  kill: "text-[#ff5a4e]",
  heal: "text-[#9b7bff]",
  hit: "text-[#ff5a4e]",
  info: "text-white",
};

export const LOCK_BORDER: Record<LockTone, string> = {
  kill: "border-[#ff5a4e]",
  heal: "border-[#9b7bff]",
  hit: "border-white",
  info: "border-white",
};

const PILL: Record<LockTone, string> = {
  kill: "bg-[#ff5a4e] text-black",
  heal: "bg-[#9b7bff] text-black",
  hit: "bg-white text-black",
  info: "bg-white text-black",
};

interface LockOnProps {
  preview: Preview;
  /** The target's hull as you see it; null when it's face-down. */
  hull: number | null;
  /** Its full hull, so a repair stops there. */
  maxHull?: number;
}

/**
 * A target locked on (0.78.0): four steady corners round it, in the reticle's
 * language, and the outcome on its hull ("3 → 2"), so the card stays
 * readable. A kill reads Wrecked in red, a repair in purple. A face-down
 * card gets the damage alone. The corners snap in once; nothing loops.
 */
export default function LockOn({ preview, hull, maxHull }: LockOnProps) {
  const tone = lockTone(preview);
  const after = hull === null ? null : hullAfter(preview, hull, maxHull);
  const isNumber = preview.hit !== undefined || preview.heal !== undefined;
  const headline =
    tone === "kill"
      ? "Wrecked"
      : preview.wrecks === "maybe"
        ? "May wreck"
        : isNumber
          ? null
          : preview.main;
  const amount =
    preview.hit !== undefined
      ? `-${preview.hit}`
      : preview.heal !== undefined
        ? `+${preview.heal}`
        : null;
  // Dug In took some of the hit off: its shield, so "2 → 1" has a reason.
  const shield = preview.dugIn ? (
    <span
      data-testid="hp-lock-dug-in"
      className="flex shrink-0 items-center self-center"
    >
      <FactionEmblem
        faction={preview.dugIn}
        className="size-3.5 sm:size-[18px]"
      />
      <span className="sr-only">
        {` ${FACTIONS[preview.dugIn].traitName}: `}
      </span>
    </span>
  ) : null;
  return (
    <span
      data-testid="hp-lock"
      data-lock={tone}
      className="pointer-events-none absolute inset-0 z-20"
    >
      <Corners
        size="lock"
        className={`hp-lock -inset-[3px] drop-shadow-[0_0_1.5px_#000] ${LOCK_BORDER[tone]}`}
      />
      {(headline || preview.back) && (
        <span className="hp-pop absolute inset-x-1 top-1/2 flex -translate-y-1/2 flex-col items-center gap-0.5 [@media(max-height:700px)]:top-[44%] [@media(max-height:700px)]:gap-px">
          {headline && (
            <span
              className={`${DISPLAY} rounded-[4px] px-1.5 py-[3px] text-[15px] leading-none font-bold whitespace-nowrap [@media(max-height:700px)]:py-[2px] [@media(max-height:700px)]:text-[13px] sm:text-xl ${
                preview.wrecks === "maybe"
                  ? "border border-[#ff5a4e] bg-[#0a1017]/90 text-[#ff5a4e]"
                  : PILL[tone]
              }`}
            >
              {headline}
            </span>
          )}
          {preview.back && (
            <span
              className={`max-w-full rounded-[3px] bg-[#0a1017]/90 px-1 text-center text-[11px] leading-tight font-semibold [@media(max-height:700px)]:text-[10px] sm:text-[13px] ${
                preview.isRisky ? "text-[#ff8a80]" : "text-[#d5dce5]"
              }`}
            >
              {preview.back}
            </span>
          )}
        </span>
      )}
      {after !== null && hull !== null ? (
        <span
          data-testid="hp-lock-hull"
          className={`${DISPLAY} hp-pop absolute right-1 bottom-1 flex items-baseline gap-[3px] rounded-[4px] bg-[#0a1017]/90 px-1.5 pt-1 pb-[3px] leading-[0.8] font-bold whitespace-nowrap sm:right-1.5 sm:bottom-1.5`}
        >
          {shield}
          <span className="text-[15px] text-[#a9b4c2] sm:text-xl">{hull}</span>
          <span className="text-[13px] text-[#a9b4c2] sm:text-lg">→</span>
          <span
            className={`text-[24px] [@media(max-height:700px)]:text-[21px] sm:text-[32px] ${AFTER_TEXT[tone]}`}
          >
            {after}
          </span>
        </span>
      ) : (
        amount !== null && (
          <span
            data-testid="hp-lock-hull"
            className={`${DISPLAY} hp-pop absolute right-1 bottom-1 flex items-center gap-1 sm:right-1.5 sm:bottom-1.5`}
          >
            {shield && (
              <span className="rounded-[4px] bg-[#0a1017]/90 p-[3px]">
                {shield}
              </span>
            )}
            <span
              className={`rounded-[4px] px-1.5 py-[3px] text-[18px] leading-none font-bold [@media(max-height:700px)]:text-[15px] sm:text-2xl ${PILL[tone]}`}
            >
              {amount}
            </span>
          </span>
        )
      )}
    </span>
  );
}
