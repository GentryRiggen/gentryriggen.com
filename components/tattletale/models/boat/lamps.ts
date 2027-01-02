import { type BufferAttribute, DynamicDrawUsage } from "three";
import {
  ball,
  block,
  brass,
  china,
  cloth,
  Craft,
  curvy,
  iron,
  paint,
  paper,
  ring,
  rod,
  turned,
  type Stuff,
} from "../../craft/mesh";
import type { Kit, Live, Now } from "./live";
import { lampion } from "./joinery";

/** One lamp to a room, each hung from a hook so that it can swing. */

const PI = Math.PI;
const GILT = "#d8a94e";
const gloss: Stuff = { ...paint, rough: 0.28 };

interface Hung {
  x: number;
  drop: number;
  color: string;
}

export const LAMPS: Readonly<Record<string, Hung>> = {
  bunks: { x: 3.3, drop: 0.34, color: "#ffb26a" },
  washroom: { x: 7.05, drop: 0.36, color: "#ffeac6" },
  galley: { x: 11.45, drop: 0.52, color: "#ffc27a" },
  stores: { x: 14.75, drop: 0.46, color: "#ff9f52" },
  captain: { x: 1.4, drop: 0.36, color: "#ffad62" },
  foyer: { x: 5.5, drop: 0.3, color: "#ffc07c" },
  saloon: { x: 11.65, drop: 0.34, color: "#ffb56c" },
  sundeck: { x: 16.4, drop: 0.38, color: "#ffc58c" },
  wheelhouse: { x: 5.35, drop: 0.46, color: "#ffb26a" },
  chartroom: { x: 11.35, drop: 0.46, color: "#ffc88c" },
};

/** And what else is always alight. */
export const LANTERNS: Readonly<
  Record<
    string,
    { x: number; y: number; z: number; color: string; much: number }
  >
> = {
  saloon: { x: 13.0, y: 2.8 + 1.5, z: -0.95, color: "#ffb04a", much: 0.55 },
  captain: { x: 3.72, y: 2.8 + 1.74, z: -0.95, color: "#ffb066", much: 0.5 },
  stores: { x: 16.75, y: 1.5, z: -0.9, color: "#8fe0b0", much: 0.4 },
  sundeck: { x: 14.6, y: 2.8 + 1.9, z: -0.9, color: "#ff9a62", much: 0.5 },
  wheelhouse: { x: 7.94, y: 5.6 + 2.2, z: -0.8, color: "#ffb870", much: 0.4 },
  foyer: { x: 7.7, y: 2.8 + 2.12, z: -0.8, color: "#ffcf94", much: 0.5 },
  bunks: { x: 1.96, y: 1.72, z: -0.9, color: "#ffb870", much: 0.35 },
};

/** A ship's lamp in a cage of brass. */
function caged(c: Craft, y: number, glass: string, glow = 1.9): void {
  c.add(rod(0.12, 0.06, 0.07, 16), GILT, brass, { at: [0, y + 0.01, 0] });
  c.add(
    curvy(
      [
        [0.05, -0.24],
        [0.105, -0.19],
        [0.11, -0.08],
        [0.08, 0],
      ],
      10,
      16
    ),
    glass,
    { ...china, rough: 0.2 },
    { at: [0, y, 0], glow }
  );
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2;
    c.add(rod(0.007, 0.007, 0.25, 4), GILT, brass, {
      at: [Math.cos(a) * 0.122, y - 0.24, Math.sin(a) * 0.122],
    });
  }
  for (const k of [-0.09, -0.24])
    c.add(ring(0.122, 0.009), GILT, brass, {
      at: [0, y + k, 0],
      turn: [PI / 2, 0, 0],
    });
}

