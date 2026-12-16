/**
 * Who speaks for each commander (0.45.0): a Google Chirp3-HD voice and how
 * fast it talks, as Gentry picked them. Only scripts/hardpoint-voices.mjs
 * ever calls Google; the game plays the MP3s it left in public/.
 */

import type { CommanderId } from "../commander/commanders";

export interface CastVoice {
  /** "en-US-Chirp3-HD-Fenrir": its first two parts are the language. */
  voice: string;
  rate: number;
}

export const CAST: Readonly<Record<CommanderId, CastVoice>> = {
  brix: { voice: "en-US-Chirp3-HD-Fenrir", rate: 1.08 },
  okoro: { voice: "en-US-Chirp3-HD-Algieba", rate: 1 },
  rook: { voice: "en-GB-Chirp3-HD-Orus", rate: 0.95 },
  harrow: { voice: "en-GB-Chirp3-HD-Schedar", rate: 0.88 },
  varga: { voice: "en-GB-Chirp3-HD-Alnilam", rate: 1.05 },
  kessra: { voice: "en-US-Chirp3-HD-Gacrux", rate: 0.88 },
  vane: { voice: "en-GB-Chirp3-HD-Charon", rate: 0.95 },
  rattle: { voice: "en-US-Chirp3-HD-Puck", rate: 1.15 },
  wren: { voice: "en-GB-Chirp3-HD-Achernar", rate: 0.92 },
  pell: { voice: "en-US-Chirp3-HD-Kore", rate: 1 },
};

/**
 * The radio treatment's revision. Bump it when the ffmpeg chain in
 * scripts/hardpoint-voices.mjs changes: every clip is made again, under a
 * new name (clips are cached for a year).
 */
export const VOICE_MIX = 1;
