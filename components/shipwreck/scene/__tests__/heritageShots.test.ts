import { rammerPose, type RammerTarget } from "@/lib/shipwreck/ram/motion";
import { asphalt } from "@/lib/shipwreck/ships/asphalt";
import { heritage } from "@/lib/shipwreck/ships/heritage";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  ASPHALT_HULL_BOXES,
  HERITAGE_HULL_BOXES,
  HULL_BOXES,
  cinematicShot,
  groundFor,
  hullBoxesFor,
  keepClear,
  shipToThree,
  shotView,
  underwaterView,
  type ShotContext,
} from "../cameraMath";
import {
  HERITAGE_CLOSING_S,
  HERITAGE_HIT_SHOT_S,
  HERITAGE_PUSHED_S,
  HERITAGE_SHOTS,
  asphaltBridgeView,
  asphaltSternView,
  heritageBridgeView,
  heritageSternView,
} from "../heritageShots";
import { pierLayout } from "../pierLayout";

const pose = (p: Partial<BodyPose> = {}): BodyPose => ({
  part: "whole",
  x: 0,
  y: 0,
  z: -heritage.draught,
  pitch: 0,
  roll: 0,
  yaw: 0,
  ...p,
});

/** Her afternoon's events (the real run's, rounded). */
const track = {
  events: [
    { kind: "collision", t: 0, realT: 0 },
    { kind: "lights-out", t: 903, realT: 903 },
    { kind: "stern-lands", t: 1069, realT: 1069 },
    { kind: "aground", t: 1069, realT: 1069 },
    { kind: "floating-steady", t: 1380, realT: 1380 },
  ] as SimTrack["events"],
  brokeAtT: null,
  sankAtT: null,
};

const rammer = heritage.rammer!;
const target: RammerTarget = {
  x: 0,
  y: 0,
  heading: 0,
  speedMs: 0,
  halfBreadthM: heritage.beam / 2,
};
/** The tanker's middle (three), as `SceneRuntime.rammer` gives it. */
const tankerAt = (t: number) => {
  const p = rammerPose(rammer, t, target);
  return [p.x, 5, -p.y] as [number, number, number];
};
const ctx = (t: number, over: Partial<ShotContext> = {}): ShotContext => ({
  t,
  wall: 0,
  bodies: [pose()],
  breakX: null,
  seaDepthM: heritage.seaDepthM,
  ship: "heritage",
  hitX: rammer.hitX,
  hitSide: "port",
  rammerAt: tankerAt(t),
  ...over,
});
/** Degrees between two points seen from the camera. */
const across = (
  v: { pos: readonly number[] },
  a: readonly number[],
  b: readonly number[]
) => {
  const dir = (p: readonly number[]) => {
    const d = [p[0] - v.pos[0], p[1] - v.pos[1], p[2] - v.pos[2]];
    const n = Math.hypot(d[0], d[1], d[2]);
    return d.map((x) => x / n);
  };
  const u = dir(a);
  const w = dir(b);
  const c = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
  return (Math.acos(Math.min(1, c)) * 180) / Math.PI;
};

