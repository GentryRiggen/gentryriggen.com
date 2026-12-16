"use client";

import { useMemo } from "react";
import { useStore } from "zustand";
import {
  centsLost,
  countsMoney,
  dealWords,
  dollarsText,
  isBigFinish,
  peopleSafe,
} from "@/lib/shipwreck/leaky/moneyLost";
import { DOLLAR_PEOPLE, dollarPeoplePlan } from "@/lib/shipwreck/leaky/people";
import { stageSpec, type PlaybackStore } from "@/lib/shipwreck/playback";
import { PANEL } from "./styles";

interface MoneyLostProps {
  store: PlaybackStore;
}

/**
 * The "Money lost" counter (the $1 Yacht's R6): from $0.00 to a grand total
 * of $1.00 with the water aboard, and beside it how many of the five are
 * safe. Only in her own story; nothing for any other ship, for her in
 * another's story, or in ram mode.
 */
export default function MoneyLost({ store }: MoneyLostProps) {
  const isCounting = useStore(
    store,
    (s) => countsMoney(stageSpec(s)) && s.ram === null
  );
  if (!isCounting) return null;
  return <Counter store={store} />;
}

/** Her people's plan, once the run is worked out to its end. */
function usePlan(store: PlaybackStore) {
  const track = useStore(store, (s) => s.track);
  const done = useStore(store, (s) => s.done);
  const plan = useMemo(
    () =>
      done
        ? dollarPeoplePlan(track, { id: "winterhaven", cause: "leaky" })
        : null,
    [track, done]
  );
  return { plan, done };
}

function Counter({ store }: MoneyLostProps) {
  const { plan, done } = usePlan(store);
  // Both change a hundred times a run at most, never per frame.
  const cents = useStore(store, (s) => centsLost(s.track, s.t));
  const words = useStore(store, (s) => peopleSafe(plan, s.t, done).words);
  const safe = useStore(store, (s) => peopleSafe(plan, s.t, done).safe);
  const isGone = cents >= 100;
  return (
    // No taller than the clock it stands beside, and one slim row under the
    // clock on an upright phone: the captions start right under them.
    <div
      data-testid="shipwreck-money-lost"
      className={`${PANEL} pointer-events-none inline-flex w-max max-w-[calc(100vw-7rem)] flex-col px-3 py-1.5 sm:w-56`}
    >
      <span className="flex flex-wrap items-center justify-between gap-x-2.5 whitespace-nowrap">
        <span className="text-xs font-bold uppercase tracking-wide text-lime-300 dark:text-lime-300">
          Money lost
        </span>
        <span className="text-xs font-semibold text-slate-300 max-sm:hidden dark:text-slate-300">
          {dealWords(cents)}
        </span>
        <span className="hidden w-full sm:block" />
        <span
          data-testid="shipwreck-money-total"
          className={`origin-left text-xl font-black tabular-nums leading-tight sm:text-3xl ${
            isGone
              ? "text-amber-300 motion-safe:animate-[shipwreck-dollar-pop_600ms_ease-out] dark:text-amber-300"
              : "text-white dark:text-white"
          }`}
        >
          {dollarsText(cents)}
        </span>
        <span className="flex flex-col items-end gap-0.5">
          <span
            data-testid="shipwreck-people-safe"
            className="text-sm font-bold leading-tight text-white dark:text-white"
          >
            {words}
          </span>
          <FiveHeads safe={safe} />
        </span>
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 6"
        preserveAspectRatio="none"
        className="my-0.5 h-1.5 w-full rounded-full bg-white/15 dark:bg-white/15"
      >
        <rect
          width={cents}
          height={6}
          className={
            isGone
              ? "fill-amber-300 dark:fill-amber-300"
              : "fill-lime-400 dark:fill-lime-400"
          }
        />
      </svg>
      {/* One line for a screen reader, at the end: the captions tell the
          rest, and a count read out a hundred times helps nobody. */}
      <span role="status" className="sr-only">
        {isGone
          ? `Money lost: ${dollarsText(cents)}, all of it. All five are safe.`
          : ""}
      </span>
    </div>
  );
}

/** Five little faceless heads, each green once that many are safe. */
function FiveHeads({ safe }: { safe: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 50 14"
      className="h-3.5 w-12 max-sm:hidden"
    >
      {Array.from({ length: DOLLAR_PEOPLE }, (_, i) => (
        <g
          key={i}
          className={
            i < safe
              ? "fill-lime-400 dark:fill-lime-400"
              : "fill-white/30 dark:fill-white/30"
          }
        >
          <circle cx={5 + i * 10} cy={4} r={3} />
          <path d={`M${1 + i * 10} 14v-2a4 4 0 0 1 8 0v2z`} />
        </g>
      ))}
    </svg>
  );
}

/** Where each bank note flutters to, as classes (no inline styles). */
const NOTES = [
  "left-[6%] top-[30%] -rotate-12 motion-safe:[animation-delay:0ms]",
  "right-[4%] top-[24%] rotate-12 motion-safe:[animation-delay:120ms]",
  "left-[16%] top-[78%] rotate-6 motion-safe:[animation-delay:240ms]",
  "right-[14%] top-[80%] -rotate-6 motion-safe:[animation-delay:60ms]",
] as const;

/**
 * The big silly finish as the last cent goes: a grand total of one dollar.
 * It follows the shown time, so a replay gets it again; it stands still
 * with reduced motion, lets every touch through, and keeps to the middle of
 * the screen, clear of the caption over it and the bar under it.
 */
export function MoneyFinish({ store }: MoneyLostProps) {
  const isUp = useStore(
    store,
    (s) =>
      countsMoney(stageSpec(s)) && s.ram === null && isBigFinish(s.track, s.t)
  );
  if (!isUp) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="shipwreck-money-finish"
      className="pointer-events-none absolute left-1/2 top-[57%] w-[min(22rem,calc(100%-11rem))] -translate-x-1/2 -translate-y-1/2 sm:top-[46%] sm:w-96 short:top-[62%]"
    >
      <div className="relative flex flex-col items-center py-6 motion-safe:animate-[shipwreck-dollar-pop_700ms_cubic-bezier(0.2,1.4,0.4,1)]">
        {NOTES.map((at) => (
          <BankNote key={at} className={`absolute ${at}`} />
        ))}
        <span className="relative rounded-full bg-slate-950/80 px-4 py-1 text-lg font-extrabold uppercase tracking-widest text-lime-300 dark:bg-slate-950/80 dark:text-lime-300">
          Grand total
        </span>
        <span className="relative -rotate-3 text-7xl font-black tabular-nums text-amber-300 text-shadow-lg text-shadow-black/80 sm:text-9xl short:text-7xl dark:text-amber-300">
          $1.00
        </span>
      </div>
    </div>
  );
}

/** A toy bank note: a 1 in a ring, nobody's portrait. */
function BankNote({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 60 28"
      className={`h-8 w-[4.3rem] drop-shadow-md motion-safe:animate-[shipwreck-dollar-flutter_1600ms_ease-in-out_infinite_alternate] ${className}`}
    >
      <rect
        x="1"
        y="1"
        width="58"
        height="26"
        rx="3"
        className="fill-emerald-600 stroke-emerald-200 dark:fill-emerald-600 dark:stroke-emerald-200"
        strokeWidth="2"
      />
      <circle
        cx="30"
        cy="14"
        r="8"
        className="fill-emerald-200 dark:fill-emerald-200"
      />
      <path
        d="M27.5 10.8 30.6 9v10"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-emerald-800 dark:stroke-emerald-800"
      />
    </svg>
  );
}
