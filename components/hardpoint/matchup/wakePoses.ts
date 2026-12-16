import type { FactionId } from "@/lib/hardpoint/battle/types";

/**
 * How a Walker wakes up (0.51.0), as numbers: pure functions of the seconds
 * since its pilot climbed in. It takes their weight, power spreads out from
 * the cockpit, it stands, its eyes come on, and it shows what it is, in its
 * faction's way. Then it stands ready for as long as you like.
 * `strike` in hangar/models/rig.js puts it in the pose.
 */

/** [forward, out, elbow], in radians. */
type Arm = readonly [number, number, number];

export interface Pose {
  turn: number;
  crouch: number;
  lean: number;
  roll: number;
  twist: number;
  nod: number;
  look: number;
  right: Arm;
  left: Arm;
  stepRight: number;
  stepLeft: number;
  flare: number;
  hop: number;
}

export const EASY: Pose = {
  turn: 0,
  crouch: 0,
  lean: 0,
  roll: 0,
  twist: 0,
  nod: 0,
  look: 0,
  right: [0, 0, 0],
  left: [0, 0, 0],
  stepRight: 0,
  stepLeft: 0,
  flare: 0,
  hop: 0,
};

/** How it gets to a key: eased, flung there, or falling onto it. */
export type How = "ease" | "snap" | "fall";
export type Key = readonly [at: number, pose: Partial<Pose>, how?: How];

const CURVES: Readonly<Record<How, (u: number) => number>> = {
  ease: (u) => u * u * (3 - 2 * u),
  snap: (u) => 1 - (1 - u) ** 4,
  fall: (u) => u ** 3,
};

const clamp01 = (u: number) => Math.min(1, Math.max(0, u));

export function mixPose(a: Pose, b: Pose, u: number): Pose {
  const lerp = (p: number, q: number) => p + (q - p) * u;
  const arm = (p: Arm, q: Arm): Arm => [
    lerp(p[0], q[0]),
    lerp(p[1], q[1]),
    lerp(p[2], q[2]),
  ];
  return {
    turn: lerp(a.turn, b.turn),
    crouch: lerp(a.crouch, b.crouch),
    lean: lerp(a.lean, b.lean),
    roll: lerp(a.roll, b.roll),
    twist: lerp(a.twist, b.twist),
    nod: lerp(a.nod, b.nod),
    look: lerp(a.look, b.look),
    right: arm(a.right, b.right),
    left: arm(a.left, b.left),
    stepRight: lerp(a.stepRight, b.stepRight),
    stepLeft: lerp(a.stepLeft, b.stepLeft),
    flare: lerp(a.flare, b.flare),
    hop: lerp(a.hop, b.hop),
  };
}

const full = (pose: Partial<Pose>): Pose => ({ ...EASY, ...pose });

export function play(keys: readonly Key[], t: number): Pose {
  const next = keys.findIndex(([at]) => at > t);
  if (next === 0) return full(keys[0][1]);
  if (next < 0) return full(keys[keys.length - 1][1]);
  const [from, a] = keys[next - 1];
  const [to, b, how = "ease"] = keys[next];
  return mixPose(full(a), full(b), CURVES[how]((t - from) / (to - from)));
}

/** When its eyes come on. */
export const EYES_AT = 1.2;
/** When its move lands, and shakes the ground. */
export const MOVE_AT = 2;
/** From here it only stands ready. */
export const READY_AT = 3;

/** Braced: knees and elbows bent, turned a little to the other one. */
const READY: Partial<Pose> = {
  crouch: 0.14,
  lean: 0.04,
  twist: 0.1,
  look: 0.12,
  right: [0.06, 0.1, 0.4],
  left: [0.02, 0.1, 0.34],
};

