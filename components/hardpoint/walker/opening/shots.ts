import type { Beat } from "../../cinema/beats";
import type { FilmCue } from "../../audio/filmAudio";
import type { SoundName } from "../../audio/sound";
import {
  OPENING,
  type OpeningBeat,
  type OpeningBeatId,
  readingMs,
} from "@/lib/hardpoint/walker/origin";
import { paced } from "@/lib/hardpoint/voice/pace";

/**
 * How the opening (0.87.0; retold 0.88.0) is shot: each beat's camera drift, the air over
 * it, its impacts and its music. The script itself is
 * `lib/hardpoint/walker/origin.ts`.
 */

/** A title card holds over black this long as its beat starts. */
export const CARD_MS = 1400;
/** A spoken line stays up this long after the voice is done. */
export const AFTER_VOICE_MS = 450;

export type Air =
  "storm" | "rain" | "embers" | "smoke" | "dust" | "lamp" | "glints";

/** Something landing: a sound, and with motion on a flash or a shake. */
export interface Impact {
  at: number;
  sound: SoundName;
  weight?: number;
  isFlash?: boolean;
  isShake?: boolean;
}

export interface FilmMusic {
  cue: FilmCue | null;
  /** Seconds to fade into it; 0 cuts dead. */
  fade: number;
  level?: number;
}

export interface Shot {
  /** The slow camera move, a class in globals.css. */
  move: string;
  air: readonly Air[];
  impacts?: readonly Impact[];
  music: FilmMusic;
}

const WAR: FilmMusic = { cue: "war", fade: 0 };
const AFTER: FilmMusic = { cue: "after", fade: 2 };
const SALT: FilmMusic = { cue: "salt", fade: 3 };
/** The record Teller puts on: small, on his desk. */
const SLOW: FilmMusic = { cue: "slow", fade: 1.2, level: 0.75 };
const QUIET: FilmMusic = { cue: null, fade: 0 };

export const SHOTS: Readonly<Record<OpeningBeatId, Shot>> = {
  tune: { move: "", air: [], music: QUIET },
  // Teller first, over nothing; a footfall rings the water under his words.
  step: {
    move: "hp-salt-push",
    air: [],
    impacts: [
      { at: 1500, sound: "stomp", isShake: true },
      { at: 3300, sound: "stomp", weight: 2, isShake: true },
    ],
    music: QUIET,
  },
  // A hard cut, and the war comes in with it.
  fog: {
    move: "hp-salt-push",
    air: ["smoke"],
    impacts: [{ at: 120, sound: "stomp", weight: 3, isShake: true }],
    music: WAR,
  },
  town: {
    move: "hp-salt-pan",
    air: ["embers", "smoke"],
    impacts: [
      { at: 120, sound: "shell", weight: 2, isFlash: true },
      { at: 1600, sound: "shell" },
      { at: 3000, sound: "shell", weight: 2, isFlash: true },
    ],
    music: WAR,
  },
  road: {
    move: "hp-salt-pan",
    air: ["smoke"],
    music: { cue: "war", fade: 0.4, level: 0.5 },
  },
  knelt: {
    move: "hp-salt-push",
    air: ["rain", "embers"],
    impacts: [
      { at: 400, sound: "shell", weight: 2, isFlash: true },
      { at: 2000, sound: "shell" },
      { at: 3400, sound: "shell", weight: 2, isFlash: true },
    ],
    music: WAR,
  },
  // Closer, slower: the drums stop and his record comes in, the shells far
  // off under it.
  nobody: {
    move: "hp-salt-push",
    air: ["rain", "embers"],
    impacts: [
      { at: 1600, sound: "shell", weight: 1 },
      { at: 4200, sound: "shell", weight: 1 },
    ],
    music: SLOW,
  },
  // The record cut dead as the card goes up; dead air through the dark.
  march: { move: "hp-salt-push", air: [], music: QUIET },
  dark: {
    move: "hp-salt-push",
    air: [],
    impacts: [{ at: 0, sound: "dropout" }],
    music: QUIET,
  },
  after: { move: "hp-salt-pan", air: ["dust"], music: AFTER },
  climber: { move: "hp-salt-sink", air: ["dust"], music: AFTER },
  hardpoint: { move: "hp-salt-push", air: [], music: AFTER },
  // The music thins to nothing by "put it away".
  surveys: {
    move: "hp-salt-push",
    air: ["dust"],
    music: { cue: null, fade: 4 },
  },
  storm: { move: "hp-salt-pan", air: ["storm", "rain"], music: QUIET },
  hole: { move: "hp-salt-sink", air: [], music: QUIET },
  rope: { move: "hp-salt-sink", air: ["dust"], music: SLOW },
  // Going down: his signal breaks up and dies. The first quiet since 02:14.
  salt: {
    move: "hp-salt-push",
    air: ["lamp", "glints", "dust"],
    impacts: [
      { at: 350, sound: "dropout" },
      { at: 900, sound: "dropout" },
    ],
    music: { cue: null, fade: 0.6 },
  },
  shape: { move: "hp-salt-push", air: ["lamp", "dust"], music: SALT },
  frames: { move: "hp-salt-pan", air: ["glints", "dust"], music: SALT },
  climb: { move: "hp-salt-push", air: ["lamp", "dust"], music: SALT },
  lit: {
    move: "hp-salt-push",
    air: ["dust"],
    impacts: [{ at: 1050, sound: "powerUp" }],
    music: { cue: "wake", fade: 1.2 },
  },
};

export function openingBeat(id: OpeningBeatId): OpeningBeat {
  return OPENING.find((beat) => beat.id === id) ?? OPENING[0];
}

/** How long a beat lasts with nobody saying it: its card, then reading time. */
export function readingBeatMs(beat: OpeningBeat): number {
  if (!beat.line) return beat.ms ?? 0;
  return (beat.card ? CARD_MS : 0) + paced(readingMs(beat.line));
}

/**
 * How long a beat lasts: `spokenMs` when the narrator says it (counted
 * from when it was known, card and all: the beat's clock starts again
 * then), else its reading time.
 */
export function beatMs(beat: OpeningBeat, spokenMs?: number): number {
  if (!beat.line) return beat.ms ?? 0;
  return spokenMs ?? readingBeatMs(beat);
}

/**
 * The beats as `useBeats` plays them: `tune` waits for Tune in, `climb` for
 * Climb in.
 */
export function filmBeats(
  spoken: Readonly<Partial<Record<OpeningBeatId, number>>>
): Beat[] {
  return OPENING.map((beat) =>
    beat.id === "tune" || beat.id === "climb"
      ? { id: beat.id, isHeld: true }
      : beat.line
        ? { id: beat.id, isLine: true, ms: beatMs(beat, spoken[beat.id]) }
        : { id: beat.id, ms: beatMs(beat) }
  );
}

/** Every cue the film plays. */
export const FILM_CUES: readonly FilmCue[] = [
  "war",
  "slow",
  "after",
  "salt",
  "wake",
];
