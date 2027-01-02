import type { Json, PlayerId } from "./types";
import { PLAYER_IDS } from "./types";

/** What everybody in a game knows of it, whoever runs it. */

/** Raised when two versions can't understand each other. */
export const PROTOCOL = 1;

export type Stage = "lobby" | "round" | "over";

export interface Room {
  players: readonly PlayerId[];
  /** Who looks this time; the next one along looks the time after. */
  seeker: PlayerId;
  stage: Stage;
  round: number;
  /** Gone for a moment: everything waits for them. */
  missing: readonly PlayerId[];
}

export const MAKER: PlayerId = 0;

/** Steps between two pictures of it for the others: about 20 a second. */
export const snapEvery = (ticks: number): number =>
  Math.max(1, Math.round(ticks / 20));
/** While nothing moves, a word now and then, to say it still works. */
export const BEAT_MS = 400;
/** Nothing heard for this long and it is broken. */
export const SILENT_MS = 3000;
/** Put down on purpose (another app, the lid shut): its wire may outlive it. */
export const ASLEEP_MS = 20_000;
/** How long everybody waits for one who is gone. */
export const WAIT_MS = 45_000;
/** A longer gap than this between two frames: this device was asleep. */
export const GAP_MS = 1000;
/** Steps in one frame at most; the rest of a hitch is let go. */
export const MOST_STEPS = 8;
/** What one device keeps of what it sent or did: two seconds of it. */
export const KEEP = 120;

const isPlayer = (v: unknown): v is PlayerId =>
  PLAYER_IDS.includes(v as PlayerId);
const players = (v: unknown): PlayerId[] | null =>
  Array.isArray(v) && v.length <= PLAYER_IDS.length && v.every(isPlayer)
    ? v
    : null;

/** Reads a room from another device; null if it isn't one. */
export function readRoom(raw: Json | undefined): Room | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw))
    return null;
  const all = players(raw.players);
  const missing = players(raw.missing);
  const { seeker, stage, round } = raw;
  return all &&
    missing &&
    isPlayer(seeker) &&
    (stage === "lobby" || stage === "round" || stage === "over") &&
    Number.isInteger(round)
    ? { players: all, missing, seeker, stage, round: round as number }
    : null;
}

/** Who looks after `seeker` has: each in turn, whoever has come or gone. */
export const nextSeeker = (
  all: readonly PlayerId[],
  seeker: PlayerId
): PlayerId => all.find((p) => p > seeker) ?? all[0] ?? MAKER;
