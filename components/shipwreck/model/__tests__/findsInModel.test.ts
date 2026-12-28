import { findsFor, halfBreadthAt } from "@/lib/shipwreck/dive";
import type { DiveFind } from "@/lib/shipwreck/dive/types";
import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { REVENGE_GUNS } from "@/lib/shipwreck/ships/revenge";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { recipeFor } from "../shipModel";
import type { ShipRecipe } from "../titanicRecipe";

/**
 * A find marked `inModel` is one the ship's model already draws (the scene
 * only glints and glows it): it must lie on a recipe element of its kind,
 * within about a metre, in every livery a dive can wear. (The Carpathia's
 * winch and the Olympic's name were once placed where nothing was drawn.)
 */

/** How far off its element a find may lie (m). */
const NEAR_M = 1;

type P = readonly [number, number, number];

/** Distance from p to the box centre c, half sizes h (axis-aligned). */
function toBox(p: P, c: P, h: P): number {
  const d = [0, 1, 2].map((i) => Math.max(0, Math.abs(p[i] - c[i]) - h[i]));
  return Math.hypot(d[0], d[1], d[2]);
}

/** Distance from p to the segment a..b. */
function toSegment(p: P, a: P, b: P): number {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  const t =
    len2 > 0
      ? Math.max(
          0,
          Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / len2)
        )
      : 0;
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
}

const min = (xs: number[]) => (xs.length > 0 ? Math.min(...xs) : Infinity);

/** Distance from p to a tube of radius r along `points` (a water slide). */
function toTube(p: P, points: readonly P[], r: number): number {
  let best = Infinity;
  for (let i = 1; i < points.length; i += 1)
    best = Math.min(best, toSegment(p, points[i - 1], points[i]));
  return Math.max(0, best - r);
}

type Ballroom = NonNullable<ShipRecipe["ballrooms"]>[number];

/**
 * About how far p lies off a glass-domed room (`ballrooms`, buildShip.ts):
 * its drum, `drumH` up from `z` on its plan (a drop shape with `fore` and
 * `aft`), and its dome, `domeH` high from 0.5 m over the drum. Measured as
 * the funnel's is, by how far out of the shape's own surface p lies.
 */
function toDome(p: P, b: Ballroom): number {
  const dx = p[0] - b.x;
  const along = dx >= 0 ? (b.fore ?? b.radius) : (b.aft ?? b.radius);
  const plan = (dx / along) ** 2 + (p[1] / b.radius) ** 2;
  const drumTop = b.z + b.drumH;
  const scale = Math.min(along, b.radius);
  if (p[2] < b.z) return Infinity;
  if (p[2] <= drumTop + 0.5) return Math.abs(Math.sqrt(plan) - 1) * scale;
  const up = (p[2] - drumTop - 0.5) / b.domeH;
  return Math.abs(Math.sqrt(plan + up * up) - 1) * Math.min(scale, b.domeH);
}

