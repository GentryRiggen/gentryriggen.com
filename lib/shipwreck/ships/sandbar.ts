import type { Opening, SandbarSpec, SeabedSpec, ShipSpec } from "./types";

/**
 * A sandbar across an inlet (`ShipSpec.sandbar`, the Queen Anne's Revenge's
 * at Topsail Inlet): stated rules (ours) that lay the floor, her way and
 * what the blow opens, from three numbers a What if can change: how deep
 * the sea is over the bar (the tide), how fast she comes, and whether she
 * steers for it. The sim does the rest with the physics every ship has: the
 * bar is a real rise of the sea floor, so whether her keel touches it, how
 * she lies on it, how she fills and where she settles are its own.
 *
 * - The bar: a smooth mound of sand, `topM` under low water at its crest,
 *   rising from the channel's floor over `radiusM`.
 * - Her way: straight in at her speed. Where her forefoot meets the sand
 *   she ploughs on up it, stopping at `STOP_MS2` (at her 6 knots: 7 m in
 *   4.5 s), and lies there.
 * - Her seams: a wooden hull's planks open with what she must stop: with
 *   v², from nothing at `HOLDS_MS` (her timbers take a gentle touch: ships
 *   of her day were often run aground on purpose to clean them).
 * - Holed, the current swings and carries her back off the bar into the
 *   channel (`SLIDE_M`), and there she settles. Whole, her crew haul her
 *   back off with her anchor (kedging, as they really tried).
 */

/** What a What if changes (`SimOptions`): each false in the real evening. */
export interface SandbarChoice {
  /** Come in at high tide: `tideM` more water everywhere. */
  highTide?: boolean;
  /** Come in slowly: `slowMs`. */
  slowIn?: boolean;
  /** Steer clear of the bar, through the channel beside it. */
  steerClear?: boolean;
}

/** How hard the sand stops her (m/s²). */
const STOP_MS2 = 0.686;
/** The speed her timbers can take without opening a seam (m/s, 3 knots). */
const HOLDS_MS = 1.54;
/** Her forefoot, as a share of half her length. */
const FOREFOOT = 0.85;
/** The clear water beside the bar when she steers round it (m). */
const CLEAR_M = 7;

/** Shown seconds of the story after she strikes. */
export const SANDBAR_TIMES = {
  /** The current takes her, and has her off the bar. */
  slides: 290,
  off: 345,
  /** Whole: her anchor starts to pull her back, and she floats. */
  hauls: 95,
  hauled: 165,
  /** Whole and through: she rounds up and anchors inside. */
  rounds: 150,
  anchors: 200,
  /** Where a run she survives ends. */
  safe: 225,
} as const;

/** How far the current carries her back off the bar (m). */
const SLIDE_M = 27;
const HAUL_M = 34;

/** The bar's crest from her middle at the first event (m): her forefoot
 *  touches the sand's rise just then. */
export function crestX(s: SandbarSpec): number {
  const rise = s.floorM - s.topM;
  const q = Math.max(0, Math.min(1, (s.draughtM - s.topM) / rise));
  return (s.lbpM / 2) * FOREFOOT + s.radiusM * Math.sqrt(q);
}

export interface SandbarRun {
  /** Does her keel meet the sand? */
  strikes: boolean;
  /** Does the blow open her? */
  holed: boolean;
  /** The seams' area as a share of the real evening's. */
  blow: number;
  /** Her speed as she comes in (m/s). */
  speedMs: number;
  /** The sea over the bar's crest (m). */
  overBarM: number;
  bar: { x: number; y: number; radiusM: number };
}

/** What happens at the bar with this choice. */
export function atSandbar(
  s: SandbarSpec,
  choice: SandbarChoice = {}
): SandbarRun {
  const tide = choice.highTide === true ? s.tideM : 0;
  const speedMs = choice.slowIn === true ? s.slowMs : s.speedMs;
  const overBarM = s.topM + tide;
  const strikes = choice.steerClear !== true && overBarM < s.draughtM;
  const e = (v: number) => Math.max(0, v * v - HOLDS_MS * HOLDS_MS);
  const blow = strikes ? e(speedMs) / e(s.speedMs) : 0;
  return {
    strikes,
    holed: blow > 0,
    blow,
    speedMs,
    overBarM,
    bar: {
      x: crestX(s),
      y: choice.steerClear === true ? -(s.radiusM + s.beamM / 2 + CLEAR_M) : 0,
      radiusM: s.radiusM,
    },
  };
}

