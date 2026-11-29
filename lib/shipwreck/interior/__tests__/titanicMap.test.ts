import type { ShipId } from "../../ships/types";
import { titanic } from "../../ships/titanic";
import {
  floorZ,
  insideBlocker,
  TITANIC_WALK,
  walkMapFor,
  type WalkMap,
} from "../../walk";
import { withInterior } from "../merge";
import { TITANIC_INTERIOR } from "../titanic";
import { floodsFromSea, roomFloorZ } from "../water";
import { interiorFor } from "..";

/**
 * The Titanic's own facts: her rooms, Scotland Road, her dressing and the
 * merged map. The rules every ship's rooms obey (outlines, seams,
 * reachability, headroom, furniture) are `validate.ts`, run over every ship
 * by allInteriors.test.ts.
 */

const spec = titanic;
const interior = TITANIC_INTERIOR;
const map = walkMapFor("titanic") as WalkMap;
const rooms = interior.rooms;
const roomById = new Map(rooms.map((r) => [r.id, r]));

describe("the Titanic's interior", () => {
  it("is hers, and the unwalked ships have none", () => {
    expect(interior.ship).toBe("titanic");
    expect(interiorFor("titanic")).toBe(TITANIC_INTERIOR);
    expect(interiorFor("noWalk" as ShipId)).toBeNull();
  });

  it("has the rooms in the spec", () => {
    const ids = rooms.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const want of [
      "gs-boat",
      "gs-a",
      "gs-b",
      "gs-c",
      "b-corridor",
      "suite-1",
      "suite-2",
      "suite-3",
      "lift-b",
      "lift-e",
      "scotland-road",
      "third-cabin",
    ])
      expect(ids).toContain(want);
    expect(ids.some((id) => id.startsWith("third-stairs"))).toBe(true);
    expect(roomById.get("gs-c")?.noWalk).toBe(true);
  });

  it("has three deck doors (the staircase's two and third class) and the lift", () => {
    const doors = interior.links.filter((l) => l.kind === "door");
    const ins = doors.map((d) => d.to.area).sort();
    expect(ins.filter((a) => a === "gs-boat")).toHaveLength(2);
    expect(ins.some((a) => a.startsWith("third-stairs"))).toBe(true);
    const lifts = interior.links.filter((l) => l.kind === "lift");
    expect(lifts).toHaveLength(1);
    expect([lifts[0].from.area, lifts[0].to.area].sort()).toEqual([
      "lift-b",
      "lift-e",
    ]);
  });

  it("floods every room from the sea (all are at or above the bulkhead tops)", () => {
    for (const r of rooms) {
      expect([r.id, floodsFromSea(r, spec)]).toEqual([r.id, true]);
      expect(r.water).not.toBe("compartment");
    }
  });

  it("runs Scotland Road down E deck, port side, from forward of x 69 to bulkhead J", () => {
    const sr = roomById.get("scotland-road")!;
    expect(sr.deck).toBe("E");
    expect(sr.kind).toBe("corridor");
    const xs = sr.outline.map((p) => p[0]);
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(69);
    expect(Math.min(...xs)).toBeLessThanOrEqual(-15);
    for (const [, y] of sr.outline) expect(y).toBeGreaterThan(0);
    expect(sr.axis).toBeDefined();
  });

  it("dresses the suites, the third-class cabin and Scotland Road", () => {
    const pieces = (room: string) =>
      interior.furniture.filter((f) => f.room === room).map((f) => f.piece);
    expect(pieces("suite-1")).toEqual(
      expect.arrayContaining(["bed", "wardrobe", "porthole", "sconce"])
    );
    expect(pieces("suite-2").filter((p) => p === "single-bed")).toHaveLength(2);
    expect(pieces("suite-2")).toContain("washstand");
    expect(pieces("suite-3")).toEqual(
      expect.arrayContaining(["sofa", "table", "chair"])
    );
    // Two pairs of steel bunks, an enamel washbasin, a porthole.
    expect(pieces("third-cabin").filter((p) => p === "bunk")).toHaveLength(2);
    expect(pieces("third-cabin")).toEqual(
      expect.arrayContaining(["washbasin", "porthole", "caged-bulb"])
    );
    // Pipes, caged bulbs, fire buckets and hose reels down Scotland Road;
    // steel doors along both its walls.
    const sr = pieces("scotland-road");
    for (const p of ["pipes", "caged-bulb", "fire-buckets", "hose-reel"])
      expect([p, sr.includes(p as never)]).toEqual([p, true]);
    const steel = interior.shutDoors.filter(
      (d) => d.room === "scotland-road" && d.style === "steel"
    );
    expect(steel.length).toBeGreaterThan(30);
  });
});

describe("the merged walk map", () => {
  it("is the open decks plus the interior; the open decks are unchanged", () => {
    expect(walkMapFor("titanic")).toBe(map); // memoised
    expect(map).toEqual(withInterior(TITANIC_WALK, TITANIC_INTERIOR));
    expect(TITANIC_WALK.areas.map((a) => a.id)).toEqual([
      "boat-deck",
      "forward-well",
      "forecastle",
      "aft-well",
      "poop",
    ]);
    expect(TITANIC_WALK.seams).toBeUndefined();
    for (const a of TITANIC_WALK.areas) expect(map.areas).toContain(a);
    for (const b of TITANIC_WALK.blockers) expect(map.blockers).toContain(b);
    for (const s of TITANIC_WALK.stairs) expect(map.stairs).toContain(s);
    expect(map.areas).toHaveLength(TITANIC_WALK.areas.length + rooms.length);
    expect(map.seams).toEqual(TITANIC_INTERIOR.seams);
  });

  it("flags rooms as interior areas with their ramps, axes and kinds", () => {
    for (const r of rooms) {
      const a = map.areas.find((x) => x.id === r.id)!;
      expect(a.interior).toBe(true);
      expect(a.deck).toBe(r.deck);
      expect(a.outline).toEqual(r.outline);
      expect(a.kind).toBe(r.kind);
      expect(a.ramp).toEqual(r.ramp);
      expect(a.axis).toEqual(r.axis);
      expect(a.noWalk).toBe(r.noWalk ? true : undefined);
      // The room's floor is the walk map's floor.
      const [x, y] = r.outline[0];
      expect(roomFloorZ(r, x, y, spec)).toBeCloseTo(
        floorZ(map, r.id, x, spec, y),
        9
      );
    }
  });

  it("turns blocking furniture into blockers in its room, and links into stairs", () => {
    const blocking = TITANIC_INTERIOR.furniture.filter((f) => f.blocks);
    expect(blocking.length).toBeGreaterThan(5);
    expect(map.blockers).toHaveLength(
      TITANIC_WALK.blockers.length + blocking.length
    );
    for (const f of blocking)
      expect([f.room, insideBlocker(map, f.room, f.at, 0)]).toEqual([
        f.room,
        true,
      ]);
    for (const l of TITANIC_INTERIOR.links) expect(map.stairs).toContain(l);
  });

  it("keeps the spawn", () => {
    expect(map.spawn).toEqual(TITANIC_WALK.spawn);
    expect(map.spawn).toMatchObject({ area: "boat-deck", at: [44.5, -9.6] });
  });
});
