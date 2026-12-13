"use client";

import { useEffect, useRef } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { CHALLENGES, type ChallengeId } from "@/lib/shipwreck/ram/challenges";
import { getShip } from "@/lib/shipwreck/ships";
import { shortNameOf } from "@/lib/shipwreck/ships/names";
import Icon from "./Icon";
import ShipPicture from "./ShipPicture";
import { FOCUS, PANEL, ROUND } from "./styles";

/**
 * Ship crash challenges (1.56): every challenge as a big card, in order,
 * with the stars won so far. A card opens its aim screen. All the words
 * and ships come from the challenge data (`ram/challenges.ts`).
 */
interface ChallengeGridProps {
  /** The best stars won so far, by challenge id (0 or missing: none). */
  starsOf: (id: ChallengeId) => number;
  onPick: (id: ChallengeId) => void;
  onBack: () => void;
}

/** Three stars, `n` of them filled. */
export function StarRow({
  n,
  size = "size-7",
  testId,
}: {
  n: number;
  size?: string;
  testId?: string;
}) {
  return (
    <span
      role="img"
      aria-label={`${n} of 3 stars`}
      data-testid={testId}
      data-stars={n}
      className="inline-flex items-center gap-0.5"
    >
      {[1, 2, 3].map((k) => (
        <Icon
          key={k}
          name="star"
          className={`${size} ${
            k <= n
              ? "fill-amber-300 text-amber-300"
              : "fill-transparent text-slate-500"
          }`}
        />
      ))}
    </span>
  );
}

export default function ChallengeGrid({
  starsOf,
  onPick,
  onBack,
}: ChallengeGridProps) {
  const total = CHALLENGES.reduce((sum, c) => sum + starsOf(c.id), 0);
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => backRef.current?.focus(), []);
  return (
    <div
      data-testid="shipwreck-challenges"
      className={`absolute inset-0 z-20 flex flex-col overflow-y-auto overscroll-contain bg-slate-950/80 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3">
        <button
          ref={backRef}
          type="button"
          aria-label="Back to the title"
          data-testid="shipwreck-challenges-back"
          onClick={onBack}
          className={ROUND}
        >
          <Icon name="back" className="size-8" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold leading-tight text-white sm:text-4xl">
            Ship crash challenges
          </h1>
          <p className="text-sm text-slate-300 sm:text-lg">
            Aim each crash to win three stars!
          </p>
        </div>
        <p
          data-testid="shipwreck-challenges-total"
          aria-label={`${total} of ${CHALLENGES.length * 3} stars won`}
          className="flex shrink-0 items-center gap-1 rounded-full bg-amber-300/15 px-3 py-1 text-lg font-bold text-amber-200"
        >
          <Icon name="star" className="size-6 fill-amber-300 text-amber-300" />
          {total}
          <span className="text-sm font-semibold text-amber-200/70">
            / {CHALLENGES.length * 3}
          </span>
        </p>
      </div>

      <ol className="mx-auto mt-3 grid w-full max-w-5xl grid-cols-1 gap-3 pb-2 sm:grid-cols-2 lg:grid-cols-3">
        {CHALLENGES.map((c, i) => {
          const stars = starsOf(c.id);
          const target = getShip(c.target);
          const rammer = getShip(c.rammer);
          return (
            <li key={c.id} className="flex">
              <button
                type="button"
                data-testid={`shipwreck-challenge-${c.id}`}
                aria-label={`Challenge ${i + 1}: ${c.title}. ${stars} of 3 stars.`}
                onClick={() => onPick(c.id)}
                className={`${PANEL} flex min-h-32 w-full touch-manipulation flex-col gap-2 p-3 text-left hover:bg-slate-900/90 active:scale-[0.98] ${
                  stars === 3 ? "border-amber-300/60" : ""
                } ${FOCUS}`}
              >
                <span className="flex items-center gap-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-500/25 text-lg font-bold text-sky-200">
                    {i + 1}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-xs font-semibold text-slate-400"
                  >
                    <span className="flex flex-col items-center">
                      <ShipPicture
                        spec={rammer}
                        className="h-5 w-auto max-w-20"
                      />
                      {shortNameOf(rammer)}
                    </span>
                    <Icon name="play" className="size-4 shrink-0" />
                    <span className="flex flex-col items-center text-slate-200">
                      <ShipPicture
                        spec={target}
                        className="h-5 w-auto max-w-24"
                      />
                      {shortNameOf(target)}
                    </span>
                  </span>
                </span>
                <span className="text-lg font-semibold leading-snug text-white">
                  {c.title}
                </span>
                <span className="mt-auto">
                  <StarRow
                    n={stars}
                    testId={`shipwreck-challenge-stars-${c.id}`}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
