"use client";

import { type ReactNode, useRef, useState } from "react";
import {
  type HitGroup,
  hitLine,
  hitPlace,
} from "@/lib/hardpoint/battle/hitLog";
import type { Side } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";
import { useBeats } from "../cinema/useBeats";
import { useBeatLine, useLineCues } from "../cinema/useLineCues";
import Ground from "../ground/Ground";
import type { GroundId } from "../ground/grounds";
import CountUp from "./CountUp";
import FacePoster, { POSTER_WORDS } from "../menu/FacePoster";
import TopExit from "../menu/TopExit";
import WatchBack from "../watch/WatchBack";
import BestChain, { type BestChainProps } from "./BestChain";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  PANEL,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
  THIN,
} from "../styles";

interface EndOverlayProps {
  winner: Side;
  /** The ground it was fought on. */
  ground?: GroundId;
  rounds: number;
  enemyName: string;
  /** What you call your Walker. */
  ownName?: string;
  /** The round "Try again" goes back to. */
  retryRound?: number;
  doneLabel: string;
  onDone: () => void;
  /** Who beat you, to gloat over it (with `gloat`, what they say). */
  commander?: Commander | null;
  gloat?: string | null;
  /** The picture behind it with no commander to show (a duel, 0.48.0). */
  picture?: ReactNode;
  /**
   * The biggest hits you took (0.16.0): a lost battle offers them, opt in,
   * as "What hit you". Facts only, never advice.
   */
  hits?: readonly HitGroup[];
  /** Your best chain of the battle, if you made one (0.26.0). */
  bestChain?: BestChainProps["best"];
  /** The longest you had made against them before. */
  record?: BestChainProps["record"];
  /** They are open already (training, 0.49.0). */
  isExplained?: boolean;
  /** Back to the start of the turn that hurt most (0.49.0; never ranked). */
  onRetryTurn?: () => void;
  /** Fight the same battle again (training): an "Again" button. */
  onAgain?: () => void;
  /** "Again" (training) or "Rematch". */
  againLabel?: string;
  /** Opens the battle again to step through it (0.98.0). */
  onWatch?: () => void;
  /** A line for the top corner, once the buttons are there (0.99.0). */
  note?: ReactNode;
}

interface WhatHitYouProps {
  hits: readonly HitGroup[];
}

