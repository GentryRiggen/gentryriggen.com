import type * as THREE from "three";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { SoundName } from "../../audio/sound";
import { STAGE_SHOT } from "../../hangar/models/walkers.js";
import { EASY, type Pose } from "../../matchup/wakePoses";
import { V } from "../falls/helpers";
import { makeKit } from "../kit";
import { clamp, drop, ease, mix, mixShot, pulse, type Set3D } from "../stage";
import { cast, FRAME, perform, type Story, type StoryCast } from "./helpers";

/**
 * A part off their Walker goes onto yours (0.57.0). It hangs in front of you
 * first, so you see what you won; then each one gets there its own way.
 */

/** Where the part is: off its own place, turned, and how big. */
interface Spot {
  far: THREE.Vector3;
  spin?: THREE.Vector3;
  size?: number;
}

interface Way {
  /** It is on, in seconds. */
  on: number;
  /** `held` is where it is shown off, from its own place. */
  path: (t: number, held: THREE.Vector3) => Spot;
  /** Your Walker, while it waits and as it lands. */
  pose: (t: number) => Partial<Pose>;
  sound: SoundName;
  /** How hard it lands: 0 is without a sound. */
  weight: number;
  cues?: readonly (readonly [number, SoundName])[];
  /** Anything else, once a step. */
  more?: (t: number, set: Set3D, part: THREE.Object3D) => void;
  /** The room, while it happens. */
  expose?: (t: number) => number;
}

/** Held up to the light, in front and to one side, slowly turning. */
const SHOWN_UNTIL = 0.95;
const shown = (t: number, held: THREE.Vector3): Required<Spot> => ({
  far: held.clone().setY(held.y + Math.sin(t * 3) * 0.15),
  spin: V(0.15, 0.9 - t * 1.2, 0),
  size: 0.5 + 0.3 * ease(t, -0.2, 0.35),
});
/** From there to a path's own start. */
const leave = (t: number, held: THREE.Vector3, to: Spot, by = 0.35): Spot => {
  const a = shown(Math.min(t, SHOWN_UNTIL), held);
  const n = ease(t, SHOWN_UNTIL, SHOWN_UNTIL + by);
  return {
    far: a.far.lerp(to.far, n),
    spin: a.spin.lerp(to.spin ?? V(0, 0, 0), n),
    size: mix(a.size, to.size ?? 1, n),
  };
};

/** It watches the part, wherever that is. */
const watch = (t: number, until: number): Partial<Pose> => {
  const n = ease(t, 0.1, 0.45) * (1 - ease(t, until - 0.3, until));
  return { look: -0.55 * n, twist: -0.12 * n, nod: -0.05 * n };
};
/** Knocked down by `hard`, and up again. */
const knocked = (t: number, at: number, hard: number) =>
  t < at ? 0 : hard * Math.exp(-(t - at) * 4.5) * Math.min(1, (t - at) * 18);

