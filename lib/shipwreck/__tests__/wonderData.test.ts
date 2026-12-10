import {
  NO_WRECK_IDS,
  SHIP_IDS,
  SHIPS,
  WRECK_IDS,
  defaultWreckOf,
  getShip,
  isWreckId,
  specFor,
} from "../ships";
import {
  AQUATHEATER,
  CENTRAL_PARK,
  WONDER_BOATS,
  WONDER_DECKS,
  WONDER_LIVERIES,
  WONDER_MAX_BEAM,
  WONDER_OVERHANG_M,
  WONDER_SUPERSTRUCTURE,
  wonder,
  wonderBox,
  wonderComp,
  wonderDeckZ,
} from "../ships/wonder";
import { isIconClass } from "../ships/icon";
import { SAILING_TODAY, isGiant, shortNameOf } from "../ships/names";
import { PLACES_BY_SHIP } from "../places";
import { RHO } from "../sim/constants";
import { buildHull, hullSlice } from "../sim/geometry";
import {
  R_CHT,
  R_MX,
  R_MZ,
  R_SIZE,
  R_VOL,
  integrateSlice,
} from "../sim/hydrostatics";
import { simulate } from "../sim/run";

/**
 * The Wonder of the Seas's data (spec R2, R5, R6, R9, R11): her real
 * size, her mass and stability (ours, by her own hull's hydrostatics),
 * her subdivision and boxes inside the X-ray's 32 spaces and the What
 * if's 25 spots, an intact hull that floats upright, and no wreck of her
 * own.
 */

