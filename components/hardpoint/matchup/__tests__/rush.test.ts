import {
  RUSH_BUDGET_MS,
  RUSH_CHUNK_S,
  RUSH_MAX_S,
  type Rushing,
  rushSome,
} from "../rush";

/** A film that costs `msPerSlice` of the clock for each slice played. */
function film(seconds: number, clock: { t: number }, msPerSlice = 1) {
  let t = 0;
  const one: Rushing & { at: () => number; slices: number } = {
    rushed: 0,
    slices: 0,
    at: () => t,
    advance(s) {
      t += s;
      one.slices += 1;
      clock.t += msPerSlice;
    },
    isThere: () => t >= seconds - 1e-9,
  };
  return one;
}

describe("a rushed arrival (0.65.3)", () => {
  it("never plays more than a frame's budget at once, and gets there over frames", () => {
    const clock = { t: 0 };
    const now = () => clock.t;
    // An old iPad: each slice of film costs 2 ms.
    const a = film(5, clock, 2);
    const b = film(3, clock, 2);
    let left = [a, b];
    let frames = 0;
    while (left.length) {
      const from = clock.t;
      left = rushSome(left, RUSH_BUDGET_MS, now);
      // One slice may run over the budget, never more.
      expect(clock.t - from).toBeLessThanOrEqual(RUSH_BUDGET_MS + 2);
      frames += 1;
      expect(frames).toBeLessThan(100);
    }
    expect(a.isThere()).toBe(true);
    expect(b.isThere()).toBe(true);
    // Never much past where the rush takes it.
    expect(a.at()).toBeLessThan(5 + RUSH_CHUNK_S + 1e-9);
    expect(frames).toBeGreaterThan(1);
  });

  it("on a fast device it is all there in the tap", () => {
    const clock = { t: 0 };
    const a = film(5, clock, 0);
    expect(rushSome([a], RUSH_BUDGET_MS, () => clock.t)).toEqual([]);
    expect(a.isThere()).toBe(true);
  });

  it("plays at least one slice, however slow the device", () => {
    const clock = { t: 0 };
    const a = film(5, clock, 50);
    expect(rushSome([a], RUSH_BUDGET_MS, () => clock.t)).toEqual([a]);
    expect(a.slices).toBe(1);
  });

  it("gives up on a film that never gets there", () => {
    const clock = { t: 0 };
    const never: Rushing = {
      rushed: 0,
      advance: () => undefined,
      isThere: () => false,
    };
    let left = [never];
    for (let i = 0; i < 1000 && left.length; i++)
      left = rushSome(left, RUSH_BUDGET_MS, () => clock.t);
    expect(left).toEqual([]);
    expect(never.rushed).toBeGreaterThanOrEqual(RUSH_MAX_S - 1e-6);
    expect(never.rushed).toBeLessThan(RUSH_MAX_S + RUSH_CHUNK_S);
  });

  it("leaves a film already there alone", () => {
    const clock = { t: 0 };
    const a = film(0, clock);
    expect(rushSome([a], RUSH_BUDGET_MS, () => clock.t)).toEqual([]);
    expect(a.slices).toBe(0);
  });
});
