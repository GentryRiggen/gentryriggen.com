import { BRITANNIC_E_DECK_ROW_Z, britannic } from "../../ships/britannic";
import { simulate, type SimTrack } from "../../sim";
import { earthZ } from "../../xray";
import { interiorFor } from "..";
import { BRITANNIC_INTERIOR } from "../britannic";
import { compartmentIndexOf, roomFloorZ, roomWaterTargets } from "../water";
import type { Room } from "../types";

/**
 * The Britannic's own facts. The rules every ship's rooms obey are the
 * shared check (allInteriors.test.ts).
 */

const rooms = BRITANNIC_INTERIOR.rooms;
const room = (id: string): Room => {
  const r = rooms.find((x) => x.id === id);
  if (!r) throw new Error(`no room ${id}`);
  return r;
};
const xRange = (r: Room) => {
  const xs = r.outline.map((p) => p[0]);
  return [Math.min(...xs), Math.max(...xs)] as const;
};

describe("the Britannic's interior", () => {
  it("is hers", () => {
    expect(BRITANNIC_INTERIOR.ship).toBe("britannic");
    expect(interiorFor("britannic")).toBe(BRITANNIC_INTERIOR);
  });

  it("has her staircase, nurses' cabins, lift, alleyway, tower, wards and theatre", () => {
    const ids = rooms.map((r) => r.id);
    for (const want of [
      "gs-boat",
      "gs-a",
      "gs-b",
      "gs-c",
      "b-corridor",
      "nurses-1",
      "nurses-2",
      "nurses-3",
      "lift-b",
      "lift-e",
      "e-alleyway",
      "ward-e",
      "ward-big",
      "theatre-e",
    ])
      expect(ids).toContain(want);
    expect(ids.some((id) => id.startsWith("fwd-stairs"))).toBe(true);
    expect(room("gs-c").noWalk).toBe(true);
    // Nothing of the Titanic's left over.
    expect(ids.some((id) => /suite|third|scotland/.test(id))).toBe(false);
  });

  it("picks the staircase, a nurses' cabin, the ward and the theatre", () => {
    expect(BRITANNIC_INTERIOR.entries?.map((e) => [e.id, e.icon])).toEqual([
      ["grand-staircase", "staircase"],
      ["nurses-cabin", "bunk"],
      ["hospital-ward", "bed"],
      ["operating-theatre", "bed"],
    ]);
  });

  it("puts the ward on E deck, in one compartment, with rows of single beds", () => {
    const ward = room("ward-e");
    expect(ward.deck).toBe("E");
    const [x0, x1] = xRange(ward);
    expect(
      britannic.compartments.some((c) => c.fromX <= x0 && x1 <= c.toX)
    ).toBe(true);
    const beds = BRITANNIC_INTERIOR.furniture.filter(
      (f) => f.room === "ward-e" && f.piece === "single-bed"
    );
    expect(beds.length).toBeGreaterThanOrEqual(12);
    expect(new Set(beds.map((b) => Math.sign(b.at[1] - 8.2))).size).toBe(2);
  });

  it("stands the ward under her open porthole row, on her port side", () => {
    const ward = room("ward-e");
    const row = britannic.portholes!.find(
      (p) => p.side === "port" && p.z === BRITANNIC_E_DECK_ROW_Z
    )!;
    const [x0, x1] = xRange(ward);
    expect(x0).toBeGreaterThanOrEqual(row.fromX);
    expect(x1).toBeLessThanOrEqual(row.toX);
    expect(ward.look.portholes).toBe("port");
    // The row (which follows her sheer) is over the floor, under the ceiling.
    for (const x of [x0, x1]) {
      const over = row.z - roomFloorZ(ward, x, 8, britannic);
      expect(over).toBeGreaterThan(0.3);
      expect(over).toBeLessThan(ward.ceilingM);
    }
  });

  it("has a second, bigger ward amidships: 20+ beds, under her open row, off the alleyway", () => {
    const big = room("ward-big");
    expect(big.deck).toBe("E");
    const [x0, x1] = xRange(big);
    // One compartment, and the row (from bulkhead G forward) runs its length.
    expect(
      britannic.compartments.some((c) => c.fromX <= x0 && x1 <= c.toX)
    ).toBe(true);
    const row = britannic.portholes!.find(
      (p) => p.side === "port" && p.z === BRITANNIC_E_DECK_ROW_Z
    )!;
    expect(x0).toBeGreaterThanOrEqual(row.fromX);
    expect(x1).toBeLessThanOrEqual(row.toX);
    expect(big.look.portholes).toBe("port");
    // Longer than the forward ward, with more beds.
    const bedsIn = (id: string) =>
      BRITANNIC_INTERIOR.furniture.filter(
        (f) => f.room === id && f.piece === "single-bed"
      ).length;
    expect(x1 - x0).toBeGreaterThan(
      xRange(room("ward-e"))[1] - xRange(room("ward-e"))[0]
    );
    expect(bedsIn("ward-big")).toBeGreaterThanOrEqual(20);
    expect(bedsIn("ward-big")).toBeLessThanOrEqual(30);
    expect(bedsIn("ward-big")).toBeGreaterThan(bedsIn("ward-e"));
    // Reached from the alleyway, by doorways on its port wall.
    const doors = BRITANNIC_INTERIOR.seams.filter(
      (m) => m.a === "e-alleyway" && m.b === "ward-big"
    );
    expect(doors.length).toBeGreaterThanOrEqual(1);
    expect(room("ward-e").id).toBe("ward-e");
  });

  it("has an operating theatre by the wards: table, big lamp, cabinets, a basin", () => {
    const theatre = room("theatre-e");
    expect(theatre.deck).toBe("E");
    expect(theatre.look.finish).toBe("enamel");
    const [x0, x1] = xRange(theatre);
    expect(
      britannic.compartments.some((c) => c.fromX <= x0 && x1 <= c.toX)
    ).toBe(true);
    // In the big ward's compartment, off the same alleyway.
    expect(compartmentIndexOf(theatre, britannic)).toBe(
      compartmentIndexOf(room("ward-big"), britannic)
    );
    expect(
      BRITANNIC_INTERIOR.seams.some(
        (m) => m.a === "e-alleyway" && m.b === "theatre-e"
      )
    ).toBe(true);
    const pieces = BRITANNIC_INTERIOR.furniture
      .filter((f) => f.room === "theatre-e")
      .map((f) => f.piece);
    expect(pieces).toEqual(
      expect.arrayContaining([
        "operating-table",
        "operating-lamp",
        "instrument-cabinet",
        "washbasin",
      ])
    );
    // The lamp hangs over the table.
    const at = (piece: string) =>
      BRITANNIC_INTERIOR.furniture.find(
        (f) => f.room === "theatre-e" && f.piece === piece
      )!.at;
    expect(at("operating-lamp")).toEqual(at("operating-table"));
  });

  it("hangs a red cross on each ward's end walls and in the theatre", () => {
    const crosses = BRITANNIC_INTERIOR.furniture.filter(
      (f) => f.piece === "red-cross"
    );
    expect(new Set(crosses.map((f) => f.room))).toEqual(
      new Set(["ward-big", "ward-e", "theatre-e"])
    );
    // Both ends of the big ward.
    expect(crosses.filter((f) => f.room === "ward-big")).toHaveLength(2);
  });

  it("dresses a nurses' cabin with two single beds, a washstand and a wardrobe", () => {
    for (const id of ["nurses-1", "nurses-2", "nurses-3"]) {
      const pieces = BRITANNIC_INTERIOR.furniture
        .filter((f) => f.room === id)
        .map((f) => f.piece);
      expect(pieces.filter((p) => p === "single-bed")).toHaveLength(2);
      expect(pieces).toEqual(expect.arrayContaining(["washstand", "wardrobe"]));
    }
  });
});

