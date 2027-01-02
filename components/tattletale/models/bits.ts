import { Group, Mesh, type BufferGeometry, type ShaderMaterial } from "three";
import {
  ball,
  block,
  brass,
  china,
  clay,
  cloth,
  Craft,
  curvy,
  felt,
  knit,
  leather,
  paper,
  ring,
  rod,
  rubber,
  tube,
  turned,
  wood,
} from "../craft/mesh";
import { egg, melt, sculpt } from "../craft/sculpt";
import type { Spill } from "@/lib/tattletale/types";
import type { PropId, Spray } from "../puppets/acts";
import { MODELS } from "./things";

/** Small things: what Gran brings along, toys, footprints, and what flies. */

const PI = Math.PI;

/** Each held so that her hand is at 0, 0, 0 and hangs down from it. */
export const PROPS: Readonly<Record<PropId, () => Craft>> = {
  umbrella: () =>
    new Craft()
      .add(rod(0.046, 0.016, 0.52, 9), "#7a4a86", cloth, { at: [0, -0.62, 0] })
      .add(
        tube(
          [
            [0, -0.12, 0],
            [0, 0.02, 0],
            [0.035, 0.06, 0],
            [0.07, 0.02, 0],
          ],
          0.013,
          10,
          7
        ),
        "#8a5a34",
        wood
      ),
  ball: () =>
    new Craft().add(
      sculpt(
        (x, y, z) =>
          Math.hypot(x, y, z) -
          0.075 -
          Math.sin(x * 70) * Math.sin(y * 64) * Math.sin(z * 75) * 0.012,
        [-0.1, -0.1, -0.1, 0.1, 0.1, 0.1],
        0.0155
      ),
      "#f0e9d8",
      paper,
      { at: [0, -0.05, 0.03] }
    ),
  duster: () => {
    const c = new Craft().add(rod(0.012, 0.016, 0.24, 8), "#8a5a34", wood, {
      at: [0, -0.2, 0.02],
    });
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4;
      c.add(ball(0.045, 7), i % 2 ? "#d98fae" : "#e7b3c8", felt, {
        at: [
          Math.sin(a) * 0.045,
          -0.24 - (i % 5) * 0.03,
          0.02 + Math.cos(a) * 0.045,
        ],
        size: [0.8, 1.5, 0.8],
      });
    }
    return c;
  },
  bow: () =>
    new Craft()
      .add(rod(0.011, 0.007, 0.72, 7), "#8a4a24", wood, {
        at: [0.02, -0.02, 0.03],
        turn: [0, 0, PI / 2],
      })
      .add(block(0.68, 0.006, 0.012, 0.002), "#efe6cf", felt, {
        at: [-0.34, -0.05, 0.03],
      }),
  cup: () =>
    new Craft()
      .add(
        curvy(
          [
            [0.03, 0],
            [0.05, 0.012],
            [0.068, 0.085],
            [0.063, 0.086],
            [0.045, 0.02],
          ],
          12,
          18
        ),
        "#f3ead8",
        china,
        { at: [0, -0.06, 0.07] }
      )
      .add(ring(0.066, 0.004), "#c4473a", china, {
        at: [0, 0.005, 0.07],
        turn: [PI / 2, 0, 0],
      })
      .add(
        turned(
          [
            [0.01, 0],
            [0.095, 0.012],
            [0.094, 0.018],
          ],
          18
        ),
        "#f3ead8",
        china,
        { at: [0, -0.075, 0.07] }
      )
      .add(
        turned(
          [
            [0.002, 0],
            [0.06, 0.001],
          ],
          16
        ),
        "#8a4a1c",
        china,
        { at: [0, 0.006, 0.07] }
      ),
  book: () => {
    const c = new Craft();
    for (const s of [-1, 1]) {
      c.add(block(0.17, 0.012, 0.22, 0.004), "#8e3030", leather, {
        at: [s * 0.083, 0, 0],
        turn: [0, 0, s * 0.16],
      });
      c.add(block(0.155, 0.022, 0.2, 0.006), "#efe4c8", paper, {
        at: [s * 0.08, 0.012, 0],
        turn: [0, 0, s * 0.16],
      });
    }
    return c;
  },
  hat: () =>
    new Craft()
      .add(
        curvy(
          [
            [0.005, 0.15],
            [0.09, 0.145],
            [0.118, 0.1],
            [0.12, 0.02],
            [0.2, 0],
            [0.205, -0.01],
            [0.12, 0.0],
          ].reverse() as [number, number][],
          20,
          24
        ),
        "#4d5a4c",
        felt
      )
      .add(ring(0.121, 0.014), "#c4473a", felt, {
        at: [0, 0.03, 0],
        turn: [PI / 2, 0, 0],
      })
      .add(
        tube(
          [
            [0.1, 0.04, 0.05],
            [0.15, 0.16, 0.06],
            [0.11, 0.26, 0.05],
          ],
          [0.008, 0.022, 0.004],
          8,
          6
        ),
        "#e0a94c",
        felt
      ),
  can: () => MODELS.can().craft,
  shawl: () =>
    new Craft().add(
      sculpt(
        (x, y, z) => {
          const d =
            Math.abs(Math.hypot(x / 1.5, z) - 0.135 - (0.1 - y) * 0.25) - 0.014;
          return Math.max(d, y - 0.12, -0.16 - y + Math.abs(x) * 0.5);
        },
        [-0.34, -0.2, -0.26, 0.34, 0.16, 0.26],
        0.0235
      ),
      "#3f7f88",
      knit
    ),
};

