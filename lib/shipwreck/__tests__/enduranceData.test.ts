import {
  ENDURANCE_CARGO_OFF,
  ENDURANCE_DISPLACEMENT_T,
  ENDURANCE_KG,
  ENDURANCE_LIVERIES,
  ENDURANCE_SPACES,
  ENDURANCE_TIMBER_M3,
  endurance,
} from "../ships/endurance";
import { buildHull, hullSlice } from "../sim/geometry";
import { hydrostatics } from "../sim/hydrostatics";

/**
 * The Endurance's data (header of ships/endurance.ts, spec R1–R5, R12):
 * her displacement and permeabilities recomputed from her hull, and what
 * came off her (`cargoOff`) in the spaces that held it.
 */

const hull = buildHull(endurance);
const SEA_T_PER_M3 = 1.025;

describe("the Endurance's data", () => {
  it("displaces 617 t at her 3.5 m draught, level (LCG over LCB)", () => {
    const h = hydrostatics(hullSlice(hull, -100, 100), {
      heave: -endurance.draught,
      pitch: 0,
      roll: 0,
    });
    expect(h.volume * SEA_T_PER_M3).toBeCloseTo(ENDURANCE_DISPLACEMENT_T, -1);
    expect(endurance.displacementT).toBe(ENDURANCE_DISPLACEMENT_T);
    expect(h.cb.x).toBeCloseTo(endurance.lcg, 1);
  });

  it("keeps her KG in its range (2.7–3.1 m)", () => {
    expect(ENDURANCE_KG).toBeGreaterThanOrEqual(2.7);
    expect(ENDURANCE_KG).toBeLessThanOrEqual(3.1);
  });

  it("lets the sea fill each space but its timber and what she carried", () => {
    const timber = Object.values(ENDURANCE_SPACES).reduce(
      (s, v) => s + v.timberM3,
      0
    );
    expect(timber).toBeCloseTo(ENDURANCE_TIMBER_M3, 0);
    for (const c of endurance.compartments) {
      const space = ENDURANCE_SPACES[c.id as keyof typeof ENDURANCE_SPACES];
      const gross = hullSlice(hull, c.fromX, c.toX).capacity;
      const open = 1 - (space.timberM3 + space.carriedM3) / gross;
      expect(c.permeability).toBe(space.permeability);
      expect(Math.abs(space.permeability - open)).toBeLessThan(0.02);
    }
  });

  it("takes off only what was aboard, from the space that held it", () => {
    const fromSpace = new Map<string, number>();
    for (const o of ENDURANCE_CARGO_OFF) {
      expect(o.massT).toBeGreaterThan(0);
      expect(o.t).toBeGreaterThan(0);
      expect(o.what.length).toBeGreaterThan(5);
      if (o.compartmentId === undefined) continue;
      const c = endurance.compartments.find((k) => k.id === o.compartmentId)!;
      expect(o.x).toBeGreaterThanOrEqual(c.fromX);
      expect(o.x).toBeLessThanOrEqual(c.toX);
      fromSpace.set(c.id, (fromSpace.get(c.id) ?? 0) + (o.volumeM3 ?? 0));
    }
    for (const [id, m3] of fromSpace)
      expect(m3).toBeLessThan(
        ENDURANCE_SPACES[id as keyof typeof ENDURANCE_SPACES].carriedM3
      );
  });

  it("has her two real paints and five fun ones", () => {
    expect(ENDURANCE_LIVERIES.filter((l) => l.default)).toHaveLength(1);
    expect(ENDURANCE_LIVERIES.filter((l) => !l.fun)).toHaveLength(2);
    expect(ENDURANCE_LIVERIES.filter((l) => l.fun)).toHaveLength(5);
  });
});
