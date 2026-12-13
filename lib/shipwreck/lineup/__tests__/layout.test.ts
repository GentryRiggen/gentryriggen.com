import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { HERITAGE_WHEEL_AFT_X } from "@/lib/shipwreck/ships/heritage";
import { LANDMARKS, landmark } from "../landmarks";
import {
  LIE_GAP_M,
  hitTest,
  layoutLineup,
  LINEUP_SISTERS,
  lineupShips,
  profileTop,
  rowBounds,
  type Placed,
} from "../layout";

const ships = (placed: Placed[]) =>
  placed.filter((p) => p.item.kind === "ship");
const byId = (placed: Placed[], id: string) => {
  const p = placed.find((q) => q.item.id === id);
  if (!p) throw new Error(`no ${id}`);
  return p;
};
const outer = (p: Placed) => ({
  x0: Math.min(...p.boxes.map((b) => b.x0)),
  x1: Math.max(...p.boxes.map((b) => b.x1)),
  y0: Math.min(...p.boxes.map((b) => b.y0)),
  y1: Math.max(...p.boxes.map((b) => b.y1)),
});

describe("lineupShips", () => {
  it("has every ship in the registry once, longest first", () => {
    const list = lineupShips();
    expect(list.map((s) => s.id).sort()).toEqual([...SHIP_IDS].sort());
    // Longest first, but for a sister moved next to hers.
    const rest = list.filter((s) => !(s.id in LINEUP_SISTERS));
    for (let i = 1; i < rest.length; i++)
      expect(rest[i - 1].loa).toBeGreaterThanOrEqual(rest[i].loa);
  });

  it("stands the two Queens side by side, the Queen Mary after her sister", () => {
    const ids = lineupShips().map((s) => s.id);
    expect(ids.indexOf("mary")).toBe(ids.indexOf("elizabeth") + 1);
  });

  it("keeps the registry order for ships of the same length", () => {
    const ids = lineupShips().map((s) => s.id);
    // The Titanic and her sister are both 269.1 m.
    expect(getShip("titanic").loa).toBe(getShip("britannic").loa);
    expect(ids.indexOf("titanic")).toBeLessThan(ids.indexOf("britannic"));
  });
});

describe("every ship's data", () => {
  // The row lays a ship out by her length overall; her model spans her
  // stations. A new ship whose stations overhang her loa would run into
  // the next gap, so they must agree.
  it("has stations from stern to stem spanning her length overall", () => {
    for (const id of SHIP_IDS) {
      const s = getShip(id);
      // The American Heritage's paddlewheel overhangs her transom: her
      // length overall counts it, and her model draws it there.
      const first = id === "heritage" ? HERITAGE_WHEEL_AFT_X : s.stations[0].x;
      const last = s.stations[s.stations.length - 1].x;
      expect(last).toBeGreaterThan(first);
      expect(Math.abs(last - first - s.loa)).toBeLessThan(0.5);
    }
  });
});

describe("layoutLineup lying", () => {
  const placed = layoutLineup("lie");

  it("places every ship and every landmark", () => {
    const ids = placed.map((p) => p.item.id);
    for (const id of SHIP_IDS) expect(ids).toContain(id);
    for (const l of LANDMARKS) expect(ids).toContain(l.id);
  });

  it("gives each ship her true length and floats her at her draught", () => {
    for (const p of ships(placed)) {
      const spec = getShip(p.item.shipId!);
      const b = outer(p);
      expect(b.x1 - b.x0).toBeCloseTo(spec.loa, 6);
      expect(b.y0).toBeCloseTo(-spec.draught, 6);
      expect(b.y1).toBeCloseTo(profileTop(spec) - spec.draught, 6);
      expect(p.angle).toBe(0);
      expect(p.x).toBeCloseTo(b.x0, 6);
      expect(p.y).toBeCloseTo(-spec.draught, 6);
    }
  });

  it("lines the ships up in the sea, a gap apart, never overlapping", () => {
    const row = ships(placed);
    expect(outer(row[0]).x0).toBeGreaterThan(0);
    for (let i = 1; i < row.length; i++)
      expect(outer(row[i]).x0 - outer(row[i - 1]).x1).toBeCloseTo(LIE_GAP_M, 6);
  });

  it("puts the land's landmarks left of the shore and the whale in the sea", () => {
    for (const id of ["field", "bus", "esb"])
      expect(outer(byId(placed, id)).x1).toBeLessThan(0);
    const whale = outer(byId(placed, "whale"));
    expect(whale.x0).toBeGreaterThan(0);
    expect(whale.y1).toBeLessThan(0);
    expect(whale.x1).toBeLessThan(outer(ships(placed)[0]).x0);
  });

  it("gives the landmarks their sourced sizes", () => {
    const esb = outer(byId(placed, "esb"));
    expect(esb.y1).toBeCloseTo(443.18, 2);
    expect(esb.y0).toBe(0);
    const bus = outer(byId(placed, "bus"));
    expect(bus.x1 - bus.x0).toBeCloseTo(12.0904, 6);
    const field = outer(byId(placed, "field"));
    expect(field.x1 - field.x0).toBeCloseTo(109.728, 3);
    const whale = outer(byId(placed, "whale"));
    expect(whale.x1 - whale.x0).toBeCloseTo(30, 6);
    expect(landmark("esb").roofM).toBeCloseTo(381, 0);
  });
});

