"use client";

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import type { AnswerRecord } from "@/lib/quiz/api";
import type { Clips } from "@/lib/quiz/client/parentClips";
import { clipWords } from "@/lib/quiz/client/parentWords";
import { SIDE_BUTTON, SOFT } from "./look";

export const ClipsContext = createContext<Clips | null>(null);

/** One recording, played here and nowhere else. */
export default function PlayButton({ answer }: { answer: AnswerRecord }) {
  const clips = useContext(ClipsContext)!;
  const state = useSyncExternalStore(clips.subscribe, clips.state, clips.state);
  // Nothing plays on with no button left to stop it, or is kept without one.
  useEffect(() => () => clips.forget(answer.id), [answer.id, clips]);
  if (answer.answeredBy !== "said") return null;
  if (answer.clip === "gone" || state.gone.includes(answer.id)) {
    return (
      <p className={`text-sm ${SOFT}`}>
        The recording is gone. They are only kept for 30 days.
      </p>
    );
  }
  if (state.missing.includes(answer.id)) {
    return (
      <p className={`text-sm ${SOFT}`}>The recording isn&rsquo;t there.</p>
    );
  }
  if (answer.clip === "none") {
    return (
      <p className={`text-sm ${SOFT}`}>The recording couldn&rsquo;t be kept.</p>
    );
  }
  const at = state.id === answer.id ? state.at : null;
  const isOn = at === "playing" || at === "loading";
  const length = answer.clipMs === null ? null : clipWords(answer.clipMs);
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <button
        type="button"
        onClick={() => clips.toggle(answer.id)}
        className={`${SIDE_BUTTON} pl-3.5`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
          <path
            d={isOn ? "M6 6h12v12H6z" : "M7 4.4v15.2L19.4 12z"}
            className="fill-current"
          />
        </svg>
        {at === "loading"
          ? "Getting it…"
          : isOn
            ? "Stop"
            : at === "ready"
              ? "Tap again to play"
              : "Play"}
        {length && !isOn && (
          <span className={`text-sm font-normal tabular-nums ${SOFT}`}>
            {length}
          </span>
        )}
      </button>
      {at === "trouble" && (
        <p role="alert" className="text-sm">
          It wouldn&rsquo;t play. Try again.
        </p>
      )}
    </div>
  );
}
