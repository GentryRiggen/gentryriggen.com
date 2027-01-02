import { REAL_LOOK } from "../../../rooms/real/look";
import type { PlaceLook } from "../types";
import { Figure } from "./figure";

/** Gran's real living room, and Gran in it. */
export const GRAN_LOOK: PlaceLook = {
  look: REAL_LOOK,
  seeker: (look, tall, shade) => new Figure(look, tall, shade),
  sounds: {
    says: {
      come: "ready",
      call: "call",
      stare: "lean",
      heard: "clue-noise",
      wrong: "oops",
      found: "gasp",
      won: "caught",
      lost: "kettle",
      poor: "gasp",
      fine: "secret",
    },
    isCounting: true,
    noises: {
      step: "slipper",
      count: "tap",
      poke: "poke",
      stare: "hm",
      found: "gasp",
      lost: "kettle",
    },
  },
};
