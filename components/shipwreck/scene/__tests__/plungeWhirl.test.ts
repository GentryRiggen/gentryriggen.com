import { titanic } from "@/lib/shipwreck/ships/titanic";
import { buildHull } from "@/lib/shipwreck/sim/geometry";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import type { SceneRuntime } from "../runtime";
import { FX_BUDGET, FxBuffer, type DamageFxFrame } from "../damageFx/fxFrame";
import {
  PlungeWhirl,
  WHIRL_LIFE_S,
  WHIRL_R_END,
  WHIRL_R_START,
  plungeSources,
  whirlAt,
} from "../damageFx/plungeWhirl";

function pose(part: BodyPose["part"], over: Partial<BodyPose> = {}): BodyPose {
  return { part, x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0, ...over };
}

function frame(t: number, bodies: BodyPose[]): SimFrame {
  return {
    t,
    realT: t,
    bodies,
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 0,
    groundedParts: [],
  };
}

function ev(t: number, kind: SimEvent["kind"]): SimEvent {
  return { t, realT: t, kind } as SimEvent;
}

/** A whole ship going down by the bow (stern last out) at t = 100. */
function sankTrack(over: Partial<SimTrack> = {}): SimTrack {
  return {
    frames: [
      frame(0, [pose("whole")]),
      frame(100, [pose("whole", { z: -40, pitch: 0.6 })]),
      frame(400, [pose("whole", { z: -200, pitch: 0.6 })]),
    ],
    events: [ev(60, "bow-under"), ev(100, "stern-under")],
    outcome: "sank",
    sankAtT: 100,
    brokeAtT: null,
    breakX: null,
    endT: 400,
    ...over,
  };
}

describe("whirlAt", () => {
  it("is nothing before she goes and fades to nothing", () => {
    expect(whirlAt(-1).strength).toBe(0);
    expect(whirlAt(WHIRL_LIFE_S).strength).toBe(0);
    expect(whirlAt(WHIRL_LIFE_S + 100).strength).toBe(0);
    expect(whirlAt(WHIRL_LIFE_S - 1).strength).toBeLessThan(0.01);
    expect(whirlAt(10).strength).toBeGreaterThan(0.5);
  });

  it("tightens over its life, longer than the 40 s boil", () => {
    expect(WHIRL_LIFE_S).toBeGreaterThanOrEqual(120);
    expect(whirlAt(0).radius).toBeCloseTo(WHIRL_R_START);
    expect(whirlAt(WHIRL_LIFE_S).radius).toBeCloseTo(WHIRL_R_END);
    let last = Infinity;
    for (let a = 0; a <= WHIRL_LIFE_S; a += 10) {
      const r = whirlAt(a).radius;
      expect(r).toBeLessThanOrEqual(last);
      last = r;
    }
  });

  it("turns by shown time only, slowly (no strobe at ×30), calmer reduced", () => {
    expect(whirlAt(50).spin).toBe(whirlAt(50).spin);
    // ×30 at 60 fps: half a shown second per frame.
    const perFrame = whirlAt(50.5).spin - whirlAt(50).spin;
    expect(perFrame).toBeLessThan(0.1);
    expect(whirlAt(50, true).spin).toBeLessThan(whirlAt(50).spin);
    expect(whirlAt(50, true).flow).toBeLessThan(whirlAt(50).flow);
  });
});

