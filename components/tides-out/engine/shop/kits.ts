import type { BufferGeometry } from "three";
import type { ExhaustId, KitId } from "@/lib/tides-out/custom";
import {
  beam,
  crease,
  drum,
  lathe,
  limb,
  sheet,
  type At,
  type Sculpt,
} from "../models/kit";
import { glowing, PAINT, part, slab, solid } from "../parts/finish";
import type { Fit } from "./fit";

/**
 * Body kits and exhausts, each made to measure for the car it goes on
 * (`Fit`). In the car's own space: +x forwards, the ground at 0 with the ride
 * height as it came.
 */
export interface Fitted {
  body: BufferGeometry;
  glow?: BufferGeometry;
}
/** Where flames come out, and which way up a pipe points. */
export interface Outlet {
  at: At;
  isUp?: boolean;
}

const { carbon: CARBON, chrome: CHROME, main: MAIN, trim: TRIM } = PAINT;
const DARK = 0x17191c;
const finish = {
  isShop: true,
  cell: 0.3,
  grain: 0,
  shade: [0.42, 0.4, 0.42] as At,
};
const made = (build: (s: Sculpt) => void) => part(build, finish);
const both = (build: (side: 1 | -1) => void) => {
  build(1);
  build(-1);
};
/** Smooths out the odd bolt head or bumper end. */
const ironed = (list: number[]): number[] => {
  let now = list;
  for (let k = 0; k < 3; k += 1)
    now = now.map(
      (v, i) =>
        (now[Math.max(0, i - 1)] +
          2 * v +
          now[Math.min(now.length - 1, i + 1)]) /
        4
    );
  return now;
};

/** A blade lying along a line of edge points, `out` further than it. */
function blade(
  edge: readonly (readonly [number, number])[],
  outer: readonly (readonly [number, number])[],
  y: number,
  thick: number
): BufferGeometry {
  const n = edge.length;
  const at: At[] = [];
  for (const [list, h] of [
    [edge, 0],
    [outer, 0],
    [outer, thick],
    [edge, thick],
  ] as const)
    for (const [x, z] of list) at.push([x, y + h, z]);
  const faces: number[][] = [];
  for (let r = 0; r < 4; r += 1)
    for (let i = 0; i < n - 1; i += 1) {
      const q = ((r + 1) % 4) * n;
      faces.push([r * n + i, q + i, q + i + 1, r * n + i + 1]);
    }
  faces.push([0, 3 * n, 2 * n, n], [n - 1, 2 * n - 1, 3 * n - 1, 4 * n - 1]);
  // Whichever way round the edge was given.
  let volume = 0;
  for (const c of faces)
    for (let i = 1; i < c.length - 1; i += 1) {
      const [a, b, d] = [at[c[0]], at[c[i]], at[c[i + 1]]];
      volume +=
        a[0] * (b[1] * d[2] - b[2] * d[1]) -
        a[1] * (b[0] * d[2] - b[2] * d[0]) +
        a[2] * (b[0] * d[1] - b[1] * d[0]);
    }
  if (volume < 0) for (const c of faces) c.reverse();
  return crease(solid(at, faces), 0.5);
}

/** The end of her down low: how wide it is, and its line from side to side. */
function ending(f: Fit, way: 1 | -1) {
  const y0 = Math.max(0.5, f.sill - 0.2);
  const xOf = (z: number) => f.end(way, z, y0, y0 + 1.3) * way;
  // Not a chain or a flag hanging off her: where most of her ends.
  const far = [-1.1, -0.7, -0.35, 0, 0.35, 0.7, 1.1]
    .map(xOf)
    .sort((a, b) => b - a)[2];
  // Cars narrow at the ends: only as wide as there is something there.
  let half = 1;
  while (half < f.half && xOf(half + 0.25) > far - 1.5) half += 0.25;
  const n = 14;
  const zs = Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * 2 * half);
  const xs = ironed(
    zs.map((z) =>
      Math.max(far - 1.6, Math.min(far + 0.2, (xOf(z) + xOf(-z)) / 2))
    )
  );
  // The lowest of her just there.
  let low = 9;
  for (const o of [0.3, 0.6, 0.9])
    for (const z of [-0.8, 0, 0.8]) {
      const y = f.under((far - o) * way, z);
      if (y < low) low = y;
    }
  return {
    zs,
    xs,
    half,
    far,
    y: Math.max(0.55, Math.min(low, f.sill + 1.4)),
  };
}