const WAYS: Readonly<Record<CommanderId, Way>> = {
  /** Winched down, a jerk at a time, and dropped the last bit. */
  brix: {
    on: 2.1,
    sound: "stomp",
    weight: 1,
    cues: [
      [1.35, "link"],
      [1.6, "link"],
      [1.85, "link"],
    ],
    path(t, held) {
      const steps = [1.35, 1.6, 1.85].reduce(
        (sum, at) => sum + ease(t, at, at + 0.12),
        0
      );
      const y = 12 - steps * 3.2 - 2.4 * drop(t, 1.98, 2.1);
      return leave(t, held, {
        far: V(Math.sin(t * 5) * 0.4, y, 0),
        spin: V(0, 0, Math.sin(t * 5) * 0.1),
      });
    },
    pose: (t) => ({
      ...watch(t, 2),
      crouch: knocked(t, 2.1, 0.9),
      roll: knocked(t, 2.1, 0.32),
    }),
  },
  /** Comes down like a curtain, and the room goes quiet for it. */
  okoro: {
    on: 2.4,
    sound: "fade",
    weight: 0,
    path(t, held) {
      const n = ease(t, 1.1, 2.4);
      return leave(t, held, {
        far: V(Math.sin(t * 2.6) * 2.4 * (1 - n), 9 * (1 - n), -1 * (1 - n)),
        spin: V(Math.sin(t * 2.2) * 0.3 * (1 - n), 0, 0),
      });
    },
    pose: (t) => ({
      ...watch(t, 1.6),
      nod: 0.4 * ease(t, 1.5, 2.3) * (1 - ease(t, 2.5, 2.9)),
    }),
    expose: (t) => 1 - 0.6 * ease(t, 1.2, 2.1) * (1 - ease(t, 2.4, 2.9)),
  },
  /** A castle, from a great height. */
  rook: {
    on: 1.95,
    sound: "boom",
    weight: 2,
    path: (t, held) =>
      leave(t, held, { far: V(0, 17 * (1 - drop(t, 1.55, 1.95)), 0) }, 0.45),
    pose: (t) => ({
      ...watch(t, 1.5),
      nod: -0.35 * ease(t, 1.3, 1.6) * (1 - ease(t, 1.9, 1.95)),
      crouch: knocked(t, 1.95, 1.5),
      lean: knocked(t, 1.95, 0.3),
      right: [0, 0.1 + knocked(t, 1.95, 0.9), 0.1],
      left: [0, 0.1 + knocked(t, 1.95, 0.9), 0.1],
    }),
  },
  /** Thrown, end over end, and it's on your shoulder before it stops. */
  harrow: {
    on: 1.65,
    sound: "stamp",
    weight: 1,
    cues: [[1.1, "step"]],
    path(t, held) {
      const n = clamp((t - 1) / 0.65);
      return leave(
        t,
        held,
        {
          far: V(-6 * (1 - n), 7 * Math.sin(Math.PI * n), 9 * (1 - n)),
          spin: V(-Math.PI * 6 * (1 - n), 0, 0),
        },
        0.2
      );
    },
    pose: (t) => ({
      ...watch(t, 1.4),
      roll: -knocked(t, 1.65, 0.3),
      crouch: knocked(t, 1.65, 0.5),
      flare: 2 * ease(t, 2, 2.2) * (1 - ease(t, 2.5, 2.8)),
      twist: -0.2 * ease(t, 1.9, 2.1) * (1 - ease(t, 2.5, 2.8)),
    }),
  },
  /** They go round you twice, deciding. Then they're yours. */
  varga: {
    on: 2.5,
    sound: "scan",
    weight: 0,
    cues: [[1, "fireDrones"]],
    path(t, held) {
      const n = ease(t, 1, 2.5);
      return leave(t, held, {
        far: V(0, -4 * Math.sin(Math.PI * n), 1.5 * Math.sin(n * 9) * (1 - n)),
        spin: V(0, (1 - n) * Math.PI * 4, 0),
        size: 1 + 0.35 * Math.sin(Math.PI * n),
      });
    },
    pose: (t) => ({
      look: 0.6 * Math.sin((t - 0.9) * 4.5) * (1 - ease(t, 2.2, 2.5)),
      flare: ease(t, 2.5, 2.6) * (1 - ease(t, 2.8, 3.2)),
    }),
  },
  /** Folded, behind you. Then every blade at once. */
  kessra: {
    on: 1.75,
    sound: "stamp",
    weight: 1.4,
    cues: [[1.75, "lance"]],
    path(t, held) {
      const n = ease(t, 1.1, 1.6);
      return leave(t, held, {
        far: V(0, -6 * (1 - n), -2 * (1 - n)),
        spin: V(0, 0, (1 - n) * 2),
        size:
          t < 1.6 ? 0.45 : mix(0.45, 1, 1 - (1 - clamp((t - 1.6) / 0.15)) ** 3),
      });
    },
    pose: (t) => ({
      ...watch(t, 1.4),
      lean: 0.2 * ease(t, 1.2, 1.5) - 0.38 * ease(t, 1.6, 1.72),
      nod: 0.2 * ease(t, 1.2, 1.5) - 0.35 * ease(t, 1.6, 1.72),
      right: [0, 1.05 * ease(t, 1.6, 1.72), 0.4],
      left: [0, 1.05 * ease(t, 1.6, 1.72), 0.4],
      flare: knocked(t, 1.75, 2.4),
    }),
  },
  /** Swept round the shoulders, and a bow. */
  vane: {
    on: 2,
    sound: "turnYours",
    weight: 0.4,
    path(t, held) {
      const n = ease(t, 1, 2);
      return leave(t, held, {
        far: V(
          5 * Math.sin(n * Math.PI * 2) * (1 - n),
          2.5 * (1 - n),
          4 * (1 - n)
        ),
        spin: V(0, (1 - n) * Math.PI * 2, (1 - n) * 0.4),
      });
    },
    pose: (t) => {
      const bow = ease(t, 2.1, 2.5) * (1 - ease(t, 2.9, 3.3));
      return {
        ...watch(t, 1.4),
        lean: 0.42 * bow,
        nod: 0.3 * bow,
        right: [0.9 * bow, 0.25 * bow, 1.5 * bow],
        left: [-0.3 * bow, 0.9 * bow, 0.3 * bow],
      };
    },
  },
  /** They don't go on. They come out. */
  rattle: {
    on: 2.05,
    sound: "boom",
    weight: 1.6,
    cues: [
      [1.4, "hit"],
      [1.65, "hit"],
      [1.85, "hit"],
    ],
    path(t, held) {
      const jab = (at: number) => 1 - (1 - clamp((t - at) / 0.06)) ** 2;
      return t < 1.35
        ? leave(t, held, { far: V(0, 0, 0), size: 0.3 }, 0.35)
        : {
            far: V(0, 0, 0),
            size:
              0.3 +
              0.16 * jab(1.4) +
              0.16 * jab(1.65) +
              0.16 * jab(1.85) +
              0.22 * jab(2),
          };
    },
    pose: (t) => {
      const shake =
        knocked(t, 1.4, 1) + knocked(t, 1.65, 1) + knocked(t, 1.85, 1);
      const roar = ease(t, 1.98, 2.08) * (1 - ease(t, 2.6, 3));
      return {
        ...watch(t, 1.2),
        crouch: 0.25 * shake + 0.2 * roar,
        lean: 0.16 * shake - 0.25 * roar,
        nod: 0.14 * shake - 0.4 * roar,
        roll: 0.08 * Math.sin(t * 40) * shake,
        right: [-0.2 * roar, 0.2 * shake + 1.2 * roar, 0.9],
        left: [-0.2 * roar, 0.2 * shake + 1.2 * roar, 0.9],
      };
    },
  },
  /** They fly to you by themselves. Nobody told them to. */
  wren: {
    on: 2.5,
    sound: "fade",
    weight: 0,
    path(t, held) {
      const n = ease(t, 1, 2.5);
      const a = n * Math.PI * 1.7;
      return leave(t, held, {
        far: V(
          Math.sin(a) * 7 * (1 - n),
          (4 + Math.sin(t * 8) * 1.1) * (1 - n),
          Math.cos(a) * 9 * (1 - n)
        ),
        spin: V(0, Math.sin(a) * 1.1 * (1 - n), Math.sin(t * 8) * 0.12),
        size: mix(0.8, 1, n),
      });
    },
    pose: (t) => ({
      look: -0.55 * Math.cos((t - 0.6) * 2.6) * (1 - ease(t, 1.9, 2.3)),
      flare: 2.4 * (1 - ease(t, 2.7, 3.3)),
    }),
    expose: (t) => 1 - 0.35 * ease(t, 0.9, 1.5) * (1 - ease(t, 2.3, 2.8)),
  },
  /** Up from behind, and straight away it hears something. */
  pell: {
    on: 1.8,
    sound: "link",
    weight: 0.5,
    cues: [
      [2.05, "scan"],
      [2.4, "blip"],
      [2.65, "blip"],
    ],
    path: (t, held) =>
      leave(t, held, {
        far: V(0, -11 * (1 - ease(t, 1.2, 1.8)), -1.5),
        size: 1,
      }),
    pose: (t) => ({
      ...watch(t, 1.3),
      look:
        -0.5 * ease(t, 0.1, 0.4) * (1 - ease(t, 1, 1.3)) +
        0.5 * ease(t, 2.05, 2.2) * (1 - ease(t, 2.5, 2.8)),
      nod: 0.08 * Math.sin(t * 2),
    }),
    more(t, set, part) {
      for (const at of [2.05, 2.4, 2.65])
        if (t >= at && t < at + 1 / 60)
          set.fx.ring(V(0, 13.4, 0).setX(part.position.x), 0.8);
    },
  },
};

