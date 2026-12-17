import type { SoundName } from "../../audio/sound";
import { sceneSpeed } from "../speed";
import { openStage } from "../stage";
import { lookOf } from "../../hangar/models/walkers.js";
import type { Cast } from "./helpers";
import { playScene, type SceneId } from "./scenes";

interface FallOptions extends Cast {
  canvas: HTMLCanvasElement;
  fall: SceneId;
  onSound: (name: SoundName) => void;
  onLive: () => void;
  onDone: () => void;
  onLost: () => void;
}

/** Plays a fall on a canvas. Returns what stops it. */
export function openFall({
  canvas,
  fall,
  who,
  stage,
  trophy,
  ...on
}: FallOptions): () => void {
  const { faction, neon } = lookOf(who.replace("them-", "you-"));
  return openStage({
    canvas,
    faction,
    neon,
    speed: sceneSpeed,
    write: (set) => playScene(fall, set, { who, stage, trophy }),
    ...on,
  });
}
