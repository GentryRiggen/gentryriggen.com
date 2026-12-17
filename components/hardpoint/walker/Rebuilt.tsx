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
import { AMBER_BUTTON, DISPLAY } from "../styles";
import StoryScreen from "./StoryScreen";
import { useStory } from "./useStory";

interface RebuiltProps {
  stage: Exclude<WalkerStageId, "wreck">;
  faction: FactionId;
  /** What you call it. */
  name?: string;
  onDone: () => void;
}

/** When the new Walker flashes in, in the pictures. */
const SWAP_MS = 1000;

/**
 * Your Walker reached a new stage (0.29.0), shown once, over the path, by
 * the battle that earned it: each stage its own scene (0.57.0,
 * cinema/story/rebuilds). In pictures: the old one, a flash, the new one.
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
  const story = useStory(you, { kind: "rebuilt", stage });
  const { isLost } = story;

  useEffect(() => {
    if (!isLost) return;
    const timer = window.setTimeout(() => playSound("stamp"), SWAP_MS);
    return () => window.clearTimeout(timer);
  }, [isLost]);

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
      story={story}
      wait={picture(old)}
      fallback={
        <>
          {picture(old, "hp-rebuilt-old")}
          {picture(stage, "hp-rebuilt-new")}
          <div className="hp-rebuilt-flash absolute inset-[-12%] bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,.55)_22%,rgba(255,255,255,.12)_48%,transparent_68%)]" />
        </>
      }
      eyebrow={name}
      title={copy.title}
      line={copy.line}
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
