import { SHIPS } from "../../ships";
import type { SimEvent } from "../../sim/events";
import type { SimFrame, SimTrack } from "../../sim/track";
import { aimLayout } from "../aimGeometry";
import {
  CHALLENGES,
  CHALLENGE_IDS,
  type Challenge,
  type ChallengeResult,
  type ChallengeSetup,
  UPSIDE_DOWN_DEG,
  challengeChoice,
  challengeOf,
  challengeResultOf,
  goalMet,
  isChallengeId,
  judge,
  lockedSetup,
  nextChallengeId,
  startSetupOf,
} from "../challenges";
import { ramRun } from "../ramSpec";

/**
 * Ship crash challenges (1.56): the data and the pure judge. Fast lane:
 * no sim runs here (`challengeSims.test.ts` plays each one).
 */

const setup = (more: Partial<ChallengeSetup> = {}): ChallengeSetup => ({
  side: "starboard",
  stopped: false,
  angleDeg: 90,
  speed: "full",
  sea: "olympic",
  ...more,
});

const result = (more: Partial<ChallengeResult> = {}): ChallengeResult => ({
  fate: "afloat",
  broke: false,
  sankAtS: null,
  leanDeg: 0,
  ...more,
});

const challenge = (more: Partial<Challenge> = {}): Challenge => ({
  id: "fitz-float",
  target: "fitzgerald",
  rammer: "lusitania",
  goal: "sink",
  title: "t",
  lead: "l",
  hint: "h",
  startSpeed: "full",
  stars: [{ words: "a" }, { words: "b" }, { words: "c" }],
  ...more,
});

describe("the challenge list", () => {
  it("has about a dozen, each id once", () => {
    expect(CHALLENGES.length).toBe(12);
    expect(new Set(CHALLENGE_IDS).size).toBe(CHALLENGES.length);
    for (const id of CHALLENGE_IDS) expect(id).toMatch(/^[a-z0-9-]{1,48}$/);
  });

  it("names real ships, never a ship bumping herself, with three stars of words", () => {
    for (const c of CHALLENGES) {
      expect(SHIPS[c.target]).toBeDefined();
      expect(SHIPS[c.rammer]).toBeDefined();
      expect(c.rammer).not.toBe(c.target);
      expect(c.stars).toHaveLength(3);
      for (const s of c.stars) expect(s.words.length).toBeGreaterThan(3);
      expect(c.title.length).toBeGreaterThan(5);
      expect(c.hint.length).toBeGreaterThan(5);
    }
  });

  it("asks for each goal at least once", () => {
    const goals = new Set(CHALLENGES.map((c) => c.goal));
    expect([...goals].sort()).toEqual(
      ["break", "filling", "float", "roll", "sink"].sort()
    );
  });

  it("covers every era, from 1912 to sailing today", () => {
    const years = CHALLENGES.map((c) => SHIPS[c.target].year);
    expect(Math.min(...years)).toBeLessThan(1915);
    expect(Math.max(...years)).toBeGreaterThan(2020);
    expect(years.some((y) => y >= 1930 && y < 1960)).toBe(true);
    expect(years.some((y) => y >= 1960 && y < 2000)).toBe(true);
  });

  it("never asks a sea the challenge has locked away", () => {
    for (const c of CHALLENGES)
      if (c.sea) for (const s of c.stars) if (s.sea) expect(s.sea).toBe(c.sea);
  });

  it("finds a challenge by id, and the next one round the grid", () => {
    expect(isChallengeId("empress-fast")).toBe(true);
    expect(isChallengeId("atlantis")).toBe(false);
    expect(challengeOf("empress-fast")?.target).toBe("empress");
    expect(challengeOf("atlantis")).toBeUndefined();
    expect(nextChallengeId(CHALLENGE_IDS[0])).toBe(CHALLENGE_IDS[1]);
    expect(nextChallengeId(CHALLENGE_IDS[CHALLENGE_IDS.length - 1])).toBe(
      CHALLENGE_IDS[0]
    );
  });
});

