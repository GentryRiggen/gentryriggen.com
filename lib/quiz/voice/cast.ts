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
 *
 * `like` is whose way of speaking a voice borrows, and how much of it, 0 to 1:
 * the rhythm, the pace, and how high it goes. He is Heart's counterpart: a
 * man's sound with her manner, higher than he is by himself. George, before
 * him, was too low, too flat and too fast.
 */
interface Cast {
  kokoro: string;
  like?: { kokoro: string; much: number };
  label: string;
}
export const CAST: Record<VoiceId, Cast> = {
  woman: { kokoro: "af_heart", label: "High voice" },
  man: {
    kokoro: "am_puck",
    like: { kokoro: "af_heart", much: 0.45 },
    label: "Low voice",
  },
};

/** All that makes a voice what it is, in one name. */
export function castName(id: VoiceId): string {
  const { kokoro, like } = CAST[id];
  const own = kokoro.replace("+", "-");
  return like ? `${own}-like-${like.kokoro}-${like.much * 100}` : own;
}

/** Its folder on the site. What is in there is kept for a year: firebase.json. */
export const folderOf = (id: VoiceId) => `/dunno-voice/v1/${castName(id)}`;

export const isVoiceId = (value: unknown): value is VoiceId =>
  VOICE_IDS.some((id) => id === value);
