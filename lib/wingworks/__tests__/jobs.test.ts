import { starterPlane } from "../starter";
import {
  createFlight,
  type FlightEvent,
  type FlightState,
} from "../sim/flight";
import { CARGO_UNIT_KG } from "../sim/mass";
import { WORLD } from "../world/archipelago";
import { GLASS_BREAK, JOBS, type Job } from "../jobs/jobs";
import {
  canCarry,
  createJobRun,
  jobStars,
  jobStart,
  noteEvents,
  timeLeft,
  twistState,
  type JobRun,
} from "../jobs/run";
import { startOn } from "../world/world";

const design = starterPlane("s", 1);
const job = (id: Job["id"]): Job => JOBS.find((j) => j.id === id)!;
/** two-crates' clock and crate-next-door's fuel bar, as jobs.ts sets them. */
const twoCratesTime = (() => {
  const t = job("two-crates").twists[0];
  if (t.kind !== "time") throw new Error("two-crates: time first");
  return t.s;
})();
const crateFuel = (() => {
  const t = job("crate-next-door").twists[1];
  if (t.kind !== "fuel") throw new Error("crate-next-door: fuel second");
  return t.frac;
})();

/** A hand-made state: only what the tracker reads. */
function state(over: Partial<FlightState> = {}): FlightState {
  const s = createFlight(design, WORLD);
  s.cargoKg = 4 * CARGO_UNIT_KG;
  return Object.assign(s, over);
}
const landedAt = (runway: string): FlightEvent => ({
  type: "landed",
  runway,
  where: "runway",
});
const liftoff: FlightEvent = { type: "liftoff" };

function run(id: Job["id"]): JobRun {
  return createJobRun(job(id), design);
}
function note(r: JobRun, e: FlightEvent[], s: FlightState) {
  noteEvents(r, e, s, WORLD);
}

