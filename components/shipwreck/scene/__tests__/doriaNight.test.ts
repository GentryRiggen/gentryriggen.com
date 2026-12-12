import { DORIA_TIMES } from "@/lib/shipwreck/ships/doria";
import {
  ILE_COMES_S,
  ILE_GONE_M,
  ILE_LEAVES_S,
  ILE_STATION,
  doriaShownAt,
  ileLeftM,
  ilePoseInto,
  type IlePose,
} from "../doriaNight";

/** The Île de France round a Doria lying still at the origin. */
const at = (t: number): IlePose =>
  ilePoseInto({ x: 0, y: 0, yaw: 0 }, t, { x: 0, y: 0, yaw: 0, shown: 0 });

describe("the Île de France off the Andrea Doria", () => {
  it("keys her night to the story's clock", () => {
    expect(ILE_LEAVES_S).toBe(DORIA_TIMES.ileLeaves);
    expect(doriaShownAt(2, 0)).toBe(DORIA_TIMES.ileDeFrance);
  });

  it("is not there before she comes, and stands at her station by 2 AM", () => {
    expect(at(ILE_COMES_S - 1).shown).toBe(0);
    const p = at(DORIA_TIMES.ileDeFrance);
    expect(p.shown).toBe(1);
    expect(p.x).toBeCloseTo(ILE_STATION[0], 6);
    expect(p.y).toBeCloseTo(ILE_STATION[1], 6);
  });

  it("stays at her station until 5:45 AM, then steams away ahead", () => {
    expect(ileLeftM(ILE_LEAVES_S)).toBe(0);
    expect(at(ILE_LEAVES_S).x).toBeCloseTo(ILE_STATION[0], 6);
    const later = at(ILE_LEAVES_S + 30);
    expect(later.x).toBeGreaterThan(ILE_STATION[0]);
    expect(later.shown).toBe(1);
    // Never backwards.
    let last = 0;
    for (let t = ILE_LEAVES_S; t < DORIA_TIMES.planes; t += 5) {
      const m = ileLeftM(t);
      expect(m).toBeGreaterThanOrEqual(last);
      last = m;
    }
  });

  it("is gone into the haze long before the planes and her roll", () => {
    expect(ileLeftM(DORIA_TIMES.planes)).toBeGreaterThan(ILE_GONE_M);
    expect(at(DORIA_TIMES.planes).shown).toBe(0);
    expect(at(DORIA_TIMES.gone).shown).toBe(0);
  });
});
