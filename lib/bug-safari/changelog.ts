/**
 * What changed in each Bug Safari release, newest first. Shown on the
 * Versions page. Every bump of BUG_SAFARI_VERSION needs an entry at the top
 * (a test enforces it), in plain words a young explorer or their parent
 * would follow.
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
    date: "2026-12-25",
    title: "Welcome to Bug Safari",
    highlights: [
      "Explore six places: Sunny Meadow, Sandy Beach, Lily Pond, Old Log, Moonlight Garden and Faraway Jungle",
      "Find 26 real bugs, and a hermit crab is one of them. Hold your finger on one to catch it gently, then let it go free",
      "Look close: spin a bug around, zoom in, tap its parts and count its legs",
      "Everything is read out loud, so you can play before you can read",
      "Your Bug Book fills up with secrets. Meet a bug three times to learn them all",
      "Be a bug helper: flip a beetle back over, give a tired bee a drink, float a swimmer to shore",
      "Raise a hungry caterpillar into a monarch butterfly",
      "Visit your own garden, where every bug you've met comes to live",
    ],
  },
];