/** The three biggest hits you took, as plain facts. */
function WhatHitYou({ hits }: WhatHitYouProps) {
  return (
    <ul
      data-testid="hp-hits"
      className={`${PANEL} flex flex-col gap-2 p-4 text-left text-sm leading-snug hp-rise hp-big:gap-3 hp-big:p-5 hp-big:text-lg`}
    >
      {hits.map((hit) => (
        <li key={hitLine(hit)}>
          {hitLine(hit)}
          <span className="block text-xs opacity-70 hp-big:text-sm">
            {hitPlace(hit)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Defeat (or a victory with no one to show for it), on the ground it was
 * fought on (0.66.0, the Reset): a clean title and the debrief. A
 * commander who beat you has one line for you (0.32.0), never mockery. Their line is a beat
 * (0.64.0): a tap anywhere but on a button shows it whole, the next moves
 * on (0.65.3).
 */
export default function EndOverlay({
  winner,
  ground = "farm",
  rounds,
  enemyName,
  ownName = "Your Walker",
  retryRound,
  doneLabel,
  onDone,
  commander = null,
  gloat = null,
  picture = null,
  hits = [],
  isExplained = false,
  bestChain = null,
  record = null,
  onAgain,
  onRetryTurn,
  againLabel = "Again",
  onWatch,
  note = null,
}: EndOverlayProps) {
  const isWin = winner === "player";
  const [isHitsOpen, setIsHitsOpen] = useState(isExplained);
  const canExplain = !isWin && hits.length > 0;
  const isGloating = !isWin && commander !== null;
  const speaker = isGloating ? commander.id : null;

  const spoken = useSpokenLine(speaker, gloat ?? "");
  const isSaying = isGloating && !!gloat;
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    isSaying
      ? [
          { id: "gloat", isLine: true },
          { id: "end", hasButtons: true },
        ]
      : [{ id: "end", hasButtons: true }],
    // Escape is its Back.
    { onClose: onDone, root: scene }
  );
  // Its buttons are the last beat's: a tap before then moves the scene on.
  const canTap = beats.isLive("end");

  useLineCues(spoken, (gloat ?? "").length, useBeatLine(beats, "gloat"));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-end-title"
      data-testid="hp-end"
      data-beat-at={beats.id}
      ref={scene}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 flex justify-center overflow-hidden ${SAFE_BOTTOM} ${SAFE_SIDES} ${SAFE_TOP}`}
    >
      <Ground
        ground={ground}
        veil="menu"
        className={isWin ? "" : "[filter:saturate(.4)_brightness(.8)]"}
      />
      {!commander && picture}
      {isGloating && (
        <FacePoster who={commander.id} expression="gloat" beat="gloat" />
      )}
      <TopExit label="Back" testId="hp-end-back" onClick={onDone} />
      {canTap && (
        <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] z-10 [@media(max-height:480px)]:right-1/2">
          {note}
        </div>
      )}
      <div className={POSTER_WORDS}>
        {isGloating && gloat && (
          <div data-testid="hp-gloat" data-beat="gloat" className="hp-rise">
            <p className="text-sm text-[#e8eef6] [text-shadow:0_0_12px_#000] hp-big:text-lg">
              {commander.name}
            </p>
            <p
              aria-label={gloat}
              className={`${DISPLAY} mt-1 text-[28px] leading-[1.05] font-semibold text-pretty text-white [text-shadow:0_0_12px_#000] hp-big:text-[44px]`}
            >
              <SpokenText text={gloat} shown={spoken.shown} />
            </p>
          </div>
        )}
        <h2
          id="hp-end-title"
          className={`${THIN} hp-fade block border-y border-white/20 bg-[#0a1017]/55 py-2 pl-[.4em] text-center text-[2.2rem] tracking-[.4em] backdrop-blur-md [@media(max-height:480px)]:text-[1.6rem] hp-big:text-[3.4rem] ${
            isWin
              ? "text-white [text-shadow:0_0_18px_rgba(255,255,255,.45)]"
              : "text-[#d6dde6]"
          }`}
        >
          {isWin ? "Victory" : "Walker down"}
        </h2>
        <p className="text-sm leading-snug hp-big:text-lg">
          <span className="inline-block rounded-[8px] border border-white/10 bg-[#070b11]/55 px-2.5 py-1 text-[#dbe3ec] backdrop-blur-xl backdrop-saturate-150">
            {isWin
              ? `${enemyName}'s Walker went down after `
              : `${ownName} went down after `}
            <span className="text-[#eef2f7]">
              <CountUp to={rounds} delayMs={300} />
            </span>
            {rounds === 1 ? " round." : " rounds."} Pilot clear.
          </span>
        </p>
        <div className="empty:hidden [&>p]:mt-0 [&>p]:justify-start">
          <BestChain best={bestChain} record={record} />
        </div>
        {canExplain && isHitsOpen && <WhatHitYou hits={hits} />}
        <div
          className={`flex shrink-0 flex-col gap-3 hp-big:max-w-md ${canTap ? "" : "pointer-events-none"}`}
        >
          {onAgain && (
            <button
              type="button"
              data-testid="hp-end-again"
              onClick={onAgain}
              className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-[1.75rem] leading-none font-semibold hp-big:min-h-16 hp-big:text-3xl`}
            >
              {againLabel}
            </button>
          )}
          <button
            type="button"
            data-testid="hp-end-done"
            onClick={onDone}
            className={
              onAgain
                ? `${GHOST_BUTTON} min-h-12 w-full bg-[#0a1017]/60 backdrop-blur-sm text-base hp-big:min-h-14 hp-big:text-lg`
                : `${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-[1.75rem] leading-none font-semibold hp-big:min-h-16 hp-big:text-3xl`
            }
          >
            {doneLabel}
          </button>
          {onRetryTurn && !isWin && (
            <button
              type="button"
              data-testid="hp-end-retry"
              onClick={onRetryTurn}
              className={`${GHOST_BUTTON} min-h-12 w-full bg-[#0a1017]/60 backdrop-blur-sm text-base hp-big:min-h-14 hp-big:text-lg`}
            >
              {retryRound
                ? `Try round ${retryRound} again`
                : "Try that turn again"}
            </button>
          )}
          {/* Quiet, side by side: a short phone has no room for two rows. */}
          {(canExplain || onWatch) && (
            <div className="flex gap-3">
              {canExplain && (
                <button
                  type="button"
                  data-testid="hp-hits-toggle"
                  aria-expanded={isHitsOpen}
                  onClick={() => setIsHitsOpen((open) => !open)}
                  className="min-h-11 flex-1 touch-manipulation rounded-[4px] text-sm text-[#c3cad4] underline decoration-white/25 underline-offset-4 hp-big:min-h-12 hp-big:text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {isHitsOpen ? "Hide what hit you" : "What hit you"}
                </button>
              )}
              {onWatch && <WatchBack onWatch={onWatch} className="flex-1" />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
