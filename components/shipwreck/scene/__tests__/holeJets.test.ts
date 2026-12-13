import { getShip } from "@/lib/shipwreck/ships";
import { buildHull } from "@/lib/shipwreck/sim/geometry";
import { simulate } from "@/lib/shipwreck/sim/run";
import {
  createFrame,
  sampleTrack,
  sampleTrackInto,
  type BodyPose,
  type SimFrame,
  type SimTrack,
  type TrackHole,
} from "@/lib/shipwreck/sim/track";
import { FX_BUDGET, FxBuffer, type DamageFxFrame } from "../damageFx/fxFrame";
import {
  BOIL_DEEP_M,
  BOIL_FADE_M,
  BOIL_MAX_R_M,
  BOIL_R0_M,
  BOIL_RQ,
  HOLE_MIN_M3S,
  HoleJets,
  JET_DEEP_M,
  JET_FADE_M,
  NIGHT_LIT,
  bodyAt,
  boilOf,
  jetOf,
} from "../damageFx/holeJets";
import type { SceneRuntime } from "../runtime";

describe("jetOf: the sim's inflow at a waterline hole as white water", () => {
  it("pours harder, further and higher with more flow", () => {
    const small = jetOf(0.3, 0.3, 0, 2);
    const titanic = jetOf(2, 0.3, 0, 2);
    const torpedo = jetOf(80, 15, 0, 2);
    expect(small.amount).toBeGreaterThan(0);
    expect(titanic.amount).toBeGreaterThan(small.amount);
    expect(torpedo.amount).toBeGreaterThanOrEqual(titanic.amount);
    expect(torpedo.amount).toBeLessThanOrEqual(1);
    expect(titanic.reachM).toBeGreaterThan(small.reachM);
    expect(torpedo.reachM).toBeGreaterThan(titanic.reachM);
    expect(torpedo.heightM).toBeGreaterThan(titanic.heightM);
    expect(torpedo.sizeM).toBeGreaterThan(small.sizeM);
  });

  it("is nothing for a trickle or water going out", () => {
    expect(jetOf(0, 1, 0, 2).amount).toBe(0);
    expect(jetOf(HOLE_MIN_M3S, 1, 0, 2).amount).toBe(0);
    expect(jetOf(-3, 1, 0, 2).amount).toBe(0);
  });

  it("is nothing once the hole is under or dry above the sea", () => {
    expect(jetOf(5, 1, JET_DEEP_M, JET_DEEP_M + 2).amount).toBe(0);
    expect(jetOf(5, 1, 4, 6).amount).toBe(0);
    // Both ends over the sea (negative: above it).
    expect(jetOf(5, 1, -3, -1).amount).toBe(0);
  });

  it("pours at the waterline from a hole only partly under", () => {
    expect(jetOf(2, 1, -1, 0.5).amount).toBeGreaterThan(0);
  });

  it("fades steadily as the hole goes under, from JET_FADE_M", () => {
    let last = Infinity;
    for (let top = -1; top <= JET_DEEP_M + 0.5; top += 0.125) {
      const a = jetOf(4, 1, top, top + 2).amount;
      expect(a).toBeLessThanOrEqual(last);
      last = a;
    }
    expect(last).toBe(0);
    expect(jetOf(4, 1, JET_FADE_M, JET_FADE_M + 2).amount).toBeCloseTo(
      jetOf(4, 1, 0, 2).amount
    );
  });

  it("fades as the flow falls (her space filling)", () => {
    let last = Infinity;
    for (let q = 6; q >= 0; q -= 0.25) {
      const a = jetOf(q, 1, 0, 2).amount;
      expect(a).toBeLessThanOrEqual(last);
      last = a;
    }
    expect(last).toBe(0);
  });

  it("writes into the given object", () => {
    const out = { amount: 9, reachM: 9, heightM: 9, sizeM: 9 };
    expect(jetOf(0, 1, 1, 3, out)).toBe(out);
    expect(out).toEqual({ amount: 0, reachM: 0, heightM: 0, sizeM: 0 });
  });
});

