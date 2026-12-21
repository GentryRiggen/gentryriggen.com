import { Matrix4, type BufferGeometry } from "three";
import { starterPlane } from "@/lib/wingworks/starter";
import { createFlight } from "@/lib/wingworks/sim/flight";
import { v3 } from "@/lib/wingworks/math";
import { WORLD } from "@/lib/wingworks/world/archipelago";
import { LANDMARK_TOP } from "@/lib/wingworks/world/landmarkSizes";
import { surfaceAt } from "@/lib/wingworks/world/world";
import {
  FIND_ABOVE,
  discoveriesFrom,
  type DiscoveryId,
} from "@/lib/wingworks/progress/discovery";
import {
  fallPath,
  fallRocks,
  fallWater,
  modelGeometry,
  windmill,
  windmillSails,
  WINDMILL_HUB,
  wreck,
} from "../flight/world/landmarkShapes";
import { lighthouse, merged, type Pieces } from "../flight/world/shapes";
import { ringLights } from "../look/ApproachLights";
import { mapPoint } from "../flight/MiniMap";

function topY(g: BufferGeometry): number {
  g.computeBoundingBox();
  return g.boundingBox!.max.y;
}

const landmark = (kind: string) =>
  WORLD.landmarks.find((l) => l.kind === kind)!;

describe("the landmarks stand as tall as discovery measures", () => {
  it("the lighthouse", () => {
    expect(topY(modelGeometry(lighthouse))).toBeCloseTo(
      LANDMARK_TOP.lighthouse,
      1
    );
  });

  it("the wreck's broken mast", () => {
    expect(topY(modelGeometry(wreck))).toBeCloseTo(LANDMARK_TOP.wreck, 2);
  });

  it("the windmill's sails at the top of their turn", () => {
    const sails = windmillSails();
    const p = sails.getAttribute("position");
    let far = 0;
    for (let i = 0; i < p.count; i++)
      far = Math.max(far, Math.hypot(p.getY(i), p.getZ(i)));
    expect(WINDMILL_HUB.y + far).toBeCloseTo(LANDMARK_TOP.windmill, 2);
    // The body stands under its sails.
    expect(topY(modelGeometry(windmill))).toBeLessThan(LANDMARK_TOP.windmill);
  });

  it("the rocks the waterfall springs from", () => {
    const fall = landmark("waterfall");
    const out: Pieces = [];
    fallRocks(WORLD, fall, out);
    const g = merged(out);
    // The crags round the lip are the tallest thing (the spray is low).
    expect(topY(g) - fall.pos.y).toBeCloseTo(LANDMARK_TOP.waterfall, 2);
  });

  it.each(Object.keys(LANDMARK_TOP))(
    "the %s is found just under FIND_ABOVE over its top, not above",
    (kind) => {
      const l = landmark(kind);
      // Discovery multiplies the top by the scale; the models are drawn at 1.
      expect(l.scale).toBe(1);
      const s = createFlight(starterPlane("s", 1), WORLD);
      s.phase = "flying";
      s.mp.com = v3(0, 0, 0);
      const top = l.pos.y + LANDMARK_TOP[kind as keyof typeof LANDMARK_TOP];
      const none = new Set<DiscoveryId>();
      s.pos = v3(l.pos.x + 50, top + FIND_ABOVE - 1, l.pos.z);
      expect(discoveriesFrom([], s, WORLD, none)).toContain(kind);
      s.pos = v3(l.pos.x + 50, top + FIND_ABOVE + 1, l.pos.z);
      expect(discoveriesFrom([], s, WORLD, none)).not.toContain(kind);
    }
  );
});

describe("the waterfall", () => {
  it("runs down the slope above the ground all the way to its pool", () => {
    const fall = landmark("waterfall");
    const path = fallPath(WORLD, fall);
    expect(path.centre.length).toBeGreaterThan(20);
    for (let i = 1; i < path.centre.length; i++)
      expect(path.centre[i].y).toBeLessThan(path.centre[i - 1].y + 0.5);
    for (const c of path.centre)
      expect(c.y).toBeGreaterThan(WORLD.heightAt(c.x, c.z));
    expect(path.pool.y).toBeGreaterThan(0);
    const water = fallWater(WORLD, fall);
    expect(water.getAttribute("aFoam").count).toBe(
      water.getAttribute("position").count
    );
  });
});

describe("the wreck", () => {
  it("lies in the shallows, its deck above the water", () => {
    const w = landmark("wreck");
    expect(w.pos.y).toBeLessThan(-1);
    expect(w.pos.y).toBeGreaterThan(-3);
    const g = modelGeometry(wreck);
    g.applyMatrix4(new Matrix4().makeTranslation(0, w.pos.y, 0));
    expect(topY(g)).toBeGreaterThan(8);
  });
});

describe("approach lights", () => {
  it("hang a ring over open ground or water at every airport", () => {
    for (const a of WORLD.airports) {
      const ring = ringLights(WORLD, a);
      expect(ring.length).toBeGreaterThan(8);
      for (const p of ring)
        expect(p.y).toBeGreaterThan(surfaceAt(WORLD, p.x, p.z) + 5);
    }
  });
});

describe("the map", () => {
  it("shows every island's runway", () => {
    for (const r of WORLD.runways) {
      const { u, v } = mapPoint(r.centre.x, r.centre.z);
      expect(Math.abs(u)).toBeLessThan(0.9);
      expect(Math.abs(v)).toBeLessThan(0.9);
    }
  });
});