describe("plungeSources", () => {
  it("is empty unless she sank", () => {
    for (const outcome of ["floated", "aground", "capsized"] as const)
      expect(
        plungeSources(titanic, sankTrack({ outcome, sankAtT: null }))
      ).toEqual([]);
    expect(plungeSources(titanic, sankTrack({ sankAtT: null }))).toEqual([]);
  });

  it("puts a whole ship's whirl at her last-out end when she goes", () => {
    const src = plungeSources(titanic, sankTrack());
    // The early bow-under (she still floats whole) adds nothing.
    expect(src).toHaveLength(1);
    expect(src[0].t).toBe(100);
    // Bow down (pitch +): her stern (−x) stands highest.
    expect(src[0].x).toBeLessThan(0);
  });

  it("adds a broken part's own place when it goes well before", () => {
    const track = sankTrack({
      frames: [
        frame(0, [pose("whole")]),
        frame(50, [
          pose("bow", { x: 200, z: -40, pitch: 0.8 }),
          pose("stern", { z: -5 }),
        ]),
        frame(100, [pose("stern", { z: -40, pitch: -0.5 })]),
      ],
      events: [ev(50, "bow-under"), ev(100, "stern-under")],
      brokeAtT: 40,
      breakX: 0,
    });
    const src = plungeSources(titanic, track);
    expect(src.map((s) => s.t)).toEqual([50, 100]);
    expect(src[0].x).toBeGreaterThan(150);
  });
});

describe("PlungeWhirl", () => {
  const hull = buildHull(titanic);

  function fxFrame(t: number, track: SimTrack): DamageFxFrame {
    return {
      spec: titanic,
      hull,
      track,
      frame: track.frames[0],
      t,
      wall: 0,
      played: 0,
      dt: 1 / 60,
      quality: "high",
      reducedMotion: false,
      day: false,
      openings: [],
      hits: [],
      seaY: () => 0,
      runtime: { ice: null } as unknown as SceneRuntime,
    };
  }

  function run(t: number, track: SimTrack): FxBuffer {
    const buf = new FxBuffer(3000);
    new PlungeWhirl(titanic, hull).update(fxFrame(t, track), buf);
    return buf;
  }

  it("draws nothing before she goes, after it closes, or if she floats", () => {
    expect(run(99, sankTrack()).n).toBe(0);
    expect(run(100 + WHIRL_LIFE_S + 1, sankTrack()).n).toBe(0);
    expect(run(130, sankTrack({ outcome: "aground", sankAtT: null })).n).toBe(
      0
    );
  });

  it("draws foam on the sea within budget, the same for the same t", () => {
    const a = run(130, sankTrack());
    const b = run(130, sankTrack());
    expect(a.n).toBeGreaterThan(50);
    expect(a.n).toBeLessThanOrEqual(FX_BUDGET.high.whirl);
    expect(Array.from(a.P.subarray(0, a.n * 3))).toEqual(
      Array.from(b.P.subarray(0, b.n * 3))
    );
    for (let i = 0; i < a.n; i += 1) {
      expect(a.P[i * 3 + 1]).toBeCloseTo(0.18);
      expect(a.C[i * 4 + 3]).toBeGreaterThan(0);
      expect(a.C[i * 4 + 3]).toBeLessThanOrEqual(1);
    }
  });

  it("stays inside the open lead in the pack ice, and none once closed", () => {
    const track = sankTrack();
    const src = plungeSources(titanic, track)[0];
    const f = fxFrame(130, track);
    const buf = new FxBuffer(3000);
    const whirl = new PlungeWhirl(titanic, hull);
    f.runtime = {
      ice: { lead: [src.x, src.z, 10, 10], pool: [0, 0], crack: [0, 0, 0, 0] },
    } as unknown as SceneRuntime;
    whirl.update(f, buf);
    for (let i = 0; i < buf.n; i += 1) {
      const dx = (buf.P[i * 3] - src.x) / 10;
      const dz = (buf.P[i * 3 + 2] - src.z) / 10;
      expect(dx * dx + dz * dz).toBeLessThanOrEqual(0.8 + 1e-9);
    }
    buf.n = 0;
    f.runtime = {
      ice: { lead: [src.x, src.z, 0, 0], pool: [0, 0], crack: [0, 0, 0, 0] },
    } as unknown as SceneRuntime;
    whirl.update(f, buf);
    expect(buf.n).toBe(0);
  });
});