/** The floor: the channel, the bar across it, and the island's beach. */
export function sandbarFloor(
  s: SandbarSpec,
  choice: SandbarChoice = {}
): SeabedSpec {
  const run = atSandbar(s, choice);
  const tide = run.overBarM - s.topM;
  const far = s.lbpM / 26.5;
  return {
    // The island to port of the inlet: its ocean beach, then its shore
    // along the way in.
    shore: [
      [130 * far, 900 * far],
      [130 * far, 170 * far],
      [900 * far, 170 * far],
    ],
    seaSide: -1,
    profile: [
      [0, 0],
      [25 * far, 2.5 + tide],
      [80 * far, s.floorM + tide],
    ],
    rocks: [
      {
        x: run.bar.x,
        y: run.bar.y,
        radiusM: s.radiusM,
        topDepthM: run.overBarM,
      },
    ],
  };
}

type Path = NonNullable<NonNullable<ShipSpec["headway"]>["path"]>;
type Point = Path[number];

/** Her way in (`headway.path`), from the first event on. */
export function sandbarPath(s: SandbarSpec, choice: SandbarChoice = {}): Path {
  const run = atSandbar(s, choice);
  const v = run.speedMs;
  const T = SANDBAR_TIMES;
  if (!run.strikes) {
    // Straight in at her speed, then she rounds up and stops.
    const out: Point[] = [];
    for (let t = 0; t <= T.rounds; t += 10) out.push([t, v * t, 0, 0]);
    const x0 = v * T.rounds;
    const forS = T.anchors - T.rounds;
    for (let t = 5; t <= forS; t += 5)
      out.push([
        T.rounds + t,
        x0 + v * t - (v * t * t) / (2 * forS),
        0,
        -14 * smooth(t / forS),
      ]);
    return out;
  }
  const stopS = v / STOP_MS2;
  const runM = (v * v) / (2 * STOP_MS2);
  const out: Point[] = [];
  const n = 9;
  for (let i = 0; i <= n; i += 1) {
    const t = (stopS * i) / n;
    out.push([t, v * t - (STOP_MS2 * t * t) / 2, 0, 0]);
  }
  out.push([stopS + 3, runM, 0, 0]);
  const [from, to, back, turn] = run.holed
    ? ([T.slides, T.off, SLIDE_M, 7] as const)
    : ([T.hauls, T.hauled, HAUL_M, 0] as const);
  for (let i = 0; i <= 12; i += 1) {
    const u = smooth(i / 12);
    out.push([
      from + ((to - from) * i) / 12,
      runM - back * u,
      -3 * u,
      turn * u,
    ]);
  }
  out.push([to + 3, runM - back, -3, turn]);
  return out;
}

function smooth(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
}

/**
 * A sandbar story's run as the What if chooses it (`SimOptions` `highTide`,
 * `slowIn`, `steerClear`): the floor, her way, what the blow opens, and
 * (only when nothing does) her shelter. Any other ship: as she is.
 */
export function sandbarRun<O extends object>(
  spec: ShipSpec,
  openings: readonly O[],
  choice: SandbarChoice
): { spec: ShipSpec; openings: readonly O[] } {
  const s = spec.sandbar;
  if (!s) return { spec, openings };
  if (!choice.highTide && !choice.slowIn && !choice.steerClear)
    return { spec, openings };
  const run = atSandbar(s, choice);
  const open = <T extends object>(list: readonly T[]): readonly T[] =>
    run.blow === 0
      ? []
      : list.map((o) =>
          "areaM2" in o
            ? { ...o, areaM2: (o as unknown as Opening).areaM2 * run.blow }
            : o
        );
  return {
    spec: {
      ...spec,
      seabed: sandbarFloor(s, choice),
      headway: {
        startMs: run.speedMs,
        path: sandbarPath(s, choice),
        ploughs: true,
      },
      realNight: open(spec.realNight) as readonly Opening[],
      scripted: run.holed ? spec.scripted : [],
      shelter: run.holed
        ? undefined
        : { t: SANDBAR_TIMES.safe, name: safeAt(run) },
    },
    openings: open(openings),
  };
}

function safeAt(run: SandbarRun): string {
  return run.strikes ? "Afloat again, off the bar" : "Safe inside the inlet";
}

/**
 * The bar for another ship in this story: as deep over the sand for her as
 * it was for the story's ship (a liner would be aground far out to sea),
 * and as many times longer as she is. Her speed, and how hard the sand
 * stops her, are the story's.
 */
export function sandbarFor(
  host: Pick<ShipSpec, "lbp" | "beam" | "draught">,
  s: SandbarSpec
): SandbarSpec {
  const kd = host.draught / s.draughtM;
  const kl = host.lbp / s.lbpM;
  return {
    ...s,
    lbpM: host.lbp,
    beamM: host.beam,
    draughtM: host.draught,
    topM: s.topM * kd,
    floorM: s.floorM * kd,
    tideM: s.tideM * kd,
    radiusM: s.radiusM * kl,
  };
}
