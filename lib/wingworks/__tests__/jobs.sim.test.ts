// Every delivery flown by the robot pilot (sim/bot.ts, the `deliver` goal):
// each job is delivered by a build made only of the parts open when it
// opens, each twist is earned by some sensible build with 15 to 30% to
// spare (that is how the time and fuel numbers in jobs.ts were set), the
// clock means something, and the ridge needs the climb. Slow: listed in
// jest.sims.js.
import type { PlaneDesign } from "../build/design";
import { JOBS, type Job, type JobId } from "../jobs/jobs";
import {
  canCarry,
  createJobRun,
  jobStars,
  jobStart,
  noteEvents,
  twistState,
  type JobRun,
} from "../jobs/run";
import { unlockedParts } from "../progress/unlocks";
import { botInput, type BotGoal } from "../sim/bot";
import {
  STEP,
  createFlight,
  step,
  type FlightEvent,
  type FlightState,
} from "../sim/flight";
import { analyse } from "../sim/verdict";
import { WORLD } from "../world/archipelago";
import { surfaceAt } from "../world/world";
import {
  bigWingPlane,
  fastFreighterPlane,
  haulerPlane,
  heavyLifterPlane,
  smallWingFreighterPlane,
  speedyHaulerPlane,
  testPlane,
} from "./fixtures";

/** A delivery's whole time, s. */
const MISSION = 600;
/** A tuned twist is earned with this much to spare, at least and at most. */
const MARGIN = { least: 1.15, most: 1.3 };

/** Once delivered a twist depends on the run alone. */
const SETTLED = { t: Infinity } as FlightState;

const job = (id: JobId): Job => JOBS.find((j) => j.id === id)!;

const BUILDS: Record<string, () => PlaneDesign> = {
  starter: testPlane,
  "big wings": bigWingPlane,
  hauler: haulerPlane,
  "speedy hauler": speedyHaulerPlane,
  "fast freighter": fastFreighterPlane,
  "heavy lifter": heavyLifterPlane,
  "small-wing freighter": smallWingFreighterPlane,
};

/** The build that delivers each job (star 1). */
const DELIVERS: Record<JobId, string> = {
  "crate-next-door": "starter",
  "two-crates": "hauler",
  apples: "hauler",
  glass: "starter",
  "over-the-ridge": "hauler",
  heavy: "heavy lifter",
};

/** The build that earns each twist (stars 2 and 3), in the job's order. */
const EARNS: Record<JobId, [string, string]> = {
  // intact; fuel
  "crate-next-door": ["starter", "starter"],
  // time; intact
  "two-crates": ["speedy hauler", "hauler"],
  // time; fuel
  apples: ["fast freighter", "fast freighter"],
  // gentle (the bot's gentle approach on big wings); time
  glass: ["big wings", "big wings"],
  // time; intact
  "over-the-ridge": ["fast freighter", "hauler"],
  // intact; without clever parts (the starting kit alone)
  heavy: ["heavy lifter", "heavy lifter"],
};

interface Delivery {
  run: JobRun;
  stars: number;
  events: FlightEvent[];
  /** Seconds from the first liftoff to the delivering landing. */
  took: number | null;
  /** Where the first part tore off, and the ground there (m). */
  firstTear: { x: number; z: number; ground: number } | null;
  end: string;
}

const flown = new Map<string, Delivery>();

/** The bot flies `build` on `id`, from its pickup runway, loaded. */
function deliver(
  build: string,
  id: JobId,
  over: Partial<BotGoal> = {}
): Delivery {
  const key = `${build}|${id}|${JSON.stringify(over)}`;
  const hit = flown.get(key);
  if (hit) return hit;
  const j = job(id);
  const design = BUILDS[build]();
  const { start, cargoUnits } = jobStart(j, WORLD);
  const s = createFlight(design, WORLD, { start, cargoUnits });
  const run = createJobRun(j, design);
  const goal: BotGoal = { kind: "deliver", from: j.from, to: j.to, ...over };
  const events: FlightEvent[] = [];
  let firstTear: Delivery["firstTear"] = null;
  for (let i = 0; i < MISSION / STEP; i++) {
    const ev = step(s, botInput(s, WORLD, goal), WORLD);
    noteEvents(run, ev, s, WORLD);
    events.push(...ev);
    if (!firstTear && ev.some((e) => e.type === "tear"))
      firstTear = {
        x: s.pos.x,
        z: s.pos.z,
        ground: surfaceAt(WORLD, s.pos.x, s.pos.z),
      };
    if (run.done !== null) break;
    if (s.phase === "crashed" || s.phase === "stuck") break;
  }
  const out: Delivery = {
    run,
    stars: jobStars(run),
    events,
    took:
      run.endT !== null && run.startT !== null ? run.endT - run.startT : null,
    firstTear,
    end: s.phase,
  };
  flown.set(key, out);
  return out;
}

const summary: string[] = [];
afterAll(() => {
  // One line per flight, for the report and for tuning.
  console.log([...new Set(summary)].join("\n"));
});

