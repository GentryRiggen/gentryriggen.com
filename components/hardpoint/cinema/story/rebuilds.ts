import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { HEAD_ONLY } from "../../hangar/models/paint.js";
import { type Key, play } from "../../matchup/wakePoses";
import { flicker, V } from "../falls/helpers";
import { seeded } from "../fx";
import { makeKit } from "../kit";
import { clamp, drop, ease, mix, mixShot, pulse, type Shot } from "../stage";
import { cast, FRAME, perform, type Story } from "./helpers";

/**
 * Your Walker, rebuilt (0.57.0): every stage its own short film, from the
 * old one to the new one standing there.
 */

/** Down on its knees, nobody home. */
const SLUMP = {
  lean: 0.3,
  nod: 0.5,
  right: [0.15, 0.1, 0.2],
  left: [0.15, 0.1, 0.2],
} as const;

/** Its knees go. It tries to get up, and can't. Its other arm is bolted on. Now it can. */
const standing: Story = (set, { who, onReveal }) => {
  const DOWN = 0.55;
  const FALLS = 1.6;
  const ARM = 2.25;
  const UP = 3.2;
  const old = cast(set, who, "wreck");
  const now = cast(set, who, "standing");
  now.pose({});
  const arm = makeKit([now.parts.leftArm]);
  const tries: readonly Key[] = [
    [0, {}],
    [0.2, { nod: 0.2, roll: 0.06 }],
    [DOWN, { ...SLUMP, lean: 0.4 }, "fall"],
    [0.85, SLUMP],
    [1.4, { lean: 0.12, nod: -0.1, right: [0.5, 0.3, 0.4] }],
    [FALLS, { ...SLUMP, lean: 0.42, nod: 0.6 }, "fall"],
    [ARM, { ...SLUMP, lean: 0.3, nod: 0.3 }],
    [ARM + 0.12, { lean: 0.36, roll: -0.16, nod: 0.1, left: [0, 0.3, 0.3] }],
    [UP - 0.5, { lean: 0.26, nod: -0.1, right: [0.6, 0.2, 0.7] }],
    [
      UP + 0.15,
      {
        lean: -0.1,
        nod: -0.2,
        right: [-0.2, 0.4, 0.7],
        left: [-0.2, 0.4, 0.7],
      },
    ],
  ];
  const kneel = (t: number) =>
    t < FALLS
      ? drop(t, 0.15, DOWN) -
        0.34 * ease(t, 0.85, 1.4) +
        0.34 * drop(t, 1.42, FALLS)
      : 1 - ease(t, ARM + 0.25, UP);
  return {
    end: Infinity,
    cues: [
      [DOWN, "wreck"],
      [
        DOWN,
        () => {
          set.shake(0.9);
          set.fx.burst(V(0, 0.3, 2), { dust: 22, size: 0.9, isFlat: true });
        },
      ],
      [0.85, "charge"],
      [FALLS, "stomp"],
      [
        FALLS,
        () => {
          set.shake(0.7);
          set.fx.burst(V(0, 0.3, 2), { dust: 16, size: 0.7, isFlat: true });
          set.fx.burst(V(2.6, 7.4, 1), { spark: 26, size: 0.6 });
        },
      ],
      [ARM, "stamp"],
      [
        ARM,
        () => {
          const at = now.where(now.parts.leftArm);
          set.shake(0.9);
          set.fx.flash(0.4);
          set.fx.burst(at, { spark: 40, fire: 4, size: 0.6 });
        },
      ],
      [ARM + 0.25, "powerUp"],
      [UP, "stomp"],
      [
        UP,
        () => {
          set.shake(0.8);
          set.fx.ring(V(0, 0.3, 0), 0.9);
          set.fx.burst(V(0, 0.3, 1), { dust: 18, size: 0.8, isFlat: true });
        },
      ],
      [UP, onReveal],
    ],
    step(t) {
      const isNew = t >= ARM;
      old.root.visible = !isNew;
      const pose = play(tries, t);
      const stance = { kneel: kneel(t), z: kneel(t) * 1.2 };
      if (!isNew) old.pose(pose, stance, t);
      perform(now, t, UP + 0.15, pose, stance);
      // Only the new arm of the new one is there until it is on.
      const far = V(13, 5, 7);
      arm.put(0, far, V(3, 6, 4), t < ARM ? ease(t, ARM - 0.3, ARM + 0.01) : 1);
      now.parts.head.visible = now.parts.rightArm.visible = isNew;
      for (const k of now.parts.hips.children)
        if (k !== now.parts.waist) k.visible = isNew;
      for (const k of now.parts.waist.children)
        if (k !== now.parts.leftArm && k !== now.parts.head) k.visible = isNew;
      now.root.visible = t > ARM - 0.3;
      old.paint.wave.value = flicker(t, 0.12, FALLS) > 0.5 ? 1000 : -2;
      if (t < UP + 0.15)
        now.paint.wave.value = isNew ? mix(0, 24, ease(t, ARM, UP)) : -2;
      if (t < ARM && Math.sin(t * 31) > 0.93)
        set.fx.burst(V(2.4, 6.6, 1.4), { spark: 5, size: 0.35 });
    },
    shot(t) {
      const low: Shot = {
        at: [0.4, 5.4, 0],
        tall: 14,
        wide: 13,
        yaw: -0.16,
        pitch: 0.02,
      };
      return mixShot(
        mixShot(FRAME, low, ease(t, 0, 0.8)),
        FRAME,
        ease(t, ARM + 0.2, UP + 0.2)
      );
    },
    light: (t) => ({
      expose: 0.62 + 0.38 * ease(t, ARM, UP) + pulse(t, ARM, 5) * 0.3,
      glow: 1 + pulse(t, UP, 3) * 0.6,
    }),
    dispose: () => undefined,
  };
};