describe("the water in her rooms on the real day", () => {
  let track: SimTrack;
  beforeAll(() => {
    track = simulate(britannic, britannic.realNight);
  });

  /** Minutes after the mine that the room's middle first has water. */
  function wetAt(id: string): number | null {
    const r = room(id);
    const target = roomWaterTargets(britannic);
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
        earthZ(pose, p[0], p[1], roomFloorZ(r, p[0], p[1], britannic));
      if (depth > 0) return f.t / 60;
    }
    return null;
  }

  it("floods the ward early, about when her E-deck portholes went under", () => {
    expect(compartmentIndexOf(room("ward-e"), britannic)).toBeGreaterThan(-1);
    const ward = wetAt("ward-e");
    expect(ward).not.toBeNull();
    expect(ward as number).toBeLessThan(20);
  });

  it("floods the big ward through the open row too: after the forward ward, long before the staircase", () => {
    expect(compartmentIndexOf(room("ward-big"), britannic)).toBeGreaterThan(-1);
    const big = wetAt("ward-big");
    expect(big).not.toBeNull();
    // About 24 min after the mine (the forward ward's 12.5): she trims by
    // the head, so the row amidships goes under later.
    expect(big as number).toBeGreaterThan(wetAt("ward-e") as number);
    expect(big as number).toBeLessThan(30);
    expect((big as number) + 15).toBeLessThan(wetAt("gs-b") as number);
  });

  it("floods the theatre with the compartment, after the wards and before the staircase", () => {
    const theatre = wetAt("theatre-e");
    expect(theatre).not.toBeNull();
    expect(theatre as number).toBeGreaterThan(wetAt("ward-e") as number);
    expect(theatre as number).toBeLessThan(wetAt("gs-b") as number);
  });

  it("takes the sea into the ward long before the staircase", () => {
    const ward = wetAt("ward-e") as number;
    const stairs = wetAt("gs-b");
    expect(stairs).not.toBeNull();
    expect(ward + 15).toBeLessThan(stairs as number);
  });
});
