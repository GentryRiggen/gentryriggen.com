"use client";

import { useStore } from "zustand";
import { stageSpec, type PlaybackStore } from "@/lib/shipwreck/playback";
import { DUCKS_SPILLED, TOYS_PER_BOX } from "@/lib/shipwreck/toys/cargo";
import { spillOf, type Spill } from "@/lib/shipwreck/toys/spill";
import { toyNumber } from "@/lib/shipwreck/toys/words";
import { FOCUS, PANEL } from "./styles";

/** The counter races for this long after the box bursts (shown s). */
export const COUNT_S = 26;
/** Her buttons come up this long after the boxes go: she is steady again. */
const BUTTONS_AFTER_S = 26;

/** Toy pieces in the sea at shown time t, with `sent` more waves sent. */
export function toysInTheSea(
  spill: Spill | null,
  t: number,
  sent: number
): number {
  if (!spill) return 0;
  const u = Math.min(1, Math.max(0, (t - spill.burstT) / COUNT_S));
  return Math.floor(TOYS_PER_BOX * (sent + (1 - (1 - u) ** 2.2)));
}

interface ToyProps {
  store: PlaybackStore;
}

/** The run's spill once it is on screen, or null. */
function useSpill(store: PlaybackStore, afterS: number): Spill | null {
  return useStore(store, (s) => {
    const spill = s.preview ? null : spillOf(s.track, stageSpec(s));
    return spill && (s.toys.sent > 0 || s.t >= spill.t + afterS) ? spill : null;
  });
}

/**
 * The "Toys overboard" counter: racing to 4,756,940 as the Tokio Express's
 * box pours out, and on past it with every wave the player sends.
 */
export default function ToyCounter({ store }: ToyProps) {
  const spill = useSpill(store, 3.4);
  // A tenth of a second at a time: it whirrs, and never per frame.
  const tenth = useStore(store, (s) =>
    spill ? Math.min(Math.floor(s.t * 10), 1200) : 0
  );
  const { sent, ducks } = useStore(store, (s) => s.toys);
  if (!spill) return null;
  const n = toysInTheSea(spill, tenth / 10, sent);
  return (
    <div
      data-testid="shipwreck-toy-counter"
      data-toys={n}
      className={`${PANEL} pointer-events-none inline-flex min-w-40 flex-col px-3 py-1.5 sm:w-max`}
    >
      <span className="whitespace-nowrap text-xs font-bold uppercase tracking-wide text-amber-300 sm:text-sm dark:text-amber-300">
        Toys overboard
      </span>
      <span className="text-2xl font-black tabular-nums leading-tight text-white sm:text-3xl dark:text-white">
        {toyNumber(n)}
      </span>
      <span className="text-xs text-slate-300 sm:whitespace-nowrap sm:text-sm dark:text-slate-300">
        {ducks
          ? `+ ${toyNumber(DUCKS_SPILLED)} ducks (pretend)`
          : sent > 0
            ? `${sent + 1} waves (just for fun)`
            : "Toys drawn GIANT!"}
      </span>
    </div>
  );
}

const PILL = `pointer-events-auto inline-flex min-h-12 shrink-0 touch-manipulation items-center gap-2 rounded-full border px-4 text-base font-bold shadow-lg shadow-black/40 active:scale-95 sm:text-lg ${FOCUS}`;

/** "Send another wave!" and "Ducks too!", once she is steady again. */
export function ToyButtons({ store }: ToyProps) {
  const spill = useSpill(store, BUTTONS_AFTER_S);
  const isPast = useStore(
    store,
    (s) => !!spill && s.t >= spill.t + BUTTONS_AFTER_S
  );
  // (Another ship's story has no wave to send again.)
  const isWave = useStore(store, (s) => stageSpec(s).cause === "wave");
  const ducks = useStore(store, (s) => s.toys.ducks);
  if (!spill) return null;
  return (
    <div className="flex flex-col items-start gap-2 short:flex-row-reverse short:items-center">
      {ducks && (
        <p
          data-testid="shipwreck-duck-note"
          className={`${PANEL} max-w-60 px-3 py-2 text-sm leading-snug`}
        >
          Pretend! The ducks fell off a different ship, in the Pacific, in 1992.
          And no real duck is as big as a house!
        </p>
      )}
      <button
        type="button"
        aria-pressed={ducks}
        data-testid="shipwreck-ducks"
        onClick={() => store.getState().setToyDucks(!ducks)}
        className={`${PILL} ${
          ducks
            ? "border-amber-100 bg-amber-300 text-slate-950 dark:bg-amber-300 dark:text-slate-950"
            : "border-white/20 bg-slate-950/75 text-amber-200 dark:bg-slate-950/75 dark:text-amber-200"
        }`}
      >
        {ducks ? "Ducks are out!" : "Ducks too!"}
      </button>
      {isWave && isPast && (
        <button
          type="button"
          data-testid="shipwreck-send-wave"
          onClick={() => store.getState().sendToyWave()}
          className={`${PILL} border-sky-200 bg-sky-500 text-white hover:bg-sky-400 dark:bg-sky-500 dark:text-white`}
        >
          Send another wave!
        </button>
      )}
    </div>
  );
}
