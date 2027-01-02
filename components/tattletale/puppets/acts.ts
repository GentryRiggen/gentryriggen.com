import { KINDS } from "@/lib/tattletale/kinds";
import type { Body, Doing, Round, UseId } from "@/lib/tattletale/types";
import { standing, type GranPose } from "./gran";
import { waiting, type KidPose } from "./kid";
import { bump, clamp, mix, ramp, type P3 } from "./rig";

/**
 * What everybody does with their arms and legs: a pose for each moment, as
 * plain numbers. Twelve of these a second are taken, as on any film set.
 */

const PI = Math.PI;

/** What she does to a thing: moved, turned and squashed about its foot. */
export interface ThingPose {
  at: P3;
  turn: P3;
  size: P3;
  /** A lamp flickering, a clock going. */
  glow: number;
}
export const still = (): ThingPose => ({
  at: [0, 0, 0],
  turn: [0, 0, 0],
  size: [1, 1, 1],
  glow: 0,
});

export type PropId =
  | "umbrella"
  | "ball"
  | "duster"
  | "bow"
  | "cup"
  | "book"
  | "hat"
  | "can"
  | "shawl";

/** Something let go of: dust, drops, notes. */
export interface Spray {
  is: "drops" | "dust" | "notes" | "steam" | "leaves";
  at: P3;
}

export interface Act {
  pose: GranPose;
  thing: ThingPose | null;
  prop: PropId | null;
  /** Where it is, if it isn't in her right hand. */
  propAt: P3 | null;
  spray: Spray | null;
}

/** Where the thing is, from where she stands. */
export interface Target3 {
  x: number;
  y: number;
  z: number;
  tall: number;
  half: number;
}

const wave = (k: number, n: number): number => Math.sin(k * PI * 2 * n);

/** How she walks: slippers that hardly leave the floor. */
function walk(p: GranPose, t: number, pace: number, high: number): void {
  const a = t * pace;
  const s = Math.sin(a);
  const c = Math.cos(a);
  p.footL = [0.09, Math.max(0, c) * high, s * 0.17];
  p.footR = [-0.09, Math.max(0, -c) * high, -s * 0.17];
  p.sink = Math.abs(c) * 0.025 - 0.01;
  p.tip = s * 0.06;
  p.headTip = -s * 0.05;
  p.left = [0.25, -0.32, 0.1 - s * 0.14];
  p.right = [-0.25, -0.32, 0.1 + s * 0.14];
}

type Use = (
  p: GranPose,
  o: Act,
  k: number,
  t: Target3,
  face: number,
  isKid: boolean
) => void;

/** Up close to it, turned so you can see them both. */
const near = (p: GranPose, t: Target3, face: number, yaw = 1.05): void => {
  const top = t.y + t.tall;
  p.dz = t.y > 0.1 ? -0.6 : -0.5;
  p.yaw = face * yaw;
  p.lean = t.y > 0.1 ? 0.14 : top < 0.7 ? 0.5 : 0.1;
  p.sink = t.y < 0.1 && top < 0.7 ? -0.17 : 0;
};

/** Takes it up in her hands: where it is then, from its own foot. */
const lift = (o: Act, k: number, t: Target3, to: P3): number => {
  const up = ramp(0.1, 0.24, k) * (1 - ramp(0.82, 0.95, k));
  o.thing!.at = [(to[0] - t.x) * up, (to[1] - t.y) * up, (to[2] - t.z) * up];
  return up;
};

