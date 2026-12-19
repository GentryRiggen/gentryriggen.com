"use client";

import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { commanderById, surnameOf } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { TROPHIES } from "@/lib/hardpoint/walker/trophies";
import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import { MUTED } from "../menu/look";
import { AMBER_BUTTON, DISPLAY } from "../styles";
import StoryScreen, { type FilmCue } from "./StoryScreen";

interface TrophyCardProps {
  trophy: CommanderId;
  faction: FactionId;
  /** How far your Walker is rebuilt. */
  stage: WalkerStageId;
  /** On with the game: its mark is on the kill board. */
  onDone: () => void;
}

/** Theirs goes dark and steps back; yours walks in, lit (0.75.0). */
const FILM_MS = 2900;
const CUES: readonly FilmCue[] = [
  { at: 300, sound: "scan" },
  { at: 900, sound: "dropout" },
  { at: 2050, sound: "stamp" },
];

/**
 * Your first win over a commander (0.43.0): a part of their Walker is
 * yours, and since 0.77.0 its mark goes on the Hangar's kill board (the
 * paintings can't show a part worn). Shown once, by the battle that won
 * it. Painted (0.75.0): their Walker, a light passing over it as the part
 * is marked; its lights go out and it falls back, and yours steps in front
 * of it.
 */
export default function TrophyCard({
  trophy,
  faction,
  stage,
  onDone,
}: TrophyCardProps) {
  const { name, line } = TROPHIES[trophy];
  const you = `you-${faction}` as const;
  const picture = (src: string, className = "") => (
    <Picture
      src={src}
      width={1040}
      height={1120}
      isPriority
      className={`${className} absolute inset-0 h-full w-full`}
    />
  );
  return (
    <StoryScreen
      id="hp-trophy"
      testId="hp-trophy-card"
      data={{ "data-trophy": trophy }}
      faction={faction}
      filmMs={FILM_MS}
      cues={CUES}
      film={
        <>
          <div className="hp-tr-theirs absolute inset-0 origin-bottom">
            {picture(stageArt(trophy, false))}
            {picture(stageArt(trophy, true), "hp-tr-lit")}
            <div className="absolute inset-0 overflow-hidden">
              <div className="hp-tr-glint absolute inset-y-0 w-[18%] -skew-x-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent)] mix-blend-screen" />
            </div>
          </div>
          <div className="hp-tr-yours absolute inset-0 origin-bottom">
            {picture(stageArt(you, true, stage))}
          </div>
          <div className="hp-tr-flash absolute top-[10%] left-[30%] size-[60%] rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,.5)_20%,rgba(255,255,255,.1)_45%,transparent_68%)]" />
        </>
      }
      eyebrow={`Taken from ${surnameOf(commanderById(trophy))}`}
      title={name}
      line={line}
    >
      <p data-testid="hp-trophy-board" className={`mt-2 text-sm ${MUTED}`}>
        Its mark goes on the kill board in the Hangar.
      </p>
      <button
        type="button"
        data-testid="hp-trophy-done"
        onClick={onDone}
        className={`${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-2xl font-semibold hp-big:min-h-16`}
      >
        Continue
      </button>
    </StoryScreen>
  );
}
