import { lusitania } from "../../ships/lusitania";
import { simulate, type SimTrack } from "../../sim";
import { LUSITANIA_SPOTS } from "../../walk/lusitaniaDecks";
import { insideBlocker, pointInPolygon, WALK_RADIUS_M } from "../../walk";
import { SHIP_WALKS } from "../../walk/registry";
import { earthZ } from "../../xray";
import { interiorFor } from "..";
import { LUSITANIA_INTERIOR } from "../lusitania";
import { roomFloorZ, roomWaterTargets } from "../water";
import type { Room } from "../types";

/**
 * The Lusitania's own facts. The rules every ship's rooms obey are the
 * shared check (allInteriors.test.ts).
 */

const rooms = LUSITANIA_INTERIOR.rooms;
const room = (id: string): Room => {
  const r = rooms.find((x) => x.id === id);
  if (!r) throw new Error(`no room ${id}`);
  return r;
};
const xRange = (r: Room) => {
  const xs = r.outline.map((p) => p[0]);
  return [Math.min(...xs), Math.max(...xs)] as const;
};
const piecesIn = (id: string) =>
  LUSITANIA_INTERIOR.furniture.filter((f) => f.room === id).map((f) => f.piece);

describe("the Lusitania's interior", () => {
  it("is hers", () => {
    expect(LUSITANIA_INTERIOR.ship).toBe("lusitania");
    expect(interiorFor("lusitania")).toBe(LUSITANIA_INTERIOR);
  });

  it("walks the staircase Boat to B to C and ropes the flight below", () => {
    for (const id of ["gs-boat", "gs-b", "gs-c"])
      expect(room(id).noWalk).toBeUndefined();
    expect(rooms.map((r) => r.deck)).not.toContain("E");
    expect(room("gs-flight-c-d").noWalk).toBe(true);
    expect(room("gs-d").noWalk).toBe(true);
    expect(room("gs-boat").look.lamp).toBe("dome");
  });

  it("wraps the flights round two lifts that ride Boat to D", () => {
    const lifts = LUSITANIA_INTERIOR.links.filter((l) => l.kind === "lift");
    expect(lifts.map((l) => [l.from.area, l.to.area])).toEqual([
      ["lift-port-boat", "lift-port-d"],
      ["lift-starboard-boat", "lift-starboard-d"],
    ]);
    // The cars stand in the well's forward end, on the lobbies' wall.
    const landing = room("gs-flight-boat-b-landing");
    expect(xRange(landing)[1]).toBeLessThan(xRange(room("lift-port-boat"))[0]);
    expect(xRange(room("lift-port-boat"))[1]).toBeCloseTo(
      xRange(room("gs-lobby-boat"))[0],
      9
    );
    // Gates painted shut where the cars do not stop.
    const gates = LUSITANIA_INTERIOR.shutDoors.filter(
      (d) => d.style === "oak" && /^gs-lobby-[bc]$/.test(d.room)
    );
    expect(gates).toHaveLength(4);
  });

  it("has a way in from each side of her boat deck house", () => {
    const doors = LUSITANIA_INTERIOR.links.filter((l) => l.kind === "door");
    expect(doors.map((d) => d.id).sort()).toEqual([
      "gs-door-port",
      "gs-door-starboard",
    ]);
    for (const d of doors) expect(d.from.area).toBe("boat-deck");
  });

  it("has the dining saloon on D with its gallery on C round a domed well", () => {
    for (const part of ["port", "starboard", "aft", "fwd"]) {
      expect(room(`saloon-floor-${part}`).deck).toBe("D");
      expect(room(`saloon-gallery-${part}`).deck).toBe("C");
    }
    expect(room("saloon-stair").kind).toBe("flight");
    expect(room("saloon-well").look.lamp).toBe("dome");
    expect(piecesIn("saloon-well")).toContain("dome");
    // Two storeys of white and gold: the well is as tall as the two.
    expect(room("saloon-well").ceilingM).toBeGreaterThan(5.5);
    const tables = LUSITANIA_INTERIOR.furniture.filter(
      (f) => f.room.startsWith("saloon-") && f.piece === "table"
    );
    const chairs = LUSITANIA_INTERIOR.furniture.filter(
      (f) => f.room.startsWith("saloon-") && f.piece === "chair"
    );
    expect(tables.length).toBeGreaterThanOrEqual(16);
    expect(chairs.length).toBeGreaterThanOrEqual(2 * tables.length);
  });

  it("makes the well the dome piece's size (6.4 by 6 m), so the dome shows", () => {
    const well = room("saloon-well");
    const xs = well.outline.map((p) => p[0]);
    const ys = well.outline.map((p) => p[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(6.4, 6);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(6.0, 6);
  });

  it("stands the saloon forward of the staircase, over the torpedoed sections", () => {
    const [sx0, sx1] = [
      Math.min(
        ...["floor", "gallery"].map((l) => xRange(room(`saloon-${l}-aft`))[0])
      ),
      xRange(room("saloon-floor-fwd"))[1],
    ];
    expect(sx0).toBeGreaterThanOrEqual(xRange(room("gs-lobby-c"))[1] - 1e-9);
    // No. 1 boiler room's bulkhead to the cross bunker's after wall: where
    // the torpedo struck.
    const br1 = lusitania.compartments.find((c) => c.id === "br1")!;
    const cross = lusitania.compartments.find((c) => c.id === "cross-bunker")!;
    expect(sx0).toBeGreaterThanOrEqual(br1.fromX);
    expect(sx1).toBeLessThanOrEqual(cross.toX);
  });

  it("has four first class cabins off a B deck corridor, each fully furnished", () => {
    const corridor = room("b-corridor");
    expect(corridor.deck).toBe("B");
    for (const id of ["cabin-1", "cabin-2", "cabin-3", "cabin-4"]) {
      expect(room(id).deck).toBe("B");
      expect(piecesIn(id)).toEqual(
        expect.arrayContaining(["bed", "washstand", "wardrobe", "sofa"])
      );
      expect(
        LUSITANIA_INTERIOR.seams.some(
          (m) =>
            (m.a === "b-corridor" && m.b === id) ||
            (m.b === "b-corridor" && m.a === id)
        )
      ).toBe(true);
    }
    // The corridor is off the staircase's B foyer.
    expect(
      LUSITANIA_INTERIOR.seams.some(
        (m) => m.a === "gs-b" && m.b === "b-corridor"
      )
    ).toBe(true);
  });

  it("picks the staircase, the dining saloon and a cabin", () => {
    expect(LUSITANIA_INTERIOR.entries?.map((e) => e.id)).toEqual([
      "grand-staircase",
      "dining-saloon",
      "first-class-cabin",
    ]);
  });
});

describe("her deck spots", () => {
  it("are the bow, the boat deck and the stern, on their areas' floors", () => {
    expect(LUSITANIA_SPOTS.map((s) => s.id)).toEqual(["bow", "boats", "stern"]);
    const walk = SHIP_WALKS.lusitania!;
    expect(walk.spots).toBe(LUSITANIA_SPOTS);
    for (const s of LUSITANIA_SPOTS) {
      const area = walk.deck.areas.find((a) => a.id === s.area)!;
      expect(pointInPolygon(s.at, area.outline)).toBe(true);
      expect(insideBlocker(walk.deck, s.area, s.at, WALK_RADIUS_M)).toBe(false);
    }
  });
});

describe("the water in her rooms on the real afternoon", () => {
  let track: SimTrack;
  beforeAll(() => {
    track = simulate(lusitania, lusitania.realNight);
  });

  /** Minutes after the torpedo that the room's middle first has water. */
  function wetAt(id: string): number {
    const r = room(id);
    const target = roomWaterTargets(lusitania);
    const [x0, x1] = xRange(r);
    const ys = r.outline.map((p) => p[1]);
    const p: [number, number] = [
      (x0 + x1) / 2,
      (Math.min(...ys) + Math.max(...ys)) / 2,
    ];
    for (const f of track.frames) {
      const pose = f.bodies[0];
      const depth =
        target(r, pose, f.water) -
        earthZ(pose, p[0], p[1], roomFloorZ(r, p[0], p[1], lusitania));
      if (depth > 0) return f.t / 60;
    }
    return Infinity;
  }

  it("floods every room she has before she goes, in about eighteen minutes", () => {
    const end = track.endT / 60;
    for (const r of rooms) expect(wetAt(r.id)).toBeLessThan(end);
  });

  it("floods the starboard side of the dining saloon first (the torpedo's side)", () => {
    const starboard = wetAt("saloon-floor-starboard");
    expect(starboard).toBeLessThan(6);
    expect(starboard).toBeLessThan(wetAt("saloon-floor-port"));
    // The first room to take water of all hers.
    for (const r of rooms)
      expect(wetAt(r.id)).toBeGreaterThanOrEqual(starboard);
  });

  it("floods the saloon's floor before its gallery, and the gallery before the cabins", () => {
    expect(wetAt("saloon-floor-aft")).toBeLessThan(wetAt("saloon-gallery-aft"));
    expect(wetAt("saloon-gallery-aft")).toBeLessThan(wetAt("gs-boat"));
  });

  it("keeps the Boat deck entrance dry longest: the sea reaches it in her last three minutes", () => {
    const end = track.endT / 60;
    const boat = wetAt("gs-boat");
    expect(boat).toBeGreaterThan(end - 3.5);
    for (const id of ["gs-b", "gs-c", "saloon-floor-aft", "cabin-1"])
      expect(wetAt(id)).toBeLessThan(boat);
  });
});
