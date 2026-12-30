import { whatIfOpenings, whatIfRealIds } from "../../sim/run";
import { HEADWAY_STOP_HALF_LIFE_S, KNOT_MS } from "../../sim/constants";
import { SHIPS, SHIP_IDS, olympic, specFor } from "../../ships";
import { bowOf } from "../bow";
import { rammerHitXFor } from "../hit";
import { crushOpenings } from "../openings";
import {
  RAM_ANGLE_DEG,
  RAM_APPROACH_S,
  RAM_RUN_CACHE_MAX,
  defaultRamCompartmentId,
  isRamMode,
  ramRammerSpec,
  ramRun,
  ramRunCacheSize,
  ramRunOpenings,
  ramTargetSpec,
} from "../ramSpec";

describe("serviceSpeedKn (R5)", () => {
  it("is set on every ship", () => {
    for (const id of SHIP_IDS) {
      const kn = SHIPS[id].serviceSpeedKn;
      // The Vasa sails at about 6 knots (her spec's R12); every steamer
      // and motor ship at 10 or more. The Lexington, built on a
      // battlecruiser's hull, was designed for 33.
      expect(kn).toBeGreaterThanOrEqual(
        // The Arabia's 5 mph, up the river.
        id === "arabia"
          ? 4
          : id === "vasa" || id === "revenge" || id === "icecream"
            ? 6
            : 10
      );
      expect(kn).toBeLessThanOrEqual(id === "lexington" ? 34 : 30);
    }
    expect(SHIPS.olympic.serviceSpeedKn).toBe(SHIPS.titanic.serviceSpeedKn);
  });
});

