import { OVERDRIVES } from "@/lib/hardpoint/battle/overdrive";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { NEON_FILL } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

/**
 * - closed: ready, not picked up.
 * - read: picked up, its rule in the info line, nothing to use (their
 *   turn, or nothing for it to do).
 * - aim: picked up, its targets lit (Hammerfall): tap one.
 * - confirm: picked up, one more tap here uses it (no target).
 */
export type OverdriveButtonState = "closed" | "read" | "aim" | "confirm";

/**
 * A second tap closer than this to the first is a double tap, not a
 * choice: it is ignored, so a quick double tap never uses it.
 */
export const CONFIRM_GUARD_MS = 400;

interface OverdriveButtonProps {
  faction: FactionId;
  state: OverdriveButtonState;
  isBig: boolean;
  onTap: () => void;
}

const CAPTION: Record<OverdriveButtonState, string> = {
  closed: "Overdrive",
  read: "Overdrive",
  aim: "Tap a lane",
  confirm: "Tap to confirm",
};

/**
 * Your Overdrive while it is ready (0.65.4): its own button, stacked on End
 * turn, so it sits where your eyes already are. Flat neon with black words
 * while closed, white once picked up; it never pulses or glows. One tap
 * reads it; a move with no target then reads "Use <name>" and goes on the
 * next tap.
 */
export default function OverdriveButton({
  faction,
  state,
  isBig,
  onTap,
}: OverdriveButtonProps) {
  const { name } = OVERDRIVES[faction];
  const isOpen = state !== "closed";
  const main = state === "confirm" ? `Use ${name}` : name;
  const words: Record<OverdriveButtonState, string> = {
    closed: `Overdrive: ${name}, ready`,
    read: `Overdrive: ${name}, open`,
    aim: `Overdrive: ${name}, open. Tap a lane`,
    confirm: `Use ${name}`,
  };
  return (
    <button
      type="button"
      data-testid="hp-overdrive"
      data-state={state}
      aria-pressed={isOpen}
      aria-label={words[state]}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`${DISPLAY} flex shrink-0 touch-manipulation flex-col items-center justify-center rounded-[4px] leading-none font-bold whitespace-nowrap text-black transition-opacity active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1118] ${
        isBig ? "h-14 w-44 gap-1" : "h-11 w-[6.5rem] gap-0.5"
      } ${isOpen ? "bg-white" : NEON_FILL}`}
    >
      <span
        className={`font-semibold tracking-[.06em] uppercase ${
          isBig ? "text-[13px]" : "text-[10px]"
        }`}
      >
        {CAPTION[state]}
      </span>
      <span
        className={`max-w-full truncate px-1 ${isBig ? "text-[26px]" : "text-[19px]"}`}
      >
        {main}
      </span>
    </button>
  );
}
