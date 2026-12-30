"use client";

import { useEffect, useRef } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { HISTORY_NOTE, type EndWords } from "@/lib/shipwreck/story";
import Icon from "./Icon";
import { BIG_BUTTON, PANEL, PRIMARY, SECONDARY } from "./styles";

interface EndCardProps {
  words: EndWords;
  /** "What really happened" (default: the Titanic's). */
  history?: string;
  /**
   * Show "What really happened" even when she floats: a story whose real
   * ship stayed afloat (the Olympic's), where history is a happy ending.
   */
  historyAfloat?: boolean;
  /** What sank her: the What if? button's icon. */
  cause?: ShipSpec["cause"];
  /** First time this ending was seen: a small celebration. */
  isNew: boolean;
  onWatchAgain: () => void;
  onWhatIf: () => void;
  /** Look at the wreck (sank) or keep looking around (floated). */
  onLook: () => void;
  /**
   * Dive to her (R24): given only when she rests on the bottom and the
   * run is done; then "Dive to her" comes first. Never on a floated run.
   */
  onDive?: () => void;
  /** `onDive` digs her up from under a field instead (the Arabia). */
  isDig?: boolean;
  /** Onto the wreckage she left (1.79): given only when there is some. */
  onFloat?: () => void;
  /** The toy spill (the Tokio Express's): the wave once more, and the
   *  beach where her toys wash up. */
  toys?: { onSendWave?: () => void; onBeach: () => void };
  /**
   * A ship crash challenge's try (1.56): the stars it won (0 to 3), each
   * star's goal, and a hint when it won none. Then the card leads with the
   * stars, and "Try again" and "Next challenge" take the place of "Watch
   * again" and "Try What if?".
   */
  challenge?: {
    stars: number;
    goals: readonly string[];
    hint: string;
    onTryAgain: () => void;
    onNext: () => void;
  };
}

/** The stars' pop, one after another (reduced motion: none). */
const STAR_DELAY = [
  "[animation-delay:150ms]",
  "[animation-delay:450ms]",
  "[animation-delay:750ms]",
];