const WAKE: readonly Key[] = [
  [0, {}],
  // The pilot's weight lands.
  [
    0.14,
    {
      crouch: 0.5,
      lean: 0.16,
      nod: 0.3,
      right: [0.1, 0.03, 0.1],
      left: [0.1, 0.03, 0.1],
    },
    "snap",
  ],
  [
    0.42,
    {
      crouch: 0.42,
      lean: 0.2,
      nod: 0.42,
      right: [0.16, 0.04, 0.12],
      left: [0.16, 0.04, 0.12],
    },
  ],
  // Arms first, then the back straightens.
  [
    0.86,
    {
      crouch: 0.26,
      lean: 0.1,
      nod: 0.42,
      right: [0, 0.24, 0.95],
      left: [0, 0.24, 0.95],
    },
  ],
  [
    1.16,
    {
      crouch: 0.04,
      lean: -0.05,
      nod: 0.3,
      right: [-0.1, 0.3, 0.8],
      left: [-0.1, 0.3, 0.8],
    },
  ],
  [
    1.3,
    {
      lean: -0.08,
      nod: -0.14,
      look: 0.1,
      right: [-0.12, 0.24, 0.6],
      left: [-0.12, 0.24, 0.6],
    },
    "snap",
  ],
];

const MOVES: Readonly<Record<FactionId, readonly Key[]>> = {
  // Dug In: a foot up, and down like a gatepost.
  brass: [
    [
      1.78,
      {
        stepRight: 1.35,
        lean: -0.1,
        roll: 0.07,
        right: [0.2, 0.3, 1.3],
        left: [0.2, 0.3, 1.3],
      },
    ],
    [
      MOVE_AT,
      {
        crouch: 0.75,
        lean: 0.2,
        nod: -0.16,
        look: 0.12,
        right: [0.3, 0.5, 1.25],
        left: [0.3, 0.5, 1.25],
        flare: 0.5,
      },
      "fall",
    ],
    [
      2.5,
      {
        crouch: 0.62,
        lean: 0.16,
        nod: -0.16,
        look: 0.12,
        right: [0.28, 0.46, 1.2],
        left: [0.28, 0.46, 1.2],
      },
    ],
  ],
  // Hot Start: winds up, and throws its arms wide.
  rattlers: [
    [
      1.72,
      {
        crouch: 0.85,
        lean: 0.34,
        nod: 0.1,
        right: [-0.5, 0.25, 0.5],
        left: [-0.5, 0.25, 0.5],
      },
    ],
    [
      MOVE_AT,
      {
        lean: -0.2,
        nod: -0.22,
        hop: 0.12,
        right: [0.35, 1.15, 0.75],
        left: [0.35, 1.15, 0.75],
        flare: 1,
      },
      "snap",
    ],
    [
      2.2,
      {
        crouch: 0.3,
        lean: -0.06,
        nod: 0.02,
        look: 0.3,
        right: [0.35, 1.05, 0.95],
        left: [0.35, 1.05, 0.95],
        flare: 0.9,
      },
    ],
    [
      2.38,
      {
        crouch: 0.22,
        lean: -0.08,
        look: -0.2,
        right: [0.35, 1.08, 0.85],
        left: [0.35, 1.08, 0.85],
        flare: 0.9,
      },
    ],
    [
      2.56,
      {
        crouch: 0.26,
        lean: -0.04,
        look: 0.25,
        right: [0.3, 0.9, 0.8],
        left: [0.3, 0.9, 0.8],
        flare: 0.4,
      },
    ],
  ],
  // Fade: sinks low, and reaches out.
  quiet: [
    [
      1.7,
      {
        crouch: 0.7,
        lean: 0.14,
        twist: -0.3,
        nod: 0.14,
        look: -0.3,
        right: [-0.3, 0.2, 0.6],
        left: [0, 0.2, 0.5],
      },
    ],
    [
      MOVE_AT,
      {
        crouch: 0.85,
        lean: 0.24,
        twist: 0.4,
        nod: -0.06,
        look: 0.25,
        right: [1.15, 0.12, 0.35],
        left: [-0.45, 0.35, 0.5],
        flare: 0.7,
      },
      "snap",
    ],
    [
      2.5,
      {
        crouch: 0.95,
        lean: 0.26,
        twist: 0.42,
        nod: -0.06,
        look: 0.28,
        roll: 0.05,
        right: [1.2, 0.1, 0.25],
        left: [-0.45, 0.38, 0.5],
        flare: 0.6,
      },
    ],
  ],
  // Watchtower: finds you, and takes aim.
  overwatch: [
    [
      1.7,
      {
        twist: -0.35,
        look: 0.5,
        crouch: 0.1,
        right: [0.3, 0.2, 1.7],
        left: [0, 0.2, 0.6],
      },
    ],
    [
      MOVE_AT,
      {
        crouch: 0.5,
        lean: 0.04,
        twist: 0.75,
        nod: 0.02,
        look: 0.05,
        right: [1.52, 0.1, 0],
        left: [-0.45, 0.4, 0.9],
        stepLeft: 0,
        flare: 0.8,
      },
      "snap",
    ],
    [
      2.55,
      {
        crouch: 0.46,
        lean: 0.04,
        twist: 0.78,
        nod: 0.02,
        look: 0.05,
        right: [1.5, 0.1, 0.02],
        left: [-0.45, 0.4, 0.9],
        flare: 0.5,
      },
    ],
  ],
};

