import { DOCTRINE_NAMES } from "@/lib/hardpoint/battle/cards";
import { commanderById, surnameOf } from "@/lib/hardpoint/commander/commanders";
import {
  DOCTRINE_UNLOCKS,
  RANKS,
  TOP_RANK,
} from "@/lib/hardpoint/ranked/ranks";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import RankBadge from "./RankBadge";

interface RankLadderProps {
  /** Your rank: its row stays highlighted. */
  rank: number;
  onClose: () => void;
}

/** The doctrines that open at `rank` ("Siege"), if any. */
function unlocksAt(rank: number): string[] {
  return (["assault", "shadow", "siege"] as const)
    .filter((d) => rank > 0 && DOCTRINE_UNLOCKS[d] === rank)
    .map((d) => DOCTRINE_NAMES[d]);
}

/**
 * Every rank, top first: its badge, who you fight there, the floors and
 * what unlocks. Opt-in, from the rank screen's "All ranks".
 */
export default function RankLadder({ rank, onClose }: RankLadderProps) {
  const ranks = RANKS.map((def, i) => ({ def, i })).reverse();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-ladder-title"
      data-testid="hp-ladder"
      className={`fixed inset-0 z-50 flex justify-center overflow-y-auto bg-[#0b0f14] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-3">
        <h2
          id="hp-ladder-title"
          className={`${DISPLAY} text-2xl font-black tracking-wide text-[#ffc145]`}
        >
          The ranks
        </h2>
        <p className="text-sm text-[#e6edf0]/75">
          Win for a star. Three stars and another win: promoted. A loss costs a
          star. Floor ranks are safe: you never drop below one.
        </p>
        <ol className="flex flex-col gap-1.5">
          {ranks.map(({ def, i }) => {
            const foe = commanderById(def.opponent);
            const unlocks = unlocksAt(i);
            const isYou = i === rank;
            return (
              <li
                key={def.name}
                data-testid={`hp-ladder-rank-${i}`}
                className={`flex items-center gap-3 rounded-xl border-2 px-2 py-1.5 ${
                  isYou
                    ? "border-[#ffc145] bg-[#2a2210]"
                    : "border-[#334155] bg-[#1a232d]/90"
                }`}
              >
                <RankBadge rank={i} className="size-11 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={`${DISPLAY} text-base leading-tight font-bold text-[#e6edf0]`}
                  >
                    {def.name}
                    {isYou && (
                      <span className="ml-2 text-xs text-[#ffc145]">YOU</span>
                    )}
                  </span>
                  <span className="truncate text-xs text-[#e6edf0]/65">
                    vs {surnameOf(foe)}
                    {i === TOP_RANK ? " · wins count as victories" : ""}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-0.5">
                  {def.isFloor && (
                    <span
                      className={`${DISPLAY} rounded-md border border-[#7dd3fc]/50 px-1.5 text-[10px] leading-tight font-bold tracking-wide text-[#7dd3fc] uppercase`}
                    >
                      Floor
                    </span>
                  )}
                  {unlocks.map((name) => (
                    <span
                      key={name}
                      className={`${DISPLAY} rounded-md border border-[#86efac]/50 px-1.5 text-[10px] leading-tight font-bold tracking-wide text-[#86efac] uppercase`}
                    >
                      +{name}
                    </span>
                  ))}
                </span>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          data-testid="hp-ladder-close"
          onClick={onClose}
          className={`${GHOST_BUTTON} min-h-12 text-base`}
        >
          Close
        </button>
      </div>
    </div>
  );
}
