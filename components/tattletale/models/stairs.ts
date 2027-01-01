import { linkOf } from "@/lib/tattletale/house/space";
import type { House, Link } from "@/lib/tattletale/types";
import {
  ball,
  bare,
  block,
  brass,
  Craft,
  curvy,
  felt,
  paint,
  plate,
  rod,
  tube,
  wood,
} from "../craft/mesh";
import { BACK, floorY, linkPoint, STOREY, TALL } from "../engine/layout";

/**
 * Stairs, as a joiner would make them: treads let into a cut string, two
 * spindles to a step, and one rail that goes from the post at the bottom into
 * the post at the top, where the balustrade round the hole begins.
 */

const PI = Math.PI;
const TRIM = "#efe2c4";
const WIDE = 0.84;
/** The side of a stair you see. It is the edge of the hole, too. */
const Z_SIDE = -0.47;
const RAIL = 0.72;
const POST = 0.86;

/** From the first step to the last. */
const ends = (l: Link): { xa: number; xb: number; y0: number; y1: number } => ({
  xa: l.a.x + (l.b.x - l.a.x) * 0.1,
  xb: l.a.x + (l.b.x - l.a.x) * 0.9,
  y0: floorY(l.a.f),
  y1: floorY(l.b.f),
});

/** Holes in the floor of a storey, as [x0, x1]. */
export function holesIn(house: House, f: number): [number, number][] {
  const out: [number, number][] = [];
  for (const l of house.links) {
    const at = (k: number) => l.a.x + (l.b.x - l.a.x) * k;
    if (l.kind === "secret") continue;
    if (l.kind === "slide" && l.a.f === f) out.push([at(0) - 0.2, at(0.4)]);
    else if (l.kind !== "slide" && l.b.f === f)
      out.push([at(0.3), at(0.9) + 0.05]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

function post(c: Craft, x: number, y: number, z: number, color: string): void {
  c.add(block(0.085, POST - 0.1, 0.085, 0.012), color, wood, { at: [x, y, z] });
  c.add(block(0.115, 0.03, 0.115, 0.01), color, wood, {
    at: [x, y + POST - 0.1, z],
  });
  c.add(ball(0.055, 12), color, wood, { at: [x, y + POST - 0.025, z] });
}

const spindle = (c: Craft, x: number, y: number, z: number, h: number) =>
  void c.add(
    curvy(
      [
        [0.012, 0],
        [0.012, h * 0.24],
        [0.019, h * 0.34],
        [0.01, h * 0.62],
        [0.012, h],
      ],
      7,
      6
    ),
    TRIM,
    paint,
    { at: [x, y, z] }
  );

interface Dress {
  color: string;
  runner?: string;
  /** What it is boxed in with underneath, if it is. */
  boards?: string;
  groove?: string;
  /** An opening in the boards, up to that high. */
  nook?: readonly [x0: number, x1: number, high: number];
}

function stair(c: Craft, l: Link, d: Dress): void {
  const { xa, xb, y0, y1 } = ends(l);
  const n = 12;
  const dx = (xb - xa) / n;
  const dy = STOREY / n;
  const z = Z_SIDE - WIDE / 2;
  for (let i = 0; i < n; i += 1) {
    const x = xa + dx * (i + 0.5);
    const y = y0 + dy * (i + 1);
    c.add(block(Math.abs(dx) + 0.05, 0.04, WIDE + 0.05, 0.016), d.color, wood, {
      at: [x - Math.sign(dx) * 0.012, y - 0.04, z + 0.02],
    });
    c.add(block(0.02, dy, WIDE - 0.03, 0.003), TRIM, paint, {
      at: [xa + dx * i + Math.sign(dx) * 0.012, y - dy, z],
    });
    if (d.runner)
      c.add(
        block(Math.abs(dx) + 0.06, 0.012, WIDE * 0.56, 0.005),
        d.runner,
        felt,
        {
          at: [x - Math.sign(dx) * 0.012, y - 0.004, z],
        }
      );
  }
  // The string, cut to the steps.
  const cut: [number, number][] = [[xa, y0]];
  for (let i = 0; i < n; i += 1) {
    cut.push([xa + dx * i, y0 + dy * (i + 1) - 0.036]);
    cut.push([xa + dx * (i + 1), y0 + dy * (i + 1) - 0.036]);
  }
  const drop = 0.27;
  const run = (drop / STOREY) * (xb - xa);
  cut.push([xb, y1 - drop], [xa + run, y0]);
  c.add(plate(cut, 0.035), TRIM, paint, { at: [0, 0, Z_SIDE - 0.035] });
  // A bead along the bottom of it.
  const slope = Math.atan2(y1 - y0, xb - xa);
  c.add(
    block(Math.hypot(xb - xa - run, STOREY - drop), 0.035, 0.03, 0.01),
    d.color,
    wood,
    {
      at: [(xa + run + xb) / 2, (y0 + y1 - drop) / 2 - 0.02, Z_SIDE],
      turn: [0, 0, slope],
    }
  );
  if (d.boards) boxed(c, l, d, run, drop);
  // Spindles, two to a step, and the rail over them.
  const zz = Z_SIDE - 0.03;
  for (let i = 0; i < n * 2 - 1; i += 1) {
    const k = (i + 0.75) / (n * 2);
    const top = y0 + k * STOREY + RAIL;
    const from = y0 + dy * (Math.floor(i / 2) + 1);
    spindle(c, xa + (xb - xa) * k, from, zz, top - from);
  }
  c.add(
    tube(
      [
        [xa - Math.sign(dx) * 0.05, y0 + RAIL - 0.06, zz],
        [xa + dx, y0 + dy + RAIL + 0.01, zz],
        [xb - dx, y1 - dy + RAIL + 0.01, zz],
        [xb, y1 + RAIL, zz],
      ],
      0.032,
      12,
      8
    ),
    d.color,
    wood
  );
  post(c, xa - Math.sign(dx) * 0.05, y0, zz, d.color);
}

/** Boarded in below: somewhere for brooms, and for whoever fits. */
function boxed(c: Craft, l: Link, d: Dress, run: number, drop: number): void {
  const { xa, xb, y0 } = ends(l);
  const k = (STOREY - drop) / (xb - xa - run);
  /** How high it is there, up to the string or the ceiling. */
  const high = (x: number) => Math.min(TALL, (x - xa - run) * k - 0.01);
  const end = xb + 0.16;
  const at = xa + run + TALL / k;
  const shape: [number, number][] = [[xa + run, y0]];
  if (d.nook) {
    const [a, b, h] = d.nook;
    shape.push([a, y0], [a, y0 + h], [b, y0 + h], [b, y0]);
  }
  shape.push([end, y0], [end, y0 + TALL], [at, y0 + TALL]);
  const z = Z_SIDE - 0.05;
  c.add(plate(shape, 0.02), d.boards!, paint, { at: [0, 0, z] });
  // Its far end, back to the wall.
  c.add(block(0.04, TALL, z - BACK, 0.006), d.boards!, paint, {
    at: [end - 0.02, y0, (z + BACK) / 2 + 0.01],
  });
  c.add(block(0.07, TALL, 0.07, 0.014), d.boards!, paint, {
    at: [end - 0.01, y0, z + 0.01],
  });
  const inNook = (x: number) =>
    d.nook && x > d.nook[0] - 0.05 && x < d.nook[1] + 0.05;
  // Tongue and groove.
  for (let x = xa + run + 0.16; x < end - 0.05; x += 0.15) {
    const from = inNook(x) ? d.nook![2] + 0.06 : 0.12;
    const h = high(x) - from;
    if (h > 0.05)
      c.add(block(0.012, h, 0.01, 0.004), d.groove!, paint, {
        at: [x, y0 + from, z + 0.022],
      });
  }
  const skirt = (a: number, b: number) =>
    c.add(block(b - a, 0.12, 0.03, 0.01), d.boards!, paint, {
      at: [(a + b) / 2, y0, z + 0.026],
    });
  const foot = xa + run + 0.08;
  if (d.nook) {
    const [a, b, h] = d.nook;
    skirt(foot, a - 0.05);
    skirt(b + 0.05, end);
    for (const x of [a - 0.025, b + 0.025])
      c.add(block(0.06, h + 0.06, 0.04, 0.012), d.color, wood, {
        at: [x, y0, z + 0.03],
      });
    c.add(block(b - a + 0.16, 0.065, 0.05, 0.014), d.color, wood, {
      at: [(a + b) / 2, y0 + h, z + 0.032],
    });
  } else skirt(foot, end);
}

/** As steep as a ladder, with flat treads and a rope to hold. */
function steps(c: Craft, l: Link, color: string): void {
  const { xa, xb, y0, y1 } = ends(l);
  const n = 10;
  const wide = 0.56;
  const z = Z_SIDE - 0.08 - wide / 2;
  const long = Math.hypot(xb - xa, STOREY) + 0.16;
  const slope = Math.atan2(STOREY, xb - xa);
  for (const s of [-1, 1])
    c.add(
      // Turned about its middle, as it stands on y 0.
      block(long, 0.11, 0.04, 0.014).translate(0, -0.055, 0),
      color,
      wood,
      {
        at: [(xa + xb) / 2, (y0 + y1) / 2 - 0.03, z + (s * wide) / 2],
        turn: [0, 0, slope],
      }
    );
  // Let right through, and pegged on your side.
  for (let i = 1; i <= n; i += 1) {
    const k = (i - 0.3) / n;
    const at = [xa + (xb - xa) * k, y0 + k * STOREY - 0.035] as const;
    c.add(block(0.25, 0.04, wide + 0.13, 0.012), "#c08a54", wood, {
      at: [at[0] - 0.02, at[1], z],
    });
  }
  c.add(
    tube(
      [
        [xa - 0.1, y0 + 1.0, z + wide / 2 + 0.07],
        [xa + (xb - xa) * 0.4, y0 + 1.74, z + wide / 2 + 0.09],
        [xb - 0.06, y1 + 0.5, z + wide / 2 + 0.07],
      ],
      0.017,
      14,
      7
    ),
    "#e2cfa0",
    felt
  );
}

/** Round the hole that a stair comes up through. */
function balustrade(
  c: Craft,
  x0: number,
  x1: number,
  f: number,
  color: string
) {
  const y = floorY(f);
  const z = Z_SIDE - 0.03 + 0.06;
  const n = Math.max(2, Math.round((x1 - x0) / 0.125));
  for (let i = 1; i < n; i += 1)
    spindle(c, x0 + ((x1 - x0) * i) / n, y + 0.05, z, RAIL - 0.07);
  for (const [up, h, d] of [
    [0.02, 0.035, 0.05],
    [RAIL - 0.02, 0.045, 0.075],
  ])
    c.add(block(x1 - x0, h, d, 0.014), color, wood, {
      at: [(x0 + x1) / 2, y + up, z],
    });
  // And back to the wall at the low end.
  for (let i = 1; i < 7; i += 1)
    spindle(c, x0, y + 0.05, z + ((BACK - z) * i) / 7, RAIL - 0.07);
  c.add(block(0.075, 0.045, z - BACK, 0.014), color, wood, {
    at: [x0, y + RAIL - 0.02, (z + BACK) / 2],
  });
  post(c, x0, y, z, color);
  post(c, x1, y, z, color);
}

function slide(c: Craft, l: Link): void {
  const red = { ...paint, rough: 0.24 };
  const v = { x: 0, y: 0, z: 0 };
  const z = -0.98;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 18; i += 1) {
    linkPoint(l, 0.08 + (i / 18) * 0.84, v);
    pts.push([v.x, v.y]);
  }
  for (let i = 1; i < pts.length; i += 1) {
    const [p, q] = [pts[i - 1], pts[i]];
    c.add(
      block(Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.03, 0.03, 0.62, 0.006),
      "#f0b53a",
      red,
      {
        at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.02, z],
        turn: [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])],
      }
    );
  }
  // Its sides, square to the way it runs, with a rolled edge.
  const out = (k: number): [number, number][] =>
    pts.map(([x, y], i) => {
      const [p, q] = [
        pts[Math.max(0, i - 1)],
        pts[Math.min(pts.length - 1, i + 1)],
      ];
      const r = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [x - ((q[1] - p[1]) / r) * k, y + ((q[0] - p[0]) / r) * k];
    });
  const [top, low] = [out(0.13), out(-0.07)];
  for (const s of [-1, 1]) {
    c.add(plate([...low, ...[...top].reverse()], 0.03), "#c9382c", red, {
      at: [0, 0, z + s * 0.32 - 0.015],
    });
    c.add(
      tube(
        top.map(([x, y]) => [x, y, z + s * 0.32] as const),
        0.036,
        28,
        8
      ),
      "#dd4a38",
      red
    );
  }
  for (const i of [7, 12])
    for (const s of [-1, 1]) {
      c.add(rod(0.03, 0.024, pts[i][1], 8), "#c9382c", red, {
        at: [pts[i][0], 0, z + s * 0.27],
      });
      c.add(rod(0.05, 0.045, 0.03, 10), "#cfa14e", brass, {
        at: [pts[i][0], 0, z + s * 0.27],
      });
    }
}

const DARK = "#70402a";

export function buildStairs(house: House): Craft {
  const c = new Craft();
  stair(c, linkOf(house, "main"), {
    color: DARK,
    runner: "#9c332c",
    boards: "#cdb584",
    groove: "#8f7546",
    nook: [10.53, 11.2, 1.5],
  });
  stair(c, linkOf(house, "back"), { color: "#9a6238" });
  stair(c, linkOf(house, "up"), {
    color: DARK,
    runner: "#2f5878",
    boards: "#b99f92",
    groove: "#7c6158",
  });
  steps(c, linkOf(house, "loft"), "#8f5c36");
  for (const l of house.links) {
    if (l.kind === "stairs" || l.kind === "steps")
      balustrade(
        c,
        l.a.x + (l.b.x - l.a.x) * 0.3 - 0.03,
        ends(l).xb,
        l.b.f,
        l.id === "back" ? "#9a6238" : DARK
      );
    if (l.kind === "slide") slide(c, l);
  }
  // Felt under the last of the ladder, so that it doesn't knock.
  c.add(block(0.3, 0.02, 0.6, 0.006), "#8d6a4a", bare, {
    at: [13.56, floorY(1), Z_SIDE - 0.36],
    turn: [0, PI, 0],
  });
  return c;
}
