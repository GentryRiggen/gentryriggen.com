import { getShip } from "@/lib/shipwreck/ships";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import {
  createFrameCache,
  FRAME_EVERY_S,
  framePoints,
  pointsInFrame,
  shotView,
  type ShotContext,
  type ShotId,
  type ShotLens,
  type View,
} from "../cameraMath";
import { EMPRESS_SHOTS } from "../empressShots";

/**
 * The giants' framing kept between frames (`FrameCache`): the same view
 * as framing afresh, framed again only when something moved, and held
 * when all of her goes under instead of snapping back.
 */

const deg = Math.PI / 180;

function whole(hull: ShipId, roll = 0, pitch = 0, dz = 0): BodyPose {
  return {
    part: "whole",
    x: 30,
    y: -12,
    z: -getShip(hull).draught + dz,
    roll: roll * deg,
    pitch: pitch * deg,
    yaw: 8 * deg,
  };
}

function ctxOf(
  hull: ShipId,
  story: WreckId,
  bodies: BodyPose[],
  lens: ShotLens,
  extra: Partial<ShotContext> = {}
): ShotContext {
  return {
    t: 600,
    wall: 0,
    bodies,
    breakX: bodies.length > 1 ? -20 : null,
    seaDepthM: getShip(story).seaDepthM,
    ship: story,
    hull,
    hitX: -20,
    hitT: 0,
    rammerAt: [40, 6, 160],
    hitAt: [10, 0, 20],
    lens,
    ...extra,
  };
}

const IPAD: ShotLens = { aspect: 1180 / 820, fovDeg: 42 };
const PHONE: ShotLens = { aspect: 390 / 844, fovDeg: 42 };

const SAMPLES: readonly [ShipId, WreckId, ShotId][] = [
  ["icon", "lusitania", "list"],
  ["icon", "titanic", "establishing"],
  ["legend", "titanic", "wide-starboard"],
  ["wonder", "concordia", "giglio"],
  ["wonder", "britannic", "morning"],
  ...EMPRESS_SHOTS.map((s): [ShipId, WreckId, ShotId] => [
    "wonder",
    "empress",
    s,
  ]),
];

function expectSameView(a: View, b: View, where: string) {
  for (let i = 0; i < 3; i += 1) {
    expect([where, Math.abs(a.pos[i] - b.pos[i]) < 1e-6]).toEqual([
      where,
      true,
    ]);
    expect([where, Math.abs(a.target[i] - b.target[i]) < 1e-6]).toEqual([
      where,
      true,
    ]);
  }
  expect([where, a.framed]).toEqual([where, b.framed]);
}

describe("a giant's framing kept between frames", () => {
  it("is the view framed afresh, on every sampled shot, pose and screen", () => {
    const poses: Record<string, (h: ShipId) => BodyPose[]> = {
      afloat: (h) => [whole(h)],
      listing: (h) => [whole(h, 22, 6)],
      over: (h) => [whole(h, 60, 0, -4)],
    };
    let framed = 0;
    for (const [hull, story, shot] of SAMPLES)
      for (const [poseName, posesFor] of Object.entries(poses))
        for (const lens of [IPAD, PHONE, { ...PHONE, clearM: 480 }]) {
          const ctx = ctxOf(hull, story, posesFor(hull), lens);
          const fresh = shotView(shot, ctx);
          const framing = createFrameCache();
          const kept = shotView(shot, { ...ctx, framing });
          const again = shotView(shot, { ...ctx, framing });
          const where = `${hull}/${story}/${shot}/${poseName}/${lens.aspect.toFixed(2)}`;
          expectSameView(kept, fresh, where);
          expectSameView(again, fresh, where);
          if (fresh.framed) framed += 1;
        }
    expect(framed).toBeGreaterThan(30);
  });

  it("frames her once for the same shot, screen and pose", () => {
    const framing = createFrameCache();
    const ctx = ctxOf("icon", "lusitania", [whole("icon")], IPAD, {
      framing,
    });
    for (let wall = 0; wall < 5; wall += 1 / 60)
      shotView("list", { ...ctx, wall });
    expect(framing.computes).toBe(1);
  });

  it("frames her again at most every FRAME_EVERY_S while she moves", () => {
    const framing = createFrameCache();
    let frames = 0;
    for (let wall = 0; wall < 2; wall += 1 / 60) {
      // Settling slowly by the head: 1 cm and a hundredth of a degree a frame.
      const bodies = [whole("icon", 0, frames * 0.01, -frames * 0.01)];
      shotView(
        "list",
        ctxOf("icon", "lusitania", bodies, IPAD, {
          framing,
          wall,
        })
      );
      frames += 1;
    }
    expect(framing.computes).toBeGreaterThan(1);
    expect(framing.computes).toBeLessThanOrEqual(
      Math.ceil(2 / FRAME_EVERY_S) + 1
    );
  });

  it("frames her again at once for a new screen, fog or shot", () => {
    const framing = createFrameCache();
    const bodies = [whole("wonder")];
    const at = (lens: ShotLens, shot: ShotId) =>
      shotView(shot, ctxOf("wonder", "empress", bodies, lens, { framing }));
    at(IPAD, "fog-hit");
    expect(framing.computes).toBe(1);
    at(PHONE, "fog-hit");
    expect(framing.computes).toBe(2);
    at({ ...PHONE, clearM: 480 }, "fog-hit");
    expect(framing.computes).toBe(3);
    const fresh = shotView(
      "fog-run-in",
      ctxOf("wonder", "empress", bodies, IPAD)
    );
    expectSameView(at(IPAD, "fog-run-in"), fresh, "fog-run-in");
    expect(framing.computes).toBe(4);
  });

  it("frames her last above-water box once all of her is under", () => {
    // Settling to 80 m down (her funnels' tops under): framed afresh, the
    // shot snaps back to the story's own; kept, it still holds where she
    // was last seen above the sea.
    const framing = createFrameCache();
    const afloat = [whole("icon")];
    const under = [whole("icon", 0, 0, -90)];
    expect(framePoints(under, "icon", null)).toEqual([]);
    const far = (v: View) =>
      Math.hypot(
        v.pos[0] - v.target[0],
        v.pos[1] - v.target[1],
        v.pos[2] - v.target[2]
      );
    const fresh = shotView("list", ctxOf("icon", "lusitania", under, PHONE));
    shotView(
      "list",
      ctxOf("icon", "lusitania", afloat, PHONE, { framing, wall: 0 })
    );
    const kept = shotView(
      "list",
      ctxOf("icon", "lusitania", under, PHONE, { framing, wall: 1 })
    );
    expect(kept.framed).toBe(true);
    expect(kept.pos[1]).toBeGreaterThanOrEqual(0);
    expect(far(kept)).toBeGreaterThan(1.5 * far(fresh));
    const tan = Math.tan((PHONE.fovDeg * Math.PI) / 360);
    expect(
      pointsInFrame(
        kept.pos,
        kept.target,
        framePoints(afloat, "icon", null),
        tan * PHONE.aspect,
        tan
      )
    ).toBe(true);
  });
});