/** Holds up what would hang in the air (saucers and rockets taper away
 *  underneath): a bracket from `at` to the nearest of her above it. */
function hang(s: Sculpt, f: Fit, [x, y, z]: At, thick = 0.14): void {
  let best: At | null = null;
  let least = Infinity;
  for (let dx = 0; dx <= 3.4; dx += 0.25)
    for (const k of [1, 0.75, 0.5, 0.25]) {
      const under = f.under(x + dx, z * k);
      if (under > 12) continue;
      const far = Math.hypot(dx, under - y, z * (1 - k));
      if (far < least) [least, best] = [far, [x + dx, under + 0.2, z * k]];
    }
  if (best && least > 0.3 && best[1] > y)
    s.strut([x, y, z], best, thick, thick, DARK);
}

function splitter(f: Fit): Fitted {
  const { zs, xs, half, far, y } = ending(f, 1);
  return {
    body: made((s) => {
      // Built facing +x, z from left to right.
      const inner = zs.map((z, i) => [xs[i] - 1.1, z] as const);
      const outer = zs.map(
        (z, i) => [xs[i] + 0.62, z * (1 + 0.16 / half)] as const
      );
      s.add(blade(inner, outer, y - 0.16, 0.16), CARBON);
      s.add(
        blade(
          outer,
          outer.map(([x, z]) => [x + 0.07, z] as const),
          y - 0.17,
          0.18
        ),
        TRIM
      );
      both((side) => {
        // A winglet at each end, and a stay to the bumper.
        const zz = side * (half + 0.12);
        s.add(
          crease(
            slab(
              [
                [-1.1, 0],
                [0.5, 0],
                [0.35, 0.34],
                [-0.9, 0.85],
              ],
              0.12,
              0.03
            ),
            0.5
          ),
          CARBON,
          [xs[0], y - 0.08, zz]
        );
        s.strut(
          [far + 0.42, y, side * half * 0.36],
          [far - 0.12, y + 0.95, side * half * 0.36],
          0.07,
          0.07,
          CHROME
        );
      });
    }),
  };
}

function skirts(f: Fit): Fitted {
  const x0 = f.rear + f.rearR * 1.18;
  const x1 = f.front - f.frontR * 1.18;
  const y = Math.max(0.55, f.sill);
  const n = 12;
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  const zs = ironed(xs.map((x) => Math.max(1, f.side(x, y, y + 0.9))));
  return {
    body: made((s) => {
      both((side) =>
        s.within(
          [0, 0, 0],
          [0, 0, 0],
          () => {
            // Wider at the back, with a kick up in front of the wheel.
            const inner = xs.map((x, i) => [x, zs[i] - 0.4] as const);
            const outer = xs.map(
              (x, i) => [x, zs[i] + 0.2 + 0.24 * (1 - i / n)] as const
            );
            s.add(blade(outer, inner, y - 0.12, 0.17), CARBON);
            s.add(
              crease(
                slab(
                  [
                    [0, 0],
                    [1.5, 0],
                    [0.35, 0.72],
                    [0, 0.78],
                  ],
                  0.12,
                  0.03
                ),
                0.5
              ),
              CARBON,
              [x0, y - 0.05, zs[0] + 0.36]
            );
            s.add(
              blade(
                outer.map(([x, z]) => [x, z + 0.05] as const),
                outer,
                y - 0.125,
                0.18
              ),
              TRIM
            );
          },
          [1, 1, side]
        )
      );
    }),
  };
}

