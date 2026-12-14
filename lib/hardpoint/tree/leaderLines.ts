/**
 * What each leader says over their faction's tree (0.17.0), in their own
 * voice: before you have the Workshop, and after. Facts and flavour,
 * never a hint at what to buy. Pure data.
 */

import type { FactionId } from "../battle/types";

export interface TreeLines {
  /** No Workshop yet. */
  closed: string;
  /** The Workshop is yours. */
  open: string;
}

export const TREE_LINES: Readonly<Record<FactionId, TreeLines>> = {
  brass: {
    closed: "Scrap? How common. Still, the Legion's tailors accept it.",
    open: "Do choose something tasteful. The Legion has standards.",
  },
  rattlers: {
    closed: "Bring me junk, I bolt it on. That's the WHOLE business plan!",
    open: "Paint it loud, bolt it tight, then go break something!",
  },
  quiet: {
    closed: "There's a little workshop at the back. Mind the dark. Sorry.",
    open: "Take whatever you need. I'll just be over here. Quietly.",
  },
  overwatch: {
    closed: "Every bolt in here is catalogued. Yours will be too.",
    open: "Your purchases have been noted. All of them. Carry on.",
  },
};
