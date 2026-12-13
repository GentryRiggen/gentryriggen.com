/**
 * What the commanders say (0.8.0). Pure data: the battle picks a line with
 * a hash of its seed (lib/hardpoint/run/chatter.ts), so a reload says the
 * same thing and the engine never sees any of it.
 *
 * Gentry's rule: no nudging. A commander taunts, brags, bluffs and reacts,
 * but never points at the player's best move ("attack lane 2"). Lines are
 * short (4 to 12 words), punchy and clean.
 */

import type { CommanderId } from "./commanders";

/**
 * What a line answers. "Their" is the commander's side, "player" yours.
 * - `intro`: the entrance card, before the fight.
 * - `playerHitsWalker`: you hit their Walker (under 3 damage).
 * - `playerBigHit`: you hit their Walker for 3 or more.
 * - `playerDestroysMech`: you destroyed one of their mechs.
 * - `theyDestroyMech`: they destroyed one of yours.
 * - `theyHitWalkerHard`: they hit your Walker for 3 or more.
 * - `stalkerRevealed`: one of their Stalkers shows itself (they fired, or
 *   you found it).
 * - `lowHull`: their Walker is at 30% or less (once a battle).
 * - `playerLowHull`: yours is (once a battle).
 * - `playerBigOrder`: you played an order costing 2 or more (0.9.0).
 * - `theyOrder`: they played an order (0.9.0).
 * - `idle`: now and then as their turn starts, a word about nothing.
 */
export type Trigger =
  | "intro"
  | "playerHitsWalker"
  | "playerBigHit"
  | "playerDestroysMech"
  | "theyDestroyMech"
  | "theyHitWalkerHard"
  | "stalkerRevealed"
  | "lowHull"
  | "playerLowHull"
  | "playerBigOrder"
  | "theyOrder"
  | "idle";

export const TRIGGERS: readonly Trigger[] = [
  "intro",
  "playerHitsWalker",
  "playerBigHit",
  "playerDestroysMech",
  "theyDestroyMech",
  "theyHitWalkerHard",
  "stalkerRevealed",
  "lowHull",
  "playerLowHull",
  "idle",
  "playerBigOrder",
  "theyOrder",
];

export interface CommanderVoice {
  /** A few words on who they are (the entrance and the tap-to-read card). */
  personality: string;
  lines: Record<Trigger, readonly string[]>;
  /** Typed out, line by line, as their Walker goes down. */
  defeat: readonly string[];
  /** Over your loss: one of these. */
  victory: readonly string[];
  /**
   * The entrance line when they are an elite fight (0.10.0), in place of
   * `lines.intro`.
   */
  eliteIntro?: readonly string[];
}