function diffuser(f: Fit): Fitted {
  const { half, far, y } = ending(f, -1);
  const w = Math.min(half, 2.4);
  const x = -far;
  const low = Math.max(0.32, y - 0.6);
  // Tails sweep up at the very end, and it goes up with them.
  const tail = Math.min(...[-0.8, 0, 0.8].map((z) => f.under(x + 0.2, z)));
  const top = Math.max(y, Math.min(tail, y + 1.1));
  return {
    body: made((s) => {
      // A ramp up from under her, so that from behind you look into it.
      s.add(
        sheet(
          (u, v) => [
            x + 0.75 - 0.95 * v,
            low + (top + 0.16 - low) * v,
            (u - 0.5) * 2 * w,
          ],
          2,
          2,
          { thick: -0.1, angle: 0.4 }
        ),
        CARBON
      );
      s.add(beam(0.2, 0.1, w * 2 + 0.1), TRIM, [x - 0.24, top + 0.14, 0]);
      for (let i = 0; i < 6; i += 1)
        s.add(
          crease(
            slab(
              [
                [0.85, low - 0.06],
                [0.1, low - 0.1],
                [-0.42, low + 0.06],
                [-0.46, top - 0.02],
                [-0.2, top + 0.1],
              ],
              i === 0 || i === 5 ? 0.13 : 0.07,
              0.02
            ),
            0.5
          ),
          i === 0 || i === 5 ? TRIM : CARBON,
          [x, 0, (i / 5 - 0.5) * 2 * w]
        );
      both((side) => hang(s, f, [x + 0.1, top + 0.1, side * w * 0.55]));
    }),
    // The rain light, in the middle of it.
    glow: glowing((s) =>
      s.add(beam(0.08, 0.2, 0.46), 0xff2a1c, [x - 0.3, top - 0.18, 0])
    ),
  };
}

/** Bolted on, over the edge of whatever wheels she has. */
function arches(f: Fit, big: number, wide: number): Fitted {
  return {
    body: made((s) => {
      for (const w of f.spec.wheels) {
        const side = Math.sign(w.z) || 1;
        const r = w.r * Math.min(big, 1.5) * 1.1;
        const out = Math.abs(w.z) + (w.w * wide) / 2 + 0.16;
        const body = f.side(w.x, w.r, w.r * 1.9);
        const inn = Math.min(
          out - 0.55,
          Math.max(Math.min(body, out) - 0.2, Math.abs(w.z) - w.w * 0.5 - 0.25)
        );
        const turn = (u: number) => -0.16 + u * (Math.PI + 0.32);
        s.within(
          [w.x, w.r, 0],
          [0, 0, 0],
          () => {
            s.add(
              sheet(
                (u, v) => {
                  const a = turn(1 - u);
                  const k = r + 0.2 + 0.12 * Math.sin(v * Math.PI) - 0.1 * v;
                  return [
                    Math.cos(a) * k,
                    Math.sin(a) * k,
                    inn + (out - inn) * v,
                  ];
                },
                16,
                4,
                { thick: 0.13, angle: 0.9 }
              ),
              MAIN
            );
            s.add(
              sheet(
                (u, v) => {
                  const a = turn(1 - u);
                  const k = r + 0.08 + 0.18 * v;
                  return [Math.cos(a) * k, Math.sin(a) * k, out + 0.02];
                },
                16,
                1,
                { thick: 0.07, angle: 0.9 }
              ),
              TRIM
            );
            for (let i = 0; i < 7; i += 1) {
              const a = turn((i + 0.5) / 7);
              const k = r + 0.36;
              s.within(
                [Math.cos(a) * k, Math.sin(a) * k, inn + (out - inn) * 0.35],
                [0, 0, a - Math.PI / 2],
                () => s.add(drum(0.075, 0.06, 0.1, 6), CHROME)
              );
            }
          },
          [1, 1, side]
        );
      }
    }),
  };
}

