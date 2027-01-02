import type { KindId, SpotKind } from "../types";
import type { ABOARD } from "./aboard";

/** Said in aboard.ts. */
type There = keyof typeof ABOARD.house;

/**
 * What a thing is, for somebody looking round: what it is called, and
 * whether it is easy to giggle in. How many there are is for them to count. The first sentence is
 * its name.
 */
const THINGS: Record<Exclude<`what-${KindId}`, There>, readonly string[]> = {
  "what-chair": ["A chair. Not too giggly."],
  "what-lamp": ["A lamp. It's always lit. Big and steady."],
  "what-teapot": ["The teapot. Small and giggly."],
  "what-umbrellas": ["The umbrella stand. Not too giggly."],
  "what-plant": ["A plant. Not too giggly."],
  "what-teddy": ["The big bear. Not too giggly."],
  "what-stool": ["The stool. Not too giggly."],
  "what-bin": ["The bin. Small and giggly."],
  "what-clock": ["The little clock. Small and giggly."],
  "what-books": ["Some books. Small and giggly."],
  "what-duck": ["The duck. Small and giggly."],
  "what-cushion": ["The cushion. Small and giggly."],
  "what-vase": ["The vase. Small and giggly."],
  "what-boots": ["Gran's boots. Small and giggly."],
  "what-pumpkin": ["The pumpkin. Not too giggly."],
  "what-cello": ["The cello. Big and steady."],
  "what-hatstand": ["The hat stand. Big and steady."],
  "what-globe": ["The globe. Not too giggly."],
  "what-can": ["The watering can. Small and giggly."],
  "what-dummy": ["The dress dummy. Big and steady."],
  "what-horse": ["The rocking horse. Big and steady."],
  "what-gramophone": ["The gramophone. Not too giggly."],
  "what-wool": ["The wool. Small and giggly."],
  "what-broom": ["The broom. Big and steady."],
};

const SPOTS: Record<
  Exclude<`what-spot-${SpotKind}`, There>,
  readonly string[]
> = {
  "what-spot-curtain": ["The curtain. You could hide behind it."],
  "what-spot-sofa": ["The sofa. You could hide behind it."],
  "what-spot-coats": ["The coats. You could hide in them."],
  "what-spot-understairs": ["Under the stairs. You could hide there."],
  "what-spot-bath": ["The shower curtain. You could hide behind it."],
  "what-spot-screen": ["The screen. You could hide behind it."],
  "what-spot-sacks": ["Sacks of flour. You could hide behind them."],
  "what-spot-armchair": ["The armchair. You could hide behind it."],
  "what-spot-den": ["A den, out of a blanket. You could hide in it."],
  "what-spot-theatre": ["A puppet theatre. You could hide behind it."],
  "what-spot-table": ["A table. You could hide under it."],
};

export const WHAT = {
  ...THINGS,
  ...SPOTS,
  "what-me": ["Only you. Behind something, and ever so quiet."],
  "what-you": ["That's you. Gran hasn't seen you. Not yet."],
  "what-gran": ["Gran. She counts, and then she looks for you."],
  "what-dog": ["Biscuit. He wags his tail at you, whatever you are."],
  "what-ball": ["Biscuit's ball. He would rather have that than you."],
  "what-toy": ["A squeaky mouse. Squeak it, and Gran comes to look."],
  "what-mud": ["Mud. Run through it, and your feet leave prints."],
  "what-flour": ["Flour. Run through it, and your feet leave prints."],
  "what-home": ["The tall clock. That's home. When it lights up, run to it."],
  "what-stairs": ["The stairs. Tap them, and up you go."],
  "what-creaky": ["The back stairs. One of them creaks."],
  "what-slide": ["The slide. Very quick, and very loud."],
  "what-draught": ["The bookcase. There's a draught coming from behind it."],
} as const;
