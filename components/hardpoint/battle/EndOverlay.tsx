"use client";

import { useState } from "react";
import { type HitGroup, hitLine } from "@/lib/hardpoint/battle/hitLog";
import type { Side } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import { NEON_TEXT, factionStyle } from "../faction/factionStyle";
import TopExit from "../menu/TopExit";
import BestChain, { type BestChainProps } from "./BestChain";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  PANEL,
  SAFE_INSETS,
} from "../styles";

interface EndOverlayProps {
  winner: Side;
  rounds: number;
  enemyName: string;
  doneLabel: string;
  onDone: () => void;
  /** Who beat you, to gloat over it (with `gloat`, what they say). */
  commander?: Commander | null;
  gloat?: string | null;
  /**
   * The biggest hits you took (0.16.0): a lost battle offers them, opt in,
   * as "What hit you". Facts only, never advice.
   */
  hits?: readonly HitGroup[];
  /** Your best chain of the battle, if you made one (0.26.0). */
  bestChain?: BestChainProps["best"];
  /** Fight the same battle again (a drill): an "Again" button. */
  onAgain?: () => void;
}

interface WhatHitYouProps {
  hits: readonly HitGroup[];
}

/** The three biggest hits you took, as plain facts. */
function WhatHitYou({ hits }: WhatHitYouProps) {
  return (
    <ul
      data-testid="hp-hits"
      className={`${PANEL} mt-5 flex flex-col gap-2 p-4 text-left text-sm leading-snug hp-rise hp-big:gap-3 hp-big:p-5 hp-big:text-lg`}
    >
      {hits.map((hit) => (
        <li key={hitLine(hit)}>{hitLine(hit)}</li>
      ))}
    </ul>
  );
}

interface GloatProps {
  commander: Commander;
  line: string;
}

/** The commander who beat you, grinning, with a parting shot. */
function Gloat({ commander, line }: GloatProps) {
  return (
    <div
      data-testid="hp-gloat"
      className="hp-rise mb-8 flex items-center gap-4 hp-big:mb-12 hp-big:gap-6"
    >
      <span
        className={`relative block h-32 w-24 shrink-0 overflow-hidden rounded-[4px] border hp-big:h-56 hp-big:w-44 ${factionStyle(commander.faction).border} ${PORTRAIT_TILE[commander.id]}`}
      >
        <Portrait
          id={commander.id}
          expression="gloat"
          className={PORTRAIT_FILL}
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-[#98a2b0] hp-big:text-lg">
          {commander.name}
        </p>
        <p
          className={`${DISPLAY} mt-1 text-[26px] leading-[1.05] font-semibold text-pretty text-white hp-big:text-[44px]`}
        >
          {line}
        </p>
      </div>
    </div>
  );
}

/** Victory or defeat, then back to the battle picker. */
export default function EndOverlay({
  winner,
  rounds,
  enemyName,
  doneLabel,
  onDone,
  commander = null,
  gloat = null,
  hits = [],
  bestChain = null,
  onAgain,
}: EndOverlayProps) {
  const isWin = winner === "player";
  const [isHitsOpen, setIsHitsOpen] = useState(false);
  const canExplain = !isWin && hits.length > 0;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-end-title"
      data-testid="hp-end"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/90 ${SAFE_INSETS}`}
    >
      <TopExit label="Back" testId="hp-end-back" onClick={onDone} />
      <div className="my-auto flex w-full max-w-md flex-col px-5 py-16 hp-big:max-w-xl">
        {!isWin && commander && gloat && (
          <Gloat commander={commander} line={gloat} />
        )}
        <div className="hp-rise w-full">
          <h2
            id="hp-end-title"
            className={`${DISPLAY} text-[84px] leading-[0.85] font-bold hp-big:text-[140px] ${
              isWin ? NEON_TEXT : "text-[#ff1f5a]"
            }`}
          >
            {isWin ? "Victory" : "Defeated"}
          </h2>
          <p className="mt-4 text-base leading-snug text-[#98a2b0] hp-big:mt-6 hp-big:text-xl">
            {isWin
              ? `${enemyName}'s Command Walker is down after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`
              : `${enemyName} toppled your Command Walker after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`}
          </p>
          <BestChain best={bestChain} />
          {canExplain && isHitsOpen && <WhatHitYou hits={hits} />}
          {onAgain && (
            <button
              type="button"
              data-testid="hp-end-again"
              onClick={onAgain}
              className={`${AMBER_BUTTON} ${DISPLAY} mt-7 min-h-14 w-full text-[26px] leading-none font-semibold hp-big:mt-10 hp-big:min-h-[4.5rem] hp-big:text-[34px]`}
            >
              Again
            </button>
          )}
          <button
            type="button"
            data-testid="hp-end-done"
            onClick={onDone}
            className={
              onAgain
                ? `${GHOST_BUTTON} mt-3 min-h-12 w-full text-base hp-big:min-h-14 hp-big:text-lg`
                : `${AMBER_BUTTON} ${DISPLAY} mt-7 min-h-14 w-full text-[26px] leading-none font-semibold hp-big:mt-10 hp-big:min-h-[4.5rem] hp-big:text-[34px]`
            }
          >
            {doneLabel}
          </button>
          {canExplain && (
            <button
              type="button"
              data-testid="hp-hits-toggle"
              aria-expanded={isHitsOpen}
              onClick={() => setIsHitsOpen((open) => !open)}
              className="mt-3 min-h-11 w-full touch-manipulation rounded-[2px] text-sm text-[#98a2b0] underline decoration-[#3a414c] underline-offset-4 hp-big:mt-4 hp-big:min-h-12 hp-big:text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isHitsOpen ? "Hide what hit you" : "What hit you"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
