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

  it("has her staircase, nurses' cabins, lift, alleyway, tower and ward", () => {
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
    ])
      expect(ids).toContain(want);
    expect(ids.some((id) => id.startsWith("fwd-stairs"))).toBe(true);
    expect(room("gs-c").noWalk).toBe(true);
    // Nothing of the Titanic's left over.
    expect(ids.some((id) => /suite|third|scotland/.test(id))).toBe(false);
  });

  it("picks the staircase, a nurses' cabin and the ward", () => {
    expect(BRITANNIC_INTERIOR.entries?.map((e) => [e.id, e.icon])).toEqual([
      ["grand-staircase", "staircase"],
      ["nurses-cabin", "bunk"],
      ["hospital-ward", "bed"],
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

  it("takes the sea into the ward long before the staircase", () => {
    const ward = wetAt("ward-e") as number;
    const stairs = wetAt("gs-b");
    expect(stairs).not.toBeNull();
    expect(ward + 15).toBeLessThan(stairs as number);
  });
});
