import type { Opening, SeabedSpec, ShipSpec, SnagSpec } from "./types";

/**
 * A snag (`ShipSpec.snag`, the steamboat Arabia's): a whole tree the river
 * has pulled in, its roots fast in the mud, its trunk leaning up at the
 * boats just under the brown water. Stated rules (ours) that lay the river,
 * her way and what the trunk opens, from how fast she comes and whether she
 * steers for it. The sim does the rest with the physics every ship has.
 *
 * - The tree: its roots on the bed ahead of her, its broken end `UNDER_M`
 *   under the water, leaning towards her (down the current).
 * - Struck at speed the trunk goes in through her planks and, the river
 *   still pushing her, on up through her foredeck (`trunkAt`): what the
 *   scene draws.
 * - Her planks: an oak hull takes a gentle bump (`HOLDS_MS`); over that the
 *   hole grows with v².
 * - Whole (slow ahead), she backs off the tree and goes on.
 */

/** What a What if changes (`SimOptions`): each false in the real evening. */
export interface SnagChoice {
  /** Slow ahead: `slowMs`. */
  slowIn?: boolean;
  /** The pilot sees the ripple and steers round it. */
  steerClear?: boolean;
  /** Watertight walls across her hold (`SimOptions.doorsClosed`). */
  doorsClosed?: boolean;
}

/** How hard the tree stops her (m/s²): at her 5 mph, 8 m in 7 s. */
const STOP_MS2 = 0.3;
/** What her planks can take without breaking (m/s, about 2 mph). */
const HOLDS_MS = 0.95;
/** The trunk's broken end, under the water (m, on the story's own ship). */
const UNDER_M = 0.35;
/** The trunk's lean before she strikes it, thrown up through her, and how
 *  much steeper it stands once she has settled on the bed (rad). */
const LEAN = 0.27;
const LEAN_UP = 0.5;
const LEAN_DOWN = 0.3;
/** How far it stands out of her foredeck at last (m). */
const OUT_M = 5.5;

/** Shown seconds of the story after she strikes. */
export const SNAG_TIMES = {
  /** The trunk up through her foredeck. */
  through: 1.4,
  /** Whole: she backs off it, and is off. */
  backs: 40,
  backed: 85,
  /** Past it: she rounds up to the landing. */
  rounds: 110,
  lands: 160,
  /** Where a run she survives ends. */
  safe: 180,
} as const;

const BACK_M = 14;

export interface SnagRun {
  strikes: boolean;
  /** Does the trunk break through her planks? */
  holed: boolean;
  /** The hole's area as a share of the real evening's. */
  blow: number;
  speedMs: number;
  /** The tree's broken end as she strikes (earth frame, her middle at the
   *  origin at the first event; + y to port). */
  tip: { x: number; y: number; z: number };
}

/** The tree's size next to the Arabia's: by how deep the river is. */
export function treeScale(s: SnagSpec): number {
  return s.floorM / 4.7;
}

/** What happens at the snag with this choice. */
export function atSnag(s: SnagSpec, choice: SnagChoice = {}): SnagRun {
  const speedMs = choice.slowIn === true ? s.slowMs : s.speedMs;
  const strikes = choice.steerClear !== true;
  const e = (v: number) => Math.max(0, v * v - HOLDS_MS * HOLDS_MS);
  const blow = strikes ? e(speedMs) / e(s.speedMs) : 0;
  const k = treeScale(s);
  return {
    strikes,
    holed: blow > 0,
    blow,
    speedMs,
    tip: {
      x: s.hitXM,
      y: strikes ? s.beamM * 0.14 : -(s.beamM * 1.1 + 9 * k),
      z: -UNDER_M * k,
    },
  };
}

/** The trunk at t, as two ends (m). */
export interface TrunkPose {
  /** `earth`: her middle at the first event is the origin, z = 0 the
   *  water. `ship`: her own frame, z = 0 her keel; it is stuck in her. */
  frame: "earth" | "ship";
  foot: [number, number, number];
  tip: [number, number, number];
  /** How far the trunk is through her (0 to 1). */
  through: number;
}

/**
 * The trunk at t. It lies in the river until she strikes it; then it is in
 * her, and slides up through her as she runs on (`burst`: where it breaks
 * out of her foredeck, her own data; another ship, bigger than her tree,
 * keeps it inside her). As she settles, her weight stands it up steeper.
 */
