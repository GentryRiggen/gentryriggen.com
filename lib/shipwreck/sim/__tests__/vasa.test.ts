import { type StartOptions, createPlaybackStore } from "../../playback";
import { SHIP_IDS, WRECK_IDS } from "../../ships";
import type { ShipSpec } from "../../ships/types";
import {
  VASA_DISPLACEMENT_T,
  VASA_GM,
  VASA_GUNPORTS,
  VASA_KG,
  VASA_KG_ESTIMATE,
  VASA_KM,
  VASA_LOWER_SILL_M,
  VASA_PORTS_A_SIDE,
  VASA_PORT_M,
  VASA_THIRTY_MEN_DEG,
  VASA_TIMES,
  vasa,
} from "../../ships/vasa";
import { type SimOptions, simulate } from "../run";
import { type SimTrack, sampleTrack } from "../track";

/**
 * The Vasa's afternoon (1.55; a sims-lane test): Stockholm harbour, 10
 * August 1628. Her data, the 30 men's test, her real afternoon by honest
 * physics (two gusts on her sails, no scripted angle: she comes back from
 * the first and the second leans her until the sea pours in through her
 * open lower gunports), her What ifs, and each uncertain input at its
 * range's ends (the sim README, "The Vasa's calibration").
 */

const KN = 1852 / 3600;

/** The deepest heel (deg, signed) between two shown seconds. */
function peak(tr: SimTrack, from: number, to: number): number {
  let out = 0;
  for (const f of tr.frames)
    if (f.t >= from && f.t <= to && Math.abs(f.listDeg) > Math.abs(out))
      out = f.listDeg;
  return out;
}

/** When water first comes aboard (shown s), or null. */
function firstWater(tr: SimTrack): number | null {
  return tr.frames.find((f) => f.waterAboardT > 0.5)?.t ?? null;
}

const wind = vasa.heel!.wind!;
const sails = wind.sails!;
const hullArea = wind.areaM2 - sails.areaM2;
const hullLever =
  (wind.areaM2 * wind.leverM - sails.areaM2 * sails.leverM) / hullArea;
const withWind = (w: Partial<typeof wind>): ShipSpec => ({
  ...vasa,
  heel: { ...vasa.heel, wind: { ...wind, ...w } },
});

describe("the Vasa's data", () => {
  it("is a ship of the game with her own wreck, the wind's story", () => {
    expect(SHIP_IDS).toContain("vasa");
    expect(WRECK_IDS).toContain("vasa");
    expect(vasa.cause).toBe("gust");
    expect(vasa.funnels).toEqual([]);
    expect(vasa.realNight).toEqual([]);
    expect(vasa.scripted).toEqual([]);
    expect(vasa.serviceSpeedKn).toBe(6);
    expect(vasa.seaDepthM).toBe(32);
    expect(vasa.waterDensity).toBe(1004);
    expect(vasa.displacementT).toBe(VASA_DISPLACEMENT_T);
  });

  it("has a GM of about 0.3 m, which her mass estimate meets", () => {
    expect(VASA_KM - vasa.kg).toBeCloseTo(VASA_GM, 3);
    expect(vasa.kg).toBe(VASA_KG);
    expect(Math.abs(VASA_KG_ESTIMATE - VASA_KG)).toBeLessThan(0.1);
  });

  it("has 12 gunports a side on each gun deck, 0.6 m square", () => {
    const rows = VASA_GUNPORTS;
    expect(rows).toHaveLength(4);
    for (const r of rows) {
      expect(r.heightM).toBe(VASA_PORT_M);
      expect(r.openM2PerM * (r.toX - r.fromX)).toBeCloseTo(
        VASA_PORTS_A_SIDE * VASA_PORT_M * VASA_PORT_M,
        2
      );
    }
    // The lower ports' sills about 1.2 m over her waterline.
    const low = Math.min(...rows.map((r) => r.z));
    expect(low - VASA_PORT_M / 2 - vasa.draught).toBeCloseTo(
      VASA_LOWER_SILL_M,
      6
    );
  });

  it("liveries: her 1628 colours by default, the museum's, and fun ones", () => {
    const ids = (vasa.liveries ?? []).map((l) => l.id);
    expect(ids.slice(0, 2)).toEqual(["colours-1628", "museum-today"]);
    expect(vasa.liveries!.find((l) => l.default)?.id).toBe("colours-1628");
    expect(vasa.liveries!.filter((l) => l.fun).length).toBeGreaterThanOrEqual(
      5
    );
  });
});

describe("the 30 men's test", () => {
  it("heels her about 1.5° at rest (2.4 t, 4 m off her centre line)", () => {
    const men: ShipSpec = {
      ...vasa,
      heel: { muster: { fromT: 0, toT: 1, massT: 2.4, y: 4 } },
    };
    const tr = simulate(men, [], { gusts: false, endT: 600 });
    const rest = tr.frames[tr.frames.length - 1].listDeg;
    expect(Math.abs(rest)).toBeCloseTo(VASA_THIRTY_MEN_DEG, 1);
  });
});