describe("the American Heritage's afternoon on camera (R12)", () => {
  it("follows her afternoon: the run-in, closing, the blow, pushed, her list, roll and rest", () => {
    expect(cinematicShot(track, -25, "heritage")).toBe("river-run-in");
    expect(cinematicShot(track, -HERITAGE_CLOSING_S + 1, "heritage")).toBe(
      "river-closing"
    );
    expect(cinematicShot(track, 1, "heritage")).toBe("river-hit");
    expect(cinematicShot(track, HERITAGE_HIT_SHOT_S + 1, "heritage")).toBe(
      "river-pushed"
    );
    expect(cinematicShot(track, HERITAGE_PUSHED_S + 1, "heritage")).toBe(
      "river-list"
    );
    expect(cinematicShot(track, 900, "heritage")).toBe("river-list");
    expect(cinematicShot(track, 1060, "heritage")).toBe("river-roll");
    expect(cinematicShot(track, 1340, "heritage")).toBe("river-rest");
    // Her bow stays in the side through the pushed shot (R4's 40 s).
    expect(HERITAGE_PUSHED_S).toBeGreaterThan(rammer.holdS!);
    // The title's calm ship; a What if that floats her lists for good.
    expect(cinematicShot(track, 5, "heritage", false)).toBe("river-midday");
    expect(cinematicShot({ ...track, events: [] }, 3000, "heritage")).toBe(
      "river-list"
    );
  });

  it("stands every shot above the river or the wharf, but the one under it", () => {
    const ground = groundFor("heritage")!;
    for (const shot of HERITAGE_SHOTS)
      for (const t of [-25, -5, 2, 30, 300, 1100, 1350])
        for (const rammerAt of [tankerAt(t), undefined]) {
          const v = shotView(shot, ctx(t, { rammerAt }));
          for (const n of [...v.pos, ...v.target])
            expect(Number.isFinite(n)).toBe(true);
          if (shot === "river-under") {
            expect(v.pos[1]).toBeLessThan(0);
            expect(v.pos[1]).toBeGreaterThan(-heritage.seaDepthM);
            continue;
          }
          expect(v.pos[1]).toBeGreaterThan(ground(v.pos[0], v.pos[2]) + 2);
          const d = Math.hypot(
            v.pos[0] - v.target[0],
            v.pos[1] - v.target[1],
            v.pos[2] - v.target[2]
          );
          expect(d).toBeLessThan(260);
          expect(d).toBeGreaterThan(30);
        }
  });

  it("stands the river shots over the river and the wharf shots on the wharf", () => {
    // Three z is −y: the river (her port side) is three −z, the wharf +z.
    const wharf = pierLayout(heritage, "thalia", "starboard");
    for (const shot of [
      "river-midday",
      "river-run-in",
      "river-hit",
      "river-pushed",
      "river-list",
      "river-roll",
    ] as const)
      expect(shotView(shot, ctx(30)).pos[2]).toBeLessThan(-heritage.beam / 2);
    for (const shot of ["river-closing", "river-rest"] as const) {
      const v = shotView(shot, ctx(30));
      expect(v.pos[2]).toBeGreaterThan(-wharf.apronY);
    }
  });

  it("holds the tanker coming in and the blow in frame", () => {
    const hit = shipToThree(pose(), [rammer.hitX, heritage.beam / 2, 5]);
    for (const t of [-30, -20, -11]) {
      const v = shotView("river-run-in", ctx(t));
      // Her side at the hit and the tanker inside a landscape iPad's 54°.
      expect(across(v, hit, tankerAt(t))).toBeLessThan(50);
    }
    for (const t of [-10, -5, 0]) {
      const v = shotView("river-closing", ctx(t));
      expect(across(v, hit, tankerAt(t))).toBeLessThan(50);
    }
    const v = shotView("river-hit", ctx(2));
    expect(across(v, v.target, hit)).toBeLessThan(20);
  });

  it("looks at her from just under the brown water from the underwater camera", () => {
    const onSide = pose({ roll: -1.48, z: -6, y: 4 });
    const c = ctx(1380, { bodies: [onSide] });
    expect(underwaterView(c)).toEqual(shotView("river-under", c));
  });
});

describe("the riverboat's and the tanker's camera bounds", () => {
  it("boxes the riverboat at her own size, not the Titanic's", () => {
    expect(hullBoxesFor("heritage")).toBe(HERITAGE_HULL_BOXES);
    expect(hullBoxesFor("asphalt")).toBe(ASPHALT_HULL_BOXES);
    const reach = (boxes: typeof HULL_BOXES) => ({
      len:
        Math.max(...boxes.map((b) => b.x[1])) -
        Math.min(...boxes.map((b) => b.x[0])),
      half: Math.max(...boxes.map((b) => b.y[1])),
      top: Math.max(...boxes.map((b) => b.z[1])),
    });
    const h = reach(HERITAGE_HULL_BOXES);
    expect(h.len).toBeGreaterThan(heritage.lbp);
    expect(h.len).toBeLessThan(heritage.loa + 8);
    expect(h.half).toBeLessThan(heritage.beam / 2 + 0.5);
    expect(h.top).toBeLessThan(24);
    const a = reach(ASPHALT_HULL_BOXES);
    expect(a.len).toBeGreaterThan(asphalt.lbp);
    expect(a.len).toBeLessThan(asphalt.loa + 2);
    expect(a.half).toBeLessThan(asphalt.beam / 2 + 0.5);
  });

  it("stands her bridge and stern cameras outside her boxes", () => {
    for (const [view, boxes, spec] of [
      [heritageBridgeView, HERITAGE_HULL_BOXES, heritage],
      [heritageSternView, HERITAGE_HULL_BOXES, heritage],
      [asphaltBridgeView, ASPHALT_HULL_BOXES, asphalt],
      [asphaltSternView, ASPHALT_HULL_BOXES, asphalt],
    ] as const) {
      const level = pose({ z: -spec.draught });
      const v = view(ctx(0, { bodies: [level] }));
      // Back to her frame (level, at the origin): x, y = −three z, z.
      const p: [number, number, number] = [
        v.pos[0],
        -v.pos[2],
        v.pos[1] + spec.draught,
      ];
      expect(keepClear(p, level, spec.seaDepthM, boxes)).toEqual(p);
      // Above her decks, and looking along her.
      expect(p[2]).toBeGreaterThan(spec.depth + 3);
    }
  });
});
