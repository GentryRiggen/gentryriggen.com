import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { SoundName } from "../../audio/sound";
import { lookOf } from "../../hangar/models/walkers.js";
import { openStage, type StageControl } from "../stage";
import { REBUILDS } from "./rebuilds";
import { fitTrophy } from "./trophies";

/** Your Walker reaching a stage, or a part you won going on. */
export type Tale =
  | { kind: "rebuilt"; stage: Exclude<WalkerStageId, "wreck"> }
  | { kind: "trophy"; stage: WalkerStageId; trophy: CommanderId };

interface StoryOptions {
  canvas: HTMLCanvasElement;
  who: string;
  tale: Tale;
  onSound: (name: SoundName) => void;
  onLive: () => void;
  onReveal: () => void;
  onLost: () => void;
}

/** A story playing: `reveal` plays it on to the moment the words come. */
export interface StoryControl {
  close: () => void;
  reveal: () => void;
}

/** Plays a story on a canvas, and stays there. */
export function openStory({
  canvas,
  who,
  tale,
  onReveal,
  ...on
}: StoryOptions): StoryControl {
  const { faction, neon } = lookOf(who);
  const story =
    tale.kind === "rebuilt" ? REBUILDS[tale.stage] : fitTrophy(tale.trophy);
  let isRevealed = false;
  const reveal = () => {
    isRevealed = true;
    onReveal();
  };
  const stage: StageControl = openStage({
    canvas,
    faction,
    neon,
    isFaded: true,
    write: (set) => story(set, { who, stage: tale.stage, onReveal: reveal }),
    onDone: () => undefined,
    ...on,
  });
  return {
    close: stage.close,
    reveal: () => stage.rush(() => isRevealed),
  };
}
