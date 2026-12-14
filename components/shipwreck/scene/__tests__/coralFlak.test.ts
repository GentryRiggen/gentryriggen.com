import { lexington } from "@/lib/shipwreck/ships/lexington";
import {
  AA_FROM,
  AA_TO,
  FLAK_EVERY_S,
  FLAK_LIFE_S,
  TRACER_RANGE_M,
  aaGuns,
  flakBorn,
  flakPlace,
  tracerRound,
} from "../coralMoments";

describe("the Lexington's anti-aircraft fire (coralMoments)", () => {
  it("fires from her own guns, on her, above the sea", () => {
    const guns = aaGuns(lexington);
    expect(guns).toHaveLength(4);
    for (const [x, y, z] of guns) {
      expect(Math.abs(x)).toBeLessThan(lexington.lbp / 2);
      expect(Math.abs(y)).toBeLessThan(lexington.beam / 2 + 1);
      expect(z).toBeGreaterThan(5);
    }
  });

  it("bursts a shell in each slot in turn, each standing its life", () => {
    const n = 24;
    for (const t of [AA_FROM, 0, 50.3, AA_TO]) {
      let live = 0;
      for (let i = 0; i < n; i += 1) {
        const born = flakBorn(i, n, t);
        if (born === null) continue;
        live += 1;
        expect(born).toBeLessThanOrEqual(t);
        expect(t - born).toBeLessThanOrEqual(FLAK_LIFE_S);
      }
      // About one a FLAK_EVERY_S, each standing FLAK_LIFE_S.
      expect(live).toBeGreaterThanOrEqual(
        Math.floor(FLAK_LIFE_S / FLAK_EVERY_S) - 1
      );
    }
  });

  it("bursts near the plane, behind it or beside it", () => {
    const out: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < 40; i += 1) {
      flakPlace([100, 50, 500, 0.4], i * 0.55, i, out);
      expect(Math.hypot(out[0] - 100, out[1] - 50, out[2] - 500)).toBeLessThan(
        140
      );
    }
  });

  it("sends tracers only at planes in range, in bursts", () => {
    expect(tracerRound(0, 0, 8, 10, TRACER_RANGE_M + 1)).toBe(-1);
    let on = 0;
    let off = 0;
    for (let t = 0; t < 30; t += 0.05) {
      const u = tracerRound(1, 3, 8, t, 600);
      if (u < 0) off += 1;
      else {
        on += 1;
        expect(u).toBeLessThanOrEqual(1);
      }
    }
    expect(on).toBeGreaterThan(0);
    expect(off).toBeGreaterThan(0);
  });
});