export function trunkAt(
  s: SnagSpec,
  choice: SnagChoice,
  t: number,
  burst: readonly [number, number, number] | null = null
): TrunkPose {
  const run = atSnag(s, choice);
  const k = treeScale(s);
  const { x, y, z } = run.tip;
  // Its foot a little into the mud, straight ahead of its broken end.
  const rise = s.floorM + 0.6 * k + z;
  if (!run.holed || t <= 0) {
    // Only bumped, it bobs under her and comes up again.
    const bob =
      run.strikes && t > 0 ? -0.03 * Math.exp(-t / 9) * Math.sin(t * 1.4) : 0;
    const len = rise / Math.sin(LEAN);
    return {
      frame: "earth",
      foot: [x + rise / Math.tan(LEAN), y, z - rise],
      tip: [
        x + rise / Math.tan(LEAN) - Math.cos(LEAN + bob) * len,
        y,
        z - rise + Math.sin(LEAN + bob) * len,
      ],
      through: 0,
    };
  }
  // As far through her as she has run on.
  const stopS = run.speedMs / STOP_MS2;
  const u = 1 - (1 - Math.min(1, t / stopS)) ** 2;
  const inZ = z + s.draughtM;
  const to: readonly [number, number, number] = burst ?? [
    x - 2.4 * k,
    y,
    inZ + 0.5 * k,
  ];
  const settled = smooth((t - 25) / 170);
  const pitch = burst
    ? LEAN + (LEAN_UP - LEAN) * smooth(u * 1.6) + LEAN_DOWN * settled
    : LEAN;
  const past = (burst ? OUT_M : 1.5 * k) * u;
  const at = [
    x + (to[0] - x) * u,
    y + (to[1] - y) * u,
    inZ + (to[2] - inZ) * u,
  ];
  const dir = [-Math.cos(pitch), Math.sin(pitch)];
  const back = 13 * k;
  return {
    frame: "ship",
    foot: [at[0] - dir[0] * back, at[1], at[2] - dir[1] * back],
    tip: [at[0] + dir[0] * past, at[1], at[2] + dir[1] * past],
    through: u,
  };
}

/** The river: its bed, and its two wooded banks. */
export function snagRiver(s: SnagSpec): SeabedSpec {
  const k = s.lbpM / 50.5;
  return {
    // The near bank, to port of her, along her way.
    shore: [
      [-4000 * k, 62 * k],
      [4000 * k, 62 * k],
    ],
    seaSide: -1,
    profile: [
      [0, 0],
      [14 * k, s.floorM * 0.5],
      [30 * k, s.floorM],
    ],
  };
}

type Path = NonNullable<NonNullable<ShipSpec["headway"]>["path"]>;
type Point = Path[number];

/** Her way (`headway.path`), from the first event on. */
export function snagPath(s: SnagSpec, choice: SnagChoice = {}): Path {
  const run = atSnag(s, choice);
  const v = run.speedMs;
  const T = SNAG_TIMES;
  const out: Point[] = [];
  if (!run.strikes) {
    for (let t = 0; t <= T.rounds; t += 10) out.push([t, v * t, 0, 0]);
    const forS = T.lands - T.rounds;
    for (let t = 5; t <= forS; t += 5)
      out.push([
        T.rounds + t,
        v * T.rounds + v * t - (v * t * t) / (2 * forS),
        9 * smooth(t / forS),
        10 * smooth(t / forS),
      ]);
    return out;
  }
  const stopS = v / STOP_MS2;
  const runM = (v * v) / (2 * STOP_MS2);
  for (let i = 0; i <= 8; i += 1) {
    const t = (stopS * i) / 8;
    out.push([t, v * t - (STOP_MS2 * t * t) / 2, 0, 0]);
  }
  if (run.holed) {
    // Held by the tree, the current swings her stern a little.
    out.push([stopS + 60, runM, 0, 2.5]);
    return out;
  }
  for (let i = 0; i <= 10; i += 1) {
    const u = smooth(i / 10);
    out.push([
      T.backs + ((T.backed - T.backs) * i) / 10,
      runM - BACK_M * u,
      -2 * u,
      -4 * u,
    ]);
  }
  return out;
}

function smooth(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
}

/**
 * A snag story's run as the What if chooses it (`SimOptions` `slowIn`,
 * `steerClear`, `doorsClosed`): her way, what the trunk opens, and where a
 * run she lives through ends. Any other ship: as she is.
 */
export function snagRun<O extends object>(
  spec: ShipSpec,
  openings: readonly O[],
  choice: SnagChoice
): { spec: ShipSpec; openings: readonly O[] } {
  const s = spec.snag;
  if (!s || (!choice.slowIn && !choice.steerClear && !choice.doorsClosed))
    return { spec, openings };
  const run = atSnag(s, choice);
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
      headway: { startMs: run.speedMs, path: snagPath(s, choice) },
      realNight: open(spec.realNight) as readonly Opening[],
      scripted: run.holed ? spec.scripted : [],
      shelter: run.holed
        ? choice.doorsClosed
          ? { t: SNAG_TIMES.safe + 60, name: "Still afloat" }
          : undefined
        : {
            t: SNAG_TIMES.safe,
            name: run.strikes ? "Off the snag" : "Safe past the snag",
          },
    },
    openings: open(openings),
  };
}

/** The snag for another ship in this story: the river as deep for her, and
 *  the tree as big, as they were for the Arabia. */
export function snagFor(
  host: Pick<ShipSpec, "lbp" | "beam" | "draught">,
  s: SnagSpec
): SnagSpec {
  const kd = host.draught / s.draughtM;
  return {
    ...s,
    lbpM: host.lbp,
    beamM: host.beam,
    draughtM: host.draught,
    floorM: s.floorM * kd,
    hitXM: (s.hitXM * host.lbp) / s.lbpM,
  };
}
