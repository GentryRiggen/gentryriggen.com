"use client";

import { useStore } from "zustand";
import { krakenStore } from "@/lib/shipwreck/kraken/store";
import Icon from "./Icon";
import { ROUND } from "./styles";

/** "Kraken" (the Queen Anne's Revenge, in her own story): out into deep
 *  water, and what comes up from it. */
export default function KrakenButton({ onKraken }: { onKraken: () => void }) {
  return (
    <button
      type="button"
      data-testid="shipwreck-kraken"
      aria-label="Meet the kraken"
      onClick={onKraken}
      className={`${ROUND} short:size-12`}
    >
      <span className="flex flex-col items-center leading-none">
        <Icon name="kraken" className="size-8 short:size-6" />
        <span className="text-[0.7rem] font-semibold short:text-[0.6rem]">
          Kraken
        </span>
      </span>
    </button>
  );
}

/** What is going on in the fight, where the captions are. */
export function KrakenLine() {
  const line = useStore(krakenStore, (s) => s.line);
  return (
    <div className="pointer-events-none relative z-10 h-0" aria-live="polite">
      {line && (
        <p
          data-testid="shipwreck-kraken-line"
          className="absolute left-1/2 top-2 w-[min(28rem,calc(100%-10rem))] -translate-x-1/2 rounded-2xl bg-slate-950/75 px-4 py-2 text-center text-base font-semibold text-slate-50 shadow-lg backdrop-blur-md max-sm:left-4 max-sm:w-[calc(100%-7.75rem)] max-sm:translate-x-0 sm:text-lg"
        >
          {line}
        </p>
      )}
    </div>
  );
}
