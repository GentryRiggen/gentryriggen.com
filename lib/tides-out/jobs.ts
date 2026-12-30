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
  "coral-treasure": { name: "Bay of Gold", goals: [15, 40, 70], limit: 95 },
  "coral-race": {
    name: "The Crab Cup",
    goals: [3, 2, 1],
    limit: 240,
    tops: [46, 41, 36],
  },
  "coral-air": { name: "First Flips", goals: [300, 900, 2000], limit: 60 },
  "coral-rescue": { name: "Puddle Patrol", goals: [4, 8, 12], limit: 110 },
  "coral-hunt": { name: "Ping!", goals: [150, 95, 65], limit: 180 },
  "coral-wave": { name: "Run for Home", goals: [100, 125, 150], limit: 120 },

  "wrecks-race": {
    name: "Rust Rally",
    goals: [3, 2, 1],
    limit: 240,
    tops: [50, 45, 39],
  },
  "wrecks-treasure": { name: "Captain's Gold", goals: [20, 50, 80], limit: 90 },
  "wrecks-chase": {
    name: "The Plug Thief",
    goals: [110, 60, 35],
    limit: 120,
    tops: [45],
  },
  "wrecks-air": {
    name: "Scrapyard Flyer",
    goals: [600, 1600, 3200],
    limit: 60,
  },
  "wrecks-hunt": { name: "Lost Cargo", goals: [150, 90, 62], limit: 170 },
  "wrecks-wave": {
    name: "Sinking Feeling",
    goals: [100, 130, 155],
    limit: 120,
  },

  "smokers-air": { name: "Geyser Rider", goals: [1200, 3000, 6000], limit: 60 },
  "smokers-treasure": { name: "Hot Loot", goals: [25, 55, 85], limit: 85 },
  "smokers-race": {
    name: "Lava Lap",
    goals: [3, 2, 1],
    limit: 240,
    tops: [53, 48, 42],
  },
  "smokers-rescue": { name: "Out of Hot Water", goals: [4, 8, 12], limit: 100 },
  "smokers-chase": {
    name: "Smoke Screen",
    goals: [110, 60, 35],
    limit: 120,
    tops: [48],
  },
  "smokers-wave": { name: "Steam Rush", goals: [100, 130, 160], limit: 120 },

  "ice-race": {
    name: "The Slippery Grand Prix",
    goals: [3, 2, 1],
    limit: 240,
    tops: [54, 49, 43],
  },
  "ice-treasure": { name: "Cold Hard Cash", goals: [25, 60, 90], limit: 85 },
  "ice-hunt": { name: "Under the Snow", goals: [140, 85, 58], limit: 160 },
  "ice-rescue": { name: "Fish Fingers? Never!", goals: [4, 8, 12], limit: 100 },
  "ice-chase": {
    name: "Cool Customer",
    goals: [110, 60, 35],
    limit: 120,
    tops: [50],
  },
  "ice-wave": { name: "Avalanche", goals: [100, 135, 165], limit: 120 },

  "trench-hunt": { name: "Lights Out", goals: [140, 85, 56], limit: 160 },
  "trench-treasure": {
    name: "The Deepest Gold",
    goals: [25, 65, 95],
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
    goals: [110, 60, 35],
    limit: 120,
    tops: [53],
  },
  "trench-air": {
    name: "Moonless Flight",
    goals: [1500, 3500, 7000],
    limit: 60,
  },
  "trench-wave": { name: "The Last Wave", goals: [100, 135, 170], limit: 120 },
};
export const jobOf = (id: JobId): Job => JOBS[id]!;

export const kindOf = (id: JobId): JobKind => id.split("-")[1] as JobKind;
export const seaOf = (id: JobId): SeaId => id.split("-")[0] as SeaId;

/** The rivals, the quickest first. */
export const RIVALS = ["Pinch", "Shelly", "Bill"] as const;
