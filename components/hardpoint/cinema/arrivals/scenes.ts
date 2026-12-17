import * as THREE from "three";
import type { SoundName } from "../../audio/sound";
import { dull, HEAD_ONLY } from "../../hangar/models/paint.js";
import { EYES_AT, type Key, play, type Pose } from "../../matchup/wakePoses";
import type { Stance, Walker } from "../actor";
import { seeded } from "../fx";
import { V } from "../falls/helpers";
import { makeKit } from "../kit";
import { beam, makeCracks, makePanes, makeRubble, prop } from "../props";
import { clamp, drop, ease, pulse, type Set3D } from "../stage";

/**
 * Ten ways a Walker turns up at the matchup (0.54.0). Each gets it to its
 * mark; from `lands` it wakes or shows off as it always has (wakePose).
 * The camera is fixed, about 17 across and from the floor to 16 up, and
 * fades out at its edges. `Pose` turns towards the other Walker.
 */

export interface ArrivalSet extends Pick<
  Set3D,
  "scene" | "fx" | "neon" | "deep" | "shake" | "keep"
> {
  /** Which way the other Walker is: 1 to the right. */
  toFoe: 1 | -1;
  lamp: THREE.DirectionalLight;
  walls: readonly THREE.Mesh[];
}

export interface Take {
  pose: Partial<Pose>;
  stance?: Partial<Stance>;
  /** How far its lights have come: everywhere when left out. */
  wave?: number;
  expose?: number;
  glow?: number;
  /** Walking: footfalls so far, and the swing. */
  stride?: readonly [steps: number, swing: number];
}

export interface Arrival {
  lands: number;
  /** Where the waking picks up, in its own seconds: 0 is asleep. */
  joins: number;
  cues: readonly (readonly [at: number, what: SoundName | (() => void)])[];
  act: (t: number, dt: number) => Take;
  /** What else moves, before and after: rubble, cables, doors. */
  props?: (t: number, dt: number) => void;
}

type ArrivalScene = (set: ArrivalSet, walker: Walker) => Arrival;

/** Standing with its eyes on, about to make its move. */
const AWAKE_AT = EYES_AT + 0.14;
/** Just after the weight comes on. */
const ASLEEP_AT = 0.1;
const DARK = { wave: -2, expose: 0.5, glow: 0.15 } as const;

const LIMP: Partial<Pose> = {
  nod: 0.5,
  lean: 0.12,
  right: [0.06, 0.04, 0.12],
  left: [0.1, 0.04, 0.1],
};

const landing = (set: ArrivalSet, size: number, at = V(0, 0.2, 0)) => {
  set.fx.burst(at, {
    dust: Math.round(26 * size),
    spark: Math.round(16 * size),
    smoke: Math.round(4 * size),
    size: 0.9 * size,
    isFlat: true,
  });
  set.shake(1.5 * size);
};

/** Out of the sky, onto one knee and a fist. */
const dropIn: ArrivalScene = (set) => {
  const HIT = 0.62;
  const rubble = makeRubble(set, 16);
  const cracks = makeCracks(set, set.neon);
  const down: Partial<Pose> = {
    crouch: 1.5,
    lean: 0.62,
    nod: 0.3,
    roll: -0.08,
    right: [0.95, 0.1, 0.1],
    left: [-0.85, 0.5, 0.3],
  };
  const keys: readonly Key[] = [
    [0, { nod: 0.3, right: [0.2, 1.2, 0.3], left: [0.2, 1.2, 0.3], hop: 0 }],
    [
      HIT,
      { crouch: 0.2, right: [0.6, 0.9, 0.5], left: [0.2, 1.1, 0.4], nod: 0.35 },
    ],
    [HIT + 0.08, down, "snap"],
    [HIT + 0.6, { ...down, crouch: 1.42, nod: 0.34 }],
    [HIT + 0.8, { ...down, crouch: 1.3, nod: -0.3 }, "snap"],
    [
      HIT + 1.25,
      {
        lean: -0.08,
        nod: -0.14,
        right: [-0.12, 0.3, 0.6],
        left: [-0.12, 0.3, 0.6],
      },
    ],
  ];
  return {
    lands: HIT + 1.25,
    joins: AWAKE_AT,
    cues: [
      [HIT, "boom"],
      [
        HIT,
        () => {
          landing(set, 1.25);
          set.fx.ring(V(0, 0.3, 0), 1);
          set.fx.flash(0.3);
          rubble.burst(V(0, 0, 0.5), 16, 11);
        },
      ],
      [HIT + 0.72, "powerUp"],
    ],
    act: (t) => ({
      pose: play(keys, t),
      stance: { y: 30 * (1 - Math.min(1, t / HIT) ** 1.8) },
      glow: 1 + pulse(t, HIT, 4) * 0.8,
    }),
    props(t, dt) {
      rubble.step(dt);
      cracks.opacity = pulse(t, HIT, 0.75) * 0.9;
    },
  };
};

