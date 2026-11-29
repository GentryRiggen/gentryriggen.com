import type { WalkMap } from "../../walk/types";
import { SHIP_WALKS } from "../../walk/registry";
import { pointInPolygon, type V2 } from "../../walk";
import { doorway, PIECE_FOOTPRINT, pieceBlocker } from "../kit";
import { lusitania } from "../../ships/lusitania";
import { LUSITANIA_WALK } from "../../walk/lusitaniaDecks";
import {
  createRoomBuilder,
  domedSaloon,
  grandStaircase,
  houseDoors,
  houseFaceY,
  tableSet,
  ward,
  WARD_MIN_AISLE_M,
  type DomedSaloonParams,
} from "../liner";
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

const LOOK = {
  finish: "white-panel",
  floor: "carpet",
  lamp: "sconce",
} as const;
const SALOON: DomedSaloonParams = {
  prefix: "s",
  zone: "s",
  floorDeck: "D",
  galleryDeck: "C",
  x0: 50,
  x1: 70,
  halfY: 8.8,
  well: { x0: 56, x1: 64, halfY: 4.2 },
  stair: { widthM: 1.6, lengthM: 5 },
  ceilingM: 3.2,
  floorLook: LOOK,
  galleryLook: LOOK,
  wellLook: { ...LOOK, lamp: "dome" },
};

describe("domedSaloon", () => {
  const b = createRoomBuilder(lusitania);
  const out = domedSaloon(b, SALOON);
  const rooms = b.build();
  const room = (id: string) => rooms.find((r) => r.id === id)!;

  it("makes four floor strips, four gallery strips, the well and the stair", () => {
    expect(rooms.map((r) => r.id).sort()).toEqual(
      [
        ...["port", "starboard", "aft", "fwd"].flatMap((p) => [
          `s-floor-${p}`,
          `s-gallery-${p}`,
        ]),
        "s-well",
        "s-stair",
      ].sort()
    );
    expect(room("s-gallery-aft").deck).toBe("C");
    expect(room("s-floor-aft").deck).toBe("D");
    expect(room("s-stair").kind).toBe("flight");
  });

  it("opens every corner of both storeys, the well, and the stair's two ends", () => {
    // 4 corners x 2 storeys, 4 round the well, 2 for the stair.
    expect(b.seams).toHaveLength(14);
    for (const m of b.seams) expect(m.a.startsWith("s-")).toBe(true);
  });

  it("cuts the well's floor back to let the stair's foot down", () => {
    const xs = room("s-well").outline.map((p) => p[0]);
    expect(Math.max(...xs)).toBe(64);
    expect(room("s-well").outline).toContainEqual([61, 2.6]);
    const stair = room("s-stair");
    expect(stair.ramp?.dropM).toBeCloseTo(b.step("C", "D"), 9);
  });

  it("rises the well to the gallery's ceiling and hangs one dome", () => {
    expect(room("s-well").ceilingM).toBeCloseTo(b.step("C", "D") + 3.2, 9);
    expect(out.furniture).toHaveLength(1);
    expect(out.furniture[0].piece).toBe("dome");
  });

  it("throws when the stair does not fit the well", () => {
    expect(() =>
      domedSaloon(createRoomBuilder(lusitania), {
        ...SALOON,
        stair: { widthM: 1.6, lengthM: 9 },
      })
    ).toThrow(/stair does not fit/);
  });
});

describe("tableSet", () => {
  it("is a blocking table with a chair on each asked side, facing it", () => {
    const set = tableSet("r", [10, 5]);
    expect(set.filter((f) => f.piece === "table" && f.blocks)).toHaveLength(1);
    const chairs = set.filter((f) => f.piece === "chair");
    expect(chairs).toHaveLength(4);
    expect(chairs.some((c) => c.blocks)).toBe(false);
    expect(tableSet("r", [0, 0], ["w", "e"]).length).toBe(3);
  });
});