/** Every new plate flies in and knocks an old one off. */
const armoured: Story = (set, { who, onReveal }) => {
  const FROM = 0.35;
  const ON = 2.15;
  const FLY = 0.3;
  const old = cast(set, who, "standing", { isBrittle: true });
  const now = cast(set, who, "armoured", { isBrittle: true });
  const braced = {
    crouch: 0.25,
    lean: 0.06,
    right: [-0.1, 0.5, 0.5],
    left: [-0.1, 0.5, 0.5],
  } as const;
  old.pose(braced);
  now.pose(braced);
  const was = makeKit(old.chunks);
  const kit = makeKit(now.chunks);
  const roll = seeded(57);
  const order = kit.homes
    .map((home, i) => ({ i, home, y: home.y + (roll() - 0.5) * 2 }))
    .sort((a, b) => a.y - b.y);
  const fits = order.map(({ i, home }, n) => {
    const side = Math.sign(home.x) || 1;
    return {
      i,
      home,
      at: FROM + (n / (order.length - 1)) * (ON - FROM - FLY),
      far: V(side * (9 + roll() * 5), 3 + roll() * 6, 6 + roll() * 7),
      spin: V(roll() * 9 - 4.5, roll() * 9 - 4.5, roll() * 9 - 4.5),
      isOn: false,
    };
  });
  // Each old piece goes with the new one that lands nearest to it.
  const goes = was.homes.map((home) =>
    fits.reduce((best, k) =>
      k.home.distanceToSquared(home) < best.home.distanceToSquared(home)
        ? k
        : best
    )
  );
  const jolt = { x: 0, z: 0 };
  return {
    end: Infinity,
    cues: [
      ...[0.65, 0.9, 1.12, 1.32, 1.5, 1.66, 1.8, 1.92].map(
        (at, n) => [at, n % 2 ? "link" : "hit"] as const
      ),
      [ON, "stamp"],
      [ON + 0.1, "powerUp"],
      [
        ON,
        () => {
          set.shake(1.2);
          set.fx.flash(0.3);
          set.fx.ring(V(0, 0.3, 0), 1);
          set.fx.burst(V(0, 8, 3), { spark: 46, dust: 12, size: 1 });
        },
      ],
      [ON + 0.1, onReveal],
    ],
    step(t, dt) {
      jolt.x *= Math.exp(-dt * 9);
      jolt.z *= Math.exp(-dt * 9);
      const flung = ease(t, ON, ON + 0.22) * (1 - ease(t, ON + 0.4, ON + 0.8));
      const pose = {
        ...braced,
        roll: jolt.x,
        twist: jolt.z,
        lean: 0.06 - flung * 0.22,
        nod: -0.2 * flung,
        right: [-0.1 - flung * 0.3, 0.5 + flung * 0.5, 0.5] as const,
        left: [-0.1 - flung * 0.3, 0.5 + flung * 0.5, 0.5] as const,
      };
      old.pose(pose, {}, t);
      perform(now, t, ON + 0.75, pose);
      for (const k of fits) {
        if (k.isOn) continue;
        const n = (t - k.at) / FLY;
        kit.put(k.i, k.far, k.spin, n <= 0 ? 0 : clamp(n) ** 1.6);
        if (n < 1) continue;
        k.isOn = true;
        const side = Math.sign(k.home.x) || 1;
        jolt.x = -side * 0.07;
        jolt.z = side * 0.1;
        set.shake(0.22);
        set.fx.burst(k.home, { spark: 7, size: 0.4 });
        old.chunks.forEach((part, o) => {
          if (goes[o] !== k) return;
          const away = was.homes[o];
          old.toss(part, {
            v: [
              -side * (5 + roll() * 7),
              4 + roll() * 7,
              away.z > 0 ? 5 + roll() * 6 : -3 - roll() * 5,
            ],
            spin: [roll() * 12 - 6, roll() * 12 - 6, roll() * 12 - 6],
          });
        });
      }
      old.step(dt);
      // The scrap is gone once nobody is looking.
      const left = 1 - ease(t, ON + 1.2, ON + 2.2);
      old.root.visible = left > 0.01;
      for (const part of old.chunks)
        if (old.isLoose(part) && left < 1)
          part.matrix.scale(V(left, left, left));
    },
    shot: (t) =>
      mixShot(
        { ...FRAME, yaw: 0 },
        { ...FRAME, tall: 17, yaw: 0.22 },
        ease(t, 0.2, 1.6) * (1 - ease(t, ON, ON + 1.1))
      ),
    light: (t) => ({
      expose: 0.8 + 0.2 * ease(t, FROM, ON) + pulse(t, ON, 5) * 0.4,
      glow: 1 + pulse(t, ON, 3),
    }),
    dispose: () => undefined,
  };
};