/** How the night ended, and what to do next. */
export default function EndCard({
  words,
  history = HISTORY_NOTE,
  historyAfloat = false,
  cause = "iceberg",
  isNew,
  onWatchAgain,
  onWhatIf,
  onLook,
  onDive,
  isDig = false,
  onFloat,
  toys,
  challenge,
}: EndCardProps) {
  const firstRef = useRef<HTMLButtonElement>(null);
  // A challenge's card keeps its stars in view (a phone scrolls the card
  // to the focused button otherwise).
  const keepTop = !!challenge;
  useEffect(
    () => firstRef.current?.focus({ preventScroll: keepTop }),
    [keepTop]
  );
  // Afloat at the end, even upside down: look around her, no wreck.
  const floated = words.outcome === "floated" || words.outcome === "capsized";
  const dive = !floated && onDive ? onDive : null;

  return (
    <div
      className={`absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-black/30 p-4 ${SAFE_INSETS}`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={words.title}
        data-testid="shipwreck-end"
        data-outcome={words.outcome}
        className={`${PANEL} sw-pop-in relative flex w-full max-w-lg flex-col gap-3 p-5 sm:p-7`}
      >
        {challenge && (
          <div
            data-testid="shipwreck-challenge-end"
            data-stars={challenge.stars}
            className="flex flex-col items-center gap-2 rounded-xl bg-amber-300/10 px-3 py-3 text-center"
          >
            <span
              role="img"
              aria-label={`${challenge.stars} of 3 stars`}
              className="flex items-center gap-1"
            >
              {[0, 1, 2].map((k) => (
                <Icon
                  key={k}
                  name="star"
                  className={`size-14 sm:size-16 ${
                    k < challenge.stars
                      ? `sw-star-pop fill-amber-300 text-amber-300 ${STAR_DELAY[k]}`
                      : "fill-transparent text-slate-500"
                  }`}
                />
              ))}
            </span>
            <p className="text-2xl font-bold text-amber-100">
              {challenge.stars === 0
                ? "No stars this time"
                : challenge.stars === 3
                  ? "Three stars! You did it!"
                  : `You won ${challenge.stars} ${challenge.stars === 1 ? "star" : "stars"}!`}
            </p>
            <ol className="flex flex-col items-start gap-1 text-left text-base text-slate-100">
              {challenge.goals.map((goal, i) => (
                <li key={goal} className="flex items-center gap-2">
                  <Icon
                    name="star"
                    className={`size-5 shrink-0 ${
                      i < challenge.stars
                        ? "fill-amber-300 text-amber-300"
                        : "fill-transparent text-slate-500"
                    }`}
                  />
                  <span className={i < challenge.stars ? "" : "text-slate-400"}>
                    {goal}
                  </span>
                </li>
              ))}
            </ol>
            {challenge.stars === 0 && (
              <p
                data-testid="shipwreck-challenge-hint"
                className="text-base leading-snug text-sky-100"
              >
                Hint: {challenge.hint}
              </p>
            )}
          </div>
        )}
        {/* A challenge's card leads with its stars: no badge, and what
            really happened moves to the end. */}
        {isNew && !challenge && (
          <p
            data-testid="shipwreck-new-ending"
            className="sw-badge self-start rounded-full bg-amber-300 px-3 py-1 text-sm font-bold text-slate-900"
          >
            ★ New ending found!
          </p>
        )}
        <h2 className="text-3xl font-semibold leading-tight text-white sm:text-4xl">
          {words.title}
        </h2>
        {words.lines.map((l) => (
          <p key={l} className="text-lg leading-snug text-slate-100">
            {l}
          </p>
        ))}
        {(!floated || historyAfloat) && !challenge && (
          <p className="rounded-xl bg-white/5 px-3 py-2 text-base leading-snug text-slate-300">
            {history}
          </p>
        )}
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {challenge && (
            <>
              <button
                ref={firstRef}
                type="button"
                data-testid="shipwreck-challenge-again"
                aria-label="Try this challenge again"
                onClick={challenge.onTryAgain}
                className={PRIMARY}
              >
                <Icon name="replay" className="size-7" />
                Try again
              </button>
              <button
                type="button"
                data-testid="shipwreck-challenge-next"
                aria-label="Next challenge"
                onClick={challenge.onNext}
                className={challenge.stars > 0 ? PRIMARY : SECONDARY}
              >
                <Icon name="play" className="size-7" />
                Next challenge
              </button>
            </>
          )}
          {dive && (
            <button
              ref={challenge ? undefined : firstRef}
              type="button"
              data-testid={isDig ? "shipwreck-dig" : "shipwreck-dive"}
              aria-label={isDig ? "Dig her up" : "Dive to her wreck"}
              onClick={dive}
              className={`${BIG_BUTTON} border text-slate-950 ${
                isDig
                  ? "border-amber-100 bg-amber-400 hover:bg-amber-300"
                  : "border-cyan-200 bg-cyan-400 hover:bg-cyan-300"
              }`}
            >
              <Icon name={isDig ? "dig" : "dive"} className="size-7" />
              {isDig ? "Dig her up!" : "Dive to her"}
            </button>
          )}
          {onFloat && (
            <button
              type="button"
              data-testid="shipwreck-float"
              aria-label="Float on the wreckage"
              onClick={onFloat}
              className={SECONDARY}
            >
              <Icon name="raft" className="size-7" />
              Float on the wreckage
            </button>
          )}
          {toys && !challenge && (
            <>
              <button
                ref={dive ? undefined : firstRef}
                type="button"
                data-testid="shipwreck-beach-open"
                onClick={toys.onBeach}
                className={`${BIG_BUTTON} border border-amber-100 bg-amber-300 text-slate-950 hover:bg-amber-200`}
              >
                Go to the beach!
              </button>
              {toys.onSendWave && (
                <button
                  type="button"
                  data-testid="shipwreck-end-wave"
                  onClick={toys.onSendWave}
                  className={PRIMARY}
                >
                  <Icon name="wave" className="size-7" />
                  Send another wave!
                </button>
              )}
            </>
          )}
          <button
            ref={dive || challenge || toys ? undefined : firstRef}
            type="button"
            data-testid="shipwreck-look"
            aria-label={floated ? "Look around the ship" : "Look at the wreck"}
            onClick={onLook}
            className={dive || challenge || toys ? SECONDARY : PRIMARY}
          >
            <Icon name={floated ? "orbit" : "wreck"} className="size-7" />
            {floated ? "Look around" : "Look at the wreck"}
          </button>
          {!challenge && (
            <>
              <button
                type="button"
                data-testid="shipwreck-watch-again"
                aria-label="Watch again from the start"
                onClick={onWatchAgain}
                className={SECONDARY}
              >
                <Icon name="replay" className="size-7" />
                Watch again
              </button>
              <button
                type="button"
                data-testid="shipwreck-try-what-if"
                aria-label="Try What if?"
                onClick={onWhatIf}
                className={SECONDARY}
              >
                <Icon
                  name={
                    cause === "bomb" || cause === "airstrike"
                      ? "plane"
                      : // Adrift (the Carnival Triumph): her What if is the
                        // fire in her engine room; the car fire (the
                        // Felicity Ace) is a fire.
                        cause === "adrift" || cause === "carfire"
                        ? "fire"
                        : // The wind (the Vasa): her What if is the gusts.
                          cause === "gust"
                          ? "wind"
                          : cause === "melt"
                            ? "icecream"
                            : cause
                  }
                  className="size-7"
                />
                Try What if?
              </button>
            </>
          )}
        </div>
        {/* A challenge's card: what really happened comes last, small. */}
        {challenge && (
          <p className="rounded-xl bg-white/5 px-3 py-2 text-sm leading-snug text-slate-400">
            {history}
          </p>
        )}
      </div>
    </div>
  );
}