describe("houseDoors", () => {
  it("reads the house's face off the deck map and stands 0.45 m off it", () => {
    const face = houseFaceY(LUSITANIA_WALK, "boat-deck", 38);
    expect(face).toBeGreaterThan(9);
    const [port, starboard] = houseDoors({
      prefix: "d",
      area: "boat-deck",
      room: "gs-boat",
      x: 38,
      insideY: 8.1,
      deck: LUSITANIA_WALK,
    });
    expect(port.id).toBe("d-port");
    expect(port.from.at).toEqual([38, face + 0.45]);
    expect(starboard.from.at).toEqual([38, -(face + 0.45)]);
    expect(starboard.to).toEqual({ area: "gs-boat", at: [38, -8.1] });
    expect(port.kind).toBe("door");
  });

  it("throws where no house stands", () => {
    expect(() => houseFaceY(LUSITANIA_WALK, "boat-deck", 200)).toThrow(
      /no house/
    );
  });

  // A deck 10 m wide each side, a house ±4 m, a davit foot by the port rail.
  const toy = (footY: number): WalkMap => ({
    ship: "lusitania",
    areas: [
      {
        id: "deck",
        deck: "Boat",
        outline: [
          [-10, -10],
          [10, -10],
          [10, 10],
          [-10, 10],
        ],
      } as WalkMap["areas"][number],
    ],
    blockers: [
      { kind: "box", area: "deck", min: [-5, -4], max: [5, 4] },
      { kind: "box", area: "deck", min: [-1, footY], max: [1, footY + 1] },
    ] as WalkMap["blockers"],
    stairs: [],
    spawn: { area: "deck", at: [0, 0], yaw: 0 },
  });
  const doors = (map: WalkMap) =>
    houseDoors({
      prefix: "d",
      area: "deck",
      room: "r",
      x: 0,
      insideY: 3,
      deck: map,
    });

  it("takes the house, not a davit foot to one side", () => {
    expect(houseFaceY(toy(8), "deck", 0)).toBe(4);
    expect(doors(toy(8))[0].from.at).toEqual([0, 4.45]);
  });

  it("throws when a door's outside end is against a blocker", () => {
    expect(() => doors(toy(4.6))).toThrow(/against a blocker/);
  });
});

describe("grandStaircase with a lift core", () => {
  const stair = (core?: { depthM: number; lobbyM: number }) => {
    const b = createRoomBuilder(lusitania);
    grandStaircase(b, {
      prefix: "g",
      aftX: 36,
      turnX: 41.5,
      fwdX: 47.5,
      wellHalfY: 3.4,
      broadHalfY: 1.6,
      core,
      decks: [
        {
          deck: "Boat",
          foyer: { x0: 30, halfY: 8 },
          ceilingM: 4,
          look: LOOK,
        },
        { deck: "B", foyer: { x0: 28, halfY: 8 }, ceilingM: 2.6, look: LOOK },
      ],
    });
    return b;
  };

  it("stops the landing short of the well's forward wall and adds a lobby a deck", () => {
    const withCore = stair({ depthM: 2.4, lobbyM: 4 });
    const landing = withCore
      .build()
      .find((r) => r.id === "g-flight-boat-b-landing")!;
    expect(Math.max(...landing.outline.map((p) => p[0]))).toBeCloseTo(45.1, 9);
    const lobby = withCore.build().find((r) => r.id === "g-lobby-b")!;
    expect(lobby.outline).toEqual(
      expect.arrayContaining([
        [47.5, -8],
        [51.5, 8],
      ])
    );
    // Each lobby opens onto both arms of its foyer.
    expect(
      withCore.seams.filter((m) => m.b === "g-lobby-b" || m.a === "g-lobby-b")
    ).toHaveLength(2);
  });

  it("leaves the plain staircase as it was", () => {
    const plain = stair();
    const ids = plain.build().map((r) => r.id);
    expect(ids.some((id) => id.includes("lobby"))).toBe(false);
    const landing = plain
      .build()
      .find((r) => r.id === "g-flight-boat-b-landing")!;
    expect(Math.max(...landing.outline.map((p) => p[0]))).toBe(47.5);
  });
});
