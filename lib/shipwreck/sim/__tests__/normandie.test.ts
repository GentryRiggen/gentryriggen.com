import {
  NORMANDIE_DECKS,
  NORMANDIE_HOSES,
  NORMANDIE_LIVERIES,
  SHIP_IDS,
  SHIPS,
  getShip,
  normandie,
} from "../../ships";
import { simulate } from "../run";
import {
  at,
  firstPortList,
  hoseTonnes,
  listAt,
  starboardEdgeZ,
} from "./normandieHelpers";

/**
 * The Normandie and the fire at Pier 88 (spec R1–R10): her data and her
 * real run against R7's bands (a sims-lane test: jest.sims.js). The
 * free-surface physics her capsize rests on is checked in the fast lane
 * (boxFreeSurface.test.ts).
 */

const DEG = Math.PI / 180;

describe("the Normandie's data", () => {
  it("is in the registry, a fire at Pier 88 at 2:30 PM", () => {
    expect(getShip("normandie")).toBe(normandie);
    expect(SHIPS.normandie).toBe(normandie);
    // After the Icon of the Seas (1.35) and the American Heritage (1.39,
    // which its plan put before her), the Arizona after her.
    expect(SHIP_IDS.indexOf("normandie")).toBeGreaterThan(
      SHIP_IDS.indexOf("heritage")
    );
    expect(SHIP_IDS.indexOf("arizona")).toBe(SHIP_IDS.indexOf("normandie") + 1);
    expect(normandie.cause).toBe("fire");
    expect(normandie.clockStartS).toBe(14.5 * 3600);
    expect(normandie.seaDepthM).toBeGreaterThanOrEqual(12);
    expect(normandie.seaDepthM).toBeLessThanOrEqual(16);
    expect(normandie.waterDensity).toBe(1008);
    expect(normandie.serviceSpeedKn).toBe(29);
    expect(normandie.scripted).toHaveLength(0);
  });

  it("has her real dimensions and a 1942 GM of 1–3 m", () => {
    expect(normandie.lbp).toBeCloseTo(293.2, 1);
    expect(normandie.loa).toBeCloseTo(313.6, 1);
    expect(normandie.beam).toBeCloseTo(35.9, 1);
    expect(normandie.depth).toBeCloseTo(28.0, 1);
    expect(normandie.draught).toBeGreaterThanOrEqual(9);
    expect(normandie.draught).toBeLessThanOrEqual(10.5);
    // Upright at her 1942 KG: GM from a small offset of G (tcg / tan list).
    const tr = simulate({ ...normandie, tcg: 0.1, hoses: [] }, [], {
      endT: 900,
    });
    const gm = 0.1 / Math.tan(Math.abs(tr.frames.at(-1)!.listDeg) * DEG);
    expect(gm).toBeGreaterThanOrEqual(1);
    expect(gm).toBeLessThanOrEqual(3.1);
  });

  it("names her decks, liveries and hoses", () => {
    expect(NORMANDIE_DECKS.map((d) => d.name)).toContain("Promenade");
    expect(NORMANDIE_LIVERIES[0].id).toBe("french-line-1935");
    expect(NORMANDIE_LIVERIES.map((l) => l.id)).toContain("lafayette-1942");
    const port = NORMANDIE_HOSES.filter((h) => h.side === "port");
    const stbd = NORMANDIE_HOSES.filter((h) => h.side === "starboard");
    const sum = (hs: typeof NORMANDIE_HOSES) =>
      hs.reduce((a, h) => a + h.m3s, 0);
    // The fireboats about two thirds, the pier one third (R7).
    expect(sum(port) / (sum(port) + sum(stbd))).toBeCloseTo(2 / 3, 2);
    for (const h of NORMANDIE_HOSES)
      for (const id of h.into)
        expect(normandie.superstructure.some((b) => b.id === id)).toBe(true);
  });
});

describe("the real fire (R7 bands)", () => {
  const tr = simulate(normandie, normandie.realNight);

  it("puts 4,000–8,000 t of hose water aboard by 8 PM", () => {
    const t = hoseTonnes(tr, at(20));
    expect(t).toBeGreaterThanOrEqual(4000);
    expect(t).toBeLessThanOrEqual(8000);
    // The hoses stop at 8 PM.
    expect(hoseTonnes(tr, at(22))).toBeCloseTo(t, 0);
  });

  it("lists her at least 2° to port by 4:30 PM", () => {
    expect(listAt(tr, at(16, 30))).toBeLessThanOrEqual(-2);
  });

  it("lists her 8–25° to port at midnight", () => {
    const l = listAt(tr, at(24));
    expect(l).toBeLessThanOrEqual(-8);
    expect(l).toBeGreaterThanOrEqual(-25);
  });

  it("passes 45° between 1:45 and 3:45 AM", () => {
    const t = firstPortList(tr, 45);
    expect(t).not.toBeNull();
    expect(t!).toBeGreaterThanOrEqual(at(25, 45));
    expect(t!).toBeLessThanOrEqual(at(27, 45));
  });

  it("rests on the mud 70–88° to port, part of her above water", () => {
    expect(tr.outcome).toBe("aground");
    const last = tr.frames[tr.frames.length - 1];
    expect(last.listDeg).toBeLessThanOrEqual(-70);
    expect(last.listDeg).toBeGreaterThanOrEqual(-88);
    expect(last.groundedParts).toContain("whole");
    expect(starboardEdgeZ(tr)).toBeGreaterThan(0);
    expect(tr.endT).toBeLessThanOrEqual(normandie.endS! + 1e-6);
    expect(tr.brokeAtT).toBeNull();
  });

  it("does not roll by rule before she is 45° over on the mud", () => {
    const aground = tr.events.find((e) => e.kind === "aground");
    expect(aground).toBeDefined();
    expect(listAt(tr, aground!.t)).toBeLessThanOrEqual(-45 + 0.5);
  });

  it("frames carry the hoses' rates and her boxes' water", () => {
    const f = tr.frames.find((fr) => fr.t >= at(16))!;
    expect(f.hoseM3s).toHaveLength(NORMANDIE_HOSES.length);
    expect(f.hoseM3s!.every((q) => q > 0)).toBe(true);
    expect(tr.frames.find((fr) => fr.t >= at(21))!.hoseM3s).toEqual([0, 0]);
    expect(f.boxWater).toHaveLength(normandie.superstructure.length);
  });
});
