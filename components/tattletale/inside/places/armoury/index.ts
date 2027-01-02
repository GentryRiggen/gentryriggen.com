import { makeLook } from "../../../rooms/real/look";
import type { PlaceLook } from "../types";
import { SirClank } from "./clank";
import Overheard from "./Overheard";
import { ARMOURY_RECIPE } from "./recipe";
import { COME, COUNT, FOUND, HEM, OH, STEP, TAP } from "./sounds";

/** The armoury, and nobody at all in a suit of armour. */
export const ARMOURY_LOOK: PlaceLook = {
  look: makeLook(ARMOURY_RECIPE),
  seeker: (look, tall, shade) => new SirClank(look, tall, shade),
  sounds: {
    // He never says a word. There is nobody in there to say one.
    says: {
      hide: "clank-hide",
      seek: "clank-seek",
      come: "clank-come",
      heard: "clank-heard",
      wrong: "clank-wrong",
      won: "clank-found",
      lost: "clank-lost",
      fine: "clank-fine",
    },
    isCounting: false,
    noises: {
      step: STEP,
      count: COUNT,
      poke: TAP,
      come: COME,
      call: HEM,
      stare: HEM,
      heard: HEM,
      wrong: OH,
      found: FOUND,
      won: COME,
      lost: OH,
    },
  },
  Over: Overheard,
};
