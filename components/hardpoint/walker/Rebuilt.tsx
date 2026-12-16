"use client";

import { useEffect } from "react";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { YOUR_WALKER } from "@/lib/hardpoint/walker/names";
import {
  REBUILT_COPY,
  WALKER_STAGES,
  type WalkerStageId,
} from "@/lib/hardpoint/walker/stages";
import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import { factionStyle, NEON_VAR } from "../faction/factionStyle";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";

interface RebuiltProps {
  stage: Exclude<WalkerStageId, "wreck">;
  faction: FactionId;
  /** What you call it. */
  name?: string;
  onDone: () => void;
}

/** When the new Walker flashes in. */
const SWAP_MS = 1000;

/**
 * Your Walker reached a new stage (0.29.0): the old one, a flash, the new
 * one. Shown once, over the path, by the battle that earned it.
 */
export default function Rebuilt({
  stage,
  faction,
  name = YOUR_WALKER,
  onDone,
}: RebuiltProps) {
  const copy = REBUILT_COPY[stage];
  const old = WALKER_STAGES[WALKER_STAGES.indexOf(stage) - 1];
  const you = `you-${faction}` as const;

  useEffect(() => {
    const timer = window.setTimeout(() => playSound("stamp"), SWAP_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-rebuilt-title"
      aria-describedby="hp-rebuilt-line"
      data-testid="hp-rebuilt"
      data-stage={stage}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black text-[#eef2f7] ${NEON_VAR[faction]} ${SAFE_INSETS}`}
    >
      <div className="flex h-full flex-col items-center justify-center gap-5 p-6 hp-big:gap-8 landscape:flex-row landscape:gap-[4vw]">
        <div
          aria-hidden="true"
          className="relative aspect-[13/14] max-h-[62%] min-h-0 w-full max-w-[min(100%,58vh)] shrink landscape:h-full landscape:max-h-[92%] landscape:w-auto"
        >
          <Picture
            src={stageArt(you, true, old)}
            width={1040}
            height={1120}
            isPriority
            className="hp-rebuilt-old absolute inset-0 h-full w-full"
          />
          <Picture
            src={stageArt(you, true, stage)}
            width={1040}
            height={1120}
            isPriority
            className="hp-rebuilt-new absolute inset-0 h-full w-full"
          />
          <div className="hp-rebuilt-flash absolute inset-[-12%] bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,.55)_22%,rgba(255,255,255,.12)_48%,transparent_68%)]" />
        </div>
        <div className="hp-rebuilt-text w-full max-w-md text-center landscape:max-w-sm landscape:text-left">
          <p
            className={`text-sm font-medium hp-big:text-lg ${factionStyle(faction).text}`}
          >
            {name}
          </p>
          <h2
            id="hp-rebuilt-title"
            className={`${DISPLAY} text-6xl leading-[0.88] font-bold hp-big:text-8xl`}
          >
            {copy.title}
          </h2>
          <p
            id="hp-rebuilt-line"
            className="mt-3 text-base leading-snug text-balance text-[#dfe6f2] hp-big:text-xl"
          >
            {copy.line}
          </p>
          <button
            type="button"
            data-testid="hp-rebuilt-done"
            onClick={onDone}
            className={`${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-2xl font-bold hp-big:min-h-16`}
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
