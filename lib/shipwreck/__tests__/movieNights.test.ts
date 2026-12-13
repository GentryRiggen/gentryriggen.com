/**
 * Every story ship's real night, played as the game plays it, gets at least
 * three chapter cards in time order (the movie's "11:40 PM — Iceberg!").
 * Plays every story's sim: the sims lane (jest.sims.js).
 */
import { createPlaybackStore } from "../playback";
import { WRECK_IDS, getShip } from "../ships";
import type { ShipSpec } from "../ships/types";
import { torpedoHitXs, torpedoHits, whatIfRealIds } from "../sim/run";
import { chapterText, movieChapters, CHAPTER_SLOWMO_GAP_S } from "../movie";

/** Her real night as the game starts it (Shipwreck.tsx, mode "real"). */
function playRealNight(spec: ShipSpec) {
  const store = createPlaybackStore();
  const real = whatIfRealIds(spec);
  store.getState().start(spec, spec.realNight, {
    portholesOpen: true,
    storm: "real",
    torpedoes: torpedoHits(spec, real),
    ...(spec.cause === "mine" ? { hits: torpedoHitXs(spec, real) } : {}),
    ...(spec.cause === "wave" ? { wave: "real" as const } : {}),
    ...(spec.cause === "fire"
      ? { fireWater: "real" as const, seaCocks: false }
      : {}),
  });
  store.getState().pump(Infinity);
  return store.getState();
}

describe("the movie's chapters on every real night", () => {
  it.each(WRECK_IDS.map((id) => [id]))("%s", (id) => {
    const spec = getShip(id);
    const s = playRealNight(spec);
    expect(s.done).toBe(true);
    const chapters = movieChapters(s.track, spec, {
      openings: s.openings,
      hits: Math.max(1, s.hits.length),
      ...(s.waveRun ? { wave: s.waveRun } : {}),
      ...(s.fireRun ? { fire: s.fireRun } : {}),
    });
    if (process.env.MOVIE_LOG) console.log(id, chapters.map(chapterText));
    expect(chapters.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < chapters.length; i += 1)
      expect(chapters[i].t - chapters[i - 1].t).toBeGreaterThanOrEqual(
        CHAPTER_SLOWMO_GAP_S
      );
    expect(chapters[0].t).toBe(0);
    for (const c of chapters) {
      const n = c.words.split(/\s+/).length;
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(5);
    }
  });
});
