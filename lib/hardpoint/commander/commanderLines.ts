/**
 * What the commanders say (0.8.0). Pure data: the battle picks a line with
 * a hash of its seed (lib/hardpoint/commander/chatter.ts), so a reload says the
 * same thing and the engine never sees any of it.
 *
 * Gentry's rule: no nudging. A commander taunts, brags, bluffs and reacts,
 * but never points at the player's best move ("attack lane 2"). Lines are
 * short (4 to 12 words), punchy and clean.
 *
 * Written to be said out loud (0.58.0): each one turns at the end, and each
 * of them has a life off the battlefield that keeps coming up. Brix has a
 * crusher called Mabel; Okoro his act; Rook a clerk, Perkins, and a form for
 * everything; Harrow hounds; Varga a brass band; Kessra a courtyard of
 * statues; Vane a Mother; Rattle a crew of Steves; Wren a chair kept for
 * you; Pell cameras, and Denise.
 */

import type { CommanderId } from "./commanders";
import { OVERDRIVE_LINES, type OverdriveTrigger } from "./overdriveLines";

/**
 * What a line answers. "Their" is the commander's side, "player" yours.
 * - `intro`: the entrance card, before the fight.
 * - `playerHitsWalker`: you hit their Walker (under 3 damage).
 * - `playerBigHit`: you hit their Walker for 3 or more.
 * - `playerDestroysMech`: you destroyed one of their mechs.
 * - `theyDestroyMech`: they destroyed one of yours.
 * - `theyHitWalkerHard`: they hit your Walker for 3 or more.
 * - `stalkerRevealed`: one of their Stalkers (or Shades) shows itself
 *   (you hit it, or found it).
 * - `lowHull`: their Walker is at 30% or less (once a battle).
 * - `playerLowHull`: yours is (once a battle).
 * - `playerBigOrder`: you played an order costing 2 or more (0.9.0).
 * - `theyOrder`: they played an order (0.9.0).
 * - `playerOverdrive`, `theyOverdrive`: either side's Overdrive (0.30.0);
 *   the lines are in ./overdriveLines.ts.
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
  | "idle"
  | OverdriveTrigger;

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
  // Appended: a line's pick hashes its trigger's place here.
  "playerOverdrive",
  "theyOverdrive",
];

export interface CommanderVoice {
  /** A few words on who they are (the entrance and the tap-to-read card). */
  personality: string;
  lines: Record<Trigger, readonly string[]>;
  /** Typed out, line by line, as their Walker goes down. */
  defeat: readonly string[];
  /** Other last words, for the ones you beat most (0.59.0). */
  moreDefeats?: readonly (readonly string[])[];
  /** Over your loss: one of these. */
  victory: readonly string[];
}

