/**
 * What the commanders say about your last fight (0.27.0). Pure data, picked
 * and filled in by ./rivals.ts. The rules of ./commanderLines.ts hold with
 * the longest card name in: 4 to 12 words, at most 60 characters, never a
 * hint at the player's move.
 *
 * Blanks: {card} "Militia", {a card} "a Militia", {rounds} and {streak} as
 * words. One that opens a sentence gets its capital by itself.
 */

import type { CommanderId } from "./commanders";

/** "Won" and "lost" are the commander's side of it. */
export type RivalTopic =
  | "lostByCard"
  | "wonByCard"
  | "lost"
  | "won"
  | "lostByEmptyDeck"
  | "wonByEmptyDeck"
  | "lostByOverdrive"
  | "wonByOverdrive"
  /** You gave up. */
  | "gaveUp"
  /** Three or more in a row. */
  | "lostStreak"
  | "wonStreak"
  /** A long chain you once made against them (0.60.0). */
  | "bigChain"
  /** In battle: the card that beat them is back, face-up. */
  | "again";

export const RIVAL_VOICES: Readonly<
  Record<CommanderId, Readonly<Record<RivalTopic, readonly string[]>>>
> = {
  brix: {
    lostByCard: [
      "{a card}! You scrapped me with {a card}!",
      "That {card} of yours owes me a Walker.",
      "I kept the dent from your {card}. It's personal.",
    ],
    wonByCard: [
      "My {card} says hi. It's still got your paint on.",
      "Back again? {a card} flattened you last time.",
      "I named that {card} after you. Splat.",
    ],
    lost: [
      "Last time doesn't count. My crusher was jammed.",
      "{rounds} rounds and one lucky bolt. That's all that was.",
    ],
    won: [
      "I've still got your bumper on my wall.",
      "{rounds} rounds, then crunch. Best day all week.",
    ],
    lostByEmptyDeck: ["I ran out of junk. Me! Out of junk!"],
    wonByEmptyDeck: ["You ran out of cards. I never run out of junk."],
    lostByOverdrive: ["That big glowy thing you did? Not fair. Want one."],
    wonByOverdrive: ["Remember my big finish? The yard still talks about it."],
    gaveUp: [
      "You ran off last time! I'd already warmed the crusher!",
      "Look who quit on me. Leave the oven on, did you?",
    ],
    lostStreak: [
      "{streak} losses to you. My own crusher laughed at me.",
      "That's {streak} in a row. I'm running out of yard.",
    ],
    wonStreak: [
      "{streak} in a row! I'm building a shed from your Walkers.",
      "You again? I've got {streak} of your Walkers out back.",
    ],
    bigChain: [
      "That long move of yours shook bolts loose in my teeth.",
      "One, two, three, four, crunch. I counted. I was the crunch.",
    ],
    again: [
      "THAT {card}! That's the one! That's the one!",
      "Oh no. Not the {card} again.",
    ],
  },
  okoro: {
    lostByCard: [
      "{a card}. My finale, ruined by {a card}.",
      "You beat me with {a card}. Or did you?",
      "I searched your {card} for wires. There weren't any!",
    ],
    wonByCard: [
      "Remember my {card}? You never did see the strings.",
      "My {card} was the real one. Surprise, darling.",
      "And the winner was... my {card}! Do take a bow.",
    ],
    lost: [
      "I rehearsed that loss for weeks. Convincing, no?",
      "{rounds} rounds, and you saw right through me. Rude.",
    ],
    won: [
      "Welcome back! You vanished so nicely last time.",
      "{rounds} rounds, and then poof. A lovely audience.",
    ],
    lostByEmptyDeck: ["Out of cards! A magician! The shame!"],
    wonByEmptyDeck: ["You reached for a card. There wasn't one. Magic!"],
    lostByOverdrive: ["That flash at the end? I must know how it's done."],
    wonByOverdrive: ["Did you enjoy my finale? I practised in a mirror."],
    gaveUp: [
      "You left before the trick was over. How rude.",
      "A vanishing act! Last time you simply disappeared.",
    ],
    lostStreak: [
      "{streak} times you've caught me. Are you reading my diary?",
      "Beaten {streak} times running. It's a very long trick.",
    ],
    wonStreak: [
      "{streak} shows, {streak} vanishings. My favourite assistant!",
      "You've volunteered {streak} times now. The box is ready.",
    ],
    bigChain: [
      "All those moves in one turn. You've been practising my act.",
      "That routine of yours got a standing ovation. From ME.",
    ],
    again: [
      "That {card}! Who let that in?",
      "Ah, the {card}. Last time, I was on fire.",
    ],
  },
  rook: {
    lostByCard: [
      "{a card}. I have filed it under Never Again.",
      "I have inspected your {card}. It is not to standard.",
      "One {card} out of place, and my line fell.",
    ],
    wonByCard: [
      "My {card} performed to specification. You did not.",
      "{a card}, correctly placed. That is all it took.",
      "The {card} has been polished since we last met.",
    ],
    lost: [
      "I have rewritten the manual. Your victory is a footnote.",
      "That took {rounds} rounds. The manual has been corrected.",
    ],
    won: [
      "You are back. Your last defeat is filed under T, for tidy.",
      "{rounds} rounds. I had scheduled one fewer.",
    ],
    lostByEmptyDeck: ["I ran out of cards. I have spoken to the clerk."],
    wonByEmptyDeck: ["You ran out of cards. I count mine twice."],
    lostByOverdrive: ["That final move of yours had no paperwork whatsoever."],
    wonByOverdrive: ["My finishing move was scheduled. You were informed."],
    gaveUp: [
      "You left without signing out. I waited.",
      "You abandoned your post. I straightened it for you.",
    ],
    lostStreak: [
      "{streak} defeats. I have begun to alphabetise them.",
      "{streak} losses in a row. At least they line up.",
    ],
    wonStreak: [
      "{streak} victories, evenly spaced. Deeply satisfying.",
      "That is {streak} in a row. A perfect formation.",
    ],
    bigChain: [
      "You did too much in one turn. I filed a complaint.",
      "Your longest turn broke nine regulations. Perkins checked.",
    ],
    again: [
      "The {card} again. This is a repeat violation.",
      "That {card} has a file. I wrote it.",
    ],
  },
  harrow: {
    lostByCard: [
      "{a card}. I still have the scar.",
      "I tracked your {card} for days. In my sleep, mostly.",
      "Felled by {a card}. The hounds won't look at me.",
    ],
    wonByCard: [
      "My {card} remembers how you smell.",
      "{a card} found you last time. It's hungry again.",
      "You ran. My {card} didn't need to.",
    ],
    lost: [
      "You got away. I've thought of little else.",
      "{rounds} rounds. No prey has lasted longer. Or won.",
    ],
    won: [
      "There's a space on my wall beside your last Walker.",
      "{rounds} rounds, start to finish. I've had longer lunches.",
    ],
    lostByEmptyDeck: ["I ran dry. A hunter should count the arrows."],
    wonByEmptyDeck: ["You ran out of cards. I just waited."],
    lostByOverdrive: ["Wounded beasts bite hardest. You proved it."],
    wonByOverdrive: ["You thought I was wounded. That was the bait."],
    gaveUp: [
      "You bolted. I found your tracks. And one boot.",
      "Prey that runs still counts. I checked.",
    ],
    lostStreak: [
      "{streak} times now. I'm starting to feel watched.",
      "You've beaten me {streak} times. The forest is laughing.",
    ],
    wonStreak: [
      "{streak} trophies, all yours. I need a bigger wall.",
      "That's {streak}. You keep walking into the same woods.",
    ],
    bigChain: [
      "You hit like a pack once. I still listen for it.",
      "That one long turn of yours. The hounds hid behind me.",
    ],
    again: [
      "That {card}. I know those footprints.",
      "There it is. The {card} that got away.",
    ],
  },
  varga: {
    lostByCard: [
      "{a card}?! I was felled by {a card}?!",
      "My statue lost an arm! Your {card} did that!",
      "That {card} was LUCKY! I wrote a speech about it!",
    ],
    wonByCard: [
      "I gave my {card} a MEDAL for flattening you!",
      "Remember my {card}? It remembers YOU! BOOM!",
      "They're making a film about my {card} and you!",
    ],
    lost: [
      "I didn't lose! I was victorious in reverse!",
      "{rounds} rounds! And I looked MAGNIFICENT in every one!",
    ],
    won: [
      "Back for an encore? The band knows your song now!",
      "{rounds} rounds of pure ME! You're welcome!",
    ],
    lostByEmptyDeck: ["I ran out of cards! And I ordered EXTRA everything!"],
    wonByEmptyDeck: ["You ran out of cards! I've never run out of ANYTHING!"],
    lostByOverdrive: ["That last blast was LOUDER than mine! Unforgivable!"],
    wonByOverdrive: ["Did you hear my finale? They heard it on the MOON!"],
    gaveUp: [
      "You LEFT! In the middle of my SOLO!",
      "You surrendered to my VOICE! It happens a lot!",
    ],
    lostStreak: [
      "{streak} defeats! My medals are asking for a transfer!",
      "{streak} in a row?! I'm telling everyone it was a draw!",
    ],
    wonStreak: [
      "{streak} VICTORIES! I've run out of wall for the paintings!",
      "That's {streak} parades you've paid for! Splendid!",
    ],
    bigChain: [
      "You did ALL that in ONE turn?! Who ALLOWED it?!",
      "That big turn of yours got APPLAUSE! In MY stadium!",
    ],
    again: [
      "THAT {card}! Somebody arrest that {card}!",
      "AAGH! The {card}! I still hear it at night!",
    ],
  },
  kessra: {
    lostByCard: [
      "{a card}. We do not say that word here now.",
      "Your {card} cracked my gate. I kept the pieces.",
      "One {card}. One winter without sleep.",
    ],
    wonByCard: [
      "My {card} barely noticed you.",
      "{a card} ended you. I was looking elsewhere.",
      "You fell to {a card}. The snow covered it.",
    ],
    lost: [
      "You beat me, and then you came back. Curious.",
      "{rounds} rounds. I have counted them every night since.",
    ],
    won: [
      "You thawed out. How very inconvenient.",
      "{rounds} rounds. Frost takes longer than that.",
    ],
    lostByEmptyDeck: [
      "My stores ran empty. The quartermaster lives outside now.",
    ],
    wonByEmptyDeck: ["You had nothing left. Winter always has more."],
    lostByOverdrive: ["You burned at the end. I did not enjoy the warmth."],
    wonByOverdrive: ["You saw what sleeps under the ice. Briefly."],
    gaveUp: [
      "You fled. Your footprints froze. I kept them.",
      "You walked out into the snow. It suited you.",
    ],
    lostStreak: [
      "{streak} times. Even glaciers retreat. Slowly.",
      "You have beaten me {streak} times. Tell no one.",
    ],
    wonStreak: [
      "{streak} statues in my courtyard now. All of them you.",
      "{streak} times you have knelt. You're getting good at it.",
    ],
    bigChain: [
      "One turn of yours lasted all winter. I remember each blow.",
      "You once broke everything in a single turn. I swept.",
    ],
    again: [
      "The {card}. I felt the cold, just then.",
      "That {card}. I had it banished.",
    ],
  },
  vane: {
    lostByCard: [
      "{a card}. You finished me with {a card}.",
      "I have had to explain {a card} to my mother.",
      "Bested by {a card}. My club wants me to resign.",
    ],
    wonByCard: [
      "My {card} did for you. I was choosing a hat.",
      "You fell to {a card}. Not even a good one.",
      "The {card} sends its regards. Through a footman.",
    ],
    lost: [
      "I've told everyone you cheated. They were very kind.",
      "{rounds} rounds. I've had longer soufflés.",
    ],
    won: [
      "You again. I'd assumed you had taken up gardening.",
      "{rounds} rounds, last time. My tea was still warm.",
    ],
    lostByEmptyDeck: ["I ran out of cards. One has people for that. Had."],
    wonByEmptyDeck: ["You ran out of cards. Have you tried being rich?"],
    lostByOverdrive: ["That vulgar little outburst at the end. I saw it."],
    wonByOverdrive: ["I raised my voice last time. Do forgive me."],
    gaveUp: [
      "You left early. I had only just sat down.",
      "One does not simply leave, dear. One is dismissed.",
    ],
    lostStreak: [
      "{streak} defeats. The ancestors are facing the wall.",
      "You've won {streak} times. It's becoming a habit. A bad one.",
    ],
    wonStreak: [
      "{streak} times now. Shall I have a chair put in for you?",
      "That's {streak}. I've stopped telling the newspapers.",
    ],
    bigChain: [
      "That endless turn of yours. I finished my book.",
      "So many blows in one turn. Do leave some for the staff.",
    ],
    again: [
      "Oh, not the {card}. Not in front of the staff.",
      "That {card} is not welcome in this house.",
    ],
  },
  rattle: {
    lostByCard: [
      "{a card}! You got me with {a card}!",
      "Your {card} is a LEGEND in my garage!",
      "I painted your {card} on my Walker! BIG fan!",
    ],
    wonByCard: [
      "Remember my {card}? VROOM? Splat? Good times!",
      "My {card} did donuts on your Walker! DONUTS!",
      "My {card} got a cake for flattening you!",
    ],
    lost: [
      "You blew me up! It was AMAZING! Okay, my turn!",
      "{rounds} rounds! Best crash I've ever been in!",
    ],
    won: [
      "YOU came back! I told them you'd come back!",
      "{rounds} rounds, start to smash! New lap record!",
    ],
    lostByEmptyDeck: ["I ran out of cards! I was going too FAST!"],
    wonByEmptyDeck: ["You ran out of cards! Ha! I ran out of BRAKES!"],
    lostByOverdrive: ["That thing you did at the end! Teach me! TEACH ME!"],
    wonByOverdrive: ["Did you SEE my big finish? I did! I was THERE!"],
    gaveUp: [
      "You LEFT! I was about to do the cool bit!",
      "You quit mid-race! I had to wave to the crowd ALONE!",
    ],
    lostStreak: [
      "{streak} times! You're my favourite person who wrecks me!",
      "{streak} in a row! I'm running out of Walkers! WORTH IT!",
    ],
    wonStreak: [
      "{streak} in a row! I got it tattooed! On my Walker!",
      "That's {streak} wins! The crowd wrote me a SONG!",
    ],
    bigChain: [
      "That HUGE turn you did! Bang bang bang BANG! Do it AGAIN!",
      "I told my mum about your mega turn! She SCREAMED!",
    ],
    again: [
      "It's the {card}! Everybody! THE {card}!",
      "Ooh, THAT {card}! I still have the bruise! Look!",
    ],
  },
  wren: {
    lostByCard: [
      "{a card}. It was kind of you to be quick.",
      "I think about your {card} sometimes. At night. Often.",
      "I've forgiven your {card}. It doesn't know yet.",
    ],
    wonByCard: [
      "I'm sorry about the {card}. It asks after you.",
      "{a card}, wasn't it? I did send flowers.",
      "My {card} didn't mean it. Well. It did.",
    ],
    lost: [
      "You were so good last time. I've told no one. Sorry.",
      "{rounds} rounds. I enjoyed all of them. Even the last.",
    ],
    won: [
      "Oh, you're all mended. I can hardly see the joins.",
      "{rounds} rounds. You were humming near the end. It was nice.",
    ],
    lostByEmptyDeck: ["I ran out of cards. I didn't like to mention it."],
    wonByEmptyDeck: ["You ran out of cards. I would have lent you one."],
    lostByOverdrive: ["That bright thing you did. I can still see it. Sorry."],
    wonByOverdrive: ["I was a bit loud at the end. I do apologise."],
    gaveUp: [
      "You went home early. I walked behind you. Quietly.",
      "You left. I waited. Part of me is still there.",
    ],
    lostStreak: [
      "{streak} times now. I've started leaving a chair out for you.",
      "You've beaten me {streak} times. I'm so proud. Sorry.",
    ],
    wonStreak: [
      "{streak} times. I light a candle for each. It's quite bright.",
      "That's {streak}. I do wish you'd sleep more.",
    ],
    bigChain: [
      "You did so much in one turn once. I clapped. Very softly.",
      "I still think about your long turn. I was under it.",
    ],
    again: [
      "Oh. That {card}. Hello again. Sorry.",
      "I'd hoped the {card} might come. I set a place.",
    ],
  },
  pell: {
    lostByCard: [
      "{a card}. I've watched that tape all week.",
      "Your {card} had help. Who sent it? WHO SENT IT?",
      "I questioned your {card}. It won't talk.",
    ],
    wonByCard: [
      "My {card} has the footage. You make a funny face.",
      "{a card}, camera six, your left. I have prints.",
      "You never looked at my {card}. I noticed. I notice.",
    ],
    lost: [
      "You won. That file is sealed. How do YOU know about it?",
      "{rounds} rounds. The tape has gone missing. Convenient.",
    ],
    won: [
      "You're eleven minutes later than last time. Why?",
      "{rounds} rounds. I predicted that. Ask anyone. Don't.",
    ],
    lostByEmptyDeck: ["Someone took the rest of my deck. I've made a list."],
    wonByEmptyDeck: ["You ran out of cards. I knew before you did."],
    lostByOverdrive: ["That surge at the end was on NO schematic. None!"],
    wonByOverdrive: ["You saw my last resort. Now I need a new one."],
    gaveUp: [
      "You left through the east door. We don't have one.",
      "You walked out. Which of my people warned you?",
    ],
    lostStreak: [
      "{streak} times! You're reading my mail. Stop reading my mail.",
      "Beaten {streak} times. There's a mole. It might be me.",
    ],
    wonStreak: [
      "{streak} wins. Too easy. What are you really doing?",
      "{streak} in a row. Nobody loses that much by accident.",
    ],
    bigChain: [
      "That long turn of yours. Too neat. Who's feeding you moves?",
      "I've timed your longest turn. Nobody is that organised.",
    ],
    again: [
      "That {card}! All units! It's THAT {card}!",
      "I knew it. The {card}. It followed me here.",
    ],
  },
};
