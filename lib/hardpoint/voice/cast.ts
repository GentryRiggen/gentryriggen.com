/**
 * Who speaks for each commander (0.45.0): one of Google's voices, as Gentry
 * picked them, and since 0.58.0 the engine that acts it best (a listening
 * model scored both on the same lines). How they are directed is in
 * ./direction.ts. Only scripts/hardpoint-voices.mjs ever calls Google; the
 * game plays the MP3s it left in public/.
 */

import type { CommanderId } from "../commander/commanders";

/**
 * Whoever talks: a commander, or (0.87.0) the opening's narrator: since
 * 0.88.0 Teller on his late show, in Teller's own voice. The farmer (0.91.0)
 * keeps her words for Warlord, in the voice she narrated 0.87.0 with.
 */
export type SpeakerId = CommanderId | "narrator" | "farmer";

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
  ratchet: { voice: "Zephyr", language: "en-US", engine: FLASH, take: 1 },
  teller: { voice: "Iapetus", language: "en-US", engine: PRO, take: 2 },
  odell: { voice: "Algenib", language: "en-GB", engine: FLASH, take: 1 },
  imre: { voice: "Achird", language: "en-GB", engine: PRO, take: 1 },
  gristle: { voice: "Callirrhoe", language: "en-GB", engine: PRO, take: 1 },
  hollis: { voice: "Vindemiatrix", language: "en-GB", engine: PRO, take: 1 },
  narrator: { voice: "Iapetus", language: "en-US", engine: PRO, take: 2 },
  farmer: { voice: "Despina", language: "en-US", engine: PRO, take: 1 },
};

/**
 * The radio treatment's revision. Bump it when the sound in
 * scripts/hardpoint-voices.mjs changes: every clip is mixed again, under a
 * new name (clips are cached for a year).
 */
export const VOICE_MIX = 2;
