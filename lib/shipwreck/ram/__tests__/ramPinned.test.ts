import type { ShipId } from "../../ships/types";
import { type RamChoice, type RamRun, ramRun } from "../ramSpec";
import pinned from "./ramPinned.json";

/**
 * 1.x's ram runs, pinned (2.0, "aim it yourself"): square on at full speed
 * in the Hawke sea, an aimed run must give exactly what ram mode gave
 * before the aim existed, to the last bit (`ramPinned.json`, printed from
 * 1.47.0). `RAM_PIN=1` prints the table afresh: re-pin only on purpose,
 * with the reason in the commit.
 */

type Case = [target: ShipId, rammer: ShipId, choice: RamChoice];

const CASES: Case[] = [
  ["titanic", "fitzgerald", {}],
  ["fitzgerald", "titanic", {}],
  ["titanic", "fitzgerald", { stopped: true }],
  ["lusitania", "carpathia", { hitCompartmentId: "turbine", side: "port" }],
  ["carpathia", "lusitania", {}],
  ["titanic", "poseidon", {}],
  ["heritage", "asphalt", {}],
  ["doria", "stockholm", { stopped: true, side: "port" }],
  ["endurance", "storstad", {}],
];

/** What a run gave in 1.x: every number the sim and the scene read. */
function pinOf(run: RamRun) {
  const d = run.damage!;
  return {
    damage: {
      energyMJ: d.energyMJ,
      steelM3: d.steelM3,
      absorbedFraction: d.absorbedFraction,
      pinnedMJ: d.pinnedMJ,
      holed: d.holed,
      penetrationM: d.penetrationM,
      approachM: d.approachM,
      reachM: d.reachM,
      tearM: d.tearM,
      tearDir: d.tearDir,
      rammerAfterMs: d.rammerAfterMs,
      hole: {
        areaM2: d.hole.areaM2,
        underwaterM2: d.hole.underwaterM2,
        zLow: d.hole.zLow,
        zHigh: d.hole.zHigh,
        lengthM: d.hole.lengthM,
        fromM: d.hole.fromM,
        toM: d.hole.toM,
        rows: d.hole.rows.length,
      },
    },
    target: {
      realNight: run.target.realNight,
      headway: run.target.headway,
      // Every number as pinned; the ram-run marker (2.0's sea, `ram`) is
      // no number the sim or the scene reads, so it is checked on its own.
      rammer: withoutMarker(run.target.rammer),
    },
    rammer: {
      realNight: run.rammer!.realNight,
      headway: run.rammer!.headway,
    },
  };
}

/** A rammer without the ram-run marker (`RammerSpec.ram`, 2.0's sea). */
function withoutMarker(rammer: RamRun["target"]["rammer"]) {
  if (!rammer) return rammer;
  const out = { ...rammer };
  delete out.ram;
  return out;
}

/** The table, from 1.47.0's `ramRun` (before the aim). */
const PINNED: Record<string, unknown> = pinned;

const label = ([t, r, c]: Case) => `${r} into ${t} ${JSON.stringify(c)}`;

describe("1.x ram runs, pinned (square on, full speed)", () => {
  if (process.env.RAM_PIN === "1") {
    it("prints the table", () => {
      const out: Record<string, unknown> = {};
      for (const c of CASES) out[label(c)] = pinOf(ramRun(c[0], c[1], c[2]));
      process.stdout.write(`${JSON.stringify(out, null, 2)}\n`);
    });
    return;
  }

  it.each(CASES)("gives %s from %s exactly as 1.x did", (t, r, c) => {
    const want = PINNED[label([t, r, c])];
    expect(want).toBeDefined();
    expect(pinOf(ramRun(t, r, c))).toEqual(want);
    expect(ramRun(t, r, c).target.rammer?.ram).toBe(true);
    // The aim's defaults and the Hawke's sea, spelled out, are the same
    // run (one cache entry).
    expect(
      ramRun(t, r, { ...c, angleDeg: 90, speed: "full", sea: "olympic" })
    ).toBe(ramRun(t, r, c));
  });
});