function scoop(f: Fit): Fitted {
  const { x, y, tilt } = f.bonnet;
  return {
    body: made((s) =>
      s.within([x, y - 0.06, 0], [0, 0, tilt], () => {
        // Its mouth is up at the front, and it dies away behind.
        s.add(
          sheet(
            (u, v) => {
              const a = Math.PI * (1 - u);
              const k = 1 - v;
              const h = 0.72 * Math.max(0, k) ** 0.8;
              const w = 0.92 - 0.25 * v;
              const c = Math.cos(a);
              return [
                0.95 - 2.5 * v,
                Math.max(0, Math.sin(a)) ** 0.5 * h,
                -Math.sign(c) * Math.abs(c) ** 0.4 * w,
              ];
            },
            16,
            6,
            { thick: 0.1, angle: 0.7 }
          ),
          MAIN
        );
        s.add(beam(0.1, 0.62, 1.66), 0x08090a, [0.55, 0.28, 0]);
        for (const h of [0.2, 0.42])
          s.add(beam(0.06, 0.05, 1.56), CHROME, [0.7, h, 0]);
      })
    ),
  };
}

/** The top of an engine too big to shut the bonnet on. */
function blower(f: Fit): Fitted {
  const { x, y, tilt } = f.bonnet;
  return {
    body: made((s) =>
      s.within([x, y - 0.1, 0], [0, 0, tilt * 0.5], () => {
        s.add(beam(2, 0.35, 1.5, { worn: 0.1 }), DARK, [0, 0.12, 0]);
        s.add(beam(1.7, 0.62, 1.05, { worn: 0.3 }), CHROME, [0, 0.55, 0]);
        for (let i = 0; i < 7; i += 1)
          s.add(beam(0.08, 0.66, 1.14, { worn: 0.3 }), CHROME, [
            -0.66 + i * 0.22,
            0.55,
            0,
          ]);
        // The belt that drives it.
        s.add(
          drum(0.36, 0.36, 0.26, 18).rotateZ(Math.PI / 2),
          CHROME,
          [1.02, 0.62, 0]
        );
        s.add(
          drum(0.41, 0.41, 0.17, 18).rotateZ(Math.PI / 2),
          DARK,
          [1.02, 0.62, 0]
        );
        // The hat: three open mouths.
        s.add(
          sheet(
            (u, v) => {
              const a = Math.PI * (1 - u);
              const c = Math.cos(a);
              return [
                0.75 - 1.6 * v,
                Math.max(0, Math.sin(a)) ** 0.55 * (0.62 - 0.4 * v),
                -Math.sign(c) * Math.abs(c) ** 0.4 * (0.78 - 0.2 * v),
              ];
            },
            16,
            5,
            { thick: 0.1, angle: 0.7 }
          ),
          MAIN,
          [0, 0.95, 0]
        );
        s.add(beam(0.08, 0.5, 1.4), 0x08090a, [0.5, 1.18, 0]);
        for (const z of [-0.45, 0, 0.45])
          s.add(drum(0.17, 0.17, 0.06, 14).rotateZ(Math.PI / 2), 0xd8261c, [
            0.58,
            1.18,
            z,
          ]);
        // Four fat pipes a side.
        both((side) => {
          for (let i = 0; i < 4; i += 1)
            s.add(
              limb(
                [
                  [0.55 - i * 0.36, 0.15, side * 0.55],
                  [0.5 - i * 0.36, 0.35, side * 0.98],
                  [0.36 - i * 0.36, 0.62, side * 1.12],
                ],
                0.11,
                6,
                7
              ),
              CHROME
            );
        });
      })
    ),
  };
}