describe("boilOf: the patch of foam over an underwater hole", () => {
  it("grows wider and stronger with the inflow", () => {
    const modest = boilOf(0.5, 5);
    const clear = boilOf(2, 5);
    const big = boilOf(30, 5);
    expect(modest.amount).toBeGreaterThan(0.3);
    expect(clear.amount).toBeGreaterThan(modest.amount);
    expect(clear.amount).toBeGreaterThan(0.8);
    expect(big.amount).toBeCloseTo(1);
    expect(modest.radiusM).toBeCloseTo(BOIL_R0_M + BOIL_RQ * Math.sqrt(0.5));
    expect(clear.radiusM).toBeGreaterThan(modest.radiusM);
    expect(big.radiusM).toBeGreaterThan(clear.radiusM);
    expect(boilOf(500, 5).radiusM).toBe(BOIL_MAX_R_M);
    expect(big.liftM).toBeGreaterThan(modest.liftM);
  });

  it("is nothing for a trickle or water going out", () => {
    expect(boilOf(0, 5).amount).toBe(0);
    expect(boilOf(HOLE_MIN_M3S, 5).amount).toBe(0);
    expect(boilOf(-3, 5).amount).toBe(0);
    expect(boilOf(0.04, 5).radiusM).toBe(0);
  });

  it("shows over any hole whose top is under, not one above the sea", () => {
    expect(boilOf(2, 1).amount).toBeGreaterThan(0.8);
    expect(boilOf(2, 8).amount).toBeCloseTo(boilOf(2, 1).amount);
    expect(boilOf(2, -1).amount).toBe(0);
  });

  it("fades only from BOIL_FADE_M to BOIL_DEEP_M deep", () => {
    const full = boilOf(4, 3).amount;
    expect(boilOf(4, BOIL_FADE_M).amount).toBeCloseTo(full);
    let last = Infinity;
    for (let top = BOIL_FADE_M; top <= BOIL_DEEP_M + 1; top += 0.5) {
      const a = boilOf(4, top).amount;
      expect(a).toBeLessThanOrEqual(last);
      last = a;
    }
    expect(boilOf(4, (BOIL_FADE_M + BOIL_DEEP_M) / 2).amount).toBeCloseTo(
      full / 2
    );
    expect(boilOf(4, BOIL_DEEP_M).amount).toBe(0);
  });

  it("fades as the flow falls (her space filling)", () => {
    let last = Infinity;
    for (let q = 6; q >= 0; q -= 0.125) {
      const a = boilOf(q, 5).amount;
      expect(a).toBeLessThanOrEqual(last);
      last = a;
    }
    expect(last).toBe(0);
  });

  it("writes into the given object", () => {
    const out = { amount: 9, radiusM: 9, liftM: 9 };
    expect(boilOf(0, 5, out)).toBe(out);
    expect(out).toEqual({ amount: 0, radiusM: 0, liftM: 0 });
  });
});

function pose(part: BodyPose["part"], z: number, roll = 0): BodyPose {
  return { part, x: 0, y: 0, z, pitch: 0, roll, yaw: 0 };
}

function frame(t: number, bodies: BodyPose[], holeM3s?: number[]): SimFrame {
  return {
    t,
    realT: t,
    bodies,
    water: [0],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
    ...(holeM3s ? { holeM3s } : {}),
  };
}

/** A starboard hole 2–4 m over the keel at x = 50, and a port one aft. */
const HOLES: TrackHole[] = [
  {
    x: 50,
    y: -14,
    zLow: 2,
    zHigh: 4,
    areaM2: 4,
    t: 0,
    side: "starboard",
    room: 0,
    box: -1,
  },
  {
    x: -60,
    y: 14,
    zLow: 2,
    zHigh: 4,
    areaM2: 4,
    t: 20,
    side: "port",
    room: 0,
    box: -1,
  },
];

