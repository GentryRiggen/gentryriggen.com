import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  createPerson,
  motorboatAt,
  personAt,
  type DollarPeoplePlan,
  type MotorboatState,
  type PersonState,
} from "@/lib/shipwreck/leaky/people";
import {
  createFrame,
  sampleTrackInto,
  type BodyPose,
  type SimFrame,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import { shipToThreeInto, type V3 } from "./cameraMath";
import { hash } from "./quarryLayout";

/**
 * A small boat's leaks made visible (the $1 Yacht's, her R5): water
 * welling up round her stern, bubbles along the edge of her deck as it
 * goes under, a stream of them rising as she goes down, a last ring of
 * bubbles and one more. Splashes for the people who jump, and the
 * motorboat's wake. All of it follows the shown time (never a running
 * clock), so a replay or a scrub shows the same bubbles. Gentle and round:
 * the liners' steam and jets (`DamageFx`) would swallow her whole.
 */

export const BUBBLE_POOL = 640;

/** Bubble looks: a soft patch of foam, a round bubble with a bright rim,
 *  a ring on the water. */
export const LOOK = { foam: 0, bubble: 1, ring: 2 } as const;

/** The points drawn this frame: place and size (m), then look and alpha. */
export class BubbleBuffer {
  readonly place = new Float32Array(BUBBLE_POOL * 4);
  readonly look = new Float32Array(BUBBLE_POOL * 2);
  n = 0;

  add(
    x: number,
    y: number,
    z: number,
    size: number,
    look: number,
    alpha: number
  ): void {
    if (this.n >= BUBBLE_POOL || alpha <= 0.01 || size <= 0) return;
    const i = this.n;
    this.place[i * 4] = x;
    this.place[i * 4 + 1] = y;
    this.place[i * 4 + 2] = z;
    this.place[i * 4 + 3] = size;
    this.look[i * 2] = look;
    this.look[i * 2 + 1] = alpha;
    this.n += 1;
  }
}

export interface BubbleScene {
  spec: ShipSpec;
  track: SimTrack;
  /** Her pose as drawn, the shown time, and the water's height there. */
  pose: BodyPose;
  t: number;
  seaY: (x: number, z: number) => number;
  /** Her own people and motorboat (null: none in this story). */
  people: { plan: DollarPeoplePlan | null } | null;
}

function clamp01(u: number): number {
  return u < 0 ? 0 : u > 1 ? 1 : u;
}
function smooth(a: number, b: number, x: number): number {
  const u = clamp01((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}

/** Glug. Glug. Glug: bubbles come in bursts, about one every 2 s. */
function glug(t: number): number {
  const u = (((t * 0.48) % 1) + 1) % 1;
  return u < 0.45 ? Math.sin((u / 0.45) * Math.PI) : 0;
}

const p: V3 = [0, 0, 0];
const local = [0, 0, 0];

export class LeakBubbles {
  private readonly sampled: SimFrame = createFrame();
  private readonly boat: MotorboatState = { x: 0, y: 0, yaw: 0, speed: 0 };
  private readonly person: PersonState = createPerson();

  update(s: BubbleScene, out: BubbleBuffer): void {
    out.n = 0;
    const { track } = s;
    const gone = track.sankAtT;
    const leaking =
      s.t > 0 &&
      track.frames.length > 0 &&
      track.frames[track.frames.length - 1].waterAboardT > 0.5;
    if (leaking) {
      if (gone === null || s.t < gone + 1.5) this.welling(s, out);
      this.stream(s, out);
    }
    if (gone !== null) this.lastRing(s, gone, out);
    if (s.people) {
      this.boatWake(s, out);
      if (s.people.plan) this.splashes(s, s.people.plan, out);
      this.touchdown(s, out);
    }
  }

  /** Water welling up round her hull where her skin meets it, busiest at
   *  the low end, and along the deck's edge once that is going under. */
  private welling(s: BubbleScene, out: BubbleBuffer): void {
    const { spec, pose, t } = s;
    const half = spec.loa / 2;
    const low = pose.pitch <= 0 ? -1 : 1;
    const tilt = Math.abs(pose.pitch);
    const started = smooth(2, 14, t);
    const busy = started * (0.45 + 0.55 * smooth(0.05, 0.35, tilt));
    const N = 190;
    const LIFE = 1.7;
    for (let i = 0; i < N; i += 1) {
      const off = hash(i, 71);
      const turn = t / LIFE + off;
      const n = Math.floor(turn);
      const age = turn - n;
      const r1 = hash(i, n * 0.37 + 1);
      const r2 = hash(i, n * 0.37 + 2);
      const r3 = hash(i, n * 0.37 + 3);
      if (r3 > busy) continue;
      // Most at the low end, a few as far as amidships.
      const along = low * (half * (1.08 - 1.15 * r1 * r1));
      // Find where her side (or her deck's edge) crosses the water there.
      const side = r2 < 0.5 ? -1 : 1;
      const across = side * spec.beam * 0.5 * (0.86 + 0.16 * hash(i, 7));
      const sp = Math.sin(pose.pitch);
      const cp = Math.cos(pose.pitch);
      const sr = Math.sin(pose.roll);
      const cr = Math.cos(pose.roll);
      const z = (-pose.z + sp * along - cp * sr * across) / (cp * cr || 1);
      const top = spec.sheerZ(Math.max(-half, Math.min(half, along)));
      if (z < 0.1 || z > top + 0.5) continue;
      // Across the stern itself as well as down its sides.
      const y =
        Math.abs(along) > half * 0.93 ? across * (2 * hash(i, 9) - 1) : across;
      local[0] = along;
      local[1] = y * 1.05;
      local[2] = z;
      shipToThreeInto(pose, local, p);
      const spread = age * (0.35 + 0.5 * r2);
      const fade = Math.sin(Math.PI * Math.min(1, age * 1.15 + 0.08));
      const isFoam = i % 3 === 0;
      const x3 = p[0] + low * Math.cos(pose.yaw) * spread * r3 * 0.8;
      const z3 = p[2] - side * spread;
      out.add(
        x3,
        s.seaY(x3, z3) + 0.05,
        z3,
        isFoam ? 0.35 + 0.5 * age : 0.1 + 0.16 * r1,
        isFoam ? LOOK.foam : LOOK.bubble,
        (isFoam ? 0.34 : 0.85) * fade
      );
    }
  }

  /** Air out of her as she fills: up from her low end under the water, in
   *  glugs, while she plunges and for a while on the bottom. */
  private stream(s: BubbleScene, out: BubbleBuffer): void {
    const { spec, pose, t, track } = s;
    const gone = track.sankAtT;
    const half = spec.loa / 2;
    const end = track.endT;
    const N = 150;
    const LIFE = 3.4;
    for (let i = 0; i < N; i += 1) {
      const turn = t / LIFE + hash(i, 81);
      const n = Math.floor(turn);
      const age = turn - n;
      const born = t - age * LIFE;
      if (born < 8) continue;
      const tipped = smooth(0.12, 0.45, Math.abs(pose.pitch));
      const after = gone === null ? 1 : 1 - smooth(gone + 4, end + 6, born);
      const before = 0.18 + 0.82 * tipped;
      const gush = gone !== null && born > gone ? 0.55 : before;
      if (hash(i, n + 5) > gush * after * (0.35 + 0.65 * glug(born))) continue;
      const low = pose.pitch <= 0 ? -1 : 1;
      const r1 = hash(i, n + 0.3);
      const r2 = hash(i, n + 0.6);
      local[0] = low * half * (0.95 - 1.2 * r1);
      local[1] = (r2 - 0.5) * spec.beam * 0.9;
      local[2] = spec.sheerZ(0) * (0.5 + 0.4 * hash(i, 4));
      shipToThreeInto(pose, local, p);
      const sea = s.seaY(p[0], p[2]);
      const from = p[1];
      if (from > sea - 0.4) continue;
      const size = 0.12 + 0.3 * r2 * r2;
      const wob = 0.25 * Math.sin(age * 9 + i);
      // Up at about 2.2 m/s, then a moment as a dome on the water.
      const y = Math.min(sea + size * 0.25, from + age * LIFE * 2.2);
      const atTop = y > sea;
      const restS = age * LIFE - (sea - from) / 2.2;
      if (atTop && restS > 0.7) continue;
      out.add(
        p[0] + wob * (1 + age),
        y,
        p[2] + wob * Math.cos(i) + (r1 - 0.5) * age,
        size * (atTop ? 1.4 : 1),
        LOOK.bubble,
        atTop ? 0.95 : 0.6
      );
    }
  }

  /** She is gone: a ring of bubbles spreading, then, when it is nearly
   *  still again, one last blup. */
  private lastRing(s: BubbleScene, gone: number, out: BubbleBuffer): void {
    const age = s.t - gone;
    if (age < 0 || age > 30) return;
    const at = sampleTrackInto(s.track, gone, this.sampled).bodies[0];
    const cx = at.x;
    const cz = -at.y;
    const scale = s.spec.loa / 17;
    const ring = smooth(0, 13, age);
    const radius = (0.7 + 4.6 * ring) * scale;
    const fade = 1 - smooth(8, 15, age);
    for (let i = 0; i < 54; i += 1) {
      const a = (i / 54) * Math.PI * 2 + hash(i, 91) * 0.12;
      const bob = 0.5 + 0.5 * Math.sin(age * 4 + i * 1.7);
      const r = radius * (0.9 + 0.2 * hash(i, 92));
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      const popped = hash(i, 93) * 12 + 3 < age;
      if (popped) continue;
      out.add(
        x,
        s.seaY(x, z) + 0.06,
        z,
        (0.2 + 0.34 * hash(i, 94)) * (0.8 + 0.25 * bob) * scale,
        LOOK.bubble,
        fade
      );
    }
    for (let k = 0; k < 3; k += 1) {
      const u = (age - k * 1.6) / 7;
      if (u > 0 && u < 1)
        out.add(
          cx,
          s.seaY(cx, cz) + 0.04,
          cz,
          (2 + 14 * u) * scale,
          LOOK.ring,
          0.5 * (1 - u) * Math.min(1, u * 8)
        );
    }
    // The last one.
    const blup = age - 16.5;
    if (blup > 0 && blup < 1.1)
      out.add(
        cx,
        s.seaY(cx, cz) + 0.1,
        cz,
        (0.15 + 0.75 * smooth(0, 0.9, blup)) * scale,
        LOOK.bubble,
        1
      );
    const pop = (blup - 1.1) / 3;
    if (pop > 0 && pop < 1)
      out.add(
        cx,
        s.seaY(cx, cz) + 0.05,
        cz,
        (0.6 + 5 * pop) * scale,
        LOOK.ring,
        0.8 * (1 - pop)
      );
  }

  /** A splash for each who jumps, and ripples round a swimmer. */
  private splashes(
    s: BubbleScene,
    plan: DollarPeoplePlan,
    out: BubbleBuffer
  ): void {
    for (let k = 0; k < plan.jumps.length; k += 1) {
      const j = plan.jumps[k];
      const age = s.t - j.splashT;
      if (age < 0 || s.t > j.safeT) continue;
      const x = j.splash[0];
      const z = -j.splash[1];
      const big = 0.8 + 1.1 * j.tuck;
      if (age < 1.5) {
        const N = 46;
        for (let i = 0; i < N; i += 1) {
          const a = (i / N) * Math.PI * 2 + hash(i, k);
          const out1 = (0.5 + 1.3 * hash(i, k + 20)) * big;
          const up = (3 + 3.4 * hash(i, k + 30)) * Math.sqrt(big);
          const y = up * age - 4.9 * age * age;
          if (y < -0.1) continue;
          out.add(
            x + Math.cos(a) * (0.25 + out1 * age),
            y + 0.1,
            z + Math.sin(a) * (0.25 + out1 * age),
            (0.2 + 0.3 * hash(i, k + 40)) * big,
            i % 3 === 0 ? LOOK.bubble : LOOK.foam,
            0.95 * (1 - age / 1.6)
          );
        }
      }
      for (let i = 0; i < 2; i += 1) {
        const u = (age - i * 0.35) / 2.6;
        if (u > 0 && u < 1)
          out.add(x, 0.04, z, (0.8 + 4.4 * u) * big, LOOK.ring, 0.75 * (1 - u));
      }
      if (s.t < j.reachT && age > 1) {
        const w = personAt(plan, s.pose, k, s.t, this.person);
        const u = (s.t * 0.9 + k * 0.3) % 1;
        out.add(w.x, 0.04, -w.y, 0.8 + 1.5 * u, LOOK.ring, 0.45 * (1 - u));
      }
    }
  }

  /** The motorboat's white wake, where it has just been. */
  private boatWake(s: BubbleScene, out: BubbleBuffer): void {
    const plan = s.people?.plan ?? null;
    for (let i = 0; i < 34; i += 1) {
      const back = 0.25 + i * 0.16;
      const b = motorboatAt(plan, s.t - back, this.boat);
      if (b.speed < 0.5) continue;
      const strong = clamp01(b.speed / 3) * (1 - i / 34);
      const side = i % 2 === 0 ? -1 : 1;
      const wide = 0.25 + back * 0.22 * (0.5 + hash(i, 12));
      const ax = -3 * Math.cos(b.yaw) - side * wide * Math.sin(b.yaw);
      const ay = -3 * Math.sin(b.yaw) + side * wide * Math.cos(b.yaw);
      out.add(
        b.x + ax,
        0.05,
        -(b.y + ay),
        0.5 + back * 0.18,
        LOOK.foam,
        0.62 * strong
      );
    }
  }

  /** The ripples as the crane sets her down. */
  private touchdown(s: BubbleScene, out: BubbleBuffer): void {
    const from = -2.4;
    for (let k = 0; k < 3; k += 1) {
      const u = (s.t - from - k * 1.3) / 6;
      if (u > 0 && u < 1)
        out.add(
          s.pose.x,
          0.03,
          -s.pose.y,
          (9 + 18 * u) * 1,
          LOOK.ring,
          0.3 * (1 - u) * Math.min(1, u * 6)
        );
    }
  }
}
