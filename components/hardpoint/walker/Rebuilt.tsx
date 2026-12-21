"use client";

import type { FactionId } from "@/lib/hardpoint/battle/types";
import { YOUR_WALKER } from "@/lib/hardpoint/walker/names";
import {
  REBUILT_COPY,
  REBUILT_SAID,
  WALKER_STAGES,
  type WalkerStageId,
} from "@/lib/hardpoint/walker/stages";
import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import { AMBER_BUTTON, DISPLAY } from "../styles";
import StoryScreen, { type FilmCue } from "./StoryScreen";

interface RebuiltProps {
  stage: Exclude<WalkerStageId, "wreck">;
  faction: FactionId;
  /** What you call it. */
  name?: string;
  onDone: () => void;
}

/** The new one is built up over the old, from the feet (0.75.0). */
const FILM_MS = 2900;
const CUES: readonly FilmCue[] = [
  { at: 800, sound: "scan" },
  { at: 2050, sound: "stamp" },
  { at: 2150, sound: "powerUp" },
];

/**
 * Your Walker reached a new stage (0.29.0), shown once, over the path, by
 * the battle that earned it. Painted (0.75.0): the old one stands, dims, and
 * the new one is welded up over it from the feet in your faction's light,
 * then flashes lit.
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
  const picture = (of: WalkerStageId, className = "") => (
    <Picture
      src={stageArt(you, true, of)}
      width={1040}
      height={1120}
      isPriority
      className={`${className} absolute inset-0 h-full w-full`}
    />
  );

  return (
    <StoryScreen
      id="hp-rebuilt"
      testId="hp-rebuilt"
      data={{ "data-stage": stage }}
      faction={faction}
      filmMs={FILM_MS}
      cues={CUES}
      film={
        <>
          {picture(old, "hp-rb-old")}
          {picture(stage, "hp-rb-new")}
          <div className="hp-rb-weld absolute inset-x-[6%] h-0">
            <div className="absolute inset-x-0 -top-px h-[3px] bg-white shadow-[0_0_10px_3px_var(--hp-neon),0_0_34px_10px_var(--hp-neon)]" />
            <div className="absolute inset-x-[10%] -top-6 h-12 bg-[radial-gradient(ellipse_at_center,var(--hp-neon),transparent_70%)] opacity-60 mix-blend-screen" />
          </div>
          <div className="hp-rebuilt-flash absolute inset-[-12%] bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,.55)_22%,rgba(255,255,255,.12)_48%,transparent_68%)]" />
        </>
      }
      eyebrow={name}
      title={copy.title}
      line={copy.line}
      said={REBUILT_SAID[stage]}
    >
      <button
        type="button"
        data-testid="hp-rebuilt-done"
        onClick={onDone}
        className={`${AMBER_BUTTON} ${DISPLAY} mt-6 min-h-14 w-full text-2xl font-bold hp-big:min-h-16`}
      >
        Continue
      </button>
    </StoryScreen>
  );
}
