/** What the homepage gallery shows for each game, by its id in GAMES. */
export interface GameCard {
  image: string;
  description: string;
}

export const GAME_CARDS: Readonly<Record<string, GameCard>> = {
  floodgate: {
    image: "/home/games/floodgate.jpg",
    description:
      "Dig a valley with your finger, open the gate and lead a real river to the mill. Build dams, blow them up, float a piano, and see how many floods your dam can hold.",
  },
  "tides-out": {
    image: "/home/games/tides-out.jpg",
    description:
      "Pull the ocean's plug, watch the sea drain away, then drive anywhere across the bottom of it: twenty silly cars, loops, cannons, bowling, mystery boxes and twenty secrets.",
  },
  "bug-safari": {
    image: "/home/games/bug-safari.jpg",
    description:
      "Find 26 real bugs in 3D, hold a finger on one to catch it gently, look at it up close, hear its secrets and let it go. Made for my youngest.",
  },
  wingworks: {
    image: "/home/games/wingworks.jpg",
    description:
      "Build your own plane from snap-together parts: wings, propellers, jets, floats, even rocket boosters. Then take it out of the hangar and fly it yourself around the islands.",
  },
  hardpoint: {
    image: "/home/games/hardpoint-4.jpg",
    description:
      "A mech card battler. Build your own deck, deploy cloaked mechs across three lanes and climb a ranked ladder against ten computer commanders.",
  },
  shipwreck: {
    image: "/home/games/shipwreck.jpg",
    description:
      "A realistic sinking-ship simulator. Watch the Titanic's last night unfold, or open the hull yourself and see if she stays afloat.",
  },
  "planet-smasher": {
    image: "/home/games/planet-smasher.jpg",
    description:
      "Smash planets with asteroids and more, and watch the people on them scatter. Silly, and in 3D.",
  },
  "ship-builder": {
    image: "/home/games/ship-builder.jpg",
    description:
      "Build your own Titanic-era ocean liner from snap-together parts, then check whether there are enough lifeboats.",
  },
  "plane-builder": {
    image: "/home/games/plane-builder.jpg",
    description:
      "Launch a plane from a slingshot, earn coins, upgrade it and fly all the way to the finish line.",
  },
};

/** The games that get a big card, in order. The rest get a text link. */
export const FEATURED_GAME_IDS: readonly string[] = [
  "wingworks",
  "shipwreck",
  "ship-builder",
  "hardpoint",
];