function trackOf(frames: SimFrame[], breakX: number | null = null): SimTrack {
  return {
    frames,
    events: [],
    outcome: "floated",
    sankAtT: null,
    brokeAtT: null,
    breakX,
    endT: frames[frames.length - 1].t,
    holes: HOLES,
  };
}

describe("sampling a track's hole inflow", () => {
  const track = trackOf([
    frame(0, [pose("whole", -6)], [10, 0]),
    frame(10, [pose("whole", -6)], [6, 4]),
    frame(20, [pose("whole", -6)]),
  ]);

  it("interpolates holeM3s between frames", () => {
    expect(sampleTrack(track, 2.5).holeM3s).toEqual([9, 1]);
    const out = createFrame();
    const f = sampleTrackInto(track, 2.5, out);
    expect(f.holeM3s).toEqual([9, 1]);
    // The same array again (no allocation per call).
    const arr = f.holeM3s;
    expect(sampleTrackInto(track, 7.5, out).holeM3s).toBe(arr);
    expect(arr).toEqual([7, 3]);
  });

  it("is missing between a frame with it and one without", () => {
    expect(sampleTrack(track, 15).holeM3s).toBeUndefined();
    const out = createFrame();
    sampleTrackInto(track, 5, out);
    expect(sampleTrackInto(track, 15, out).holeM3s).toBeUndefined();
  });
});