/** Walks on, three steps that shake the floor, and turns to face you. */
const march: ArrivalScene = (set) => {
  const STEP = 0.46;
  const STEPS = 3;
  const FAR = 13.6;
  const ON = STEP * STEPS;
  const out = -set.toFoe;
  const place = (n: number) => ({
    x: out * FAR * (1 - n),
    z: -4.6 * (1 - n),
  });
  return {
    lands: ON + 0.42,
    joins: AWAKE_AT,
    cues: [1, 2, 3].flatMap((n) => [
      [STEP * n, "stomp"] as const,
      [
        STEP * n,
        () => {
          const { x, z } = place(n / STEPS);
          landing(set, n === STEPS ? 0.8 : 0.62, V(x + out * -1.5, 0.2, z + 1));
        },
      ] as const,
    ]),
    act(t) {
      const n = clamp(t / ON);
      const steps = n * STEPS;
      const isOn = t < ON;
      const swing = 0.44 * (1 - ease(t, ON - 0.12, ON + 0.2));
      const arms = Math.cos(Math.PI * steps) * swing;
      return {
        pose: {
          lean: 0.1 * (1 - ease(t, ON, ON + 0.3)),
          twist: arms * -0.3,
          nod: -0.06,
          look: 0.5 * (1 - ease(t, 0.8, ON)),
          crouch: 0.3 * pulse(t, ON, 5) * (isOn ? 0 : 1),
          right: [arms * 0.9, 0.16, 0.6],
          left: [-arms * 0.9, 0.16, 0.6],
        },
        stance: {
          ...place(n),
          spin: set.toFoe * 0.9 * (1 - ease(t, ON - 0.1, ON + 0.4)),
        },
        stride: swing > 0.01 ? [steps, swing] : undefined,
      };
    },
  };
};

