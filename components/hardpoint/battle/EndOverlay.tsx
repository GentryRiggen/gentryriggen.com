"use client";

import { useState } from "react";
import { type HitGroup, hitLine } from "@/lib/hardpoint/battle/hitLog";
import type { Side } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import TopExit from "../menu/TopExit";
import BestChain, { type BestChainProps } from "./BestChain";
import { AMBER_BUTTON, DISPLAY, GHOST_BUTTON, SAFE_INSETS } from "../styles";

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
      className="hp-rise mt-4 flex flex-col gap-1.5 rounded-2xl border-2 border-[#334155] bg-[#0b0f14]/80 p-3 text-left text-sm leading-snug text-[#e6edf0]/90 hp-big:mt-6 hp-big:gap-2.5 hp-big:p-5 hp-big:text-lg"
    >
      {hits.map((hit) => (
        <li key={hitLine(hit)} className="flex gap-2">
          <span aria-hidden="true" className="text-[#f87171]">
            ▸
          </span>
          {hitLine(hit)}
        </li>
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
      className="hp-rise mb-4 flex items-end gap-3 hp-big:mb-6 hp-big:gap-5"
    >
      <span
        className={`relative block size-24 shrink-0 overflow-hidden rounded-2xl ring-4 hp-big:size-40 hp-big:rounded-3xl ring-[#7f1d1d] shadow-[0_12px_30px_rgba(0,0,0,.6)] ${PORTRAIT_TILE[commander.id]}`}
      >
        <Portrait
          id={commander.id}
          expression="gloat"
          className={PORTRAIT_FILL}
        />
      </span>
      <div className="relative mb-3 flex-1 rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-3 py-2 hp-big:mb-6 hp-big:px-5 hp-big:py-4 text-left text-[#1a2028] shadow-[0_8px_24px_rgba(0,0,0,.55)]">
        <span
          aria-hidden="true"
          className="absolute bottom-3 -left-2 block size-3.5 rotate-45 border-b-2 border-l-2 border-[#fca5a5] bg-[#fff7ed]"
        />
        <p
          className={`${DISPLAY} text-xs font-bold text-[#991b1b] uppercase hp-big:text-base`}
        >
          {commander.name}
        </p>
        <p
          className={`${DISPLAY} text-base leading-snug font-bold hp-big:text-2xl`}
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
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0b0f14]/75 px-6 backdrop-blur-[2px] ${SAFE_INSETS}`}
    >
      <TopExit label="Back" testId="hp-end-back" onClick={onDone} />
      <div className="my-auto flex w-full max-w-sm flex-col py-16 hp-big:max-w-xl">
        {!isWin && commander && gloat && (
          <Gloat commander={commander} line={gloat} />
        )}
        <div className="hp-rise w-full max-w-sm rounded-3xl border-2 border-[#d97706] bg-[#1a232d] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)] hp-big:max-w-xl hp-big:p-10">
          <h2
            id="hp-end-title"
            className={`${DISPLAY} text-5xl font-black tracking-wide hp-big:text-7xl ${
              isWin
                ? "text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]"
                : "text-[#f87171] drop-shadow-[0_3px_0_#450a0a]"
            }`}
          >
            {isWin ? "VICTORY" : "DEFEATED"}
          </h2>
          <p className="mt-2 text-base text-[#e6edf0]/85 hp-big:mt-4 hp-big:text-xl">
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
              className={`${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-xl font-bold hp-big:mt-8 hp-big:min-h-16 hp-big:text-2xl`}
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
                : `${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-xl font-bold hp-big:mt-8 hp-big:min-h-16 hp-big:text-2xl`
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
              className="mt-3 min-h-11 w-full touch-manipulation rounded-xl text-sm font-semibold text-[#7dd3fc] hp-big:mt-4 hp-big:min-h-12 hp-big:text-lg underline decoration-[#7dd3fc]/50 underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
            >
              {isHitsOpen ? "Hide what hit you" : "What hit you"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