/** How far the find at p lies from the nearest element of its kind. */
function nearest(
  look: DiveFind["look"],
  p: P,
  r: ShipRecipe,
  spec: ShipSpec
): number {
  switch (look) {
    case "name":
      // A board's lettering on her side (or her counter), x by z.
      return min(
        r.names
          .filter((n) =>
            n.side === "aft" ? true : (n.side === "port") === p[1] > 0
          )
          .map((n) => {
            const onSide = Math.abs(
              Math.abs(p[1]) - halfBreadthAt(spec, p[0], p[2])
            );
            const inPlane = toBox(
              [p[0], 0, p[2]],
              [n.x, 0, n.z],
              [n.width / 2, 0, n.height / 2]
            );
            return n.side === "aft" ? inPlane : Math.hypot(inPlane, onSide);
          })
      );
    case "anchor":
      return min(
        r.anchors.map((a) =>
          Math.hypot(p[0] - a.p[0], p[1] - a.p[1], p[2] - a.p[2])
        )
      );
    case "propeller":
      // On its disc (hub out to its blades' tips).
      return min(
        r.propellers.map((q) =>
          Math.max(
            0,
            Math.hypot(p[0] - q.hub[0], p[1] - q.hub[1], p[2] - q.hub[2]) -
              q.radius
          )
        )
      );
    case "rudder": {
      const xs = r.rudder.outline.map(([x]) => x);
      const zs = r.rudder.outline.map(([, z]) => z);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const hx = (Math.max(...xs) - Math.min(...xs)) / 2;
      const hz = (Math.max(...zs) - Math.min(...zs)) / 2;
      return min(
        (r.rudder.ys ?? [0]).map((y) =>
          toBox(p, [cx, y, cz], [hx, r.rudder.thickness / 2, hz])
        )
      );
    }
    case "cannon":
      // A gun run out through its port (the Queen Anne's Revenge's).
      return spec.id === "revenge"
        ? min(
            REVENGE_GUNS.map((g) =>
              Math.hypot(p[0] - g.x, Math.abs(p[1]) - g.y, p[2] - g.z)
            )
          )
        : Infinity;
    case "winch":
      return min(
        (r.boxes ?? []).map((b) =>
          toBox(p, b.c, [b.size[0] / 2, b.size[1] / 2, b.size[2] / 2])
        )
      );
    case "mast":
      return min(
        r.masts.map((m) => {
          const lean = Math.tan(m.rake);
          return toSegment(
            p,
            [m.x, 0, m.baseZ],
            [m.x - lean * (m.topZ - m.baseZ), 0, m.topZ]
          );
        })
      );
    case "bell":
      return min(
        (r.bells ?? []).map((b) =>
          Math.max(
            0,
            Math.hypot(p[0] - b.p[0], p[1] - b.p[1], p[2] - b.p[2]) - b.r
          )
        )
      );
    case "rock":
      return r.rock
        ? Math.max(
            0,
            Math.hypot(
              p[0] - r.rock.p[0],
              p[1] - r.rock.p[1],
              p[2] - r.rock.p[2]
            ) - r.rock.r
          )
        : Infinity;
    case "funnel":
      // On a funnel's oval side: raked aft, narrowing to `taper` at its top.
      return min(
        r.funnels.map((f) => {
          if (p[2] < f.baseZ || p[2] > f.topZ) return Infinity;
          const u = (p[2] - f.baseZ) / (f.topZ - f.baseZ);
          const k = 1 - (1 - (f.taper ?? 1)) * u;
          const a = f.semiA * k;
          const b = f.semiB * k;
          const cx = f.x - Math.tan(f.rake) * (p[2] - f.baseZ);
          const n = Math.hypot((p[0] - cx) / a, p[1] / b);
          return Math.abs(n - 1) * Math.min(a, b);
        })
      );
    default:
      // Her own hull (her bow, her pilothouse front): on her plating, or
      // on a house, a block or a box; a cruise ship's water slides and
      // glass domes too (the giants' slides, AquaDome and diving towers).
      return Math.min(
        min((r.slides ?? []).map((t) => toTube(p, t.points, t.r))),
        min((r.ballrooms ?? []).map((b) => toDome(p, b))),
        min(
          (r.boxes ?? []).map((b) =>
            toBox(p, b.c, [b.size[0] / 2, b.size[1] / 2, b.size[2] / 2])
          )
        ),
        Math.abs(Math.abs(p[1]) - halfBreadthAt(spec, p[0], p[2])),
        min(
          r.houses.map((h) =>
            toBox(
              p,
              [
                (h.x0 + h.x1) / 2,
                (h.y0 + h.y1) / 2,
                Math.min(h.z0, h.z1) + h.h / 2,
              ],
              [
                (h.x1 - h.x0) / 2,
                (h.y1 - h.y0) / 2,
                h.h / 2 + Math.abs(h.z1 - h.z0),
              ]
            )
          )
        ),
        min(
          (r.blocks ?? []).map((b) => {
            const z0 = r.deckZ(b.deck, (b.x0 + b.x1) / 2) + (b.dz ?? 0);
            const half = b.halfWidth ?? spec.beam / 2;
            return toBox(
              p,
              [(b.x0 + b.x1) / 2, 0, z0 + b.h / 2],
              [(b.x1 - b.x0) / 2, half, b.h / 2]
            );
          })
        )
      );
  }
}

const cases = SHIP_IDS.flatMap((id) =>
  findsFor(id)
    .filter((f) => f.inModel && f.where.on === "hull")
    .map((f) => [id, f.id, f] as const)
);

describe("finds the model already draws", () => {
  it("covers the finds marked inModel", () => {
    expect(cases.length).toBeGreaterThan(15);
  });

  it.each(cases)("%s %s lies on her model's own", (id, _fid, f) => {
    const spec = getShip(id);
    if (f.where.on !== "hull") throw new Error("hull finds only");
    const p: P = [f.where.x, f.where.y, f.where.z];
    // Every paint a dive can show it in (her own when she has one).
    const liveries = (spec.liveries ?? []).map((l) => l.id);
    const wearing = (liveries.length > 0 ? liveries : [null]).filter(
      (l) => l === null || !f.notInLiveries?.includes(l)
    );
    expect(wearing.length).toBeGreaterThan(0);
    for (const livery of wearing) {
      const off = nearest(f.look, p, recipeFor(spec, livery), spec);
      // The livery rides along so a failure says which paint.
      expect({ livery, near: off <= NEAR_M, off }).toEqual({
        livery,
        near: true,
        off: expect.any(Number),
      });
    }
  });

  it("leaves out the Olympic's name in the paint that has none", () => {
    const olympic = getShip("olympic");
    const name = findsFor("olympic").find((f) => f.id === "name");
    expect(name?.notInLiveries).toEqual(["dazzle-1918"]);
    expect(recipeFor(olympic, "dazzle-1918").names).toEqual([]);
  });
});
