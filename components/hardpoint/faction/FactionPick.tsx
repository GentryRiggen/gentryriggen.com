"use client";

import { useState } from "react";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import { LEADER_PITCH } from "@/lib/hardpoint/commander/leaderPitch";
import Portrait from "../commander/Portrait";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";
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
  /** Not yet: back to the title. The field shows again on the next Play. */
  onBack: () => void;
}

/** A tall, narrow cut that keeps the mask in the middle. */
const PORTRAIT_FACE =
  "pointer-events-none absolute inset-0 h-full w-full object-cover object-center";

interface PitchProps {
  faction: FactionId;
}

/** The picked leader's pitch, their trait and their faction's look. */
function Pitch({ faction }: PitchProps) {
  const info = FACTIONS[faction];
  const leader = leaderOf(faction);
  const tone = factionStyle(faction);
  const line = LEADER_PITCH[faction].pitch;
  const spoken = useSpokenLine(leader.id, line);
  return (
    <section
      data-testid="hp-pick-pitch"
      data-faction={faction}
      aria-live="polite"
      className="hp-land flex flex-col gap-3"
    >
      <div className="flex flex-col gap-1">
        <h2 className={`${HEADING} text-4xl md:text-6xl`}>
          <span className={tone.text}>{info.name}</span>
        </h2>
        <p className={`text-sm ${MUTED}`}>{info.identity}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <p
          data-testid="hp-pick-line"
          aria-label={line}
          className={`${HEADING} min-h-[2.5rem] text-xl md:text-2xl font-semibold`}
        >
          <SpokenText text={line} shown={spoken.shown} />
        </p>
        <p className={`text-sm ${MUTED}`}>{leader.name}</p>
      </div>
      <p className="border-t border-white/15 pt-3 text-sm leading-relaxed">
        <span className={`font-semibold ${tone.text}`}>{info.traitName}:</span>{" "}
        {info.traitRule}
      </p>
    </section>
  );
}

/**
 * Your first decision (0.15.0, back since 0.44.0), right after you climb into
 * your Walker: the four leaders stand in a row. Picking one shows their pitch
 * and their trait; the button makes it yours. The other factions join later, as you climb. Nothing glows to
 * steer the choice.
 */
export default function FactionPick({ onPick, onBack }: FactionPickProps) {
  const [picked, setPicked] = useState<FactionId | null>(null);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Who do you fight for?"
      data-testid="hp-faction-pick"
      className={`fixed inset-0 z-50 flex justify-center bg-[#070b11]/70 backdrop-blur-md text-[#eef2f7] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit label="Main menu" testId="hp-pick-back" onClick={onBack} />
      <div className="flex h-full w-full max-w-md flex-col gap-4 pt-12 sm:max-w-2xl landscape:max-h-[60rem] [@media(max-height:500px)]:max-w-none [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-6 [@media(max-height:500px)]:pt-11">
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <header className="flex shrink-0 flex-col gap-1.5">
            <h1
              className={`${HEADING} text-5xl md:text-7xl [@media(max-height:500px)]:text-4xl`}
            >
              Who do you fight for?
            </h1>
            <p className={`text-sm leading-snug ${MUTED}`}>
              Choose one to start. The others join you as you climb the ranks.
            </p>
          </header>
          <div
            role="radiogroup"
            aria-label="Factions"
            className="grid min-h-32 flex-1 grid-cols-4 gap-1.5 md:gap-3"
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
                  className={`${NEON_VAR[f]} ${FOCUS} relative h-full min-w-0 touch-manipulation overflow-hidden rounded-[6px] border bg-[#0b1118] transition-opacity ${
                    isPicked ? "border-[var(--hp-neon)]" : "border-white/15"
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
        </div>
        <div className="flex shrink-0 flex-col gap-4 [@media(max-height:500px)]:min-h-0 [@media(max-height:500px)]:w-[44%] [@media(max-height:500px)]:shrink">
          <div className="min-h-[13.5rem] md:min-h-[16rem] [@media(max-height:500px)]:min-h-0 [@media(max-height:500px)]:flex-1 [@media(max-height:500px)]:overflow-y-auto">
            {picked && <Pitch key={picked} faction={picked} />}
          </div>
          <button
            type="button"
            data-testid="hp-pick-confirm"
            disabled={!picked}
            onClick={() => picked && onPick(picked)}
            className={`${picked ? NEON_VAR[picked] : ""} ${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-[1.75rem] font-semibold disabled:opacity-40`}
          >
            {picked ? `Fight for ${FACTIONS[picked].short}` : "Pick one"}
          </button>
        </div>
      </div>
    </div>
  );
}