function line(build: string, id: JobId, d: Delivery): string {
  const r = d.run;
  return (
    `${id} by ${build}: ${r.done ?? d.end}, ${d.stars} stars, ` +
    `took ${d.took?.toFixed(1) ?? "-"} s, fuel left ` +
    `${r.landedFuelFrac?.toFixed(3) ?? "-"}, worst touchdown ` +
    `${r.maxSink.toFixed(2)} m/s${r.torn ? ", torn" : ""}`
  );
}

describe("deliveries", () => {
  it.each(JOBS.map((j) => [j.id] as [JobId]))(
    "%s: delivered by a build made only of parts open at its opensAt",
    (id) => {
      const j = job(id);
      const build = DELIVERS[id];
      const design = BUILDS[build]();
      const open = unlockedParts(j.opensAt, []);
      for (const p of design.parts)
        expect([p.part, open.has(p.part)]).toEqual([p.part, true]);
      expect(canCarry(j, design)).toBe(true);
      expect(analyse(design).verdict.good).toBe(true);
      const d = deliver(build, id);
      summary.push(line(build, id, d));
      expect(d.run.done).toBe("delivered");
      expect(d.stars).toBeGreaterThanOrEqual(1);
      expect(d.took!).toBeLessThan(MISSION);
    }
  );
});

describe("each twist is earnable", () => {
  const cases = JOBS.flatMap((j) =>
    ([0, 1] as const).map(
      (i) => [j.id, i, j.twists[i].kind] as [JobId, 0 | 1, string]
    )
  );
  it.each(cases)("%s twist %i (%s)", (id, i) => {
    const j = job(id);
    const build = EARNS[id][i];
    const design = BUILDS[build]();
    const open = unlockedParts(j.opensAt, []);
    for (const p of design.parts)
      expect([p.part, open.has(p.part)]).toEqual([p.part, true]);
    const d = deliver(build, id);
    summary.push(line(build, id, d));
    expect(d.run.done).toBe("delivered");
    expect(twistState(d.run, i, SETTLED)).toBe("ok");
    const tw = j.twists[i];
    // The tuned numbers leave 15 to 30% to spare.
    if (tw.kind === "time") {
      const spare = tw.s / d.took!;
      summary.push(`  ${id} time ${tw.s} s: ${pct(spare)} to spare`);
      expect(spare).toBeGreaterThanOrEqual(MARGIN.least);
      expect(spare).toBeLessThanOrEqual(MARGIN.most);
    }
    if (tw.kind === "fuel") {
      const spare = d.run.landedFuelFrac! / tw.frac;
      summary.push(`  ${id} fuel ${tw.frac}: ${pct(spare)} to spare`);
      expect(spare).toBeGreaterThanOrEqual(MARGIN.least);
      expect(spare).toBeLessThanOrEqual(MARGIN.most);
    }
  });
});

function pct(x: number): string {
  return `${((x - 1) * 100).toFixed(1)}%`;
}

describe("a ready plane with a high stall lands", () => {
  it("small wings with two cargo boxes deliver crate-next-door", () => {
    // Its stall is high, so it meets the runway faster than 35 m/s: the
    // touchdown must still count, or it flies off the far end and ditches.
    const j = job("crate-next-door");
    const design = smallWingFreighterPlane();
    // Every part is open at 1 star (the big tank is the first unlock).
    const open = unlockedParts(1, []);
    for (const p of design.parts)
      expect([p.part, open.has(p.part)]).toEqual([p.part, true]);
    expect(canCarry(j, design)).toBe(true);
    expect(analyse(design).verdict.good).toBe(true);
    const d = deliver("small-wing freighter", "crate-next-door");
    summary.push(line("small-wing freighter", "crate-next-door", d));
    expect(d.run.done).toBe("delivered");
    expect(d.stars).toBeGreaterThanOrEqual(1);
  });
});

describe("the twists mean something", () => {
  it("twists aren't free: the starter with a cargo box misses apples' clock", () => {
    const j = job("apples");
    const i = j.twists.findIndex((t) => t.kind === "time") as 0 | 1;
    const d = deliver("hauler", "apples");
    summary.push(line("hauler", "apples", d) + " (the clock)");
    expect(d.run.done).toBe("delivered");
    expect(twistState(d.run, i, SETTLED)).toBe("lost");
  });

  it("ridge needs the climb: at a fixed 60 m cruise the bot flies into it", () => {
    const d = deliver("hauler", "over-the-ridge", { cruise: 60 });
    summary.push(
      `over-the-ridge at 60 m: ${d.end}, events ` +
        [...new Set(d.events.map((e) => e.type))].join(" ") +
        `, first tear over ground ${d.firstTear?.ground.toFixed(0) ?? "-"} m`
    );
    expect(d.run.done).toBeNull();
    // It hits the ridge: a crash, or parts torn off on its slope and the
    // wreck left there (the flight model calls a hillside hit at this speed
    // a tear, not a crash).
    const crashed = d.events.some((e) => e.type === "crash");
    const tornOnRidge = d.firstTear !== null && d.firstTear.ground > 40;
    expect(crashed || tornOnRidge).toBe(true);
    expect(["crashed", "stuck"]).toContain(d.end);
    // The same plane climbing over it delivers.
    expect(deliver("hauler", "over-the-ridge").run.done).toBe("delivered");
  });
});