describe("layoutLineup standing", () => {
  const placed = layoutLineup("stand");
  const row = ships(placed);

  it("stands every ship on her stern, as tall as she is long", () => {
    for (const p of row) {
      const spec = getShip(p.item.shipId!);
      const b = outer(p);
      expect(p.angle).toBeCloseTo(Math.PI / 2, 9);
      expect(b.y0).toBe(0);
      expect(b.y1).toBeCloseTo(spec.loa, 6);
      expect(b.x1 - b.x0).toBeCloseTo(profileTop(spec), 6);
      // The pivot (stern, keel) is the box's right edge: decks face left.
      expect(p.x).toBeCloseTo(b.x1, 6);
      expect(p.y).toBe(0);
    }
  });

  it("stands the longest ship nearest the Empire State Building, none overlapping", () => {
    expect(row[0].item.id).toBe(lineupShips()[0].id);
    const esb = outer(byId(placed, "esb"));
    expect(outer(row[0]).x0).toBeGreaterThan(esb.x1);
    for (let i = 1; i < row.length; i++)
      expect(outer(row[i]).x0).toBeGreaterThan(outer(row[i - 1]).x1);
  });

  it("keeps the landmarks where they were", () => {
    const lying = layoutLineup("lie");
    for (const l of LANDMARKS)
      expect(byId(placed, l.id).boxes).toEqual(byId(lying, l.id).boxes);
  });
});

describe("rowBounds", () => {
  it("holds everything, the skyscraper's tip included", () => {
    for (const mode of ["lie", "stand"] as const) {
      const placed = layoutLineup(mode);
      const b = rowBounds(placed);
      for (const p of placed) {
        const o = outer(p);
        expect(b.x0).toBeLessThan(o.x0);
        expect(b.x1).toBeGreaterThan(o.x1);
        expect(b.y0).toBeLessThan(o.y0);
        expect(b.y1).toBeGreaterThan(o.y1);
      }
    }
  });

  it("is narrower standing than lying", () => {
    const lie = rowBounds(layoutLineup("lie"));
    const stand = rowBounds(layoutLineup("stand"));
    expect(stand.x1).toBeLessThan(lie.x1);
  });
});

describe("hitTest", () => {
  const placed = layoutLineup("lie");

  it("finds the ship under a point on her hull", () => {
    const t = byId(placed, "titanic");
    const b = outer(t);
    expect(hitTest(placed, (b.x0 + b.x1) / 2, 0)?.item.id).toBe("titanic");
  });

  it("finds nothing in the open sea between two ships", () => {
    const row = ships(placed);
    const x = (outer(row[0]).x1 + outer(row[1]).x0) / 2;
    expect(hitTest(placed, x, 0)).toBeNull();
  });

  it("finds nothing in the sky beside the skyscraper's mast", () => {
    const esb = outer(byId(placed, "esb"));
    expect(hitTest(placed, esb.x0 + 2, 420)).toBeNull();
    expect(hitTest(placed, (esb.x0 + esb.x1) / 2, 420)?.item.id).toBe("esb");
  });

  it("forgives a finger a little short of a small thing", () => {
    const bus = outer(byId(placed, "bus"));
    expect(hitTest(placed, bus.x1 + 1, 1, 2)?.item.id).toBe("bus");
    expect(hitTest(placed, bus.x1 + 1, 1, 0)).toBeNull();
  });
});
