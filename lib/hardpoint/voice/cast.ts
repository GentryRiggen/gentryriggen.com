/**
 * Who speaks for each commander (0.45.0): one of Google's voices, as Gentry
 * picked them, and since 0.58.0 the engine that acts it best (a listening
 * model scored both on the same lines). How they are directed is in
 * ./direction.ts. Only scripts/hardpoint-voices.mjs ever calls Google; the
 * game plays the MP3s it left in public/.
 */

import type { CommanderId } from "../commander/commanders";
import type { CostarId } from "../costar/costars";

/** Whoever talks: a commander, or Juno or Cass (0.63.0). */
export type SpeakerId = CommanderId | CostarId;

export interface CastVoice {
  voice: string;
  /** The voice's language, and so its accent. */
  language: "en-US" | "en-GB";
  engine: "gemini-3.8-flash-tts" | "gemini-2.5-pro-tts";
  /** Raise it to record all of this commander's lines again. */
  take: number;
}

const FLASH = "gemini-3.8-flash-tts";
const PRO = "gemini-2.5-pro-tts";

export const CAST: Readonly<Record<SpeakerId, CastVoice>> = {
  brix: { voice: "Fenrir", language: "en-US", engine: FLASH, take: 2 },
  okoro: { voice: "Algieba", language: "en-US", engine: PRO, take: 1 },
  rook: { voice: "Erinome", language: "en-GB", engine: PRO, take: 2 },
  harrow: { voice: "Sulafat", language: "en-GB", engine: PRO, take: 2 },
  varga: { voice: "Alnilam", language: "en-GB", engine: FLASH, take: 2 },
  kessra: { voice: "Gacrux", language: "en-US", engine: PRO, take: 1 },
  vane: { voice: "Charon", language: "en-GB", engine: FLASH, take: 1 },
  rattle: { voice: "Puck", language: "en-US", engine: FLASH, take: 2 },
  wren: { voice: "Achernar", language: "en-GB", engine: PRO, take: 1 },
  pell: { voice: "Kore", language: "en-US", engine: FLASH, take: 2 },
  juno: { voice: "Aoede", language: "en-GB", engine: PRO, take: 2 },
  cass: { voice: "Umbriel", language: "en-GB", engine: PRO, take: 1 },
};

/**
 * The radio treatment's revision. Bump it when the sound in
 * scripts/hardpoint-voices.mjs changes: every clip is mixed again, under a
 * new name (clips are cached for a year).
 */
export const VOICE_MIX = 2;
