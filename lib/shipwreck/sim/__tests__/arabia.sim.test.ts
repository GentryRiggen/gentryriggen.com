import { SHIPS, SHIP_IDS, WRECK_IDS, specFor } from "../../ships";
import type { ShipId, ShipSpec, WreckId } from "../../ships/types";
import { buildHull, hullSlice } from "../geometry";
import { R_SIZE, R_VOL, integrateSlice } from "../hydrostatics";
import { type SimOptions, simulate } from "../run";
import type { SimTrack } from "../track";

/**
 * The steamboat Arabia on her snag (a sims-lane test; the sim README, "The
 * Arabia's calibration"): her weight, her real evening, her What ifs, which
 * really let her float, and every ship that trades wrecks with her.
 */
const her = SHIPS.arabia;
const play = (spec: ShipSpec = her, o: SimOptions = {}) =>
  simulate(spec, spec.realNight, o);

function expectFinite(tr: SimTrack): void {
  const bad = tr.frames.some((f) =>
    f.bodies.some(
      (b) => ![b.x, b.y, b.z, b.roll, b.pitch, b.yaw].every(Number.isFinite)
    )
  );
  expect(bad).toBe(false);
}

describe("the steamboat Arabia", () => {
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
    const t = out[R_VOL] * 1.0;
    expect(t / her.displacementT).toBeGreaterThan(0.95);
    expect(t / her.displacementT).toBeLessThan(1.05);
  });

  it("fills in minutes and settles upright on the bed, her decks dry", () => {
    const tr = play();
    expectFinite(tr);
    expect(tr.outcome).toBe("aground");
    const end = tr.frames[tr.frames.length - 1];
    expect(Math.abs(end.listDeg)).toBeLessThan(12);
    // Her keel is on the bed, 4.7 m down: her boiler deck is above water.
    expect(end.bodies[0].z).toBeGreaterThan(-6);
    expect(end.bodies[0].z).toBeLessThan(-3.5);
  });

  it.each([
    ["she goes slow ahead", { slowIn: true }],
    ["she steers round the snag", { steerClear: true }],
    ["she has walls across her hold", { doorsClosed: true }],
  ] as const)("floats if %s", (_, o) => {
    const tr = play(her, o);
    expectFinite(tr);
    expect(tr.outcome).toBe("floated");
  });

  /** Only wooden hulls are opened by a tree: iron and steel ones ride over. */
  const OPENED: Partial<Record<ShipId, string>> = {
    vasa: "aground",
    winterhaven: "aground",
    revenge: "sank",
  };
  it("is a danger only to the little ships", () => {
    for (const id of SHIP_IDS.filter((s) => s !== "arabia")) {
      const tr = play(specFor(id, "arabia"));
      expectFinite(tr);
      expect([id, tr.outcome]).toEqual([id, OPENED[id] ?? "floated"]);
    }
  }, 600_000);

  const HER_IN: Record<Exclude<WreckId, "arabia">, string> = {
    titanic: "sank",
    olympic: "floated",
    lusitania: "sank",
    empress: "sank",
    fitzgerald: "sank",
    carpathia: "sank",
    britannic: "sank",
    concordia: "sank",
    poseidon: "sank",
    triumph: "floated",
    heritage: "aground",
    normandie: "aground",
    arizona: "aground",
    endurance: "sank",
    doria: "sank",
    elizabeth: "aground",
    mary: "floated",
    vasa: "floated",
    lexington: "sank",
    felicity: "floated",
    winterhaven: "sank",
    tokio: "floated",
    revenge: "aground",
    icecream: "sank",
  };
  it("plays to an end in every other wreck", () => {
    for (const w of WRECK_IDS.filter(
      (id): id is Exclude<WreckId, "arabia"> => id !== "arabia"
    )) {
      const tr = play(specFor("arabia", w));
      expectFinite(tr);
      expect([w, tr.outcome]).toEqual([w, HER_IN[w]]);
    }
  }, 600_000);
});
