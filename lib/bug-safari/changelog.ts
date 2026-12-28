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
    version: "1.9.0",
    date: "2026-12-28",
    title: "Eyes in the Dark",
    highlights: [
      "A new Bug Trick: it's night, and all you have is a flashlight. Slide it slowly over the grass, the bark and the leaves. Is something shining back at you?",
      "Real eyes keep on shining. Dewdrops only twinkle. Hold your light still on the eyes to see who it is, but move too fast and it runs off to hide somewhere else!",
      "Everybody hides somewhere new every time, and the more you find, the sneakier they get",
      "A new bug: the wolf spider, with shiny green eyes and all her babies riding on her back",
      "A little firefly is lost. Lead it slowly home with your light, then turn the light off and see what its friends do",
      "It opens when you have met 6 bugs",
    ],
  },
  {
    version: "1.8.1",
    date: "2026-12-26",
    title: "A proper menu page",
    highlights: [
      "The menu is a page of the notebook now, with your sound switches, your name and What's new all in one place",
      "Every other game is in there too: tap one to go and play it",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-12-26",
    title: "Sneakier than ever",
    highlights: [
      "Sneaky bugs keep getting sneakier! Find one six times, and it starts creeping away when you're not looking. Find it ten times to become its Master Seeker",
      "Hide a Bug: pick a sneaky bug, tap the best hiding place, then give the game to somebody else. Can they find it?",
      "Bug Mystery: who has eight legs, and loves to jump? Listen to the clues, work out who it is, then go and find it",
      "Bug Rescue has grown! New bugs fall in the pond, and calls come in from the meadow, the backyard and the old log. Save lots to become a Rescue Ranger",
      "Rare colours can be tracked down: tap one in the Bug Book when it's ready, and go looking. It will turn up!",
      "The grasshopper stays still when you send it a boat, instead of jumping back in the pond",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-12-26",
    title: "Fwoop! And a dancing spider",
    highlights: [
      "New trick: Fwoop! Suck up the tiniest bugs with a real bug catcher's tube, and meet the springtail, the tortoise beetle and more",
      "New trick: Magic Purple Light. Scorpions glow in it! Find them in the dark, and don't be fooled by the stones",
      "New trick: Sniff and Snack. Put something smelly on the plate and see who comes. Yes, there's poop",
      "New trick: Spider Dance. A tiny peacock spider wants a dance-off! Copy the moves",
      "That's all ten tricks, and 68 bugs to find",
      "On a phone held sideways, the words stay out of the way of the tricks",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-12-26",
    title: "Way more bugs!",
    highlights: [
      "Two new places: the Muddy Backyard and the Red Desert, full of new bugs",
      "New sneaky ones in the meadow and the jungle: a caterpillar like a twig, a bug like a thorn, a living leaf and a butterfly like a dead leaf",
      "Bug Tricks: new ways to catch bugs that nothing else will find. Shake the Tree and catch who falls in your umbrella! Do the Worm Dance and see who pops up!",
      "More tricks: dip your net in the pond, hang up a sheet and wait for moths, talk to fireflies with a flashlight, and spot the leaf that's alive",
      "Rare colours, all of them real! Learn a bug's three secrets, and one day a pink grasshopper or a white butterfly may turn up",
      "Slow bug races! Pick a bug, cheer it on, and watch out for naps. There's a ribbon for everybody",
      "Dress-up: put a hat on any bug you've met, and take its photo",
      "More tricks are on the way",
    ],
  },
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
