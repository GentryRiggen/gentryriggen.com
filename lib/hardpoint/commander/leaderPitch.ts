/**
 * What the four leaders say off the battlefield (0.15.0): their pitch on
 * the faction pick, and the line they recruit you with when their faction
 * unlocks, each in their own voice (Vane arrogant, Rattle a show-off, Wren
 * humble, Pell paranoid). Pure data.
 */

import type { FactionId } from "../battle/types";

export interface LeaderPitch {
  /** On the faction pick: why you should join. */
  pitch: string;
  /** When their faction unlocks: they recruit you. */
  recruit: string;
  /** The recruit scene's button. */
  join: string;
}

export const LEADER_PITCH: Readonly<Record<FactionId, LeaderPitch>> = {
  brass: {
    pitch:
      "The Legion has never retreated. We simply advance in other directions.",
    recruit: "Clearly you've noticed we're better. Sensible.",
    join: "Join the Legion",
  },
  rattlers: {
    pitch: "Cheap mechs, loud guns, zero patience. You in or what?",
    recruit: "You got flattened by us SO hard. Respect. Get in!",
    join: "Ride with the Rattlers",
  },
  quiet: {
    pitch: "We're hardly here at all. Sorry. That's rather the point.",
    recruit: "Oh, hello. Sorry. We'd be glad to have you, if you like.",
    join: "Join the Quiet",
  },
  overwatch: {
    pitch: "Join us and you will never be surprised again. Ever.",
    recruit: "I've had a file on you for weeks. Welcome aboard.",
    join: "Report to Overwatch",
  },
};
