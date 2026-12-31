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
    version: "2.3.0",
    date: "2026-12-30",
    title: "Shiny",
    highlights: [
      "The whole sea bed looks new: a real sun with real shadows, big clouds, rippled sand, and rock in layers",
      "Cars shine. Chrome is proper chrome now, paint has a gloss on it, and headlights are glass",
      "Tide pools you can see into, and a sea that glitters when it comes back",
      "Turbo fire burns blue, then orange, and your tyres leave real tracks",
      "Steering is easier: put your thumb down anywhere on the left. A little push turns a little, a big push turns a lot",
      "The turbo button has a ring that shows how much is left. In the air it says FLIP!",
      "A little round map in the corner shows where you are. Tap it for the big one",
      "The camera sits lower and looks round the bend with you",
      "Got a game controller? Plug it in and drive",
    ],
  },
  {
    version: "2.2.0",
    date: "2026-12-30",
    title: "What Is Your Car?",
    highlights: [
      "Purple boxes! Drive into one and your car isn't a car any more. It might have legs. It might be a snail. It might be carried off by gnomes",
      "Ten wonky cars: Leg day, S-car-go, Car-ry on, Sticky, Car-rot, Have a ball, Looooong, Car-pet, Hiccups and Boing. TURBO does something different in every one",
      "Like one? There's a Silly tab in the garage, and there it stays on for as long as you want",
      "Things just happen now. A cow stops the traffic. A sofa goes for a drive. Somebody small may have his eye on your wheels",
    ],
  },
  {
    version: "2.1.0",
    date: "2026-12-30",
    title: "Who Said That?",
    highlights: [
      "Somebody is riding along with you! She has a real voice now, and something to say about everything. Try hitting a cow. Or a toilet. Or nothing at all for a while",
      "She worries about the gnomes. You'll see",
      "Steering is calmer: the car darts about less and holds on better",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-12-30",
    title: "The Whole Sea Bed",
    highlights: [
      "Pull the plug and drive anywhere! All the seas are one giant world now, with no gates and nothing locked",
      "New place: the Stunt Park, with loops, corkscrews, cannons that shoot you across the map, and the biggest ramps on the sea bed",
      "Twenty cars, from a monster truck to a T. rex, a hot dog, a flying saucer and a toilet. All of them are yours from the start",
      "A new garage: 24 paints, flames and zebra stripes, chrome and rainbow, donut wheels, drills, jets, eight drivers, and any size from tiny to giant. Tap Mix! for a surprise",
      "Things to smash: bowling, dominoes, football, towers of crates, and a lot of gnomes",
      "Mystery boxes. Drive into one and see. It might rain cows",
      "Trampolines, hoops in the sky, a slide down a volcano, and other drivers out for a spin. Honk at them!",
      "A map: tap a place and you're there",
      "The thirty jobs are all still here, on the boards and in the map. Your stars, pearls and lost things are safe",
    ],
  },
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
