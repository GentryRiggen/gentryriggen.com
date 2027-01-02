/**
 * What the house says while iPads find each other (components/tattletale/net).
 * The youngest who plays can't read yet, so all of it is said as well as
 * written. The rules of script.ts hold here too, and nobody is ever to blame.
 */
export const TOGETHER_WORDS = {
  "net-front": ["Two can play! One makes a game, and the other one finds it."],
  "net-making": ["Hang on. Here comes a number."],
  "net-number": ["Tap Find a game on the other iPad, and type this number."],
  "net-new": ["Here's a new number. The old one is all used up."],
  "net-type": ["Type the number from the other iPad."],
  "net-looking": ["Looking for them."],
  "net-came": ["Somebody's here! Tap a hat to pick who looks."],
  "net-in": ["You're in! Red hat starts the game."],
  "net-loading": ["Getting the room ready."],
  "net-look": ["Eyes shut! They are hiding, and then you look."],
  "net-hide": ["Quick! Find a good place to hide."],
  "net-wait": ["Somebody's missing. Let's wait for them."],
  "net-back": ["Finding the way back."],
  "net-left": ["Somebody went home."],
  // It may be a wrong number, or one from before they started: nobody can tell.
  "net-nobody": [
    "Nobody is there. Try the number again, or ask for a new one.",
  ],
  "net-silent": [
    "They didn't answer. Look if the other iPad is awake, and try again.",
  ],
  "net-shut": ["Our side isn't working just now. Try again in a little bit."],
  "net-offline": ["No internet just now. Try again in a little bit."],
  "net-blocked": ["These two can't reach each other. Try the same Wi-Fi."],
  "net-old": [
    "One of you has an older game. Close it, open it again, and try once more.",
  ],
  "net-full": ["They have started already. Ask for a new number."],
  "net-cannot": ["This one can't play together. Try another iPad."],
  "net-slept": ["Nobody came, so that number went to bed. Make a new one."],
  "net-bye": ["Red hat went home. That was fun!"],
  "net-lost": ["Red hat got lost on the way. Make a new game?"],
} as const;
