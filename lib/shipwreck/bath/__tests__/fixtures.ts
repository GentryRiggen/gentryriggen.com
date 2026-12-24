import type { BodyPose, SimTrack } from "../../sim/track";

export const LOA = 200;

const pose = (
  part: BodyPose["part"],
  at: Partial<BodyPose> = {}
): BodyPose => ({
  part,
  x: 0,
  y: 0,
  z: -10,
  pitch: 0,
  roll: 0,
  yaw: 0,
  ...at,
});

/** A ship that goes down by the bow over an hour, snapping on the way. */
export function fakeTrack(outcome: "sank" | "floated" = "sank"): SimTrack {
  const sank = outcome === "sank";
  const frames: SimTrack["frames"] = [];
  for (let t = 0; t <= 3600; t += 60) {
    const u = t / 3600;
    const down = sank ? Math.max(0, u - 0.7) / 0.3 : 0;
    const bodies =
      sank && t >= 2400
        ? [
            pose("bow", { z: -10 - 180 * Math.min(1, down * 1.5), pitch: 0.4 }),
            pose("stern", { z: -10 - 180 * down, x: 4 }),
          ]
        : [pose("whole", { pitch: sank ? 0.5 * u : 0, x: 900 * u })];
    frames.push({
      t,
      realT: t,
      bodies,
      water: [],
      waterAboardT: 1000 * u,
      trimDeg: 0,
      listDeg: 0,
      power: 0,
      groundedParts: [],
    });
  }
  return {
    frames,
    events: [],
    outcome,
    sankAtT: sank ? 3300 : null,
    brokeAtT: sank ? 2400 : null,
    breakX: sank ? -10 : null,
    endT: 3600,
  };
}
