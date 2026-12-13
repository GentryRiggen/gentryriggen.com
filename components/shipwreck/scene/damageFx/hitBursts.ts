import { hitTimeS } from "@/lib/shipwreck/playback";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import { hullHalfBreadth, type HullModel } from "@/lib/shipwreck/sim/geometry";
import {
  createFrame,
  sampleTrackInto,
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
 * Each hit made visible (`DamageFx`): at the moment and place something
 * strikes her (the berg, a torpedo, a mine, a rammer's bow, the rocks, a
 * bomb in the water by her), spray thrown up and out from her side at the
 * hole and a white foam ring spreading on the sea, fading over a few shown
 * seconds, plus a small camera jolt (`impactShakeAt`). The hits come from
 * the run itself (`hitsOf`: her openings' times and places, the track's
 * events, her rammer's `hitX`), worked out once per run. Each burst stays
 * where it struck on the sea as she steams on. Everything is read from the
 * shown time, so seeking shows the right moment. Complements, never
 * duplicates: where the afternoon already throws a tall column (a torpedo
 * or a mine by day), only the low spray and the ring are added.
 */

export type HitKind = "iceberg" | "torpedo" | "mine" | "ram" | "rocks" | "bomb";

/** One hit, in her ship frame (`hitsOf`). */
export interface HitEvent {
  /** Shown seconds after the first event. */
  t: number;
  kind: HitKind;
  /** Along her (m, + forward). */
  x: number;
  /** Across her (m, + to port): her side at the waterline, or further out
   *  for a bomb that bursts in the water by her. */
  y: number;
  /** Height above her keel (m): her waterline (the burst rises from the
   *  sea at the hole, wherever the hole is). */
  z: number;
  side: "port" | "starboard";
  /** 0..1: how big the burst and the jolt are. */
  strength: number;
}

/** The berg scraped aft along her side over about this long (shown s). */
export const SCRAPE_S = 10;
/** A hit's burst lasts this long (shown s) by kind. */
export const BURST_LIFE_S: Record<HitKind, number> = {
  torpedo: 8,
  mine: 8,
  iceberg: 7,
  ram: 6,
  rocks: 6,
  bomb: 7,
};
/** The camera's jolt (m) at full strength by kind. */
export const SHAKE_M: Record<HitKind, number> = {
  torpedo: 0.6,
  mine: 0.6,
  iceberg: 0.22,
  ram: 0.45,
  rocks: 0.25,
  bomb: 0.6,
};
/**
 * The jolt dies away within this many shown seconds of its hit (the berg's
 * rumble a little longer, so its scrapes run together). Shown, so seeking
 * works; short, so fast playback (×30) gives one jolt, not seconds of it.
 */
export const SHAKE_S: Record<HitKind, number> = {
  torpedo: 1.5,
  mine: 1.5,
  iceberg: 2.5,
  ram: 1.5,
  rocks: 1.5,
  bomb: 1.5,
};

/** Openings this close along her (m) are one place (a wing and its room). */
const SAME_PLACE_M = 3;
/** Openings opening this close together (s) are one hit. */
const SAME_TIME_S = 0.05;

/** The berg's or the rock's burst strength from the hole's size. */
function scrapeStrength(kind: "iceberg" | "rocks", areaM2: number): number {
  return kind === "iceberg"
    ? 0.4 + 0.3 * Math.min(1, areaM2 / 0.3)
    : 0.35 + 0.35 * Math.min(1, areaM2 / 3);
}

/** Her side at x at her waterline, `offM` further out, on `side` (+ port). */
function sideY(
  spec: ShipSpec,
  hull: HullModel | undefined,
  x: number,
  side: "port" | "starboard",
  offM = 0
): number {
  const half = hull ? hullHalfBreadth(hull, x, spec.draught) : 0;
  const h = half > 0.5 ? half : spec.beam / 2;
  return (side === "port" ? 1 : -1) * (h + 0.3 + offM);
}

/** Openings grouped by when they open (soonest first). */
function byTime(openings: readonly Opening[]): Opening[][] {
  const sorted = [...openings].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  const out: Opening[][] = [];
  for (const o of sorted) {
    const last = out[out.length - 1];
    if (last && Math.abs((last[0].t ?? 0) - (o.t ?? 0)) <= SAME_TIME_S)
      last.push(o);
    else out.push([o]);
  }
  return out;
}

/** The area-weighted middle (ship x) of some openings. */
function middleX(group: readonly Opening[]): number {
  let a = 0;
  let ax = 0;
  for (const o of group) {
    const w = Math.max(1e-6, o.areaM2);
    a += w;
    ax += w * o.x;
  }
  return ax / a;
}

/** The side most of a group's area is on. */
function sideOf(group: readonly Opening[]): "port" | "starboard" {
  let port = 0;
  let stbd = 0;
  for (const o of group)
    if (o.side === "port") port += o.areaM2;
    else stbd += o.areaM2;
  return port > stbd ? "port" : "starboard";
}

function firstEventT(
  track: SimTrack | null,
  kind: SimTrack["events"][number]["kind"]
): number | null {
  if (!track) return null;
  for (const e of track.events) if (e.kind === kind) return e.t;
  return null;
}

/**
 * The berg or the rock along her side: one burst per place it opened, in
 * time order. A group opening at one moment over a length (the berg's
 * seam: the sim opens it all at once) is spread forward to aft over
 * `SCRAPE_S` by each place's x, as the berg scraped aft along her; places
 * opening at their own times (the Concordia's rock) keep them.
 */
function scrapeHits(
  spec: ShipSpec,
  hull: HullModel | undefined,
  openings: readonly Opening[],
  kind: "iceberg" | "rocks",
  from: number
): HitEvent[] {
  const out: HitEvent[] = [];
  for (const group of byTime(openings)) {
    // One place per few metres (a wing and its room, a hole's tiers).
    const places: { x: number; area: number; side: Opening["side"] }[] = [];
    for (const o of [...group].sort((a, b) => b.x - a.x)) {
      const p = places[places.length - 1];
      if (p && Math.abs(p.x - o.x) <= SAME_PLACE_M) p.area += o.areaM2;
      else places.push({ x: o.x, area: o.areaM2, side: o.side });
    }
    const fwd = places[0].x;
    const span = fwd - places[places.length - 1].x;
    const t0 = from + (group[0].t ?? 0);
    for (const p of places)
      out.push({
        t: span > SAME_PLACE_M ? t0 + (SCRAPE_S * (fwd - p.x)) / span : t0,
        kind,
        x: p.x,
        y: sideY(spec, hull, p.x, p.side),
        z: spec.draught,
        side: p.side,
        strength: scrapeStrength(kind, p.area),
      });
  }
  return out;
}

/** One hit per moment her holes open (a torpedo's, a mine's). */
function groupHits(
  spec: ShipSpec,
  hull: HullModel | undefined,
  openings: readonly Opening[],
  kind: "torpedo" | "mine"
): HitEvent[] {
  return byTime(openings).map((group) => {
    const x = middleX(group);
    const side = sideOf(group);
    return {
      t: group[0].t ?? 0,
      kind,
      x,
      y: sideY(spec, hull, x, side),
      z: spec.draught,
      side,
      strength: 1,
    };
  });
}

/**
 * Every hit of a run, soonest first (ship frame, shown time), from what is
 * in the run: her openings (`openings`, the store's), the track's events
 * (`collision`, `explosion`) and her spec (the rammer's `hitX`, the
 * bombs). By cause:
 *
 * - iceberg, rocks: `scrapeHits`, from the collision (none without one:
 *   the rock missed);
 * - torpedo: with her own hits (`spec.torpedo`, the Carpathia) one per
 *   moment her holes open; else (the 1.1 rule, the Lusitania) one per
 *   `hitXs` (the store's `hits`, aft first) at `hitTimeS`, or her
 *   starboard hole at 0;
 * - mine: one per moment her holes open (each mine's blast);
 * - collision (or any rammer that strikes): one at the collision, at the
 *   rammer's `hitX` where her hole is (else the hole's middle);
 * - bomb: each near miss in the water by her, and the magazine's blast
 *   (`explosion`) at its holes;
 * - wave, storm, fire, crushed, adrift: none.
 */
export function hitsOf(
  spec: ShipSpec,
  track: SimTrack | null,
  openings: readonly Opening[],
  opts: { hitXs?: readonly number[]; hull?: HullModel } = {}
): HitEvent[] {
  const { hull } = opts;
  const hitXs = opts.hitXs ?? [];
  const out: HitEvent[] = [];
  const collision = firstEventT(track, "collision");
  const rammer = spec.rammer && !spec.rammer.passBy ? spec.rammer : null;
  if (spec.cause === "iceberg" || spec.cause === "rocks") {
    if (collision !== null && openings.length > 0)
      out.push(...scrapeHits(spec, hull, openings, spec.cause, collision));
  } else if (spec.cause === "torpedo") {
    if (spec.torpedo) out.push(...groupHits(spec, hull, openings, "torpedo"));
    else if (openings.length > 0) {
      const sorted = [...hitXs].sort((a, b) => a - b);
      if (sorted.length === 0) {
        const hole = openings.find(
          (o) => o.side === "starboard" && (o.t ?? 0) === 0
        );
        if (hole) sorted.push(hole.x);
      }
      sorted.forEach((x, k) =>
        out.push({
          t: hitTimeS(k, sorted.length),
          kind: "torpedo",
          x,
          y: sideY(spec, hull, x, "starboard"),
          z: spec.draught,
          side: "starboard",
          strength: 1,
        })
      );
    }
  } else if (spec.cause === "mine") {
    out.push(...groupHits(spec, hull, openings, "mine"));
  } else if (spec.cause === "collision" || rammer) {
    const first = byTime(openings)[0];
    if (collision !== null && first) {
      const lo = Math.min(...first.map((o) => o.x)) - SAME_PLACE_M;
      const hi = Math.max(...first.map((o) => o.x)) + SAME_PLACE_M;
      const x =
        rammer && rammer.hitX >= lo && rammer.hitX <= hi
          ? rammer.hitX
          : middleX(first);
      const side = rammer?.side ?? sideOf(first);
      out.push({
        t: collision,
        kind: "ram",
        x,
        y: sideY(spec, hull, x, side),
        z: spec.draught,
        side,
        strength: 0.8,
      });
    }
  } else if (spec.cause === "bomb" && spec.bomb) {
    for (const m of spec.bomb.nearMisses)
      out.push({
        t: m.t,
        kind: "bomb",
        x: m.x,
        y: sideY(spec, hull, m.x, m.side, m.offM),
        z: spec.draught,
        side: m.side,
        strength: 0.3,
      });
    const blast = firstEventT(track, "explosion");
    const at =
      blast === null
        ? []
        : openings.filter((o) => Math.abs((o.t ?? 0) - blast) <= SAME_TIME_S);
    if (blast !== null && at.length > 0) {
      const x = middleX(at);
      const side = sideOf(at);
      out.push({
        t: blast,
        kind: "bomb",
        x,
        y: sideY(spec, hull, x, side),
        z: spec.draught,
        side,
        strength: 0.9,
      });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/**
 * How strong a hit's burst is `age` shown seconds after it (0..1 of its
 * strength): nothing before it, a quick rise to full, a fade to nothing at
 * the end of its life (`BURST_LIFE_S`).
 */
export function burstAmount(kind: HitKind, age: number): number {
  const life = BURST_LIFE_S[kind];
  if (age < 0 || age >= life) return 0;
  const u = age / life;
  return Math.min(1, age / 0.15) * (1 - u) * (1 - u);
}

/** The jolt (m) of one hit `age` shown seconds after it. */
export function hitShake(
  hit: Pick<HitEvent, "kind" | "strength">,
  age: number
) {
  const s = SHAKE_S[hit.kind];
  if (age < 0 || age >= s) return 0;
  const u = age / s;
  return (
    SHAKE_M[hit.kind] *
    hit.strength *
    Math.min(1, age / 0.06) *
    (1 - u) *
    (1 - u)
  );
}

/** The camera's jolt (m) at shown `t` from a run's hits: the strongest. */
export function shakeOf(hits: readonly HitEvent[], t: number): number {
  let m = 0;
  for (const h of hits) {
    if (h.t > t) break;
    const v = hitShake(h, t - h.t);
    if (v > m) m = v;
  }
  return m;
}

/** A run's hits, worked out again only when the run changes. */
class HitCache {
  private frame0: unknown = null;
  private events = -1;
  private openings: readonly Opening[] | null = null;
  private hitXs: readonly number[] | null = null;
  private spec: ShipSpec | null = null;
  hits: HitEvent[] = [];

  get(f: DamageFxFrame): HitEvent[] {
    const frame0 = f.track.frames[0] ?? null;
    if (
      frame0 !== this.frame0 ||
      f.track.events.length !== this.events ||
      f.openings !== this.openings ||
      f.hits !== this.hitXs ||
      f.spec !== this.spec
    ) {
      this.frame0 = frame0;
      this.events = f.track.events.length;
      this.openings = f.openings;
      this.hitXs = f.hits;
      this.spec = f.spec;
      this.hits = hitsOf(f.spec, f.track, f.openings, {
        hitXs: f.hits,
        hull: f.hull,
      });
    }
    return this.hits;
  }
}

/** How a kind's burst moves (m/s, m, s; `drawBurst`). */
interface BurstLook {
  /** Spray thrown up, out from her side and along her (m/s, fastest). */
  up: number;
  out: number;
  along: number;
  /** A drift along her (m/s, − aft: the berg's spray streams aft). */
  aft: number;
  /** Over how long the spray is thrown (shown s). */
  throwS: number;
  /** The foam ring's final radius (m). */
  ring: number;
  /** Share of the points that hiss on at the hole (the rest thrown). */
  hiss: number;
  /** Droplet size (m). */
  size: number;
}

const LOOKS: Record<HitKind, BurstLook> = {
  // A column of white water higher than her funnels (when the afternoon
  // throws none), falling back over a few seconds.
  torpedo: {
    up: 20,
    out: 7,
    along: 4,
    aft: 0,
    throwS: 0.5,
    ring: 28,
    hiss: 0.15,
    size: 2.2,
  },
  mine: {
    up: 22,
    out: 7,
    along: 4,
    aft: 0,
    throwS: 0.5,
    ring: 32,
    hiss: 0.15,
    size: 2.4,
  },
  // A long low hissing spray along her side as the berg scrapes past.
  iceberg: {
    up: 3.5,
    out: 3,
    along: 2,
    aft: -3,
    throwS: 3,
    ring: 9,
    hiss: 0.45,
    size: 1.3,
  },
  // A crumpling splash: wide and low, thrown along her as well as out.
  ram: {
    up: 7,
    out: 5,
    along: 6,
    aft: 0,
    throwS: 1,
    ring: 16,
    hiss: 0.2,
    size: 1.8,
  },
  rocks: {
    up: 3,
    out: 2.5,
    along: 2,
    aft: -2,
    throwS: 2,
    ring: 8,
    hiss: 0.4,
    size: 1.2,
  },
  // A bomb in the water by her (AirRaid throws the tall splash, and the
  // fireball): the low spray and the ring on the sea.
  bomb: {
    up: 5,
    out: 4,
    along: 4,
    aft: 0,
    throwS: 0.4,
    ring: 22,
    hiss: 0.1,
    size: 2,
  },
};

/** The ring spreads to most of its radius in about this long (shown s). */
const RING_TAU_S = 1.6;
const GRAVITY = 9.81;
/** Reduced motion: spray this much slower and lower. */
const CALM = 0.55;
/** Foam and spray colour. */
const FR = 0.92;
const FG = 0.95;
const FB = 1.0;
/** Per hit: base x, y, z (three), out x, z, along x, z, 1 once final. */
const SLOT = 8;

/** Spray and foam at each hit (see the file's header). */
export class HitBursts implements DamageEffect {
  private readonly cache = new HitCache();
  private placedFor: HitEvent[] | null = null;
  private places = new Float32Array(0);
  private readonly scratch = createFrame();
  private readonly p: V3 = [0, 0, 0];
  private readonly a: V3 = [0, 0, 0];
  private readonly b: V3 = [0, 0, 0];

  constructor(
    readonly spec: ShipSpec,
    readonly hull: HullModel
  ) {}

  update(f: DamageFxFrame, out: FxBuffer): void {
    const hits = this.cache.get(f);
    if (hits.length === 0 || f.track.frames.length === 0) return;
    if (this.placedFor !== hits) {
      this.placedFor = hits;
      this.places = new Float32Array(hits.length * SLOT);
    }
    let active = 0;
    for (const h of hits) if (burstAmount(h.kind, f.t - h.t) > 0) active += 1;
    if (active === 0) return;
    const per = Math.floor(FX_BUDGET[f.quality].hits / active);
    if (per < 4) return;
    for (let k = 0; k < hits.length; k += 1) {
      const h = hits[k];
      const age = f.t - h.t;
      const amount = burstAmount(h.kind, age);
      if (amount <= 0) continue;
      if (!this.place(f.track, h, k)) continue;
      this.drawBurst(f, out, h, k, age, amount, per);
    }
  }

  /**
   * Where hit k struck on the sea (three), and her out and along
   * directions there, from her pose at its time on the body holding its x:
   * worked out once the track has reached it, and kept (the burst stays
   * where it struck as she steams on).
   */
  private place(track: SimTrack, h: HitEvent, k: number): boolean {
    const P = this.places;
    const o = k * SLOT;
    if (P[o + 7] === 1) return true;
    const frames = track.frames;
    const last = frames[frames.length - 1].t;
    const fr = sampleTrackInto(track, Math.min(h.t, last), this.scratch);
    const pose = bodyAt(fr.bodies, h.x, track.breakX);
    if (!pose) return false;
    const p = this.p;
    p[0] = h.x;
    p[1] = h.y;
    p[2] = h.z;
    const base = shipToThreeInto(pose, p, this.a);
    P[o] = base[0];
    P[o + 1] = base[1];
    P[o + 2] = base[2];
    p[1] = h.y + (h.y >= 0 ? 1 : -1);
    const side = shipToThreeInto(pose, p, this.b);
    flatUnit(side[0] - base[0], side[2] - base[2], P, o + 3);
    p[0] = h.x + 1;
    p[1] = h.y;
    const fwd = shipToThreeInto(pose, p, this.b);
    flatUnit(fwd[0] - base[0], fwd[2] - base[2], P, o + 5);
    // Final once the track has reached the hit; until then placed anew.
    P[o + 7] = last >= h.t ? 1 : 0;
    return true;
  }

  private drawBurst(
    f: DamageFxFrame,
    out: FxBuffer,
    h: HitEvent,
    k: number,
    age: number,
    amount: number,
    per: number
  ): void {
    const P = this.places;
    const o = k * SLOT;
    const bx = P[o];
    const bz = P[o + 2];
    const ox = P[o + 3];
    const oz = P[o + 4];
    const ax = P[o + 5];
    const az = P[o + 6];
    const sea = f.seaY(bx, bz);
    const look = LOOKS[h.kind];
    const calm = f.reducedMotion ? CALM : 1;
    // A tall column already stands here by day (the afternoon's): only
    // the low spray at the hole.
    const column = f.day && (h.kind === "torpedo" || h.kind === "mine");
    const up = look.up * calm * (column ? 0.3 : 1) * (0.6 + 0.4 * h.strength);
    const s0 = h.strength;
    const seed = k * 97.13 + h.t;

    // The foam ring spreading on the sea (and foam filling it).
    const nRing = Math.round(per * 0.35);
    const r = 1.5 + look.ring * (1 - Math.exp(-age / RING_TAU_S));
    const life = BURST_LIFE_S[h.kind];
    const ringFade = Math.min(1, age / 0.25) * Math.pow(1 - age / life, 1.5);
    for (let j = 0; j < nRing; j += 1) {
      const ang = fxHash(seed, j) * Math.PI * 2;
      const inner = fxHash(seed + 1, j);
      // Most on the ring's edge, some scattered inside it.
      const rr = r * (inner < 0.7 ? 0.85 + 0.2 * fxHash(seed + 2, j) : inner);
      const px = bx + Math.cos(ang) * rr;
      const pz = bz + Math.sin(ang) * rr;
      const a = s0 * 0.7 * ringFade * (inner < 0.7 ? 1 : 0.5);
      if (a <= 0.01) continue;
      out.push(px, f.seaY(px, pz) + 0.15, pz, FR, FG, FB, a, 2.5 + 2 * inner);
    }

    // The throw: droplets flung up and out from her side, falling back.
    const nHiss = Math.round(per * look.hiss);
    const nThrow = per - nRing - nHiss;
    const g = GRAVITY * calm;
    for (let j = 0; j < nThrow; j += 1) {
      const h1 = fxHash(seed + 3, j);
      const launch = h1 * look.throwS;
      const s = age - launch;
      if (s < 0) continue;
      const vUp = up * (0.35 + 0.65 * fxHash(seed + 4, j));
      const flight = 2 * (vUp / g) + 0.3;
      if (s > flight) continue;
      const vOut = look.out * calm * (0.2 + 0.8 * fxHash(seed + 5, j));
      const vAlong =
        look.along * calm * (fxHash(seed + 6, j) * 2 - 1) + look.aft * calm;
      const u = s / flight;
      const px = bx + ox * vOut * s + ax * vAlong * s;
      const pz = bz + oz * vOut * s + az * vAlong * s;
      const py = Math.max(sea + 0.2, sea + 0.3 + vUp * s - 0.5 * g * s * s);
      const a = s0 * 0.85 * Math.pow(1 - u, 0.7) * Math.min(1, amount * 3);
      if (a <= 0.01) continue;
      const size = look.size * (0.6 + fxHash(seed + 7, j) + 0.4 * s);
      if (!out.push(px, py, pz, FR, FG, FB, a, size)) return;
    }

    // The hiss: spray going on at the hole while the burst lasts (wall
    // time for each droplet's flight only: its strength is the burst's).
    for (let j = 0; j < nHiss; j += 1) {
      const lifeW = (0.6 + 0.6 * fxHash(seed + 8, j)) / calm;
      const ph = f.wall / lifeW + fxHash(seed + 9, j);
      const a01 = ph - Math.floor(ph);
      const outM = 0.5 + look.out * 0.5 * a01 * fxHash(seed + 10, j);
      const alongM =
        look.aft * 1.5 * a01 + (fxHash(seed + 11, j) - 0.5) * look.along * 2;
      const px = bx + ox * outM + ax * alongM;
      const pz = bz + oz * outM + az * alongM;
      const py = sea + 0.3 + up * 0.25 * a01 * (1.2 - a01);
      const a = s0 * 0.6 * amount * (1 - a01);
      if (a <= 0.01) continue;
      const size = look.size * (0.5 + 0.8 * a01);
      if (!out.push(px, py, pz, FR, FG, FB, a, size)) return;
    }
  }
}

/** The body holding ship x (the bow forward of the break, else the stern). */
function bodyAt(
  bodies: readonly BodyPose[],
  x: number,
  breakX: number | null
): BodyPose | undefined {
  if (bodies.length <= 1 || breakX === null) return bodies[0];
  const part = x >= breakX ? "bow" : "stern";
  return bodies.find((b) => b.part === part) ?? bodies[0];
}

/** A unit (x, z) on the sea, into out[i], out[i + 1] (zero: +x). */
function flatUnit(x: number, z: number, out: Float32Array, i: number): void {
  const l = Math.hypot(x, z);
  out[i] = l > 1e-6 ? x / l : 1;
  out[i + 1] = l > 1e-6 ? z / l : 0;
}

const shakeCache = new HitCache();

/**
 * The camera's jolt (m) at the shown time: each hit's, dying away within
 * `SHAKE_S` shown seconds (the strongest now counts). DamageFx passes it
 * to the movie camera's `runtime.shake` (as 0–1 of 0.6 m) while playing;
 * none with reduced motion, hidden, diving or inside her.
 */
export function impactShakeAt(f: DamageFxFrame): number {
  return clamp(shakeOf(shakeCache.get(f), f.t), 0, 1);
}
