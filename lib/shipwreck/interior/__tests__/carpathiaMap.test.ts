import { CARPATHIA_SPOTS } from "../../walk/carpathiaDecks";
import { SHIP_WALKS } from "../../walk/registry";
import { interiorFor } from "..";
import { CARPATHIA_INTERIOR } from "../carpathia";
import type { Room } from "../types";

/**
 * The Carpathia's own facts. The rules every ship's rooms obey are the
 * shared check (allInteriors.test.ts).
 */

const rooms = CARPATHIA_INTERIOR.rooms;
const room = (id: string): Room => {
  const r = rooms.find((x) => x.id === id);
  if (!r) throw new Error(`no room ${id}`);
  return r;
};
const piecesIn = (id: string) =>
  CARPATHIA_INTERIOR.furniture.filter((f) => f.room === id).map((f) => f.piece);

describe("the Carpathia's interior", () => {
  it("is hers, with her deck spots beside it", () => {
    expect(CARPATHIA_INTERIOR.ship).toBe("carpathia");
    expect(interiorFor("carpathia")).toBe(CARPATHIA_INTERIOR);
    expect(SHIP_WALKS.carpathia?.spots).toBe(CARPATHIA_SPOTS);
  });

  it("walks the staircase boat deck to bridge deck and ropes the flight below", () => {
    for (const id of ["gs-boat", "gs-bridge"])
      expect(room(id).noWalk).toBeUndefined();
    expect(room("gs-flight-bridge-upper").noWalk).toBe(true);
    expect(room("gs-upper").noWalk).toBe(true);
  });

  it("has a way in from each side of her boat deck house", () => {
    const doors = CARPATHIA_INTERIOR.links.filter(
      (l) => l.kind === "door" && l.from.area === "boat-deck"
    );
    expect(doors.map((d) => d.id).sort()).toEqual([
      "gs-door-port",
      "gs-door-starboard",
    ]);
  });

  it("has a plain dining saloon aft of the staircase, open to the promenades", () => {
    const saloon = room("saloon");
    expect(saloon.deck).toBe("Bridge");
    expect(saloon.look.lamp).not.toBe("dome");
    expect(piecesIn("saloon")).not.toContain("dome");
    const tables = piecesIn("saloon").filter((p) => p === "table");
    const chairs = piecesIn("saloon").filter((p) => p === "chair");
    expect(tables).toHaveLength(12);
    expect(chairs).toHaveLength(2 * tables.length);
    const saloonDoors = CARPATHIA_INTERIOR.links
      .filter((l) => l.to.area === "saloon")
      .map((l) => l.from.area)
      .sort();
    expect(saloonDoors).toEqual(["promenade-port", "promenade-starboard"]);
    expect(
      CARPATHIA_INTERIOR.seams.some(
        (m) => m.a === "gs-bridge" && m.b === "saloon"
      )
    ).toBe(true);
  });

  it("has five bunk cabins off a corridor from the bridge deck foyer", () => {
    expect(room("corridor").deck).toBe("Bridge");
    for (const id of ["cabin-1", "cabin-2", "cabin-3", "cabin-4", "cabin-5"]) {
      expect(piecesIn(id)).toEqual(
        expect.arrayContaining(["bunk", "washstand"])
      );
      expect(
        CARPATHIA_INTERIOR.seams.some(
          (m) =>
            (m.a === "corridor" && m.b === id) ||
            (m.b === "corridor" && m.a === id)
        )
      ).toBe(true);
    }
    expect(
      CARPATHIA_INTERIOR.seams.some(
        (m) => m.a === "gs-bridge" && m.b === "corridor"
      )
    ).toBe(true);
  });

  it("offers the saloon, the staircase, third class and a cabin to the camera picker", () => {
    expect((CARPATHIA_INTERIOR.entries ?? []).map((e) => e.id)).toEqual([
      "main-staircase",
      "dining-saloon",
      "third-class",
      "cabin",
    ]);
  });

  it("lists the bow, the lifeboats and the stern as deck spots", () => {
    expect(CARPATHIA_SPOTS.map((s) => s.id)).toEqual(["bow", "boats", "stern"]);
  });

  it("goes down to third class from the forward well, with long tables and four bunk cabins", () => {
    expect(
      CARPATHIA_INTERIOR.links.some(
        (l) => l.from.area === "forward-well" && l.to.area === "third-top"
      )
    ).toBe(true);
    expect(room("third-dining").deck).toBe("Main");
    expect(
      piecesIn("third-dining").filter((p) => p === "long-table")
    ).toHaveLength(4);
    expect(piecesIn("third-dining")).not.toContain("table");
    for (const id of ["1", "2", "3", "4"])
      expect(piecesIn(`third-cabin-${id}`)).toContain("bunk");
  });
});