/** Round and round, until you can't tell what it is. Then it tries the gun. */
const armed: Story = (set, { who, onReveal }) => {
  const SWAP = 1.5;
  const STOP = 2.4;
  const FIRE = 3.05;
  const old = cast(set, who, "armoured");
  const now = cast(set, who, "armed");
  const TURNS = 5;
  /** Round, faster and faster to the swap, and then it digs in. */
  const spin = (t: number) => {
    const whole = TURNS * Math.PI * 2;
    if (t < SWAP) return whole * 0.6 * ((t - 0.2) / (SWAP - 0.2)) ** 3;
    const n = clamp((t - SWAP) / (STOP - SWAP));
    return whole * (0.6 + 0.4 * (1 - (1 - n) ** 2.4));
  };
  const keys: readonly Key[] = [
    [0, {}],
    [0.3, { crouch: 0.5, twist: -0.4, right: [0, 0.2, 1], left: [0, 0.2, 1] }],
    [SWAP, { crouch: 0.2, right: [0, 1, 0.1], left: [0, 1, 0.1] }],
    [STOP - 0.1, { crouch: 0.3, right: [0, 1, 0.1], left: [0, 1, 0.1] }],
    [
      STOP + 0.1,
      {
        crouch: 0.75,
        lean: 0.2,
        right: [0.2, 0.5, 0.8],
        left: [0.2, 0.5, 0.8],
      },
      "snap",
    ],
    [FIRE - 0.1, { crouch: 0.3, lean: 0.04, nod: -0.05 }],
    [
      FIRE + 0.07,
      {
        crouch: 0.5,
        lean: -0.2,
        twist: -0.22,
        right: [-0.2, 0.3, 0.6],
        left: [-0.3, 0.4, 0.4],
      },
      "snap",
    ],
    [FIRE + 0.6, { lean: -0.04, nod: -0.08 }],
  ];
  return {
    end: Infinity,
    cues: [
      [0.2, "charge"],
      [0.9, "fireRattlers"],
      [SWAP, "powerUp"],
      [
        SWAP,
        () => {
          set.fx.flash(0.35);
          set.shake(0.8);
          set.fx.burst(V(0, 7, 0), { spark: 46, size: 1.2 });
        },
      ],
      [STOP, "stomp"],
      [
        STOP,
        () => {
          set.shake(1.3);
          set.fx.ring(V(0, 0.3, 0), 1.1);
          set.fx.burst(V(0, 0.3, 0), {
            dust: 30,
            spark: 16,
            size: 1,
            isFlat: true,
          });
        },
      ],
      [STOP + 0.15, onReveal],
      [FIRE, "fireGun"],
      [FIRE, "boom"],
      [
        FIRE,
        () => {
          set.shake(1.4);
          set.fx.flash(0.5);
          set.fx.burst(V(5.4, 12.8, 5), {
            fire: 14,
            spark: 30,
            smoke: 8,
            size: 0.7,
            push: [8, 2, 14],
          });
        },
      ],
    ],
    step(t) {
      const isNew = t >= SWAP;
      old.root.visible = !isNew;
      now.root.visible = isNew;
      const stance = { spin: t < 0.2 ? 0 : spin(t) };
      const pose = play(keys, t);
      if (!isNew) old.pose(pose, stance, t);
      perform(now, t, FIRE + 0.6, pose, stance);
      const fast = ease(t, 0.7, SWAP) * (1 - ease(t, SWAP + 0.3, STOP));
      if (fast > 0.1 && Math.floor(t * 30) % 2 === 0) {
        const a = t * 23;
        set.fx.burst(V(Math.cos(a) * 3, 0.3, Math.sin(a) * 3), {
          dust: 2,
          spark: 3,
          size: 0.5,
          push: [-Math.sin(a) * 12, 2, Math.cos(a) * 12],
          isFlat: true,
        });
      }
    },
    shot: (t) =>
      mixShot(
        FRAME,
        { ...FRAME, tall: 20.5, wide: 19, pitch: 0.05 },
        ease(t, 0.4, SWAP) * (1 - ease(t, STOP - 0.2, STOP + 0.5))
      ),
    light: (t) => ({
      expose: 1 - 0.25 * ease(t, 0.2, 1) * (1 - ease(t, SWAP, STOP)),
      glow: 1 + pulse(t, SWAP, 2.4) * 0.9 + pulse(t, FIRE, 5),
    }),
    dispose: () => undefined,
  };
};