export const buildMouse = (): Craft =>
  new Craft()
    .add(
      sculpt(
        melt(
          0.03,
          egg(0, 0.06, 0, 0.13, 0.065, 0.07),
          egg(0.1, 0.06, 0, 0.05, 0.045, 0.045)
        ),
        [-0.17, -0.02, -0.1, 0.19, 0.16, 0.1],
        0.0145
      ),
      "#9aa4b4",
      rubber
    )
    .add(ball(0.036, 9), "#e0a0a4", rubber, {
      at: [0.05, 0.12, 0.045],
      size: [0.5, 1, 1],
    })
    .add(ball(0.036, 9), "#e0a0a4", rubber, {
      at: [0.05, 0.12, -0.045],
      size: [0.5, 1, 1],
    })
    .add(ball(0.014, 7), "#2a1811", rubber, { at: [0.155, 0.065, 0] })
    .add(ball(0.0095, 6), "#1d1210", rubber, { at: [0.12, 0.09, 0.034] })
    .add(
      tube(
        [
          [-0.12, 0.04, 0],
          [-0.2, 0.02, 0.02],
          [-0.25, 0.05, 0.0],
          [-0.3, 0.03, 0.02],
        ],
        [0.012, 0.005],
        12,
        5
      ),
      "#e0a0a4",
      rubber
    );

export const buildBall = (): Craft =>
  new Craft().add(
    sculpt(
      (x, y, z) => Math.hypot(x, y, z) - 0.105,
      [-0.13, -0.13, -0.13, 0.13, 0.13, 0.13],
      0.0165,
      (x, y, z) =>
        Math.abs(y - Math.sin(Math.atan2(x, z) * 2) * 0.055) < 0.011
          ? "#ffffff"
          : null
    ),
    "#c8d442",
    felt,
    { at: [0, 0.105, 0] }
  );

/** A wet sock's print, or a floury one. */
const SPILT: Readonly<Record<Spill["kind"], string>> = {
  mud: "#3d2415",
  flour: "#f5f0e6",
  water: "#8fb7c9",
};

export const buildPrint = (kind: Spill["kind"]): Craft => {
  const color = SPILT[kind];
  return new Craft()
    .add(
      sculpt(
        melt(
          0.02,
          egg(0.03, 0, 0, 0.06, 0.009, 0.036),
          egg(-0.06, 0, 0, 0.034, 0.009, 0.03)
        ),
        [-0.11, -0.013, -0.05, 0.11, 0.016, 0.05],
        0.0105
      ),
      color,
      kind === "mud" ? clay : paper
    )
    .add(ball(0.013, 6), color, paper, {
      at: [0.1, 0, -0.018],
      size: [1, 0.4, 1],
    })
    .add(ball(0.012, 6), color, paper, {
      at: [0.105, 0, 0.006],
      size: [1, 0.4, 1],
    });
};

