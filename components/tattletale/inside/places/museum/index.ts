import { BONES } from "@/lib/tattletale/voice/bones";
import type { Told } from "@/lib/tattletale/inside/places/museum/sneak";
import { makeLook, type RealLook } from "../../../rooms/real/look";
import type { PlaceLook } from "../types";
import { Bones } from "./bones";
import { MuseumExtras } from "./extras";
import MuseumHide from "./MuseumHide";
import { BoneWatch } from "./BoneWatch";
import { MUSEUM } from "./recipe";
import { PATTER, PAW, SCOOP, SNIFF } from "./sounds";

/** The museum at night, and Bones in it. */
export const MUSEUM_LOOK: PlaceLook = {
  look: makeLook(MUSEUM),
  seeker: (look, _tall, shade) => new Bones(look as unknown as RealLook, shade),
  extras: (look) => new MuseumExtras(look as unknown as RealLook),
  sounds: {
    // He can't talk: he is a dog, more or less.
    says: {},
    isCounting: false,
    noises: {
      step: PAW,
      count: "tick",
      poke: SNIFF,
      found: SCOOP,
      heard: PATTER,
    },
  },
  Hide: MuseumHide,
  Over: BoneWatch,
  // He has his bone back either way; only, who was it?
  tale: ({ extra }) =>
    (extra as Told | undefined)?.isHome
      ? { title: BONES["bones-back"][0], photo: "This one!", say: "bones-back" }
      : null,
};
