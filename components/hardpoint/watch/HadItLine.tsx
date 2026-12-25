"use client";

import { useEffect, useState } from "react";
import { findHadIt, type HadIt } from "@/lib/hardpoint/watch/hadIt";
import type { Watch } from "@/lib/hardpoint/watch/watch";
import { TEXT_BUTTON } from "../menu/look";

interface HadItLineProps {
  watch: Watch;
  /** How many cards their deck held. */
  deckSize: number;
  /** Play that turn. */
  onTry: (had: HadIt) => void;
}

/**
 * The result has settled, and a thumb that was tapping through it is off
 * this corner, before anything comes up in it.
 */
const FIRST_MS = 1200;
/** It looks this long at a time, then leaves the screen alone this long. */
const SLICE_MS = 4;
const REST_MS = 28;
/** All it may take, before it says nothing. */
const BUDGET_MS = 1500;

/**
 * "You had it in round 6" (0.99.0): one line at the top of a finished
 * battle's result, only if it is so. It looks once the result is up, in
 * slices too short to be felt, and is dropped with the result. It has the
 * corner to itself, so nothing moves when it comes.
 */
export default function HadItLine({ watch, deckSize, onTry }: HadItLineProps) {
  const [had, setHad] = useState<HadIt | null>(null);

  useEffect(() => {
    const search = findHadIt(watch, deckSize);
    let spent = 0;
    let timer = 0;
    const look = () => {
      const from = performance.now();
      for (;;) {
        const step = search.next();
        if (step.done) {
          setHad(step.value);
          return;
        }
        if (performance.now() - from >= SLICE_MS) break;
      }
      spent += performance.now() - from;
      if (spent < BUDGET_MS) timer = window.setTimeout(look, REST_MS);
    };
    timer = window.setTimeout(look, FIRST_MS);
    return () => window.clearTimeout(timer);
  }, [deckSize, watch]);

  if (!had) return null;
  return (
    <button
      type="button"
      data-testid="hp-had-it"
      onClick={(event) => {
        event.stopPropagation();
        onTry(had);
      }}
      className={`${TEXT_BUTTON} hp-fade min-h-11 px-2 text-left text-sm leading-tight text-[#eef2f7] [text-shadow:0_1px_3px_rgba(0,0,0,.9)] hp-big:text-lg`}
    >
      <span className="block">You had it in round {had.round}</span>
      <span className="block text-[#c3cad4] underline decoration-white/35 underline-offset-4">
        Play that turn
      </span>
    </button>
  );
}
