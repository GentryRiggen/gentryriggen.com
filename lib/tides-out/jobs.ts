import type { JobId, JobKind, SeaId } from "./ids";

/**
 * The thirty jobs. `goals` are one, two and three stars, in the job's own
 * measure (progress.ts `isLessBetter`); a race's are places. They are held to
 * by bots in __tests__/bots.test.ts: change a sea and run it.
 */
export interface Job {
  name: string;
  goals: readonly [number, number, number];
  /** Seconds. */
  limit: number;
  /** How quick the others are: a race's rivals, the thief. */
  tops?: readonly number[];
}

/** What to do, in one line; read out loud too. */
export const JOB_WORDS: Readonly<
  Record<JobKind, { title: string; what: string; tip: string }>
> = {
  treasure: {
    title: "Beat the tide",
    what: "Fill up with treasure and get it home to the lighthouse before the sea comes back!",
    tip: "The best treasure lies lowest. That's where the sea comes back first.",
  },
  race: {
    title: "Race",
    what: "Two laps, three rivals. Drive between the flags and be first!",
    tip: "A clean flip gives you a push when you land.",
  },
  rescue: {
    title: "Fish rescue",
    what: "Fish are stuck in puddles! Scoop them up and take them to the deep pool.",
    tip: "You can carry four. Big bumps and big jumps make one hop out.",
  },
  hunt: {
    title: "Dig it up",
    what: "Five treasures are buried in the sand. Honk to ping, watch for bubbles, and drive over them!",
    tip: "They are never in the same place twice.",
  },
  air: {
    title: "Big air",
    what: "Jump, and hold TURBO in the air to flip! Get as many points as you can.",
    tip: "Do another trick soon after you land, and it counts for more and more.",
  },
  chase: {
    title: "Stop, thief!",
    what: "The octopus has pinched the plug! Bump him three times to get it back.",
    tip: "He runs away from you. Save your turbo, then cut the corner.",
  },
  wave: {
    title: "Outrun the sea",
    what: "The whole sea is coming back, right behind you! Get home!",
    tip: "Going round is safe. Going over the ramps is faster, and that's where the gold is.",
  },
};

const JOBS: Readonly<Partial<Record<JobId, Job>>> = {
  "coral-treasure": { name: "Bay of Gold", goals: [10, 40, 70], limit: 95 },
  "coral-race": {
    name: "The Crab Cup",
    goals: [3, 2, 1],
    limit: 240,
    tops: [46, 41, 36],
  },
  "coral-air": { name: "First Flips", goals: [150, 700, 1600], limit: 60 },
  "coral-rescue": { name: "Puddle Patrol", goals: [4, 8, 12], limit: 110 },
  "coral-hunt": { name: "Ping!", goals: [170, 80, 45], limit: 180 },
  "coral-wave": { name: "Run for Home", goals: [100, 125, 150], limit: 120 },

  "wrecks-race": {
    name: "Rust Rally",
    goals: [3, 2, 1],
    limit: 240,
    tops: [53, 48, 40],
  },
  "wrecks-treasure": { name: "Captain's Gold", goals: [12, 45, 75], limit: 90 },
  "wrecks-chase": {
    name: "The Plug Thief",
    goals: [115, 40, 18],
    limit: 120,
    tops: [46],
  },
  "wrecks-air": {
    name: "Scrapyard Flyer",
    goals: [300, 1600, 3600],
    limit: 60,
  },
  "wrecks-hunt": { name: "Lost Cargo", goals: [160, 78, 42], limit: 170 },
  "wrecks-wave": {
    name: "Sinking Feeling",
    goals: [100, 130, 155],
    limit: 120,
  },

  "smokers-air": { name: "Geyser Rider", goals: [400, 2500, 6000], limit: 60 },
  "smokers-treasure": { name: "Hot Loot", goals: [15, 50, 85], limit: 85 },
  "smokers-race": {
    name: "Lava Lap",
    goals: [3, 2, 1],
    limit: 240,
    tops: [56, 51, 43],
  },
  "smokers-rescue": { name: "Out of Hot Water", goals: [4, 8, 12], limit: 100 },
  "smokers-chase": {
    name: "Smoke Screen",
    goals: [115, 40, 20],
    limit: 120,
    tops: [49],
  },
  "smokers-wave": { name: "Steam Rush", goals: [100, 130, 160], limit: 120 },

  "ice-race": {
    name: "The Slippery Grand Prix",
    goals: [3, 2, 1],
    limit: 240,
    tops: [57, 52, 44],
  },
  "ice-treasure": { name: "Cold Hard Cash", goals: [15, 55, 90], limit: 85 },
  "ice-hunt": { name: "Under the Snow", goals: [155, 75, 42], limit: 160 },
  "ice-rescue": { name: "Fish Fingers? Never!", goals: [4, 8, 12], limit: 100 },
  "ice-chase": {
    name: "Cool Customer",
    goals: [115, 40, 20],
    limit: 120,
    tops: [51],
  },
  "ice-wave": { name: "Avalanche", goals: [100, 135, 165], limit: 120 },

  "trench-hunt": { name: "Lights Out", goals: [155, 80, 48], limit: 160 },
  "trench-treasure": {
    name: "The Deepest Gold",
    goals: [18, 55, 85],
    limit: 80,
  },
  "trench-race": {
    name: "The Midnight Mile",
    goals: [3, 2, 1],
    limit: 240,
    tops: [58, 53, 46],
  },
  "trench-chase": {
    name: "Ink in the Dark",
    goals: [115, 40, 22],
    limit: 120,
    tops: [54],
  },
  "trench-air": {
    name: "Moonless Flight",
    goals: [600, 3000, 7000],
    limit: 60,
  },
  "trench-wave": { name: "The Last Wave", goals: [100, 135, 170], limit: 120 },
};
export const jobOf = (id: JobId): Job => JOBS[id]!;

export const kindOf = (id: JobId): JobKind => id.split("-")[1] as JobKind;
export const seaOf = (id: JobId): SeaId => id.split("-")[0] as SeaId;

/** The rivals, the quickest first. */
export const RIVALS = ["Pinch", "Shelly", "Bill"] as const;
