import type { HouseId } from "../types";

/**
 * What is said aboard the boat and nowhere else, sorted as script.ts sorts it.
 * The rules of script.ts hold here too.
 */
export const ABOARD = {
  gran: {
    "clue-feet": ["Curtains don't have feet.", "I see toes."],
    /** Something slid, or was moved: she can't tell. */
    sea: ["Did that move, or was it the sea?", "Only the sea. I think."],
    whee: ["Wheee!", "Look out below!"],
    "use-roll": ["Round and round. Still good."],
    "use-coil": ["Nice and neat."],
    "use-try": ["Aye aye, Captain Gran."],
    "use-feed": ["One fish for you.", "You're not very hungry today."],
    "use-peer": ["I see the sea."],
    "use-squeeze": ["I only know one song."],
  },
  house: {
    "told-feet": ["The boat rolled, the curtain swung, and she saw your feet."],
    "lied-feet": ["She saw feet. By then you were gone."],
    "tell-sea": ["You moved when the sea did. She blamed the sea."],
    "used-roll": ["She rolled you like a wheel."],
    "used-coil": ["She tidied you up."],
    "used-try": ["She wore you on her head."],
    "used-feed": ["She fed you a fish. You didn't even make a face."],
    "used-peer": ["She looked right through you."],
    "used-squeeze": ["She played you. You're a bit out of tune."],
    "what-lifebelt": ["A life ring. Not too giggly."],
    "what-lantern": ["A lantern. It's always lit. Small and giggly."],
    "what-rope": ["Some rope. Small and giggly."],
    "what-deckchair": ["A deck chair. Big and steady."],
    "what-hat": ["The captain's hat, on its stand. Small and giggly."],
    "what-pelican": ["A pelican. It stands very still. Not too giggly."],
    "what-spyglass": ["The telescope. Big and steady."],
    "what-accordion": ["The accordion. Small and giggly."],
    "what-spot-bunk": ["A bunk. You could hide under it."],
    "what-spot-counter": ["The snack counter. You could hide behind it."],
    "what-spot-sail": ["A sail, hung up to dry. You could hide behind it."],
    "what-spot-flags": ["Lots of flags. You could hide behind them."],
    "what-water": ["A puddle. Run through it, and your feet leave prints."],
    "what-bell": [
      "The ship's bell. That's home. When it lights up, run to it.",
    ],
    "what-foresteps": ["The front stairs. One of them creaks."],
    "what-panel": ["A loose panel. There's a breeze coming from behind it."],
    "how-bell": ["The bell is lit. Tap it to run home, or stay hidden."],
    "how-sea": [
      "The boat rolls, and loose things slide. Stay by a wall, and you won't.",
    ],
    "boat-1": ["Tonight, the boat rolls. Loose things slide."],
    "boat-3": ["Tonight, curtains swing when the boat rolls. Watch your feet."],
    "boat-5": ["Tonight, she takes the slide, too."],
    "boat-6": ["Tonight, a rough sea, and all of it."],
  },
} as const;

/** What each house is called, and the words that are its own. */
export const HOUSE_WORDS = {
  gran: {
    name: "Gran's house",
    /** Snow on the title's letters. */
    isSnowy: true,
    tells: "The house tells",
    seen: "Gran's house, cut open at the side",
    nights: ["night-1", "night-2", "night-3", "night-4", "night-5", "night-6"],
    home: "what-home",
    runHome: "how-clock",
    creaky: "what-creaky",
    secret: "what-draught",
    secretNote: "There's a way behind the bookcase!",
  },
  boat: {
    name: "Gran's boat",
    isSnowy: false,
    tells: "The boat tells",
    seen: "Gran's boat, cut open at the side",
    nights: ["boat-1", "night-2", "boat-3", "night-4", "boat-5", "boat-6"],
    home: "what-bell",
    runHome: "how-bell",
    creaky: "what-foresteps",
    secret: "what-panel",
    secretNote: "There's a way behind the loose panel!",
  },
} as const satisfies Record<HouseId, object>;

/** What is new on that night, in that house. */
export const nightCue = (house: HouseId, n: number) =>
  HOUSE_WORDS[house].nights[n - 1] ?? HOUSE_WORDS[house].nights[0];
