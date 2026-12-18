"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  type HitGroup,
  hitLine,
  hitPlace,
} from "@/lib/hardpoint/battle/hitLog";
import type { Side } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";
import BeatBar from "../cinema/BeatBar";
import { useBeats } from "../cinema/useBeats";
import { useTapGuard } from "../cinema/useTapGuard";
import { dealFace, rememberFace } from "../cinema/face/ways";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { NEON_TEXT } from "../faction/factionStyle";
import FacePoster, { POSTER_WORDS } from "../menu/FacePoster";
import TopExit from "../menu/TopExit";
import BestChain, { type BestChainProps } from "./BestChain";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  PANEL,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { paced } from "@/lib/hardpoint/voice/pace";

interface EndOverlayProps {
  winner: Side;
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
  /** The beats before it (the fall), for the bar (0.64.0). */
  beatsBefore?: number;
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
 * Defeat (or a victory with no one to show for it). A commander who beat
 * you fills the screen, grinning, with a parting shot (0.32.0): losing is a
 * scene too, and it makes you want the next one. Their line is a beat
 * (0.64.0): a tap anywhere but on a button ends it.
 */

/** How long a letter of their line takes, for the bar. */
const MS_PER_CHAR = paced(45);

/** Its beats: their line, if they have one, then the result. */
export const endBeats = (isGloating: boolean): number => (isGloating ? 2 : 1);
export default function EndOverlay({
  winner,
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
  beatsBefore = 0,
}: EndOverlayProps) {
  const isWin = winner === "player";
  const [isHitsOpen, setIsHitsOpen] = useState(isExplained);
  const canExplain = !isWin && hits.length > 0;
  const isGloating = !isWin && commander !== null;
  const speaker = isGloating ? commander.id : null;
  const isReduced = usePrefersReducedMotion();
  // How they come on to say it (0.57.0): another way every time.
  const [way] = useState(() =>
    commander && !isWin ? dealFace("gloat", commander.faction) : null
  );

  useEffect(() => {
    if (way) rememberFace("gloat", way);
  }, [way]);

  const spoken = useSpokenLine(speaker, gloat ?? "");
  const { finish } = spoken;
  const isSaying = isGloating && !!gloat;
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    isSaying
      ? [
          { id: "gloat", about: (gloat ?? "").length * MS_PER_CHAR },
          { id: "end" },
        ]
      : [{ id: "end" }],
    { root: scene }
  );
  const { done } = beats;
  const isGloatCut = beats.isCut("gloat");
  // Its buttons are the last beat's: a tap before then moves the scene on.
  const canTap = useTapGuard(beats.isLast);

  useEffect(() => {
    if (spoken.isDone) done("gloat");
  }, [done, spoken.isDone]);

  useEffect(() => {
    if (isGloatCut) finish();
  }, [finish, isGloatCut]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-end-title"
      data-testid="hp-end"
      data-beat-at={beats.id}
      ref={scene}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 flex justify-center overflow-hidden bg-black ${SAFE_BOTTOM} ${SAFE_SIDES} ${SAFE_TOP}`}
    >
      {!commander && picture}
      {isGloating && (
        <FacePoster
          who={commander.id}
          expression="gloat"
          film={
            way && !isReduced && !isGloatCut
              ? { way, from: null, to: "gloat", isOn: true }
              : null
          }
        />
      )}
      {(isSaying || beatsBefore > 0) && (
        <BeatBar beats={beats.bar} before={beatsBefore} />
      )}
      <TopExit label="Back" testId="hp-end-back" onClick={onDone} />
      <div className={POSTER_WORDS}>
        {isGloating && gloat && (
          <div data-testid="hp-gloat" className="hp-rise">
            <p className="text-sm text-[#dfe6f2] [text-shadow:0_0_12px_#000] hp-big:text-lg">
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
          className={`${DISPLAY} hp-land text-[min(6rem,26vw)] leading-[0.85] font-bold [@media(max-height:480px)]:text-[3.5rem] hp-big:text-[9rem] ${
            isWin ? NEON_TEXT : "text-[#ff3b1f]"
          }`}
        >
          {isWin ? "Victory" : "Defeated"}
        </h2>
        <p className="text-sm leading-snug text-[#98a2b0] hp-big:text-lg">
          {isWin
            ? `${enemyName}'s Command Walker is down after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`
            : `${ownName} fell after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`}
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
                ? `${GHOST_BUTTON} min-h-12 w-full bg-black/60 text-base hp-big:min-h-14 hp-big:text-lg`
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
              className={`${GHOST_BUTTON} min-h-12 w-full bg-black/60 text-base hp-big:min-h-14 hp-big:text-lg`}
            >
              {retryRound
                ? `Try round ${retryRound} again`
                : "Try that turn again"}
            </button>
          )}
          {canExplain && (
            <button
              type="button"
              data-testid="hp-hits-toggle"
              aria-expanded={isHitsOpen}
              onClick={() => setIsHitsOpen((open) => !open)}
              className="min-h-11 w-full touch-manipulation rounded-[2px] text-sm text-[#98a2b0] underline decoration-[#3a414c] underline-offset-4 hp-big:min-h-12 hp-big:text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isHitsOpen ? "Hide what hit you" : "What hit you"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
