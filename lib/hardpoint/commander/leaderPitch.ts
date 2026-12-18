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
    pitch: "We keep the water running. We also set the curfew.",
    recruit: "You have earned a place at my table.",
    join: "Join the Legion",
  },
  rattlers: {
    pitch: "We split everything we haul home. You want a share?",
    recruit: "You keep coming back. There's room on the truck.",
    join: "Ride with the Rattlers",
  },
  quiet: {
    pitch: "We keep the city dark. People sleep here. Sorry.",
    recruit: "I kept a chair for you. I hoped you'd come.",
    join: "Join the Quiet",
  },
  overwatch: {
    pitch: "We saw three raids coming. Ask what the pictures cost.",
    recruit: "Denise put you down for a key. I agreed.",
    join: "Report to Overwatch",
  },
};
