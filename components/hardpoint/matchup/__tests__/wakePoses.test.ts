import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  EYES_AT,
  glowAt,
  MOVE_AT,
  type Pose,
  READY_AT,
  wakePose,
  waveAt,
} from "../wakePoses";

const FACTIONS: readonly FactionId[] = [
  "brass",
  "rattlers",
  "quiet",
  "overwatch",
];

const numbers = (pose: Pose): number[] => Object.values(pose).flat();

describe("a Walker waking up", () => {
  it.each(FACTIONS)("%s never jumps from one frame to the next", (faction) => {
    const step = 1 / 120;
    let last = numbers(wakePose(faction, 0));
    for (let t = step; t < 40; t += step) {
      const now = numbers(wakePose(faction, t));
      now.forEach((value, i) => {
        expect(Number.isFinite(value)).toBe(true);
        expect(Math.abs(value - last[i])).toBeLessThan(0.22);
      });
      last = now;
    }
  });

  it("starts standing as its dark picture does", () => {
    for (const faction of FACTIONS)
      expect(numbers(wakePose(faction, 0)).every((n) => n === 0)).toBe(true);
  });

  it("makes a different move for each faction", () => {
    const moves = FACTIONS.map((f) => JSON.stringify(wakePose(f, MOVE_AT)));
    expect(new Set(moves).size).toBe(FACTIONS.length);
  });

  it("is dark until the pilot is in, and the eyes are last", () => {
    expect(waveAt(0)).toBeLessThan(0);
    expect(waveAt(EYES_AT - 0.01)).toBeLessThan(11);
    expect(waveAt(READY_AT)).toBe(1000);
    expect(glowAt(0)).toBeLessThan(0.2);
    expect(glowAt(20)).toBeCloseTo(1, 2);
  });
});