const USES: Record<UseId, Use> = {
  // She is short, so it is a hop up. Ahh.
  sit(p, o, k, t) {
    const on = ramp(0.06, 0.16, k) * (1 - ramp(0.9, 1, k));
    const seat = t.tall > 0.8 ? 0.56 : t.tall;
    const wriggle = wave(k, 7) * bump(0.18, 0.5, k);
    // Sideways on a chair, so that its back can be seen behind hers.
    const isChair = t.tall > 0.8;
    p.yaw = mix(0.5, isChair ? 0.85 : 0.12, on);
    p.dx = isChair ? 0.12 * on : 0;
    p.dz = (t.z - 0.02 + 0.1) * on;
    p.sink =
      on * (seat - 0.42) +
      bump(0.03, 0.16, k) * 0.2 -
      bump(0.14, 0.24, k) * 0.05;
    const swing = Math.sin(k * 34) * 0.07 * on;
    p.footL = [0.1, on * (seat - 0.22), 0.02 + on * 0.24 + swing];
    p.footR = [-0.1, on * (seat - 0.22), 0.02 + on * 0.24 - swing];
    p.tip = wriggle * 0.16;
    p.lean = -0.06 * on;
    p.left = [0.12, -0.34, 0.24];
    p.right = [-0.12, -0.34, 0.24];
    p.lids = on > 0.5 ? (k > 0.45 ? 0.12 : 0.5) : 0.9;
    p.mouth = on > 0.5 ? (k < 0.4 ? "o" : "smile") : "calm";
    p.headTip = k > 0.45 ? 0.16 * on : 0;
    p.headPitch = k > 0.45 ? 0.16 * on : -0.12;
    const squash =
      on * (0.07 + Math.abs(wriggle) * 0.05) + bump(0.14, 0.24, k) * 0.12;
    o.thing!.size = [1 + squash * 0.7, 1 - squash, 1 + squash * 0.7];
    o.thing!.turn = [0, isChair ? 0.5 * on : 0, wriggle * 0.05];
  },
  switch(p, o, k, t, face, isKid) {
    near(p, t, face);
    const pulls = [0.24, 0.42, 0.6]
      .map((a) => bump(a, a + 0.13, k))
      .reduce((a, b) => a + b, 0);
    p.rightAt = [t.x + 0.05, t.y + 0.98 - pulls * 0.14, t.z + 0.12];
    p.look = [0, 0.7];
    p.headPitch = -0.3;
    p.mouth = k < 0.66 ? "calm" : "smile";
    p.brow = k < 0.6 ? 0.4 : -0.1;
    o.thing!.turn = [0, 0, -pulls * 0.05 * face];
    o.thing!.size = [1, 1 - pulls * 0.04, 1];
    const isOn = k > 0.66 || (k > 0.28 && k < 0.4);
    o.thing!.glow = isKid
      ? isOn
        ? 1
        : 0
      : k > 0.3 && k < 0.66 && !isOn
        ? -1
        : 0;
  },
  pour(p, o, k, t, face) {
    near(p, t, face, 0.5);
    const up = lift(o, k, t, [face * 0.3, 0.98, 0.0]);
    const tilt = bump(0.3, 0.72, k);
    o.thing!.turn = [0, 0, -0.75 * tilt];
    o.thing!.at[1] += tilt * 0.1;
    p.rightAt = [
      t.x + o.thing!.at[0] - 0.22 * up,
      t.y + o.thing!.at[1] + 0.18,
      t.z + o.thing!.at[2] + 0.06,
    ];
    p.leftAt = [face * 0.3 + 0.46, 0.76, 0.02];
    o.propAt = [face * 0.3 + 0.48, 0.8, 0.02];
    p.lean = 0.05;
    p.look = [0.3, -0.8];
    p.headPitch = 0.22;
    p.mouth = k > 0.74 ? "o" : "smile";
    o.prop = "cup";
    if (tilt > 0.5)
      o.spray = { is: "drops", at: [face * 0.3 + 0.42, 1.04, 0.03] };
  },
  drop(p, o, k, t, face) {
    near(p, t, face);
    const down = ramp(0.44, 0.54, k);
    const high = t.y + 1.28 - down * 0.5;
    p.rightAt = [t.x, mix(high, t.y + 0.9, ramp(0.6, 0.8, k)), t.z + 0.05];
    p.look = [0, k < 0.5 ? 0.7 : -0.7];
    p.mouth = k < 0.5 ? "calm" : "smile";
    o.prop = k < 0.54 ? "umbrella" : null;
    const jolt = bump(0.5, 0.66, k);
    o.thing!.size = [1 + jolt * 0.14, 1 - jolt * 0.16, 1 + jolt * 0.14];
    o.thing!.turn = [0, 0, wave(k, 9) * bump(0.52, 0.85, k) * 0.07];
  },
  water(p, o, k, t, face) {
    near(p, t, face);
    const isCan = t.tall < 0.7;
    const tilt = bump(0.22, 0.84, k);
    if (isCan) {
      // Her own flowers, on her own wallpaper.
      lift(o, k, t, [face * 0.36, 0.96, 0.05]);
      o.thing!.turn = [0, 0, -face * 0.55 * tilt];
      p.rightAt = [
        t.x + o.thing!.at[0] - face * 0.1,
        t.y + o.thing!.at[1] + 0.38,
        t.z + o.thing!.at[2] + 0.04,
      ];
      if (tilt > 0.4) o.spray = { is: "drops", at: [face * 0.72, 1.06, 0.05] };
    } else {
      p.rightAt = [t.x - face * 0.38, t.y + 1.2 + tilt * 0.06, t.z + 0.3];
      o.prop = "can";
      if (tilt > 0.4)
        o.spray = {
          is: "drops",
          at: [t.x - face * 0.02, t.y + 1.14, t.z + 0.24],
        };
      o.thing!.turn = [wave(k, 11) * 0.05 * tilt, 0, wave(k, 8) * 0.07 * tilt];
      o.thing!.size = [1, 1 - bump(0.2, 0.4, k) * 0.07, 1];
    }
    p.mouth = k < 0.5 ? "smile" : "talk";
    p.headTip = face * 0.14;
    p.look = [0.2, -0.3];
  },
  hug(p, o, k, t, face) {
    near(p, t, face, 0.35);
    const up = lift(o, k, t, [face * 0.17, 0.62, -0.12]);
    const tight = bump(0.3, 0.78, k);
    const sway = wave(k, 2.5) * up;
    p.tip = sway * 0.16;
    p.headTip = -face * 0.3 * up + sway * 0.08;
    p.headPitch = 0.12 * up;
    p.lids = up > 0.6 ? 0.06 : 0.9;
    p.mouth = up > 0.5 ? "smile" : "calm";
    p.leftAt = [
      (face * 0.17 + 0.12) * up + t.x * (1 - up),
      mix(t.y + 0.3, 0.92, up),
      mix(t.z, 0.1, up),
    ];
    p.rightAt = [
      (face * 0.17 - 0.12) * up + t.x * (1 - up),
      mix(t.y + 0.3, 0.82, up),
      mix(t.z, 0.12, up),
    ];
    o.thing!.turn = [0.04, 0.3 * up, -sway * 0.16];
    o.thing!.size = [1 - tight * 0.14, 1 + tight * 0.09, 1 - tight * 0.16];
  },
  bin(p, o, k, t, face) {
    near(p, t, face, 0.7);
    const squash = bump(0.08, 0.36, k);
    const toss = ramp(0.38, 0.48, k);
    p.leftAt =
      k < 0.38
        ? [0.07 + face * 0.1 + squash * 0.03, 0.98 + wave(k, 9) * 0.03, 0.0]
        : null;
    p.rightAt =
      k < 0.38
        ? [-0.07 + face * 0.1 - squash * 0.03, 0.98 - wave(k, 9) * 0.03, 0.0]
        : [face * mix(0.05, 0.4, toss), mix(0.95, 1.35, toss), -0.15];
    o.prop = k < 0.48 ? "ball" : null;
    p.look = [0.3, k < 0.45 ? -0.4 : -0.6];
    p.mouth = k > 0.56 ? "grin" : "calm";
    p.brow = k > 0.56 ? 0.6 : 0;
    const jolt = bump(0.56, 0.72, k);
    o.thing!.size = [1 + jolt * 0.16, 1 - jolt * 0.2, 1 + jolt * 0.16];
    o.thing!.turn = [0, 0, wave(k, 10) * bump(0.58, 0.9, k) * 0.09];
  },
  wind(p, o, k, t, face) {
    near(p, t, face, 0.75);
    const a = k * 32;
    const on = bump(0.1, 0.95, k) > 0.3 ? 1 : 0;
    p.rightAt = [
      t.x - face * t.half * 0.8 + Math.cos(a) * 0.05 * on,
      t.y + Math.min(0.26, t.tall * 0.6) + Math.sin(a) * 0.05 * on,
      t.z + 0.26,
    ];
    p.look = [0.2, -0.5];
    p.headPitch = 0.2;
    p.headTip = face * 0.2;
    p.mouth = "calm";
    o.thing!.turn = [0, 0, Math.sin(a) * 0.045 * on];
    o.thing!.size = [1, 1 + Math.sin(a * 2) * 0.03 * on, 1];
    if (t.tall > 0.5 && k > 0.6) {
      o.spray = { is: "notes", at: [t.x - 0.1, t.y + 1, t.z + 0.3] };
      p.tip = wave(k, 5) * 0.12;
      p.mouth = "smile";
    }
  },
  read(p, o, k, t, face) {
    near(p, t, face, 0.45);
    const page = [0.34, 0.56, 0.76].reduce(
      (a, b) => a + bump(b - 0.05, b + 0.05, k),
      0
    );
    p.leftAt = [0.1 + face * 0.12, 0.98, 0.0];
    p.rightAt = [-0.06 + face * 0.12 + page * 0.12, 0.97 + page * 0.08, 0.02];
    o.prop = "book";
    p.headPitch = 0.34;
    p.look = [wave(k, 5) * 0.7, -0.8];
    p.lids = 0.62;
    p.mouth = k > 0.56 && k < 0.84 ? "grin" : "calm";
    p.tip = k > 0.56 && k < 0.84 ? Math.sin(k * 90) * 0.03 : 0;
    o.thing!.size = [1, 1 - bump(0.05, 0.16, k) * 0.1, 1];
  },
  squeak(p, o, k, t, face) {
    near(p, t, face, 0.4);
    const up = lift(o, k, t, [face * 0.06, 0.98, 0.06]);
    const s = [0.3, 0.46, 0.62].reduce((a, b) => a + bump(b, b + 0.11, k), 0);
    p.leftAt = [
      t.x * (1 - up) + (face * 0.06 + 0.13 - s * 0.03) * up,
      mix(t.y + 0.1, 1.06, up),
      mix(t.z, 0.1, up),
    ];
    p.rightAt = [
      t.x * (1 - up) + (face * 0.06 - 0.13 + s * 0.03) * up,
      mix(t.y + 0.1, 1.06, up),
      mix(t.z, 0.1, up),
    ];
    o.thing!.size = [1 - s * 0.25, 1 + s * 0.24, 1];
    p.brow = s;
    p.mouth = s > 0.4 ? "o" : "grin";
    p.sink = s * 0.02;
    p.look = [0, -0.6];
    p.headPitch = 0.14;
  },
  plump(p, o, k, t, face) {
    near(p, t, face, 0.6);
    const a = k * 26;
    const on = bump(0.08, 0.94, k) > 0.28 ? 1 : 0;
    const l = Math.max(0, Math.sin(a)) * on;
    const r = Math.max(0, -Math.sin(a)) * on;
    const mid = t.y + Math.min(0.25, t.tall * 0.55);
    p.leftAt = [t.x + t.half + 0.12 - l * 0.13, mid + 0.05, t.z + 0.12];
    p.rightAt = [t.x - t.half - 0.12 + r * 0.13, mid + 0.05, t.z + 0.12];
    o.thing!.size = [1 - (l + r) * 0.17, 1 + (l + r) * 0.16, 1 + (l + r) * 0.1];
    o.thing!.turn = [0, 0, (r - l) * 0.13];
    p.lean = 0.24;
    p.mouth = l + r > 0.5 ? "grim" : "calm";
    p.brow = -0.3;
    if (l + r > 0.9)
      o.spray = { is: "dust", at: [t.x, t.y + t.tall, t.z + 0.1] };
  },
  dust(p, o, k, t, face) {
    near(p, t, face);
    const a = k * 38;
    const on = bump(0.06, 0.96, k) > 0.25 ? 1 : 0;
    p.rightAt = [
      t.x - face * 0.08 + Math.sin(a) * 0.12 * on,
      t.y + t.tall * (0.55 + 0.4 * Math.sin(k * 9)),
      t.z + 0.26,
    ];
    o.prop = "duster";
    o.thing!.turn = [0, 0, Math.sin(a) * 0.075 * on];
    p.headTip = face * 0.12;
    p.mouth = "smile";
    p.lids = 0.5;
    if (on && Math.sin(a) > 0.8)
      o.spray = { is: "dust", at: [t.x, t.y + t.tall * 0.8, t.z + 0.2] };
  },
  shake(p, o, k, t, face) {
    near(p, t, face, 0.5);
    const up = lift(o, k, t, [face * 0.46, 1.36, -0.05]);
    const s = Math.sin(k * 60) * bump(0.34, 0.76, k);
    o.thing!.turn = [0, 0, PI * 0.94 * up + s * 0.1];
    o.thing!.at[1] += s * 0.08;
    p.leftAt = [
      t.x + o.thing!.at[0] + 0.13,
      t.y + o.thing!.at[1] - 0.14,
      t.z + o.thing!.at[2] + 0.1,
    ];
    p.rightAt = [
      t.x + o.thing!.at[0] - 0.13,
      t.y + o.thing!.at[1] - 0.14,
      t.z + o.thing!.at[2] + 0.1,
    ];
    p.look = [0.2, 0.3];
    p.brow = 0.5;
    p.mouth = k > 0.66 ? "o" : "calm";
    if (Math.abs(s) > 0.6)
      o.spray = {
        is: "dust",
        at: [t.x + o.thing!.at[0], t.y + o.thing!.at[1] - 0.6, 0],
      };
  },
  knock(p, o, k, t, face) {
    near(p, t, face);
    const n = [0.26, 0.36, 0.46].reduce((a, b) => a + bump(b, b + 0.08, k), 0);
    const listen = ramp(0.5, 0.6, k) * (1 - ramp(0.86, 0.96, k));
    p.lean = 0.42 + listen * 0.2;
    p.sink = -0.12 - listen * 0.04;
    p.headTip = face * listen * 0.5;
    p.rightAt = [
      t.x - face * (t.half + 0.03 - n * 0.06),
      t.y + t.tall * 0.72 + 0.02,
      t.z + 0.18,
    ];
    p.lids = listen > 0.5 ? 0.1 : 0.9;
    p.brow = listen * 0.6;
    p.mouth = listen > 0.5 ? "o" : "calm";
    o.thing!.turn = [0, 0, n * 0.07 * face + listen * wave(k, 9) * 0.02];
    o.thing!.size = [1 + n * 0.04, 1 - n * 0.05, 1];
  },
  play(p, o, k, t, face) {
    near(p, t, face, 0.5);
    const a = Math.sin(k * 21) * bump(0.05, 0.97, k);
    p.leftAt = [t.x + 0.02, t.y + 1.12 + Math.sin(k * 30) * 0.05, t.z + 0.16];
    p.rightAt = [t.x - face * 0.12 + a * 0.2, t.y + 0.62, t.z + 0.28];
    o.prop = "bow";
    p.tip = a * 0.11;
    p.headTip = 0.2 + a * 0.1;
    p.lids = 0.08;
    p.mouth = "smile";
    p.brow = 0.5;
    o.thing!.turn = [0, 0, a * 0.05];
    o.thing!.size = [1, 1 + Math.sin(k * 84) * 0.008, 1];
    o.spray = { is: "notes", at: [t.x, t.y + 1.3, t.z + 0.3] };
  },
  hang(p, o, k, t, face) {
    near(p, t, face);
    const up = ramp(0.16, 0.42, k);
    const reach = bump(0.2, 0.7, k);
    p.rightAt =
      k < 0.62
        ? [
            t.x - face * 0.05,
            mix(t.y + 1.2, t.y + t.tall + 0.04, up),
            t.z + 0.1,
          ]
        : null;
    p.sink = reach * 0.1;
    p.footL = [0.1, 0, 0.02];
    p.look = [0.1, 0.8];
    p.headPitch = -0.35;
    o.prop = "hat";
    p.mouth = k > 0.6 ? "smile" : "calm";
    const weight = bump(0.44, 0.62, k);
    o.thing!.size = [1, 1 - weight * 0.07, 1];
    o.thing!.turn = [0, 0, wave(k, 6) * bump(0.46, 0.9, k) * 0.05];
  },
  spin(p, o, k, t, face) {
    near(p, t, face);
    const go = ramp(0.2, 0.95, k);
    p.rightAt = [
      t.x - face * 0.12 + bump(0.16, 0.3, k) * face * 0.34,
      t.y + t.tall * 0.72,
      t.z + 0.3,
    ];
    o.thing!.turn = [
      0,
      (1 - Math.pow(1 - go, 2.2)) * PI * 10,
      wave(k, 9) * 0.03 * (1 - go),
    ];
    p.headTip = wave(k, 4) * 0.2 * (1 - go);
    p.look = [wave(k, 8) * (1 - go), -0.3];
    p.mouth = k > 0.8 ? "o" : "smile";
    if (k > 0.84)
      p.rightAt = [t.x - face * 0.08, t.y + t.tall * 0.7, t.z + 0.28];
  },
  dress(p, o, k, t, face) {
    near(p, t, face);
    const on = ramp(0.2, 0.44, k);
    p.leftAt = [
      t.x + 0.2,
      mix(0.9, t.y + 1.28, on) - ramp(0.5, 0.62, k) * 0.2,
      t.z + 0.16,
    ];
    p.rightAt = [
      t.x - 0.2,
      mix(0.9, t.y + 1.28, on) - ramp(0.5, 0.62, k) * 0.2,
      t.z + 0.16,
    ];
    o.prop = "shawl";
    o.propAt = [t.x, (p.leftAt as P3)[1] - 0.02, t.z + 0.02];
    const back = ramp(0.66, 0.76, k);
    p.dx = -face * 0.16 * back;
    p.headTip = face * 0.3 * back;
    p.mouth = k > 0.7 ? "smile" : "calm";
    p.lids = k > 0.7 ? 0.55 : 0.9;
    o.thing!.turn = [0, 0, wave(k, 8) * bump(0.4, 0.66, k) * 0.05];
  },
  // All aboard.
  rock(p, o, k, t, face) {
    const on = ramp(0.06, 0.18, k) * (1 - ramp(0.9, 1, k));
    const a = Math.sin(k * 30) * on * 0.24;
    p.yaw = mix(0.5, 1.2, on);
    p.dz = (t.z + 0.04 - 0.02) * on;
    p.dx = (t.x - 0.02) * on;
    p.sink = on * 0.24 + bump(0.03, 0.18, k) * 0.2;
    p.lean = a * 0.8 + 0.12;
    p.footL = [0.15, on * 0.3, 0.1 + a * 0.3];
    p.footR = [-0.15, on * 0.3, 0.1 + a * 0.3];
    p.leftAt = on > 0.5 ? [t.x + 0.3, 0.88 + a * -0.2, t.z + 0.1] : null;
    p.rightAt =
      on > 0.5
        ? [
            mix(t.x + 0.3, t.x - 0.1, bump(0.4, 0.8, k)),
            mix(0.86, 1.6, bump(0.4, 0.8, k)),
            t.z + 0.1,
          ]
        : null;
    p.mouth = on > 0.5 ? "grin" : "calm";
    p.brow = on * 0.8;
    o.thing!.turn = [0, 0, -a];
    o.thing!.size = [1, 1 - on * 0.04, 1];
    void face;
  },
  sweep(p, o, k, t, face) {
    near(p, t, face, 0.8);
    const a = Math.sin(k * 24);
    const on = ramp(0.06, 0.16, k) * (1 - ramp(0.88, 1, k));
    o.thing!.at = [(-t.x + face * 0.42) * on, 0, (-t.z - 0.28) * on];
    o.thing!.turn = [0, 0, (a * 0.34 + face * 0.1) * on];
    const x = t.x + o.thing!.at[0];
    const lean = -Math.sin(o.thing!.turn[2]);
    p.leftAt = [x + lean * 1.22, t.y + 1.18, t.z + o.thing!.at[2] + 0.05];
    p.rightAt = [x + lean * 0.86, t.y + 0.86, t.z + o.thing!.at[2] + 0.07];
    p.tip = a * 0.08;
    p.lean = 0.2;
    p.look = [0, -0.6];
    p.mouth = "smile";
    if (Math.abs(a) > 0.85)
      o.spray = { is: "dust", at: [x + a * 0.5, 0.06, 0] };
  },
  // Aboard. Like a wheel, away and back.
  roll(p, o, k, t, face) {
    near(p, t, face, 0.7);
    const out = bump(0.14, 0.9, k) * 0.62 * face;
    const r = Math.max(0.2, t.tall / 2);
    o.thing!.turn = [0, 0, 0];
    o.thing!.at = [out, Math.abs(Math.sin(k * 20)) * 0.03, 0];
    // It turns about its middle, and its foot is where it is held.
    const a = -out / r;
    o.thing!.turn[2] = a;
    o.thing!.at[0] += Math.sin(a) * r;
    o.thing!.at[1] += r - Math.cos(a) * r;
    p.rightAt = [t.x + out - face * 0.1, t.y + t.tall + 0.02, t.z + 0.2];
    p.lean = 0.3;
    p.look = [0.1, -0.5];
    p.mouth = "smile";
  },
  coil(p, o, k, t, face) {
    near(p, t, face);
    const a = k * 40;
    const on = bump(0.08, 0.94, k);
    p.rightAt = [
      t.x + Math.cos(a) * 0.24 * on,
      t.y + t.tall + 0.06 + on * 0.1,
      t.z + 0.1 + Math.sin(a) * 0.2 * on,
    ];
    p.look = [0, -0.6];
    p.headTip = Math.sin(a) * 0.05;
    p.lids = 0.55;
    o.thing!.turn = [0, k * PI * 2, 0];
    o.thing!.size = [1, 1 + Math.sin(a) * 0.03 * on, 1];
  },
  // On her head, and a salute.
  try(p, o, k, t, face) {
    near(p, t, face, 0.3);
    // Stand and all: that goes down the back of her collar.
    const up = lift(o, k, t, [face * 0.02, 1.67 - t.tall, -0.5]);
    p.sink = -0.1 * up;
    p.leftAt =
      k > 0.08 && k < 0.34
        ? [t.x + o.thing!.at[0] + 0.14, t.y + o.thing!.at[1] + 0.2, t.z + 0.1]
        : null;
    p.rightAt =
      k > 0.4 && k < 0.76
        ? [-0.2, 1.42, 0.14 + bump(0.6, 0.76, k) * 0.2]
        : null;
    p.headPitch = -0.1 * up;
    p.mouth = up > 0.6 ? "grin" : "calm";
    p.brow = up * 0.5;
  },
  feed(p, o, k, t, face) {
    near(p, t, face);
    const on = bump(0.1, 0.9, k);
    const offer = Math.sin(k * 13);
    p.rightAt = [
      t.x - face * (t.half + 0.16 - offer * 0.06),
      t.y + t.tall * 0.86 * on + 0.1,
      t.z + 0.24,
    ];
    p.headTip = face * 0.3 * on;
    p.mouth = k > 0.55 ? "o" : "smile";
    p.brow = k > 0.55 ? 0.6 : 0.2;
    o.thing!.turn = [0, 0, face * 0.06 * Math.max(0, offer) * on];
  },
  peer(p, o, k, t, face) {
    near(p, t, face, 1.25);
    const on = ramp(0.1, 0.24, k) * (1 - ramp(0.82, 0.95, k));
    p.lean = 0.1 + on * 0.3;
    p.headPitch = 0.1;
    p.lids = mix(0.9, 0.3, on);
    p.leftAt = [t.x - face * 0.12, t.y + t.tall * 0.72, t.z + 0.16];
    p.mouth = on > 0.5 ? "o" : "calm";
    o.thing!.turn = [0, Math.sin(k * 9) * 0.35 * on, 0];
  },
  squeeze(p, o, k, t, face) {
    near(p, t, face, 0.35);
    const up = lift(o, k, t, [face * 0.06, 0.74, 0.12]);
    const a = Math.sin(k * 30) * up;
    o.thing!.size = [1 + a * 0.2, 1, 1];
    o.thing!.turn = [0, 0, a * 0.08];
    const x = t.x + o.thing!.at[0];
    const y = t.y + o.thing!.at[1] + t.tall * 0.5;
    p.leftAt = [x + t.half * (1 + a * 0.2), y, t.z + o.thing!.at[2]];
    p.rightAt = [x - t.half * (1 + a * 0.2), y, t.z + o.thing!.at[2]];
    p.tip = a * 0.1;
    p.headTip = a * 0.14;
    p.mouth = "smile";
    p.lids = 0.2;
    if (up > 0.5) o.spray = { is: "notes", at: [x, y + 0.5, t.z + 0.3] };
  },
};

