/**
 * What changed in each Tide's Out release, newest first. Shown on the
 * Versions page. Every bump of TIDES_OUT_VERSION needs an entry at the top
 * (a test enforces it), in plain words a young driver or their parent would
 * follow.
 */
export interface Release {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG: readonly Release[] = [
  {
    version: "1.0.0",
    date: "2026-12-30",
    title: "Pull the Plug",
    highlights: [
      "The ocean has a plug. Pull it, watch the whole sea go down the hole, and drive your beach buggy across the bottom",
      "Five seas to drive: Coral Bay, the Ship Graveyard, Smoker Ridge, the Frozen Sea and the Midnight Trench. Win stars to open the next one",
      "Thirty jobs: race a crab, save stranded fish, chase a thief, dig up treasure, and get home before the sea comes back",
      "Hold TURBO in the air to flip. Link your tricks for more points",
      "Collect pearls and spend them in the garage: a bigger engine, fatter tyres, bouncier springs, more turbo and a pearl magnet",
      "Twenty secrets are hidden on the sea bed. Each one has a clue, and each one can ride on your roof",
    ],
  },
];
