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
      "Your {card} left a mark I can't get out.",
      "That {card} of yours owes me a Walker.",
      "I kept the dent from your {card}. It's personal.",
    ],
    wonByCard: [
      "My {card} still has your paint on it.",
      "My {card} paid for itself last time.",
      "I kept that {card} in working order.",
    ],
    lost: [
      "I found your shot when I took the seat out.",
      "{rounds} rounds. Took me longer to walk home.",
    ],
    won: [
      "I straightened that last dent for you.",
      "{rounds} rounds. Good day's work for the yard.",
    ],
    lostByEmptyDeck: ["Even my yard ran dry that day."],
    wonByEmptyDeck: ["You ran dry. I had the last spare."],
    lostByOverdrive: ["That last surge of yours blew the doors off."],
    wonByOverdrive: ["Remember my big finish? The yard still talks about it."],
    gaveUp: [
      "You called it before the frame went. Fair.",
      "I put the tools away when you left.",
    ],
    lostStreak: [
      "{streak} losses to you. I'm getting good at repairs.",
      "That's {streak} in a row. I'm running out of yard.",
    ],
    wonStreak: [
      "{streak} times now. Still the same machine.",
      "That's {streak}. I know your welds by heart.",
    ],
    bigChain: [
      "That run of yours shook every bolt loose.",
      "One after another. The crane couldn't keep up.",
    ],
    again: [
      "That's the {card} I was talking about.",
      "Oh no. Not the {card} again.",
    ],
  },
  okoro: {
    lostByCard: [
      "{a card}. My finale, ruined by {a card}.",
      "You closed the show with {a card}.",
      "I checked your {card} for wires. Nothing.",
    ],
    wonByCard: [
      "Remember my {card}? You never did see the strings.",
      "My {card} was the real one, after all.",
      "The {card} took the final bow.",
    ],
    lost: [
      "I rehearsed that loss for weeks. Convincing, no?",
      "{rounds} rounds, and you saw right through me.",
    ],
    won: [
      "Welcome back. I kept your seat.",
      "{rounds} rounds. You stayed till the curtain.",
    ],
    lostByEmptyDeck: ["I reached in. Both sleeves empty."],
    wonByEmptyDeck: ["You reached in. Nothing came out."],
    lostByOverdrive: ["That flash at the end? I must know how it's done."],
    wonByOverdrive: ["Did you enjoy my finale? I practised in a mirror."],
    gaveUp: [
      "You left before the curtain. I noticed.",
      "A vanishing act. You simply disappeared.",
    ],
    lostStreak: [
      "{streak} times you've caught me. Quite an eye.",
      "Beaten {streak} times running. It's a very long trick.",
    ],
    wonStreak: [
      "{streak} shows together. I know your entrance.",
      "You've volunteered {streak} times now. The box is ready.",
    ],
    bigChain: [
      "That routine of yours took some practice.",
      "You got a standing ovation. From me.",
    ],
    again: [
      "There's the {card}. I know this act.",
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
      "My {card} performed to specification.",
      "{a card}, correctly placed. That is all it took.",
      "The {card} has been polished since we last met.",
    ],
    lost: [
      "I have rewritten the manual. Your victory is a footnote.",
      "That took {rounds} rounds. The manual has been corrected.",
    ],
    won: [
      "Your last result is on file. Both copies.",
      "{rounds} rounds. I had scheduled one fewer.",
    ],
    lostByEmptyDeck: ["I exhausted my stores. My signature's on it."],
    wonByEmptyDeck: ["Your stores were exhausted. I checked."],
    lostByOverdrive: ["That final move of yours had no paperwork whatsoever."],
    wonByOverdrive: ["My final order was signed in advance."],
    gaveUp: [
      "You left without signing out. I waited.",
      "I entered your withdrawal without comment.",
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
      "I needed a second page for that sequence.",
      "Perkins timed that run of yours. Twice.",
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
      "Felled by {a card}. I know the mark.",
    ],
    wonByCard: [
      "My {card} left a distinctive mark.",
      "I marked where my {card} caught you.",
      "Your trail ended at my {card}.",
    ],
    lost: [
      "You got away. I've thought of little else.",
      "{rounds} rounds. Then I lost the trail.",
    ],
    won: [
      "I found the place your seat came down.",
      "{rounds} rounds. I followed every step.",
    ],
    lostByEmptyDeck: ["I ran dry. A hunter should count the arrows."],
    wonByEmptyDeck: ["Your trail ran out before mine."],
    lostByOverdrive: ["Wounded beasts bite hardest. You proved it."],
    wonByOverdrive: ["You thought I was wounded. That was the bait."],
    gaveUp: [
      "You turned back. The prints were clear.",
      "I watched you leave through the glass.",
    ],
    lostStreak: [
      "{streak} times now. I'm starting to feel watched.",
      "You've beaten me {streak} times. Same tracks.",
    ],
    wonStreak: [
      "{streak} times. I know your stride now.",
      "That's {streak}. You keep walking into the same woods.",
    ],
    bigChain: [
      "You moved like a pack once. I remember.",
      "The hounds watched that whole run from the ridge.",
    ],
    again: [
      "That {card}. I know those footprints.",
      "There it is. The {card} that got away.",
    ],
  },
  varga: {
    lostByCard: [
      "Your {card} brought the house down.",
      "My statue lost an arm to your {card}.",
      "That {card} of yours got my applause.",
    ],
    wonByCard: [
      "My {card} got a medal for that.",
      "Remember my {card}? The band does.",
      "They want my {card} in the parade.",
    ],
    lost: [
      "A fine finish. I lost my place entirely.",
      "{rounds} rounds. They stood when you won.",
    ],
    won: [
      "Back for an encore? The band knows your song.",
      "{rounds} rounds. Precisely as rehearsed.",
    ],
    lostByEmptyDeck: ["I ran out before the final bar."],
    wonByEmptyDeck: ["You had nothing left for the encore."],
    lostByOverdrive: ["That last blast was louder than the band."],
    wonByOverdrive: ["They heard my finale across the water."],
    gaveUp: [
      "You left in the middle of my solo.",
      "You called a halt. I cut the music.",
    ],
    lostStreak: [
      "{streak} defeats. The crowd still asks for you.",
      "{streak} in a row. I know your anthem now.",
    ],
    wonStreak: [
      "{streak} victories. They've commissioned a march.",
      "That's {streak} parades this season.",
    ],
    bigChain: [
      "You kept perfect time through all of that.",
      "That run of yours got applause in my own hall.",
    ],
    again: [
      "The {card} again. I know that tune.",
      "There's your {card}. I still hear the echo.",
    ],
  },
  kessra: {
    lostByCard: [
      "{a card}. We do not say that word here now.",
      "Your {card} cracked my gate. I kept the pieces.",
      "One {card}. One winter without sleep.",
    ],
    wonByCard: [
      "My {card} held the pass that day.",
      "You fell to {a card}. I remember.",
      "You fell to {a card}. The snow covered it.",
    ],
    lost: [
      "You beat me, and then you came back. Curious.",
      "{rounds} rounds. I have counted them every night since.",
    ],
    won: [
      "You came back before the thaw.",
      "{rounds} rounds. Frost takes longer than that.",
    ],
    lostByEmptyDeck: ["My stores ran dry that winter."],
    wonByEmptyDeck: ["You had nothing left. Winter always has more."],
    lostByOverdrive: ["You burned at the end. I did not enjoy the warmth."],
    wonByOverdrive: ["You saw what sleeps under the ice. Briefly."],
    gaveUp: [
      "You turned back. Your footprints froze.",
      "You walked out into the snow. It suited you.",
    ],
    lostStreak: [
      "{streak} times. Even glaciers retreat. Slowly.",
      "You have beaten me {streak} times. Tell no one.",
    ],
    wonStreak: [
      "{streak} times the pass has held.",
      "{streak} climbs. Still you come back.",
    ],
    bigChain: [
      "I remember every blow of that long run.",
      "You broke half the mountain in one run.",
    ],
    again: [
      "The {card}. I felt the cold, just then.",
      "Your {card} again. The gate remembers.",
    ],
  },
  vane: {
    lostByCard: [
      "{a card}. You finished me with {a card}.",
      "I have had to explain {a card} to my mother.",
      "Bested by {a card}. My club wants me to resign.",
    ],
    wonByCard: [
      "My {card} settled the matter.",
      "You fell to {a card}. Mother was watching.",
      "I believe my {card} settled our last dispute.",
    ],
    lost: [
      "I conceded. The family took it rather badly.",
      "{rounds} rounds. My house remembers every one.",
    ],
    won: [
      "You again. I kept the afternoon free.",
      "{rounds} rounds, last time. My tea was still warm.",
    ],
    lostByEmptyDeck: ["The family reserves ran dry. Once."],
    wonByEmptyDeck: ["Your reserves ran out before my own."],
    lostByOverdrive: ["That vulgar little outburst at the end. I saw it."],
    wonByOverdrive: ["I raised my voice last time. Do forgive me."],
    gaveUp: [
      "You left early. I had only just sat down.",
      "Your early departure was remarked upon.",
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
      "That long recital of yours. I finished my book.",
      "So many blows in succession. Most industrious.",
    ],
    again: [
      "Oh, not the {card}. Not in front of the staff.",
      "That {card} is not welcome in this house.",
    ],
  },
  rattle: {
    lostByCard: [
      "Your {card} cost me a whole axle.",
      "Your {card} is a legend in my garage.",
      "We put your {card} on the garage door.",
    ],
    wonByCard: [
      "My {card} was still hot at midnight.",
      "My {card} did the job last time.",
      "My {card} got us home before the tide.",
    ],
    lost: [
      "I had to walk home. Still worth it.",
      "{rounds} rounds. Best run I've had in years.",
    ],
    won: [
      "You came back. I told them you would.",
      "{rounds} rounds. The crew timed every one.",
    ],
    lostByEmptyDeck: ["I ran dry a mile from home."],
    wonByEmptyDeck: ["Your tank ran dry. I remember."],
    lostByOverdrive: ["That last surge of yours shook the coast."],
    wonByOverdrive: ["The crew still talks about my last burst."],
    gaveUp: [
      "You pulled out early. I kept your place.",
      "Saw you turn back. Rough road that day.",
    ],
    lostStreak: [
      "{streak} times. You've got a following here.",
      "{streak} in a row. Same crew, new bearings.",
    ],
    wonStreak: [
      "{streak} wins. You've made me earn every one.",
      "That's {streak} wins. The crew wrote me a song.",
    ],
    bigChain: [
      "That run you put together. I nearly cheered.",
      "We timed that run of yours against the tide.",
    ],
    again: [
      "There's the {card}. Everybody knows it.",
      "That {card} left a proper bruise.",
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
      "My {card} gave us both a start.",
    ],
    lost: [
      "You were so good last time. I've told no one. Sorry.",
      "{rounds} rounds. I enjoyed all of them. Even the last.",
    ],
    won: [
      "Oh, you're back. I've put the kettle on.",
      "{rounds} rounds. You were humming near the end. It was nice.",
    ],
    lostByEmptyDeck: ["I ran out. I didn't like to mention it."],
    wonByEmptyDeck: ["You ran out. I had a little left."],
    lostByOverdrive: ["That bright thing you did. I can still see it. Sorry."],
    wonByOverdrive: ["I was a bit loud at the end. I do apologise."],
    gaveUp: [
      "You went home early. I kept the light on.",
      "You left. I waited. Part of me is still there.",
    ],
    lostStreak: [
      "{streak} times now. I've started leaving a chair out for you.",
      "You've beaten me {streak} times. I remember each.",
    ],
    wonStreak: [
      "{streak} times. I light a candle for each. It's quite bright.",
      "That's {streak}. I still put your cup out.",
    ],
    bigChain: [
      "That whole run of yours. I held my breath.",
      "I still think about that sequence. I was under it.",
    ],
    again: [
      "Oh. That {card}. Hello again. Sorry.",
      "I'd hoped the {card} might come. I set a place.",
    ],
  },
  pell: {
    lostByCard: [
      "{a card}. I've watched that tape all week.",
      "Your {card} is in the sealed footage.",
      "I checked every frame of that {card}.",
    ],
    wonByCard: [
      "My {card} closed your file last time.",
      "{a card}, camera six, your left. I have prints.",
      "You never looked at my {card}. I noticed.",
    ],
    lost: [
      "You won. The original is under seal.",
      "{rounds} rounds. The tape has gone missing. Convenient.",
    ],
    won: [
      "You're eleven minutes later than last time. Why?",
      "{rounds} rounds. I predicted that. Ask anyone. Don't.",
    ],
    lostByEmptyDeck: ["My reserves were missing from the log."],
    wonByEmptyDeck: ["I saw your reserves run out first."],
    lostByOverdrive: ["That surge at the end was on no schematic."],
    wonByOverdrive: ["You saw my last resort. Now I need a new one."],
    gaveUp: [
      "You left through the east door. We don't have one.",
      "You walked out. Which of my people warned you?",
    ],
    lostStreak: [
      "{streak} times. My forecast needs work.",
      "Beaten {streak} times. Denise called them all.",
    ],
    wonStreak: [
      "{streak} wins. The interval keeps changing.",
      "That's {streak}. I keep both copies.",
    ],
    bigChain: [
      "I timed that entire sequence by hand.",
      "I watched your longest run at half speed.",
    ],
    again: [
      "That {card} again. Get a close shot.",
      "The {card} is back on the feed.",
    ],
  },
};
