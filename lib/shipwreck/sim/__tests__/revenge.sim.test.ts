import { SHIPS, SHIP_IDS, WRECK_IDS, specFor } from "../../ships";
import type { ShipId, ShipSpec, WreckId } from "../../ships/types";
import { buildHull, hullSlice } from "../geometry";
import { R_SIZE, R_VOL, integrateSlice } from "../hydrostatics";
import { type SimOptions, simulate } from "../run";
import type { SimTrack } from "../track";

/**
 * The Queen Anne's Revenge on her sandbar (a sims-lane test; the sim
 * README, "The Queen Anne's Revenge's calibration"): her size, her real
 * evening, her What ifs, which really let her float, and every ship that
 * trades wrecks with her.
 */
const her = SHIPS.revenge;

const play = (spec: ShipSpec = her, o: SimOptions = {}) =>
  simulate(spec, spec.realNight, o);

const last = (tr: SimTrack) => tr.frames[tr.frames.length - 1];

function expectFinite(tr: SimTrack): void {
  const bad = tr.frames.some((f) =>
    f.bodies.some(
      (b) => ![b.x, b.y, b.z, b.roll, b.pitch, b.yaw].every(Number.isFinite)
    )
  );
  expect(bad).toBe(false);
}

describe("the Queen Anne's Revenge", () => {
  it("floats her stated weight at her draught", () => {
    const hull = buildHull(her);
    const out = new Float64Array(R_SIZE);
    integrateSlice(
      hullSlice(hull, hull.xMin, hull.xMax),
      0,
      0,
      1,
      -her.draught,
      out
    );
    expect((out[R_VOL] * 1.025) / her.displacementT).toBeGreaterThan(0.97);
    expect((out[R_VOL] * 1.025) / her.displacementT).toBeLessThan(1.03);
  });

  it("strikes the bar, fills, leans and settles with her masts showing", () => {
    const tr = play();
    expectFinite(tr);
    expect(tr.outcome).toBe("aground");
    const end = last(tr);
    // Leaning to port, not on her side.
    expect(end.listDeg).toBeLessThan(-5);
    expect(end.listDeg).toBeGreaterThan(-20);
    // Under to her deck; her masts stand 25 m and more over her keel.
    expect(end.bodies[0].z).toBeLessThan(-6);
    expect(end.bodies[0].z).toBeGreaterThan(-9);
  });

  it.each([
    ["the tide is high", { highTide: true }],
    ["she comes in slowly", { slowIn: true }],
    ["she steers clear of the bar", { steerClear: true }],
  ] as const)("floats if %s", (_, o) => {
    const tr = play(her, o);
    expectFinite(tr);
    expect(tr.outcome).toBe("floated");
  });

  it("strands every other ship on her sandbar", () => {
    for (const id of SHIP_IDS.filter((s) => s !== "revenge")) {
      const tr = play(specFor(id, "revenge"));
      expectFinite(tr);
      expect([id, tr.outcome]).toEqual([id, "aground"]);
    }
  }, 600_000);

  const HER_IN: Record<Exclude<WreckId, "revenge">, string> = {
    titanic: "sank",
    olympic: "sank",
    lusitania: "sank",
    empress: "sank",
    fitzgerald: "sank",
    carpathia: "sank",
    britannic: "sank",
    concordia: "sank",
    poseidon: "sank",
    triumph: "floated",
    heritage: "aground",
    normandie: "floated",
    arizona: "sank",
    endurance: "sank",
    doria: "sank",
    elizabeth: "floated",
    mary: "floated",
    vasa: "floated",
    lexington: "sank",
    felicity: "floated",
    winterhaven: "sank",
    tokio: "floated",
    arabia: "sank",
    icecream: "sank",
  };

  it("plays to an end in every other wreck", () => {
    for (const w of WRECK_IDS.filter(
      (id): id is Exclude<WreckId, "revenge"> => id !== "revenge"
    )) {
      const tr = play(specFor("revenge" as ShipId, w));
      expectFinite(tr);
      expect([w, tr.outcome]).toEqual([w, HER_IN[w]]);
      // No run takes minutes to work out (the wharf's did).
      expect(tr.frames.length).toBeLessThan(60_000);
    }
  }, 600_000);
});