/** A place in something that lasts a while: 0 at its start, 1 at its end. */
const through = (left: number, total: number): number =>
  clamp(1 - left / total);

const OVER: Partial<Record<Doing["do"], number>> = {
  think: 0.95,
  stare: 1.35,
  lean: 1.05,
  poke: 0.5,
  oops: 1.7,
  check: 1.15,
  gasp: 1.2,
  huff: 1.3,
};

/**
 * Her pose now. `t` is seconds; `target` the thing she is busy with, from
 * where she stands.
 */
export function granAct(
  r: Round,
  t: number,
  target: Target3 | null,
  isKid: boolean,
  isWaiting = false
): Act {
  const { gran } = r;
  const d = gran.doing;
  const { face } = gran.at;
  const p = standing();
  const o: Act = {
    pose: p,
    thing: null,
    prop: null,
    propAt: null,
    spray: null,
  };
  p.yaw = face * 0.85;
  const breathe = Math.sin(t * 2.2);
  p.sink = breathe * 0.006;
  const k =
    "left" in d
      ? through(d.left, "total" in d ? d.total : (OVER[d.do] ?? 1))
      : 0;
  const busy = target ?? {
    x: face * 0.6,
    y: 0,
    z: -0.68,
    tall: 0.8,
    half: 0.25,
  };
  switch (d.do) {
    case "count":
      if (isWaiting) {
        // Take your time. She has all night.
        const nod = Math.sin(t * 1.1);
        p.yaw = 0.25 + nod * 0.1;
        p.left = [0.16, -0.2, 0.2];
        p.right = [-0.16, -0.2, 0.2];
        p.headYaw = nod * 0.35;
        p.headTip = Math.sin(t * 0.7) * 0.1;
        p.brow = 0.4;
        p.mouth = "smile";
        p.lids = Math.sin(t * 1.7) > 0.985 ? 0 : 0.85;
        return o;
      }
      // Her face to the clock, and no peeping.
      p.yaw = PI - 0.25;
      p.dz = -0.95;
      p.lean = 0.16;
      p.left = [0.1, 0.2, 0.24];
      p.right = [-0.1, 0.2, 0.24];
      p.tip = Math.sin(t * 2.4) * 0.04;
      p.headTip = Math.sin(t * 2.4) * 0.06;
      if (r.toCount < 1.2) p.lean = 0;
      return o;
    case "tag": {
      // Her hands over her eyes: one, two, three.
      const nod = Math.sin(t * 6.3);
      p.yaw = 0.2;
      p.left = [0.07, 0.24, 0.24];
      p.right = [-0.07, 0.24, 0.24];
      p.lids = 0;
      p.headPitch = 0.1 + nod * 0.06;
      p.headTip = nod * 0.08;
      p.mouth = nod > 0 ? "o" : "smile";
      p.sink = Math.abs(nod) * 0.02;
      return o;
    }
    case "think":
      p.yaw = face * 0.55;
      p.hasGlass = true;
      p.left = [0.1, 0.02 + Math.sin(t * 11) * 0.012, 0.25];
      p.right = [-0.22, -0.16, 0.26];
      p.look = [face * 0.6, 0.8];
      p.headTip = face * 0.16;
      p.headPitch = -0.12;
      p.brow = k < 0.55 ? -0.5 : 0.9;
      p.mouth = k < 0.55 ? "grim" : "o";
      return o;
    case "go":
    case "bluff": {
      const isOnto =
        d.do === "go" &&
        (d.intent.go === "target" ||
          ("clue" in d.intent && d.intent.clue !== null));
      if (d.do === "bluff" && d.legs.length === 0) {
        p.lean = 0.5;
        p.headPitch = -0.1;
        p.brow = 0.9;
        p.mouth = "grin";
        p.hasGlass = true;
        p.right = [-0.1, 0.12, 0.34];
        return o;
      }
      walk(p, t, isOnto ? 8.5 : 9.5, isOnto ? 0.15 : 0.06);
      if (isOnto) {
        // Up on her toes, glass first.
        p.lean = 0.24;
        p.hasGlass = true;
        p.right = [-0.07, 0.02, 0.36];
        p.left = [0.2, -0.04, 0.2];
        p.brow = -0.7;
        p.lids = 0.62;
        p.mouth = "grim";
      } else {
        p.mouth = gran.isHumming
          ? Math.sin(t * 6) > 0
            ? "o"
            : "smile"
          : "calm";
        p.headTip += Math.sin(t * 4.7) * 0.09;
        p.headYaw = -face * 0.25;
      }
      return o;
    }
    case "look": {
      const scan = Math.sin(k * PI * 2);
      p.yaw = face * 0.75;
      p.hasGlass = true;
      p.lean = 0.14;
      p.headYaw = scan * 0.5;
      p.look = [scan, -0.1];
      p.right = [-0.02, 0.17, 0.3];
      p.left = [0.24, -0.26, 0.02];
      p.brow = -0.35;
      p.lids = 0.75;
      return o;
    }
    case "stare":
      p.yaw = face * 0.95;
      p.headPitch = 0.04;
      p.brow = k < 0.35 ? 1 : -0.9;
      p.lids = k < 0.35 ? 1.1 : 0.48;
      p.mouth = k < 0.35 ? "o" : "grim";
      p.lean = 0.08 + k * 0.16;
      p.left = [0.24, -0.3, -0.04];
      p.right = [-0.24, -0.3, -0.04];
      if (gran.bubble?.clue === "doubt") {
        // Oh no you don't.
        p.headYaw = Math.sin(t * 9) * 0.4;
        p.brow = -0.6;
        p.left = [0.15, -0.16, 0.24];
        p.right = [-0.15, -0.16, 0.24];
      }
      return o;
    case "eye": {
      // A good look, glass and all; and off she goes, quite content.
      const secs = d.total - d.left;
      const low = busy.tall + busy.y < 0.75 ? 1 : 0;
      const first = ramp(0, 0.2, secs) * (1 - ramp(0.95, 1.15, secs));
      p.yaw = face * 0.95;
      p.hasGlass = true;
      p.right = [-0.04, 0.12, 0.34];
      p.left = [0.22, -0.26, -0.06];
      p.lean = 0.1 + first * 0.26;
      p.sink = -first * low * 0.1;
      p.look = [0, -0.5 * low];
      p.headTip = Math.sin(secs * 5) * 0.12 * first;
      p.brow = 0.5;
      p.lids = 0.85;
      if (secs < 0.95) return o;
      if (!d.isTwice) {
        p.headPitch = Math.sin((secs - 0.95) * 20) * 0.08;
        p.mouth = "smile";
        return o;
      }
      const back = ramp(1.62, 1.72, secs);
      if (back === 0) {
        // Nothing to see here...
        p.yaw = -face * 0.5;
        p.headYaw = -face * 0.3;
        p.mouth = "o";
        p.hasGlass = false;
        return o;
      }
      // ...or is there?
      const close = ramp(1.95, 2.5, secs);
      p.yaw = face * 1.05;
      p.sink = 0.07 * (1 - close) * back - close * (0.08 + low * 0.14);
      p.lean = 0.02 + close * 0.56;
      p.dx = face * close * 0.34;
      p.brow = close > 0.3 ? -0.7 : 1;
      p.lids = close > 0.3 ? 0.5 : 1.15;
      p.mouth = close > 0.3 ? "grim" : "o";
      p.headTip = close * Math.sin(secs * 9) * 0.2;
      return o;
    }
    case "lean":
      near(p, busy, face, 1.1);
      p.lean = 0.3 + k * 0.28;
      p.dx = face * k * 0.1;
      p.hasGlass = true;
      p.right = [-0.02, 0.1, 0.34];
      p.left = [0.2, -0.22, -0.16];
      p.lids = 0.8;
      p.brow = 0.6;
      p.look = [0, busy.tall + busy.y < 0.7 ? -0.5 : 0];
      p.sink = busy.y + busy.tall < 0.7 ? -0.12 : 0;
      p.headTip = Math.sin(k * 7) * 0.16;
      return o;
    case "poke": {
      near(p, busy, face, 1.1);
      const jab = bump(0.1, 0.5, k) + bump(0.55, 0.95, k) * 0.8;
      p.lean = 0.4;
      p.rightAt = [
        busy.x - face * (busy.half + 0.16 - jab * 0.2),
        busy.y + Math.min(0.85, busy.tall * 0.62),
        busy.z + 0.12,
      ];
      p.brow = -0.8;
      p.mouth = "grim";
      o.thing = still();
      o.thing.turn = [0, 0, -face * jab * 0.11];
      o.thing.size = [1 - jab * 0.06, 1 + jab * 0.03, 1];
      return o;
    }
    case "oops":
      near(p, busy, face, 0.6);
      p.headYaw = k > 0.3 && k < 0.75 ? Math.sin(k * 16) * 0.5 : 0;
      p.brow = k < 0.45 ? 1 : -0.3;
      p.lids = k < 0.3 ? 1.1 : 0.75;
      p.mouth = k < 0.4 ? "o" : "grim";
      p.left = [0.33, -0.1 - ramp(0.6, 0.9, k) * 0.2, 0.18];
      p.right = [-0.33, -0.1 - ramp(0.6, 0.9, k) * 0.2, 0.18];
      p.sink = bump(0.0, 0.2, k) * 0.05;
      return o;
    case "check":
      p.dz = -0.55;
      p.yaw = face * 1.5;
      p.lean = 0.3;
      p.headPitch = 0.1;
      p.rightAt = [face * (0.3 - ramp(0.25, 0.5, k) * 0.5), 1.0, -0.75];
      p.brow = 0.7;
      p.mouth = "grin";
      return o;
    case "gasp": {
      // Found you! Delighted.
      const up = bump(0, 0.28, k);
      p.yaw = face * 0.95;
      p.sink = up * 0.24;
      p.footL = [0.12, up * 0.2, 0.05];
      p.footR = [-0.12, up * 0.2, -0.03];
      p.left = [0.3, 0.3 + Math.sin(t * 30) * 0.03, 0.14];
      p.right = [-0.3, 0.3 - Math.sin(t * 30) * 0.03, 0.14];
      p.brow = 1;
      p.lids = 1.15;
      p.mouth = k < 0.25 ? "o" : "grin";
      return o;
    }
    case "chase":
      walk(p, t, 19, 0.13);
      p.lean = 0.34;
      p.left = [0.15, 0.05 + Math.sin(t * 19) * 0.06, 0.38];
      p.right = [-0.15, 0.05 - Math.sin(t * 19) * 0.06, 0.38];
      p.brow = 0.6;
      p.mouth = "grin";
      return o;
    case "huff":
      p.yaw = face * 0.4;
      p.lean = 0.3 + Math.sin(t * 9) * 0.05;
      p.left = [0.17, -0.34, 0.2];
      p.right = [-0.17, -0.34, 0.2];
      p.mouth = Math.sin(t * 9) > 0 ? "o" : "talk";
      p.brow = 0.5;
      p.lids = 0.6;
      p.headYaw = Math.sin(t * 3) * 0.4;
      return o;
    case "use":
      o.thing = still();
      USES[d.use](p, o, k, busy, face, isKid);
      return o;
    case "done": {
      p.yaw = face * 0.45;
      if (r.ending === "caught") {
        // Got you, and tickled.
        p.lean = 0.3;
        // In the ribs and on the tummy, from an arm's length away.
        const off = r.kid.at.x - r.gran.at.x;
        const way = Math.sign(off) || face;
        p.dx = -way * Math.max(0, 0.57 - Math.abs(off));
        const go = Math.sin(t * 24) * 0.03;
        const ribs: P3 = [off - way * 0.19, 0.42 + go, 0.06];
        const tummy: P3 = [off - way * 0.03, 0.36 - go, 0.24];
        p.leftAt = way > 0 ? ribs : tummy;
        p.rightAt = way > 0 ? tummy : ribs;
        p.mouth = "grin";
        p.tip = Math.sin(t * 12) * 0.05;
        p.yaw = face * 0.8;
      } else {
        const wag = Math.sin(t * 7);
        p.left = [0.16, -0.2, 0.22];
        p.right = [-0.2, 0.2 + wag * 0.02, 0.22];
        p.headTip = wag * 0.1;
        p.mouth = "smile";
        p.brow = 0.5;
      }
      return o;
    }
  }
}

