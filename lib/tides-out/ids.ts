/** Every id the game saves or counts. Append only: a save holds these. */

export const SEA_IDS = ["coral", "wrecks", "smokers", "ice", "trench"] as const;
export type SeaId = (typeof SEA_IDS)[number];

export const JOB_KINDS = [
  "treasure",
  "race",
  "rescue",
  "hunt",
  "air",
  "chase",
  "wave",
] as const;
export type JobKind = (typeof JOB_KINDS)[number];

/** Six a sea, in the order they are numbered on the posts. */
export const SEA_JOBS: Readonly<Record<SeaId, readonly JobKind[]>> = {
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
export const isJobId = (id: string): id is JobId =>
  (JOB_IDS as readonly string[]).includes(id);

export const PART_IDS = [
  "engine",
  "tyres",
  "springs",
  "turbo",
  "magnet",
] as const;
export type PartId = (typeof PART_IDS)[number];
export const PART_TOP = 4;

export const PAINT_IDS = [
  "sunset",
  "teal",
  "cream",
  "cherry",
  "lime",
  "midnight",
  "violet",
  "hotpink",
] as const;
export type PaintId = (typeof PAINT_IDS)[number];

export const DRIVER_IDS = ["duck", "octopus", "crab", "diver"] as const;
export type DriverId = (typeof DRIVER_IDS)[number];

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
export const SEA_SECRETS: Readonly<Record<SeaId, readonly SecretId[]>> = {
  coral: ["bottle", "sock", "tooth", "goldduck"],
  wrecks: ["bell", "wheel", "cannon", "cat"],
  smokers: ["obsidian", "trident", "boot", "dragon"],
  ice: ["mammoth", "snowglobe", "penguin", "crown"],
  trench: ["lamp", "telephone", "ufo", "skull"],
};
/** On the roof: a surfboard to start with, nothing, or a secret found. */
export type TopperId = "surfboard" | "none" | SecretId;