/** Two blows on the far side of a wall, then through it. */
const burst: ArrivalScene = (set) => {
  const ONE = 0.4;
  const TWO = 0.8;
  const OUT = 1.2;
  const wall = makePanes(
    set,
    { wide: 24, tall: 21, cols: 7, rows: 6 },
    dull("#39334f")
  );
  wall.group.position.z = 5.4;
  const light = prop(set, new THREE.PlaneGeometry(23.6, 20.8), beam(set.neon));
  light.castShadow = false;
  light.position.set(0, 10.4, 4.7);
  set.scene.add(light);
  const roll = seeded(58);
  const bits = wall.panes.map(({ mesh, x, y }) => {
    const [dx, dy] = [x, y - 8];
    const far = Math.hypot(dx, dy);
    const near = Math.exp(-far * 0.2);
    return {
      mesh,
      near,
      tilt: [(roll() - 0.5) * near, (roll() - 0.5) * near] as const,
      v: V(
        dx * (1.1 + roll()) + (roll() - 0.5) * 4,
        dy * 0.9 + 5 + roll() * 7,
        9 + near * 20 + roll() * 5
      ),
      spin: V(roll() * 10 - 5, roll() * 10 - 5, roll() * 6 - 3),
    };
  });
  const knock = (n: number) => () => {
    set.shake(0.8 + n * 0.3);
    set.fx.burst(V(0, 8, 6.4), { dust: 14, spark: 12, size: 0.7 });
  };
  const keys: readonly Key[] = [
    [0, {}],
    [
      OUT - 0.22,
      { twist: -0.5, lean: -0.1, right: [-0.7, 0.3, 1.7], left: [0.6, 0.2, 1] },
    ],
    [
      OUT,
      {
        twist: 0.5,
        lean: 0.3,
        crouch: 0.4,
        right: [1.6, 0.05, 0],
        left: [-0.6, 0.4, 0.8],
      },
      "snap",
    ],
    [
      OUT + 0.4,
      {
        twist: 0.5,
        lean: 0.3,
        crouch: 0.46,
        right: [1.5, 0.05, 0.1],
        left: [-0.6, 0.4, 0.8],
      },
    ],
    [
      OUT + 0.85,
      {
        lean: -0.06,
        nod: -0.12,
        right: [-0.1, 0.26, 0.6],
        left: [-0.1, 0.26, 0.6],
      },
    ],
  ];
  return {
    lands: OUT + 0.85,
    joins: AWAKE_AT,
    cues: [
      [ONE, "walkerHit"],
      [ONE, knock(0)],
      [TWO, "walkerHit"],
      [TWO, knock(1)],
      [OUT, "boom"],
      [
        OUT,
        () => {
          set.shake(2);
          set.fx.flash(0.45);
          set.fx.burst(V(0, 8, 5), {
            dust: 20,
            spark: 34,
            smoke: 8,
            size: 1.3,
          });
        },
      ],
      [OUT + 0.5, "wreck"],
    ],
    act: (t) => ({
      pose: play(keys, t),
      stance: { z: -3 * (1 - ease(t, OUT - 0.1, OUT + 0.12)) },
      glow: 1 + pulse(t, OUT, 3),
    }),
    props(t, dt) {
      const hit = t < TWO ? ease(t, ONE, ONE + 0.06) * 0.45 : 1;
      light.visible = t < OUT + 0.12;
      (light.material as THREE.MeshBasicMaterial).opacity =
        t < ONE ? 0.05 : 0.35 + hit * 0.4 + pulse(t, TWO, 6) * 0.4;
      for (const b of bits) {
        if (t < OUT) {
          b.mesh.position.z = hit * (0.2 + b.near * 1.9);
          b.mesh.rotation.set(b.tilt[0] * hit, b.tilt[1] * hit, 0);
          continue;
        }
        b.v.y -= 30 * dt;
        b.mesh.position.addScaledVector(b.v, dt);
        b.mesh.rotation.x += b.spin.x * dt;
        b.mesh.rotation.y += b.spin.y * dt;
        b.mesh.rotation.z += b.spin.z * dt;
        if (b.mesh.position.y < 0.5 && b.v.y < 0) {
          b.mesh.position.y = 0.5;
          b.v.set(b.v.x * 0.4, -b.v.y * 0.2, b.v.z * 0.5);
          b.spin.multiplyScalar(0.4);
        }
        // What lies in front is swept away before it's in the way.
        b.mesh.scale.setScalar(1 - ease(t, OUT + 0.7, OUT + 1.5));
        b.mesh.visible = t < OUT + 1.5;
      }
    },
  };
};