describe("a challenge's setup", () => {
  it("starts square on, on her right side, moving, at its speed and sea", () => {
    const empress = challengeOf("empress-fast")!;
    expect(startSetupOf(empress)).toEqual({
      side: "starboard",
      stopped: false,
      angleDeg: 90,
      speed: empress.startSpeed,
      sea: "empress",
    });
    expect(startSetupOf(challengeOf("fitz-float")!).sea).toBe("olympic");
  });

  it("keeps a locked sea whatever is asked", () => {
    const empress = challengeOf("empress-fast")!;
    expect(lockedSetup(empress, setup({ sea: "olympic" })).sea).toBe("empress");
    const free = challengeOf("fitz-float")!;
    const s = setup({ sea: "empress" });
    expect(lockedSetup(free, s)).toBe(s);
  });

  it("is a ram run's choice, the lock applied", () => {
    const empress = challengeOf("empress-fast")!;
    expect(
      challengeChoice(
        empress,
        setup({ hitCompartmentId: "deep-tank", angleDeg: 110, sea: "olympic" })
      )
    ).toEqual({
      hitCompartmentId: "deep-tank",
      side: "starboard",
      stopped: false,
      angleDeg: 110,
      speed: "full",
      sea: "empress",
    });
  });

  it("names only main rooms the aim picture offers, in the sims' setups too", () => {
    // Each target has a middle room the aim screen starts on, and the
    // ram run is built for the start (no sim run).
    for (const c of CHALLENGES) {
      const run = ramRun(
        c.target,
        c.rammer,
        challengeChoice(c, startSetupOf(c))
      );
      expect(run.rammer).not.toBeNull();
      expect(run.target.rammer?.kind).toBe(c.rammer);
      expect(aimLayout(run.target).rooms.length).toBeGreaterThan(3);
    }
  });
});

describe("the goal", () => {
  it("sink: sunk, on the floor or rolled over; never afloat or filling", () => {
    expect(goalMet("sink", result({ fate: "sank" }))).toBe(true);
    expect(goalMet("sink", result({ fate: "floor" }))).toBe(true);
    expect(goalMet("sink", result({ fate: "capsized" }))).toBe(true);
    expect(goalMet("sink", result({ fate: "afloat" }))).toBe(false);
    expect(goalMet("sink", result({ fate: "filling" }))).toBe(false);
  });

  it("float: afloat and safe, not still filling", () => {
    expect(goalMet("float", result({ fate: "afloat" }))).toBe(true);
    expect(goalMet("float", result({ fate: "filling" }))).toBe(false);
    expect(goalMet("float", result({ fate: "capsized" }))).toBe(false);
  });

  it("roll, break and filling read their own part", () => {
    expect(goalMet("roll", result({ fate: "capsized" }))).toBe(true);
    expect(goalMet("roll", result({ fate: "sank" }))).toBe(false);
    expect(goalMet("break", result({ fate: "floor", broke: true }))).toBe(true);
    expect(goalMet("break", result({ fate: "floor" }))).toBe(false);
    expect(goalMet("filling", result({ fate: "filling" }))).toBe(true);
    expect(goalMet("filling", result({ fate: "afloat" }))).toBe(false);
  });
});