export const buildSpill = (kind: Spill["kind"]): Craft => {
  const color = SPILT[kind];
  const stuff =
    kind === "flour"
      ? paper
      : kind === "mud"
        ? { ...clay, rough: 0.25 }
        : { ...china, rough: 0.05 };
  const edge = (x: number, z: number) =>
    0.27 +
    Math.sin(Math.atan2(x, z) * 5) * 0.03 +
    Math.sin(Math.atan2(x, z) * 3 + 1) * 0.035;
  const c = new Craft().add(
    sculpt(
      (x, y, z) =>
        Math.max(
          (Math.hypot(x, z * 1.25) - edge(x, z)) * 0.7,
          Math.abs(y) -
            (kind !== "flour"
              ? 0.012
              : 0.02 + 0.03 * Math.exp(-(x * x + z * z) * 30))
        ) * 0.8,
      [-0.36, -0.06, -0.3, 0.36, 0.08, 0.3],
      0.021
    ),
    color,
    stuff
  );
  for (let i = 0; i < 7; i += 1)
    c.add(
      ball(0.03 + (i % 3) * 0.012, 7),
      color,
      kind === "mud" ? clay : stuff,
      {
        at: [Math.sin(i * 2.1) * 0.37, 0, Math.cos(i * 2.1) * 0.24],
        size: [1, 0.3, 1],
      }
    );
  return c;
};

/* ---- What flies about ---- */

type FlyId = Spray["is"] | "snips" | "star" | "snow";

const FLY: Readonly<Record<FlyId, () => Craft[]>> = {
  drops: () => [
    new Craft().add(
      curvy(
        [
          [0.002, 0.045],
          [0.014, 0.012],
          [0.016, -0.004],
          [0.002, -0.018],
        ].reverse() as [number, number][],
        8,
        8
      ),
      "#9fd6ea",
      china,
      { glow: 0.25 }
    ),
  ],
  dust: () => [new Craft().add(ball(0.04, 8), "#d9cbb4", felt)],
  steam: () => [
    new Craft().add(ball(0.07, 9), "#f3f0ea", felt, { glow: 0.12 }),
  ],
  leaves: () => [
    new Craft().add(ball(0.03, 7), "#4d8055", felt, { size: [1, 0.2, 0.6] }),
  ],
  notes: () => [
    new Craft()
      .add(ball(0.034, 9), "#2a1c18", felt, { size: [1.2, 0.85, 0.5] })
      .add(block(0.011, 0.14, 0.011, 0.003), "#2a1c18", felt, {
        at: [0.033, 0, 0],
      })
      .add(block(0.055, 0.03, 0.011, 0.004), "#2a1c18", felt, {
        at: [0.058, 0.11, 0],
        turn: [0, 0, -0.5],
      }),
    new Craft()
      .add(ball(0.03, 9), "#8d2f2a", felt, { size: [1.2, 0.85, 0.5] })
      .add(ball(0.03, 9), "#8d2f2a", felt, {
        at: [0.1, 0.02, 0],
        size: [1.2, 0.85, 0.5],
      })
      .add(block(0.011, 0.12, 0.011, 0.003), "#8d2f2a", felt, {
        at: [0.03, 0, 0],
      })
      .add(block(0.011, 0.12, 0.011, 0.003), "#8d2f2a", felt, {
        at: [0.13, 0.02, 0],
      })
      .add(block(0.11, 0.026, 0.011, 0.003), "#8d2f2a", felt, {
        at: [0.08, 0.115, 0],
        turn: [0, 0, 0.19],
      }),
  ],
  // Turning into something: a handful of snippets.
  snips: () =>
    ["#e8a72e", "#c4392f", "#3f8f88", "#fff3d6", "#7a4a86"].map((c, i) =>
      new Craft().add(
        i % 2 ? block(0.06, 0.045, 0.008, 0.002) : ball(0.028, 7),
        c,
        felt,
        i % 2 ? {} : { size: [1, 1, 0.3] }
      )
    ),
  star: () => [new Craft().add(starry(), "#f2c14e", brass, { glow: 0.5 })],
  snow: () => [new Craft().add(ball(0.05, 7), "#e8eef8", felt)],
};
const starry = () => {
  const g = turned(
    [
      [0.001, -0.012],
      [0.07, 0],
      [0.001, 0.012],
    ],
    10
  );
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 1) {
    const a = Math.atan2(p.getX(i), p.getZ(i));
    const k = Math.cos(a * 5) > 0 ? 1 : 0.45;
    p.setXYZ(i, p.getX(i) * k, p.getZ(i) * k, p.getY(i));
  }
  g.computeVertexNormals();
  return g;
};

