"use client";

import { useState } from "react";
import { cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import { LEADER_PITCH } from "@/lib/hardpoint/commander/leaderPitch";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { factionGuides } from "@/lib/hardpoint/guide";
import CardBack from "../battle/CardBack";
import CardFace from "../battle/CardFace";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import { useTypewriter } from "../commander/useTypewriter";
import TopExit from "../menu/TopExit";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import FactionEmblem from "./FactionEmblem";
import { factionStyle } from "./factionStyle";

interface FactionPickProps {
  onPick: (faction: FactionId) => void;
}

/** Each leader bobs on its own beat, so the row never moves as one. */
const BOB_DELAY = [
  "[animation-delay:0s]",
  "[animation-delay:-1.3s]",
  "[animation-delay:-2.6s]",
  "[animation-delay:-3.9s]",
];

/** A faction's own cards, cheapest first, as the pick shows them. */
function ownCards(faction: FactionId): readonly CardId[] {
  return factionGuides().find((g) => g.id === faction)?.cards ?? [];
}

interface PitchProps {
  faction: FactionId;
}

/** The picked leader's pitch, their trait and their faction's look. */
function Pitch({ faction }: PitchProps) {
  const info = FACTIONS[faction];
  const leader = leaderOf(faction);
  const tone = factionStyle(faction);
  const line = LEADER_PITCH[faction].pitch;
  const typed = useTypewriter(line);
  const own = ownCards(faction);
  const showcase = own[own.length - 1];
  return (
    <section
      data-testid="hp-pick-pitch"
      data-faction={faction}
      aria-live="polite"
      className={`hp-rise flex flex-col overflow-hidden rounded-2xl border-2 bg-[#0b0f14]/85 shadow-[0_12px_32px_rgba(0,0,0,.55)] ${tone.border}`}
    >
      <p
        className={`${DISPLAY} flex items-center gap-2 px-3 py-2 text-lg font-black tracking-wide uppercase ${tone.header} ${tone.text}`}
      >
        <FactionEmblem faction={faction} className="size-5" />
        {info.name}
        <span className="ml-auto text-xs font-bold normal-case opacity-80">
          {info.identity}
        </span>
      </p>
      <div className="flex flex-col gap-3 p-3">
        <div className="relative rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-3 py-2 text-[#1a2028] shadow-[0_8px_20px_rgba(0,0,0,.45)]">
          <p
            className={`${DISPLAY} text-xs font-bold tracking-wide text-[#991b1b] uppercase`}
          >
            {leader.name}
          </p>
          <p
            data-testid="hp-pick-line"
            aria-label={line}
            className={`${DISPLAY} min-h-[2.75rem] text-base leading-snug font-bold`}
          >
            {typed.shown}
          </p>
        </div>
        <p className="text-sm leading-snug text-[#e6edf0]/90">
          <span className={`${DISPLAY} font-bold ${tone.text}`}>
            {info.traitName}:
          </span>{" "}
          {info.traitRule}
        </p>
        <div className="flex items-end gap-3">
          <span className="relative block aspect-[3/4] w-16 shrink-0">
            <CardBack cost={3} faction={faction} owner={null} />
          </span>
          {showcase && (
            <span className="relative block aspect-[3/4] w-16 shrink-0">
              <CardFace unit={showcase} size="hand" owner={null} />
            </span>
          )}
          <p className="min-w-0 flex-1 text-xs leading-snug text-[#e6edf0]/70">
            <span className="font-semibold text-[#e6edf0]/85">
              Starter deck: {STARTER_BY_FACTION[faction].name}.
            </span>{" "}
            Its own cards: {own.map((id) => cardDef(id).name).join(", ")}.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * First launch (0.15.0): the four leaders bob in a row. Picking one shows
 * their pitch, their trait and their faction's look; the button makes it
 * yours. The other factions join later, as you climb. Nothing glows to
 * steer the choice.
 */
export default function FactionPick({ onPick }: FactionPickProps) {
  const [picked, setPicked] = useState<FactionId | null>(null);
  return (
    <main
      data-testid="hp-faction-pick"
      className={`relative flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {/* No faction yet, so nowhere in the game to go back to: home. */}
      <TopExit label="Home" testId="hp-pick-home" href="/" />
      <div className="flex w-full max-w-md flex-col gap-4 sm:max-w-xl">
        <header className="hp-rise flex flex-col items-center gap-1 pt-14 text-center">
          <p
            className={`${DISPLAY} text-xs font-bold tracking-[0.3em] text-[#e6edf0]/55 uppercase`}
          >
            Hardpoint
          </p>
          <h1
            className={`${DISPLAY} text-4xl font-black tracking-wide text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]`}
          >
            Choose your faction
          </h1>
          <p className="max-w-xs text-sm text-[#e6edf0]/70">
            You fight for one to start. The others join you as you climb the
            ranks.
          </p>
        </header>
        <div
          role="radiogroup"
          aria-label="Factions"
          className="grid grid-cols-4 gap-2"
        >
          {FACTION_IDS.map((f, i) => {
            const leader = leaderOf(f);
            const tone = factionStyle(f);
            const isPicked = f === picked;
            return (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={isPicked}
                aria-label={`${leader.name}, ${FACTIONS[f].name}`}
                data-testid={`hp-pick-${f}`}
                onClick={() => setPicked(f)}
                className={`flex min-w-0 touch-manipulation flex-col items-center gap-1.5 rounded-2xl p-1 transition-opacity focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                  picked && !isPicked ? "opacity-55" : ""
                }`}
              >
                <span className={`hp-bob block w-full ${BOB_DELAY[i]}`}>
                  <span
                    className={`relative block aspect-[4/5] w-full overflow-hidden rounded-2xl ring-2 shadow-[0_10px_24px_rgba(0,0,0,.55)] ${PORTRAIT_TILE[leader.id]} ${
                      isPicked ? `${tone.ring} ring-4` : "ring-[#334155]"
                    }`}
                  >
                    <Portrait
                      id={leader.id}
                      expression={isPicked ? "gloat" : "smug"}
                      className={PORTRAIT_FILL}
                    />
                  </span>
                </span>
                <span
                  className={`${DISPLAY} max-w-full text-[10px] leading-tight font-bold tracking-tighter whitespace-nowrap uppercase min-[400px]:text-xs min-[400px]:tracking-tight ${tone.text}`}
                >
                  {FACTIONS[f].short}
                </span>
              </button>
            );
          })}
        </div>
        {picked ? (
          <Pitch key={picked} faction={picked} />
        ) : (
          <p className="text-center text-sm text-[#e6edf0]/55">
            Each leader has a pitch. Hear them out.
          </p>
        )}
        <button
          type="button"
          data-testid="hp-pick-confirm"
          disabled={!picked}
          onClick={() => picked && onPick(picked)}
          className={`${AMBER_BUTTON} ${DISPLAY} mt-auto min-h-14 shrink-0 text-xl font-black tracking-wide uppercase disabled:opacity-40`}
        >
          {picked ? `Fight for ${FACTIONS[picked].short}` : "Pick a faction"}
        </button>
      </div>
    </main>
  );
}
