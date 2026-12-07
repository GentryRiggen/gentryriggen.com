import {
  arrival,
  canDive,
  findPosition,
  partArrivals,
  wreckLie,
} from "../../dive/lie";
import { findsFor } from "../../dive/finds";
import { siteFor } from "../../dive/sites";
import { subWorld } from "../../dive/sub";
import type { ShipId } from "../../ships";
import { storyIdOf } from "../../ships/types";
import { simulate } from "../../sim/run";
import { floorAt } from "../../sim/seabed";
import type { SimTrack } from "../../sim/track";
import { ramFate } from "../fate";
import { ramRun } from "../ramSpec";

/**
 * A rammed wreck is divable (ram mode R4): a struck ship sunk onto the
 * Solent's 20 m floor (`ramFate` "floor", the sim's `floated` at the
 * shelter) can be dived like any wreck, and the dive's lie, arrival, Go
 * stops and her own finds cope with a hull resting on the floor partly
 * above the water. A sims-lane test (jest.sims.js): two whole runs.
 */

jest.setTimeout(120_000);

const PAIRS: [ShipId, ShipId][] = [
  // Broken in two on the floor.
  ["lusitania", "carpathia"],
  // Whole, both ends down, her upperworks out.
  ["fitzgerald", "lusitania"],
];

const runs = new Map<string, SimTrack>();
function run(rammer: ShipId, target: ShipId): SimTrack {
  const key = `${rammer}>${target}`;
  let tr = runs.get(key);
  if (!tr) {
    const spec = ramRun(target, rammer, {}).target;
    tr = simulate(spec, spec.realNight, { portholesOpen: true });
    runs.set(key, tr);
  }
  return tr;
}

const finite = (p: readonly number[]) =>
  p.forEach((v) => expect(Number.isFinite(v)).toBe(true));

describe.each(PAIRS)("the %s into the %s, on the floor", (rammer, target) => {
  const spec = ramRun(target, rammer, {}).target;

  it("is a floor wreck the ram run dives, and no other run would", () => {
    const tr = run(rammer, target);
    expect(tr.outcome).toBe("floated");
    expect(ramFate(tr)).toBe("floor");
    expect(canDive(tr, true, true)).toBe(true);
    expect(canDive(tr, true)).toBe(false);
    expect(canDive(tr, false, true)).toBe(false);
    // Settled by the shelter's time: the run ends there, not hours later
    // (the struck Carpathia used to compute to 380 minutes).
    expect(tr.endT).toBeLessThanOrEqual(spec.shelter!.t + 60);
  });

  it("gives an arrival under the sea, over the floor, and finite Go stops", () => {
    const tr = run(rammer, target);
    const lie = wreckLie(tr, spec);
    expect(lie.depthM).toBeCloseTo(20, 0);
    finite(lie.centre);
    const vis = siteFor(storyIdOf(spec), lie.depthM).water.visibilityM;
    const a = arrival(lie, spec, vis);
    finite([...a.from, ...a.to, a.yaw, a.pitch]);
    expect(a.to[2]).toBeLessThan(0);
    expect(a.to[2]).toBeGreaterThan(floorAt(spec, a.to[0], a.to[1]));
    for (const stop of partArrivals(lie, spec, vis)) {
      finite([...stop.to, stop.yaw, stop.pitch]);
      expect(stop.to[2]).toBeLessThan(0);
      expect(stop.to[2]).toBeGreaterThan(floorAt(spec, stop.to[0], stop.to[1]));
    }
    expect(subWorld(lie, spec).pieces).toHaveLength(lie.parts.length);
  });

  it("puts her own finds under the water and over the floor, or hides them", () => {
    const tr = run(rammer, target);
    const lie = wreckLie(tr, spec);
    let placed = 0;
    for (const f of findsFor(target)) {
      const p = findPosition(f, lie, spec);
      if (!p) continue;
      placed += 1;
      finite(p);
      expect(p[2]).toBeLessThanOrEqual(0);
      expect(p[2]).toBeGreaterThanOrEqual(floorAt(spec, p[0], p[1]) - 2);
    }
    expect(placed).toBeGreaterThanOrEqual(1);
  });
});