/* ---- You ---- */

export function kidAct(r: Round, t: number, stepAt: number): KidPose {
  const { kid, gran } = r;
  const p = waiting();
  const face = kid.at.face;
  p.yaw = face * 0.82;
  const link: Body["link"] = kid.at.link;
  if (r.ending) {
    if (r.ending === "caught") {
      // Tickled: no dignity at all.
      p.yaw = face * 0.3;
      p.left = [0.2, 0.14 + Math.sin(t * 26) * 0.06, 0.06];
      p.right = [-0.2, 0.14 - Math.sin(t * 26) * 0.06, 0.06];
      p.tip = Math.sin(t * 17) * 0.13;
      p.lids = 0.1;
      p.mouth = "grin";
      p.sink = -0.03;
      p.headPitch = -0.2;
      p.bob = Math.sin(t * 17) * 0.5;
    } else {
      const hop = Math.abs(Math.sin(t * 8));
      p.yaw = Math.sin(t * 4) * 0.5;
      p.sink = hop * 0.14;
      p.footL = [0.1, hop * 0.13, 0.03];
      p.footR = [-0.1, hop * 0.13, 0];
      p.left = [0.2, 0.2, 0.05];
      p.right = [-0.2, 0.2, 0.05];
      p.mouth = "grin";
      p.bob = -hop * 0.5;
    }
    return p;
  }
  if (link === "slide") {
    p.yaw = PI / 2;
    p.sink = -0.17;
    p.lean = -0.3;
    p.footL = [0.07, 0.07, 0.26];
    p.footR = [-0.07, 0.05, 0.25];
    p.left = [0.16, 0.24, 0];
    p.right = [-0.16, 0.24, 0];
    p.mouth = "grin";
    p.bob = -0.6;
    return p;
  }
  const isNear =
    !gran.at.link &&
    gran.at.f === kid.at.f &&
    Math.abs(gran.at.x - kid.at.x) < 4;
  if (kid.isMoving && kid.gait === "run") {
    const a = stepAt * 9.5;
    const s = Math.sin(a);
    const c = Math.cos(a);
    p.footL = [0.06, Math.max(0, c) * 0.16, s * 0.2];
    p.footR = [-0.06, Math.max(0, -c) * 0.16, -s * 0.2];
    p.sink = Math.abs(s) * 0.045 - 0.02;
    p.lean = 0.3;
    p.left = [0.17, -0.08, -s * 0.17 + 0.03];
    p.right = [-0.17, -0.08, s * 0.17 + 0.03];
    p.mouth = isNear ? "o" : "grin";
    p.lids = 1.1;
    p.bob = c * 0.4;
    return p;
  }
  if (kid.carrying !== null) {
    // Short steps, and everything above the hat.
    const s = Math.sin(stepAt * 12) * (kid.isMoving ? 1 : 0);
    const thing = r.things.find((o) => o.key === kid.carrying);
    const isLow = !thing || KINDS[thing.kind].size === "small";
    p.left = isLow ? [0.09, 0.02, 0.2] : [0.17, 0.25, 0.05];
    p.right = isLow ? [-0.09, 0.02, 0.2] : [-0.17, 0.25, 0.05];
    p.footL = [0.075, Math.max(0, s) * 0.09, s * 0.1];
    p.footR = [-0.075, Math.max(0, -s) * 0.09, -s * 0.1];
    p.sink = -0.035 - Math.abs(s) * 0.02;
    p.tip = isLow ? 0 : Math.sin(t * 2.3) * 0.05 + s * 0.05;
    p.lean = isLow ? -0.08 : 0.05;
    p.mouth = isNear ? "o" : isLow ? "smile" : "calm";
    p.lids = isLow ? 1 : 0.7;
    p.look = [0, isLow ? 0 : 0.7];
    return p;
  }
  if (kid.isMoving) {
    // On tiptoe: knees high, paws up, every step put down with care.
    const a = stepAt * 9;
    const s = Math.sin(a);
    const c = Math.cos(a);
    p.footL = [0.06, 0.03 + Math.max(0, c) * 0.17, s * 0.15];
    p.footR = [-0.06, 0.03 + Math.max(0, -c) * 0.17, -s * 0.15];
    p.sink = 0.02 + Math.abs(c) * 0.02;
    p.lean = 0.14;
    p.left = [0.1, 0.02 + s * 0.03, 0.19];
    p.right = [-0.1, 0.02 - s * 0.03, 0.19];
    p.headYaw = -Math.sin(a * 0.5) * 0.25;
    p.look = [Math.sin(a * 0.5) * -0.5, 0];
    p.mouth = isNear ? "o" : "smile";
    p.bob = s * 0.16;
    return p;
  }
  // Waiting: a look about, a shuffle of socks.
  const glance = Math.sin(t * 0.9) + Math.sin(t * 1.7);
  p.yaw = face * 0.5;
  p.headYaw = glance * 0.3;
  p.look = [glance * 0.5, 0];
  p.sink = Math.sin(t * 2.6) * 0.006;
  p.mouth = "smile";
  if (isNear) {
    p.left = [0.09, 0.07, 0.16];
    p.right = [-0.09, 0.07, 0.16];
    p.lids = 1.15;
    p.mouth = "o";
  }
  if (Math.sin(t * 1.3) > 0.992 || Math.sin(t * 2.07) > 0.994) p.lids = 0;
  return p;
}
