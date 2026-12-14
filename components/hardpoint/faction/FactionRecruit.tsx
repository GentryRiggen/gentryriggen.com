"use client";

import { useEffect } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import { LEADER_PITCH } from "@/lib/hardpoint/commander/leaderPitch";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { playSound } from "../audio/sound";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import { useTypewriter } from "../commander/useTypewriter";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";
import TopExit from "../menu/TopExit";
import FactionEmblem from "./FactionEmblem";
import { factionStyle } from "./factionStyle";

interface FactionRecruitProps {
  faction: FactionId;
  /** Joins: their starter becomes the deck you bring (0.23.2), then closes. */
  onJoin: () => void;
  /** Closes without switching. */
  onDone: () => void;
}

/**
 * A faction unlocks (0.15.0): its leader comes to recruit you, in their
 * own voice (smug or humble), with their trait and their starter deck.
 * The button joins (picks their starter); Enter does too. Close and
 * Escape only close.
 */
export default function FactionRecruit({
  faction,
  onJoin,
  onDone,
}: FactionRecruitProps) {
  const info = FACTIONS[faction];
  const leader = leaderOf(faction);
  const tone = factionStyle(faction);
  const words = LEADER_PITCH[faction];
  const typed = useTypewriter(words.recruit);

  useEffect(() => {
    playSound("sting");
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone();
      else if (event.key === "Enter") onJoin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone, onJoin]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-recruit-title"
      data-testid="hp-recruit"
      data-faction={faction}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#0b0f14] px-5 ${SAFE_INSETS}`}
    >
      <TopExit label="Close" testId="hp-recruit-close" onClick={onDone} />
      {/* safe-area-ok: a decorative wash of the faction's colour, nothing touchable */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 opacity-70 ${tone.header}`}
      />
      <div className="relative flex w-full max-w-sm flex-col items-center gap-3 text-center">
        <p
          className={`${DISPLAY} hp-rise text-sm font-bold tracking-[0.3em] text-[#e6edf0]/70 uppercase`}
        >
          Faction unlocked
        </p>
        <h2
          id="hp-recruit-title"
          className={`${DISPLAY} hp-slam mb-2 flex items-center gap-2 text-4xl leading-none font-black tracking-wide uppercase ${tone.text} drop-shadow-[0_3px_0_#0b0f14]`}
        >
          <FactionEmblem faction={faction} className="size-8" />
          {info.name}
        </h2>
        <div className="hp-enter mt-3 [animation-delay:150ms]">
          <div className="hp-bob">
            <div
              className={`relative size-44 overflow-hidden rounded-3xl ring-4 shadow-[0_24px_60px_rgba(0,0,0,.6)] ${tone.ring} ${PORTRAIT_TILE[leader.id]}`}
            >
              <Portrait
                id={leader.id}
                expression="gloat"
                className={PORTRAIT_FILL}
              />
            </div>
          </div>
        </div>
        <p
          className={`${DISPLAY} hp-enter text-2xl font-black text-[#e6edf0] [animation-delay:220ms]`}
        >
          {leader.name}
        </p>
        <div className="hp-enter relative w-full rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-4 py-3 text-left text-[#1a2028] shadow-[0_10px_30px_rgba(0,0,0,.5)] [animation-delay:280ms]">
          <span
            aria-hidden="true"
            className="absolute -top-2 left-1/2 block size-3.5 -translate-x-1/2 rotate-45 border-t-2 border-l-2 border-[#fca5a5] bg-[#fff7ed]"
          />
          <p
            data-testid="hp-recruit-line"
            aria-label={words.recruit}
            className={`${DISPLAY} min-h-[3rem] text-lg leading-snug font-bold`}
          >
            {typed.shown}
          </p>
        </div>
        <p className="hp-enter text-sm leading-snug text-[#e6edf0]/85 [animation-delay:340ms]">
          <span className={`${DISPLAY} font-bold ${tone.text}`}>
            {info.traitName}:
          </span>{" "}
          {info.traitRule}
        </p>
        <p className="hp-enter text-xs text-[#e6edf0]/60 [animation-delay:380ms]">
          Their starter deck, {STARTER_BY_FACTION[faction].name}, is ready. They
          climb their own ladder, from Recruit.
        </p>
        <button
          type="button"
          data-testid="hp-recruit-join"
          onClick={onJoin}
          className={`${AMBER_BUTTON} ${DISPLAY} hp-enter mt-2 min-h-14 w-full text-xl font-bold [animation-delay:440ms]`}
        >
          {words.join}
        </button>
      </div>
    </div>
  );
}
