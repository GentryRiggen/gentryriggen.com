"use client";

import { useState } from "react";
import { useStore } from "zustand";
import {
  CAR_MAKES,
  CARS_ABOARD,
  CARS_TOTAL,
  carsToasted,
  countsCars,
  type CarMake,
} from "@/lib/shipwreck/felicity/carsToasted";
import { felicity } from "@/lib/shipwreck/ships/felicity";
import { stageSpec, type PlaybackStore } from "@/lib/shipwreck/playback";
import { storyClockS } from "@/lib/shipwreck/ships/clockLapse";
import { FOCUS, PANEL } from "./styles";

const MAKE_NAME: Record<CarMake, string> = {
  audi: "Audi",
  porsche: "Porsche",
  vw: "Volkswagen",
  bentley: "Bentley",
  lamborghini: "Lamborghini",
  other: "Other cars",
};

/** How done they are, by the share toasted. */
export function donenessOf(total: number): string {
  const share = total / CARS_TOTAL;
  if (share <= 0) return "Still shiny";
  if (share < 0.12) return "Warming up";
  if (share < 0.35) return "Lightly toasted";
  if (share < 0.6) return "Golden brown";
  if (share < 0.85) return "Well done";
  if (share < 1) return "Extra crispy";
  return "Burnt to a crisp";
}

/** "$212 million" ("about $400 million" once they are all gone: the value
 *  is an estimate, $334 to $401 million). */
export function toastMoney(dollars: number, total: number): string {
  if (total >= CARS_TOTAL) return "about $400 million";
  return `$${Math.floor(dollars / 1e6)} million`;
}

interface CarsToastedProps {
  store: PlaybackStore;
  /** In the movie: no button, no list by make. */
  plain?: boolean;
}

/**
 * The "Cars toasted" counter (her R8): how many of the Felicity Ace's
 * 3,965 cars have burnt, their dollars, and the Lamborghinis called out
 * one by one; tap it for the count by make. Only in her own story with
 * the fire (`countsCars`); nothing for any other ship.
 */
export default function CarsToasted({
  store,
  plain = false,
}: CarsToastedProps) {
  const isCounting = useStore(store, (s) => countsCars(stageSpec(s)) && !s.ram);
  if (!isCounting) return null;
  return <Counter store={store} plain={plain} />;
}

function Counter({ store, plain }: Required<CarsToastedProps>) {
  const [isOpen, setIsOpen] = useState(false);
  // Every three story minutes: often enough to whirr, never per frame.
  const clock = useStore(
    store,
    (s) => Math.floor(storyClockS(stageSpec(s), Math.max(0, s.t)) / 180) * 180
  );
  const { total, byMake, dollars } = carsToasted(clock, felicity);
  const lambos = byMake.lamborghini;
  const body = (
    <>
      <span className="whitespace-nowrap text-xs font-bold uppercase tracking-wide text-orange-300 sm:text-sm dark:text-orange-300">
        Cars toasted
      </span>
      <span className="flex items-baseline justify-between gap-3">
        <span
          data-testid="shipwreck-cars-total"
          className="text-2xl font-black tabular-nums leading-tight text-white sm:text-3xl dark:text-white"
        >
          {total.toLocaleString("en-US")}
        </span>
        {dollars >= 1e6 && (
          <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-slate-300 max-sm:hidden dark:text-slate-300">
            {toastMoney(dollars, total)}
          </span>
        )}
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 6"
        preserveAspectRatio="none"
        className="my-0.5 h-1.5 w-full rounded-full bg-white/15 dark:bg-white/15"
      >
        <rect
          width={(total / CARS_TOTAL) * 100}
          height={6}
          className="fill-orange-500 dark:fill-orange-500"
        />
      </svg>
      <span className="whitespace-nowrap text-sm font-semibold text-amber-100 max-sm:hidden dark:text-amber-100">
        {donenessOf(total)}
      </span>
    </>
  );
  if (plain)
    return (
      <div
        data-testid="shipwreck-cars-toasted"
        className={`${PANEL} pointer-events-none inline-flex min-w-36 flex-col px-3 py-1.5`}
      >
        {body}
      </div>
    );
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={`Cars toasted: ${total} of ${CARS_TOTAL}. Show them by make`}
        data-testid="shipwreck-cars-toasted"
        onClick={() => setIsOpen((v) => !v)}
        className={`${PANEL} ${FOCUS} pointer-events-auto inline-flex min-h-16 min-w-36 touch-manipulation flex-col px-3 py-1.5 text-left`}
      >
        {body}
      </button>
      {isOpen && (
        <ul
          data-testid="shipwreck-cars-makes"
          className={`${PANEL} absolute left-0 top-full z-20 mt-1.5 grid w-max gap-x-5 gap-y-0.5 bg-slate-950/90 px-3 py-2 text-sm dark:bg-slate-950/90 short:-left-40 short:grid-cols-2`}
        >
          {CAR_MAKES.map((make) => (
            <li
              key={make}
              className="flex justify-between gap-4 whitespace-nowrap"
            >
              <span>{MAKE_NAME[make]}</span>
              <span className="font-bold tabular-nums text-amber-200 dark:text-amber-200">
                {byMake[make].toLocaleString("en-US")}
                <span className="font-normal text-slate-400 dark:text-slate-400">
                  {" / "}
                  {CARS_ABOARD[make].toLocaleString("en-US")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {!isOpen && lambos > 0 && lambos < CARS_ABOARD.lamborghini && (
        <span
          key={lambos}
          aria-hidden="true"
          data-testid="shipwreck-cars-lambo"
          className="absolute left-full top-0 ml-3 whitespace-nowrap rounded-full bg-lime-300 px-3 py-1 text-sm font-extrabold text-slate-900 shadow-md shadow-black/40 max-lg:hidden motion-safe:animate-[shipwreck-fade-in_250ms_ease-out] dark:bg-lime-300 dark:text-slate-900"
        >
          There goes Lamborghini no. {lambos}!
        </span>
      )}
    </div>
  );
}
