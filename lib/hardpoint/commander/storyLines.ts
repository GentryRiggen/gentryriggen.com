/**
 * Who flew your Walker before you (0.45.0), as the commanders tell it: a
 * line at a time, on their entrance, in place of their usual opener. The
 * other half of the story is in your Walker's rebuild scenes
 * (`REBUILT_COPY` in ../walker/stages.ts), which end it at Warlord.
 *
 * The whole of it, for whoever writes the next line: in the last war the
 * pilot was ordered forward over a village. She laid the Walker down on top
 * of it instead and let the guns hit its back. Thirty-one people and a dog
 * were underneath, two of them children who grew up to be Wren and Rattle.
 * She climbed out, walked it home in the dark and took it down into the old
 * salt workings under her farm; the next night the Stall killed every
 * Walker standing. She sealed the shaft and farmed that field for twenty
 * years, mowing round the vent, until a storm dropped it in and you climbed
 * down (0.69.0, ../walker/origin.ts). The four you fight on the way up know
 * bits of it; the leaders were there.
 *
 * The rules of ./commanderLines.ts hold: 4 to 12 words, at most 60
 * characters, never a hint at a move. Never name the player, or say "he" or
 * "she" of them.
 */

import { WALKER_STAGES, type WalkerStageId } from "../walker/stages";
import type { CommanderId } from "./commanders";

export interface Recognised {
  /** How far your Walker is rebuilt before they say it. */
  from: WalkerStageId;
  line: string;
}

/**
 * The commanders who know your Walker. All are on the ranked ladder, so any
 * faction's pilot hears them; the leaders wait until Captain, where they
 * take over from their lieutenants and the list of names has been found.
 */
export const RECOGNISED: Readonly<Partial<Record<CommanderId, Recognised>>> = {
  brix: {
    from: "standing",
    line: "I offered good money for that one. The farmer said no.",
  },
  harrow: {
    from: "standing",
    line: "I tracked it all winter. The trail ends in wheat.",
  },
  rook: {
    from: "standing",
    line: "Its last pilot has a trial pending. I keep losing the form.",
  },
  vane: {
    from: "armed",
    line: "My guns made those dents. I'd give the order again.",
  },
  wren: {
    from: "armed",
    line: "I was seven. It was so quiet underneath. Sorry. Hello.",
  },
  rattle: {
    from: "armed",
    line: "Thirty-one names and a dog. The dog was mine.",
  },
  pell: {
    from: "armed",
    line: "She climbed out and waved. How did she see the camera?",
  },
  ratchet: {
    from: "standing",
    line: "I raced past that farm a hundred times. Never looked down.",
  },
  gristle: {
    from: "armed",
    line: "It came down on Rattle's village and held. Rare, that.",
  },
  teller: {
    from: "standing",
    line: "Its pilot rang the show once. Asked for something slow.",
  },
  hollis: {
    from: "armed",
    line: "I have its last pilot on tape. No, I won't play it.",
  },
  // Odell writes to every pilot of his who didn't come back. Hers never
  // came back, and nobody ever said she died.
  odell: {
    from: "standing",
    line: "I never wrote its pilot a letter. Nobody confirmed a death.",
  },
  // The drones see more than he is shown: one of them always circled the
  // vent in the farmer's field.
  imre: {
    from: "standing",
    line: "Sixty-One always circled one farm vent. Now I know why.",
  },
};

/** They tell you again after this many more fights. */
const EVERY = 4;

interface Meeting {
  /** How far your Walker is rebuilt. */
  stage: WalkerStageId;
  /** How many times you have fought them, drills aside. */
  fights: number;
}

/**
 * What `id` says about your Walker as they arrive, or null for their usual
 * opener: the first time you meet them and every fourth fight after.
 */
export function storyLine(
  id: CommanderId,
  { stage, fights }: Meeting
): string | null {
  const known = RECOGNISED[id];
  if (!known || fights % EVERY !== 0) return null;
  return WALKER_STAGES.indexOf(stage) >= WALKER_STAGES.indexOf(known.from)
    ? known.line
    : null;
}
