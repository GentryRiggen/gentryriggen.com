import { SHIP_WALKS } from "../../walk/registry";
import { pointInPolygon, type V2 } from "../../walk";
import { doorway, PIECE_FOOTPRINT, pieceBlocker } from "../kit";
import { ward, WARD_MIN_AISLE_M } from "../liner";
import type { InteriorMap } from "../types";
import { validateInterior } from "../validate";

const MIN: V2 = [14, 5.6];
const MAX: V2 = [26, 10.8];
const WARD = {
  id: "test-ward",
  min: MIN,
  max: MAX,
  deck: "E",
  zone: "e-deck",
  portholes: "port",
  bedsPerSide: 8,
  // The doorway's mouth (x 19.3-20.7) and a little more.
  gaps: [[18.9, 21.1]],
} as const;

describe("ward", () => {
  const w = ward(WARD);
  const beds = w.furniture.filter((f) => f.piece === "single-bed");

  it("is an enamel, lino, caged-bulb room with portholes on the asked side", () => {
    expect(w.info).toMatchObject({
      kind: "cabin",
      deck: "E",
      zone: "e-deck",
      look: {
        finish: "enamel",
        floor: "lino",
        lamp: "caged-bulb",
        portholes: "port",
      },
    });
    expect(w.shape.id).toBe("test-ward");
  });

  it("puts every bed inside the room, heads to a long wall, feet to the aisle", () => {
    expect(beds.length).toBeGreaterThan(10);
    for (const f of beds) {
      expect(f.blocks).toBe(true);
      const box = pieceBlocker(f)!;
      if (box.kind !== "box") throw new Error("a bed is a box");
      // Its head end is on the wall: the box touches the long wall it is by.
      const nearMin = f.at[1] < (MIN[1] + MAX[1]) / 2;
      expect(nearMin ? box.min[1] : box.max[1]).toBeCloseTo(
        nearMin ? MIN[1] : MAX[1],
        9
      );
      for (const c of [box.min, box.max])
        expect(
          pointInPolygon(
            [
              c[0] - 1e-3 * Math.sign(c[0] - f.at[0]),
              c[1] - 1e-3 * Math.sign(c[1] - f.at[1]),
            ],
            w.shape.outline
          )
        ).toBe(true);
      // The foot points into the room.
      expect(Math.sign(Math.sin(f.yaw))).toBe(nearMin ? 1 : -1);
    }
  });

  it("spaces the beds evenly on both sides and keeps the gaps clear", () => {
    for (const side of [MIN[1] + 1, MAX[1] - 1]) {
      const xs = beds
        .filter((f) => Math.abs(f.at[1] - side) < 1e-9)
        .map((f) => f.at[0])
        .sort((a, b) => a - b);
      expect(xs.length).toBe(6); // 8 less the two the doorway's gap takes
      const pitch = (26 - 14 - 1.6) / 8;
      for (const x of xs) {
        const k = (x - 14 - 0.8) / pitch - 0.5;
        expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-9);
        expect(x + 0.475 <= 18.9 || x - 0.475 >= 21.1).toBe(true);
      }
    }
  });

  it("leaves an aisle between the rows' feet of at least the minimum", () => {
    const bed = PIECE_FOOTPRINT["single-bed"]!;
    const aisle = MAX[1] - MIN[1] - 2 * bed.lx;
    expect(aisle).toBeGreaterThanOrEqual(WARD_MIN_AISLE_M);
  });

  it("hangs a porthole over each bed's head on its wall, and bulbs down the middle", () => {
    const portholes = w.furniture.filter((f) => f.piece === "porthole");
    expect(portholes).toHaveLength(beds.length / 2);
    for (const p of portholes) expect(p.at[1]).toBeCloseTo(MAX[1] - 0.05, 9);
    const bulbs = w.furniture.filter((f) => f.piece === "caged-bulb");
    expect(bulbs).toHaveLength(4);
    for (const b of bulbs)
      expect(b.at[1]).toBeCloseTo((MIN[1] + MAX[1]) / 2, 9);
  });

  it("refuses a room too narrow for the aisle, or beds jammed together", () => {
    expect(() => ward({ ...WARD, max: [26, 9.0] })).toThrow(/aisle/);
    expect(() => ward({ ...WARD, bedsPerSide: 12 })).toThrow(/between them/);
  });

  it("passes the shared check when doored off Scotland Road", () => {
    const walk = SHIP_WALKS.titanic!;
    const good = walk.interior!;
    const sr = good.rooms.find((r) => r.id === "scotland-road")!;
    const { a, b, seam } = doorway(
      sr,
      { id: w.shape.id, outline: w.shape.outline },
      [20, MIN[1]],
      1.4
    );
    const interior: InteriorMap = {
      ...good,
      rooms: [
        ...good.rooms.map((r) =>
          r.id === sr.id ? { ...sr, outline: a.outline } : r
        ),
        { id: w.shape.id, ...w.info, outline: b.outline },
      ],
      seams: [...good.seams, seam],
      furniture: [...good.furniture, ...w.furniture],
    };
    expect(validateInterior("titanic", interior, walk.deck)).toEqual([]);
  });
});

describe("ward bed counts", () => {
  it.each([0, -2, 2.5, Number.NaN])("rejects bedsPerSide %s", (n) => {
    expect(() => ward({ ...WARD, bedsPerSide: n })).toThrow(/bedsPerSide/);
  });
});
