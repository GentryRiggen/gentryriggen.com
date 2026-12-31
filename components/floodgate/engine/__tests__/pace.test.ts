import { Pace } from "../pace";

/** Runs for so long; `took` says how long a frame takes on each rung. */
function run(
  seconds: number,
  took: (rung: number, isDrawn: boolean) => number
) {
  const pace = new Pace();
  let rung = 0;
  for (let t = 0; t < seconds;) {
    const dt = took(rung, !pace.isProbing);
    rung += pace.frame(dt);
    t += dt;
  }
  return rung;
}

describe("pace", () => {
  it("takes nothing away from a device that keeps up", () => {
    expect(run(60, () => 1 / 60)).toBe(0);
    expect(run(60, () => 1 / 120)).toBe(0);
  });

  it("isn't put off by a hitch now and then", () => {
    let n = 0;
    expect(run(60, () => (++n % 50 === 0 ? 0.05 : 1 / 60))).toBe(0);
  });

  it("goes down until it keeps up, and stays there", () => {
    const took = (rung: number, isDrawn: boolean) =>
      isDrawn ? Math.max(1 / 60, 0.03 - rung * 0.004) : 1 / 60;
    const rung = run(30, took);
    expect(rung).toBeGreaterThanOrEqual(3);
    expect(rung).toBeLessThanOrEqual(5);
    expect(run(120, took)).toBe(rung);
  });

  it("goes down within a few seconds of a slow start", () => {
    expect(run(6, (_, is) => (is ? 0.03 : 1 / 60))).toBeGreaterThan(0);
  });

  it("leaves a phone alone that only saves its battery", () => {
    expect(run(60, () => 1 / 30)).toBe(0);
  });

  it("still helps such a phone when it can't keep up with that", () => {
    expect(run(20, (_, is) => (is ? 0.06 : 1 / 30))).toBeGreaterThan(1);
  });
});