export const COMMANDER_VOICES: Record<CommanderId, CommanderVoice> = {
  brix: {
    personality: "Scrapyard bully",
    lines: {
      ...OVERDRIVE_LINES.brix,
      intro: [
        "Mabel! Company! That's my crusher. She's hungry.",
        "I've had bigger Walkers than you stuck in my teeth.",
        "Nice Walker. I'll give you six bucks for it.",
        "Park it anywhere. You won't be driving it home.",
      ],
      playerHitsWalker: [
        "Hey! I just hammered that dent OUT!",
        "Oh, you scratched it. Now it's got character.",
        "That's coming out of your deposit.",
        "My mother hits harder. She's ninety. She's a welder.",
      ],
      playerBigHit: [
        "OW! Right in the good half!",
        "Hey! That bit was holding the other bits on!",
        "Okay! Now I'm gonna need my other gloves.",
        "Something fell off. Nobody tell me what.",
      ],
      playerDestroysMech: [
        "Hey! I spent a whole lunch break on that one!",
        "Aw, he was two payments from being mine.",
        "You break it, you bought it. Cash only.",
        "Leave it there. I'll sell it back to you.",
      ],
      theyDestroyMech: [
        "And into the pile it goes. Next!",
        "Ha! I'll get eleven bucks for that.",
        "Oops. Was that one load-bearing?",
        "Don't cry. It's a coffee table now.",
      ],
      theyHitWalkerHard: [
        "Knock knock! It's the scrapyard!",
        "Oh, that sounded expensive!",
        "You felt that in your fillings, didn't ya?",
        "That panel wasn't doing much. Now it's mine.",
      ],
      stalkerRevealed: [
        "Who left that there? Me? I'm a genius.",
        "Okay, you found him. He's shy.",
        "Sneaky? Me? I'm wearing a hubcap.",
        "That's not hiding. That's just parked weird.",
      ],
      lowHull: [
        "It's fine! It runs better on fire!",
        "Hold together, baby. I'll buy you new bolts.",
        "That's not smoke. That's, uh, flavour.",
        "I got tape. I got so much tape.",
      ],
      playerLowHull: [
        "Hear that rattle? Sounds like money to me.",
        "Mabel can smell you from here.",
        "You're mostly holes now. Great for parts.",
        "I already cleared you a spot in the yard.",
      ],
      playerBigOrder: [
        "Whoa, hey, nobody said there'd be reading!",
        "You got a permit for that? I don't either.",
        "Ooh, fancy! What's that, a coupon?",
        "Where'd you get that? Do they have more?",
      ],
      theyOrder: [
        "Found this under a truck. Let's see what it does!",
        "I read half the instructions. Stand back.",
        "This one had a warning label. I ate it.",
        "Somebody threw this out! Can you believe it?",
      ],
      idle: [
        "Take your time. I charge by the hour.",
        "You're thinking so loud I can hear the gears.",
        "Mabel's warmed up. I'm just saying.",
        "I had a sandwich when we started. Where's my sandwich?",
      ],
    },
    defeat: [
      "Aw, nuts.",
      "Okay. Okay. You can have the yard.",
      "Be nice to Mabel.",
    ],
    moreDefeats: [
      [
        "That's it. I'm selling the yard.",
        "I'm not selling the yard.",
        "Same time next week?",
      ],
      ["Hey, Mabel. Don't look.", "She looked."],
      ["You know what? Keep the doors.", "I stole them anyway."],
    ],
    victory: [
      "Say hi to Mabel for me. Crunch!",
      "That's not a Walker anymore. That's inventory.",
      "No hard feelings. Plenty of hard edges, though.",
    ],
  },
  okoro: {
    personality: "Sly trickster",
    lines: {
      ...OVERDRIVE_LINES.okoro,
      intro: [
        "Good evening! One of us is about to disappear.",
        "Half my army is a lie. Guess which half.",
        "Do sit down. The exits are painted on.",
        "For my first trick, I'll need a volunteer. Hello!",
      ],
      playerHitsWalker: [
        "Oh! You found the real one. Beginner's luck.",
        "A hit! How very honest of you.",
        "Careful, darling. That's rented.",
        "You touched the scenery. One never touches the scenery.",
      ],
      playerBigHit: [
        "Ow! That was not in rehearsal!",
        "You broke the mirror. That's seven years, you know.",
        "The dove was in there! Ah. The dove is fine.",
        "Rude! Very rude. Magnificent, but rude.",
      ],
      playerDestroysMech: [
        "Was it real? I honestly can't remember.",
        "You sawed him in half! I usually fake that.",
        "He'll be back for the second act.",
        "Oh dear. That one was somebody's nephew.",
      ],
      theyDestroyMech: [
        "And poof! Don't look for it. Truly.",
        "Now you see it. Well. You did.",
        "Is this your card? It was your card.",
        "Check behind your ear. No? Then it's gone.",
      ],
      theyHitWalkerHard: [
        "Surprise! From the smoke, with love.",
        "You were watching the wrong hand, darling.",
        "That part, I'm afraid, was completely real.",
        "Oh, your face! Hold that. Somebody paint it.",
      ],
      stalkerRevealed: [
        "You found one. Sure it's the only one?",
        "Ah. You weren't meant to look up yet.",
        "Yes, yes, it was behind the curtain. Well done.",
        "Never applaud the assistant. It goes to their head.",
      ],
      lowHull: [
        "The fire's part of the act. Keep clapping.",
        "Nobody panic. I've escaped from worse. Once.",
        "The smoke machine's working beautifully, isn't it?",
        "I'd take a bow, but my legs have come off.",
      ],
      playerLowHull: [
        "You're fading, darling. And I haven't touched a thing.",
        "Your Walker's wobbling. Ooh, is it going to cry?",
        "Don't go yet! We've nearly reached the good part.",
        "Any last requests? I do a lovely ballad.",
      ],
      playerBigOrder: [
        "Oh, you do magic too? How sweet.",
        "I saw the string. Everyone saw the string.",
        "Ooh, sparkly. Who does your lighting?",
        "A card up your sleeve! I keep mine in yours.",
      ],
      theyOrder: [
        "Pick a card. Any card. Not that one.",
        "Nothing up my sleeve. It's already behind you.",
        "And now, the trick behind the trick.",
        "Watch closely. Closer. Oh, you've missed it.",
      ],
      idle: [
        "Count my mechs. Now count again.",
        "One of us is imaginary. I do hope it isn't you.",
        "Hear that silence? I paid extra for it.",
        "I've sawn better pilots than you in half.",
      ],
    },
    defeat: ["No tricks.", "That one was all you.", "Is this your card?"],
    moreDefeats: [
      [
        "And now, I vanish.",
        "I said, now I vanish.",
        "Somebody get the curtain.",
      ],
      ["Bravo. Truly.", "I shall tell everyone I let you."],
      [
        "The hat's on fire.",
        "There was a rabbit in that hat.",
        "He's fine. He's driving.",
      ],
    ],
    victory: [
      "And for my final trick, you!",
      "Thank you! Same time tomorrow? Bring a Walker.",
      "You were a marvellous volunteer. They all were.",
    ],
  },
  rook: {
    personality: "Perfectionist on the iron line",
    lines: {
      ...OVERDRIVE_LINES.rook,
      intro: [
        "You are four seconds early. I have noted it.",
        "My line has never been broken. It has been dusted.",
        "Stand up straight. You are about to lose.",
        "I have measured this battlefield. Twice. It was short.",
      ],
      playerHitsWalker: [
        "That was not on the schedule.",
        "A scuff. On a Tuesday. Unbelievable.",
        "I had just signed off that armour.",
        "Please fire only at the marked area. There isn't one.",
      ],
      playerBigHit: [
        "That was structural! I have a chart of it!",
        "No. No, no. That goes against the drawings.",
        "Perkins! Fetch the large form! The large one!",
        "You have ruined my symmetry!",
      ],
      playerDestroysMech: [
        "There is a gap in my line. I can feel it.",
        "That mech was ironed this morning.",
        "He was third from the left. Now nobody is.",
        "I will write to its mother. She was a forklift.",
      ],
      theyDestroyMech: [
        "Removed. Correctly, and on schedule.",
        "It was untidy. It is tidier now.",
        "One fewer. The numbers are rounder this way.",
        "Swept. Perkins, you may put the broom away.",
      ],
      theyHitWalkerHard: [
        "Textbook. I wrote the textbook.",
        "Dead centre. I would accept nothing else.",
        "You will find that dent is perfectly square.",
        "That is how it is done. Take notes.",
      ],
      stalkerRevealed: [
        "That unit was hidden by the book. Page nine.",
        "You were not cleared to see that.",
        "It was lurking in regulation posture, I assure you.",
        "Found? Then it was not crouching properly.",
      ],
      lowHull: [
        "Damage is within limits. I have moved the limits.",
        "The line holds. The line is holding. Hold, line!",
        "I am perfectly calm. It is written on my hand.",
        "On fire is not the same as untidy.",
      ],
      playerLowHull: [
        "Your Walker is leaning. It is very distracting.",
        "I have filled in your defeat. Sign at the bottom.",
        "That armour would fail inspection. So would you.",
        "You are shedding bolts. Pick those up.",
      ],
      playerBigOrder: [
        "That is not in the manual. I would know.",
        "You are improvising. I feel unwell.",
        "Was that approved? By whom? Spell it.",
        "I am adding a page about you.",
      ],
      theyOrder: [
        "Stamped, signed and delivered. Mostly delivered.",
        "Section four. My favourite section.",
        "An order was given. Observe how it is followed.",
        "Perkins, the red folder. Thank you, Perkins.",
      ],
      idle: [
        "Everything is exactly where it should be. Except you.",
        "I ironed the flag while you were thinking.",
        "A wall does not hurry. I have asked it.",
        "Your pause has been logged under weather.",
      ],
    },
    defeat: [
      "The line is... not a line.",
      "Perkins. Strike out the word never.",
      "Thank you, Perkins.",
    ],
    moreDefeats: [
      [
        "I have lost.",
        "That cannot be right. Check it again.",
        "Perkins says it is right.",
      ],
      ["This will be a very long form.", "Perkins. Sharpen the good pencil."],
      [
        "You were untidy from start to finish.",
        "It worked.",
        "I shall need to lie down. Straight.",
      ],
    ],
    victory: [
      "The line held. I barely had to glare.",
      "Order is restored. Mind the wet paint.",
      "You lost neatly. I appreciate that.",
    ],
  },
  harrow: {
    personality: "Cold hunter",
    lines: {
      ...OVERDRIVE_LINES.harrow,
      intro: [
        "I've been here since Tuesday. You walk loudly.",
        "Good. You came the way I thought you would.",
        "The birds went quiet when you arrived. So did I.",
        "Don't mind the hounds. They've already eaten. Mostly.",
      ],
      playerHitsWalker: [
        "A scratch. I've had worse from brambles.",
        "You bite. Good. The quiet ones bore me.",
        "Hm. I'll remember where you were standing.",
        "That's one. I only ever allow one.",
      ],
      playerBigHit: [
        "That one went in deep. Well shot.",
        "Ah. So you're not the rabbit.",
        "I felt that. The hounds felt that.",
        "Now I'll have to take you seriously. Pity.",
      ],
      playerDestroysMech: [
        "She was a good hound. You'll hear the others.",
        "One snare sprung. You've no idea how many I set.",
        "I'll bury that one myself. After.",
        "You found it. It wanted you to.",
      ],
      theyDestroyMech: [
        "It never heard me. They never do.",
        "Quick and clean. I do have manners.",
        "Leave it where it fell. It warns the rest.",
        "It was caught at breakfast. It just hadn't noticed.",
      ],
      theyHitWalkerHard: [
        "There's the soft spot. There's always a soft spot.",
        "You flinched left. You always flinch left.",
        "Straight through. I barely had to breathe out.",
        "You're leaking. That makes this easier.",
      ],
      stalkerRevealed: [
        "So you do look up, now and then.",
        "You've seen one. That's how the others like it.",
        "Well spotted. It's been behind you an hour.",
        "Eyes like an owl. I've eaten owl.",
      ],
      lowHull: [
        "I've been colder than this. I've been worse than this.",
        "Wounded. Now we both know how it feels.",
        "Shh. Listen. That's me, not falling over.",
        "An old wolf still has one good bite.",
      ],
      playerLowHull: [
        "You're limping. I can hear it in the gears.",
        "Sit down a while. Everyone does, at the end.",
        "The trail's fresh. The trail's very fresh.",
        "It's getting dark for you. I like the dark.",
      ],
      playerBigOrder: [
        "Hm. You've been out here before.",
        "Clever. The clever ones make better stories.",
        "That was loud. The whole forest heard you.",
        "So that's what you were saving. Thank you.",
      ],
      theyOrder: [
        "I set this one last night. Mind your foot.",
        "Hold still. It's only the wind. Mostly.",
        "One whistle. That's all it takes.",
        "You've been standing on it for some time.",
      ],
      idle: [
        "Take your time. I once waited nine days for a goose.",
        "I like this part. Nobody else likes this part.",
        "The quiet isn't empty. I've counted.",
        "You hum when you think. Did you know?",
      ],
    },
    defeat: [
      "Well tracked.",
      "I never heard you coming.",
      "Look after the hounds.",
    ],
    moreDefeats: [
      [
        "So that's what it's like.",
        "Being the rabbit.",
        "Hm. I don't care for it.",
      ],
      ["Go on. Take the trail.", "You've earned the good half."],
      ["Nine days I waited for that goose.", "It beat me too."],
    ],
    victory: [
      "There. Stay down. It's easier lying down.",
      "You ran well. You didn't run far.",
      "I'll leave a space for you on the wall.",
    ],
  },
  varga: {
    personality: "Bombastic gunner",
    lines: {
      ...OVERDRIVE_LINES.varga,
      intro: [
        "BEHOLD! No, behold HARDER! I'm over HERE!",
        "I brought nine cannons and a brass band!",
        "They said it couldn't be louder! They were FIRED!",
        "Cover your ears! No, wait! I want you to HEAR this!",
      ],
      playerHitsWalker: [
        "HOW DARE YOU! I was posing!",
        "A ping! A PING! I've had louder soup!",
        "You dented the MOUSTACHE! It's only painted on, but STILL!",
        "That plate was a gift! From ME! To ME!",
      ],
      playerBigHit: [
        "My GOOD side! They're both my good side!",
        "The medals! Somebody count the MEDALS!",
        "That HURT! And the whole band SAW it!",
        "AAGH! Marvellous shot! I'm FURIOUS!",
      ],
      playerDestroysMech: [
        "GONE! And so young! He was nearly a WEEK old!",
        "I shall build him a statue! Of ME! Weeping!",
        "Fine! I have more! I have embarrassingly more!",
        "Play something sad! No! LOUDER!",
      ],
      theyDestroyMech: [
        "KA-BOOM! Did the painter get that?",
        "Another one for the ceiling mural!",
        "HA! It went UP! They never go UP!",
        "That's not wreckage! That's CONFETTI!",
      ],
      theyHitWalkerHard: [
        "DIRECT HIT! Ring the bell! RING it!",
        "They felt that one in the VILLAGE!",
        "BOOM! Ahhh. It never gets old!",
        "Was that too loud? GOOD!",
      ],
      stalkerRevealed: [
        "Sneaking? I can't even WHISPER!",
        "He was hiding? In MY army? In THAT hat?",
        "You found him! He was meant to JUMP OUT!",
        "Subtlety! I tried it once! HATED it!",
      ],
      lowHull: [
        "I'm not on fire! I'm RADIANT!",
        "Retreat? I can't even SPELL it!",
        "A mere flesh wound! In my BOILER!",
        "If I go, I go with the FULL ORCHESTRA!",
      ],
      playerLowHull: [
        "Hark! Your Walker's wheezing! What a lovely tune!",
        "You're falling to bits! In FRONT of people!",
        "Cue the finale! Cue the SECOND finale!",
        "One sneeze and you're done! And I have a COLD!",
      ],
      playerBigOrder: [
        "HA! Now THAT'S a bang! Who's your supplier?",
        "Showing off? In front of ME? The NERVE!",
        "I've had bigger explosions at BREAKFAST!",
        "Stop that! You're upstaging me!",
      ],
      theyOrder: [
        "INCOMING! With my COMPLIMENTS!",
        "Light the fuse! Light ALL the fuses!",
        "And a ONE, and a TWO, and a BOOM!",
        "This one's got my FACE on it!",
      ],
      idle: [
        "SILENCE! Hm. I don't care for it!",
        "I'm posing! Take your time! THIS is my angle!",
        "The band is only paid until six! Do HURRY!",
        "Have I mentioned my guns? They all have NAMES!",
      ],
    },
    defeat: [
      "Defeated! DEFEATED! Listen to that echo!",
      "Play me out, boys.",
      "Louder.",
    ],
    victory: [
      "VICTORY! Strike up the band! Both bands!",
      "Weep not! You lost to the BEST! And the LOUDEST!",
      "I'm going to need a bigger balcony!",
    ],
  },
  kessra: {
    personality: "Ice-cold Warlord of the last fortress",
    lines: {
      ...OVERDRIVE_LINES.kessra,
      intro: [
        "You climbed all this way to kneel. How thorough.",
        "Come in. Close the gate. You won't need it again.",
        "I have already won. You are here for the details.",
        "My fortress has one door. You have used it.",
      ],
      playerHitsWalker: [
        "A snowflake. How brave of it.",
        "Was that a knock? Nobody is home for you.",
        "Adorable. Do it again.",
        "I have felt worse from the draught.",
      ],
      playerBigHit: [
        "Hm. That one I felt.",
        "Good. I had begun to think I was alone.",
        "You have cracked the ice. Look down.",
        "Careful. I may start to remember your name.",
      ],
      playerDestroysMech: [
        "I do not count soldiers. I count winters.",
        "He knew the cold. Now he is part of it.",
        "Take it. I have a whole mountain of them.",
        "Enjoy that. It is the warmest you will be.",
      ],
      theyDestroyMech: [
        "Gone, like breath on a window.",
        "That will look lovely in the courtyard.",
        "It froze before it fell. They often do.",
        "One fewer to feed. You are welcome.",
      ],
      theyHitWalkerHard: [
        "Feel that? That is only October.",
        "The cold always finds the crack.",
        "You may shout. The snow is very discreet.",
        "Every blow arrives. None of them hurry.",
      ],
      stalkerRevealed: [
        "You have found a shadow. I own the night.",
        "That one was for you to find.",
        "Clever. Now you know there are others.",
        "My shadows kneel too. Look closely.",
      ],
      lowHull: [
        "You have my attention. You will wish you did not.",
        "Ice is loudest just before you fall through.",
        "This wall has stood nine hundred years. So will I.",
        "So. Somebody finally brought a fire.",
      ],
      playerLowHull: [
        "Your Walker is shivering. It understands.",
        "Lie down. The snow is softer than it looks.",
        "I have kept a plinth for you. It is quite small.",
        "Hush. This is how winter ends everything.",
      ],
      playerBigOrder: [
        "A spark. I do so enjoy putting them out.",
        "You saved that for me? I am almost touched.",
        "Interesting. It changes nothing.",
        "Loud things do not last up here.",
      ],
      theyOrder: [
        "I do not repeat myself. I rarely need to.",
        "The fortress heard me. So did the mountain.",
        "There. Now let it snow.",
        "I gave that order yesterday. You are just in time.",
      ],
      idle: [
        "Take your time. I have buried quicker.",
        "I have seen this battle before. I was bored then, too.",
        "Do you hear that? That is nobody coming.",
        "Think carefully. It may be your last warm thought.",
      ],
    },
    defeat: [
      "So this is what warm feels like.",
      "Open the gate.",
      "Let them see who did it.",
    ],
    victory: [
      "There. Now you match the others.",
      "It was over when you knocked.",
      "Sleep. Spring is only a rumour.",
    ],
  },
  vane: {
    personality: "Arrogant old-money marshal",
    lines: {
      ...OVERDRIVE_LINES.vane,
      intro: [
        "Ah. A visitor. Do use the side entrance.",
        "I shan't get up. This won't take long.",
        "My family was winning before yours had shoes.",
        "Do wipe your feet. That's a very old battlefield.",
      ],
      playerHitsWalker: [
        "Mind the brass. It's older than your country.",
        "A scuff. Somebody will be dismissed for that.",
        "How terribly common of you.",
        "Did you mean to do that? Oh, you did. How sweet.",
      ],
      playerBigHit: [
        "That was an heirloom! So was the one behind it!",
        "I felt that. One isn't supposed to feel things.",
        "Good heavens. Right in the east wing.",
        "I'll have the bill sent to you. Sit down first.",
      ],
      playerDestroysMech: [
        "Quite replaceable. Unlike your dignity.",
        "That was one of the cheap ones. To me, they all are.",
        "He served us for generations. What was his name?",
        "Do tidy that up before luncheon.",
      ],
      theyDestroyMech: [
        "Sweep that away, would someone?",
        "I thought it was already broken. It had that look.",
        "One less eyesore. You may thank me in writing.",
        "Was it expensive? No. No, I can see that.",
      ],
      theyHitWalkerHard: [
        "That, dear, is what old money sounds like.",
        "Do excuse my cannon. It has no manners.",
        "You've dropped something. I believe it's your arm.",
        "Shall I do that again? I shall.",
      ],
      stalkerRevealed: [
        "One of ours, in the shrubbery? How embarrassing.",
        "He isn't hiding, dear. He's staff.",
        "You weren't meant to see the servants.",
        "Do pretend you didn't notice. I always do.",
      ],
      lowHull: [
        "I'm not losing. I'm allowing you a turn.",
        "Somebody fetch my second Walker. The comfortable one.",
        "The ceiling is on the floor. How modern.",
        "If Mother asks, I was winning.",
      ],
      playerLowHull: [
        "Shall I call you a tow? Do they come out this far?",
        "Your Walker sounds terribly poor.",
        "Do fall that way. The lawn's just been done.",
        "There, there. Losing builds character. I'm told.",
      ],
      playerBigOrder: [
        "Oh, a trick. How middle-class.",
        "Did you save up for that? You did, didn't you.",
        "Cheap, loud and effective. Like my cousin.",
        "I have people who do that for me.",
      ],
      theyOrder: [
        "One rings the little bell, and things explode.",
        "Orders from the top. That's me, dear.",
        "Fetch the good cannon. No. The good one.",
        "I signed something this morning. I believe this is it.",
      ],
      idle: [
        "Do hurry. I'm expected at something.",
        "I've seen portraits move faster. We have one that does.",
        "I'm not bored. This is simply my face.",
        "Take your time. I can always buy more.",
      ],
    },
    defeat: [
      "There's been some mistake.",
      "Somebody tell Mother I was unwell.",
      "Extremely unwell.",
    ],
    victory: [
      "Well. That was brief. Somebody see them out.",
      "Don't look so glum. You lost to your betters.",
      "Run along. Mind the gravel, it's imported.",
    ],
  },
  rattle: {
    personality: "Gleeful show-off",
    lines: {
      ...OVERDRIVE_LINES.rattle,
      intro: [
        "Rattlers! LOOK! Somebody actually showed UP!",
        "I brought eleven mechs! And snacks! Mostly snacks!",
        "Okay, so I haven't slept, and I have a ROCKET!",
        "No brakes, no plan, no problem! Let's GO!",
      ],
      playerHitsWalker: [
        "Ooh! That tickled! Do the other side!",
        "HEY! That paint's still WET!",
        "Was that a warm-up? Tell me that was a warm-up!",
        "Free dent! I LOVE a free dent!",
      ],
      playerBigHit: [
        "WHOA! I saw my WHOLE LIFE! It was AWESOME!",
        "OW! Ow! Okay! RESPECT! But OW!",
        "My eyebrows! Are they on? Somebody check!",
        "I'm on FIRE! GOOD fire! And also FIRE fire!",
      ],
      playerDestroysMech: [
        "Nooo! Not Steve! It's okay! I've got more Steves!",
        "He went how he lived! REALLY fast!",
        "Dibs on the wheels! I called dibs!",
        "That was the COOLEST way to go! So jealous!",
      ],
      theyDestroyMech: [
        "SMASHED it! Did anybody film that? ANYBODY?",
        "Ha! It went everywhere! EVERYWHERE!",
        "Boom! Done! Bye! Who's next, who's next?",
        "Oh, that's going on a T-shirt!",
      ],
      theyHitWalkerHard: [
        "The crowd goes WILD! I'm the crowd! WOOO!",
        "Right in the FACE! Sorry! Not sorry!",
        "Oh man, your FACE! Do that again!",
        "Floor it! FLOOR IT! Haha! YES!",
      ],
      stalkerRevealed: [
        "We have sneaky guys? Since WHEN?",
        "Surprise! He's been holding that in for AGES!",
        "Aw, you found him! He was being SO quiet!",
        "Hiding's over, buddy! Make some NOISE!",
      ],
      lowHull: [
        "Everything's flashing red! It's SO pretty!",
        "Smoke means it's working! Right? RIGHT?",
        "I can fix this! I've got gum!",
        "Don't stop NOW! This is the best bit!",
      ],
      playerLowHull: [
        "You're shaking! Is that the BASS?",
        "One more! One more! ONE MORE!",
        "Your Walker sounds like a kazoo!",
        "Ooh, you're gonna go off like a FIREWORK!",
      ],
      playerBigOrder: [
        "WHAT was that? Where do I GET one?",
        "Hey! Showing off is MY thing!",
        "Okay, that was cool. I hate that it was cool.",
        "Big play! BIG play! Boo! But also YAY!",
      ],
      theyOrder: [
        "What does THIS button do? LET'S FIND OUT!",
        "Hold my snacks! HOLD MY SNACKS!",
        "Watch THIS! No hands! NO HANDS!",
        "This is a TERRIBLE idea! I LOVE it!",
      ],
      idle: [
        "Come on, come on, come on, come ON!",
        "I had three ideas while you blinked. Two were fire.",
        "Why are we stopping? I HATE stopping!",
        "I did a donut while you were thinking. TWO donuts!",
      ],
    },
    defeat: ["Okay. That. Was. AWESOME.", "Again? Again! AGAIN!"],
    victory: [
      "We WON? We WON! Somebody throw something!",
      "Too fast, too loud, too GOOD! Rematch?",
      "You were SO good! I was just GOODER!",
    ],
  },
  wren: {
    personality: "Humble, apologetic, eerily calm",
    lines: {
      ...OVERDRIVE_LINES.wren,
      intro: [
        "Oh. Sorry. I've been here the whole time.",
        "Don't get up. I've already let myself in.",
        "I made tea. It's behind you. So am I.",
        "Hello. I'm afraid I know how this one ends.",
      ],
      playerHitsWalker: [
        "Oh. That's alright. I was in the way.",
        "Mm. Thank you. I was getting sleepy.",
        "No harm done. Well. A little harm.",
        "Don't apologise. You weren't going to. That's fine.",
      ],
      playerBigHit: [
        "Oh dear. That was rather a lot.",
        "Ow. Sorry. That was very loud of me.",
        "Goodness. You've let the light in.",
        "I'm fine. That part of me wasn't important.",
      ],
      playerDestroysMech: [
        "It's alright. It was never really here.",
        "Oh. We'll set a place for it tonight.",
        "It says it forgives you. I'm less sure.",
        "That one was shy. Now it's shyer.",
      ],
      theyDestroyMech: [
        "I'm so sorry. It didn't feel a thing. I did ask.",
        "Shh. There. It's quiet now.",
        "Oh, it's gone. I'd only just learned its name.",
        "Sorry. I did wave first. Nobody ever sees.",
      ],
      theyHitWalkerHard: [
        "Sorry. Did that hurt? It sounded like it hurt.",
        "I'll be gentler next time. I always say that.",
        "Oh no. Was that the bit you needed?",
        "Please forgive the noise. I so rarely make any.",
      ],
      stalkerRevealed: [
        "Oh, you can see it. Most people can't.",
        "It's been standing there since you arrived.",
        "Caught. How lovely. It gets so lonely.",
        "Don't stare. It'll want to come home with you.",
      ],
      lowHull: [
        "I think I'll sit down. You carry on.",
        "It's only fire. It'll get tired.",
        "I'm not leaving. I just get harder to see.",
        "Oh. I can see right through myself.",
      ],
      playerLowHull: [
        "You sound tired. Shall I get the lights?",
        "Nearly over. You're being so brave.",
        "Your Walker's crying. No, that's oil. Sorry.",
        "I could hold your hand, if you like.",
      ],
      playerBigOrder: [
        "Oh, that was clever. I'll pretend I didn't see.",
        "That was very bright. I've gone all spotty.",
        "Well done. No, really. I'm only a little hurt.",
        "You've been saving that. I did wonder.",
      ],
      theyOrder: [
        "Sorry. This next part isn't very nice.",
        "It's only small. It's only dark.",
        "Don't turn round. It's better if you don't.",
        "I'll whisper it, so it doesn't sting.",
      ],
      idle: [
        "Take your time. I'm not anywhere else.",
        "Listen. Hear that? No. Nor do I.",
        "I counted your breaths. You're doing very well.",
        "It's peaceful, isn't it? It won't last. Sorry.",
      ],
    },
    defeat: [
      "Oh. Well done.",
      "I'll just be over here.",
      "You won't notice me.",
    ],
    victory: [
      "There. All quiet. I'm sorry it had to be me.",
      "I'll turn the lights off on my way out.",
      "You fought so well. I've kept you a chair.",
    ],
  },
  pell: {
    personality: "Paranoid surveillance chief",
    lines: {
      ...OVERDRIVE_LINES.pell,
      intro: [
        "Don't speak. This channel's bugged. I bugged it.",
        "I've watched four thousand of your turns. You sigh a lot.",
        "You're six minutes late. What happened on the stairs?",
        "I have a file on you. The file has a file.",
      ],
      playerHitsWalker: [
        "Logged. Time-stamped. Taken personally.",
        "I knew you'd do that. I knew it just now.",
        "Who told you I'd be sitting here?",
        "Interesting. You blinked before you fired.",
      ],
      playerBigHit: [
        "That wasn't in the file! WHY wasn't it in the file?",
        "Who leaked my hull plans? Was it Denise?",
        "I had EYES on that! I had nine eyes on that!",
        "Nobody is supposed to know about that panel!",
      ],
      playerDestroysMech: [
        "We've lost camera six! Nobody touch camera seven!",
        "It knew too much. How convenient. For YOU.",
        "Pull the tapes. No, the OTHER tapes.",
        "That was my best agent! Or yours. I was checking.",
      ],
      theyDestroyMech: [
        "Target gone. File closed. File shredded. What file?",
        "It was going to do that on Thursday anyway.",
        "You never saw that. It never happened. Sign here.",
        "Deleted. But I kept a copy.",
      ],
      theyHitWalkerHard: [
        "I've known about that weak spot for months.",
        "Smile! That one's going in the archive.",
        "Predicted, to the second. I didn't sleep.",
        "You left that open. You left your window open, too.",
      ],
      stalkerRevealed: [
        "That's one of mine? Nobody TOLD me!",
        "You weren't cleared to see that! Un-see it!",
        "He's undercover! He WAS undercover!",
        "Camera nine found him first. For the record.",
      ],
      lowHull: [
        "Seal the bunker! Is that the bunker? Seal THAT!",
        "Every screen is red. That's a colour. It's fine.",
        "It's an inside job. I'm the only one inside.",
        "Someone's feeding you my data. Denise!",
      ],
      playerLowHull: [
        "Your hull looks bad. Your pulse looks worse.",
        "I've seen this tape. I know how it ends.",
        "I can count your bolts from orbit. It's a low number.",
        "You're about to say oh no. There. You mouthed it.",
      ],
      playerBigOrder: [
        "Rewind that! Enhance it! What IS that?",
        "That wasn't in my briefing! I WROTE my briefing!",
        "Who authorised that? Don't look at each other!",
        "New behaviour. I don't like new behaviour.",
      ],
      theyOrder: [
        "That's classified. So is the crater.",
        "Initiating something. I can't tell you what. Duck.",
        "Press the button. No, the one behind the painting.",
        "It's need to know. And you're about to.",
      ],
      idle: [
        "You're very quiet. What are you telling them?",
        "I'm not paranoid. Everyone says so. Behind my back.",
        "Don't look at the lamp. Why did you look at the lamp?",
        "I've turned off camera three. Or somebody has.",
      ],
    },
    defeat: [
      "Rewind it.",
      "There. Right there.",
      "So Denise was telling the truth.",
    ],
    victory: [
      "Just as I predicted. I predicted the other one, too.",
      "File closed. We never met. Nice shoes.",
      "I saw this ending on day one. I watched it twice.",
    ],
  },
};
