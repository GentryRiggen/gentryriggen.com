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
      "A real river, in a valley you dig with your finger. Lead it, hold it back, or let it go",
      "The gate has three stops: shut, river and FLOOD. Shut it and the river piles up behind. Wait longer, get more",
      "Earth digs. Sand runs back in. Rock doesn't care, so go round it, or go boom",
      "Dig, pile up earth, lay stone, blast, or drop a piano in and see where it ends up. Undo takes back a swipe",
      "Four valleys: Dry Creek, Red Canyon, Hot Rock Island with its lava, and Castle Beach, where the sea wants its sand back",
      "Five thirsty places in each. Get water to them and the grass, the animals and the light come back",
      "Dares: six small puzzles in every valley. Any number of swipes will do it. Fewer earns more drops",
      "Hold it! Build a dam and keep the little town dry. After every flood the town sends help, and you pick one",
      "Three things are buried in every valley. Something on top gives each of them away",
      "Your valley is as you left it when you come back, and it all works with no internet",
    ],
  },
];