/** Lowered on cables, fast asleep, and let go a little early. */
const crane: ArrivalScene = (set, walker) => {
  const LET_GO = 1.4;
  const DOWN = 1.58;
  const steel = dull("#5d5a74");
  const rig = new THREE.Group();
  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    y: number,
    x = 0
  ) => {
    const k = prop(set, g, m);
    k.position.set(x, y, 0);
    rig.add(k);
    return k;
  };
  add(new THREE.BoxGeometry(7.4, 0.5, 0.7), steel, 15.4);
  add(new THREE.BoxGeometry(1.6, 1.3, 1.1), steel, 16);
  add(
    new THREE.BoxGeometry(7.2, 0.1, 0.74),
    new THREE.MeshBasicMaterial({ color: walker.neon }),
    15.08
  );
  add(new THREE.CylinderGeometry(0.12, 0.12, 40, 6), steel, 36);
  for (const x of [-3, 3])
    add(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 6), steel, 13.1, x);
  set.scene.add(rig);
  const keys: readonly Key[] = [
    [0, LIMP],
    [LET_GO, LIMP],
    [DOWN, { ...LIMP, crouch: 0.1 }],
    [
      DOWN + 0.1,
      {
        crouch: 0.75,
        lean: 0.24,
        nod: 0.45,
        right: [0.2, 0.1, 0.2],
        left: [0.2, 0.1, 0.2],
      },
      "snap",
    ],
  ];
  return {
    lands: DOWN + 0.1,
    joins: ASLEEP_AT,
    cues: [
      [0.02, "charge"],
      [LET_GO, "link"],
      [LET_GO, () => set.fx.burst(V(0, 13, 1), { spark: 22, size: 0.6 })],
      [DOWN, "stomp"],
      [DOWN, () => landing(set, 0.85)],
      [DOWN + 0.3, "powerUp"],
    ],
    act(t) {
      const y =
        t < LET_GO
          ? 2 + 13 * (1 - ease(t, -0.5, 1.15))
          : 2 * (1 - drop(t, LET_GO, DOWN));
      const sway = Math.sin(t * 3.4 + 0.4) * 0.1 * (1 - ease(t, 0.9, LET_GO));
      return {
        pose: {
          ...play(keys, t),
          roll: -sway * 0.6,
        },
        // It swings from where the cable is, far above.
        stance: { y, side: sway, x: sway * 15, spin: sway * 2 },
        ...DARK,
      };
    },
    props(t) {
      const y = 2 + 13 * (1 - ease(t, -0.5, 1.15));
      const sway = Math.sin(t * 3.4 + 0.4) * 0.1 * (1 - ease(t, 0.9, LET_GO));
      rig.position.set(sway * 15, y + 26 * drop(t, LET_GO + 0.05, 2.5), 0);
      rig.rotation.z = sway;
      rig.visible = t < 2.5;
    },
  };
};