describe("ramRun", () => {
  it("plays the story unchanged with HMS Hawke or her own ship", () => {
    for (const id of SHIP_IDS) {
      const story = specFor(id, "olympic");
      expect(ramTargetSpec(id, "hawke")).toBe(story);
      expect(ramTargetSpec(id, id)).toBe(story);
      expect(ramRammerSpec(id, "hawke")).toBeNull();
      expect(isRamMode(id, id)).toBe(false);
    }
    // The Olympic's own afternoon is untouched.
    expect(ramTargetSpec("olympic", "hawke")).toBe(olympic);
  });

  it("strikes her middle compartment square on, starboard, at the rammer's service speed", () => {
    const run = ramRun("titanic", "fitzgerald");
    const t = run.target;
    expect(defaultRamCompartmentId(t)).toBe("br2");
    const c = t.compartments.find((k) => k.id === "br2")!;
    expect(t.rammer).toEqual({
      kind: "fitzgerald",
      hitX: (c.fromX + c.toX) / 2,
      side: "starboard",
      angleDeg: RAM_ANGLE_DEG,
      speedKn: 14,
      approachS: RAM_APPROACH_S,
      path: "straight",
      bowXM: bowOf(SHIPS.fitzgerald).stemX,
      crushM: run.damage!.reachM,
      approachM: run.damage!.approachM,
      ram: true,
    });
    expect(RAM_ANGLE_DEG).toBe(90);
    // Her way: the story's 16 knots (hers is 21), losing it as the story's.
    expect(t.headway).toEqual({
      startMs: Math.round(16 * KNOT_MS * 100) / 100,
      halfLifeS: HEADWAY_STOP_HALF_LIFE_S,
    });
    // Nothing else of the story changed.
    const story = specFor("titanic", "olympic");
    expect(t.shelter).toEqual(story.shelter);
    expect(t.seaDepthM).toBe(story.seaDepthM);
    expect(t.clockStartS).toBe(story.clockStartS);
    expect(t.cause).toBe("collision");
    expect(t.preRollS).toBe(story.preRollS);
    expect(t.story).toBe("olympic");
  });

  it("steams at her own service speed when it is under 16 knots, or stopped", () => {
    const laker = ramTargetSpec("fitzgerald", "titanic");
    expect(laker.headway?.startMs).toBeCloseTo(14 * KNOT_MS, 2);
    const stopped = ramTargetSpec("titanic", "fitzgerald", { stopped: true });
    expect(stopped.headway?.startMs).toBe(0);
  });

  it("hits the chosen compartment's middle on the chosen side", () => {
    const t = ramTargetSpec("lusitania", "carpathia", {
      hitCompartmentId: "turbine",
      side: "port",
    });
    const c = t.compartments.find((k) => k.id === "turbine")!;
    expect(t.rammer?.hitX).toBe((c.fromX + c.toX) / 2);
    expect(t.rammer?.side).toBe("port");
    for (const o of t.realNight) expect(o.side).toBe("port");
    expect(t.realNight.map((o) => o.compartmentId)).toContain("turbine");
    // An unknown compartment: her middle one.
    const d = ramTargetSpec("lusitania", "carpathia", {
      hitCompartmentId: "nope",
    });
    expect(d).toBe(ramTargetSpec("lusitania", "carpathia"));
  });

  it("caches each choice as one object", () => {
    const a = ramRun("britannic", "concordia", { side: "port" });
    expect(ramRun("britannic", "concordia", { side: "port" })).toBe(a);
    expect(ramRun("britannic", "concordia")).not.toBe(a);
  });

  it("keeps only the most recently used runs (a small LRU)", () => {
    const dropped = ramRun("britannic", "concordia", { speed: "slow" });
    const kept = ramRun("britannic", "concordia", { angleDeg: 21 });
    // Every aim the aim screen could settle on: far more than the cap.
    for (let deg = 22; deg <= 160; deg += 1) {
      ramRun("britannic", "concordia", { angleDeg: deg });
      // Used again each time: the run being played stays cached.
      expect(ramRun("britannic", "concordia", { angleDeg: 21 })).toBe(kept);
      expect(ramRunCacheSize()).toBeLessThanOrEqual(RAM_RUN_CACHE_MAX);
    }
    expect(ramRunCacheSize()).toBe(RAM_RUN_CACHE_MAX);
    // The least recently used was dropped: asked again, it is worked out
    // afresh, the same run in a new object.
    const back = ramRun("britannic", "concordia", { speed: "slow" });
    expect(back).not.toBe(dropped);
    expect(back).toEqual(dropped);
  });

  it("runs through the existing What-if path: her real ids give her holes", () => {
    const t = ramTargetSpec("carpathia", "lusitania");
    const ops = whatIfOpenings(t, whatIfRealIds(t));
    const key = (o: { compartmentId: string; areaM2: number }) =>
      `${o.compartmentId}:${o.areaM2}`;
    expect(ops.map(key).sort()).toEqual(t.realNight.map(key).sort());
    expect(ramRunOpenings(t)).toEqual([...t.realNight]);
    expect(t.realNight.length).toBeGreaterThan(0);
  });

  it("gives the rammer her own crushed bow in the same story, no rammer, her way after the blow", () => {
    const run = ramRun("titanic", "carpathia");
    const r = run.rammer!;
    const base = specFor("carpathia", "olympic");
    expect(r.id).toBe("carpathia");
    expect(r.story).toBe("olympic");
    expect(r.rammer).toBeUndefined();
    expect(r.realNight).toEqual(crushOpenings(base, run.damage!.reachM));
    expect(r.realNight.length).toBeGreaterThan(0);
    // Her way after the blow: square on, her share of the shared normal
    // way (not her 14 knots), losing it with the story's half-life.
    const after = run.damage!.rammerAfterMs;
    expect(r.headway).toEqual({
      startMs: Math.round(after * 100) / 100,
      halfLifeS: HEADWAY_STOP_HALF_LIFE_S,
    });
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(0.5 * 14 * KNOT_MS);
    expect(r.shelter).toEqual(base.shelter);
    expect(ramRammerSpec("titanic", "carpathia")).toBe(r);
    // The Olympic as the rammer: her own afternoon's holes are not hers.
    const o = ramRammerSpec("titanic", "olympic")!;
    expect(o.rammer).toBeUndefined();
    expect(o.realNight.map((k) => k.compartmentId)).not.toContain("aft-peak");
  });

  it("strikes where the ram spec says, whatever rooms its holes open", () => {
    const t = ramTargetSpec("titanic", "lusitania");
    const rooms = [...new Set(t.realNight.map((o) => o.compartmentId))];
    expect(rooms.length).toBeGreaterThan(1);
    expect(rammerHitXFor(t, rooms)).toBe(t.rammer!.hitX);
  });
});
