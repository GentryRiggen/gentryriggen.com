import type { Why } from "../types";

/**
 * The one line under the photo, when a round is over: what was good about
 * your place, or gave it away; or, with nothing to say of the place, how it
 * went. Short: the photo says the rest. The rules of script.ts hold here too.
 */
export const WHYS = {
  "why-kin": ["You looked just like the others!"],
  "why-friends": ["You stood with its friends!"],
  "why-color": ["The very same color. Clever!"],
  "why-size": ["Just the right size!"],
  "why-company": ["Close to the other things. Clever!"],
  "why-crowd": ["So many things around you!"],
  "why-table": ["Up on the table. Just right!"],
  "why-by": ["Tucked in beside something big!"],
  "why-wall": ["Right up against the wall!"],
  "why-cover": ["Only a bit of you showed!"],
  "why-dim": ["It was nice and dark there!"],
  "why-wrong": ["It doesn't live in that room."],
  "why-way": ["You were right in the way."],
  "why-floor": ["It belongs up on a table."],
  "why-alone": ["You were all by yourself."],
  "why-gap": ["A little too far from the rest."],
  "why-edge": ["You were hanging off the edge."],
  "why-squash": ["You were stuck inside something."],
  "why-lamp": ["You were right under the lamp."],
  "why-first": ["You were the first thing she saw."],
  "end-luck": ["Good spot. Bad luck!"],
  "end-caught": ["She found you!"],
  "end-away": ["You got away!"],
  "end-never": ["She never found you!"],
  "end-home": ["Home free!"],
} as const satisfies Record<
  `why-${Why["is"]}` | `end-${string}`,
  readonly string[]
>;
