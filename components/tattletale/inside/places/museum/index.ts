import { makeLook, type RealLook } from "../../../rooms/real/look";
import type { PlaceLook } from "../types";
import { Bones } from "./bones";
import { MuseumExtras } from "./extras";
import MuseumHide from "./MuseumHide";
import { MUSEUM } from "./recipe";
import { PAW, SCOOP, SNIFF } from "./sounds";

/** The museum at night, and Bones in it. */
export const MUSEUM_LOOK: PlaceLook = {
  look: makeLook(MUSEUM),
  seeker: (look, _tall, shade) => new Bones(look as unknown as RealLook, shade),
  extras: (look) => new MuseumExtras(look as unknown as RealLook),
  sounds: {
    // He can't talk: he is a dog, more or less.
    says: {},
    isCounting: false,
    noises: { step: PAW, count: "tick", poke: SNIFF, found: SCOOP },
  },
  Hide: MuseumHide,
};
