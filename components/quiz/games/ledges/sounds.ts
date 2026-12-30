import { noise, tone } from "@/components/game-audio/primitives";
import type { ResilientAudio } from "@/components/game-audio/resilientAudio";

export type Sound =
  /** Off a ledge, */
  | "hop"
  /** and onto the next one. */
  | "land"
  | "crumble"
  /** Down where he was before. */
  | "splat"
  /** There isn't much ink left. */
  | "drip"
  | "fall"
  /** Past their line. */
  | "best";

/** Up the wall is up the scale: five notes that go together, over and over. */
const SCALE = [262, 294, 330, 392, 440];
const noteAt = (height: number) =>
  SCALE[height % 5] * 2 ** (Math.floor(height / 5) % 3);

/** What the game sounds like: paper, wet ink, and a few soft notes. */
export function playSound(audio: ResilientAudio, sound: Sound, height = 0) {
  const engine = audio.engine();
  if (!engine) return;
  const start = engine.ctx.currentTime + 0.005;
  const { white, brown } = engine;
  const wet = (at: number, size: number) => {
    noise(engine, {
      buffer: brown,
      start: at,
      duration: 0.13 * size,
      filter: "lowpass",
      freq: 1_500,
      freqEnd: 240,
      gain: 0.15 * size,
    });
    tone(engine, {
      type: "sine",
      start: at,
      duration: 0.1 * size,
      freq: 250,
      freqEnd: 95,
      gain: 0.12 * size,
    });
  };
  switch (sound) {
    case "hop":
      tone(engine, {
        type: "triangle",
        start,
        duration: 0.17,
        freq: 260,
        freqEnd: 640,
        gain: 0.06,
      });
      return;
    case "land":
      wet(start, 1);
      tone(engine, {
        type: "triangle",
        start,
        duration: 0.5,
        freq: noteAt(height),
        gain: 0.08,
        attack: 0.006,
      });
      tone(engine, {
        type: "sine",
        start,
        duration: 0.3,
        freq: noteAt(height) * 2,
        gain: 0.03,
      });
      return;
    case "crumble":
      noise(engine, {
        buffer: white,
        start,
        duration: 0.34,
        filter: "bandpass",
        freq: 1_300,
        freqEnd: 420,
        q: 0.8,
        gain: 0.1,
        chop: 0.03,
      });
      return;
    case "splat":
      wet(start, 1.35);
      wet(start + 0.09, 0.6);
      return;
    case "drip":
      tone(engine, {
        type: "sine",
        start,
        duration: 0.08,
        freq: 620,
        freqEnd: 980,
        gain: 0.035,
      });
      return;
    case "fall":
      tone(engine, {
        type: "triangle",
        start,
        duration: 0.7,
        freq: 540,
        freqEnd: 150,
        gain: 0.07,
      });
      wet(start + 0.72, 1.5);
      return;
    case "best":
      [0, 2, 4].forEach((step, i) =>
        tone(engine, {
          type: "triangle",
          start: start + 0.09 * i,
          duration: 0.55,
          freq: SCALE[step] * 2,
          gain: 0.06,
        })
      );
  }
}
