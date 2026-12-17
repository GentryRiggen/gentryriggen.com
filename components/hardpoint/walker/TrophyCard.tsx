"use client";

import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { commanderById, surnameOf } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { TROPHIES } from "@/lib/hardpoint/walker/trophies";
import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import { AMBER_BUTTON, DISPLAY, GHOST_BUTTON } from "../styles";
import StoryScreen from "./StoryScreen";
import { useStory } from "./useStory";

interface TrophyCardProps {
  trophy: CommanderId;
  faction: FactionId;
  /** How far your Walker is rebuilt. */
  stage: WalkerStageId;
  /** Put it on now. */
  onWear: () => void;
  /** Leave it in the Hangar. */
  onDone: () => void;
}

/**
 * Your first win over a commander (0.43.0): a part of their Walker is
 * yours. Shown once, by the battle that won it: you see it go on (0.57.0,
 * cinema/story/trophies), or in pictures, where it came from.
 */
export default function TrophyCard({
  trophy,
  faction,
  stage,
  onWear,
  onDone,
}: TrophyCardProps) {
  const { name, line } = TROPHIES[trophy];
  const you = `you-${faction}` as const;
  const story = useStory(you, { kind: "trophy", stage, trophy });
  const picture = (src: string) => (
    <Picture
      src={src}
      width={1040}
      height={1120}
      isPriority
      className="absolute inset-0 h-full w-full"
    />
  );
  return (
    <StoryScreen
      id="hp-trophy"
      testId="hp-trophy-card"
      data={{ "data-trophy": trophy }}
      faction={faction}
      story={story}
      wait={picture(stageArt(you, true, stage))}
      fallback={picture(stageArt(trophy, true))}
      eyebrow={`Taken from ${surnameOf(commanderById(trophy))}`}
      title={name}
      line={line}
    >
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          data-testid="hp-trophy-wear"
          onClick={onWear}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-2xl font-semibold hp-big:min-h-16`}
        >
          Wear it
        </button>
        <button
          type="button"
          data-testid="hp-trophy-done"
          onClick={onDone}
          className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 w-full bg-black/60 text-xl`}
        >
          Keep it in the Hangar
        </button>
      </div>
    </StoryScreen>
  );
}
