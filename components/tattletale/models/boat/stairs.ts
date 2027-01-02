import type { House, Link } from "@/lib/tattletale/types";
import {
  ball,
  block,
  brass,
  Craft,
  felt,
  paint,
  plate,
  rod,
  tube,
  wood,
  type Stuff,
} from "../../craft/mesh";
import { BACK, floorY, linkPoint, STOREY, TALL } from "../../engine/layout";
import { holesIn } from "../stairs";

/**
 * Companionways: iron sides painted many times over, treads of oak with a
 * brass edge, and a rope to hold. And the slide, which is a mystery to the
 * builders of the boat.
 */

const Z = -0.47;
const RAIL = 0.78;
const gloss: Stuff = { ...paint, rough: 0.26 };
const oiled: Stuff = { ...wood, rough: 0.36 };
const ROPE = "#dcc493";
const GILT = "#d8a94e";

interface Dress {
  side: string;
  tread: string;
  rail: string;
  steps: number;
  wide: number;
  /** Closed in below, with a way in from x0 to x1, so high. */
  boards?: string;
  nook?: readonly [number, number, number];
}

const DRESS: Record<string, Dress> = {
  fore: { side: "#c8503a", tread: "#c08a54", rail: ROPE, steps: 11, wide: 0.8 },
  galley: {
    side: "#2f6b66",
    tread: "#c08a54",
    rail: ROPE,
    steps: 11,
    wide: 0.82,
  },
  after: { side: "#d99a34", tread: "#8f8272", rail: ROPE, steps: 9, wide: 0.6 },
  bridge: {
    side: "#8c4a26",
    tread: "#9a5630",
    rail: "#8c4a26",
    steps: 12,
    wide: 0.84,
    boards: "#dccfae",
    nook: [6.54, 7.24, 1.5],
  },
};

const ends = (l: Link) => ({
  xa: l.a.x + (l.b.x - l.a.x) * 0.1,
  xb: l.a.x + (l.b.x - l.a.x) * 0.9,
  y0: floorY(l.a.f),
  y1: floorY(l.b.f),
});

function stair(c: Craft, l: Link, d: Dress): void {
  const { xa, xb, y0, y1 } = ends(l);
  const [run, n] = [xb - xa, d.steps];
  const slope = Math.atan2(STOREY, run);
  const long = Math.hypot(run, STOREY);
  const z = Z - d.wide / 2;
  const isIron = d.side !== d.tread && l.id !== "bridge";
  for (const s of [-1, 1]) {
    c.add(
      block(long + 0.1, 0.19, 0.035, 0.012).translate(0, -0.095, 0),
      d.side,
      isIron ? gloss : oiled,
      {
        at: [(xa + xb) / 2 + 0.03, (y0 + y1) / 2 - 0.05, z + (s * d.wide) / 2],
        turn: [0, 0, slope],
      }
    );
    if (isIron)
      for (let i = 0; i < n; i += 1) {
        const k = (i + 0.35) / n;
        if (s > 0)
          c.add(ball(0.019, 6), d.side, gloss, {
            at: [xa + run * k + 0.03, y0 + STOREY * k - 0.02, Z + 0.018],
            size: [1, 1, 0.6],
          });
      }
  }
  for (let i = 1; i <= n; i += 1) {
    const k = (i - 0.35) / n;
    const at = [xa + run * k, y0 + (i / n) * STOREY - 0.045] as const;
    const wide = Math.max(0.21, run / n + 0.07);
    c.add(block(wide, 0.042, d.wide - 0.02, 0.012), d.tread, oiled, {
      at: [at[0] + 0.02, at[1], z],
    });
    c.add(block(0.026, 0.05, d.wide - 0.06, 0.008), GILT, brass, {
      at: [at[0] - wide / 2 + 0.026, at[1] - 0.003, z],
    });
  }
  if (d.boards) boxed(c, l, d);
  // Stanchions, and a rope through their eyes.
  const many = 4;
  const way: [number, number, number][] = [];
  for (let i = 0; i < many; i += 1) {
    const k = i / (many - 1);
    const [x, y] = [xa + run * k + 0.02, y0 + STOREY * k];
    const top = y + RAIL;
    const isLast = i === many - 1;
    c.add(rod(0.019, 0.016, RAIL + 0.1, 7), GILT, brass, {
      at: [x, y - 0.12, Z + 0.04],
    });
    c.add(ball(0.034, 9), GILT, brass, { at: [x, top, Z + 0.03] });
    way.push([x, top, Z + 0.035]);
    if (!isLast) {
      const k2 = (i + 0.5) / (many - 1);
      way.push([xa + run * k2, y0 + STOREY * k2 + RAIL - 0.09, Z + 0.04]);
    }
  }
  if (d.rail === ROPE)
    c.add(tube(way, 0.028, 30, 7), ROPE, { ...felt, rough: 0.95 });
  else c.add(tube([way[0], way[way.length - 1]], 0.035, 2, 8), d.rail, oiled);
}