describe("HoleJets", () => {
  const spec = getShip("titanic");
  const jets = new HoleJets(spec, buildHull(spec));
  const fxFrame = (
    track: SimTrack,
    t: number,
    over: Partial<DamageFxFrame> = {}
  ): DamageFxFrame => ({
    spec,
    hull: jets.hull,
    track,
    frame: sampleTrack(track, t),
    t,
    wall: 3.2,
    played: 3.2,
    dt: 1 / 60,
    quality: "high",
    reducedMotion: false,
    day: true,
    openings: [],
    hits: [],
    seaY: () => 0,
    runtime: {} as SceneRuntime,
    ...over,
  });
  const run = (f: DamageFxFrame) => {
    const out = new FxBuffer(3000);
    jets.update(f, out);
    return out;
  };
  // Her keel 6 m under: both holes' tops 2 m under the sea.
  const pouring = trackOf([
    frame(0, [pose("whole", -6)], [12, 0]),
    frame(30, [pose("whole", -6)], [12, 12]),
  ]);

  it("pours at an open hole, on or over the sea, beside her side", () => {
    const out = run(fxFrame(pouring, 5));
    expect(out.n).toBeGreaterThan(20);
    for (let i = 0; i < out.n; i += 1) {
      // Starboard is three +z; the hole is near x = 50.
      expect(out.P[i * 3 + 1]).toBeGreaterThanOrEqual(0);
      expect(out.P[i * 3 + 2]).toBeGreaterThan(10);
      expect(Math.abs(out.P[i * 3] - 50)).toBeLessThan(15);
      expect(out.C[i * 4 + 3]).toBeGreaterThan(0);
      expect(out.C[i * 4 + 3]).toBeLessThanOrEqual(1);
    }
  });

  it("shows a hole only from its own time", () => {
    const before = run(fxFrame(pouring, 15));
    const after = run(fxFrame(pouring, 25));
    expect(after.n).toBeGreaterThan(before.n);
    // The port hole's points (three z < 0) only after it opens.
    const port = (b: FxBuffer) => {
      let n = 0;
      for (let i = 0; i < b.n; i += 1) if (b.P[i * 3 + 2] < 0) n += 1;
      return n;
    };
    expect(port(before)).toBe(0);
    expect(port(after)).toBeGreaterThan(0);
  });

  it("keeps to the tier's budget, shared by every hole", () => {
    // Torpedo-sized inflow: two big patches want more than the budget.
    const flood = trackOf([frame(0, [pose("whole", -6)], [60, 60])]);
    let last = Infinity;
    for (const quality of ["high", "medium", "low"] as const) {
      const out = run(fxFrame(flood, 25, { quality }));
      expect(out.n).toBeGreaterThan(FX_BUDGET[quality].jets * 0.8);
      expect(out.n).toBeLessThanOrEqual(FX_BUDGET[quality].jets);
      expect(out.n).toBeLessThan(last);
      last = out.n;
      // Both holes get their share.
      let port = 0;
      for (let i = 0; i < out.n; i += 1) if (out.P[i * 3 + 2] < 0) port += 1;
      expect(port).toBeGreaterThan(out.n * 0.3);
      expect(port).toBeLessThan(out.n * 0.7);
    }
    // And a stronger hole gets more of it.
    const uneven = run(
      fxFrame(trackOf([frame(0, [pose("whole", -6)], [0.3, 60])]), 25)
    );
    let port = 0;
    for (let i = 0; i < uneven.n; i += 1)
      if (uneven.P[i * 3 + 2] < 0) port += 1;
    expect(port).toBeGreaterThan((uneven.n - port) * 2);
  });

  it("is nothing with no flow, deep under, lying over or dry", () => {
    const still = trackOf([frame(0, [pose("whole", -6)], [0, 0])]);
    expect(run(fxFrame(still, 5)).n).toBe(0);
    const deep = trackOf([
      frame(0, [pose("whole", -(BOIL_DEEP_M + 4))], [12, 12]),
    ]);
    expect(run(fxFrame(deep, 25)).n).toBe(0);
    const over = trackOf([frame(0, [pose("whole", -6, 1.4)], [12, 12])]);
    expect(run(fxFrame(over, 25)).n).toBe(0);
    const dry = trackOf([frame(0, [pose("whole", 2)], [12, 12])]);
    expect(run(fxFrame(dry, 25)).n).toBe(0);
  });

  it("lays most of an underwater hole's patch flat on the sea", () => {
    const out = run(fxFrame(pouring, 5));
    let flat = 0;
    for (let i = 0; i < out.n; i += 1) {
      const s = out.S[i];
      if (s < 0) {
        flat += 1;
        expect(-s).toBeGreaterThanOrEqual(0.6 * 0.75);
        expect(-s).toBeLessThanOrEqual(2 * 1.1);
        // On the (calm) sea.
        expect(out.P[i * 3 + 1]).toBeCloseTo(0.06);
      } else {
        // Bubbles popping up a little out of the churn.
        expect(out.P[i * 3 + 1]).toBeLessThan(2);
      }
    }
    expect(flat / out.n).toBeGreaterThan(0.6);
    expect(flat).toBeLessThan(out.n);
  });

  it("boils less as the hole goes very deep, then not at all", () => {
    const at = (keel: number) =>
      run(fxFrame(trackOf([frame(0, [pose("whole", keel)], [12, 0])]), 5)).n;
    // The hole's top is 4 m over her keel.
    const shallow = at(-6);
    const fading = at(-(BOIL_FADE_M + 4 + 4));
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(shallow);
    expect(at(-(BOIL_DEEP_M + 4))).toBe(0);
  });

  it("throws white water up at a hole at the waterline", () => {
    // Keel 3 m under: the hole spans 1 m over to 1 m under the sea.
    const waterline = trackOf([frame(0, [pose("whole", -3)], [6, 0])]);
    const out = run(fxFrame(waterline, 5));
    let thrown = 0;
    for (let i = 0; i < out.n; i += 1)
      if (out.S[i] > 0 && out.P[i * 3 + 1] > 0.3) thrown += 1;
    expect(thrown).toBeGreaterThan(10);
  });

  it("is white by day and lit by her lights at night", () => {
    const maxRgb = (b: FxBuffer) => {
      let m = 0;
      for (let i = 0; i < b.n * 4; i += 4) m = Math.max(m, b.C[i]);
      return m;
    };
    const minRgb = (b: FxBuffer) => {
      let m = Infinity;
      for (let i = 0; i < b.n * 4; i += 4) m = Math.min(m, b.C[i]);
      return m;
    };
    expect(maxRgb(run(fxFrame(pouring, 5)))).toBeLessThanOrEqual(1);
    const lit = run(fxFrame(pouring, 5, { day: false }));
    expect(minRgb(lit)).toBeCloseTo(1 + NIGHT_LIT);
    // Her lights out: plain foam (the night's dimming), never black.
    const darkTrack = trackOf([
      { ...frame(0, [pose("whole", -6)], [12, 0]), power: 0 },
    ]);
    const dark = run(fxFrame(darkTrack, 5, { day: false }));
    expect(dark.n).toBeGreaterThan(0);
    expect(maxRgb(dark)).toBeCloseTo(1);
  });

  it("churns more calmly with reduced motion", () => {
    const top = (b: FxBuffer) => {
      let m = -Infinity;
      for (let i = 0; i < b.n; i += 1) m = Math.max(m, b.P[i * 3 + 1]);
      return m;
    };
    const lively = run(fxFrame(pouring, 25));
    const calm = run(fxFrame(pouring, 25, { reducedMotion: true }));
    expect(calm.n).toBe(lively.n);
    expect(top(calm)).toBeLessThan(top(lively));
  });

  it("lets neighbouring underwater holes share one patch", () => {
    const extent = (b: FxBuffer) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i < b.n; i += 1) {
        lo = Math.min(lo, b.P[i * 3]);
        hi = Math.max(hi, b.P[i * 3]);
      }
      return hi - lo;
    };
    // Two starboard holes 2 m apart: their inflows add into one patch.
    const pair: TrackHole[] = [HOLES[0], { ...HOLES[0], x: 52 }];
    const one = run(
      fxFrame(trackOf([frame(0, [pose("whole", -6)], [1, 0])]), 5)
    );
    const both = run(
      fxFrame(
        { ...trackOf([frame(0, [pose("whole", -6)], [1, 1])]), holes: pair },
        5
      )
    );
    expect(extent(both)).toBeGreaterThan(extent(one) * 1.15);
    // One patch, not two stacked: fewer points than twice one.
    expect(both.n).toBeLessThan(one.n * 2);
  });

  it("is nothing for a track without holes", () => {
    const { holes: _holes, ...bare } = pouring;
    void _holes;
    expect(run(fxFrame(bare, 5)).n).toBe(0);
  });

  it("looks the same for the same moment (no randomness)", () => {
    const a = run(fxFrame(pouring, 25));
    const b = run(fxFrame(pouring, 25));
    expect(Array.from(a.P.subarray(0, a.n * 3))).toEqual(
      Array.from(b.P.subarray(0, b.n * 3))
    );
  });

  it("reads each hole on the part that holds it after a break", () => {
    const broken = trackOf(
      [frame(0, [pose("stern", -6), pose("bow", -30)], [12, 12])],
      0
    );
    const f = broken.frames[0];
    expect(bodyAt(f, broken, 50)?.part).toBe("bow");
    expect(bodyAt(f, broken, -60)?.part).toBe("stern");
    // The bow's hole is deep under: only the stern's (port) pours.
    const out = run(fxFrame(broken, 25));
    expect(out.n).toBeGreaterThan(0);
    for (let i = 0; i < out.n; i += 1) expect(out.P[i * 3 + 2]).toBeLessThan(0);
  });

  it("boils over the Titanic's berg holes, then stops once she is under", () => {
    // Her real night (about a second): the sim's own inflow at each hole.
    const night = simulate(spec, spec.realNight);
    expect(night.holes).toHaveLength(spec.realNight.length);
    const first = night.frames[0].holeM3s ?? [];
    expect(first).toHaveLength(spec.realNight.length);
    expect(first.every((q) => q > 0)).toBe(true);
    // Five minutes on her holes are 4–7 m under: a clear patch over them.
    const five = run(fxFrame(night, 300, { day: false }));
    expect(five.n).toBeGreaterThan(200);
    // Gone once she is under.
    expect(run(fxFrame(night, night.endT)).n).toBe(0);
  });
});