describe("her real afternoon", () => {
  const tr = simulate(vasa, []);

  it("leans a little in the breeze, then the first gust leans her and she comes back", () => {
    // The breeze from starboard: to port (−).
    expect(sampleTrack(tr, 0).listDeg).toBeCloseTo(-3.0, 0);
    const g1 = peak(tr, VASA_TIMES.gust1, VASA_TIMES.gust2);
    expect(g1).toBeCloseTo(-7.8, 0);
    expect(Math.abs(sampleTrack(tr, VASA_TIMES.gust2).listDeg)).toBeLessThan(
      3.5
    );
    expect(firstWater(tr)).toBeGreaterThan(VASA_TIMES.gust2);
  });

  it("the second gust leans her until the sea pours in at her lower ports", () => {
    const water = firstWater(tr)!;
    expect(water - VASA_TIMES.gust2).toBeGreaterThan(8);
    expect(water - VASA_TIMES.gust2).toBeLessThan(25);
    // About where her lower sills meet the sea.
    expect(Math.abs(sampleTrack(tr, water).listDeg)).toBeGreaterThan(12);
    expect(Math.abs(sampleTrack(tr, water).listDeg)).toBeLessThan(20);
  });

  it("sinks about two and a half minutes after the second gust, and rests upright", () => {
    expect(tr.outcome).toBe("sank");
    expect(tr.sankAtT! - VASA_TIMES.gust2).toBeGreaterThan(120);
    expect(tr.sankAtT! - VASA_TIMES.gust2).toBeLessThan(190);
    const last = tr.frames[tr.frames.length - 1];
    expect(Math.abs(last.listDeg)).toBeLessThan(15);
    const kinds = tr.events.map((e) => e.kind);
    expect(kinds[0]).toBe("collision");
    expect(kinds).toContain("stern-under");
    expect(kinds).not.toContain("sheltered");
  });
});

describe("her What ifs", () => {
  const ends = (opts: SimOptions) => simulate(vasa, [], opts);

  it.each([
    ["gunports shut", { portholesOpen: false }, -16.9],
    ["more ballast", { ballast: true }, -5.0],
    ["no gusts", { gusts: false }, -3.0],
  ] as const)("%s: she sails on", (_name, opts, g2) => {
    const tr = ends(opts);
    expect(tr.outcome).toBe("floated");
    expect(tr.events.map((e) => e.kind)).toEqual(["collision", "sheltered"]);
    expect(peak(tr, VASA_TIMES.gust2, VASA_TIMES.gust2 + 40)).toBeCloseTo(
      g2,
      0
    );
  });

  it("through the playback store, as the game starts them", () => {
    const run = (opts: StartOptions) => {
      const store = createPlaybackStore();
      store.getState().start(vasa, [], opts);
      store.getState().pump(Infinity);
      return store.getState();
    };
    const real = run({ portholesOpen: true, ballast: false, gusts: true });
    expect(real.track?.outcome).toBe("sank");
    // Her run-in plays before the first gust.
    expect(real.minT).toBe(-(vasa.preRollS ?? 0));
    for (const opts of [
      { portholesOpen: false },
      { portholesOpen: true, ballast: true },
      { portholesOpen: true, gusts: false },
    ])
      expect(run(opts).track?.outcome).toBe("floated");
  });
});

/**
 * Each uncertain input at its range's ends (the others as they are): which
 * way she goes. Pinned so a change to the sim or her data shows here; the
 * README's table holds the numbers.
 */
describe("her inputs at their ranges' ends", () => {
  const withSails = (a: number) =>
    withWind({
      areaM2: hullArea + a,
      leverM: (hullArea * hullLever + a * sails.leverM) / (hullArea + a),
      sails: { ...sails, areaM2: a },
    });
  const withGust2 = (ms: number) =>
    withWind({
      gusts: wind.gusts!.map((g, i) => ({
        ...g,
        kn: ((i === 0 ? 0.75 : 1) * ms) / KN,
      })),
    });
  const withSill = (sill: number): ShipSpec => ({
    ...vasa,
    portholes: vasa.portholes!.map((r) =>
      r.z < vasa.draught + 2 ? { ...r, z: r.z + sill - VASA_LOWER_SILL_M } : r
    ),
  });

  it.each([
    ["GM 0.2 m", { ...vasa, kg: VASA_KM - 0.2 }, "sank"],
    ["GM 0.45 m", { ...vasa, kg: VASA_KM - 0.45 }, "floated"],
    ["sails 500 m²", withSails(500), "floated"],
    ["sails 700 m²", withSails(700), "sank"],
    ["Cd 1.0", withWind({ cd: 1.0 }), "floated"],
    ["Cd 1.4", withWind({ cd: 1.4 }), "sank"],
    ["breeze 3 m/s", withWind({ kn: 3 / KN }), "sank"],
    ["breeze 5 m/s", withWind({ kn: 5 / KN }), "sank"],
    ["second gust 5 m/s", withGust2(5), "floated"],
    ["second gust 10 m/s", withGust2(10), "sank"],
    ["lower sills 1.0 m", withSill(1.0), "sank"],
    ["lower sills 1.4 m", withSill(1.4), "sank"],
  ] as const)("%s: %s", (_name, spec, outcome) => {
    const tr = simulate(spec as ShipSpec, []);
    expect(tr.outcome).toBe(outcome);
    for (const f of tr.frames)
      for (const b of f.bodies) expect(Number.isFinite(b.roll)).toBe(true);
  });

  it("her ports open is the difference at her real GM (nothing scripted)", () => {
    expect(Math.abs(peak(simulate(vasa, [], {}), 0, 999))).toBeGreaterThan(60);
    expect(
      Math.abs(peak(simulate(vasa, [], { portholesOpen: false }), 0, 999))
    ).toBeLessThan(20);
  });
});
