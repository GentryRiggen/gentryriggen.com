import type { DiveRuntime } from "../runtime";

/**
 * The dive's scatter is placed one piece a frame during the way down, not
 * all on its first frame (Task 9: rusticles, debris, life and growth took
 * 12–20 ms together in Chromium on the Titanic, the Lusitania and the
 * Britannic). Each piece's frame after the dive begins; a skipped way down
 * still has these frames before anything is near.
 */
export const DIVE_BUILD_FRAME = {
  rusticles: 1,
  debris: 2,
  life: 3,
  growth: 4,
} as const;

/** One scene piece's place in that order for the dive it has. */
export interface DiveBuildClock {
  dive: DiveRuntime | null;
  frames: number;
}

export function newBuildClock(): DiveBuildClock {
  return { dive: null, frames: 0 };
}

/**
 * Steps a piece's clock once a frame: "clear" on the frame the dive
 * changes (a new one or none: drop what was placed), then the frame
 * numbers since (1, 2, …) while it lasts; 0 with no dive.
 */
export function stepBuild(
  clock: DiveBuildClock,
  dive: DiveRuntime | null
): "clear" | number {
  if (dive !== clock.dive) {
    clock.dive = dive;
    clock.frames = 0;
    return "clear";
  }
  if (!dive) return 0;
  clock.frames += 1;
  return clock.frames;
}
