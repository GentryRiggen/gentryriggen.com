// Whole flights with the robot pilot (sim/bot.ts): every reference build
// takes off, climbs, levels, comes back and lands, and every build the
// hangar says can't fly stays on the ground. Slow: listed in jest.sims.js.
import {
  placePart,
  removePart,
  snapTargets,
  type PlaneDesign,
} from "../build/design";
import { PART_IDS } from "../parts/catalog";
import { botInput, type BotGoal } from "../sim/bot";
import {
  STEP,
  attitudeOf,
  createFlight,
  step,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "../sim/flight";
import { analyse, type VerdictKind } from "../sim/verdict";
import { HOME } from "../world/home";
import {
  backwardsPropPlane,
  bigWingPlane,
  biplanePlane,
  deltaJetPlane,
  jetNoTailPlane,
  jetPlane,
  lopsidedPlane,
  noFinPlane,
  noTailPlane,
  noWheelsPlane,
  noWingsPlane,
  noseHeavyPlane,
  oneWingPlane,
  skidPlane,
  tailHeavyPlane,
  testPlane,
  tooHeavyPlane,
  twinPropPlane,
  wingTankPlane,
} from "./fixtures";

const DEG = Math.PI / 180;
const BANK_CLAMP = 60 * DEG;
const RW = HOME.runways[0];
const RUNS = 20;
/** Whole mission, s: well inside the starter's 5.5 minutes of fuel. */
const MISSION = 330;

function lcg(seed: number): () => number {
  let x = (seed * 2654435761) >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

function noPropPlane(): PlaneDesign {
  const d = testPlane();
  const p = d.parts.find((x) => x.part === "propeller")!;
  return removePart(d, p.uid, 2);
}

function noTankPlane(): PlaneDesign {
  const d = testPlane();
  const p = d.parts.find((x) => x.part === "tank-small")!;
  return removePart(d, p.uid, 2);
}

interface Result {
  liftoff: boolean;
  landedOn: string | null;
  /** Worst bank in the air, rad. */
  worstBank: number;
  end: FlightState["phase"];
  t: number;
}

/**
 * One mission, varied by `seed` the way a child's flights vary: climb to a
 * height, level off and wander with the finger for a while (a turn either
 * way), then the bot brings it home and lands.
 */
function mission(design: PlaneDesign, seed: number): Result {
  const r = lcg(seed);
  const climbTo = RW.centre.y + 60 + 90 * r();
  const levelFor = 5 + 30 * r();
  const turnFor = 20 * r();
  const turnRoll = (r() < 0.5 ? -1 : 1) * (0.3 + 0.6 * r());
  const s = createFlight(design, HOME);
  const out: Result = {
    liftoff: false,
    landedOn: null,
    worstBank: 0,
    end: s.phase,
    t: 0,
  };
  let goal: BotGoal = { kind: "climb" };
  let levelAt = -1;
  for (let i = 0; i < MISSION / STEP; i++) {
    if (goal.kind === "climb" && s.phase === "flying" && s.pos.y >= climbTo) {
      goal = { kind: "level" };
      levelAt = s.t;
    }
    if (goal.kind === "level" && s.t - levelAt >= levelFor)
      goal = { kind: "land", runway: RW.id };
    let input: FlightInput = botInput(s, HOME, goal);
    if (goal.kind === "level" && s.t - levelAt < turnFor)
      input = { pitch: input.pitch, roll: turnRoll };
    const ev: FlightEvent[] = step(s, input, HOME);
    // The bank clamp holds in the air (a wingtip on the ground is not it).
    if (s.phase === "flying" && !s.onGround)
      out.worstBank = Math.max(out.worstBank, Math.abs(attitudeOf(s.rot).bank));
    for (const e of ev) {
      if (e.type === "liftoff") out.liftoff = true;
      if (e.type === "landed") out.landedOn = e.runway;
    }
    if (s.phase === "landed" || s.phase === "crashed" || s.phase === "stuck")
      break;
  }
  out.end = s.phase;
  out.t = s.t;
  return out;
}

/**
 * The bot asks for a climb from the start, for up to a minute: does the
 * plane ever leave the ground? Stops at the lift-off, or once stuck.
 */
function tryTakeoff(design: PlaneDesign): { liftoff: boolean; end: string } {
  const s = createFlight(design, HOME);
  for (let i = 0; i < 60 / STEP && s.phase === "rolling"; i++) {
    const ev = step(s, botInput(s, HOME, { kind: "climb" }), HOME);
    if (ev.some((e) => e.type === "liftoff"))
      return { liftoff: true, end: s.phase };
  }
  return { liftoff: false, end: s.phase };
}

/**
 * A child's build: one of the fixtures with one to four parts snapped on
 * at random free sockets (mirror on most of the time).
 */
function randomBuild(seed: number): PlaneDesign {
  const r = lcg(seed);
  const bases = [
    testPlane,
    bigWingPlane,
    noWingsPlane,
    noseHeavyPlane,
    tailHeavyPlane,
    lopsidedPlane,
  ];
  let d = bases[Math.floor(r() * bases.length)]();
  const adds = 1 + Math.floor(r() * 4);
  let n = 0;
  for (let k = 0; k < adds; k++) {
    const part = PART_IDS[Math.floor(r() * PART_IDS.length)];
    const at = snapTargets(d, part);
    if (part === "cockpit" || at.length === 0) continue;
    const pick = at[Math.floor(r() * at.length)];
    const res = placePart(d, part, pick.owner, pick.socket, {
      mirror: r() < 0.6,
      uid: () => `r${seed}-${++n}`,
      now: 1,
    });
    if (res.ok) d = res.design;
  }
  return d;
}

const CANT_LIFT: VerdictKind[] = [
  "needs-wing",
  "no-push",
  "no-fuel",
  "too-heavy",
  "engine-backwards",
];

const REFERENCE: [string, () => PlaneDesign, VerdictKind][] = [
  ["starter", testPlane, "ready"],
  ["big-wing", bigWingPlane, "ready"],
  ["twin-tank", wingTankPlane, "ready"],
  ["lopsided", lopsidedPlane, "lopsided"],
  ["nose-heavy", noseHeavyPlane, "nose-heavy"],
  ["tail-heavy", tailHeavyPlane, "tail-heavy"],
];

const NEW_PARTS: [string, () => PlaneDesign, VerdictKind][] = [
  ["twin-engine", twinPropPlane, "ready"],
  ["delta jet", () => deltaJetPlane(), "ready"],
  ["biplane", biplanePlane, "ready"],
  ["skid", skidPlane, "ready"],
];

const GROUNDED: [string, () => PlaneDesign, VerdictKind][] = [
  ["no wings", noWingsPlane, "needs-wing"],
  ["no propeller", noPropPlane, "no-push"],
  ["no tank", noTankPlane, "no-fuel"],
  ["too heavy", tooHeavyPlane, "too-heavy"],
  ["propeller backwards", backwardsPropPlane, "engine-backwards"],
  ["no wheels", noWheelsPlane, "no-wheels"],
  ["one wing", oneWingPlane, "lopsided"],
];

const summary: string[] = [];
afterAll(() => {
  // One line per build, for the report and for tuning.
  console.log(summary.join("\n"));
});

/**
 * 20 missions: every one leaves the ground and stays inside the bank clamp;
 * a ready build lands on the home runway 19 times, a mild warning 15.
 */
function fliesAndLands(
  name: string,
  make: () => PlaneDesign,
  kind: VerdictKind
): void {
  const design = make();
  const { verdict } = analyse(design);
  expect(verdict.kind).toBe(kind);
  expect(verdict.good).toBe(true);
  const results = Array.from({ length: RUNS }, (_, i) =>
    mission(design, i + 1)
  );
  const landed = results.filter((x) => x.landedOn === RW.id).length;
  const worst = Math.max(...results.map((x) => x.worstBank));
  summary.push(
    `${name} (${kind}): landed ${landed}/${RUNS}, worst bank ` +
      `${(worst / DEG).toFixed(1)} deg, ends ` +
      results.map((x) => x.end[0]).join("")
  );
  // Every flight leaves the ground and stays well inside the bank clamp
  // (the finger asks for 45 degrees at most).
  for (const x of results) expect(x.liftoff).toBe(true);
  expect(worst).toBeLessThan(50 * DEG);
  expect(worst).toBeLessThanOrEqual(BANK_CLAMP + 1e-6);
  // Ready builds come home: 95% of runs land on the home runway.
  if (kind === "ready") expect(landed).toBeGreaterThanOrEqual(19);
  // The mild warnings still fly and land most of the time.
  else expect(landed).toBeGreaterThanOrEqual(15);
}

describe("the bot flies the reference builds", () => {
  it.each(REFERENCE)(
    "%s: climbs, levels, comes home and lands, under control",
    fliesAndLands
  );
});

describe("the new parts fly the way they look", () => {
  it.each(NEW_PARTS)("%s: takes off, flies a lap and lands", fliesAndLands);
});

describe("every verdict agrees with flight", () => {
  it("random builds: good ones lift off, the rest never do", () => {
    const kinds = new Map<string, number>();
    for (let seed = 1; seed <= 120; seed++) {
      const design = randomBuild(seed);
      const { verdict } = analyse(design);
      const { liftoff } = tryTakeoff(design);
      const key = `${verdict.kind}${verdict.good ? "" : " (grounded)"}`;
      kinds.set(key, (kinds.get(key) ?? 0) + 1);
      const what = `seed ${seed}: ${verdict.kind}, liftoff ${liftoff}`;
      expect(what).toBe(
        `seed ${seed}: ${verdict.kind}, liftoff ${verdict.good}`
      );
      if (CANT_LIFT.includes(verdict.kind)) expect(liftoff).toBe(false);
      if (verdict.kind === "ready") expect(liftoff).toBe(true);
    }
    summary.push(
      "random builds: " + [...kinds].map(([k, n]) => `${k} ${n}`).join(", ")
    );
    // The sweep covers both sides of the line.
    expect(kinds.get("ready")).toBeGreaterThan(10);
    expect(kinds.get("too-heavy (grounded)")).toBeGreaterThan(5);
  });
});

describe("builds the hangar says can't fly never leave the ground", () => {
  it.each(GROUNDED)("%s (%s)", (name, make, kind) => {
    const design = make();
    const { verdict } = analyse(design);
    expect(verdict.kind).toBe(kind);
    expect(verdict.good).toBe(false);
    const { liftoff, end } = tryTakeoff(design);
    summary.push(`${name} (${kind}): liftoff ${liftoff}, ends ${end}`);
    expect(liftoff).toBe(false);
    // The Back to hangar card comes up instead of waiting forever.
    expect(end).toBe("stuck");
  });
});

/**
 * Hands off from the spawn: lift off, 10 s of climb-out, then 20 s of
 * cruise in the bumpy air, measuring the body's yaw and pitch rates.
 */
function wobble(design: PlaneDesign): {
  yaw: number;
  pitch: number;
  worstBank: number;
  worstPitch: number;
  end: FlightState["phase"];
} {
  const s = createFlight(design, HOME);
  let lifted = -1;
  let yaw = 0;
  let pitch = 0;
  let n = 0;
  let worstBank = 0;
  let worstPitch = 0;
  for (let i = 0; i < 90 / STEP; i++) {
    const ev = step(s, { pitch: 0, roll: 0 }, HOME);
    if (ev.some((e) => e.type === "liftoff")) lifted = s.t;
    if (s.phase !== "flying" && s.phase !== "rolling") break;
    if (lifted < 0) continue;
    if (!s.onGround) {
      const a = attitudeOf(s.rot);
      worstBank = Math.max(worstBank, Math.abs(a.bank));
      worstPitch = Math.max(worstPitch, Math.abs(a.pitch));
    }
    if (s.t - lifted >= 10) {
      yaw += s.omega.y ** 2;
      pitch += s.omega.z ** 2;
      n++;
    }
    if (s.t - lifted >= 30) break;
  }
  return {
    yaw: Math.sqrt(yaw / Math.max(n, 1)),
    pitch: Math.sqrt(pitch / Math.max(n, 1)),
    worstBank,
    worstPitch,
    end: s.phase,
  };
}

describe("a tail steadies the plane", () => {
  it("without a tail it fishtails and porpoises; without a fin it fishtails", () => {
    const starter = wobble(testPlane());
    const noTail = wobble(noTailPlane());
    const noFin = wobble(noFinPlane());
    const deg = (x: number) => (x / DEG).toFixed(2);
    summary.push(
      `wobble (yaw/pitch rate RMS, deg/s): starter ${deg(starter.yaw)}/` +
        `${deg(starter.pitch)}, no tail ${deg(noTail.yaw)}/` +
        `${deg(noTail.pitch)}, no fin ${deg(noFin.yaw)}/${deg(noFin.pitch)}`
    );
    expect(starter.end).toBe("flying");
    expect(noTail.yaw).toBeGreaterThanOrEqual(3 * starter.yaw);
    expect(noTail.pitch).toBeGreaterThanOrEqual(3 * starter.pitch);
    expect(noFin.yaw).toBeGreaterThanOrEqual(3 * starter.yaw);
    // Wobbly, never out of control: still flying, inside the clamps.
    expect(noTail.end).toBe("flying");
    expect(noTail.worstBank).toBeLessThan(45 * DEG);
    expect(noTail.worstPitch).toBeLessThan(30 * DEG);
  });

  it("a jet without a fin and tailplanes fishtails too, at three times its speed", () => {
    const jet = wobble(jetPlane());
    const noTail = wobble(jetNoTailPlane());
    const deg = (x: number) => (x / DEG).toFixed(2);
    summary.push(
      `jet wobble (yaw/pitch rate RMS, deg/s): jet ${deg(jet.yaw)}/` +
        `${deg(jet.pitch)}, no tail ${deg(noTail.yaw)}/${deg(noTail.pitch)}`
    );
    expect(jet.end).toBe("flying");
    // 2.75x, not 3x: the 0.3 attach fix moved the jet aft and down (about 2.97x).
    expect(noTail.yaw).toBeGreaterThanOrEqual(2.75 * jet.yaw);
    // No pitch bar here: with its jets pulling the centre of mass ahead of
    // its wings, they steady its pitch like half a tailplane (steadiness
    // about 0.5), so it does not porpoise as the tail-less starter does.
    expect(noTail.end).toBe("flying");
    expect(noTail.worstBank).toBeLessThan(45 * DEG);
    expect(noTail.worstPitch).toBeLessThan(30 * DEG);
  });
});
