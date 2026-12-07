import { normandie } from "../ships/normandie";
import { titanic } from "../ships/titanic";
import { holdAtPier, isMooredAtPier, mooredRunner } from "../moored";
import type { SimRunner } from "../sim/run";
import type { BodyPose, SimFrame, SimTrack } from "../sim/track";

function pose(
  x: number,
  y: number,
  part: BodyPose["part"] = "whole"
): BodyPose {
  return { part, x, y, z: -9, pitch: 0, roll: -0.3, yaw: 0 };
}

function frameAt(t: number, bodies: BodyPose[]): SimFrame {
  return { t, bodies } as unknown as SimFrame;
}

describe("moored at Pier 88", () => {
  it("is the fire story (a ship with hoses), never another", () => {
    expect(isMooredAtPier(normandie)).toBe(true);
    expect(isMooredAtPier(titanic)).toBe(false);
  });

  it("holds every part at the first frame's x, y and keeps the rest", () => {
    const track = {
      frames: [
        frameAt(0, [pose(0, 0)]),
        frameAt(10, [pose(-2, 70)]),
        frameAt(20, [pose(-5, 80, "bow"), pose(-45, 82, "stern")]),
      ],
    } as unknown as SimTrack;
    expect(holdAtPier(track, 0)).toBe(3);
    const [, a, b] = track.frames;
    expect([a.bodies[0].x, a.bodies[0].y]).toEqual([0, 0]);
    expect(a.bodies[0].roll).toBe(-0.3);
    expect(a.bodies[0].z).toBe(-9);
    // Parts move together: their places against each other kept.
    expect([b.bodies[0].x, b.bodies[0].y]).toEqual([0, 0]);
    expect([b.bodies[1].x, b.bodies[1].y]).toEqual([-40, 2]);
  });

  it("holds the track as the runner grows it, each frame once", () => {
    const frames: SimFrame[] = [frameAt(0, [pose(3, 4)])];
    const track = { frames } as unknown as SimTrack;
    const inner: SimRunner = {
      advance: () => {
        const n = frames.length;
        frames.push(frameAt(n * 10, [pose(3 - n, 4 + 30 * n)]));
        return n >= 3;
      },
      get done() {
        return frames.length > 3;
      },
      progress: () => frames.length / 4,
      track: () => track,
    };
    const r = mooredRunner(inner);
    while (!r.advance(5)) r.track();
    const t = r.track();
    expect(t.frames).toHaveLength(4);
    for (const f of t.frames)
      expect([f.bodies[0].x, f.bodies[0].y]).toEqual([3, 4]);
    expect(r.done).toBe(true);
  });
});
