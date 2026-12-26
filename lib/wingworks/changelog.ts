/**
 * What changed in each Wingworks release, newest first. Shown on the Versions
 * page.
 *
 * Every bump of WINGWORKS_VERSION needs a new entry at the top (a test
 * enforces it), in plain words a young pilot or their parent would follow.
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
    version: "0.6.0",
    date: "2026-12-26",
    title: "One menu",
    highlights: [
      "The button with three lines at the top right opens the menu: sound, what's new, and all the other games",
      "Every game on the site has the same menu now, each in its own colours",
    ],
  },
  {
    version: "0.5.0",
    date: "2026-12-25",
    title: "Every part, right away",
    highlights: [
      "Every part is open from the start: the jet, the delta wing, the balloon and all the rest. Build whatever you like, no stars needed",
      "Stars are still there to collect, and they open more deliveries. Every star you have is kept",
      "The sparks play smoothly again when a part clicks on",
    ],
  },
  {
    version: "0.4.0",
    date: "2026-12-21",
    title: "Deliveries",
    highlights: [
      "Three new islands to fly to: Palm Key, Orchard Isle and Ridge Island, each with its own airport",
      "Deliveries: carry crates, apples, tools, mail and glass between the islands, and earn up to three stars on each job",
      "Land gently with glass, or it breaks. Lose a cargo box on the way and the cargo is lost",
      "Stars open new parts. Locked parts show how many stars they need, and parts you already used stay yours",
      "Find the shipwreck, the windmill, the waterfall and the lighthouse, and land on each new island, for more stars",
      "Land at any airport to fill your tanks and take off again",
      "The map shows every island, and lights guide you in to the airport you're delivering to",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-12-21",
    title: "Golden hour",
    highlights: [
      "The whole island now flies at golden hour: a low warm sun, a gold sky, soft haze and sunbeams through the clouds",
      "Glowing turquoise water by the beaches, a deep teal sea, white foam on the sand and a sparkling path toward the sun",
      "Sunlit green hills, sandy beaches and rocky points with big boulders round the lighthouse, and more palm trees",
      "Big soft clouds lit gold by the sun",
      "The hangar is warm and sunny, with sunbeams and dust in the air and the island outside its open doors",
      "Engines and pods now sit at the front edge of a wing (a big move on a delta wing, a small one on the others), and pods under a wing hang below it",
      "Flying draws your plane faster, so the new look stays smooth",
    ],
  },
  {
    version: "0.2.0",
    date: "2026-12-20",
    title: "Cool parts",
    highlights: [
      "17 new parts: a jet, twin propellers, delta and biplane wings, a big cockpit, a long body, big wheels, skids and more",
      "Clever parts with their own buttons: a balloon that lifts you with no speed, rocket boosters that burn out and drop off, and a parachute for a slow, safe landing anywhere",
      "Floats let your plane land on the sea and take off again",
      "Tails matter now: a plane without a tail fin wobbles, and one with a tail flies steady",
      "A plane that can't lift off says so in a few seconds",
      "Only a real hit on the sea crashes; a wing tip brushing the water is fine",
      "On a phone the parts tray scrolls and the bin no longer covers it",
      "Parts can be picked and placed with the keyboard",
      "If your planes can't be saved, a small sign tells you",
    ],
  },
  {
    version: "0.1.1",
    date: "2026-12-20",
    title: "Propellers point the right way",
    highlights: [
      "Propellers on the wings now point forward and pull the plane along",
      "A propeller on the tail pushes the plane forward. Tap it, then Rotate, to turn it round",
      "Wheels, tanks and cargo boxes stay the right way up wherever you put them",
      "Wings and tail pieces only go where they can lie flat",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-12-20",
    title: "First flight",
    highlights: [
      "Build a plane from parts: wings, engines, tail and more",
      "See why it flies, or why it does not, before you take off",
      "Fly around the home island",
      "Crashes send parts flying, and your plane is never lost",
    ],
  },
];
