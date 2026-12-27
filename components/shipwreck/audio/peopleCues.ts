import type { SplashPlan } from "@/lib/shipwreck/people/splash";
import type { SceneCue } from "./cues";

/**
 * Everybody's splash as they go in (1.78), in time order: louder and deeper
 * for a cannonball. Fills: at a fast speed only one of a crowd is heard.
 */
export function peopleSplashCues(plan: SplashPlan | null): SceneCue[] {
  const rescue = plan?.rescue;
  const big: SceneCue[] = rescue
    ? [
        // The big ship's whistle as she comes in, and three cheers.
        { t: rescue.from + 7, cue: "whistle", level: 1 },
        { t: rescue.to - 8, cue: "cheer", level: 1 },
      ]
    : [];
  return (plan?.people ?? [])
    .map((p): SceneCue => ({
      t: p.hitT,
      cue: "plunk",
      level: Math.min(1.3, 0.75 * p.splash),
      isFill: true,
    }))
    .concat(big)
    .sort((a, b) => a.t - b.t);
}

/** Those with a run's own sounds (`leakyCues.ts`), kept while neither
 *  changes (the sound asks on every change of the store). */
export function createPeopleCues(): (
  plan: SplashPlan | null,
  scene: readonly SceneCue[]
) => readonly SceneCue[] {
  let forPlan: SplashPlan | null = null;
  let forScene: readonly SceneCue[] | null = null;
  let list: readonly SceneCue[] = [];
  return (plan, scene) => {
    if (plan !== forPlan || scene !== forScene) {
      forPlan = plan;
      forScene = scene;
      const mine = peopleSplashCues(plan);
      list = mine.length
        ? [...scene, ...mine].sort((a, b) => a.t - b.t)
        : scene;
    }
    return list;
  };
}
