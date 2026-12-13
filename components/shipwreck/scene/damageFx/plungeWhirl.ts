import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { HullModel } from "@/lib/shipwreck/sim/geometry";
import {
  sampleTrack,
  type BodyPose,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import { shipToThreeInto, type V3 } from "../cameraMath";
import {
  FX_BUDGET,
  clamp,
  fxHash,
  type DamageEffect,
  type DamageFxFrame,
  type FxBuffer,
} from "./fxFrame";

/**
 * The whirl of foam where she goes under: a slowly turning spiral of foam
 * on the sea at each place a part of her went down (`plungeSources`),
 * foam streaming in along its arms, tightening and fading over
 * `WHIRL_LIFE_S` shown seconds (longer than the boil in `Effects.tsx`, and
 * a whirl rather than a boil). Everything from the shown time, so seeking
 * shows the right moment; its spin is slow enough not to strobe at ×30.
 * Ships that never go under (floated, aground, capsized) have none; in the
 * pack ice only inside the open lead.
 */

/** How long a whirl lasts (shown s). */
export const WHIRL_LIFE_S = 150;
/** Its radius when she has just gone (m) and as it closes (m). */
export const WHIRL_R_START = 28;
export const WHIRL_R_END = 8;
/** The spiral's arms. */
const ARMS = 3;
/** How far in from her last-out end the whirl sits (m). */
const END_INSET_M = 10;
/** A part that goes under this close to another's place adds no whirl (m). */
const SAME_PLACE_M = 30;

const FOAM_R = 0.92;
const FOAM_G = 0.95;
const FOAM_B = 1.0;

/** Where (three x, z) and when (shown s) a part of her went under. */
export interface PlungeSource {
  t: number;
  x: number;
  z: number;
}

/** One whirl's look at an age (filled in place by `whirlAt`). */
export interface WhirlState {
  /** Outer radius (m). */
  radius: number;
  /** The pattern's turn (rad). */
  spin: number;
  /** 0..1: the foam's alpha. 0 before she goes and once it has closed. */
  strength: number;
  /** How tightly the arms wind (rad per e-fold of radius). */
  tight: number;
  /** Rim-to-centre trips per shown second of the foam on the arms. */
  flow: number;
}

export function newWhirlState(): WhirlState {
  return { radius: 0, spin: 0, strength: 0, tight: 0, flow: 0 };
}

/**
 * The whirl `age` shown seconds after its part went under: it opens over a
 * few seconds, then tightens and fades to nothing at `WHIRL_LIFE_S`.
 * Reduced motion turns it and draws the foam in more slowly.
 */
export function whirlAt(
  age: number,
  reducedMotion = false,
  out: WhirlState = newWhirlState()
): WhirlState {
  const u = clamp(age / WHIRL_LIFE_S, 0, 1);
  const alive = age >= 0 && age < WHIRL_LIFE_S;
  const open = clamp(age / 6, 0, 1);
  out.strength = alive ? 0.75 * open * Math.pow(1 - u, 1.3) : 0;
  out.radius = WHIRL_R_END + (WHIRL_R_START - WHIRL_R_END) * (1 - u);
  // Shown time only (seeking is stable): slow, so ×30 turns it about
  // 0.05 rad a frame at 60 fps, never a strobe.
  out.spin = Math.max(0, age) * (reducedMotion ? 0.04 : 0.09);
  out.tight = 1.1 + 1.4 * u;
  out.flow = reducedMotion ? 1 / 60 : 1 / 30;
  return out;
}

/** Her ends along x for a body (stern and bow ship-frame x, m). */
function bodyEnds(
  spec: ShipSpec,
  part: BodyPose["part"],
  breakX: number | null
): [number, number] {
  const st = spec.stations;
  const sternX = st[0]?.x ?? -130;
  const bowX = st[st.length - 1]?.x ?? 130;
  if (part === "bow" && breakX !== null) return [breakX, bowX];
  if (part === "stern" && breakX !== null) return [sternX, breakX];
  return [sternX, bowX];
}

const scratch: V3 = [0, 0, 0];
const deckPt = [0, 0, 0];

/**
 * A body's last-out end (the one whose deck edge stands highest), a little
 * in from it: [earth height of that end, three x, three z].
 */
function lastOutEnd(
  spec: ShipSpec,
  body: BodyPose,
  breakX: number | null
): [number, number, number] {
  const [lo, hi] = bodyEnds(spec, body.part, breakX);
  let best: [number, number, number] = [-Infinity, body.x, -body.y];
  for (const end of [lo, hi]) {
    deckPt[0] = end;
    deckPt[1] = 0;
    deckPt[2] = spec.sheerZ(end);
    const h = shipToThreeInto(body, deckPt, scratch)[1];
    if (h <= best[0]) continue;
    const inset = Math.min(END_INSET_M, (hi - lo) / 2);
    deckPt[0] = end === lo ? lo + inset : hi - inset;
    deckPt[2] = 0;
    shipToThreeInto(body, deckPt, scratch);
    best = [h, scratch[0], scratch[2]];
  }
  return best;
}

/**
 * Where and when each part of her went under, from the track: the last of
 * her at `sankAtT` (her last-out end), and a part that went under well
 * before (a broken bow or stern's own `*-under` event) somewhere else.
 * A whole ship's bow dipping under while she still floats adds nothing.
 * None unless she sank (`outcome`), sorted by time.
 */
export function plungeSources(spec: ShipSpec, track: SimTrack): PlungeSource[] {
  const sank = track.sankAtT;
  if (track.outcome !== "sank" || sank === null || track.frames.length === 0)
    return [];
  const out: PlungeSource[] = [];
  const last = sampleTrack(track, sank);
  let main: [number, number, number] | null = null;
  for (const b of last.bodies) {
    const e = lastOutEnd(spec, b, track.breakX);
    if (!main || e[0] > main[0]) main = e;
  }
  if (main) out.push({ t: sank, x: main[1], z: main[2] });
  for (const e of track.events) {
    if (e.kind !== "bow-under" && e.kind !== "stern-under") continue;
    if (e.t >= sank - 10) continue;
    const part = e.kind === "bow-under" ? "bow" : "stern";
    const body = sampleTrack(track, e.t).bodies.find((b) => b.part === part);
    if (!body) continue;
    const [, x, z] = lastOutEnd(spec, body, track.breakX);
    if (out.some((s) => Math.hypot(s.x - x, s.z - z) < SAME_PLACE_M)) continue;
    out.push({ t: e.t, x, z });
  }
  return out.sort((a, b) => a.t - b.t);
}

export class PlungeWhirl implements DamageEffect {
  private track: SimTrack | null = null;
  private sources: PlungeSource[] = [];
  private readonly w = newWhirlState();

  constructor(
    readonly spec: ShipSpec,
    readonly hull: HullModel
  ) {}

  update(f: DamageFxFrame, out: FxBuffer): void {
    if (f.track !== this.track) {
      this.track = f.track;
      this.sources = plungeSources(this.spec, f.track);
    }
    const sources = this.sources;
    if (sources.length === 0) return;
    // In the pack ice only in the open lead (none once it has closed).
    const lead = f.runtime.ice?.lead ?? null;
    if (lead && (lead[2] <= 0 || lead[3] <= 0)) return;

    let active = 0;
    for (const s of sources) {
      const age = f.t - s.t;
      if (age >= 0 && age < WHIRL_LIFE_S) active += 1;
    }
    if (active === 0) return;
    const per = Math.floor(FX_BUDGET[f.quality].whirl / active);
    const w = this.w;
    for (let si = 0; si < sources.length; si += 1) {
      const s = sources[si];
      whirlAt(f.t - s.t, f.reducedMotion, w);
      if (w.strength <= 0) continue;
      const age = f.t - s.t;
      for (let i = 0; i < per; i += 1) {
        const h1 = fxHash(i, 41 + si);
        const h2 = fxHash(i, 42 + si);
        const h3 = fxHash(i, 43 + si);
        // Along its arm from the rim (0) to the centre (1), drawn in.
        const p = (h1 + age * w.flow) % 1;
        const rr = 1 - 0.88 * p;
        const r = w.radius * rr * (0.9 + 0.2 * h2);
        const th =
          ((i % ARMS) * 2 * Math.PI) / ARMS +
          w.spin -
          w.tight * Math.log(rr) +
          (h3 - 0.5) * 0.6;
        const x = s.x + Math.cos(th) * r;
        const z = s.z + Math.sin(th) * r;
        if (lead) {
          const dx = (x - lead[0]) / lead[2];
          const dz = (z - lead[1]) / lead[3];
          if (dx * dx + dz * dz > 0.8) continue;
        }
        // Faint as it comes in at the rim and as it is drawn under.
        const edge = Math.min(1, p * 8) * Math.min(1, (1 - p) * 5);
        const a = w.strength * edge * (0.5 + 0.5 * h2);
        if (a < 0.01) continue;
        const y = f.seaY(x, z) + 0.18;
        if (!out.push(x, y, z, FOAM_R, FOAM_G, FOAM_B, a, 1.6 + 1.6 * h3))
          return;
      }
    }
  }
}