/** Hung from 0, 0, 0. */
function buildLamp(room: string): Craft {
  const c = new Craft();
  const { drop } = LAMPS[room];
  c.add(rod(0.05, 0.03, 0.03, 10), GILT, brass, { at: [0, -0.03, 0] });
  // A chain, a link this way and a link that.
  const links = Math.max(2, Math.round((drop - 0.02) / 0.06));
  for (let i = 0; i < links; i += 1)
    c.add(ring(0.022, 0.006), GILT, brass, {
      at: [0, -0.045 - (i * (drop - 0.03)) / links, 0],
      size: [0.8, 1.5, 0.8],
      turn: [0, i % 2 ? PI / 2 : 0, 0],
    });
  const y = -drop;
  const shade = (color: string, stuff: Stuff, wide = 0.3, high = 0.2) => {
    c.add(
      curvy(
        [
          [wide, -high],
          [wide * 0.97, -high * 0.84],
          [wide * 0.6, -high * 0.3],
          [0.05, 0.01],
        ],
        10,
        24
      ),
      color,
      stuff,
      { at: [0, y, 0], glow: stuff === cloth ? 0.35 : 0.06 }
    );
    c.add(
      turned(
        [
          [wide * 0.97, -high + 0.006],
          [wide * 0.57, -high * 0.36],
          [0.05, -0.02],
        ],
        22
      ),
      "#ffe6b4",
      paper,
      { at: [0, y, 0], glow: 0.9 }
    );
    c.add(ball(0.055, 10), "#ffdc9c", china, {
      at: [0, y - high * 0.72, 0],
      glow: 2,
    });
  };
  if (room === "galley") shade("#c9482f", gloss, 0.32, 0.18);
  else if (room === "captain")
    shade("#2f6b56", { ...china, rough: 0.14 }, 0.3, 0.17);
  else if (room === "chartroom") {
    // Low over the charts, and as wide as they are.
    c.add(
      block(0.9, 0.05, 0.26, 0.02),
      "#2f6b56",
      { ...china, rough: 0.14 },
      {
        at: [0, y - 0.05, 0],
        glow: 0.1,
      }
    );
    c.add(block(0.84, 0.03, 0.2, 0.01), "#ffe6b0", paper, {
      at: [0, y - 0.075, 0],
      glow: 2,
    });
    for (const s of [-1, 1])
      c.add(ball(0.03, 8), GILT, brass, { at: [s * 0.46, y - 0.025, 0] });
  } else if (room === "saloon") {
    // Glass beads in three tiers: it came from a much bigger boat.
    for (const [k, r] of [
      [0, 0.3],
      [-0.11, 0.21],
      [-0.2, 0.11],
    ] as const) {
      c.add(ring(r, 0.014), GILT, brass, {
        at: [0, y + k, 0],
        turn: [PI / 2, 0, 0],
      });
      const n = Math.round(r * 60);
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * PI * 2;
        c.add(ball(0.024, 6), i % 2 ? "#ffd99a" : "#ffb75e", china, {
          at: [Math.cos(a) * r, y + k - 0.045, Math.sin(a) * r],
          size: [0.8, 1.7, 0.8],
          glow: 1.25,
        });
      }
    }
    c.add(rod(0.02, 0.05, 0.1, 9), GILT, brass, { at: [0, y - 0.02, 0] });
  } else if (room === "sundeck") {
    lampion(c, [0, y - 0.16, 0], 0.21, "#ffb060", 1.2);
  } else if (room === "bunks") {
    // A tin star, with holes in it.
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * PI * 2;
      c.add(rod(0.085, 0.004, 0.2, 4), "#ffcf7a", paper, {
        at: [Math.sin(a) * 0.06, y - 0.16 + Math.cos(a) * 0.06, 0],
        turn: [0, 0, -a],
        glow: 1.1,
        size: [1, 1, 0.8],
      });
    }
    c.add(ball(0.09, 12), "#ffe0a4", paper, {
      at: [0, y - 0.16, 0.02],
      glow: 1.7,
    });
  } else if (room === "stores") {
    caged(c, y, "#ffb25a");
    c.add(rod(0.24, 0.05, 0.08, 16), "#2f4a44", iron, { at: [0, y + 0.06, 0] });
  } else caged(c, y, room === "washroom" ? "#fff2d4" : "#ffd086");
  return c;
}

interface Swing {
  x: number;
  y: number;
  drop: number;
  seed: number;
  /** Its own part of the one mesh. */
  from: number;
  to: number;
  turn: number;
}

/**
 * All of them in one mesh, which is one draw: each is turned about its own
 * hook here, twelve times a second, as everything that moves by hand is.
 */
export function hangLamps(
  kit: Kit,
  hook: (room: string) => number
): Pick<Live, "step" | "swung"> & { mesh: ReturnType<Kit["piece"]> } {
  const all = new Craft();
  const swings = new Map<string, Swing>();
  let n = 0;
  Object.keys(LAMPS).forEach((id, i) => {
    const { x, drop } = LAMPS[id];
    const y = hook(id);
    const lamp = buildLamp(id);
    const many = lamp.count;
    all.take(lamp, { at: [x, y, 0.1] });
    swings.set(id, {
      x,
      y,
      drop,
      seed: i * 1.7,
      from: n,
      to: n + many,
      turn: 0,
    });
    n += many;
  });
  const mesh = kit.piece(all);
  mesh.castShadow = false;
  const at = mesh.geometry.getAttribute("position") as BufferAttribute;
  at.setUsage(DynamicDrawUsage);
  const now = at.array as Float32Array;
  const was = now.slice();
  let since = 1;
  return {
    mesh,
    swung: (id) => {
      const o = swings.get(id);
      return o ? Math.sin(o.turn) * (o.drop + 0.25) : 0;
    },
    step({ time, dt, lean, isCalm }: Now) {
      const k = 1 - Math.exp(-dt * 3.2);
      for (const o of swings.values()) {
        // Straight down is where the sea says it is, and each comes to it late.
        const late = Math.sin(time * (2.6 - o.drop) + o.seed) * 0.25;
        o.turn += (lean * (isCalm ? 0.9 : 3 + late * 2) - o.turn) * k;
      }
      since += dt;
      if (since < 1 / 12) return;
      since = 0;
      for (const o of swings.values()) {
        const [c, s] = [Math.cos(o.turn), Math.sin(o.turn)];
        for (let i = o.from * 3; i < o.to * 3; i += 3) {
          const [dx, dy] = [was[i] - o.x, was[i + 1] - o.y];
          now[i] = o.x + dx * c - dy * s;
          now[i + 1] = o.y + dx * s + dy * c;
        }
      }
      at.needsUpdate = true;
    },
  };
}
