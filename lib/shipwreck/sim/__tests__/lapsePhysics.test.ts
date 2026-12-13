import { shownAtClock, storyClockS } from "../../ships/clockLapse";
import type { RammerSpec } from "../../ram/types";
import type { Opening, ShipSpec } from "../../ships/types";
import { lapseRun, rammerOnOneClock, simulate } from "../run";
import { wingShip } from "./testShips";

/**
 * Lapse physics (sim README, "Lapse physics"; the Andrea Doria's R5): a
 * ship with `lapsePhysics` runs her story on her clock, and the finished
 * track is re-timed to shown seconds by her `clockLapse`. A time-lapse
 * film of real physics: the same steps, the same poses, only the times on
 * the track change. Here on the box ship with wing bunkers, its starboard
 * bunker holed low: an hour of clock in about 22 shown minutes (×1 for 10
 * minutes, ×5 after).
 */

const LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [600, 600],
  [1200, 3600],
];

const HOLE: Opening = {
  compartmentId: "stbd",
  areaM2: 0.05,
  zLow: 1,
  zHigh: 1.5,
  x: 0,
  side: "starboard",
};

/** The box ship, holed, on the clock (no lapse at all). */
const plain: ShipSpec = wingShip({ extra: { realNight: [HOLE] } });
/** The same with the lapse, shown in shown seconds (the old way). */
const shownOnly: ShipSpec = { ...plain, clockLapse: LAPSE };
/** The same with lapse physics. */
const lapsed: ShipSpec = { ...shownOnly, lapsePhysics: true };

const END_CLOCK_S = 3600;

