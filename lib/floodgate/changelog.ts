/**
 * What changed in each Floodgate release, newest first. Shown on the
 * Versions page. Every bump of FLOODGATE_VERSION needs an entry at the top
 * (a test enforces it), in plain words a young player or their parent would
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
    date: "2026-12-31",
    title: "Open the gate",
    highlights: [
      "A real river in a valley you dig with your finger. Lead it, hold it back, or let it go",
      "The gate has three stops: shut, river and FLOOD. FLOOD is the brave one",
      "Dig, pile up earth, lay stone, blow things up, or drop a piano in and see where it ends up",
      "Four valleys: Dry Creek, Red Canyon, Hot Rock Island with its lava, and Castle Beach where the tide comes in",
      "Bring water to the thirsty places. The mill turns, the fountain plays and the whole valley goes green",
      "Three things are buried in every valley. Look for the clue on top, then dig them up or wash them out",
      "Hold it! Build a dam to keep the little town dry. Every flood is bigger than the last. How many can you hold?",
      "Your valley is just as you left it when you come back, and it all works with no internet",
    ],
  },
];