/** Delivered. The box falls, the sides fall open, and there it stands. */
const crate: ArrivalScene = (set, walker) => {
  const HIT = 0.42;
  const OPEN = 1.05;
  const [W, H, D] = [11.6, 15.2, 8.6];
  const board = dull("#352f4b", THREE.DoubleSide);
  const line = new THREE.MeshBasicMaterial({ color: set.neon });
  const box = new THREE.Group();
  set.scene.add(box);
  /** One side, hinged along its foot, its stripes outwards. */
  const side = (wide: number, tall: number) => {
    const hinge = new THREE.Group();
    const k = prop(set, new THREE.BoxGeometry(wide, tall, 0.3), board);
    k.position.y = tall / 2;
    hinge.add(k);
    const bar = (w: number, h: number, x: number, y: number, turn = 0) => {
      const b = prop(set, new THREE.BoxGeometry(w, h, 0.36), line);
      b.castShadow = false;
      b.position.set(x, y, 0);
      b.rotation.z = turn;
      hinge.add(b);
    };
    const long = Math.hypot(wide - 1.6, tall - 1.6);
    const turn = Math.atan2(tall - 1.6, wide - 1.6);
    bar(0.14, tall - 0.8, wide / 2 - 0.5, tall / 2);
    bar(0.14, tall - 0.8, 0.5 - wide / 2, tall / 2);
    bar(wide - 1, 0.14, 0, 0.5);
    bar(wide - 1, 0.14, 0, tall - 0.5);
    bar(long, 0.1, 0, tall / 2, turn);
    bar(long, 0.1, 0, tall / 2, -turn);
    box.add(hinge);
    return hinge;
  };
  const front = side(W, H);
  front.position.z = D / 2;
  const back = side(W, H);
  back.position.z = -D / 2;
  const right = side(D, H);
  right.position.x = W / 2;
  right.rotation.y = Math.PI / 2;
  const left = side(D, H);
  left.position.x = -W / 2;
  left.rotation.y = -Math.PI / 2;
  const lid = side(W, D);
  const keys: readonly Key[] = [
    [0, { crouch: 0.5, nod: 0.4, lean: 0.1 }],
    [OPEN + 0.25, { crouch: 0.5, nod: 0.4, lean: 0.1 }],
    [
      OPEN + 0.8,
      {
        lean: -0.08,
        nod: -0.14,
        right: [-0.12, 0.3, 0.6],
        left: [-0.12, 0.3, 0.6],
      },
      "snap",
    ],
  ];
  return {
    lands: OPEN + 0.8,
    joins: AWAKE_AT,
    cues: [
      [HIT, "boom"],
      [HIT, () => landing(set, 1.05, V(0, 0.2, 3))],
      [OPEN - 0.25, "link"],
      [
        OPEN - 0.25,
        () => {
          for (const x of [-W / 2, W / 2])
            set.fx.burst(V(x, H - 1, D / 2), { spark: 14, size: 0.5 });
        },
      ],
      [
        OPEN,
        () =>
          set.fx.burst(V(0, 3, 0), { dust: 34, size: 1.1, push: [0, 4, 6] }),
      ],
      [OPEN + 0.46, "stomp"],
      [OPEN + 0.46, () => landing(set, 0.8, V(0, 0.2, 14))],
      [OPEN + 0.3, "powerUp"],
    ],
    act: (t) => ({
      pose: play(keys, t),
      stance: { y: t < OPEN - 0.1 ? 60 : 0 },
      glow: 1 + pulse(t, OPEN + 0.4, 4) * 0.6,
    }),
    props(t) {
      const y = 22 * (1 - Math.min(1, t / HIT) ** 1.9);
      box.position.y =
        t < HIT
          ? y
          : Math.abs(Math.sin((t - HIT) * 13)) * 0.5 * pulse(t, HIT, 9);
      const fall = (at: number) => {
        const n = drop(t, at, at + 0.46);
        const back2 =
          n < 1
            ? 0
            : Math.abs(Math.sin((t - at - 0.46) * 14)) *
              pulse(t, at + 0.46, 10);
        return (n - back2 * 0.06) * (Math.PI / 2);
      };
      front.rotation.x = fall(OPEN);
      back.rotation.x = -fall(OPEN + 0.04);
      right.rotation.set(0, Math.PI / 2, 0);
      right.rotateX(fall(OPEN + 0.08));
      left.rotation.set(0, -Math.PI / 2, 0);
      left.rotateX(fall(OPEN + 0.08));
      const off = Math.max(0, t - OPEN + 0.05);
      lid.position.set(0, H + off * 34 - off * off * 14, D / 2 - off * 22);
      lid.rotation.set(-Math.PI / 2 - off * 5, 0, off * 1.5);
      lid.visible = off < 1;
      walker.root.visible = t >= OPEN - 0.1;
    },
  };
};