describe("lapse physics (the Andrea Doria's R5)", () => {
  const onClock = simulate(plain, plain.realNight, { endT: END_CLOCK_S });
  const film = simulate(lapsed, lapsed.realNight, {
    endT: shownAtClock(lapsed, END_CLOCK_S),
  });

  it("plays an hour of her clock in the lapse's shown time", () => {
    const last = film.frames[film.frames.length - 1];
    expect(last.t).toBeCloseTo(shownAtClock(lapsed, END_CLOCK_S), 0);
    expect(storyClockS(lapsed, last.t)).toBeCloseTo(END_CLOCK_S, 0);
    expect(film.endT).toBeCloseTo(1200, 0);
  });

  it("is the clock run's physics, frame for frame, re-timed", () => {
    const byClock = new Map(onClock.frames.map((f) => [Math.round(f.t), f]));
    let matched = 0;
    for (const f of film.frames) {
      const clock = storyClockS(lapsed, f.t);
      const twin = byClock.get(Math.round(clock));
      if (!twin || Math.abs(twin.t - clock) > 1e-6) continue;
      matched += 1;
      expect(f.listDeg).toBeCloseTo(twin.listDeg, 9);
      expect(f.waterAboardT).toBeCloseTo(twin.waterAboardT, 6);
    }
    // Every shown second of the first ten minutes, then every fifth clock
    // second after.
    expect(matched).toBeGreaterThan(600 + 500);
    // She lists to her holed side as the bunker fills.
    const last = film.frames[film.frames.length - 1];
    expect(last.listDeg).toBeGreaterThan(1);
  });

  it("leaves a lapse without it running in shown seconds, as before", () => {
    const old = simulate(shownOnly, shownOnly.realNight, {
      endT: shownAtClock(lapsed, END_CLOCK_S),
    });
    const last = old.frames[old.frames.length - 1];
    // Twenty shown minutes of physics, not an hour: less water aboard.
    const filmLast = film.frames[film.frames.length - 1];
    expect(last.t).toBeCloseTo(filmLast.t, 0);
    expect(last.waterAboardT).toBeLessThan(filmLast.waterAboardT);
  });

  it("moves her timed openings onto her clock", () => {
    const late: Opening = { ...HOLE, t: 900 };
    const run = lapseRun(lapsed, [late], {});
    expect((run.openings[0] as Opening).t).toBe(storyClockS(lapsed, 900));
    expect((run.openings[0] as Opening).t).toBe(2100);
    expect(run.shown?.(2100)).toBeCloseTo(900, 9);
    // Without lapse physics nothing moves.
    expect(lapseRun(shownOnly, [late], {}).openings[0]).toBe(late);
  });

  it("moves her hoses, sea cocks, drift path and blackout onto her clock (the Queen Elizabeth's, 1.47)", () => {
    const fire: ShipSpec = {
      ...lapsed,
      hoses: [
        {
          id: "h",
          side: "port",
          into: ["x"],
          fromT: 900,
          toT: 1100,
          m3s: 0.1,
        },
      ],
      seaCocks: [{ ...HOLE, t: 900 }],
      headway: { startMs: 0, path: [[900, 0, 0, 0]] },
      blackout: {
        compartmentId: "stbd",
        depthM: 2,
        emergencyLight: 0,
        atT: 900,
      },
      aground: {
        restDeg: 75,
        minListDeg: 45,
        pace: [[900, 75]],
        paceFromStart: true,
      },
    };
    const run = lapseRun(fire, [], {});
    const clock = storyClockS(fire, 900);
    expect(clock).toBe(2100);
    expect(run.spec.hoses![0].fromT).toBe(clock);
    expect(run.spec.hoses![0].toT).toBe(storyClockS(fire, 1100));
    expect(run.spec.seaCocks![0].t).toBe(clock);
    expect(run.spec.headway!.path![0][0]).toBe(clock);
    expect(run.spec.blackout!.atT).toBe(clock);
    // `paceFromStart`: the pace's times are the rule's own lengths, kept.
    expect(run.spec.aground!.pace[0][0]).toBe(900);
    // An `aground` paced from the first event is still refused.
    expect(() =>
      lapseRun(
        { ...fire, aground: { ...fire.aground!, paceFromStart: undefined } },
        [],
        {}
      )
    ).toThrow(/aground/);
  });

  it("refuses a story it cannot run on one clock", () => {
    const pumped: ShipSpec = {
      ...lapsed,
      pumpsOn: { t: 100, m3s: 1 } as unknown as ShipSpec["pumpsOn"],
    };
    expect(() => lapseRun(pumped, [], {})).toThrow(/pumpsOn/);
    const toSea: ShipSpec = {
      ...lapsed,
      headway: { startMs: 0, pathToSea: [[0, 0, 0, 0]] },
    };
    expect(() => lapseRun(toSea, [], {})).toThrow(/headway\.pathToSea/);
    const lateCasing: ShipSpec = {
      ...lapsed,
      casings: [{ ...HOLE, t: 60 }],
    };
    expect(() => lapseRun(lateCasing, [], {})).toThrow(/casings\.t/);
    // A casing open from the start has no time to move.
    expect(() =>
      lapseRun({ ...lapsed, casings: [HOLE] }, [], {})
    ).not.toThrow();
  });

  describe("her rammer's shown seconds (run-in to bow out)", () => {
    const rammer: RammerSpec = {
      kind: "stockholm",
      hitX: 0,
      side: "starboard",
      angleDeg: 60,
      speedKn: 15,
      approachS: 30,
      holdS: 3,
    };
    const rammed: ShipSpec = { ...lapsed, rammer, preRollS: 30 };

    it("runs a ram inside the lapse's ×1 piece", () => {
      expect(rammerOnOneClock(rammed)).toBe(true);
      expect(() => lapseRun(rammed, rammed.realNight, {})).not.toThrow();
    });

    it("refuses a hold that runs into the fast clock", () => {
      const longHold: ShipSpec = {
        ...rammed,
        rammer: { ...rammer, holdS: 700 },
      };
      expect(rammerOnOneClock(longHold)).toBe(false);
      expect(() => lapseRun(longHold, [], {})).toThrow(/rammer/);
    });

    it("refuses a run-in on a lapse fast before the blow", () => {
      const fastBefore: ShipSpec = {
        ...rammed,
        clockLapse: [
          [-10, -50],
          [0, 0],
          [600, 600],
        ],
      };
      expect(rammerOnOneClock(fastBefore)).toBe(false);
      expect(() => lapseRun(fastBefore, [], {})).toThrow(/rammer/);
    });
  });
});