function upright(draught: number) {
  const hull = buildHull(wonder);
  const out = new Float64Array(R_SIZE);
  integrateSlice(hullSlice(hull, hull.xMin, hull.xMax), 0, 0, 1, -draught, out);
  const v = out[R_VOL];
  return {
    volume: v,
    tonnes: (v * RHO) / 1000,
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

const DEG = Math.PI / 180;

describe("the Wonder of the Seas's data", () => {
  it("is in the registry after the Legend, with no wreck of her own (R2)", () => {
    expect(getShip("wonder")).toBe(wonder);
    expect(SHIPS.wonder).toBe(wonder);
    expect(SHIP_IDS.indexOf("wonder")).toBe(SHIP_IDS.indexOf("legend") + 1);
    expect(wonder.name).toBe("Wonder of the Seas");
    expect(NO_WRECK_IDS).toContain("wonder");
    expect(WRECK_IDS).not.toContain("wonder");
    expect(isWreckId("wonder")).toBe(false);
    expect(defaultWreckOf("wonder")).toBe("titanic");
    expect(wonder.noWreck).toEqual({ story: "titanic" });
    expect(wonder.realNight).toEqual([]);
    expect(wonder.scripted).toEqual([]);
    // The Titanic's sea and time, never played.
    expect(wonder.cause).toBe("iceberg");
    expect(wonder.seaDepthM).toBe(SHIPS.titanic.seaDepthM);
    expect(wonder.clockStartS).toBe(SHIPS.titanic.clockStartS);
    // Not of the Icon class: her own shape.
    expect(isIconClass("wonder")).toBe(false);
  });

  it("has her real particulars", () => {
    expect(wonder.loa).toBe(362.12);
    expect(wonder.lbp).toBe(330);
    expect(wonder.beam).toBe(47.42);
    expect(wonder.draught).toBe(9.32);
    expect(wonder.serviceSpeedKn).toBe(22);
    expect(wonder.year).toBe(2022);
    const st = wonder.stations;
    expect(st.length).toBeGreaterThanOrEqual(41);
    for (let i = 1; i < st.length; i += 1)
      expect(st[i].x).toBeGreaterThan(st[i - 1].x);
    expect(
      Math.abs(st[st.length - 1].x - st[0].x - wonder.loa)
    ).toBeLessThanOrEqual(0.5);
    const widest = Math.max(
      ...st.flatMap((s) => s.offsets.map(([, hb]) => hb))
    );
    expect(Math.abs(2 * widest - wonder.beam)).toBeLessThan(0.05);
    // 64 m over her balconies [WP-W, BM-W].
    expect(WONDER_OVERHANG_M).toBe(8.29);
    expect(WONDER_MAX_BEAM).toBeCloseTo(64, 1);
  });

  it("has 18 decks, named 18 down to 1, her hull to the class's depth", () => {
    expect(wonder.decks).toBe(WONDER_DECKS);
    expect(WONDER_DECKS.map((d) => d.name)).toEqual(
      Array.from({ length: 18 }, (_, i) => String(18 - i))
    );
    for (let i = 1; i < WONDER_DECKS.length; i += 1)
      expect(WONDER_DECKS[i - 1].z - WONDER_DECKS[i].z).toBeCloseTo(2.9, 6);
    expect(wonder.depth).toBe(22.55);
    expect(wonderDeckZ(2)).toBe(wonder.depth);
    expect(wonder.sheerRefDeck).toBe("2");
    expect(wonder.sheerZ(0)).toBe(wonder.depth);
    // Her top deck about 69 m over her keel; her funnels' tops 72 m over
    // her waterline [WP-OS].
    expect(WONDER_DECKS[0].z).toBeCloseTo(68.95, 6);
    expect(wonder.funnels).toHaveLength(1);
    expect(wonder.funnels[0].falls).toBe(false);
    expect(wonder.funnels[0].x).toBeLessThan(0);
    expect(wonder.funnels[0].topZ - wonder.draught).toBeCloseTo(72, 6);
  });

  it("displaces about 100,000 t at 9.32 m by her own hull (R5), a giant, with an intact GM of 2.5 m", () => {
    const now = upright(wonder.draught);
    // The class's estimate [WP-OS], within 3%; her stated mass within 0.5%
    // of what her hull holds up.
    expect(Math.abs(now.tonnes - 100_000) / 100_000).toBeLessThan(0.03);
    expect(
      Math.abs(now.tonnes - wonder.displacementT) / wonder.displacementT
    ).toBeLessThan(0.005);
    // Block coefficient about 0.67 on her LBP.
    const cb = now.volume / (wonder.lbp * wonder.beam * wonder.draught);
    expect(cb).toBeGreaterThan(0.66);
    expect(cb).toBeLessThan(0.68);
    expect(Math.abs(now.lcb - wonder.lcg)).toBeLessThan(0.01 * wonder.lbp);
    const gm = now.km - wonder.kg;
    expect(gm).toBeGreaterThanOrEqual(2.4);
    expect(gm).toBeLessThanOrEqual(2.6);
    expect(wonder.displacementT).toBeGreaterThanOrEqual(100_000);
    expect(isGiant(wonder)).toBe(true);
  });

  it("has a girder from IACS UR S11 at her size, times 3.2 (R5)", () => {
    // C = 10.75 for 300 < L ≤ 350 m; Cb 0.67.
    const L = 330;
    const B = 47.42;
    const C = 10.75;
    const hog = 190 * C * L ** 2 * B * 0.67 * 1e3 * 1e-3; // N·m
    const sag = 110 * C * L ** 2 * B * (0.67 + 0.7) * 1e3 * 1e-3;
    expect(wonder.girder.hogMaxNm / (2 * hog * 3.2)).toBeCloseTo(1, 2);
    expect(wonder.girder.sagMaxNm / (2 * sag * 3.2)).toBeCloseTo(1, 2);
  });

  it("keeps her compartments and named boxes inside the X-ray's 32 spaces and the What if's 25 spots (R6)", () => {
    const named = wonder.superstructure.filter((b) => b.id);
    expect(named).toHaveLength(wonder.superstructure.length);
    expect(wonder.compartments.length + named.length).toBeLessThanOrEqual(32);
    expect(wonder.compartments.length).toBeLessThanOrEqual(25);
    expect(new Set(named.map((b) => b.id)).size).toBe(named.length);
    expect(named.map((b) => b.id)).toEqual([
      "lower",
      "upper",
      "top",
      "bridge",
      "aquatheater",
    ]);
    expect(wonder.superstructure).toBe(WONDER_SUPERSTRUCTURE);
  });

  it("has watertight compartments end to end and five side tanks a side (R6)", () => {
    const comps = wonder.compartments;
    const main = comps.filter((c) => !c.span || c.span.side === "centre");
    expect(main).toHaveLength(15);
    expect(main[0].fromX).toBeCloseTo(wonder.stations[0].x, 6);
    expect(main[main.length - 1].toX).toBeCloseTo(
      wonder.stations[wonder.stations.length - 1].x,
      6
    );
    for (let i = 1; i < main.length; i += 1)
      expect(main[i].fromX).toBeCloseTo(main[i - 1].toX, 6);
    const wings = comps.filter((c) => c.span && c.span.side !== "centre");
    for (const side of ["port", "starboard"])
      expect(wings.filter((c) => c.span!.side === side)).toHaveLength(5);
    for (const c of wings) {
      expect(main.some((m) => m.fromX === c.fromX)).toBe(true);
      expect(main.some((m) => m.toX === c.toX)).toBe(true);
    }
    // Every bulkhead stops at deck 1.
    for (const c of main.slice(1, -1)) {
      expect(c.aftBulkheadTopZ).toBe(wonderDeckZ(1));
      expect(c.fwdBulkheadTopZ).toBe(wonderDeckZ(1));
    }
    expect(wonderComp(wonder.blackout!.compartmentId).kind).toBe("engine");
  });

  it("stacks her boxes without overlap: tiers, the bridge block forward, the AquaTheater aft", () => {
    const boxes = wonder.superstructure;
    const base = (b: (typeof boxes)[number]) => b.baseZ ?? wonder.depth;
    for (let i = 0; i < boxes.length; i += 1)
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const xs = Math.min(a.toX, b.toX) - Math.max(a.fromX, b.fromX);
        const zs = Math.min(a.topZ, b.topZ) - Math.max(base(a), base(b));
        expect(xs <= 1e-6 || zs <= 1e-6).toBe(true);
      }
    expect(wonderBox("lower").topZ).toBe(wonderDeckZ(8));
    expect(wonderBox("upper").baseZ).toBe(wonderDeckZ(8));
    expect(wonderBox("upper").topZ).toBe(wonderDeckZ(16));
    expect(wonderBox("upper").overhangM).toBe(WONDER_OVERHANG_M);
    expect(wonderBox("top").topZ).toBe(wonderDeckZ(18));
    expect(wonderBox("bridge").fromX).toBe(wonderBox("upper").toX);
    expect(wonderBox("bridge").fromX).toBeGreaterThan(wonder.lbp / 3);
    const aqua = wonderBox("aquatheater");
    expect(aqua.fromX).toBe(AQUATHEATER.fromX);
    expect(aqua.toX).toBe(wonderBox("lower").fromX);
    expect(aqua.toX).toBeLessThan(-wonder.lbp / 3);
    // Central Park in the middle of her towers, on deck 8.
    expect(CENTRAL_PARK.fromX).toBeGreaterThan(wonderBox("upper").fromX);
    expect(CENTRAL_PARK.toX).toBeLessThan(wonderBox("upper").toX);
  });

  it("has the class's 18 lifeboats, 9 a side, lowered only in another ship's story", () => {
    expect(WONDER_BOATS).toHaveLength(18);
    for (const side of ["port", "starboard"] as const)
      expect(WONDER_BOATS.filter((b) => b.side === side)).toHaveLength(9);
    WONDER_BOATS.forEach((b, i) => expect(b.index).toBe(i));
    const lowered = (wonder.crossoverBoats ?? []).filter(
      (e) => e.kind === "boat-lowered"
    );
    expect(lowered.map((e) => e.index).sort((a, b) => a! - b!)).toEqual(
      WONDER_BOATS.map((b) => b.index)
    );
  });

  it("has her own colours first, then the cruise fun paints", () => {
    expect(wonder.liveries).toBe(WONDER_LIVERIES);
    expect(WONDER_LIVERIES[0]).toEqual(
      expect.objectContaining({
        id: "wonder",
        label: "Her own colours",
        year: 2022,
        default: true,
      })
    );
    expect(WONDER_LIVERIES.slice(1).every((l) => l.fun)).toBe(true);
    expect(WONDER_LIVERIES.slice(1).map((l) => l.id)).toEqual(
      SHIPS.icon.liveries!.slice(1).map((l) => l.id)
    );
  });

  it("is sailing today, with her short name and her own places (R9, R11)", () => {
    expect(SAILING_TODAY.has("wonder")).toBe(true);
    expect(shortNameOf(wonder)).toBe("Wonder");
    const places = PLACES_BY_SHIP.wonder;
    expect(places.map((p) => p.id)).toEqual([
      "central-park",
      "aquatheater",
      "ultimate-abyss",
      "bridge",
      "engine-room",
    ]);
    const boxIds = wonder.superstructure.map((b) => b.id);
    const compIds = wonder.compartments.map((c) => c.id);
    for (const p of places) {
      if (p.boxId) expect(boxIds).toContain(p.boxId);
      if (p.compartmentId) expect(compIds).toContain(p.compartmentId);
      expect(p.fact).not.toMatch(/\bsank\b|\bsunk\b/i);
      // Over her hull, under her funnels' tops.
      expect(p.at[0]).toBeGreaterThan(wonder.stations[0].x);
      expect(p.at[0]).toBeLessThan(
        wonder.stations[wonder.stations.length - 1].x
      );
      expect(p.at[2]).toBeLessThan(wonder.funnels[0].topZ);
    }
  });

  it("floats upright and level, intact, for ten minutes", () => {
    const tr = simulate(wonder, [], { endT: 600 });
    expect(tr.outcome).toBe("floated");
    const frames = tr.frames.filter((f) => f.t <= 600);
    expect(frames[frames.length - 1].t).toBeGreaterThanOrEqual(599);
    for (const f of frames) {
      expect(f.bodies).toHaveLength(1);
      expect(Math.abs(f.bodies[0].roll)).toBeLessThan(1 * DEG);
      expect(Math.abs(f.bodies[0].pitch)).toBeLessThan(0.5 * DEG);
    }
  });

  it("plays the Titanic's night with no wreck chosen, and floats it (Surprise!)", () => {
    const own = specFor("wonder");
    expect(own.id).toBe("wonder");
    expect(own.story).toBe("titanic");
    expect(specFor("wonder", null)).toBe(own);
    expect(specFor("wonder", "wonder" as never)).toBe(own);
    expect(specFor("wonder", "titanic")).toBe(own);
    // The iceberg's holes land in her forward starboard side tanks, whose
    // trapped air holds the sea back: about 620 t aboard at 6:00 AM, a
    // list under 3°, as the Icon's (575 t, 2.3°).
    expect(new Set(own.realNight.map((o) => o.compartmentId))).toEqual(
      new Set(["tanks5-s"])
    );
    const tr = simulate(own, own.realNight, { portholesOpen: true });
    expect(tr.outcome).toBe("floated");
    const end = tr.frames[tr.frames.length - 1];
    expect(end.waterAboardT).toBeGreaterThan(100);
    expect(end.waterAboardT).toBeLessThan(2_000);
    expect(Math.abs(end.listDeg)).toBeLessThan(5);
  });
});