/** Down on its own fire. */
const jets: ArrivalScene = (set, walker) => {
  const CUT = 1.42;
  const DOWN = 1.56;
  const flame = (size: number, color: string, o: number) => {
    const k = prop(
      set,
      new THREE.ConeGeometry(size, 1, 18, 1, true)
        .rotateX(Math.PI)
        .translate(0, -0.5, 0),
      beam(color, o)
    );
    k.castShadow = false;
    set.scene.add(k);
    return k;
  };
  const plumes = [1, -1].map((s) => ({
    s,
    out: flame(0.95, set.deep, 0.5),
    core: flame(0.5, "#ffe9c0", 0.85),
  }));
  const high = (t: number) =>
    t < CUT
      ? 1 + 17 * (1 - ease(t, -0.35, CUT - 0.1) ** 0.8)
      : 1 - drop(t, CUT, DOWN);
  const keys: readonly Key[] = [
    [
      0,
      {
        nod: 0.3,
        crouch: 0.1,
        right: [-0.3, 0.8, 0.3],
        left: [-0.3, 0.8, 0.3],
        flare: 0.8,
      },
    ],
    [
      CUT,
      {
        nod: 0.2,
        crouch: 0.3,
        right: [-0.2, 0.95, 0.4],
        left: [-0.2, 0.95, 0.4],
        flare: 1,
      },
    ],
    [
      DOWN + 0.08,
      {
        crouch: 0.95,
        lean: 0.25,
        nod: 0.1,
        right: [0.3, 0.5, 0.7],
        left: [0.3, 0.5, 0.7],
      },
      "snap",
    ],
    [
      DOWN + 0.5,
      {
        lean: -0.06,
        nod: -0.12,
        right: [-0.1, 0.26, 0.6],
        left: [-0.1, 0.26, 0.6],
      },
    ],
  ];
  let next = 0;
  const roll = seeded(91);
  return {
    lands: DOWN + 0.5,
    joins: AWAKE_AT,
    cues: [
      [0.02, "charge"],
      [0.7, "eject"],
      [DOWN, "stomp"],
      [DOWN, () => landing(set, 1)],
    ],
    act: (t) => ({
      pose: {
        ...play(keys, t),
        roll: t < CUT ? Math.sin(t * 9) * 0.03 : 0,
      },
      stance: {
        y: high(t),
        x: t < CUT ? Math.sin(t * 4.6) * 0.35 * (1 - t / CUT) : 0,
      },
      glow: 1 + (t < CUT ? 0.25 : 0),
    }),
    props(t) {
      const isOn = t < CUT;
      for (const { s, out, core } of plumes) {
        out.visible = core.visible = isOn;
        if (!isOn) continue;
        const foot = walker.where(
          s > 0 ? walker.parts.leftFoot : walker.parts.rightFoot
        );
        const gap = Math.max(0.6, foot.y);
        const wild = 0.85 + roll() * 0.3;
        out.position.copy(foot);
        core.position.copy(foot);
        out.scale.set(1, Math.min(gap, 6.5 * wild), 1);
        core.scale.set(1, Math.min(gap, 4 * wild), 1);
      }
      if (!isOn || t < next) return;
      next = t + 0.045;
      const y = high(t);
      for (const s of [1, -1])
        set.fx.burst(V(s * 1.6, Math.max(0.4, y - 3), 0.4), {
          fire: 2,
          size: 0.42,
          push: [0, -9, 0],
        });
      if (y < 9)
        set.fx.burst(V(0, 0.2, 1), {
          dust: 4,
          spark: 1,
          size: 0.8,
          isFlat: true,
          push: [0, 0.5, 1],
        });
      set.shake(0.22);
    },
  };
};

/** Up through the floor, on a lift, with the light behind it. */
const lift: ArrivalScene = (set) => {
  const UP = 1.45;
  const R = 5.1;
  const steel = dull("#4a4462");
  const hole = prop(
    set,
    new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#05030a" })
  );
  hole.castShadow = hole.receiveShadow = false;
  hole.position.y = 0.03;
  const rim = prop(
    set,
    new THREE.RingGeometry(R, R + 0.22, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: set.neon })
  );
  rim.castShadow = false;
  rim.position.y = 0.05;
  const plate = prop(
    set,
    new THREE.CylinderGeometry(R - 0.15, R - 0.15, 0.5, 48),
    steel
  );
  const shaft = prop(
    set,
    new THREE.CylinderGeometry(R, R, 18, 48, 1, true).translate(0, 9, 0),
    beam(set.deep, 0)
  );
  shaft.castShadow = false;
  const posts = [-1, 1].map((s) => {
    const k = prop(set, new THREE.BoxGeometry(0.5, 17, 0.5), steel);
    k.position.set(s * (R + 0.9), 8.5, -2.4);
    const strip = prop(
      set,
      new THREE.BoxGeometry(0.12, 16, 0.54),
      new THREE.MeshBasicMaterial({ color: set.neon })
    );
    strip.castShadow = false;
    k.add(strip);
    set.scene.add(k);
    return k;
  });
  set.scene.add(hole, rim, plate, shaft);
  const keys: readonly Key[] = [
    [0, { ...LIMP, nod: 0.42 }],
    [UP, { ...LIMP, nod: 0.42 }],
    [UP + 0.1, { ...LIMP, crouch: 0.4, lean: 0.18 }, "snap"],
  ];
  const high = (t: number) => -15.5 * (1 - ease(t, -0.25, UP) ** 0.9);
  let next = 0;
  return {
    lands: UP + 0.1,
    joins: ASLEEP_AT,
    cues: [
      [0.02, "charge"],
      [UP, "stamp"],
      [
        UP,
        () => {
          set.shake(0.8);
          for (const x of [-R, R])
            set.fx.burst(V(x, 0.3, 1), { spark: 14, dust: 10, size: 0.6 });
        },
      ],
      [UP + 0.3, "powerUp"],
    ],
    act: (t) => ({
      pose: play(keys, t),
      stance: { y: high(t) },
      ...DARK,
      expose: 0.62,
      glow: 0.5,
    }),
    props(t) {
      const gone = ease(t, UP + 0.9, UP + 1.7);
      plate.position.y = Math.min(0, high(t)) - 0.22;
      (shaft.material as THREE.MeshBasicMaterial).opacity =
        0.028 * ease(t, 0, 0.3) * (1 - ease(t, UP, UP + 0.6));
      posts.forEach((k) => (k.position.y = 8.5 - 18 * gone));
      if (t > next && t < UP) {
        next = t + 0.12;
        const a = t * 7;
        set.fx.burst(V(Math.cos(a) * R, 0.3, Math.sin(a) * R), {
          dust: 3,
          size: 0.6,
          push: [0, 5, 0],
        });
      }
    },
  };
};

