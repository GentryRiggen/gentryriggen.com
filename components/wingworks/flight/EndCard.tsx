"use client";

import { useEffect, useRef } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Job } from "@/lib/wingworks/jobs/jobs";
import type { VerdictKind } from "@/lib/wingworks/sim/verdict";
import Icon, { VERDICT_LOOK, type IconName } from "../look/icons";
import { GLASS, GLASS_BUTTON } from "../look/palette";
import DeliveryCard from "./DeliveryCard";
import { isDeliveryEnding, type Ending } from "./track";

interface EndCardProps {
  ending: Ending;
  /** Why it can't lift off (the hangar's verdict), for the stuck card. */
  verdict: VerdictKind | null;
  onHangar: () => void;
  onFlyAgain: () => void;
  onTakeOff: () => void;
  /** A delivery's job: its end shows the delivery result. */
  job?: Job | null;
  /** Which of the job's twists held. */
  held?: readonly [boolean, boolean];
  reducedMotion?: boolean;
  /** The delivery card's Board button. */
  onBoard?: () => void;
}

const PRIMARY =
  "flex h-14 min-w-36 items-center justify-center gap-2.5 rounded-2xl bg-[#ff7a3d] px-6 text-lg font-semibold tracking-tight text-white shadow-[0_10px_28px_rgba(255,122,61,0.42)] transition hover:bg-[#ff8a52] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const SECONDARY = `${GLASS_BUTTON} flex h-14 min-w-36 items-center justify-center gap-2 rounded-2xl px-5 text-lg font-semibold tracking-tight text-slate-700`;

function look(
  ending: Exclude<Ending, { kind: "delivered" | "broken" | "lost" }>,
  verdict: VerdictKind | null
): { icon: IconName; title: string; tint: string; note?: string } {
  if (ending.kind === "landed")
    return { icon: "landed", title: "Landed", tint: "bg-[#2f7fd8]" };
  if (ending.kind === "stuck" && ending.flew)
    return { icon: "landed", title: "Stopped", tint: "bg-[#5aa83f]" };
  if (ending.kind === "stuck") {
    const v = verdict && verdict !== "ready" ? VERDICT_LOOK[verdict] : null;
    return {
      icon: v?.icon ?? "wings",
      title: "Can't lift off",
      tint: "bg-[#ff9a3d]",
      note: v?.caption,
    };
  }
  if (ending.cause === "water")
    return { icon: "splash", title: "Splashdown", tint: "bg-[#2f9fd0]" };
  return { icon: "crash", title: "Crashed", tint: "bg-[#ff7a3d]" };
}

/** A plane that never left the ground can only go back to the hangar. */
function hangarOnly(ending: Ending): boolean {
  return ending.kind === "stuck" && !ending.flew;
}

/**
 * A landing on a runway or the sea can take off again; one in a field
 * (under a parachute) flies again from the start instead, as most planes
 * would only stick in the grass, and so does one with nothing left to push
 * it off (an empty tank on the sea, its boosters gone).
 */
function canTakeOff(ending: Ending): boolean {
  return (
    ending.kind === "landed" && ending.where !== "field" && !ending.stranded
  );
}

/**
 * How the flight ended, on frosted glass over the scene: a crash offers
 * Fly again and the hangar; a plane that can't lift off shows why and
 * offers the hangar; one that stopped after flying may fly again; a
 * landing on a runway or the sea offers Take off again. A delivery that
 * reached its runway shows its result and stars instead (DeliveryCard).
 */

export default function EndCard({
  ending,
  verdict,
  onHangar,
  onFlyAgain,
  onTakeOff,
  job = null,
  held = [false, false],
  reducedMotion = false,
  onBoard,
}: EndCardProps) {
  if (isDeliveryEnding(ending) && job)
    return (
      <DeliveryCard
        job={job}
        result={ending.kind}
        held={held}
        reducedMotion={reducedMotion}
        onBoard={onBoard}
        onFlyAgain={onFlyAgain}
        onHangar={onHangar}
      />
    );
  return (
    <FlightEndCard
      ending={ending}
      verdict={verdict}
      onHangar={onHangar}
      onFlyAgain={onFlyAgain}
      onTakeOff={onTakeOff}
    />
  );
}

/** A free flight's end (and a delivery's landing anywhere else). */
function FlightEndCard({
  ending: anyEnding,
  verdict,
  onHangar,
  onFlyAgain,
  onTakeOff,
}: Pick<
  EndCardProps,
  "ending" | "verdict" | "onHangar" | "onFlyAgain" | "onTakeOff"
>) {
  // A delivery's end with no job to show reads as a landing.
  const ending: Exclude<Ending, { kind: "delivered" | "broken" | "lost" }> =
    isDeliveryEnding(anyEnding)
      ? { kind: "landed", where: "runway", stranded: true }
      : anyEnding;
  const l = look(ending, verdict);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, [ending.kind]);
  const hangar = (
    <button
      type="button"
      onClick={onHangar}
      className={SECONDARY}
      ref={hangarOnly(ending) ? first : undefined}
    >
      <Icon name="back" className="size-5" weight={2.2} />
      Hangar
    </button>
  );
  return (
    <div
      data-testid="flight-end"
      data-ending={ending.kind}
      className={`absolute inset-0 z-30 bg-slate-900/10 ${SAFE_INSETS}`}
    >
      <div className="flex h-full items-end justify-center pb-[8vh]">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="flight-end-title"
          className={`${GLASS} mx-4 flex w-[min(92vw,26rem)] ww-card-in flex-col items-center gap-5 rounded-[28px] px-6 pt-7 pb-6`}
        >
          <span
            className={`grid size-16 place-items-center rounded-full text-white shadow-[0_8px_20px_rgba(20,40,70,0.18)] ${l.tint}`}
          >
            <Icon name={l.icon} className="size-9" weight={1.9} />
          </span>
          <div className="flex flex-col items-center gap-1">
            <h2
              id="flight-end-title"
              className="text-2xl font-semibold tracking-tight text-slate-800"
            >
              {l.title}
            </h2>
            {l.note && (
              <p className="text-[15px] font-medium text-slate-500">{l.note}</p>
            )}
          </div>
          <div className="flex w-full flex-wrap items-center justify-center gap-3">
            {hangarOnly(ending) ? (
              hangar
            ) : (
              <>
                {hangar}
                <button
                  ref={first}
                  type="button"
                  onClick={canTakeOff(ending) ? onTakeOff : onFlyAgain}
                  className={PRIMARY}
                >
                  <Icon
                    name={canTakeOff(ending) ? "fly" : "again"}
                    className="size-6"
                    weight={2.2}
                  />
                  {canTakeOff(ending) ? "Take off" : "Fly again"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
