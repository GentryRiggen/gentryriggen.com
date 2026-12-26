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
    version: "1.5.0",
    date: "2026-12-26",
    title: "Masters of hide and seek",
    highlights: [
      "The sneaky bugs hide somewhere new every single time! Stick insects, cicadas, praying mantises, orchid mantises and garden spiders have lots of new hiding places",
      "The better you know a sneaky bug, the harder it hides",
      "Stuck? Tap its picture for a hint. Tap again for a better one",
      "A whole new look: a trail map with photos, a ranger's patch, and a real field book with tabs",
      "What's new is right here on the front page",
      "Coming very soon: lots more bugs, and new ways to catch them",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-12-25",
    title: "Which bugs are the favourites?",
    highlights: [
      "For grown-ups: the game now counts which places are visited and which bugs are met, so we know what to build next. The counts say nothing about who played",
      "Visits are counted like on the rest of this site, with the kind of device and the time zone. The explorer's name never leaves the device",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-12-25",
    title: "Splash!",
    highlights: [
      "New: Water Rescue. Five bugs fell in the pond! Send each one a leaf boat, watch it dry off, and wave as it flies away",
      "Four new friends at the Sandy Beach: a fiddler crab with one giant claw, a sand hopper, a tiger beetle that runs too fast to see, and a dragonfly that crosses the sea",
      "Two more babies to raise. A luna moth spins a silk cocoon, and a stick insect hatches from an egg that looks like a seed",
      "Now there are 30 bugs to find, and a new title for anybody who finds them all",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-12-25",
    title: "The same bugs on every device",
    highlights: [
      "A grown-up can sign in from the settings, and the bugs, secrets and garden are the same on every tablet and phone. It's the sign-in the other games here use: an emailed link, no password",
      "Played on two devices? Both Bug Books are joined into one",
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