export const RACK_TALL = 0.62;
/** A flat rack, with four big lamps along the front of it. */
function rack(f: Fit): Fitted {
  const [rx, y, z] = f.spec.roof;
  // Not out past her nose.
  const x = Math.min(rx, f.long[1] - 1.9);
  const long = 1.5;
  const half = Math.min(1.7, Math.max(1.2, f.half - 0.7));
  const lamps = [-0.75, -0.25, 0.25, 0.75].map((k) => k * half * 1.12);
  return {
    body: made((s) =>
      s.within([x, y, z], [0, 0, 0], () => {
        const top = RACK_TALL - 0.1;
        // Down to whatever there is of her to stand on.
        const leg = (px: number, side: number) => {
          for (let k = 1; k > 0; k -= 0.2) {
            const h = f.over(x + px, z + side * half * k) - y;
            // Never on a fin or a wheel down by the ground.
            if (h < -4.5 || h > 0.3 || y + h < 1.4) continue;
            s.strut(
              [px, h - 0.15, side * half * k],
              [px, top, side * half],
              0.13,
              0.13,
              DARK
            );
            return;
          }
        };
        for (const px of [-long * 0.75, long * 0.75])
          both((side) => leg(px, side));
        both((side) =>
          s.strut(
            [-long, top, side * half],
            [long, top, side * half],
            0.14,
            0.14,
            DARK
          )
        );
        for (let i = 0; i < 6; i += 1)
          s.strut(
            [-long + (i * long) / 2.5, top, -half],
            [-long + (i * long) / 2.5, top, half],
            0.1,
            0.14,
            DARK
          );
        for (const lz of lamps) {
          s.within([long + 0.12, top + 0.3, lz], [0, 0, -Math.PI / 2], () =>
            s.add(
              lathe(
                [
                  [0.12, -0.24],
                  [0.3, -0.12],
                  [0.36, 0.08],
                  [0.36, 0.16],
                  [0.3, 0.16],
                  [0.3, 0.1],
                ],
                16,
                0.6
              ),
              CHROME
            )
          );
        }
      })
    ),
    glow: glowing((s) => {
      for (const lz of lamps)
        s.add(drum(0.31, 0.31, 0.05, 16).rotateZ(Math.PI / 2), 0xfff6d8, [
          x + long + 0.24,
          y + RACK_TALL + 0.2,
          z + lz,
        ]);
    }),
  };
}

export function buildKit(
  id: Exclude<KitId, "hydraulics">,
  f: Fit,
  big: number,
  wide: number
): Fitted {
  if (id === "arches") return arches(f, big, wide);
  return { splitter, skirts, diffuser, scoop, blower, rack }[id](f);
}

/** What holds a lifted car up off its wheels: axles, coils and dampers. */
export function buildLift(f: Fit, lift: number): Fitted {
  return {
    body: made((s) => {
      for (const w of f.spec.wheels) {
        const side = Math.sign(w.z) || 1;
        const hub: At = [w.x, w.r - lift, w.z - side * w.w * 0.45];
        s.strut(hub, [w.x, w.r - lift + 0.1, 0], 0.3, 0.3, DARK);
        const z = w.z - side * (w.w * 0.5 + 0.45);
        const high = w.r + 0.9;
        const low = w.r - lift + 0.1;
        s.strut([w.x, low, z], [w.x, high, z], 0.18, 0.18, CHROME);
        const turns = 5;
        const coil: At[] = Array.from({ length: turns * 6 + 1 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return [
            w.x + Math.cos(a) * 0.32,
            low + ((high - low) * i) / (turns * 6),
            z + Math.sin(a) * 0.32,
          ];
        });
        s.add(limb(coil, 0.075, turns * 9, 5), TRIM);
      }
    }),
  };
}

/** A tip: polished outside, black inside. */
function tip(s: Sculpt, at: At, r: number, long = 0.8): void {
  s.within(at, [0, 0, Math.PI / 2], () => {
    s.add(
      lathe(
        [
          [r * 0.8, -long],
          [r * 0.86, -0.3],
          [r, -0.12],
          [r, 0],
          [r * 0.84, 0.02],
          [r * 0.8, -0.1],
        ],
        18,
        0.6
      ),
      CHROME
    );
    s.add(drum(r * 0.82, r * 0.82, 0.04, 14), 0x070808, [0, -0.12, 0]);
  });
}

