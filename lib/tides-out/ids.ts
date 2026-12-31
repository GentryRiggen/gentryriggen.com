/** Every id the game saves or counts. Append only: a save holds these. */

export const SEA_IDS = ["coral", "wrecks", "smokers", "ice", "trench"] as const;
export type SeaId = (typeof SEA_IDS)[number];

/** The jobs went in 4.0. Their ids stay: old saves hold them (progress.ts),
 *  and old pages still send them (`to_job`). */
type JobKind =
  "treasure" | "race" | "rescue" | "hunt" | "air" | "chase" | "wave";

const SEA_JOBS: Readonly<Record<SeaId, readonly JobKind[]>> = {
  coral: ["treasure", "race", "air", "rescue", "hunt", "wave"],
  wrecks: ["race", "treasure", "chase", "air", "hunt", "wave"],
  smokers: ["air", "treasure", "race", "rescue", "chase", "wave"],
  ice: ["race", "treasure", "hunt", "rescue", "chase", "wave"],
  trench: ["hunt", "treasure", "race", "chase", "air", "wave"],
};

export type JobId = `${SeaId}-${JobKind}`;
export const JOB_IDS: readonly JobId[] = SEA_IDS.flatMap((sea) =>
  SEA_JOBS[sea].map((kind) => `${sea}-${kind}` as JobId)
);

/**
 * The secrets, four a sea. Each one found is also a topper for the roof.
 */
export const SECRET_IDS = [
  "bottle",
  "sock",
  "tooth",
  "goldduck",
  "bell",
  "wheel",
  "cannon",
  "cat",
  "obsidian",
  "trident",
  "boot",
  "dragon",
  "mammoth",
  "snowglobe",
  "penguin",
  "crown",
  "lamp",
  "telephone",
  "ufo",
  "skull",
] as const;
export type SecretId = (typeof SECRET_IDS)[number];
/** On the roof: a surfboard to start with, nothing, or a secret found. */
export type TopperId = "surfboard" | "none" | SecretId;
