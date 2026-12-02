import { SHIPS, specFor } from "../../ships";
import type { ShipId } from "../../ships/types";
import { createSimRunner, simulate } from "../run";
import { createStoryReplayRunner } from "../storyReplay";
import type { SimTrack } from "../track";

/**
 * "Just like the real wreck" (1.29): a crossover copies the story's own
 * real night, at its pace, laid onto her hull.
 */
const storyRuns = new Map<ShipId, SimTrack>();
function storyRun(id: ShipId): SimTrack {
  let t = storyRuns.get(id);
  if (!t) {
    t = simulate(SHIPS[id], SHIPS[id].realNight);
    storyRuns.set(id, t);
  }
  return t;
}

function replay(host: ShipId, story: ShipId): SimTrack {
  const runner = createStoryReplayRunner(
    specFor(host, story),
    SHIPS[story],
    createSimRunner
  );
  runner.advance(Infinity);
  return runner.track();
}

describe("story replay", () => {
  it("the Poseidon in the Titanic's story breaks and sinks when the Titanic did", () => {
    const real = storyRun("titanic");
    const run = replay("poseidon", "titanic");
    const host = SHIPS.poseidon;
    expect(run.outcome).toBe(real.outcome);
    expect(run.brokeAtT).not.toBeNull();
    expect(run.brokeAtT).toBe(real.brokeAtT);
    expect(run.sankAtT).toBe(real.sankAtT);
    expect(run.breakX).toBeCloseTo(
      (real.breakX as number) * (host.lbp / SHIPS.titanic.lbp),
      6
    );
    expect(run.frames).toHaveLength(real.frames.length);
    for (const f of run.frames)
      expect(f.water).toHaveLength(host.compartments.length);
    expect(run.events.some((e) => e.kind === "breakup")).toBe(true);
  });

  it("floats at her own draught before the hit", () => {
    const run = replay("lusitania", "titanic");
    const spec = SHIPS.lusitania;
    const b = run.frames[0].bodies[0];
    // Upright and level: her midships waterline at the sea.
    expect(b.z + spec.draught).toBeCloseTo(
      storyRun("titanic").frames[0].bodies[0].z + SHIPS.titanic.draught,
      2
    );
  });

  it("names only her own funnels, hatches and boats", () => {
    for (const [host, story] of [
      ["fitzgerald", "titanic"],
      ["titanic", "fitzgerald"],
      ["carpathia", "lusitania"],
    ] as [ShipId, ShipId][]) {
      const spec = specFor(host, story);
      const run = replay(host, story);
      const boats = new Set(
        spec.scripted
          .filter((e) => e.kind === "boat-lowered")
          .map((e) => e.index)
      );
      const hatches = (spec.deckOpenings ?? []).filter(
        (d) => d.kind === "hatch"
      ).length;
      for (const e of run.events) {
        if (e.kind === "funnel-falls")
          expect(spec.funnels[e.index as number]).toBeDefined();
        if (e.kind === "boat-lowered") expect(boats.has(e.index)).toBe(true);
        if (e.kind === "hatch-fails")
          expect(e.index as number).toBeLessThanOrEqual(hatches);
      }
      // Sorted by time.
      for (let i = 1; i < run.events.length; i += 1)
        expect(run.events[i].t).toBeGreaterThanOrEqual(run.events[i - 1].t);
    }
  });

  it("a story's ship that sinks whole takes her down whole", () => {
    const run = replay("titanic", "lusitania");
    const real = storyRun("lusitania");
    expect(run.outcome).toBe(real.outcome);
    expect(run.brokeAtT).toBe(real.brokeAtT);
    expect(run.sankAtT).toBe(real.sankAtT);
  });
});