export const COMMANDER_VOICES: Record<CommanderId, CommanderVoice> = {
  brix: {
    personality: "Scrapyard bully",
    lines: {
      intro: [
        "Another tin can for my crusher. Get in.",
        "I've scrapped bigger Walkers than yours before breakfast.",
        "You look like spare parts to me.",
        "My yard, my rules. Mostly the hitting rule.",
      ],
      playerHitsWalker: [
        "Hey! That's my good armour!",
        "Scratch my paint again. I dare you.",
        "That tickled. Barely. Mostly.",
        "Ow. You'll pay for that dent.",
      ],
      playerBigHit: [
        "Ugh! Who taught you to hit like that?",
        "That's coming out of your hide!",
        "Rivets everywhere! You're scrap for that!",
        "Okay. Okay. Now I'm annoyed.",
      ],
      playerDestroysMech: [
        "Hey! That was my favourite junk!",
        "Fine. I've got a whole yard of those.",
        "You broke it! Now you bought it!",
        "Rust and ruin. Lucky shot, that's all.",
      ],
      theyDestroyMech: [
        "Into the crusher with that one!",
        "Ha! Scrap metal, just like I said.",
        "Another bolt for my collection.",
        "Crunch! I love that sound.",
      ],
      theyHitWalkerHard: [
        "Feel that? That's the scrapyard knocking.",
        "Ha! Dented you good!",
        "Bolts and bad luck, all for you.",
        "That's gonna leave a mark.",
      ],
      stalkerRevealed: [
        "Sneaky stuff? Not my style. Still works.",
        "Who left that lurking around? Oh, me.",
        "Found my hidey bot. Big deal.",
        "Peekaboo, tin can. Still here.",
      ],
      lowHull: [
        "This isn't over! I've got duct tape!",
        "Hold together, you rusty bucket!",
        "Okay, maybe I bit off too much.",
        "Sparks are normal. Totally normal.",
      ],
      playerLowHull: [
        "Your Walker's rattling. I love that sound.",
        "Almost ready for the crusher, aren't you?",
        "One more shove and you're scrap.",
        "I can smell the burnt wiring from here.",
      ],
      playerBigOrder: [
        "Hey! No fancy tricks in my yard!",
        "What's that? A coupon? Rude!",
        "Paperwork won't save you from the crusher.",
        "Ooh, fancy. My crusher doesn't care.",
      ],
      theyOrder: [
        "Found this in the scrap pile. Watch.",
        "Bit of yard magic. Mostly duct tape.",
        "I read one book. This was in it.",
        "Surprise! Junk with a plan!",
      ],
      idle: [
        "Hurry up. My crusher's getting cold.",
        "I've got a plan. It's called smashing.",
        "You thinking? Don't strain anything.",
        "Bolts and bad luck, coming right up.",
      ],
    },
    defeat: [
      "My yard... my beautiful yard...",
      "Fine. You win this scrap heap.",
      "I'll be back. With bigger bolts.",
    ],
    victory: [
      "Into the crusher you go. Told ya.",
      "Scrap. Just like I said.",
      "Another Walker for my scrap pile!",
    ],
  },
  okoro: {
    personality: "Sly trickster",
    eliteIntro: [
      "For you, I brought out my very best mirrors.",
      "No more little tricks. Tonight, the grand illusion.",
      "You made it this far? Then I stop holding back.",
    ],
    lines: {
      intro: [
        "Look closely. Is anything here real?",
        "Welcome! Mind the mirrors. And the smoke.",
        "Half my army is a lie. Guess which half.",
        "Oh, a guest! Do keep your eyes open.",
      ],
      playerHitsWalker: [
        "Ooh, you found the real one.",
        "A hit! How very honest of you.",
        "Careful. I bruise like a peach.",
        "That's fine. That's all part of it.",
      ],
      playerBigHit: [
        "Ow! That was not in the script!",
        "Rude! Very rude! Mildly impressive.",
        "Hmm. You weren't supposed to see that.",
        "My smoke! My lovely smoke!",
      ],
      playerDestroysMech: [
        "Was it real? You'll never know.",
        "Gone? Or was it ever there?",
        "Pop! One less illusion. Plenty more.",
        "Oh dear. Anyway, where were we?",
      ],
      theyDestroyMech: [
        "Didn't see that coming, did you?",
        "Now you see it. Now you don't.",
        "Poof! Just a little magic trick.",
        "Ta-da! Thank you, thank you.",
      ],
      theyHitWalkerHard: [
        "Surprise! From the smoke, with love.",
        "Right where you weren't looking.",
        "Smoke, mirrors, and one very real hit.",
        "Ha! Your face! Do that again.",
      ],
      stalkerRevealed: [
        "You found one. Sure it's the only one?",
        "Unmasked! Delightful. Now find the others.",
        "Clever you. But was that the real one?",
        "My shadow, out in the light? How rude.",
      ],
      lowHull: [
        "This is all part of the trick. Honestly.",
        "Don't look at the smoke. It's fine.",
        "Ha ha! Yes. Planned. All planned.",
        "Is it hot in here, or is it me?",
      ],
      playerLowHull: [
        "Your Walker's wobbling. Or is that my trick?",
        "Feeling dizzy? It's the smoke, darling.",
        "Almost gone! Just like magic!",
        "Shall I make the rest vanish too?",
      ],
      playerBigOrder: [
        "Oh, a trick of your own? Cute.",
        "Stealing my act? I'm flattered.",
        "Ooh, sparkly. Mine are sparklier.",
        "A card up your sleeve! Mine has dozens.",
      ],
      theyOrder: [
        "Pick a card. Any card. Too late!",
        "A little sleight of hand.",
        "Watch closely. No, closer. Gotcha.",
        "And now, the trick behind the trick.",
      ],
      idle: [
        "Count my mechs. Now count again.",
        "I have a secret. Several, actually.",
        "Something's moving out there. Is it mine?",
        "I've seen every move you'll make. Probably.",
      ],
    },
    defeat: [
      "Well played. No tricks. Not one.",
      "But was that really me you beat?",
      "Ha... poof.",
    ],
    victory: [
      "And for my final trick, you vanish!",
      "You never even saw half of them.",
      "The smoke clears. You don't. Bye-bye!",
    ],
  },
  rook: {
    personality: "Perfectionist on the iron line",
    eliteIntro: [
      "Double ranks today. Every bolt torqued twice.",
      "I rebuilt the line for you. It is flawless.",
      "This formation took me a week. Admire it.",
    ],
    lines: {
      intro: [
        "Front row in formation. Back row in formation. Begin.",
        "My line has never been broken. Never.",
        "You are early. I dislike early.",
        "Every slot is exact. Every shot is measured.",
      ],
      playerHitsWalker: [
        "Unacceptable. That should not have happened.",
        "A breach. Noted. It will be corrected.",
        "That was not in the plan.",
        "My armour is scuffed. Unforgivable.",
      ],
      playerBigHit: [
        "That is a serious breach of procedure!",
        "No! My line was perfect!",
        "Recalculating. Recalculating. This is unacceptable.",
        "You have ruined my symmetry!",
      ],
      playerDestroysMech: [
        "A gap in my line! Close it!",
        "That mech was polished this morning!",
        "Disgraceful. Who trained that unit? Oh. Me.",
        "The formation bends. It does not break.",
      ],
      theyDestroyMech: [
        "Precisely as I calculated. To the decimal.",
        "The line advances. Your mech does not.",
        "Removed. Correctly, and on schedule.",
        "Order restored. Your mech was untidy.",
      ],
      theyHitWalkerHard: [
        "A textbook strike. Page forty, paragraph two.",
        "Clean. Exact. Very satisfying.",
        "I held the line. Then I struck. Textbook.",
        "That is how it is done properly.",
      ],
      stalkerRevealed: [
        "Hidden units are messy. But effective.",
        "A hidden unit. Fully regulation, I assure you.",
        "Hmm. That one was off the chart.",
        "Exposed. That was not in my plan.",
      ],
      lowHull: [
        "Damage within limits. Barely within limits.",
        "Steady. Steady. The line holds!",
        "This is fine. This is perfectly fine.",
        "I will need to file a report.",
      ],
      playerLowHull: [
        "Your Walker is out of alignment. Badly.",
        "Structural failure is close. I can tell.",
        "Your armour fails inspection. Badly.",
        "Your formation is collapsing. Predictably.",
      ],
      playerBigOrder: [
        "That move is not in the manual.",
        "Improvisation. How very untidy.",
        "Irregular. Deeply, deeply irregular.",
        "I will be filing a complaint.",
      ],
      theyOrder: [
        "Standard procedure. Section four.",
        "By the book. Always by the book.",
        "Order issued. Order obeyed.",
        "Exactly as rehearsed. Twice.",
      ],
      idle: [
        "My line is ready. Is yours?",
        "I have checked everything twice. Three times.",
        "Patience. A wall does not hurry.",
        "Everything is exactly where it should be.",
      ],
    },
    defeat: [
      "My line... broken. Impossible.",
      "I followed every rule. Every one.",
      "Log it. Major Rook has fallen.",
    ],
    victory: [
      "The line held. As it always does.",
      "Order is restored. You were the mess.",
      "Textbook. Your defeat goes in the manual.",
    ],
  },
  harrow: {
    personality: "Cold hunter",
    eliteIntro: [
      "For this hunt, I brought the heavy rifles.",
      "I have studied every step you took. Every one.",
      "No more watching. Tonight I take the trophy.",
    ],
    lines: {
      intro: [
        "I've been watching you since the gate.",
        "Stay quiet. The hunt has begun.",
        "Every prey thinks it's the hunter.",
        "My Spotters already know your name.",
      ],
      playerHitsWalker: [
        "Hm. A scratch. The hunt goes on.",
        "You bite back. Good. More interesting.",
        "Noted. I don't forget.",
        "Pain sharpens the eye.",
      ],
      playerBigHit: [
        "That one drew blood. Clever prey.",
        "Now I'm paying attention.",
        "Wounded hunters are the most patient.",
        "You'll regret making this personal.",
      ],
      playerDestroysMech: [
        "A lost hound. I have others.",
        "You found that one. Not the next.",
        "Hm. Quick. Not quick enough, though.",
        "One trap sprung. The others wait.",
      ],
      theyDestroyMech: [
        "Tracked. Marked. Taken down. Quietly.",
        "It never saw me coming.",
        "Another trophy for the wall.",
        "A clean kill. Who's next?",
      ],
      theyHitWalkerHard: [
        "Found the soft spot. As expected.",
        "I always aim for the heart.",
        "You bleed oil. I can follow that.",
        "Straight through. Hold still next time.",
      ],
      stalkerRevealed: [
        "So you have eyes. Useful ones.",
        "A hidden blade, uncovered. Well spotted.",
        "Fine. Out of the shadows, then.",
        "The hunter shows its teeth.",
      ],
      lowHull: [
        "A cornered hunter still bites.",
        "I've been hurt before. I'm still here.",
        "Steady breathing. Steady aim.",
        "You think I'm finished? Look closer.",
      ],
      playerLowHull: [
        "I can hear your Walker limping.",
        "The prey slows. The end is near.",
        "You're leaving a trail of sparks.",
        "Wounded. Just how I like them.",
      ],
      playerBigOrder: [
        "The prey has tricks. Interesting.",
        "Hm. You've read the field well.",
        "Clever. Cleverness won't hide you.",
        "Bold move. I've noted it.",
      ],
      theyOrder: [
        "A snare, set quietly.",
        "Every hunter carries a few tricks.",
        "Hold still. This won't take long.",
        "The trap was always there.",
      ],
      idle: [
        "I know exactly where you'll be.",
        "Silence. That's when I hunt best.",
        "My scopes are on you. Always.",
        "Waiting is half of hunting.",
      ],
    },
    defeat: [
      "The hunter... becomes the hunted.",
      "You tracked me well. Remember that.",
      "I'll be watching. Always watching.",
    ],
    victory: [
      "The hunt is over. You were the prey.",
      "Mark it down. Another trophy.",
      "You ran well. You didn't run far.",
    ],
  },
  varga: {
    personality: "Bombastic gunner",
    eliteIntro: [
      "TWO drone bays! Because one was not loud enough!",
      "I polished every barrel just for you!",
      "The big guns came out. ALL of them!",
    ],
    lines: {
      intro: [
        "BEHOLD! The loudest guns on the field!",
        "Stand still. My drones need a good look.",
        "Bring earplugs. I brought everything else.",
        "General Varga never misses! Rarely misses!",
      ],
      playerHitsWalker: [
        "HOW DARE YOU! I was posing!",
        "My magnificent armour! Polish that out!",
        "Bah! A little ping. Pathetic!",
        "You'll answer to my big guns for that!",
      ],
      playerBigHit: [
        "OUTRAGEOUS! That was my good side!",
        "My medals! You scratched my medals!",
        "Fire everything! Every single gun! NOW!",
        "That HURT, and I want it noted!",
      ],
      playerDestroysMech: [
        "A tragic loss! I'll build a statue!",
        "Gone?! I had plans for that one!",
        "Bah! I've got drones for days!",
        "Fine! More drones! MORE DRONES!",
      ],
      theyDestroyMech: [
        "KA-BOOM! Did you see that? Glorious!",
        "Now THAT is a fireworks show!",
        "Another one for the highlight reel!",
        "My drones send their warmest regards!",
      ],
      theyHitWalkerHard: [
        "DIRECT HIT! Somebody paint that on my Walker!",
        "Feel the thunder! Feel it!",
        "BOOM! Hah! It never gets old!",
        "That one rattled your teeth, eh?",
      ],
      stalkerRevealed: [
        "Sneaking? Bah! Real generals just shoot!",
        "A hidden one? Not my style. Very effective.",
        "Oho! Found my secret! Have a medal!",
        "Who needs hiding when you have cannons?",
      ],
      lowHull: [
        "A flesh wound! A metal wound! Whatever!",
        "I've had worse! I think!",
        "Retreat? Varga does not know that word!",
        "The smoke is just my dramatic entrance!",
      ],
      playerLowHull: [
        "Your Walker is wheezing! Music to my ears!",
        "One more volley and it's curtains!",
        "Hear that creaking? That's your Walker giving up!",
        "Almost time for the grand finale!",
      ],
      playerBigOrder: [
        "Ha! Cute! Now watch a REAL show!",
        "Tricks?! Where are your big guns?!",
        "Bah! I've seen bigger bangs at breakfast!",
        "Oho! Somebody's been reading my playbook!",
      ],
      theyOrder: [
        "INCOMING! Cover your ears!",
        "Fire mission, compliments of Varga!",
        "Stand back! This part's LOUD!",
        "A little gift from the big guns!",
      ],
      idle: [
        "Have I mentioned my guns? They're huge.",
        "My drones are bored. Entertain them!",
        "I'm saving my best shot. Probably.",
        "Somewhere, a band should be playing for me.",
      ],
    },
    defeat: [
      "Impossible! I had... so many guns!",
      "Tell them I went out loud.",
      "A magnificent defeat. MAGNIFICENT!",
    ],
    victory: [
      "VICTORY! Fire the confetti cannons!",
      "Another win for the loudest general alive!",
      "Write a song about this. A loud one.",
    ],
  },
  kessra: {
    personality: "Ice-cold Warlord of the last fortress",
    lines: {
      intro: [
        "Five commanders fell to you. How quaint.",
        "Kneel now. It saves us both time.",
        "My fortress has never been breached. Begin.",
        "I have already won. You just don't know it.",
      ],
      playerHitsWalker: [
        "A scratch on a glacier.",
        "Adorable. Do it again.",
        "Is that the best of you?",
        "I barely felt the breeze.",
      ],
      playerBigHit: [
        "Interesting. You may continue to try.",
        "So you have teeth after all.",
        "Hm. That one I felt.",
        "Bold. Bold ones break so beautifully.",
      ],
      playerDestroysMech: [
        "I have soldiers to spare. Do you?",
        "A pawn. I don't count pawns.",
        "Take it. It changes nothing.",
        "How pleased you look. It won't last.",
      ],
      theyDestroyMech: [
        "Gone, like breath on frozen glass.",
        "Did you think it would hold? Sweet.",
        "That is the cold arriving.",
        "Kneel. Your mechs already have.",
      ],
      theyHitWalkerHard: [
        "Feel the winter coming in.",
        "That is what power feels like.",
        "Every blow was planned. Every one.",
        "Cracks spread. Ice is patient.",
      ],
      stalkerRevealed: [
        "A shadow uncovered. I keep many shadows.",
        "You found something. Not everything.",
        "Clever. Not clever enough.",
        "Even my shadows obey me.",
      ],
      lowHull: [
        "You have my attention. Regrettably.",
        "Ice cracks. It does not melt.",
        "Enough. Now I stop playing.",
        "This changes nothing. Nothing.",
      ],
      playerLowHull: [
        "Your Walker trembles. It knows.",
        "Shall I make it quick? No.",
        "Your end is a cold one.",
        "It was always going to end this way.",
      ],
      playerBigOrder: [
        "A clever little trick. How brave.",
        "You've learned something. Too late.",
        "Struggle all you like.",
        "Interesting. It changes nothing.",
      ],
      theyOrder: [
        "My orders are never refused.",
        "Kneel. That was not a request.",
        "The fortress answers. It always does.",
        "Every move here is mine to make.",
      ],
      idle: [
        "The fortress is patient. So am I.",
        "I have seen this battle before. I won.",
        "Take your time. Winter has plenty.",
        "Every move you make, I allowed.",
      ],
    },
    defeat: [
      "Impossible. The fortress... has fallen.",
      "Remember this. No one has done it.",
      "The cold... finally... lets go.",
    ],
    victory: [
      "As I said. One battle to lose it all.",
      "Kneel in the snow. It's over.",
      "Six battles. One ending. Mine.",
    ],
  },
};