/** Lights out. Two eyes. Closer. And there it is. */
const eyes: ArrivalScene = (set) => {
  const NEAR = 0.95;
  const ON = 1.65;
  const glare: Partial<Pose> = {
    crouch: 1.05,
    lean: 0.55,
    nod: -0.4,
    right: [0.9, 0.5, 1],
    left: [0.9, 0.5, 1],
  };
  const keys: readonly Key[] = [
    [0, { nod: 0.1, look: 0.3 }],
    [NEAR - 0.1, { nod: -0.1 }],
    [NEAR, glare, "snap"],
    [ON + 0.42, { ...glare, crouch: 1.1 }],
    [
      ON + 0.8,
      {
        lean: -0.06,
        nod: -0.12,
        right: [-0.1, 0.26, 0.6],
        left: [-0.1, 0.26, 0.6],
      },
    ],
  ];
  const bright = set.lamp.intensity;
  const isOpen = (t: number) =>
    (t > 0.2 && t < 0.5) || (t > 0.58 && t < 0.82) || t > NEAR + 0.12;
  return {
    lands: ON + 0.8,
    joins: AWAKE_AT,
    cues: [
      [0.2, "blip"],
      [NEAR + 0.12, "scan"],
      [ON, "boom"],
      [
        ON,
        () => {
          set.fx.flash(0.75);
          landing(set, 0.9);
        },
      ],
    ],
    act: (t) => ({
      pose: play(keys, t),
      stance:
        t < NEAR
          ? { z: -9, x: -set.toFoe * 3 }
          : { z: 8 * (1 - ease(t, ON + 0.35, ON + 0.8)), y: 0 },
      wave: t > ON ? 1000 : isOpen(t) ? HEAD_ONLY : -2,
      expose: t > ON ? 1 : 0.34,
      glow: t > ON ? 1 + pulse(t, ON, 3) : 2.2,
    }),
    props(t) {
      const isOn = t > ON;
      set.lamp.intensity = isOn ? bright : bright * 0.015;
      for (const wall of set.walls) wall.visible = isOn;
    },
  };
};