export const TROPHY_IDS = Object.keys(WAYS) as CommanderId[];

export const fitTrophy =
  (id: CommanderId): Story =>
  (set: Set3D, { who, stage, onReveal }: StoryCast) => {
    const way = WAYS[id];
    const walker = cast(set, who, stage, { trophy: id });
    walker.pose(EASY);
    const part = walker.root.getObjectByName(`trophy-${id}`);
    if (!part) throw new Error(`No trophy ${id}`);
    const kit = makeKit([part]);
    const { on, weight } = way;
    const home = kit.homes[0];
    // In front of it, to the left, in the waist's own directions.
    const held = V(-3.4, 8.4, 8.5)
      .sub(home)
      .applyAxisAngle(V(0, 1, 0), -STAGE_SHOT.yaw);
    return {
      end: Infinity,
      cues: [
        ...(way.cues ?? []),
        [on, way.sound],
        [
          on,
          () => {
            set.shake(weight * 0.8);
            if (weight > 0)
              set.fx.burst(home, {
                spark: Math.round(12 + weight * 16),
                size: 0.5 + weight * 0.25,
              });
            if (weight >= 1)
              set.fx.burst(V(0, 0.3, 1), {
                dust: Math.round(14 * weight),
                size: 0.8,
                isFlat: true,
              });
            else set.fx.burst(home, { dust: 10, size: 0.8 });
          },
        ],
        [on + 0.15, onReveal],
      ],
      step(t) {
        perform(walker, t, on + 1.3, way.pose(t));
        const { far, spin, size } = way.path(t, held);
        if (t < on) kit.put(0, far, spin ?? V(0, 0, 0), 0.0001, size);
        else kit.put(0, far, V(0, 0, 0), 1);
        part.updateMatrixWorld(true);
        way.more?.(t, set, part);
      },
      shot: (t) =>
        mixShot(
          { ...FRAME, tall: 17.5 },
          { ...FRAME, at: [0, 7.8, 0], tall: 19.5 },
          ease(t, 0.6, on)
        ),
      light: (t) => ({
        expose: (way.expose?.(t) ?? 1) + pulse(t, on, 5) * 0.2 * weight,
        glow: 1 + pulse(t, on, 2.6) * (0.5 + weight * 0.5),
      }),
      dispose: () => undefined,
    };
  };