describe("judge", () => {
  it("gives nothing when the goal is missed, whatever the rules", () => {
    expect(judge(challenge(), setup(), result({ fate: "afloat" }))).toBe(0);
  });

  it("counts the star rules in order, stopping at the first that fails", () => {
    const c = challenge({
      stars: [
        { words: "a" },
        { words: "b", maxSpeed: "half" },
        { words: "c", maxSpeed: "slow" },
      ],
    });
    const sank = result({ fate: "sank", sankAtS: 600 });
    expect(judge(c, setup({ speed: "full" }), sank)).toBe(1);
    expect(judge(c, setup({ speed: "half" }), sank)).toBe(2);
    expect(judge(c, setup({ speed: "slow" }), sank)).toBe(3);
    // Star 3 alone never counts without star 2.
    const odd = challenge({
      stars: [
        { words: "a" },
        { words: "b", sea: "empress" },
        { words: "c", maxSpeed: "slow" },
      ],
    });
    expect(judge(odd, setup({ speed: "slow" }), sank)).toBe(1);
  });

  it("can ask star 1 for more than the goal", () => {
    const c = challenge({
      stars: [{ words: "a", maxSpeed: "half" }, { words: "b" }, { words: "c" }],
    });
    expect(judge(c, setup({ speed: "full" }), result({ fate: "sank" }))).toBe(
      0
    );
    expect(judge(c, setup({ speed: "half" }), result({ fate: "sank" }))).toBe(
      3
    );
  });

  it("reads speeds at least, seas, ahead and behind, and moving", () => {
    const one = (rule: Challenge["stars"][number], s: ChallengeSetup) =>
      judge(
        challenge({ stars: [{ words: "a" }, rule, { words: "c" }] }),
        s,
        result({ fate: "sank" })
      );
    const min = { words: "b", minSpeed: "half" } as const;
    expect(one(min, setup({ speed: "slow" }))).toBe(1);
    expect(one(min, setup({ speed: "half" }))).toBe(3);
    expect(one(min, setup({ speed: "full" }))).toBe(3);
    const fog = { words: "b", sea: "empress" } as const;
    expect(one(fog, setup())).toBe(1);
    expect(one(fog, setup({ sea: "empress" }))).toBe(3);
    const ahead = { words: "b", from: "ahead" } as const;
    expect(one(ahead, setup({ angleDeg: 90 }))).toBe(1);
    expect(one(ahead, setup({ angleDeg: 95 }))).toBe(3);
    const behind = { words: "b", from: "behind" } as const;
    expect(one(behind, setup({ angleDeg: 90 }))).toBe(1);
    expect(one(behind, setup({ angleDeg: 45 }))).toBe(3);
    const stopped = { words: "b", moving: false } as const;
    expect(one(stopped, setup())).toBe(1);
    expect(one(stopped, setup({ stopped: true }))).toBe(3);
    const moving = { words: "b", moving: true } as const;
    expect(one(moving, setup({ stopped: true }))).toBe(1);
    expect(one(moving, setup())).toBe(3);
  });

  it("times a sinking, and only a sinking", () => {
    const c = challenge({
      stars: [
        { words: "a", withinMin: 20 },
        { words: "b", withinMin: 17 },
        { words: "c" },
      ],
    });
    expect(judge(c, setup(), result({ fate: "sank", sankAtS: 16 * 60 }))).toBe(
      3
    );
    expect(judge(c, setup(), result({ fate: "sank", sankAtS: 18 * 60 }))).toBe(
      1
    );
    expect(judge(c, setup(), result({ fate: "sank", sankAtS: 26 * 60 }))).toBe(
      0
    );
    // On the floor: sunk, but with no time to go under by.
    expect(judge(c, setup(), result({ fate: "floor" }))).toBe(0);
  });

  it("knows upside down from on her side", () => {
    const c = challenge({
      goal: "roll",
      stars: [
        { words: "a" },
        { words: "b", moving: true },
        { words: "c", upsideDown: true },
      ],
    });
    expect(judge(c, setup(), result({ fate: "capsized", leanDeg: 91 }))).toBe(
      2
    );
    expect(
      judge(c, setup(), result({ fate: "capsized", leanDeg: UPSIDE_DOWN_DEG }))
    ).toBe(3);
  });

  it("applies the challenge's locked sea before reading the rules", () => {
    const c = challenge({
      sea: "empress",
      stars: [{ words: "a" }, { words: "b", sea: "empress" }, { words: "c" }],
    });
    expect(judge(c, setup({ sea: "olympic" }), result({ fate: "sank" }))).toBe(
      3
    );
  });
});

describe("a result from a track", () => {
  function frame(t: number, listDeg = 0): SimFrame {
    return {
      t,
      realT: t,
      bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
      water: [],
      waterAboardT: 0,
      trimDeg: 0,
      listDeg,
      power: 1,
      groundedParts: [],
    };
  }
  function track(
    outcome: SimTrack["outcome"],
    events: SimEvent[] = [],
    more: Partial<SimTrack> = {}
  ): SimTrack {
    return {
      frames: [frame(0), frame(600)],
      events,
      outcome,
      sankAtT: outcome === "sank" ? 900 : null,
      brokeAtT: null,
      breakX: null,
      endT: 2400,
      ...more,
    };
  }

  it("reads her fate, her break and the end card's time", () => {
    const r = challengeResultOf(
      track("sank", [{ t: 950, realT: 960, kind: "stern-under" }], {
        brokeAtT: 300,
      })
    );
    expect(r).toEqual({ fate: "sank", broke: true, sankAtS: 960, leanDeg: 0 });
    // No stern-under event: the sim's sinking.
    expect(challengeResultOf(track("sank")).sankAtS).toBe(900);
  });

  it("reads her lean at the end, and no time when she floats", () => {
    const r = challengeResultOf(
      track("floated", [], { frames: [frame(0), frame(600, -178)] })
    );
    expect(r.fate).toBe("capsized");
    expect(r.leanDeg).toBe(178);
    expect(r.sankAtS).toBeNull();
  });
});