/** Boarded in below, with a place for oilskins and whoever fits. */
function boxed(c: Craft, l: Link, d: Dress): void {
  const { xa, xb, y0 } = ends(l);
  const k = STOREY / (xb - xa);
  const end = xb + 0.16;
  const from = xa + 0.16;
  const at = Math.min(end - 0.01, from + TALL / k);
  const [a, z1, h] = d.nook!;
  const high = (x: number) => Math.min(TALL, (x - from) * k);
  const shape: [number, number][] = [
    [from, y0],
    [a, y0],
    [a, y0 + Math.min(h, high(a) - 0.05)],
  ];
  if (high(a) - 0.05 < h) shape.push([from + (h + 0.05) / k, y0 + h]);
  shape.push(
    [z1, y0 + h],
    [z1, y0],
    [end, y0],
    [end, y0 + TALL],
    [at, y0 + TALL]
  );
  const z = Z - 0.05;
  c.add(plate(shape, 0.02), d.boards!, gloss, { at: [0, 0, z] });
  c.add(block(0.04, TALL, z - BACK, 0.006), d.boards!, gloss, {
    at: [end - 0.02, y0, (z + BACK) / 2 + 0.01],
  });
  for (let x = from + 0.12; x < end - 0.03; x += 0.13) {
    const low = x > a - 0.05 && x < z1 + 0.05 ? h + 0.07 : 0.1;
    const t = high(x) - low - 0.14;
    if (t > 0.05)
      c.add(block(0.012, t, 0.01, 0.004), "#b9a87f", paint, {
        at: [x, y0 + low, z + 0.022],
      });
  }
  c.add(block(z1 - a + 0.14, 0.06, 0.05, 0.014), d.side, oiled, {
    at: [(a + z1) / 2, y0 + h, z + 0.032],
  });
  for (const x of [a - 0.03, z1 + 0.03])
    c.add(
      block(0.055, Math.min(h, high(x)) - 0.02, 0.04, 0.012),
      d.side,
      oiled,
      {
        at: [x, y0, z + 0.03],
      }
    );
}

/** Round the hole a stair comes up by: chest high to a child, and closed. */
function coaming(
  c: Craft,
  x0: number,
  x1: number,
  f: number,
  color: string
): void {
  const y = floorY(f);
  const z = Z + 0.04;
  const h = 0.74;
  const isIron = color !== "#8c4a26";
  const how = isIron ? gloss : oiled;
  c.add(block(x1 - x0 + 0.08, 0.1, 0.05, 0.014), color, how, {
    at: [(x0 + x1) / 2, y, z],
  });
  // Lattice between two rails, and a rope wound along the top one.
  const n = Math.max(3, Math.round((x1 - x0) / 0.24));
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i += 1)
    for (const s of [-1, 1])
      c.add(
        block(Math.hypot(w, h - 0.2), 0.022, 0.014, 0.005).translate(
          0,
          -0.011,
          0
        ),
        "#efe2c4",
        paint,
        {
          at: [x0 + (i + 0.5) * w, y + 0.1 + (h - 0.2) / 2, z + s * 0.008],
          turn: [0, 0, s * Math.atan2(h - 0.2, w)],
        }
      );
  c.add(block(x1 - x0 + 0.1, 0.05, 0.075, 0.02), color, how, {
    at: [(x0 + x1) / 2, y + h - 0.1, z],
  });
  c.add(block(0.05, h - 0.06, z - BACK, 0.01), "#efe2c4", paint, {
    at: [x0, y, (z + BACK) / 2],
  });
  for (const x of [x0, x1]) {
    c.add(block(0.075, h, 0.075, 0.014), color, how, { at: [x, y, z] });
    c.add(ball(0.05, 10), GILT, brass, { at: [x, y + h + 0.03, z] });
  }
}

function slide(c: Craft, l: Link): void {
  const red = { ...paint, rough: 0.2 };
  const v = { x: 0, y: 0, z: 0 };
  const z = -0.98;
  const low = floorY(l.b.f);
  const pts: [number, number][] = [];
  for (let i = 0; i <= 18; i += 1) {
    linkPoint(l, 0.08 + (i / 18) * 0.84, v);
    pts.push([v.x, v.y]);
  }
  for (let i = 1; i < pts.length; i += 1) {
    const [p, q] = [pts[i - 1], pts[i]];
    c.add(
      block(Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.03, 0.03, 0.6, 0.006),
      "#e9c27c",
      { ...wood, rough: 0.16 },
      {
        at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.02, z],
        turn: [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])],
      }
    );
  }
  const out = (k: number): [number, number][] =>
    pts.map(([x, y], i) => {
      const p = pts[Math.max(0, i - 1)];
      const q = pts[Math.min(pts.length - 1, i + 1)];
      const r = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [x - ((q[1] - p[1]) / r) * k, y + ((q[0] - p[0]) / r) * k];
    });
  const [top, foot] = [out(0.13), out(-0.06)];
  for (const s of [-1, 1]) {
    c.add(plate([...foot, ...[...top].reverse()], 0.03), "#2f7a8a", red, {
      at: [0, 0, z + s * 0.31 - 0.015],
    });
    c.add(
      tube(
        top.map(([x, y]) => [x, y, z + s * 0.31] as const),
        0.034,
        28,
        8
      ),
      "#f0e4c8",
      red
    );
  }
  for (const i of [9, 13])
    for (const s of [-1, 1])
      c.add(rod(0.026, 0.022, pts[i][1] - low, 8), "#d8a94e", brass, {
        at: [pts[i][0], low, z + s * 0.26],
      });
}

export function buildCompanions(house: House): Craft {
  const c = new Craft();
  for (const l of house.links) {
    if (l.kind === "slide") slide(c, l);
    const d = DRESS[l.id];
    if (!d) continue;
    stair(c, l, d);
    const { xb } = ends(l);
    const hole = holesIn(house, l.b.f).find(([, b]) => Math.abs(b - xb) < 0.2);
    if (hole) coaming(c, hole[0] - 0.03, xb + 0.02, l.b.f, d.side);
  }
  return c;
}
