"use client";

import { useEffect, useState } from "react";
import { RANK_AT, RANK_NAMES, rankOf, toNext } from "@/lib/floodgate/town";
import { PersonIcon, TYPE } from "./kit";

/** They come in one by one, this far apart. */
const EACH_MS = 190;

/** The number that is shown: it counts up to what it is. */
function useArrivals(folk: number): number {
  const [shown, setShown] = useState(folk);
  // Started over, or another valley: nobody walks out one by one.
  if (shown > folk) setShown(folk);
  useEffect(() => {
    if (shown >= folk) return;
    const timer = window.setTimeout(() => setShown(shown + 1), EACH_MS);
    return () => window.clearTimeout(timer);
  }, [shown, folk]);
  return shown;
}

/** How many live here, and how near the next milestone is. */
export default function TownLine({ folk }: { folk: number }) {
  const shown = useArrivals(folk);
  const next = Math.min(5, rankOf(shown) + 1);
  return (
    <span
      data-testid="count"
      data-folk={folk}
      aria-label={
        shown < RANK_AT[5]
          ? `${folk} live here. ${RANK_NAMES[next]} at ${RANK_AT[next]}`
          : `${folk} live here. Every bed is taken`
      }
      className={`flex items-center gap-2 whitespace-nowrap fg-phone:gap-1.5 ${TYPE.small}`}
    >
      <span className="flex items-center gap-1" data-testid="town-folk">
        <PersonIcon className="size-3.5 fg-phone:size-3" />
        <span className="tabular-nums">{shown}</span>
      </span>
      <span className="relative h-[3px] w-28 overflow-hidden rounded-full bg-[#f4eee0]/30 shadow-[0_0_4px_rgba(8,10,12,.6)] fg-phone:w-14">
        <span
          className="absolute inset-0 origin-left rounded-full bg-[#7cc4dc] transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${toNext(shown).toFixed(3)})` }}
        />
      </span>
      <span className="opacity-85" data-testid="town-rank">
        {RANK_NAMES[next]}
      </span>
    </span>
  );
}
