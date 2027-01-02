/**
 * What the games console says about each game, by its id in GAMES. No counts ("26 bugs"): the next release makes them wrong, and
 * lib/games-console/__tests__/upToDate.test.ts fails on one.
 */
export interface GameCard {
  description: string;
}

export const GAME_CARDS: Readonly<Record<string, GameCard>> = {
  tattletale: {
    description:
      "Hide and seek in a house that tells on you, on a boat that rolls, in an armory where one of the suits of armor walks, or in a museum at night with a dinosaur who only sees what moves. Turn into a lamp, a teapot or a cello and find the place where nobody would look twice: Gran used to be a detective, and she knows where everything belongs. Or go and look for whoever is hiding, or play with a friend on another iPad.",
  },
  floodgate: {
    description:
      "Build walls and ditches with your finger, pull the lever and watch a real river come down on a little town. Somebody got wet? Rewind and try again. Then the town grows, and the next flood is bigger.",
  },
  "tides-out": {
    description:
      "Pull the ocean's plug, watch the sea drain away, then drive anywhere across the bottom of it: silly cars, loops, cannons, bowling, mystery boxes and plenty of secrets.",
  },
  "bug-safari": {
    description:
      "Find real bugs in 3D, hold a finger on one to catch it gently, look at it up close, hear its secrets and let it go. Made for my youngest.",
  },
  wingworks: {
    description:
      "Build your own plane from snap-together parts: wings, propellers, jets, floats, even rocket boosters. Then take it out of the hangar and fly it yourself around the islands.",
  },
  hardpoint: {
    description:
      "A mech card battler. Build your own deck, deploy cloaked mechs lane by lane and climb a ranked ladder against computer commanders who remember you.",
  },
  shipwreck: {
    description:
      "A realistic sinking-ship simulator. Watch the Titanic's last night unfold, or open the hull yourself and see if she stays afloat.",
  },
  "planet-smasher": {
    description:
      "Smash planets with asteroids and more, and watch the people on them scatter. Silly, and in 3D.",
  },
  "ship-builder": {
    description:
      "Build your own Titanic-era ocean liner from snap-together parts, then check whether there are enough lifeboats.",
  },
  "plane-builder": {
    description:
      "Launch a plane from a slingshot, earn coins, upgrade it and fly all the way to the finish line.",
  },
};
