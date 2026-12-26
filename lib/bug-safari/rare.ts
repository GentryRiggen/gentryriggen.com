/**
 * Rare colours, all of them real. One may turn up in place of the usual bug
 * once all three of its secrets are known, so there is always a reason to
 * look again. Texts are read aloud: at most 120 characters, and true.
 */
import type { BugId } from "./bugs";

export const RARE_IDS = [
  "grasshopper",
  "monarch",
  "ladybug",
  "mantis",
  "pillbug",
  "hercules",
  "orchidmantis",
] as const;
export type RareId = (typeof RARE_IDS)[number];

export interface Rare {
  name: string;
  text: string;
}

export const RARES: Readonly<Record<RareId, Rare>> = {
  grasshopper: {
    name: "Pink Grasshopper",
    text: "Yes, really pink! A few grasshoppers are born this way. Most people never see one in their whole life.",
  },
  monarch: {
    name: "White Monarch",
    text: "White where the others are orange! They're very rare. Hawaii is the best place to look for one.",
  },
  ladybug: {
    name: "Black Ladybug",
    text: "Some kinds of ladybug can be black with red spots. They're still ladybugs, just dressed the other way round!",
  },
  mantis: {
    name: "Brown Mantis",
    text: "The same kind of mantis can be green or brown. A brown one hides best in dry grass.",
  },
  pillbug: {
    name: "Orange Roly-Poly",
    text: "A few roly-polies are orange instead of grey. Some people keep them as tiny pets!",
  },
  hercules: {
    name: "Black Hercules Beetle",
    text: "His back changes colour with the weather! When the air is wet, he turns from yellow-green to black.",
  },
  orchidmantis: {
    name: "White Orchid Mantis",
    text: "Orchid mantises can be pink or white, and they can slowly change from one to the other.",
  },
};

export const isRareId = (id: BugId): id is RareId =>
  (RARE_IDS as readonly BugId[]).includes(id);

/** How often one comes, once all three secrets are known. */
export const RARE_CHANCE = 0.22;
