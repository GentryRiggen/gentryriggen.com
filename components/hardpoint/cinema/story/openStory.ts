import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { SoundName } from "../../audio/sound";
import { lookOf } from "../../hangar/models/walkers.js";
import { openStage } from "../stage";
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

/** Plays a story on a canvas, and stays there. Returns what stops it. */
export function openStory({
  canvas,
  who,
  tale,
  onReveal,
  ...on
}: StoryOptions): () => void {
  const { faction, neon } = lookOf(who);
  const story =
    tale.kind === "rebuilt" ? REBUILDS[tale.stage] : fitTrophy(tale.trophy);
  return openStage({
    canvas,
    faction,
    neon,
    isFaded: true,
    write: (set) => story(set, { who, stage: tale.stage, onReveal }),
    onDone: () => undefined,
    ...on,
  });
}
