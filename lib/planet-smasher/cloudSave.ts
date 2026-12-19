/**
 * Planet Smasher in the site's account: the one save
 * (`planet-smasher:progress:v1`: stars, trophies, what is unlocked, the
 * picked planet and tool, lifetime stats). The sound setting stays on the
 * device.
 */

import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { PROGRESS_KEY, loadProgress, type Progress } from "./progress";
import { PLANET_SMASHER_VERSION } from "./version";

/** The progress as the game would load it (a missing save is a fresh one). */
const progressIn = (bundle: Bundle): Progress =>
  loadProgress({ getItem: (key) => bundle[key] ?? null });

export const PLANET_SMASHER_CLOUD: CloudGame = {
  slug: "planet-smasher",
  build: buildOf(PLANET_SMASHER_VERSION),
  keys: [PROGRESS_KEY],
  normalize: (bundle) => progressIn(bundle),
  isUntouched(bundle) {
    const { points, trophies, stats } = progressIn(bundle);
    return points === 0 && trophies.length === 0 && stats.planetsEnded === 0;
  },
  // Stars are a lifetime total, never spent.
  progressOf: (bundle) => progressIn(bundle).points,
};