/** Was there all along: a Walker made of drifting dust. */
const dust: ArrivalScene = (set, walker) => {
  const ON = 1.35;
  const wounds = walker.wound();
  const roll = seeded(13);
  let next = 0;
  const keys: readonly Key[] = [
    [
      0,
      {
        crouch: 0.9,
        lean: 0.4,
        nod: 0.5,
        right: [0.3, 0.1, 0.9],
        left: [0.3, 0.1, 0.9],
      },
    ],
    [
      ON * 0.5,
      {
        crouch: 0.8,
        lean: 0.36,
        nod: 0.5,
        right: [0.3, 0.1, 0.9],
        left: [0.3, 0.1, 0.9],
      },
    ],
    [
      ON + 0.25,
      {
        lean: -0.08,
        nod: -0.14,
        right: [-0.12, 0.34, 0.6],
        left: [-0.12, 0.34, 0.6],
        flare: 0.5,
      },
    ],
  ];
  return {
    lands: ON + 0.25,
    joins: AWAKE_AT,
    cues: [
      [0.02, "fade"],
      [ON, "powerUp"],
      [ON, () => set.fx.ring(V(0, 0.3, 0), 0.9)],
    ],
    act: (t) => ({
      pose: play(keys, t),
      glow: 0.8 + pulse(t, ON, 3) * 0.8,
    }),
    props(t) {
      wounds.dust.value = t >= ON ? 0 : 0.86 - 0.62 * clamp(t / ON);
      if (t < next || t > ON) return;
      next = t + 0.05;
      const up = 1 + 12 * ease(t, 0, ON);
      for (const s of [1, -1])
        set.fx.burst(V(s * (2 + roll() * 4), up * (0.6 + roll() * 0.5), 1), {
          dust: 4,
          spark: 1,
          size: 0.5,
          push: [-s * 9, 3, 0],
        });
    },
  };
};

/** In a hundred pieces, and then it isn't. */
const parts: ArrivalScene = (set, walker) => {
  const FLY = 0.34;
  const ON = 1.35;
  const kit = makeKit(walker.chunks);
  const roll = seeded(404);
  const order = kit.homes
    .map((home, i) => ({ i, y: home.y + (roll() - 0.5) * 3 }))
    .sort((a, b) => a.y - b.y);
  const all = order.map(({ i }, n) => {
    const a = roll() * Math.PI * 2;
    return {
      i,
      at: 0.05 + (n / order.length) * (ON - FLY - 0.05),
      far: V(Math.cos(a) * 13, (roll() - 0.2) * 12, Math.sin(a) * 9 + 4),
      spin: V(roll() * 8 - 4, roll() * 8 - 4, roll() * 8 - 4),
      isOn: false,
    };
  });
  const keys: readonly Key[] = [
    [0, {}],
    [ON, {}],
    [ON + 0.1, { crouch: 0.4, lean: 0.12, nod: 0.2 }, "snap"],
    [
      ON + 0.45,
      {
        lean: -0.08,
        nod: -0.14,
        right: [-0.12, 0.3, 0.6],
        left: [-0.12, 0.3, 0.6],
      },
    ],
  ];
  return {
    lands: ON + 0.45,
    joins: AWAKE_AT,
    cues: [
      ...[0.4, 0.6, 0.78, 0.94, 1.08, 1.2].map((at) => [at, "link"] as const),
      [ON, "stamp"],
      [
        ON,
        () => {
          set.shake(0.9);
          set.fx.burst(V(0, 7, 2), { spark: 30, dust: 12, size: 0.9 });
        },
      ],
      [ON + 0.1, "powerUp"],
    ],
    act: (t) => ({
      pose: play(keys, t),
      wave: t < ON ? 0 : 1000,
      glow: 0.5 + 0.5 * ease(t, 0, ON) + pulse(t, ON, 3),
    }),
    props(t) {
      for (const k of all) {
        if (k.isOn) continue;
        const n = (t - k.at) / FLY;
        kit.put(k.i, k.far, k.spin, n <= 0 ? 0 : clamp(n) ** 1.7);
        if (n < 1) continue;
        k.isOn = true;
        if (k.i % 3 === 0)
          set.fx.burst(kit.homes[k.i], { spark: 4, size: 0.3 });
      }
    },
  };
};

export const ARRIVALS = {
  drop: dropIn,
  march,
  burst,
  crane,
  crate,
  jets,
  lift,
  eyes,
  dust,
  parts,
} satisfies Record<string, ArrivalScene>;

export type ArrivalId = keyof typeof ARRIVALS;