describe("deliveries", () => {
  it("delivers on landed at the destination runway", () => {
    const r = run("crate-next-door");
    note(r, [liftoff], state({ t: 1 }));
    note(r, [landedAt("palm")], state({ t: 40, cargoKg: CARGO_UNIT_KG }));
    expect(r.done).toBe("delivered");
    expect(jobStars(r)).toBeGreaterThanOrEqual(1);
  });

  it("landed elsewhere does not finish", () => {
    const r = run("two-crates");
    note(r, [liftoff, landedAt("palm")], state({ t: 20 }));
    expect(r.done).toBeNull();
  });

  it("touchdown, water or field landings do not finish", () => {
    const r = run("crate-next-door");
    const s = state({ t: 30, cargoKg: CARGO_UNIT_KG });
    note(r, [{ type: "touchdown", speed: 1 }], s);
    note(r, [{ type: "landed", runway: null, where: "water" }], s);
    note(r, [{ type: "landed", runway: null, where: "field" }], s);
    // A runway landing that is not the destination's.
    note(r, [{ type: "landed", runway: "home", where: "runway" }], s);
    expect(r.done).toBeNull();
  });

  it("boosters dropping keep intact", () => {
    const r = run("crate-next-door");
    note(r, [{ type: "drop", uids: ["b1"] }], state());
    expect(twistState(r, 0, state())).toBe("pending");
    note(r, [{ type: "tear", uids: ["w1"], speed: 5 }], state());
    expect(twistState(r, 0, state())).toBe("lost");
  });

  it("cargo lost", () => {
    const r = run("two-crates");
    note(r, [liftoff], state({ t: 1 }));
    note(r, [landedAt("orchard")], state({ t: 50, cargoKg: CARGO_UNIT_KG }));
    expect(r.done).toBe("lost");
    expect(jobStars(r)).toBe(0);
  });

  it("glass breaks over GLASS_BREAK", () => {
    const r = run("glass");
    note(r, [liftoff], state({ t: 1 }));
    note(r, [{ type: "touchdown", speed: GLASS_BREAK + 0.1 }], state({ t: 5 }));
    expect(r.broken).toBe(true);
    note(r, [landedAt("orchard")], state({ t: 60, cargoKg: CARGO_UNIT_KG }));
    expect(r.done).toBe("broken");
    expect(jobStars(r)).toBe(0);
  });

  it("only glass breaks", () => {
    const r = run("crate-next-door");
    note(r, [{ type: "touchdown", speed: 4 }], state());
    expect(r.broken).toBe(false);
  });

  it("time twist runs from the first liftoff", () => {
    const limit = twoCratesTime;
    const make = (landT: number) => {
      const r = run("two-crates");
      note(r, [liftoff], state({ t: 10 }));
      note(r, [liftoff], state({ t: 99 })); // a later liftoff does not restart it
      note(r, [landedAt("orchard")], state({ t: landT, cargoKg: 80 }));
      return r;
    };
    expect(twistState(make(10 + limit - 10), 0, state())).toBe("ok");
    expect(twistState(make(10 + limit + 1), 0, state())).toBe("lost");
    // Still flying: pending until the limit passes.
    const r = run("two-crates");
    expect(twistState(r, 0, state({ t: 500 }))).toBe("pending");
    note(r, [liftoff], state({ t: 10 }));
    expect(twistState(r, 0, state({ t: 10 + limit - 1 }))).toBe("pending");
    expect(twistState(r, 0, state({ t: 10 + limit + 1 }))).toBe("lost");
  });

  it("gentle twist tracks maxSink over all touchdowns", () => {
    const r = run("glass");
    note(r, [{ type: "touchdown", speed: 1 }], state());
    expect(twistState(r, 0, state())).toBe("pending");
    note(r, [{ type: "touchdown", speed: 1.6 }], state());
    note(r, [{ type: "touchdown", speed: 0.5 }], state());
    expect(r.maxSink).toBe(1.6);
    expect(twistState(r, 0, state())).toBe("lost");
  });

  it("fuel twist reads fuel at the landed event", () => {
    const mk = (frac: number) => {
      const r = run("crate-next-door");
      const s = state({ t: 30, cargoKg: CARGO_UNIT_KG });
      s.fuel = s.fuelMax * frac;
      note(r, [landedAt("palm")], s);
      return r;
    };
    expect(twistState(mk(crateFuel + 0.05), 1, state())).toBe("ok");
    expect(twistState(mk(crateFuel - 0.05), 1, state())).toBe("lost");
  });

  it("fuel twist reads the tanks at the touchdown, not the runway's refill", () => {
    const r = run("crate-next-door");
    note(r, [liftoff], state({ t: 1 }));
    const touch = state({ t: 30, cargoKg: CARGO_UNIT_KG });
    touch.fuel = touch.fuelMax * 0.3;
    note(r, [{ type: "touchdown", speed: 1 }], touch);
    const refilled = state({ t: 34, cargoKg: CARGO_UNIT_KG });
    note(r, [landedAt("palm")], refilled);
    expect(r.done).toBe("delivered");
    expect(twistState(r, 1, refilled)).toBe("lost");
  });

  it("the clock: full before liftoff, counting down after, stopped at the end", () => {
    const r = run("two-crates");
    expect(timeLeft(r, state({ t: 5 }))).toBe(twoCratesTime);
    note(r, [liftoff], state({ t: 10 }));
    expect(timeLeft(r, state({ t: 70 }))).toBe(twoCratesTime - 60);
    expect(timeLeft(r, state({ t: 500 }))).toBe(0);
    note(
      r,
      [landedAt("orchard")],
      state({ t: 100, cargoKg: 2 * CARGO_UNIT_KG })
    );
    expect(timeLeft(r, state({ t: 400 }))).toBe(twoCratesTime - 90);
    expect(timeLeft(run("crate-next-door"), state())).toBeNull();
  });

  it("a delivery starts loaded on the pickup runway", () => {
    const j = job("apples");
    const at = jobStart(j, WORLD);
    const port = WORLD.airports.find((a) => a.id === "orchard")!;
    expect(at.start).toEqual(startOn(WORLD, port.runway, port.takeoffDir));
    expect(at.cargoUnits).toBe(2);
  });

  it("without twist is decided from the design", () => {
    expect(twistState(run("heavy"), 1, state())).toBe("ok");
    const withBalloon = {
      ...design,
      parts: [
        ...design.parts,
        {
          uid: "x",
          part: "balloon" as const,
          parent: null,
          socket: null,
          pose: 0,
        },
      ],
    };
    const r = createJobRun(job("heavy"), withBalloon);
    expect(r.without).toBe(false);
    expect(twistState(r, 1, state())).toBe("lost");
  });

  it("stars", () => {
    const deliver = (torn: boolean, fuelFrac: number) => {
      const r = run("crate-next-door");
      note(r, [liftoff], state({ t: 1 }));
      if (torn) note(r, [{ type: "tear", uids: ["a"], speed: 5 }], state());
      const s = state({ t: 40, cargoKg: CARGO_UNIT_KG });
      s.fuel = s.fuelMax * fuelFrac;
      note(r, [landedAt("palm")], s);
      return r;
    };
    expect(jobStars(deliver(false, 0.9))).toBe(3);
    expect(jobStars(deliver(true, 0.9))).toBe(2);
    expect(jobStars(deliver(true, 0.1))).toBe(1);
    // Not delivered: nothing, twists or not.
    const r = run("crate-next-door");
    expect(jobStars(r)).toBe(0);
  });

  it("data", () => {
    const ids = new Set(WORLD.airports.map((a) => a.id));
    let last = 0;
    for (const j of JOBS) {
      expect(j.from).not.toBe(j.to);
      expect(ids.has(j.from)).toBe(true);
      expect(ids.has(j.to)).toBe(true);
      expect(j.units).toBeLessThanOrEqual(6);
      expect(j.opensAt).toBeGreaterThanOrEqual(last);
      last = j.opensAt;
      expect(j.twists).toHaveLength(2);
    }
  });

  it("canCarry", () => {
    expect(canCarry(job("crate-next-door"), design)).toBe(true);
    expect(canCarry(job("two-crates"), design)).toBe(false);
  });
});
