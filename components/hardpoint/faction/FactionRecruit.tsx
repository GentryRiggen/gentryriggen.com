"use client";

import { useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import { LEADER_PITCH } from "@/lib/hardpoint/commander/leaderPitch";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { playSound } from "../audio/sound";
import { isOnControl } from "../cinema/beats";
import BeatBar from "../cinema/BeatBar";
import { useBeats } from "../cinema/useBeats";
import { useTapGuard } from "../cinema/useTapGuard";
import { dealFace, rememberFace } from "../cinema/face/ways";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";
import { TYPE_MS } from "../commander/useTypewriter";
import FacePoster, { POSTER_WORDS } from "../menu/FacePoster";
import { HEADING, MUTED } from "../menu/look";
import TopExit from "../menu/TopExit";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { NEON_VAR, factionStyle } from "./factionStyle";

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
 * Two beats (0.64.0): their pitch, then the rest; a tap anywhere but on a
 * button ends the pitch. The button joins (picks their starter); Enter
 * does too, once the pitch is over. Close and Escape only close.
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
  const spoken = useSpokenLine(leader.id, words.recruit);
  const { finish } = spoken;
  const isReduced = usePrefersReducedMotion();
  const [way] = useState(() => dealFace("gloat", faction));
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    [{ id: "pitch", about: words.recruit.length * TYPE_MS }, { id: "join" }],
    { root: scene }
  );
  const { done, isLast } = beats;
  const isCut = beats.isCut("pitch");
  // Joining is the last beat's: a tap before then moves the scene on.
  const canJoin = useTapGuard(isLast);

  useEffect(() => {
    if (spoken.isDone) done("pitch");
  }, [done, spoken.isDone]);

  useEffect(() => {
    if (isCut) finish();
  }, [finish, isCut]);

  useEffect(() => rememberFace("gloat", way), [way]);

  useEffect(() => {
    playSound("sting");
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone();
      else if (event.key === "Enter" && canJoin && !isOnControl(event.target))
        onJoin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canJoin, onDone, onJoin]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-recruit-title"
      data-testid="hp-recruit"
      data-faction={faction}
      data-beat-at={beats.id}
      ref={scene}
      onClick={beats.onClick}
      className={`${NEON_VAR[faction]} fixed inset-0 z-50 flex justify-center overflow-hidden bg-black ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <FacePoster
        who={leader.id}
        expression="gloat"
        film={
          isReduced || isCut
            ? null
            : { way, from: null, to: "gloat", isOn: true }
        }
      />
      <BeatBar beats={beats.bar} />
      <TopExit label="Close" testId="hp-recruit-close" onClick={onDone} />
      <div className={POSTER_WORDS}>
        <div className="hp-land flex flex-col gap-1 [animation-delay:150ms]">
          <p className={`text-sm md:text-base ${MUTED}`}>Faction unlocked</p>
          <h2
            id="hp-recruit-title"
            className={`${HEADING} text-6xl hp-big:text-8xl`}
          >
            <span className={tone.text}>{info.name}</span>
          </h2>
        </div>
        <div className="hp-land flex flex-col gap-1.5 [animation-delay:280ms]">
          <p
            data-testid="hp-recruit-line"
            aria-label={words.recruit}
            className={`${HEADING} min-h-[3.75rem] text-2xl font-semibold hp-big:min-h-[5rem] hp-big:text-4xl`}
          >
            <SpokenText text={words.recruit} shown={spoken.shown} />
          </p>
          <p className={`text-sm md:text-base ${MUTED}`}>{leader.name}</p>
        </div>
        <div className="hp-land flex flex-col gap-2 border-t border-[#262b33] pt-4 text-sm leading-relaxed [animation-delay:340ms] md:text-base">
          <p>
            <span className={`font-semibold ${tone.text}`}>
              {info.traitName}:
            </span>{" "}
            {info.traitRule}
          </p>
          <p className={MUTED}>
            Their starter deck, {STARTER_BY_FACTION[faction].name}, is ready.
            They climb their own ladder, from Recruit.
          </p>
        </div>
        <button
          type="button"
          data-testid="hp-recruit-join"
          onClick={onJoin}
          tabIndex={canJoin ? 0 : -1}
          className={`${AMBER_BUTTON} ${DISPLAY} hp-land min-h-14 w-full shrink-0 text-[1.75rem] font-semibold [animation-delay:440ms] hp-big:min-h-16 hp-big:max-w-md hp-big:text-3xl ${canJoin ? "" : "pointer-events-none"}`}
        >
          {words.join}
        </button>
      </div>
    </div>
  );
}
