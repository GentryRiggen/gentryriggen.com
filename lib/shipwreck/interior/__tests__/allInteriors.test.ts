import { SHIP_WALKS } from "../../walk/registry";
import type { ShipId } from "../../ships/types";
import type { Seam, V2 } from "../../walk/types";
import type { InteriorMap, Room } from "../types";
import { validateInterior } from "../validate";

/** Every ship with rooms passes the shared check. */
describe("every ship's interior", () => {
  const withRooms = (Object.keys(SHIP_WALKS) as ShipId[]).filter(
    (ship) => SHIP_WALKS[ship]?.interior
  );

  it("has at least the ships that had rooms when the check was made", () => {
    expect(withRooms).toEqual(
      expect.arrayContaining(["titanic", "concordia", "britannic"])
    );
  });

  it.each(withRooms)("%s: has no problems", (ship) => {
    const walk = SHIP_WALKS[ship]!;
    expect(validateInterior(ship, walk.interior!, walk.deck)).toEqual([]);
  });
});

/** The checker itself: it must report what is broken, not only pass good data. */
describe("validateInterior reports broken rooms", () => {
  const walk = SHIP_WALKS.titanic!;
  const good = walk.interior!;
  const check = (interior: InteriorMap) =>
    validateInterior("titanic", interior, walk.deck);
  const suite = good.rooms.find((r) => r.id === "suite-3")!;

  it("is quiet on the Titanic as she is", () => {
    expect(check(good)).toEqual([]);
  });

  it("lets only a sister of one hull borrow her rooms (the Olympic, R19)", () => {
    expect(validateInterior("olympic", good, walk.deck)).toEqual([]);
    expect(validateInterior("britannic", good, walk.deck)).toContain(
      "The interior is for titanic, not britannic."
    );
  });

  it("names a room no doorway leads to", () => {
    const orphan: Room = {
      ...suite,
      id: "orphan-cabin",
      outline: suite.outline.map(([x, y]): V2 => [x - 20, y]),
    };
    const problems = check({ ...good, rooms: [...good.rooms, orphan] });
    expect(problems.join("\n")).toMatch(/Room orphan-cabin cannot be reached/);
  });

  it("names a seam that is not an edge of its rooms", () => {
    const [first, ...rest] = good.seams;
    const moved: Seam = {
      ...first,
      at: first.at.map(([x, y]): V2 => [
        x + 0.2,
        y + 0.2,
      ]) as unknown as Seam["at"],
    };
    const problems = check({ ...good, seams: [moved, ...rest] });
    expect(problems.join("\n")).toMatch(
      new RegExp(`Seam ${first.a} to ${first.b} is not an edge of`)
    );
  });

  it("names a bed that is outside its room", () => {
    const furniture = good.furniture.map((f) =>
      f.room === "suite-2" && f.piece === "single-bed"
        ? { ...f, at: [f.at[0] + 40, f.at[1]] as V2 }
        : f
    );
    const problems = check({ ...good, furniture });
    expect(problems.join("\n")).toMatch(/single-bed.*in suite-2 is outside/);
  });

  it("names a room too low for a person, and one outside her beam", () => {
    const rooms = good.rooms.map((r) =>
      r.id === "suite-3"
        ? { ...r, ceilingM: 1.6 }
        : r.id === "suite-1"
          ? { ...r, outline: r.outline.map(([x, y]): V2 => [x, y - 6]) }
          : r
    );
    const text = check({ ...good, rooms }).join("\n");
    expect(text).toMatch(/Room suite-3 has only 1\.\d\d m of headroom/);
    expect(text).toMatch(/Room suite-1 sticks out past her beam/);
  });

  it("names a doorway blocked by a wardrobe", () => {
    const seam = good.seams.find(
      (s) => s.a === "b-corridor" && s.b === "suite-3"
    )!;
    const mid: V2 = [
      (seam.at[0][0] + seam.at[1][0]) / 2,
      (seam.at[0][1] + seam.at[1][1]) / 2,
    ];
    const furniture = [
      ...good.furniture,
      {
        room: "suite-3",
        piece: "wardrobe",
        at: [mid[0], mid[1] - 0.4],
        yaw: 0,
        blocks: true,
      } as const,
    ];
    expect(check({ ...good, furniture }).join("\n")).toMatch(
      /Furniture blocks the doorway between b-corridor and suite-3/
    );
  });

  it("names a room outside her hull (inside the beam but forward of where she is wide)", () => {
    const rooms = good.rooms.map((r) =>
      r.id === "third-cabin"
        ? { ...r, outline: r.outline.map(([x, y]): V2 => [x + 48, y]) }
        : r
    );
    expect(check({ ...good, rooms }).join("\n")).toMatch(
      /Room third-cabin is outside her hull/
    );
  });

  it("names a shut door that is not on a wall", () => {
    const shutDoors = [
      ...good.shutDoors,
      {
        room: "scotland-road",
        at: [30, 4.3] as V2,
        facing: 0,
        style: "steel" as const,
      },
    ];
    expect(check({ ...good, shutDoors }).join("\n")).toMatch(
      /A shut door in scotland-road at \(30, 4\.3\) is not on a wall/
    );
  });

  it("names a doorway whose two floors are not level", () => {
    const rooms = good.rooms.map((r) =>
      r.id === "scotland-road" ? { ...r, raiseM: 0.5 } : r
    );
    expect(check({ ...good, rooms }).join("\n")).toMatch(
      /Seam e-lobby to scotland-road is not level/
    );
  });

  it("names an entry that points at a room nobody can walk in", () => {
    const entries = [
      ...(good.entries ?? []),
      {
        id: "roped",
        label: "Roped off",
        icon: "staircase" as const,
        room: "gs-c",
        at: [38, 0] as V2,
        yaw: 0,
      },
    ];
    expect(check({ ...good, entries }).join("\n")).toMatch(
      /Entry roped points at gs-c, which is not a walkable room/
    );
  });

  it("names a compartment-water room that spans two compartments", () => {
    const rooms = good.rooms.map((r) =>
      r.id === "scotland-road" ? { ...r, water: "compartment" as const } : r
    );
    expect(check({ ...good, rooms }).join("\n")).toMatch(
      /Room scotland-road floods by compartment but spans more than one/
    );
  });

  it("names an interior with rooms but no doorways or no entries", () => {
    const text = check({ ...good, seams: [], entries: [] }).join("\n");
    expect(text).toMatch(/rooms but no doorways/);
    expect(text).toMatch(/rooms but no entries/);
  });
});