export function buildExhaust(
  id: Exclude<ExhaustId, "none">,
  f: Fit
): Fitted & { outlets: Outlet[] } {
  const outlets: Outlet[] = [];
  if (id === "side") {
    const x0 = f.rear + f.rearR * 1.22;
    const x1 = f.front - f.frontR * 1.25;
    const y = Math.max(0.75, f.sill + 0.1);
    const z = Math.max(f.side((x0 + x1) / 2, y, y + 0.8), f.half * 0.75) + 0.22;
    const body = made((s) =>
      both((side) => {
        // Four headers come out of her flank and into one fat pipe.
        for (let i = 0; i < 4; i += 1)
          s.add(
            limb(
              [
                [x1 - 0.1 - i * 0.42, y + 0.85, side * (z - 0.55)],
                [x1 - 0.2 - i * 0.42, y + 0.75, side * z],
                [x1 - 0.75 - i * 0.42, y + 0.12, side * (z + 0.04)],
              ],
              0.12,
              8,
              7
            ),
            CHROME
          );
        s.within([0, y, side * (z + 0.04)], [0, 0, Math.PI / 2], () =>
          s.add(
            lathe(
              [
                [0.1, -x1 + 0.4],
                [0.24, -x1 + 0.7],
                [0.24, -x0 - 0.2],
                [0.19, -x0],
                [0.15, -x0],
              ],
              14,
              0.6
            ),
            CHROME
          )
        );
        const long = Math.max(0.6, x1 - x0 - 1.9);
        s.add(beam(long, 0.32, 0.1, { worn: 0.3 }), DARK, [
          (x0 + x1) / 2 - 0.35,
          y,
          side * (z + 0.26),
        ]);
        outlets.push({ at: [x0 - 0.05, y, side * (z + 0.04)] });
      })
    );
    return { body, outlets };
  }
  if (id === "stacks") {
    const [bx, by] = f.spec.back;
    const x = Math.min(f.spec.seat.at[0] - 1.6, bx + 0.9);
    const z = Math.min(f.half - 0.2, 2.2);
    const foot = Math.max(1, Math.min(f.over(x, z) || by, by) - 0.4);
    const top = Math.max(by, f.spec.seat.at[1]) + 3.6;
    const body = made((s) =>
      both((side) => {
        s.within([x, 0, side * z], [0, 0, 0], () => {
          s.add(
            lathe(
              [
                [0.2, foot],
                [0.2, foot + 0.5],
                [0.32, foot + 0.6],
                [0.32, top - 1.7],
                [0.21, top - 1.55],
                [0.21, top - 0.5],
              ],
              16,
              0.6
            ),
            CHROME
          );
          s.add(
            limb(
              [
                [0, top - 0.55, 0],
                [-0.03, top - 0.2, 0],
                [-0.35, top + 0.12, 0],
              ],
              [0.22, 0.25],
              6,
              12
            ),
            CHROME
          );
          s.add(
            drum(0.2, 0.2, 0.03, 12),
            0x070808,
            [-0.36, top + 0.125, 0],
            1,
            [0, 0, 0.85]
          );
          for (let i = 0; i < 4; i += 1)
            s.add(
              beam(0.06, 0.62, 0.12),
              DARK,
              [0.31, foot + 1 + i * 0.001, 0],
              1,
              [0, (i - 1.5) * 0.4, 0]
            );
        });
        outlets.push({ at: [x - 0.35, top + 0.15, side * z], isUp: true });
      })
    );
    return { body, outlets };
  }
  const { far, y, half } = ending(f, -1);
  const w = Math.min(half, 2.3);
  const spots: [z: number, r: number][] =
    id === "twin"
      ? [
          [-w * 0.68, 0.3],
          [w * 0.68, 0.3],
        ]
      : id === "quad"
        ? [
            [-w * 0.78, 0.25],
            [-w * 0.5, 0.25],
            [w * 0.5, 0.25],
            [w * 0.78, 0.25],
          ]
        : [[w * 0.55, 0.56]];
  const body = made((s) => {
    for (const [z, r] of spots) {
      // Out just past whatever is there.
      const x = Math.min(f.end(-1, z, y, y + 1), -far + 0.5) - 0.3;
      const h = y + 0.12 + r;
      tip(s, [x, h, z], r, 1.5);
      hang(s, f, [x + 1.35, h, z], r * 0.8);
      outlets.push({ at: [x, h, z] });
    }
  });
  return { body, outlets };
}
