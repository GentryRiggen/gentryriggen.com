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
import Portrait from "../commander/Portrait";
import { useTypewriter } from "../commander/useTypewriter";
import TopExit from "../menu/TopExit";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { FOCUS, HEADING, MUTED } from "../menu/look";
import { NEON_VAR, factionStyle } from "./factionStyle";

interface FactionPickProps {
  onPick: (faction: FactionId) => void;
}

/** A faction's own cards, cheapest first, as the pick shows them. */
function ownCards(faction: FactionId): readonly CardId[] {
  return factionGuides().find((g) => g.id === faction)?.cards ?? [];
}

/** A tall, narrow cut that keeps the mask in the middle. */
const PORTRAIT_FACE =
  "pointer-events-none absolute inset-x-0 top-0 h-[92%] w-full object-cover object-center";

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
      className="hp-land flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 className={`${HEADING} text-5xl md:text-6xl`}>
          <span className={tone.text}>{info.name}</span>
        </h2>
        <p className={`text-sm ${MUTED}`}>{info.identity}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <p
          data-testid="hp-pick-line"
          aria-label={line}
          className={`${HEADING} min-h-[3rem] text-2xl font-semibold`}
        >
          {typed.shown}
        </p>
        <p className={`text-sm ${MUTED}`}>{leader.name}</p>
      </div>
      <p className="border-t border-[#262b33] pt-4 text-sm leading-relaxed">
        <span className={`font-semibold ${tone.text}`}>{info.traitName}:</span>{" "}
        {info.traitRule}
      </p>
      <div className="flex items-center gap-3">
        <span className="relative block aspect-[3/4] w-20 shrink-0">
          <CardBack cost={3} faction={faction} owner={null} />
        </span>
        {showcase && (
          <span className="relative block aspect-[3/4] w-20 shrink-0">
            <CardFace unit={showcase} size="hand" owner={null} />
          </span>
        )}
        <p className={`min-w-0 flex-1 text-xs leading-relaxed ${MUTED}`}>
          <span className="text-[#eef2f7]">
            Starter deck: {STARTER_BY_FACTION[faction].name}.
          </span>{" "}
          Its own cards: {own.map((id) => cardDef(id).name).join(", ")}.
        </p>
      </div>
    </section>
  );
}

/**
 * First launch (0.15.0): the four leaders stand in a row. Picking one shows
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
      <div className="flex h-fit min-h-full w-full max-w-md flex-col gap-5 sm:max-w-xl">
        <header className="flex flex-col gap-2 pt-14">
          <h1 className={`${HEADING} text-5xl md:text-7xl`}>
            Choose your faction
          </h1>
          <p className={`max-w-prose text-sm leading-relaxed ${MUTED}`}>
            You fight for one to start. The others join you as you climb the
            ranks.
          </p>
        </header>
        <div
          role="radiogroup"
          aria-label="Factions"
          className="grid grid-cols-4 gap-1.5 md:gap-3"
        >
          {FACTION_IDS.map((f) => {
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
                className={`${NEON_VAR[f]} ${FOCUS} relative aspect-[9/20] min-w-0 touch-manipulation overflow-hidden rounded-[4px] border bg-black transition-opacity min-[700px]:aspect-[3/4] ${
                  isPicked ? "border-[var(--hp-neon)]" : "border-[#262b33]"
                } ${picked && !isPicked ? "opacity-50" : ""}`}
              >
                <Portrait
                  id={leader.id}
                  expression={isPicked ? "gloat" : "smug"}
                  className={PORTRAIT_FACE}
                />
                <span
                  className={`pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,#000_35%,transparent)] pt-10 pb-2.5 text-center ${DISPLAY} text-lg leading-none font-semibold whitespace-nowrap min-[700px]:text-2xl ${tone.text}`}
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
          <p className="text-sm text-[#98a2b0]">
            Each leader has a pitch. Hear them out.
          </p>
        )}
        <button
          type="button"
          data-testid="hp-pick-confirm"
          disabled={!picked}
          onClick={() => picked && onPick(picked)}
          className={`${picked ? NEON_VAR[picked] : ""} ${AMBER_BUTTON} ${DISPLAY} mt-auto min-h-14 shrink-0 text-[1.75rem] font-semibold disabled:opacity-40`}
        >
          {picked ? `Fight for ${FACTIONS[picked].short}` : "Pick a faction"}
        </button>
      </div>
    </main>
  );
}
