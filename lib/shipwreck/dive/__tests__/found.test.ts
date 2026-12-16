import {
  BEAM_HALF_ANGLE_DEG,
  FIND_HOLD_S,
  FIND_RANGE_M,
  createFindTracker,
  findRange,
  inBeam,
  nearestUnfound,
  stepFinding,
  type FindTarget,
} from "../found";
import type { V3 } from "../types";

const rad = (d: number) => (d * Math.PI) / 180;
const eye: V3 = [0, 0, -50];
/** A point `dist` m from the eye, `deg` degrees off to port (level). */
const off = (deg: number, dist: number): V3 => [
  dist * Math.cos(rad(deg)),
  dist * Math.sin(rad(deg)),
  -50,
];
const none: ReadonlySet<string> = new Set();

describe("findRange", () => {
  it("is 12 m, or the visibility in murky water", () => {
    expect(FIND_RANGE_M).toBe(12);
    expect(findRange(5)).toBe(5);
    expect(findRange(40)).toBe(12);
    expect(findRange(12)).toBe(12);
  });
});

describe("inBeam", () => {
  it("is true straight ahead at 10 m and false 25° off or beyond range", () => {
    expect(BEAM_HALF_ANGLE_DEG).toBe(20);
    expect(inBeam(eye, 0, 0, off(0, 10), 12)).toBe(true);
    expect(inBeam(eye, 0, 0, off(25, 10), 12)).toBe(false);
    expect(inBeam(eye, 0, 0, off(-25, 10), 12)).toBe(false);
    expect(inBeam(eye, 0, 0, off(15, 10), 12)).toBe(true);
    expect(inBeam(eye, 0, 0, off(0, 13), 12)).toBe(false);
    expect(inBeam(eye, 0, 0, off(0, 10), 5)).toBe(false);
  });

  it("follows the look's yaw and pitch", () => {
    const below: V3 = [0, 0, -60];
    expect(inBeam(eye, 0, 0, below, 12)).toBe(false);
    expect(inBeam(eye, 0, -Math.PI / 2 + rad(10), below, 12)).toBe(true);
    const port: V3 = [0, 10, -50];
    expect(inBeam(eye, Math.PI / 2, 0, port, 12)).toBe(true);
    expect(inBeam(eye, -Math.PI / 2, 0, port, 12)).toBe(false);
  });
});

describe("stepFinding", () => {
  it("finds a thing on her far side only from that side", () => {
    const windows = {
      id: "windows",
      pos: [5, 2, 0] as [number, number, number],
      faces: [0, 1, 0] as [number, number, number],
    };
    const look = (eyeY: number) => {
      const eye: [number, number, number] = [0, eyeY, 0];
      const yaw = Math.atan2(2 - eyeY, 5);
      return stepFinding(
        createFindTracker(),
        eye,
        yaw,
        0,
        [windows],
        new Set(),
        12,
        1
      );
    };
    expect(look(0)).toBeNull();
    expect(look(5)).toBe("windows");
  });

  const ahead: FindTarget = { id: "bell", pos: off(0, 8) };
  const aside: FindTarget = { id: "wheel", pos: off(90, 8) };

  it("finds a thing only after it is held in the beam for half a second", () => {
    expect(FIND_HOLD_S).toBe(0.5);
    const t = createFindTracker();
    const step = () => stepFinding(t, eye, 0, 0, [ahead, aside], none, 12, 0.1);
    for (let i = 0; i < 4; i += 1) expect(step()).toBeNull();
    expect(step()).toBe("bell");
  });

  it("starts again when it leaves the beam", () => {
    const t = createFindTracker();
    const at = (yaw: number) =>
      stepFinding(t, eye, yaw, 0, [ahead], none, 12, 0.1);
    for (let i = 0; i < 4; i += 1) expect(at(0)).toBeNull();
    expect(at(Math.PI)).toBeNull();
    for (let i = 0; i < 4; i += 1) expect(at(0)).toBeNull();
    expect(at(0)).toBe("bell");
  });

  it("never finds one already found, nor one out of range", () => {
    const t = createFindTracker();
    const found = new Set(["bell"]);
    for (let i = 0; i < 20; i += 1)
      expect(stepFinding(t, eye, 0, 0, [ahead], found, 12, 0.1)).toBeNull();
    for (let i = 0; i < 20; i += 1)
      expect(stepFinding(t, eye, 0, 0, [ahead], none, 5, 0.1)).toBeNull();
  });

  it("finds each thing once, then moves on to the next in the beam", () => {
    const t = createFindTracker();
    const near: FindTarget = { id: "cup", pos: off(5, 6) };
    const found = new Set<string>();
    const got: string[] = [];
    for (let i = 0; i < 30; i += 1) {
      const id = stepFinding(t, eye, 0, 0, [ahead, near], found, 12, 0.1);
      if (id) {
        got.push(id);
        found.add(id);
      }
    }
    expect(got).toEqual(["cup", "bell"]);
  });
});

describe("nearestUnfound", () => {
  const targets: FindTarget[] = [
    { id: "far", pos: [100, 0, -50] },
    { id: "near", pos: [0, 30, -50] },
  ];

  it("points at the nearest unfound thing, with its distance", () => {
    const n = nearestUnfound(eye, targets, none);
    expect(n?.id).toBe("near");
    expect(n?.distanceM).toBeCloseTo(30, 9);
    expect(n?.bearing).toBeCloseTo(Math.PI / 2, 9);
  });

  it("skips found ones and is null when all are found", () => {
    const n = nearestUnfound(eye, targets, new Set(["near"]));
    expect(n?.id).toBe("far");
    expect(n?.bearing).toBeCloseTo(0, 9);
    expect(nearestUnfound(eye, targets, new Set(["near", "far"]))).toBeNull();
    expect(nearestUnfound(eye, [], none)).toBeNull();
  });
});
