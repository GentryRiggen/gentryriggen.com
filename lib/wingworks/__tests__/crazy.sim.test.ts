// Crazy builds: what an eight-year-old makes once every part is open. Each
// one flies, or the hangar says it can't and the flight ends honestly
// within seconds (the Back to hangar card); none traps the child or goes
// NaN. Whole flights with the robot pilot: listed in jest.sims.js.
import type { PlaneDesign } from "../build/design";
import type { CleverKind } from "../parts/catalog";
import { botInput, type BotGoal } from "../sim/bot";
import {
  STEP,
  createFlight,
  step,
  type FlightEvent,
  type FlightState,
} from "../sim/flight";
import { analyse, type VerdictKind } from "../sim/verdict";
import { HOME } from "../world/home";
import {
  balloonBoosterPlane,
  biplaneJetPlane,
  chuteOnlyPlane,
  chutePlane,
  deltaRocketPlane,
  fiveBalloonPlane,
  floatBalloonPlane,
  floatOneBalloonPlane,
  fourTwinPlane,
  jetPlane,
  oneFloatPlane,
  oneTipBalloonPlane,
  rocketsOnlyPlane,
  wingsOffBalloonPlane,
} from "./fixtures";

/** A flight that flies is watched this long, s. */
const FLY_FOR = 60;
/** A flight that can't fly ends `stuck` within this, s. */
const HONEST_END = 8;

interface Crazy {
  name: string;
  design: () => PlaneDesign;
  /** The verdict the hangar gives it. */
  kind: VerdictKind;
  /** Clever buttons the bot presses, at seconds into the flight. */
  press?: { kind: CleverKind; at: number }[];
}

const CRAZY: Crazy[] = [
  {
    name: "balloons, two boosters and a propeller",
    design: balloonBoosterPlane,
    kind: "ready",
    press: [{ kind: "booster", at: 10 }],
  },
  // It rises and hovers, but has nothing to land on.
  {
    name: "five balloons and nothing else",
    design: fiveBalloonPlane,
    kind: "no-wheels",
  },
  { name: "a biplane with a jet", design: biplaneJetPlane, kind: "ready" },
  {
    name: "delta wings with two jets and a booster",
    design: deltaRocketPlane,
    kind: "ready",
    press: [{ kind: "booster", at: 15 }],
  },
  { name: "floats plus balloons", design: floatBalloonPlane, kind: "ready" },
  {
    name: "a big cockpit with a long body and four twin propellers",
    design: fourTwinPlane,
    kind: "nose-heavy",
  },
  {
    name: "only a parachute and wheels",
    design: chuteOnlyPlane,
    kind: "no-push",
  },
  {
    name: "boosters and nothing else",
    design: rocketsOnlyPlane,
    kind: "ready",
  },
  {
    name: "a balloon with no wings or engine",
    design: wingsOffBalloonPlane,
    kind: "ready",
  },
  {
    name: "floats and one balloon, no engine",
    design: floatOneBalloonPlane,
    kind: "too-heavy",
  },
  {
    name: "one balloon on one wing tip",
    design: oneTipBalloonPlane,
    kind: "lopsided",
  },
  { name: "a float under one wing", design: oneFloatPlane, kind: "lopsided" },
];

interface Outcome {
  liftoff: boolean;
  nan: boolean;
  end: FlightState["phase"];
  /** When it ended (or FLY_FOR if it was still going). */
  t: number;
  events: FlightEvent["type"][];
}

const finite = (s: FlightState): boolean =>
  [s.pos, s.vel, s.omega].every((v) =>
    [v.x, v.y, v.z].every((x) => Number.isFinite(x))
  );

/**
 * The bot climbs for 40 s, then flies level, pressing what it is told;
 * up to FLY_FOR seconds, or until the flight ends.
 */
function flyCrazy(c: Crazy): Outcome {
  const s = createFlight(c.design(), HOME);
  const out: Outcome = {
    liftoff: false,
    nan: false,
    end: s.phase,
    t: 0,
    events: [],
  };
  for (let i = 0; i < FLY_FOR / STEP; i++) {
    const goal: BotGoal = {
      kind: s.t < 40 ? "climb" : "level",
      press: c.press,
    };
    for (const e of step(s, botInput(s, HOME, goal), HOME)) {
      if (e.type === "liftoff") out.liftoff = true;
      out.events.push(e.type);
    }
    if (!finite(s)) out.nan = true;
    if (s.phase !== "flying" && s.phase !== "rolling") break;
  }
  out.end = s.phase;
  out.t = s.t;
  return out;
}

const summary: string[] = [];
afterAll(() => console.log(summary.join("\n")));

describe("crazy builds fly, or get an honest verdict and end in seconds", () => {
  it.each(CRAZY.map((c) => [c.name, c] as const))("%s", (_name, c) => {
    const t0 = Date.now();
    const { verdict } = analyse(c.design());
    const ms = Date.now() - t0;
    const o = flyCrazy(c);
    summary.push(
      `${c.name}: ${verdict.kind}${verdict.good ? "" : " (grounded)"} ` +
        `in ${ms} ms; liftoff ${o.liftoff}, ends ${o.end} at ` +
        `${o.t.toFixed(1)} s [${o.events.join(" ")}]`
    );
    expect(verdict.kind).toBe(c.kind);
    expect(o.nan).toBe(false);
    // What the hangar says is what the plane does.
    if (verdict.good) expect(o.liftoff).toBe(true);
    const flies =
      o.liftoff &&
      o.t >= FLY_FOR - 1e-6 &&
      !o.events.includes("stuck") &&
      !o.events.includes("crash");
    if (!flies) {
      expect(verdict.good).toBe(false);
      expect(o.end).toBe("stuck");
      expect(o.t).toBeLessThanOrEqual(HONEST_END);
    }
  });

  it("the bot presses the clever buttons it is told to, when told", () => {
    const s = createFlight(balloonBoosterPlane(), HOME);
    const goal: BotGoal = {
      kind: "climb",
      press: [{ kind: "booster", at: 5 }],
    };
    let boostAt = -1;
    for (let i = 0; i < 8 / STEP; i++) {
      if (
        step(s, botInput(s, HOME, goal), HOME).some((e) => e.type === "boost")
      )
        boostAt = s.t;
    }
    expect(boostAt).toBeGreaterThan(5 - 1e-6);
    expect(boostAt).toBeLessThan(5 + 2 * STEP);
  });

  it("a parachute opened on the runway stops the plane there: landed", () => {
    const o = flyCrazy({
      name: "chute on the runway",
      design: chutePlane,
      kind: "ready",
      press: [{ kind: "parachute", at: 3 }],
    });
    expect(o.nan).toBe(false);
    expect(o.end).toBe("landed");
    expect(o.t).toBeLessThan(3 + HONEST_END);
  });

  it("a jet on the starter's small tank flies 90 s at full power", () => {
    const s = createFlight(jetPlane(), HOME);
    let dryAt = -1;
    for (let i = 0; i < 95 / STEP && dryAt < 0; i++) {
      const goal: BotGoal = { kind: s.t < 30 ? "climb" : "level" };
      const ev = step(s, botInput(s, HOME, goal), HOME);
      if (ev.some((e) => e.type === "fuel-out")) dryAt = s.t;
    }
    summary.push(`jet on the small tank: dry at ${dryAt.toFixed(1)} s`);
    expect(dryAt === -1 || dryAt >= 90).toBe(true);
  });
});
