import { SHIP_IDS, specFor } from "@/lib/shipwreck/ships";
import { normandie, NORMANDIE_HOSES } from "@/lib/shipwreck/ships/normandie";
import { QUALITY_TIERS } from "@/lib/shipwreck/playback";
import {
  anyHoseOn,
  arcPlans,
  arcPoint,
  FIRE_COUNTS,
  fireBoxesOf,
  fireboatAway,
  fireboatSpots,
  fireOutT,
  fireSpots,
  flameIntensity,
  hoseStrength,
  smokeIntensity,
  spotLevel,
  windToThree,
} from "../fireEffects";
import {
  LANDMARKS,
  PIER88_HEADING_DEG,
  pierGround,
  pierLayout,
  SKYLINE_BLOCKS,
  skylineBlocks,
} from "../pierLayout";

const OUT = fireOutT(NORMANDIE_HOSES);
const PIER = pierLayout(normandie);
const PIER_SPOTS = {
  apronY: PIER.apronY,
  roofZ: PIER.ridgeZ,
  deckZ: PIER.deckZ,
};

describe("the fire's timeline", () => {
  it("is out at 8 PM, when her hoses stop", () => {
    expect(OUT).toBe(19800);
    expect(fireOutT(undefined)).toBe(0);
    expect(fireOutT([])).toBe(0);
  });

  it("burns small at 2:30 PM, full at the hour, down after 5:45 PM, out at 8 PM", () => {
    expect(flameIntensity(-1, OUT)).toBe(0);
    const start = flameIntensity(0, OUT);
    expect(start).toBeGreaterThan(0);
    expect(start).toBeLessThan(0.3);
    expect(flameIntensity(1800, OUT)).toBeGreaterThan(start);
    expect(flameIntensity(3600, OUT)).toBeCloseTo(1, 9);
    expect(flameIntensity(10000, OUT)).toBeCloseTo(1, 9);
    // Under control about 5:45–6 PM: a smoulder by 6 PM.
    expect(flameIntensity(12600, OUT)).toBeLessThan(0.3);
    expect(flameIntensity(19000, OUT)).toBeLessThan(0.05);
    for (const t of [19800, 19801, 25000, 40000])
      expect(flameIntensity(t, OUT)).toBe(0);
    // Never more than full, never negative.
    for (let t = -100; t < 30000; t += 97) {
      const v = flameIntensity(t, OUT);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it("has no fire without hoses (every other story)", () => {
    expect(flameIntensity(3600, 0)).toBe(0);
    expect(smokeIntensity(3600, 0)).toBe(0);
  });

  it("smokes with the flames, hangs on after the control, gone half an hour after 8 PM", () => {
    expect(smokeIntensity(3600, OUT)).toBeCloseTo(1, 9);
    expect(smokeIntensity(14000, OUT)).toBeGreaterThan(
      flameIntensity(14000, OUT)
    );
    expect(smokeIntensity(19900, OUT)).toBeGreaterThan(0);
    expect(smokeIntensity(OUT + 1800, OUT)).toBe(0);
    expect(smokeIntensity(40000, OUT)).toBe(0);
  });
});

describe("where she burns", () => {
  it("burns her promenade, boat and sun decks (her hoses' boxes)", () => {
    const boxes = fireBoxesOf(normandie);
    expect(boxes).toHaveLength(3);
    expect(boxes.map((b) => b.level).sort()).toEqual([0, 1, 2]);
    // The promenade deck is the lowest.
    const ids = normandie.superstructure.filter((b) =>
      ["promenade", "boat", "sun"].includes(b.id ?? "")
    );
    expect(Math.min(...boxes.map((b) => b.topZ))).toBe(
      Math.min(...ids.map((b) => b.topZ))
    );
  });

  it("starts amidships on the promenade deck and spreads forward within the hour", () => {
    const spots = fireSpots(normandie, FIRE_COUNTS.high.flames);
    expect(spots).toHaveLength(FIRE_COUNTS.high.flames);
    const boxes = fireBoxesOf(normandie);
    const lo = Math.min(...boxes.map((b) => b.fromX));
    const hi = Math.max(...boxes.map((b) => b.toX));
    for (const s of spots) {
      expect(s.x).toBeGreaterThanOrEqual(lo);
      expect(s.x).toBeLessThanOrEqual(hi);
    }
    // The first to catch: near midships, on the lowest burning deck.
    const first = spots.reduce((a, b) => (b.startT < a.startT ? b : a));
    expect(Math.abs(first.x)).toBeLessThan(30);
    // Forward of midships everything has caught within the hour.
    for (const s of spots.filter((x) => x.x > 0))
      expect(s.startT).toBeLessThanOrEqual(3600);
    // At 2:35 PM little has caught; at 3:30 PM most of her.
    const lit = (t: number) =>
      spots.filter((s) => spotLevel(s, t, OUT) > 0).length;
    expect(lit(300)).toBeLessThan(spots.length * 0.25);
    expect(lit(3600)).toBeGreaterThan(spots.length * 0.6);
    expect(lit(OUT + 1)).toBe(0);
  });

  it("places another ship's fire on her own decks (a crossover)", () => {
    for (const id of SHIP_IDS) {
      if (id === "normandie") continue;
      const spec = specFor(id, "normandie");
      const spots = fireSpots(spec, 40);
      expect(spots.length).toBe(40);
      const top = Math.max(...spec.superstructure.map((b) => b.topZ));
      // Her widest box's side (the Icon's overhang their sides out).
      const wide =
        spec.beam / 2 +
        Math.max(0, ...spec.superstructure.map((b) => b.overhangM ?? 0));
      for (const s of spots) {
        expect(Number.isFinite(s.x)).toBe(true);
        expect(Math.abs(s.y)).toBeLessThanOrEqual(wide + 0.5);
        expect(s.z).toBeLessThanOrEqual(top + 1);
        expect(s.z).toBeGreaterThan(0);
      }
    }
  });
});

describe("the hoses", () => {
  it("draws arcs only while a hose runs", () => {
    expect(anyHoseOn(undefined)).toBe(false);
    expect(anyHoseOn([0, 0])).toBe(false);
    expect(anyHoseOn([0.2, 0])).toBe(true);
    const real = NORMANDIE_HOSES.map((h) => h.m3s);
    expect(hoseStrength(real, NORMANDIE_HOSES, 0)).toBeCloseTo(1, 9);
    expect(hoseStrength([0, 0], NORMANDIE_HOSES, 0)).toBe(0);
    expect(hoseStrength(undefined, NORMANDIE_HOSES, 1)).toBe(0);
    // "A lot of water" runs harder, never past 1.5.
    expect(
      hoseStrength(
        real.map((v) => v * 3),
        NORMANDIE_HOSES,
        1
      )
    ).toBe(1.5);
  });

  it("plays the fireboats on her port side and the pier on her starboard side", () => {
    const plans = arcPlans(normandie, FIRE_COUNTS.high, PIER_SPOTS);
    const port = NORMANDIE_HOSES.findIndex((h) => h.side === "port");
    const stbd = NORMANDIE_HOSES.findIndex((h) => h.side === "starboard");
    const boats = plans.filter((p) => p.hose === port);
    const pier = plans.filter((p) => p.hose === stbd);
    expect(boats).toHaveLength(
      FIRE_COUNTS.high.fireboats * FIRE_COUNTS.high.monitors
    );
    expect(pier).toHaveLength(FIRE_COUNTS.high.pierArcs);
    for (const p of boats) {
      expect(p.boat).not.toBeNull();
      expect(p.from[1]).toBeGreaterThan(normandie.beam / 2); // + port
      expect(p.aim[1]).toBeGreaterThanOrEqual(0);
    }
    for (const p of pier) {
      expect(p.boat).toBeNull();
      expect(p.from[1]).toBeLessThan(-normandie.beam / 2); // − starboard
      expect(p.aim[1]).toBeLessThanOrEqual(0);
      // Onto her upper decks.
      expect(p.aim[2]).toBeGreaterThan(28);
    }
  });

  it("draws fewer at lower tiers", () => {
    const n = (q: (typeof QUALITY_TIERS)[number]) =>
      arcPlans(normandie, FIRE_COUNTS[q], PIER_SPOTS).length;
    expect(n("high")).toBeGreaterThan(n("medium"));
    expect(n("medium")).toBeGreaterThan(n("low"));
    for (const k of ["flames", "smoke", "skyline", "arcSegments"] as const) {
      expect(FIRE_COUNTS.high[k]).toBeGreaterThan(FIRE_COUNTS.medium[k]);
      expect(FIRE_COUNTS.medium[k]).toBeGreaterThan(FIRE_COUNTS.low[k]);
    }
    for (const q of QUALITY_TIERS) {
      expect(FIRE_COUNTS[q].steam).toBeLessThan(FIRE_COUNTS[q].smoke);
      expect(FIRE_COUNTS[q].skyline).toBeLessThanOrEqual(SKYLINE_BLOCKS);
    }
  });

  it("arcs rise over both ends and land where aimed", () => {
    const a = [0, 9, -40];
    const b = [10, 35, 0];
    const out = [0, 0, 0];
    expect(arcPoint(a, b, 6, 0, out)).toEqual(a);
    expect(arcPoint(a, b, 6, 1, out)).toEqual(b);
    const mid = arcPoint(a, b, 6, 0.6, [0, 0, 0]);
    expect(mid[1]).toBeGreaterThan(35);
  });

  it("keeps the fireboats off her side and backs them away after 8 PM", () => {
    const spots = fireboatSpots(normandie, 3);
    for (const s of spots) expect(s.y).toBeGreaterThan(normandie.beam / 2 + 20);
    expect(fireboatAway(10000, OUT)).toBe(0);
    expect(fireboatAway(OUT, OUT)).toBe(0);
    expect(fireboatAway(OUT + 3600, OUT)).toBeGreaterThan(100);
  });

  it("leans the smoke with the north-west wind: forward and over the pier", () => {
    const [x, z] = windToThree(PIER88_HEADING_DEG);
    expect(Math.hypot(x, z)).toBeCloseTo(1, 9);
    // Toward her bow (+x) and her starboard side (three +z).
    expect(x).toBeGreaterThan(0.8);
    expect(z).toBeGreaterThan(0);
  });
});

describe("Pier 88 and Manhattan", () => {
  it("lies along her starboard side, its head past her bow", () => {
    const stem = Math.max(...normandie.stations.map((s) => s.x));
    const stern = Math.min(...normandie.stations.map((s) => s.x));
    expect(PIER.apronY).toBeLessThan(-normandie.beam / 2);
    expect(PIER.apronY).toBeGreaterThan(-normandie.beam / 2 - 5);
    expect(PIER.x1).toBeGreaterThan(stem);
    // About her length: her stern a little past its outer end.
    expect(PIER.x0).toBeLessThan(stern + 40);
    expect(PIER.shedNearY).toBeLessThan(PIER.apronY);
    expect(PIER.lampXs.length).toBeGreaterThan(8);
  });

  it("keeps the camera over the shed, the deck and the streets", () => {
    const g = pierGround(PIER, normandie.seaDepthM);
    const mid = (PIER.x0 + PIER.x1) / 2;
    // three z = −y.
    expect(g(mid, -(PIER.shedNearY - 4))).toBe(PIER.ridgeZ);
    expect(g(mid, -(PIER.apronY - 1))).toBe(PIER.deckZ);
    expect(g(mid, 0)).toBe(-normandie.seaDepthM);
    expect(g(mid, -60)).toBe(-normandie.seaDepthM); // the slip, to port
    expect(g(PIER.x1 + 100, 0)).toBeGreaterThan(0);
  });

  it("builds Manhattan behind her bow with its landmarks first", () => {
    const blocks = skylineBlocks(PIER.x1);
    expect(blocks).toHaveLength(SKYLINE_BLOCKS);
    for (const b of blocks) {
      expect(b.x).toBeGreaterThan(PIER.x1);
      expect(b.h).toBeGreaterThan(0);
    }
    const tiers = LANDMARKS.reduce((a, l) => a + l.tiers.length, 0);
    // The Empire State's tip, 381 m.
    expect(Math.max(...blocks.slice(0, tiers).map((b) => b.h))).toBe(381);
    // The same city every time.
    expect(skylineBlocks(PIER.x1)).toEqual(blocks);
  });
});
