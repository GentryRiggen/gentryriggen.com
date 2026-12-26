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
    version: "1.2.0",
    date: "2026-12-25",
    title: "The same bugs on every device",
    highlights: [
      "A grown-up can sign in from the settings, and the bugs, secrets and garden are the same on every tablet and phone. It's one sign-in for every game here, by an emailed link with no password",
      "Played on two devices? The two Bug Books are joined, so no bug is ever lost",
      "The explorer's name stays on the device. It is never sent anywhere",
      "Signing in is never needed to play",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-12-25",
    title: "Bugs in the back seat",
    highlights: [
      "Bug Safari now plays with no internet, in the car or on a plane. Open it once at home first; the settings say when it's ready",
      "On a phone held sideways, Let it go is always in view, and every screen fits",
      "Busy places like the Faraway Jungle run smoother on older iPads",
      "On an iPad or iPhone, the settings show how to add it to the Home Screen, so it opens like an app",
      "It picks the nicest reading voice your device has",
    ],
  },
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
