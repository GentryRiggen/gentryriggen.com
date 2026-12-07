import { SHIPS, specFor } from "../../ships";
import type { ShipId, WreckId } from "../../ships/types";
import { endWords, storyEndT } from "../../story";
import { createSimRunner, simulate } from "../run";
import { createStoryReplayRunner } from "../storyReplay";
import type { SimTrack } from "../track";

/**
 * "Just like the real wreck" (1.29): a crossover copies the story's own
 * real night, at its pace, laid onto her hull.
 */
const storyRuns = new Map<WreckId, SimTrack>();
function storyRun(id: WreckId): SimTrack {
  let t = storyRuns.get(id);
  if (!t) {
    t = simulate(SHIPS[id], SHIPS[id].realNight);
    storyRuns.set(id, t);
  }
  return t;
}

function replay(host: ShipId, story: WreckId): SimTrack {
  const runner = createStoryReplayRunner(
    specFor(host, story),
    SHIPS[story],
    createSimRunner
  );
  runner.advance(Infinity);
  return runner.track();
}

/** Her compartments whose middle lands in the story's compartment `id`
 *  (at the same share of the length): where the replay shows its water. */
function mappedFrom(host: ShipId, story: WreckId, id: string): number[] {
  const h = SHIPS[host];
  const s = SHIPS[story];
  const c = s.compartments.find((k) => k.id === id)!;
  const fx = h.lbp / s.lbp;
  return h.compartments
    .map((k, i) => ({ mid: (k.fromX + k.toX) / 2 / fx, i }))
    .filter(({ mid }) => c.fromX <= mid && mid < c.toX)
    .map(({ i }) => i);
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
      ["icon", "titanic"],
    ] as [ShipId, WreckId][]) {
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

  it("like the story ship, Hawke crash: she floats home as the Olympic did", () => {
    const real = storyRun("olympic");
    expect(real.outcome).toBe("floated");
    for (const host of ["carpathia", "titanic"] as ShipId[]) {
      const run = replay(host, "olympic");
      expect(run.outcome).toBe("floated");
      expect(storyEndT(run, true)).not.toBeNull();
      expect(run.events.map((e) => e.kind)).toEqual(
        real.events.map((e) => e.kind)
      );
      // The flooded spaces' water shows in her rooms there.
      const last = run.frames[run.frames.length - 1];
      const flooded = ["aft-peak", "tunnel-2"].map((id) =>
        mappedFrom(host, "olympic", id)
      );
      const shown = flooded.flat();
      expect(shown.length).toBeGreaterThan(0);
      for (const k of shown) expect(last.water[k]).toBeGreaterThan(0);
      // Nothing else floods.
      last.water.forEach((w, k) => {
        if (!shown.includes(k)) expect(w).toBe(0);
      });
      // Both spaces land in one of the Titanic's rooms each (her copy);
      // the Carpathia's longer rooms show the back peak's alone.
      if (host === "titanic")
        for (const ks of flooded) expect(ks.length).toBe(1);
      // Her end card: just like the real Olympic (R14).
      const w = endWords(run, specFor(host, "olympic"), 2);
      expect(w.title).toBe(`The ${SHIPS[host].name} stayed afloat!`);
      expect(w.lines[1]).toMatch(
        /^Just like the real Olympic, she stayed afloat\. /
      );
      expect(w.lines.join(" ")).not.toMatch(/did not/);
    }
  });

  it("like the story ship, Olympic in the iceberg: she goes down when the Titanic did", () => {
    const real = storyRun("titanic");
    const run = replay("olympic", "titanic");
    expect(["sank", "broke-in-two"]).toContain(run.outcome);
    expect(run.sankAtT).not.toBeNull();
    expect(
      Math.abs((run.sankAtT as number) - (real.sankAtT as number))
    ).toBeLessThanOrEqual(120);
  });

  it("a story's ship that sinks whole takes her down whole", () => {
    const run = replay("titanic", "lusitania");
    const real = storyRun("lusitania");
    expect(run.outcome).toBe(real.outcome);
    expect(run.brokeAtT).toBe(real.brokeAtT);
    expect(run.sankAtT).toBe(real.sankAtT);
  });
});
