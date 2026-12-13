import {
  ELIZABETH_HOSES,
  ELIZABETH_LIVERIES,
  ELIZABETH_TIMES,
  SHIP_IDS,
  SHIPS,
  getShip,
} from "../../ships";
import { storyClockS } from "../../ships/clockLapse";
import { elizabeth } from "../../ships/elizabeth";
import type { SimOptions } from "../run";
import { simulate } from "../run";

/**
 * The Queen Elizabeth and the fire in Hong Kong harbour (spec
 * docs/superpowers/specs/2026-12-12-shipwreck-queen-elizabeth-design.md,
 * R1–R7): her data, her real run against the calibration's bands, and her
 * What ifs (a sims-lane test: jest.sims.js; about 20 s a run).
 */

const DEG = Math.PI / 180;
/** Clock seconds after the fire's start (11 AM on the 9th) of a time. */
const onDay = (h: number, m = 0, day: 9 | 10 = 9) =>
  h * 3600 + m * 60 + (day - 9) * 86400 - 11 * 3600;

function run(opts: SimOptions = {}) {
  const tr = simulate(elizabeth, elizabeth.realNight, opts);
  for (const f of tr.frames)
    for (const b of f.bodies) {
      expect(Number.isFinite(b.z)).toBe(true);
      expect(Number.isFinite(b.roll)).toBe(true);
    }
  return tr;
}

/** The clock second she first lists past `deg` (null: never). */
function clockPast(tr: ReturnType<typeof run>, deg: number): number | null {
  const f = tr.frames.find((x) => Math.abs(x.listDeg) >= deg);
  return f ? storyClockS(elizabeth, f.realT) : null;
}

describe("the Queen Elizabeth's data", () => {
  it("is in the registry, a fire in Hong Kong harbour at 11 AM", () => {
    expect(getShip("elizabeth")).toBe(elizabeth);
    expect(SHIPS.elizabeth).toBe(elizabeth);
    expect(SHIP_IDS[SHIP_IDS.length - 1]).toBe("elizabeth");
    expect(elizabeth.cause).toBe("fire");
    expect(elizabeth.clockStartS).toBe(11 * 3600);
    expect(elizabeth.clockDate).toEqual({ year: 1972, month: 1, day: 9 });
    expect(elizabeth.lapsePhysics).toBe(true);
    expect(elizabeth.scripted).toHaveLength(0);
    expect(elizabeth.seaDepthM).toBeGreaterThanOrEqual(12);
    expect(elizabeth.seaDepthM).toBeLessThanOrEqual(18);
  });

  it("has her real dimensions and a GM of 1–3 m upright", () => {
    expect(elizabeth.loa).toBeCloseTo(314.2, 1);
    expect(elizabeth.beam).toBeCloseTo(36.0, 1);
    // Upright at her 1972 KG: GM from a small offset of G (tcg / tan list).
    const tr = simulate(
      {
        ...elizabeth,
        lapsePhysics: undefined,
        clockLapse: undefined,
        tcg: 0.1,
        hoses: [],
      },
      [],
      { endT: 900 }
    );
    const gm = 0.1 / Math.tan(Math.abs(tr.frames.at(-1)!.listDeg) * DEG);
    expect(gm).toBeGreaterThanOrEqual(1);
    expect(gm).toBeLessThanOrEqual(3.1);
  });

  it("has fireboats on both sides, more water from starboard (R3)", () => {
    expect(ELIZABETH_HOSES.map((h) => h.side)).toEqual(["starboard", "port"]);
    const [s, p] = ELIZABETH_HOSES;
    expect(s.m3s).toBeGreaterThan(p.m3s);
    expect(s.m3s + p.m3s).toBeCloseTo(0.125, 2); // each rounded to 1 L
    expect(storyClockS(elizabeth, s.fromT)).toBeCloseTo(onDay(11, 30), -1);
    expect(storyClockS(elizabeth, s.toT)).toBeCloseTo(onDay(7, 0, 10), -1);
  });

  it("starts in her Seawise University paint (R6)", () => {
    expect(
      ELIZABETH_LIVERIES.filter((l) => l.default).map((l) => l.id)
    ).toEqual(["seawise-1972"]);
    expect(ELIZABETH_LIVERIES.some((l) => l.id === "cunard-1946")).toBe(true);
  });
});

describe("her real day and night (R2, R3)", () => {
  const tr = run();

  it("rolls onto her starboard side on the harbour floor early on Monday", () => {
    expect(tr.outcome).toBe("aground");
    const past45 = clockPast(tr, 45);
    expect(past45).not.toBeNull();
    // Between midnight and 6 AM on the 10th (the calibration: 3:19 AM).
    expect(past45!).toBeGreaterThan(onDay(0, 0, 10));
    expect(past45!).toBeLessThan(onDay(6, 0, 10));
    const last = tr.frames[tr.frames.length - 1];
    expect(last.listDeg).toBeGreaterThan(70);
    expect(last.groundedParts.length).toBeGreaterThan(0);
  });

  it("lists slowly through the day, a few degrees by dusk", () => {
    const at = (clock: number) =>
      tr.frames.find((f) => storyClockS(elizabeth, f.realT) >= clock)!.listDeg;
    expect(Math.abs(at(onDay(12)))).toBeLessThan(1);
    const dusk = at(storyClockS(elizabeth, ELIZABETH_TIMES.dusk));
    expect(dusk).toBeGreaterThan(1);
    expect(dusk).toBeLessThan(8);
    expect(at(onDay(0, 0, 10))).toBeGreaterThan(8);
    expect(at(onDay(0, 0, 10))).toBeLessThan(25);
  });

  it("goes dark at 12:30 PM and stays where she lay", () => {
    const out = tr.events.find((e) => e.kind === "lights-out");
    expect(out).toBeDefined();
    expect(storyClockS(elizabeth, out!.realT)).toBeCloseTo(onDay(12, 30), -1);
    for (const f of tr.frames) {
      expect(Math.abs(f.bodies[0].x)).toBeLessThan(15);
      expect(Math.abs(f.bodies[0].y)).toBeLessThan(15);
    }
  });

  it("plays in a few minutes at ×30", () => {
    expect(tr.endT / 30).toBeGreaterThan(120);
    expect(tr.endT / 30).toBeLessThan(420);
  });
});

describe("her What ifs (R7)", () => {
  it("a little water: she stays upright", () => {
    const tr = run({ fireWater: "little" });
    expect(tr.outcome).toBe("floated");
    expect(Math.abs(tr.frames.at(-1)!.listDeg)).toBeLessThan(10);
  });

  it("a lot of water: she goes over sooner", () => {
    const tr = run({ fireWater: "lot" });
    expect(tr.outcome).toBe("aground");
    const past45 = clockPast(tr, 45);
    expect(past45).not.toBeNull();
    expect(past45!).toBeLessThan(onDay(3, 0, 10));
  });

  it("the sea cocks open: she sits down on the floor, upright", () => {
    const tr = run({ seaCocks: true });
    expect(tr.outcome).toBe("aground");
    expect(Math.abs(tr.frames.at(-1)!.listDeg)).toBeLessThan(15);
  });
});
