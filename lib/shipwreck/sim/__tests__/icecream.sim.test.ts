import { SHIPS, SHIP_IDS, WRECK_IDS, specFor } from "../../ships";
import type { ShipSpec, WreckId } from "../../ships/types";
import { buildHull, hullSlice } from "../geometry";
import { R_SIZE, R_VOL, integrateSlice } from "../hydrostatics";
import { type SimOptions, simulate } from "../run";
import type { SimTrack } from "../track";

/**
 * The Ice Cream Ship on her hot day (a sims-lane test): her weight, the
 * melt, her What ifs, and every ship that trades wrecks with her.
 */
const her = SHIPS.icecream;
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

describe("the Ice Cream Ship", () => {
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
    const t = out[R_VOL] * 1.025;
    expect(t / her.displacementT).toBeGreaterThan(0.99);
    expect(t / her.displacementT).toBeLessThan(1.01);
  });

  it("melts and goes under in about eight minutes, upright", () => {
    const tr = play();
    expectFinite(tr);
    expect(tr.outcome).toBe("sank");
    expect(tr.sankAtT).toBeGreaterThan(380);
    expect(tr.sankAtT).toBeLessThan(540);
    for (const f of tr.frames.filter((q) => q.t < 440))
      expect(Math.abs(f.listDeg)).toBeLessThan(15);
  });

  it("melts slower on a cloudy day, but still melts", () => {
    const tr = play(her, { slowIn: true });
    expect(tr.outcome).toBe("sank");
    expect(tr.sankAtT).toBeGreaterThan(700);
  });

  it.each([
    ["she is under the umbrella", { steerClear: true }],
    ["she is dipped in chocolate", { doorsClosed: true }],
  ] as const)("floats, bone dry, if %s", (_, o) => {
    const tr = play(her, o);
    expect(tr.outcome).toBe("floated");
    expect(Math.max(...tr.frames.map((f) => f.waterAboardT))).toBe(0);
  });

  it("melts every other ship but the biggest-bellied one", () => {
    for (const id of SHIP_IDS.filter((s) => s !== "icecream")) {
      const tr = play(specFor(id, "icecream"));
      expectFinite(tr);
      expect([id, tr.outcome]).toEqual([
        id,
        id === "elizabeth" ? "floated" : "sank",
      ]);
    }
  }, 600_000);

  const HER_IN: Record<Exclude<WreckId, "icecream">, string> = {
    titanic: "floated",
    olympic: "floated",
    lusitania: "sank",
    empress: "floated",
    fitzgerald: "floated",
    carpathia: "sank",
    britannic: "floated",
    concordia: "aground",
    poseidon: "capsized",
    triumph: "floated",
    heritage: "floated",
    normandie: "floated",
    arizona: "floated",
    endurance: "floated",
    doria: "floated",
    elizabeth: "floated",
    mary: "floated",
    vasa: "floated",
    lexington: "sank",
    felicity: "floated",
    winterhaven: "sank",
    tokio: "floated",
    revenge: "aground",
    arabia: "floated",
  };
  it("plays to an end in every other wreck", () => {
    for (const w of WRECK_IDS.filter(
      (id): id is Exclude<WreckId, "icecream"> => id !== "icecream"
    )) {
      const tr = play(specFor("icecream", w));
      expectFinite(tr);
      expect([w, tr.outcome]).toEqual([w, HER_IN[w]]);
    }
  }, 600_000);
});
