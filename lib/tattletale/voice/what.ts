import type { KindId, SpotKind } from "../types";

/**
 * What a thing is, for somebody looking round: what it is called, and
 * whether it is easy to giggle in. How many there are is for them to count. The first sentence is
 * its name.
 */
const THINGS: Record<`what-${KindId}`, readonly string[]> = {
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

const SPOTS: Record<`what-spot-${SpotKind}`, readonly string[]> = {
  "what-spot-curtain": [
    "The curtain. You can hide behind it. She often looks.",
  ],
  "what-spot-bed": ["A bed. You can hide in it. She often looks."],
  "what-spot-sofa": ["The sofa. You can hide behind it. She often looks."],
  "what-spot-coats": ["The coats. You can hide in them. She often looks."],
  "what-spot-understairs": [
    "Under the stairs. You can hide there. She often looks.",
  ],
  "what-spot-bath": [
    "The shower curtain. You can hide behind it. She often looks.",
  ],
  "what-spot-screen": ["The screen. You can hide behind it. She often looks."],
};

export const WHAT = {
  ...THINGS,
  ...SPOTS,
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
