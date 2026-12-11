import { SHIP_IDS, SHIPS, getShip } from "../ships";
import {
  AQUADOME,
  ICON_BOATS,
  ICON_DECKS,
  ICON_LIVERIES,
  ICON_SUPERSTRUCTURE,
  icon,
  iconBox,
  iconComp,
} from "../ships/icon";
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
 * The Icon of the Seas's data (spec "Her particulars", R1, R3, R4): her
 * real size, her mass and stability (ours), her subdivision and boxes
 * inside the X-ray's 32 spaces, and an intact hull that floats upright.
 */

function upright(draught: number) {
  const hull = buildHull(icon);
  const out = new Float64Array(R_SIZE);
  integrateSlice(hullSlice(hull, hull.xMin, hull.xMax), 0, 0, 1, -draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * RHO) / 1000,
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

const DEG = Math.PI / 180;

describe("the Icon of the Seas's data", () => {
  it("is in the registry, after the Carnival Triumph, with no wreck of her own (R1)", () => {
    expect(getShip("icon")).toBe(icon);
    expect(SHIPS.icon).toBe(icon);
    // After the cruise ships (the Poseidon, then the Carnival Triumph,
    // 1.43); the Legend follows her.
    expect(SHIP_IDS.indexOf("icon")).toBe(SHIP_IDS.indexOf("triumph") + 1);
    expect(icon.name).toBe("Icon of the Seas");
    expect(icon.noWreck).toEqual({ story: "titanic" });
    expect(icon.realNight).toEqual([]);
    expect(icon.scripted).toEqual([]);
    // The Titanic's sea and time, never played (R1).
    expect(icon.cause).toBe("iceberg");
    expect(icon.seaDepthM).toBe(SHIPS.titanic.seaDepthM);
    expect(icon.clockStartS).toBe(SHIPS.titanic.clockStartS);
  });

  it("has her real particulars", () => {
    expect(icon.loa).toBe(364.75);
    expect(icon.beam).toBe(48.47);
    expect(icon.draught).toBe(9.25);
    expect(icon.serviceSpeedKn).toBe(22);
    expect(icon.year).toBe(2024);
    expect(icon.lbp).toBe(351.3);
    const st = icon.stations;
    expect(st.length).toBeGreaterThanOrEqual(41);
    for (let i = 1; i < st.length; i += 1)
      expect(st[i].x).toBeGreaterThan(st[i - 1].x);
    expect(
      Math.abs(st[st.length - 1].x - st[0].x - icon.loa)
    ).toBeLessThanOrEqual(0.5);
    const widest = Math.max(
      ...st.flatMap((s) => s.offsets.map(([, hb]) => hb))
    );
    expect(Math.abs(2 * widest - icon.beam)).toBeLessThan(0.05);
  });

  it("has 20 decks, named 20 down to 1", () => {
    expect(icon.decks).toBe(ICON_DECKS);
    expect(icon.decks).toHaveLength(20);
    expect(ICON_DECKS.map((d) => d.name)).toEqual(
      Array.from({ length: 20 }, (_, i) => String(20 - i))
    );
    for (let i = 1; i < ICON_DECKS.length; i += 1)
      expect(ICON_DECKS[i].z).toBeLessThan(ICON_DECKS[i - 1].z);
    // Her top deck 65–70 m over her keel; her hull's top at deck 2.
    expect(ICON_DECKS[0].z).toBeGreaterThanOrEqual(65);
    expect(ICON_DECKS[0].z).toBeLessThanOrEqual(70);
    expect(icon.sheerRefDeck).toBe("2");
    expect(ICON_DECKS.find((d) => d.name === "2")!.z).toBe(icon.depth);
  });

  it("displaces what her block coefficient gives (R3: 100,000–120,000 t), with an intact GM of 1.5–3 m", () => {
    expect(icon.displacementT).toBeGreaterThanOrEqual(100_000);
    expect(icon.displacementT).toBeLessThanOrEqual(120_000);
    const now = upright(icon.draught);
    expect(
      Math.abs(now.tonnes - icon.displacementT) / icon.displacementT
    ).toBeLessThan(0.02);
    expect(Math.abs(now.lcb - icon.lcg)).toBeLessThan(0.01 * icon.lbp);
    const gm = now.km - icon.kg;
    expect(gm).toBeGreaterThanOrEqual(1.5);
    expect(gm).toBeLessThanOrEqual(3);
  });

  it("keeps her compartments and named boxes inside the X-ray's 32 spaces (R4)", () => {
    const named = icon.superstructure.filter((b) => b.id);
    expect(icon.compartments.length + named.length).toBeLessThanOrEqual(32);
    // Every box is named (a crossover names the rest, which would count).
    expect(named).toHaveLength(icon.superstructure.length);
    expect(new Set(named.map((b) => b.id)).size).toBe(named.length);
    expect(icon.superstructure).toBe(ICON_SUPERSTRUCTURE);
  });

  it("has watertight compartments end to end and five side tanks a side (R4)", () => {
    const comps = icon.compartments;
    const main = comps.filter((c) => !c.span || c.span.side === "centre");
    expect(main).toHaveLength(15);
    // Every room a What if can open fits the analytics' 25.
    expect(comps.length).toBeLessThanOrEqual(25);
    expect(main[0].fromX).toBeCloseTo(icon.stations[0].x, 6);
    for (let i = 1; i < main.length; i += 1)
      expect(main[i].fromX).toBeCloseTo(main[i - 1].toX, 6);
    const wings = comps.filter((c) => c.span && c.span.side !== "centre");
    for (const side of ["port", "starboard"])
      expect(wings.filter((c) => c.span!.side === side)).toHaveLength(5);
    for (const c of wings) {
      expect(main.some((m) => m.fromX === c.fromX)).toBe(true);
      expect(main.some((m) => m.toX === c.toX)).toBe(true);
    }
    expect(iconComp(icon.blackout!.compartmentId).kind).toBe("engine");
  });

  it("has the AquaDome forward on top, over the bridge, and the water park aft", () => {
    const dome = iconBox("aquadome");
    expect(dome).toEqual(expect.objectContaining(AQUADOME));
    expect(AQUADOME.fromX).toBeGreaterThan(icon.lbp / 5);
    expect(AQUADOME.topZ).toBeGreaterThan(ICON_DECKS[2].z);
    const park = iconBox("waterpark");
    expect(park.toX).toBeLessThan(-icon.lbp / 4);
    expect(icon.funnels).toHaveLength(1);
    expect(icon.funnels[0].falls).toBe(false);
  });

  it("has 18 lifeboats a side, lowered only in another ship's story", () => {
    expect(ICON_BOATS).toHaveLength(36);
    for (const side of ["port", "starboard"] as const)
      expect(ICON_BOATS.filter((b) => b.side === side)).toHaveLength(18);
    ICON_BOATS.forEach((b, i) => expect(b.index).toBe(i));
    const lowered = (icon.crossoverBoats ?? []).filter(
      (e) => e.kind === "boat-lowered"
    );
    expect(lowered.map((e) => e.index).sort((a, b) => a! - b!)).toEqual(
      ICON_BOATS.map((b) => b.index)
    );
  });

  it("has her own colours first, then the cruise fun paints", () => {
    expect(icon.liveries).toBe(ICON_LIVERIES);
    expect(ICON_LIVERIES[0]).toEqual(
      expect.objectContaining({
        id: "icon",
        label: "Her own colours",
        default: true,
      })
    );
    expect(ICON_LIVERIES.slice(1).every((l) => l.fun)).toBe(true);
  });

  it("floats upright and level, intact, for ten minutes", () => {
    const tr = simulate(icon, [], { endT: 600 });
    expect(tr.outcome).toBe("floated");
    const frames = tr.frames.filter((f) => f.t <= 600);
    expect(frames[frames.length - 1].t).toBeGreaterThanOrEqual(599);
    for (const f of frames) {
      expect(f.bodies).toHaveLength(1);
      expect(Math.abs(f.bodies[0].roll)).toBeLessThan(1 * DEG);
      expect(Math.abs(f.bodies[0].pitch)).toBeLessThan(0.5 * DEG);
    }
  });
});
