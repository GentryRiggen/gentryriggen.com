import {
  clearanceOf,
  COURSE_L,
  near,
  newCourse,
  newRide,
  PIPE_R,
  STEP,
  stepRide,
  type Ride,
  type RideEvent,
} from "../ride";

const DT = 1 / 60;
const seeds = Array.from({ length: 24 }, (_, i) => (i + 0.5) / 24);

function go(ride: Ride, steer: (r: Ride) => number): RideEvent[] {
  const seen: RideEvent[] = [];
  for (let t = 0; t < 90 && !ride.isDone; t += DT)
    seen.push(...stepRide(ride, DT, steer(ride)));
  return seen;
}
/** Heads for the next duck, and round any hair. */
const keen = (r: Ride) => {
  const list = r.course.things;
  const t = list.find(
    (x, i) => x.s > r.s && x.kind !== "hair" && !r.had.has(i)
  );
  if (!t) return 0;
  return Math.max(-1, Math.min(1, near(t.a - r.a) * 2.5 + r.a * 0.2));
};

describe("riding the drain", () => {
  it("lays a pipe that never runs through itself, with a loop in it", () => {
    for (const seed of seeds) {
      const c = newCourse(seed);
      expect(clearanceOf(c.at)).toBeGreaterThan(PIPE_R * 2.2);
      // Upside down somewhere in the loop.
      const i = Math.floor(c.loop[0] / STEP);
      const most = c.up
        .slice(i, c.loop[1] / STEP)
        .map((u) => u.reduce((n, x, k) => n + x * c.up[i][k], 0));
      expect(Math.min(...most)).toBeLessThan(-0.95);
      expect(c.things.some((t) => t.kind === "gold")).toBe(true);
      for (const t of c.things) expect(t.s).toBeLessThan(COURSE_L);
    }
  });

  it("always gets to the tap, whatever is done, and rewards steering", () => {
    let idle = 0;
    let busy = 0;
    let all = 0;
    for (const seed of seeds) {
      const a = newRide(seed);
      const seen = go(a, () => 0);
      expect(a.isDone).toBe(true);
      expect(a.t).toBeGreaterThan(24);
      expect(a.t).toBeLessThan(45);
      expect(seen.filter((e) => /gunk|glass|loop|tap|bonk/.test(e))).toEqual([
        "gunk",
        "glass",
        "loop",
        "tap",
        "bonk",
      ]);
      idle += a.ducks;
      const b = newRide(seed);
      go(b, keen);
      busy += b.ducks;
      all += b.course.things.filter((t) => t.kind === "duck").length;
    }
    expect(idle / all).toBeLessThan(0.5);
    expect(busy / all).toBeGreaterThan(0.75);
  });

  it("goes all the way round if she is held hard over", () => {
    const seen = go(newRide(0.4), () => 1);
    expect(seen).toContain("spin");
  });
});
