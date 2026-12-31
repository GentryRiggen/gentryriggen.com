import { CarFront, RotateCcw, Ship } from "lucide-react";
import type { Session } from "@/lib/tides-out/session";
import { ringOf } from "@/lib/tides-out/titanic/dock";
import { isMended } from "@/lib/tides-out/titanic/hunt";
import { PARTS, type PartId } from "@/lib/tides-out/titanic/parts";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { Push } from "../ui/kit";
import PartIcon from "./PartIcon";

export interface TitanicNow {
  tow: PartId | null;
  n: number;
  /** Close by the yard. */
  isNear: boolean;
  isMended: boolean;
  isAboard: boolean;
}

/** What the screen has to know of her, ten times a second. */
export function titanicNow(s: Session): TitanicNow | null {
  const { hunt: h, drive: d } = s;
  if (!h || s.run) return null;
  const ring = ringOf(h.dock);
  return {
    tow: h.tow?.id ?? null,
    n: h.on.length,
    isNear: Math.hypot(d.x - ring.x, d.z - ring.z) < 75,
    isMended: isMended(h),
    isAboard: h.isAboard,
  };
}

/** What is on the chain, and how many are home. */
export function TitanicChip({ now }: { now: TitanicNow }) {
  if (now.isAboard || (!now.tow && !(now.isNear && !now.isMended))) return null;
  return (
    <p
      data-testid="titanic-chip"
      aria-label={`${now.n} of ${PARTS} parts of the Titanic are home`}
      className="to-rise flex items-center gap-2 rounded-full border-4 border-[#12343b] bg-[#ffb52e] px-4 py-0.5 text-xl font-extrabold tabular-nums"
    >
      {now.tow ? (
        <PartIcon id={now.tow} className="size-7" />
      ) : (
        <Ship className="size-7" strokeWidth={2.75} aria-hidden="true" />
      )}
      {now.n}/{PARTS}
    </p>
  );
}

interface TitanicButtonsProps {
  now: TitanicNow;
  onBoard: () => void;
  onLeave: () => void;
  onAgain: () => void;
}
/** Only once she is whole: be her, be yourself again, or start over. */
export function TitanicButtons({
  now,
  onBoard,
  onLeave,
  onAgain,
}: TitanicButtonsProps) {
  if (!now.isAboard && !(now.isMended && now.isNear)) return null;
  return (
    <div
      className={`to-rise pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-start sm:justify-center ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mb-4 flex flex-col items-start gap-3 sm:items-center">
        {now.isAboard ? (
          <Push testId="titanic-leave" onClick={onLeave}>
            <CarFront
              className="size-7"
              strokeWidth={2.75}
              aria-hidden="true"
            />
            Back to my car
          </Push>
        ) : (
          <>
            <Push size="sm" testId="titanic-again" onClick={onAgain}>
              <RotateCcw
                className="size-6"
                strokeWidth={2.75}
                aria-hidden="true"
              />
              I&apos;d like another go
            </Push>
            <Push
              tone="gold"
              testId="titanic-board"
              onClick={onBoard}
              className="max-sm:!px-3 max-sm:!text-lg"
            >
              <Ship className="size-7" strokeWidth={2.75} aria-hidden="true" />
              Drive the Titanic!
            </Push>
          </>
        )}
      </div>
    </div>
  );
}
