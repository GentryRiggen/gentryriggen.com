import { KNOT_MS } from "../../sim/constants";
import { asphalt, heritage, HERITAGE_HIT_X } from "../../ships";
import { HERITAGE_RAM_SIDE_TOP_Z } from "../../ships/heritage";
import { bowOf } from "../bow";
import { ramOpenings, ramTargetAt } from "../openings";

/**
 * The Atlantic Asphalt's blow into the American Heritage (the spec's R4,
 * R6): the ram model on the two real specs, the riverboat pinned against
 * the wharf (`RamHit.pinned`), her side to deck 3 over deck 2's house
 * (`ramSideTopZ`: the tanker's stem reaches her deck 2 tier). Pinned, the
 * bow stops where her damage stops (its front at her centreline) and the
 * wharf and her far side take the rest. Her rammer's tip, crush and
 * approach are the model's (±1%), and her hole's rows in `heritage.ts` are
 * the model's hole split into her rooms and four bands (±10%).
 */

/** Her waterline, main deck and deck 2 over the keel: the bands' edges. */
const BANDS: readonly (readonly [number, number])[] = [
  [-Infinity, 2.3],
  [2.3, 3.6],
  [3.6, 6.5],
  [6.5, Infinity],
];
/** The band over her hull's top: deck 2's house (a box) takes it. */
const BOX_BAND = 3;

function realBlow() {
  return ramOpenings(heritage, bowOf(asphalt), {
    hitX: HERITAGE_HIT_X,
    side: "port",
    blow: { speedMs: 7 * KNOT_MS, angleDeg: 75 },
    targetSpeedMs: 0,
    pinned: true,
  });
}

/** Which band a height is in. */
function bandOf(z: number): number {
  return BANDS.findIndex(([zA, zB]) => z >= zA && z < zB);
}

/** The model's hole by room and band (over deck 2, the box there). */
function modelBands(): Map<string, number> {
  const { damage } = realBlow();
  const out = new Map<string, number>();
  const boxes = heritage.superstructure.map((b) => ({
    id: b.id!,
    fromX: b.fromX,
    toX: b.toX,
    box: true,
  }));
  const rooms = [
    ...heritage.compartments.map((c) => ({ ...c, box: false })),
    ...boxes.filter((b) => b.id === "deck2"),
  ];
  for (const c of rooms)
    BANDS.forEach(([zA, zB], band) => {
      if (c.box !== (band === BOX_BAND)) return;
      let area = 0;
      for (const row of damage.hole.rows) {
        const a = Math.max(c.fromX, HERITAGE_HIT_X + row.fromM);
        const b = Math.min(c.toX, HERITAGE_HIT_X + row.toM);
        const lo = Math.max(zA, row.zLow);
        const hi = Math.min(zB, row.zHigh);
        if (b <= a || hi <= lo) continue;
        area += (b - a) * (hi - lo);
      }
      if (area > 0.01) out.set(`${c.id}@${band}`, area);
    });
  return out;
}

/** Her real afternoon's openings by room and band (both stages summed). */
function specBands(): Map<string, number> {
  const out = new Map<string, number>();
  for (const o of heritage.realNight) {
    const key = `${o.compartmentId}@${bandOf(o.zLow)}`;
    out.set(key, (out.get(key) ?? 0) + o.areaM2);
  }
  return out;
}

describe("the Atlantic Asphalt's blow into the American Heritage", () => {
  it("is her rammer as the spec rules it", () => {
    const r = heritage.rammer!;
    expect(r.kind).toBe("asphalt");
    expect(r.hitX).toBe(HERITAGE_HIT_X);
    expect(r.side).toBe("port");
    expect(r.angleDeg).toBe(75);
    expect(r.speedKn).toBe(7);
    expect(r.path).toBe("straight");
    expect(r.holdS).toBe(40);
    expect(r.driftMs).toBe(0.15);
  });

  it("pins her bow's tip, crush and approach to the ram model's (±1%)", () => {
    const { damage } = realBlow();
    const r = heritage.rammer!;
    expect(damage.holed).toBe(true);
    expect(r.bowXM).toBeCloseTo(bowOf(asphalt).stemX, 1);
    expect(Math.abs(r.crushM! / damage.reachM - 1)).toBeLessThan(0.01);
    expect(Math.abs(r.approachM! / damage.approachM - 1)).toBeLessThan(0.01);
  });

  it("stops where her damage stops: the wharf and her far side take the rest", () => {
    const { damage } = realBlow();
    // Its front at her centreline, no farther (8 m: her half-beam), and
    // the surplus recorded, not driven into the tanker's bow.
    expect(damage.penetrationM).toBeLessThanOrEqual(heritage.beam / 2 + 1e-6);
    expect(damage.approachM).toBeLessThan(damage.penetrationM + 1);
    expect(damage.absorbedFraction).toBeLessThan(1);
    expect(damage.pinnedMJ).toBeGreaterThan(0);
    // The tanker's crushed bow: under 10 m of her 160 m, her fore peak.
    expect(damage.reachM).toBeLessThan(10);
  });

  it("meets her deck 2 tier, as the tanker's stem stands over her main deck", () => {
    const tg = ramTargetAt(heritage, HERITAGE_HIT_X, 0, true);
    expect(tg.sheerZ).toBe(HERITAGE_RAM_SIDE_TOP_Z(HERITAGE_HIT_X));
    // Her stem's top over the riverboat's keel (their waterlines level).
    const stemTop = heritage.draught + bowOf(asphalt).stemTopM;
    expect(stemTop).toBeCloseTo(8.6, 1);
    expect(tg.sheerZ).toBeGreaterThan(stemTop);
    const { damage, openings } = realBlow();
    expect(damage.hole.zHigh).toBeGreaterThan(6.5);
    expect(openings.some((o) => o.compartmentId === "deck2")).toBe(true);
  });

  it("gives her the model's hole, room by room and band by band (±10%)", () => {
    const model = modelBands();
    const spec = specBands();
    expect([...spec.keys()].sort()).toEqual([...model.keys()].sort());
    for (const [key, area] of model)
      expect(Math.abs(spec.get(key)! / area - 1)).toBeLessThan(0.1);
  });

  it("strikes harder pinned than free: the wharf took no way", () => {
    const pinned = realBlow().damage;
    const free = ramOpenings(heritage, bowOf(asphalt), {
      hitX: HERITAGE_HIT_X,
      side: "port",
      blow: { speedMs: 7 * KNOT_MS, angleDeg: 75 },
      targetSpeedMs: 0,
    }).damage;
    expect(pinned.energyMJ).toBeGreaterThan(free.energyMJ * 3);
  });
});