/** It blows away like dust. Then, in the dark, something opens its eyes. */
const warlord: Story = (set, { who, onReveal }) => {
  const GONE = 1.45;
  const EYES = 1.95;
  const LIT = 3.05;
  const FLASHES = [2.4, 2.72] as const;
  const old = cast(set, who, "armed");
  const now = cast(set, who, "warlord");
  const wounds = old.wound();
  const roll = seeded(9);
  let next = 0.2;
  const keys: readonly Key[] = [
    [0, { nod: 0.5, lean: 0.14, right: [0, 0.06, 0.1], left: [0, 0.06, 0.1] }],
    [EYES, { nod: 0.35, lean: 0.2, crouch: 0.3 }],
    [LIT - 0.1, { nod: 0.2, lean: 0.24, crouch: 0.5 }],
    [
      LIT + 0.14,
      {
        nod: -0.22,
        lean: -0.16,
        right: [-0.2, 1, 0.7],
        left: [-0.2, 1, 0.7],
        flare: 1,
      },
      "snap",
    ],
    [
      LIT + 0.75,
      {
        nod: -0.16,
        lean: -0.12,
        right: [-0.2, 0.9, 0.7],
        left: [-0.2, 0.9, 0.7],
        flare: 0.6,
      },
    ],
  ];
  const strobe = (t: number) =>
    FLASHES.reduce((sum, at) => sum + pulse(t, at, 13), 0);
  return {
    end: Infinity,
    cues: [
      [0.05, "fade"],
      [EYES, "scan"],
      ...FLASHES.map((at) => [at, "hit"] as const),
      ...FLASHES.map((at) => [at, () => set.shake(0.4)] as const),
      [LIT, "warlord"],
      [LIT, "boom"],
      [
        LIT,
        () => {
          set.shake(1.8);
          set.fx.flash(0.6);
          set.fx.ring(V(0, 0.3, 0), 1.5);
          for (const x of [-6, 6])
            set.fx.burst(V(x, 0.4, -1), {
              fire: 18,
              spark: 26,
              smoke: 5,
              size: 1,
              push: [0, 16, 0],
            });
        },
      ],
      [LIT + 0.15, onReveal],
    ],
    step(t) {
      old.root.visible = t < GONE;
      now.root.visible = t >= GONE;
      const pose = play(keys, t);
      old.pose(pose, {}, t);
      perform(now, t, LIT + 0.75, pose);
      if (t < LIT + 0.75)
        now.paint.wave.value = t < EYES ? -2 : t < LIT ? HEAD_ONLY : 1000;
      wounds.dust.value = 0.2 + 0.68 * clamp((t - 0.15) / (GONE - 0.2));
      if (t < GONE && t > next) {
        next = t + 0.05;
        set.fx.burst(
          V((roll() - 0.5) * 6, 14 - 12 * ease(t, 0.1, GONE), 1 + roll() * 2),
          { dust: 5, spark: 2, size: 0.55, push: [10, 3, 0] }
        );
      }
    },
    shot(t) {
      const near: Shot = {
        ...FRAME,
        at: [0, 10, 0],
        tall: 9,
        wide: 8.4,
        pitch: -0.12,
      };
      return mixShot(
        mixShot(FRAME, near, ease(t, GONE, EYES)),
        FRAME,
        ease(t, EYES + 0.35, LIT + 0.1)
      );
    },
    light(t) {
      const dark = 1 - 0.9 * ease(t, 0.1, GONE);
      return {
        expose: t < LIT ? dark + strobe(t) * 1.1 : 1 + pulse(t, LIT, 3) * 0.5,
        glow: t < LIT ? 0.75 + strobe(t) : 1 + pulse(t, LIT, 2.4) * 1.2,
      };
    },
    dispose: () => undefined,
  };
};

export const REBUILDS: Readonly<
  Record<Exclude<WalkerStageId, "wreck">, Story>
> = { standing, armoured, armed, warlord };
