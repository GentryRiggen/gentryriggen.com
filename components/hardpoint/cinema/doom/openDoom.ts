import type { SoundName } from "../../audio/sound";
import { lookOf } from "../../hangar/models/walkers.js";
import type { Cast } from "../falls/helpers";
import { type Look, openDoom as open } from "./doomStage";
import { type DoomId, playDoom } from "./scenes";

interface DoomOptions extends Cast {
  canvas: HTMLCanvasElement;
  doom: DoomId;
  onSound: (name: SoundName) => void;
  onLook: (look: Look) => void;
  onLive: () => void;
  onDone: () => void;
  onLost: () => void;
}

/** Plays a Walker's end on a clear canvas. Returns what stops it. */
export function openDoom({
  canvas,
  doom,
  who,
  stage,
  trophy,
  ...on
}: DoomOptions) {
  const { faction, neon } = lookOf(who.replace("them-", "you-"));
  return open({
    canvas,
    faction,
    neon,
    write: (set) => playDoom(doom, set, { who, stage, trophy }),
    ...on,
  });
}
