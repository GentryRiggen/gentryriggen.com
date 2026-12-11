import { TRIUMPH_TIMES, triumph } from "@/lib/shipwreck/ships/triumph";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { cinematicShot, shotView, type ShotContext } from "../cameraMath";
import {
  ADRIFT_CYCLE_S,
  FIRE_SHOT_S,
  SMOKE_SHOT_S,
  TRIUMPH_SHOTS,
  triumphShot,
} from "../triumphShots";

const T = TRIUMPH_TIMES;
const track = { events: [], brokeAtT: null, sankAtT: null };

const pose = (p: Partial<BodyPose> = {}): BodyPose => ({
  part: "whole",
  x: 400,
  y: -300,
  z: -triumph.draught,
  roll: 0,
  pitch: 0,
  yaw: -0.9,
  ...p,
});

const ctxOf = (t: number, bodies = [pose()]): ShotContext => ({
  t,
  wall: 12,
  bodies,
  breakX: null,
  seaDepthM: triumph.seaDepthM,
  ship: "triumph",
});

describe("the Carnival Triumph's shots", () => {
  it("open on the fire, then the smoke at sunrise", () => {
    expect(triumphShot(-5)).toBe("gulf-calm");
    expect(triumphShot(0)).toBe("gulf-fire");
    expect(triumphShot(T.sprinklers + 2)).toBe("gulf-fire");
    expect(triumphShot(FIRE_SHOT_S + 1)).toBe("gulf-smoke");
    expect(triumphShot(SMOKE_SHOT_S - 1)).toBe("gulf-smoke");
  });

  it("show the silly bits only once they are there", () => {
    const seen = (from: number, to: number) => {
      const out = new Set<string>();
      for (let t = from; t < to; t += 5) out.add(triumphShot(t));
      return out;
    };
    // Before the stink lines: only the wide shot.
    expect([...seen(SMOKE_SHOT_S, T.stink)]).toEqual(["gulf-adrift"]);
    // Before Tent City: wide and the stink lines, no tents.
    expect(seen(T.stink, T.tents).has("gulf-tent-city")).toBe(false);
    expect(seen(T.stink, T.tents).has("gulf-stink")).toBe(true);
    // Then all three, each holding a while.
    expect(seen(T.tents, T.tugsArrive - 40)).toEqual(
      new Set(["gulf-adrift", "gulf-stink", "gulf-tent-city"])
    );
    expect(triumphShot(SMOKE_SHOT_S + ADRIFT_CYCLE_S - 1)).toBe(
      triumphShot(SMOKE_SHOT_S)
    );
  });

  it("follow the tugs, the tow, the snap, Mobile and the cheer", () => {
    expect(triumphShot(T.tugsArrive)).toBe("gulf-tugs");
    expect(triumphShot(T.towStarts + 30)).toBe("gulf-tugs");
    expect(triumphShot(T.towStarts + 61)).toBe("gulf-tow");
    expect(triumphShot(T.lineSnaps)).toBe("gulf-snap");
    expect(triumphShot(T.newTug + 10)).toBe("gulf-snap");
    expect(triumphShot(T.newTug + 41)).toBe("gulf-tow");
    expect(triumphShot(T.approach + 1)).toBe("gulf-mobile");
    expect(triumphShot(T.docked)).toBe("gulf-cheer");
  });

  it("are her story's cinematic shots; the title keeps her calm", () => {
    expect(cinematicShot(track, 60, "triumph", true)).toBe("gulf-fire");
    expect(cinematicShot(track, 60, "triumph", false)).toBe("gulf-calm");
  });

  it("stand above the sea, off her, every one", () => {
    for (const shot of TRIUMPH_SHOTS)
      for (const t of [0, 2000, 4300]) {
        const v = shotView(shot, ctxOf(t));
        for (const n of [...v.pos, ...v.target])
          expect(Number.isFinite(n)).toBe(true);
        expect([shot, v.pos[1] > 8]).toEqual([shot, true]);
        const d = Math.hypot(
          v.pos[0] - v.target[0],
          v.pos[1] - v.target[1],
          v.pos[2] - v.target[2]
        );
        expect([shot, d > 30]).toEqual([shot, true]);
      }
  });

  it("look across her from her port side at Mobile (the pier to starboard)", () => {
    const b = pose();
    for (const shot of ["gulf-mobile", "gulf-cheer"] as const) {
      const v = shotView(shot, ctxOf(4300, [b]));
      // Her port side: + level y (three z is − earth y).
      const ex = v.pos[0] - b.x;
      const ey = -v.pos[2] - b.y;
      const port = -Math.sin(b.yaw) * ex + Math.cos(b.yaw) * ey;
      expect([shot, port > triumph.beam / 2]).toEqual([shot, true]);
    }
  });
});