interface Fly {
  mesh: Mesh;
  id: FlyId;
  born: number;
  life: number;
  v: [number, number, number];
  spin: number;
  size: number;
}

const FALL: Readonly<Record<FlyId, number>> = {
  drops: 4.5,
  dust: -0.1,
  steam: -0.35,
  leaves: 0.8,
  notes: -0.15,
  snips: 3.4,
  star: 1.5,
  snow: 2,
};

export class Bits {
  readonly group = new Group();
  private readonly shapes = new Map<FlyId, BufferGeometry[]>();
  private readonly all: Fly[] = [];
  private last = 0;

  constructor(private readonly stuff: ShaderMaterial) {}

  send(
    id: FlyId,
    at: readonly [number, number, number],
    many: number,
    speed: number,
    time: number,
    life = 0.9,
    size = 1
  ): void {
    let shapes = this.shapes.get(id);
    if (!shapes) {
      shapes = FLY[id]().map((c) => c.done(0));
      this.shapes.set(id, shapes);
    }
    for (let i = 0; i < many && this.all.length < 90; i += 1) {
      const mesh = new Mesh(
        shapes[Math.floor(Math.random() * shapes.length)],
        this.stuff
      );
      const a = Math.random() * PI * 2;
      const up = Math.random();
      mesh.position.set(...at);
      this.group.add(mesh);
      this.all.push({
        mesh,
        id,
        born: time,
        life: life * (0.7 + Math.random() * 0.6),
        v:
          id === "drops"
            ? [(Math.random() - 0.3) * 0.3, 0, 0.05]
            : [
                Math.cos(a) * speed,
                (0.4 + up) * speed,
                Math.abs(Math.sin(a)) * speed * 0.5,
              ],
        spin: (Math.random() - 0.5) * 9,
        size: size * (0.7 + Math.random() * 0.6),
      });
    }
  }

  /** On twos, like everybody. */
  step(time: number): void {
    const dt = Math.min(0.2, time - this.last);
    this.last = time;
    for (let i = this.all.length - 1; i >= 0; i -= 1) {
      const f = this.all[i];
      const k = (time - f.born) / f.life;
      if (k >= 1 || k < 0) {
        this.group.remove(f.mesh);
        this.all.splice(i, 1);
        continue;
      }
      f.v[1] -= FALL[f.id] * dt;
      f.mesh.position.x +=
        f.v[0] * dt +
        (f.id === "notes" ? Math.sin(time * 5 + f.spin) * 0.02 : 0);
      f.mesh.position.y += f.v[1] * dt;
      f.mesh.position.z += f.v[2] * dt;
      if (f.id !== "drops" && f.id !== "notes")
        f.mesh.rotation.z += f.spin * dt;
      if (f.id === "notes")
        f.mesh.rotation.z = Math.sin(time * 6 + f.spin) * 0.3;
      const grow = f.id === "steam" || f.id === "dust" ? 0.5 + k : 1;
      f.mesh.scale.setScalar(
        f.size * grow * (k > 0.7 ? (1 - k) / 0.3 : Math.min(1, 0.4 + k * 6))
      );
    }
  }

  clear(): void {
    this.group.clear();
    this.all.length = 0;
  }
}
