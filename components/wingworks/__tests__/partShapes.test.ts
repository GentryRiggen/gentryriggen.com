import { Box3 } from "three";
import { PARTS, PART_IDS } from "@/lib/wingworks/parts/catalog";
import type { PartId } from "@/lib/wingworks/parts/types";
import {
  BALLOON_RING_Y,
  CANOPY_HEIGHT,
  canopyPieces,
  partPieces,
} from "../look/partShapes";

/** The merged bounding box of a part's pieces, in its own frame. */
function boxOf(id: PartId): Box3 {
  const box = new Box3();
  for (const p of partPieces(id)) {
    p.geometry.computeBoundingBox();
    box.union(p.geometry.boundingBox!);
  }
  return box;
}

const AXES = ["x", "y", "z"] as const;

/**
 * How far a model may stray from its catalog box on one axis: 15% of the
 * box on that axis, but never under 10 cm, so a wing's thickness (set at
 * its 3 degree incidence) or a tailplane's is not held to a few millimetres.
 */
const slack = (size: number) => Math.max(0.15 * size, 0.1);

describe("part models", () => {
  it.each(PART_IDS.map((id) => [id]))(
    "%s has a model that fits its box",
    (id) => {
      const pieces = partPieces(id);
      expect(pieces.length).toBeGreaterThan(0);
      const box = boxOf(id);
      const size = PARTS[id].size;
      for (const a of AXES) {
        const half = size[a] / 2;
        const tol = slack(size[a]);
        const where = `${id} ${a}: ${box.min[a].toFixed(3)}..${box.max[a].toFixed(3)} for a box of ${size[a]}`;
        // Never pokes far out of its box...
        expect({ where, ok: box.max[a] <= half + tol }).toEqual({
          where,
          ok: true,
        });
        expect({ where, ok: box.min[a] >= -half - tol }).toEqual({
          where,
          ok: true,
        });
        // ...and fills it (not a token stand-in).
        expect({
          where,
          ok: box.max[a] - box.min[a] >= size[a] - 2 * tol,
        }).toEqual({ where, ok: true });
      }
    }
  );

  it("is more than a plain box for every part", () => {
    for (const id of PART_IDS) {
      expect({ id, pieces: partPieces(id).length > 1 }).toEqual({
        id,
        pieces: true,
      });
    }
  });

  it("the jet has a glow piece in its nozzle", () => {
    const glow = partPieces("jet").filter((p) => p.glow);
    expect(glow.length).toBe(1);
    expect(glow[0].paint).toBe("glow");
    glow[0].geometry.computeBoundingBox();
    // Inside the back half, where the exhaust leaves.
    expect(glow[0].geometry.boundingBox!.max.x).toBeLessThan(0);
  });

  it("only the jet glows", () => {
    for (const id of PART_IDS) {
      if (id === "jet") continue;
      expect({ id, glow: partPieces(id).some((p) => p.glow) }).toEqual({
        id,
        glow: false,
      });
    }
  });

  it("the balloon's envelope and rigging fill and empty, its ring and mount stay", () => {
    const pieces = partPieces("balloon");
    const grows = pieces.filter((p) => p.inflates !== undefined);
    expect(grows.length).toBeGreaterThan(0);
    expect(pieces.some((p) => p.inflates === undefined)).toBe(true);
    for (const p of grows) {
      p.geometry.computeBoundingBox();
      // Everything that grows hangs above the ring it grows from.
      expect(p.geometry.boundingBox!.min.y).toBeGreaterThanOrEqual(
        BALLOON_RING_Y - 0.05
      );
    }
  });

  it("the open parachute is a canopy well above its pack, with lines down to it", () => {
    const box = new Box3();
    for (const p of canopyPieces()) {
      p.geometry.computeBoundingBox();
      box.union(p.geometry.boundingBox!);
    }
    expect(box.max.y).toBeGreaterThan(CANOPY_HEIGHT);
    expect(box.min.y).toBeLessThan(PARTS.parachute.size.y);
    expect(box.max.x - box.min.x).toBeGreaterThan(5);
    // Not part of the packed part's model.
    expect(boxOf("parachute").max.y).toBeLessThan(0.4);
  });

  it("the twin prop's two propellers turn opposite ways, with a blur disc", () => {
    const pieces = partPieces("twin-prop");
    expect(pieces.some((p) => p.spins)).toBe(true);
    expect(pieces.some((p) => p.spinsBack)).toBe(true);
    expect(pieces.some((p) => p.spins && p.spinsBack)).toBe(false);
    expect(pieces.filter((p) => p.blur)).toHaveLength(1);
  });
});
