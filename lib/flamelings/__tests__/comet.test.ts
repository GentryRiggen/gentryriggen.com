import {
  COMET,
  createComet,
  fireworksFor,
  makeSky,
  MOON_BOOP_DIP,
  MOON_RADIUS,
  moonY,
  screenY,
  seeded,
  skipToBoom,
  stepComet,
  type CometEvent,
  type CometInput,
  type CometState,
} from "../comet";

const VIEW = { w: 1024, h: 768 };
const DT = 1 / 60;

/** Plays a whole game; `steer` picks the finger each frame. */
function play(
  steer: (s: CometState) => CometInput,
  seed = 1
): { state: CometState; events: CometEvent[]; seconds: number } {
  const state = createComet({ x: 0.5, y: 0.82 }, seeded(seed));
  const events: CometEvent[] = [];
  let seconds = 0;
  while (state.phase !== "boom" || state.t < COMET.readyS + 0.1) {
    events.push(...stepComet(state, steer(state), DT, VIEW));
    seconds += DT;
    if (seconds > 120) throw new Error("never finished");
  }
  return { state, events, seconds };
}

/** Steers straight at the nearest unused thing of `kind` above the spark. */
function chase(kind: "star" | "rain") {
  return (s: CometState): CometInput => {
    const sparkAlt = s.cam + (1 - s.y);
    const next = s.things
      .filter((t) => t.kind === kind && !t.used && t.alt > sparkAlt - 0.05)
      .sort((a, b) => a.alt - b.alt)[0];
    if (!next) return { x: 0.5, y: 0.6 };
    return { x: next.x, y: screenY(next.alt, s.cam) };
  };
}

describe("Comet Home", () => {
  it("always finishes, in order, in about 45 seconds, even untouched", () => {
    const { events, seconds, state } = play(() => ({ x: null, y: null }));
    const phases = events.flatMap((e) => (e.type === "phase" ? [e.phase] : []));
    expect(phases).toEqual(["rise", "moon", "dive", "boom"]);
    expect(events.map((e) => e.type)).toEqual(
      expect.arrayContaining(["wake", "boop", "ready"])
    );
    expect(seconds).toBeGreaterThan(35);
    expect(seconds).toBeLessThan(50);
    expect(state).toMatchObject({ cam: 0, x: 0.5, y: 0.82 });
  });

  it("lands in the campfire however hard the player steers away", () => {
    for (const edge of [0, 1]) {
      const { state } = play((s) =>
        s.phase === "dive" ? { x: edge, y: 0.5 } : { x: null, y: null }
      );
      expect(state.x).toBe(0.5);
      expect(state.phase).toBe("boom");
    }
  });

  it("collects stars (growing the spark) when steered at them", () => {
    const { state } = play(chase("star"));
    expect(state.stars).toBeGreaterThan(20);
    expect(state.size).toBeGreaterThan(1.5);
  });

  it("rain only ever shrinks the spark a little", () => {
    const { state, events } = play(chase("rain"));
    expect(events.some((e) => e.type === "rain")).toBe(true);
    expect(state.size).toBeGreaterThanOrEqual(COMET.minSize);
    expect(state.phase).toBe("boom");
  });

  it("has stars, bouncy clouds, rain clouds and fireflies on the way up", () => {
    const sky = makeSky(seeded(3));
    const count = (kind: string) => sky.filter((t) => t.kind === kind).length;
    expect(count("star")).toBeGreaterThanOrEqual(35);
    expect(count("cloud")).toBeGreaterThanOrEqual(6);
    expect(count("rain")).toBeGreaterThanOrEqual(3);
    expect(count("fly")).toBeGreaterThanOrEqual(3);
    for (const t of sky) {
      expect(t.x).toBeGreaterThan(0);
      expect(t.x).toBeLessThan(1);
      expect(t.alt).toBeLessThan(COMET.climb);
    }
  });

  it("rises up to the moon, so the boop really touches the spark", () => {
    for (const view of [VIEW, { w: 390, h: 844 }]) {
      const state = createComet({ x: 0.5, y: 0.82 }, seeded(2));
      let atBoop: number | null = null;
      while (state.phase !== "dive") {
        const events = stepComet(state, { x: null, y: null }, DT, view);
        if (events.some((e) => e.type === "boop")) atBoop = state.y;
      }
      const unit = Math.min(view.w, view.h) / 768;
      const sparkTop = atBoop! * view.h - 24 * state.size * unit;
      const chin = moonY(COMET.climb) * view.h + MOON_RADIUS * unit;
      const gap = sparkTop - chin;
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(MOON_BOOP_DIP * unit);
    }
  });

  it("can skip to the finale, keeping the stars", () => {
    const state = createComet();
    state.stars = 7;
    expect(skipToBoom(state)).toEqual([{ type: "phase", phase: "boom" }]);
    expect(state).toMatchObject({ phase: "boom", stars: 7, cam: 0 });
    expect(skipToBoom(state)).toEqual([]);
  });

  it("gives more fireworks for more stars, one for reduced motion", () => {
    expect(fireworksFor(0, false)).toBe(2);
    expect(fireworksFor(20, false)).toBe(6);
    expect(fireworksFor(99, false)).toBe(8);
    expect(fireworksFor(40, true)).toBe(1);
  });
});
