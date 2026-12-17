import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { SoundName } from "../../audio/sound";
import { deal, loadSeen, nextSeen, saveSeen } from "../deal";

/**
 * How a commander's picture goes over to another one (0.57.0): how they
 * lose the link when you beat them, and how they come on to gloat. One is
 * picked each time, and none comes round again until you have seen them all.
 */
export const FACE_WAYS = [
  "glitch",
  "roll",
  "tube",
  "crack",
  "snow",
  "lights",
  "burn",
  "blast",
  "blocks",
] as const;
export type FaceWay = (typeof FACE_WAYS)[number];

/** What you hear as it starts. */
export const FACE_SOUND: Readonly<Record<FaceWay, SoundName>> = {
  glitch: "emp",
  roll: "blip",
  tube: "blocked",
  crack: "hit",
  snow: "emp",
  lights: "charge",
  burn: "fireRattlers",
  blast: "boom",
  blocks: "wreck",
};

const BY_FACTION: Readonly<Record<FactionId, readonly FaceWay[]>> = {
  brass: ["crack", "roll"],
  rattlers: ["blast", "burn"],
  quiet: ["lights", "snow"],
  overwatch: ["tube", "glitch"],
};

/** Coming on from black, there is no picture yet to crack. */
const NOT_TO_GLOAT: readonly FaceWay[] = ["crack"];

export type FaceMoment = "goodbye" | "gloat";

const keyOf = (moment: FaceMoment) =>
  moment === "goodbye" ? "hardpoint:goodbyes" : "hardpoint:gloats";

const waysFor = (moment: FaceMoment) =>
  FACE_WAYS.filter((id) => moment === "goodbye" || !NOT_TO_GLOAT.includes(id));

/** Test hooks: the next one, whatever happened. */
let forced: FaceWay | null = null;
export const forceFace = (id: FaceWay | null): void => {
  forced = id;
};

export function pickFace(
  moment: FaceMoment,
  faction: FactionId,
  seed: number,
  seen: readonly FaceWay[]
): FaceWay {
  if (forced) return forced;
  return deal({ all: waysFor(moment), fits: BY_FACTION[faction], seed }, seen);
}

export const dealFace = (moment: FaceMoment, faction: FactionId): FaceWay =>
  pickFace(
    moment,
    faction,
    Math.floor(Math.random() * 1e6),
    loadSeen(keyOf(moment), FACE_WAYS)
  );

/** Shown: it waits its turn again. */
export function rememberFace(moment: FaceMoment, way: FaceWay): void {
  const key = keyOf(moment);
  saveSeen(key, nextSeen(waysFor(moment), loadSeen(key, FACE_WAYS), way));
}
