import { createRamRunner } from "../ramRunner";
import type { SimRunner } from "../run";
import type { SimFrame, SimTrack } from "../track";

function frame(t: number): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  };
}

/** A runner whose track grows by `stepT` s per advance, to `endT`. */
function fake(endT: number, stepT: number) {
  let upTo = -10;
  const calls: number[] = [];
  const track: SimTrack = {
    frames: [],
    events: [],
    outcome: "floated",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT,
  };
  const runner: SimRunner = {
    advance(budget) {
      calls.push(budget);
      upTo = Math.min(endT, upTo + stepT);
      track.frames.push(frame(upTo));
      return upTo >= endT;
    },
    get done() {
      return upTo >= endT;
    },
    progress: () => Math.max(0, upTo) / endT,
    track: () => track,
  };
  return { runner, calls };
}

describe("createRamRunner (ram mode's two sims, R19)", () => {
  it("is done only when both ships are", () => {
    const a = fake(100, 50); // the struck ship: done after 3 advances
    const b = fake(300, 50); // the rammer: after 7
    const r = createRamRunner(a.runner, b.runner);
    let n = 0;
    while (!r.advance(6)) {
      n += 1;
      expect(r.done).toBe(false);
      expect(n).toBeLessThan(20);
    }
    expect(r.done).toBe(true);
    expect(a.runner.done && b.runner.done).toBe(true);
    expect(r.progress()).toBe(1);
  });

  it("is the struck ship's runner, with the rammer's track beside it", () => {
    const a = fake(100, 50);
    const b = fake(100, 50);
    const r = createRamRunner(a.runner, b.runner);
    r.advance(6);
    expect(r.track()).toBe(a.runner.track());
    expect(r.rammerTrack()).toBe(b.runner.track());
  });

  it("splits the budget while both run, all to the one left", () => {
    const a = fake(40, 50);
    const b = fake(1000, 50);
    const r = createRamRunner(a.runner, b.runner);
    r.advance(6);
    expect(a.calls).toEqual([3]);
    expect(b.calls).toEqual([3]);
    r.advance(6);
    expect(b.calls[1]).toBe(6);
  });

  it("steps whichever ship is behind and holds readyT to both", () => {
    const a = fake(1000, 100);
    const b = fake(1000, 20);
    const r = createRamRunner(a.runner, b.runner);
    expect(r.readyT()).toBe(0);
    r.advance(6);
    // The struck ship is ahead: readyT is the rammer's.
    expect(r.readyT()).toBe(10);
    expect(r.progress()).toBeCloseTo(0.01);
    // Behind: the rammer is stepped first next time.
    r.advance(6);
    expect(r.readyT()).toBe(30);
  });

  it("once the rammer is done, readyT is the struck ship's", () => {
    const a = fake(1000, 100);
    const b = fake(50, 100);
    const r = createRamRunner(a.runner, b.runner);
    r.advance(6);
    r.advance(6);
    expect(b.runner.done).toBe(true);
    expect(r.readyT()).toBe(190);
  });
});
