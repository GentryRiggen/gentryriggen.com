import { describeSave } from "@/lib/hardpoint/account/decide";
import { hardpointNow } from "@/lib/hardpoint/seasons/clock";
import {
  BACKDROP,
  FOCUS,
  HEADING,
  MUTED,
  SHEET,
  TEXT_BUTTON,
} from "../menu/look";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import type { Conflict } from "./accountStore";

interface ConflictCardProps {
  conflict: Conflict;
  /** The last pick couldn't be carried out. */
  isStuck: boolean;
  onPick: (pick: "mine" | "theirs") => void;
  onLater: () => void;
}

/** "December 16, 9:41 AM", in the player's own words for dates. */
function when(at: number): string {
  return new Date(at).toLocaleString(undefined, {
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * The game here and the game online both moved on (0.53.0): the player says
 * which one goes on. Two equal buttons; neither is the game's advice.
 */
export default function ConflictCard({
  conflict,
  isStuck,
  onPick,
  onLater,
}: ConflictCardProps) {
  const now = hardpointNow();
  const { mine, theirs } = conflict;
  const choices = [
    {
      id: "mine" as const,
      where: "On this device",
      ...describeSave(mine.save, now),
    },
    {
      id: "theirs" as const,
      where: theirs.at ? `Online, ${when(theirs.at)}` : "Online",
      ...describeSave(theirs.save, now),
    },
  ];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-conflict-title"
      data-testid="hp-conflict"
      className={`${BACKDROP} items-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${SHEET} hp-rise my-auto w-full max-w-sm md:max-w-md md:p-8`}
      >
        <h2
          id="hp-conflict-title"
          className={`${HEADING} text-3xl md:text-4xl`}
        >
          Which game is yours?
        </h2>
        <p className={`mt-3 text-base leading-relaxed ${MUTED}`}>
          You have two different games. The one you pick carries on, on all your
          devices.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          {choices.map(({ id, where, title, line }) => (
            <button
              key={id}
              type="button"
              data-testid={`hp-conflict-${id}`}
              onClick={() => onPick(id)}
              className={`flex touch-manipulation flex-col gap-1 rounded-[2px] border border-[#3a414c] p-4 text-left active:bg-[#12151b] ${FOCUS}`}
            >
              <span className={`text-sm ${MUTED}`}>{where}</span>
              <span className={`${HEADING} text-3xl`}>{title}</span>
              <span className="text-sm text-[#c3cad4]">{line}</span>
            </button>
          ))}
        </div>
        {isStuck && (
          <p role="alert" className="mt-4 text-sm leading-snug text-[#ff5c86]">
            That didn&apos;t work, and nothing was changed. Check your
            connection and the space on this device, then try again.
          </p>
        )}
        <button
          type="button"
          data-testid="hp-conflict-later"
          onClick={onLater}
          className={`${TEXT_BUTTON} mt-3 min-h-11 w-full text-base`}
        >
          Decide later
        </button>
      </div>
    </div>
  );
}
