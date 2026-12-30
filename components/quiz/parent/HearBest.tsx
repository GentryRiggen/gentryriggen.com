"use client";

import { useContext, useEffect, useSyncExternalStore } from "react";
import type { BestAnswer } from "@/lib/quiz/api";
import { shown } from "../look";
import { NAME, ROUND_BUTTON, SOFT } from "./look";
import { ClipsContext } from "./PlayButton";

interface HearBestProps {
  best: BestAnswer;
  name: string;
}

/** Their best explaining, played right where it is announced. */
export default function HearBest({ best, name }: HearBestProps) {
  const { answerId, about } = best;
  const clips = useContext(ClipsContext)!;
  const state = useSyncExternalStore(clips.subscribe, clips.state, clips.state);
  // Nothing plays on with no button left to stop it, or is kept without one.
  useEffect(() => () => clips.forget(answerId), [answerId, clips]);
  if (state.gone.includes(answerId) || state.missing.includes(answerId)) {
    return (
      <p className={`text-sm ${SOFT}`}>
        That recording isn&rsquo;t there any more.
      </p>
    );
  }
  const at = state.id === answerId ? state.at : null;
  const isOn = at === "playing" || at === "loading";
  const now = {
    loading: "Getting it…",
    playing: "Tap to stop",
    ready: "Tap again to play",
    trouble: "It wouldn’t play. Try again.",
  };
  return (
    <button
      type="button"
      onClick={() => clips.toggle(answerId)}
      className="flex w-full touch-manipulation items-center gap-3 rounded-xl text-left focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      <span className={`${ROUND_BUTTON} shrink-0`}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
          <path
            d={isOn ? "M6 6h12v12H6z" : "M7.5 4.4v15.2L19.9 12z"}
            className="fill-current"
          />
        </svg>
      </span>
      <span className="min-w-0 leading-snug">
        <span className={`${NAME} block font-semibold`}>
          Hear {name} explain {shown(about)}
        </span>
        <span role="status" className={`block text-sm ${SOFT}`}>
          {at && now[at]}
        </span>
      </span>
    </button>
  );
}
