/** Whose voices there are to choose from. Kept as it is by iPads: only add. */
export const VOICE_IDS = ["woman", "man"] as const;
export type VoiceId = (typeof VOICE_IDS)[number];

export const DEFAULT_VOICE: VoiceId = "woman";

/**
 * They are Kokoro's, an open model that is run on a Mac ahead of time: nothing
 * a child reads or hears goes to anybody. After changing one here:
 * `node scripts/quiz/run.mjs voices`, and commit what it makes. Two of them
 * with a + between are mixed. Good ones: af_heart, af_bella, bf_emma,
 * am_fenrir, am_puck, am_michael, bm_george.
 */
export const CAST: Record<VoiceId, { kokoro: string; label: string }> = {
  woman: { kokoro: "af_heart", label: "High voice" },
  man: { kokoro: "bm_george", label: "Low voice" },
};

/** Its folder on the site. What is in there is kept for a year: firebase.json. */
export const folderOf = (id: VoiceId) =>
  `/dunno-voice/v1/${CAST[id].kokoro.replace("+", "-")}`;

export const isVoiceId = (value: unknown): value is VoiceId =>
  VOICE_IDS.some((id) => id === value);