/** Small things it does while you read, one every few seconds. */
const FIDGETS: readonly (readonly Key[])[] = [
  // Rolls its shoulders.
  [
    [0, READY],
    [
      0.5,
      {
        ...READY,
        crouch: 0.02,
        lean: -0.1,
        right: [-0.35, 0.4, 0.7],
        left: [-0.35, 0.4, 0.7],
      },
    ],
    [
      0.9,
      {
        ...READY,
        crouch: 0.24,
        lean: 0.1,
        right: [0.3, 0.2, 0.9],
        left: [0.3, 0.2, 0.9],
      },
    ],
    [1.5, READY],
  ],
  // Looks itself over.
  [
    [0, READY],
    [0.45, { ...READY, look: -0.45, nod: 0.25, right: [0.75, 0.2, 0.9] }],
    [1.1, { ...READY, look: -0.4, nod: 0.28, right: [0.8, 0.25, 1.2] }],
    [1.6, READY],
  ],
  // Shifts its feet.
  [
    [0, READY],
    [0.35, { ...READY, roll: -0.05, stepLeft: 0.6 }],
    [0.6, { ...READY, crouch: 0.3, roll: 0.02 }, "fall"],
    [1.1, READY],
  ],
];
const FIDGET_EVERY = 5.2;
const FIRST_FIDGET = 2.4;

/** Its pose `t` seconds after its pilot climbed in. */
export function wakePose(faction: FactionId, t: number): Pose {
  if (t < READY_AT)
    return play([...WAKE, ...MOVES[faction], [READY_AT, READY]], t);
  const rest = t - READY_AT;
  const n = Math.floor((rest - FIRST_FIDGET) / FIDGET_EVERY);
  const pose =
    n < 0
      ? full(READY)
      : play(
          FIDGETS[n % FIDGETS.length],
          rest - FIRST_FIDGET - n * FIDGET_EVERY
        );
  // It breathes.
  const k = clamp01(rest);
  return {
    ...pose,
    crouch: pose.crouch + k * 0.045 * (1 - Math.cos(rest * 1.9)),
    lean: pose.lean + k * 0.016 * Math.sin(rest * 1.9),
    roll: pose.roll + k * 0.012 * Math.sin(rest * 0.83),
    look: pose.look + k * 0.07 * Math.sin(rest * 0.6),
  };
}

/** How far the power has come from the cockpit: 1000 is everywhere. */
export function waveAt(t: number): number {
  if (t < 0.12) return -2;
  if (t < EYES_AT - 0.08) return 10 * ((t - 0.12) / (EYES_AT - 0.2)) ** 0.8;
  // The eyes: on, off, on.
  if (t < EYES_AT) return 10;
  if (t < EYES_AT + 0.05) return 1000;
  if (t < EYES_AT + 0.12) return 10;
  return 1000;
}

/** How far the lights are up around it, 0 to 1. */
export const roomAt = (t: number): number => clamp01((t - 0.12) / 0.9);

/** How hard it glows: up as it fills, a flash on the move, then steady. */
export function glowAt(t: number): number {
  const on = clamp01((t - 0.12) / 1.1);
  const flash = t < MOVE_AT ? 0 : Math.exp(-(t - MOVE_AT) * 3.2);
  return 0.15 + 0.85 * on + 0.7 * flash;
}
