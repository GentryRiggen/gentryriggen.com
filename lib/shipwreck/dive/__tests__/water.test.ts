import { DIVE_SITES, siteFor } from "../sites";
import type { DiveSite } from "../types";
import { arrivalOffM } from "../lie";
import { DEPTH_THIN, diveWater } from "../water";

const site = (s: DiveSite | undefined): DiveSite => {
  if (!s) throw new Error("missing site");
  return s;
};

describe("diveWater", () => {
  it("is black at the Titanic, lit only by a whisper of fill", () => {
    const w = diveWater(site(DIVE_SITES.titanic), 3800);
    expect(w.sun).toBe(0);
    expect(w.ambient).toBeLessThanOrEqual(0.05);
    expect(w.ambient).toBeGreaterThan(0);
    expect(w.lamp).toBeGreaterThan(0.5);
  });

  it("leaves the Lusitania a little daylight, less than near the top", () => {
    const lus = diveWater(site(DIVE_SITES.lusitania), 93);
    const shallow = diveWater(site(DIVE_SITES.titanic), 10);
    expect(lus.sun).toBeGreaterThan(0);
    expect(lus.sun).toBeLessThan(shallow.sun);
  });

  it("never thins the fog or brightens with depth", () => {
    for (const s of Object.values(DIVE_SITES)) {
      if (!s) continue;
      let prev = diveWater(s, 0);
      for (let d = 5; d <= Math.max(400, s.realDepthM); d += 5) {
        const w = diveWater(s, d);
        expect(w.density).toBeGreaterThanOrEqual(prev.density);
        expect(w.sun).toBeLessThanOrEqual(prev.sun);
        expect(w.ambient).toBeLessThanOrEqual(prev.ambient + 1e-12);
        prev = w;
      }
    }
  });

  it("sees as far as the site says at her real depth", () => {
    for (const s of Object.values(DIVE_SITES)) {
      if (!s) continue;
      const w = diveWater(s, s.realDepthM);
      expect(w.visibilityM).toBe(s.water.visibilityM);
      expect(w.lampRangeM).toBeGreaterThan(0);
      expect(w.fog).toBeGreaterThanOrEqual(0);
      expect(w.fog).toBeLessThanOrEqual(0xffffff);
      // 95% fogged at the visibility (FogExp2), or where murkier water
      // would leave the arrival in the dark, at its stand-off / 0.6.
      const fogM = Math.max(w.visibilityM, arrivalOffM(w.visibilityM) / 0.6);
      expect(Math.exp(-((w.density * fogM) ** 2))).toBeCloseTo(0.05, 3);
    }
  });

  it("shows her plating at the arrival, even in the Lusitania's 5 m water (R10)", () => {
    for (const s of Object.values(DIVE_SITES)) {
      if (!s) continue;
      const w = diveWater(s, s.realDepthM);
      const off = arrivalOffM(w.visibilityM);
      // No more fogged at the arrival than a clear site's (0.6 of 95%'s).
      const fogged = 1 - Math.exp(-((w.density * off) ** 2));
      expect(fogged).toBeLessThanOrEqual(
        1 - Math.exp(-((0.6 * 1.7308) ** 2)) + 1e-3
      );
      // The lamp reaches well past the arrival.
      expect(w.lampRangeM).toBeGreaterThanOrEqual(2 * off);
    }
    const lus = site(DIVE_SITES.lusitania);
    expect(lus.water.visibilityM).toBe(5);
    expect(arrivalOffM(5)).toBe(6);
    // Her lamp works harder (her site's lampScale), the others' as before.
    const base = diveWater(
      { ...lus, water: { ...lus.water, lampScale: undefined } },
      93
    );
    expect(diveWater(lus, 93).lamp).toBeCloseTo(base.lamp * 3, 12);
    const tit = site(DIVE_SITES.titanic);
    expect(diveWater(tit, 3800).lamp).toBe(1);
  });

  it("thickens a little with depth in the black, down to her real depth", () => {
    const s = site(DIVE_SITES.titanic);
    const gone = s.water.lightGoneM;
    const atGone = diveWater(s, gone);
    const halfway = diveWater(s, (gone + s.realDepthM) / 2);
    const wreck = diveWater(s, s.realDepthM);
    expect(atGone.density).toBeCloseTo(wreck.density * (1 - DEPTH_THIN), 12);
    expect(halfway.density).toBeGreaterThan(atGone.density);
    expect(wreck.density).toBeGreaterThan(halfway.density);
    // Held past her real depth (a deeper floor in another ship's run).
    expect(diveWater(s, s.realDepthM + 500).density).toBe(wreck.density);
    // A wreck lying in daylight: no cue.
    const shallow = site(DIVE_SITES.concordia);
    expect(diveWater(shallow, 2).density).toBe(
      diveWater(shallow, shallow.realDepthM).density
    );
  });

  it("works for the plain fallback site and odd depths", () => {
    const s = siteFor("olympic" as never, 300);
    for (const d of [-5, 0, 300, 1e6, Number.NaN]) {
      const w = diveWater(s, d);
      for (const v of Object.values(w)) expect(Number.isFinite(v)).toBe(true);
    }
  });
});
