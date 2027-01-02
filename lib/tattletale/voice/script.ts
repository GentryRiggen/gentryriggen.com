import type { ClueKind, Odd, RoomId, SpotKind, UseId } from "../types";
import { ABOARD } from "./aboard";
import { ANSWERS } from "./answers";
import { CLANK_WORDS } from "./clank";
import { FRONT } from "./front";
import { TOGETHER_WORDS } from "./together";
import { WHAT } from "./what";
import { BONES } from "./bones";
import { WHYS } from "./whys";

/**
 * Everything that is said. Gran talks to herself, and the house (`tell-`,
 * `how-`, `night-`) talks to you. What is heard is what is written: nothing
 * else is ever put into a line, so no number and no name.
 *
 * `what-` (what.ts) is for somebody looking round, `net-` (together.ts) for
 * playing together, `answer-` (answers.ts) for a thing that was poked,
 * `clank-` (clank.ts) for the armoury, `bones-` (bones.ts) for the museum, `front-` and `to-` (front.ts) for the
 * title, `why-` and `end-` (whys.ts) for the photo when a round is over.
 *
 * The screens ask for a cue, never for a line; the version not heard for
 * longest comes. After a change run `npm run voices:tattletale`.
 */
export type Speaker = "gran" | "house";

/** Only done to things on the boat: aboard.ts. */
type AboardUse = "roll" | "coil" | "try" | "feed" | "peer" | "squeeze";

/** What she says when a clue sends her off. */
const CLUES: Record<`clue-${Exclude<ClueKind, "feet">}`, readonly string[]> = {
  "clue-wrong": [
    "That doesn't live there, dear.",
    "Now, who put that there?",
    "Not in that room, thank you very much.",
  ],
  "clue-many": [
    "One too many. I do count, you know.",
    "I'd remember buying that many.",
    "I counted those this morning.",
  ],
  "clue-moved": [
    "That was over there.",
    "Somebody's been moving my things.",
    "I never left it there.",
  ],
  "clue-again": [
    "That one? Again?",
    "I know all your tricks.",
    "You do like being those.",
  ],
  "clue-door": [
    "I shut that door. I know I did.",
    "Someone was in a hurry.",
    "Doors don't open themselves.",
  ],
  "clue-prints": [
    "Little footprints. On my clean floor!",
    "Well, well. Muddy feet.",
    "Those feet went that way.",
  ],
  "clue-place": [
    "Now, who left that lying there?",
    "That's an odd place for it.",
    "Nobody puts it there.",
  ],
  "clue-hunch": ["I wonder.", "Just a feeling.", "Let me try that one."],
  "clue-dog": ["What have you found, Biscuit?", "Good dog. Show me."],
  "clue-noise": ["I heard that.", "What was that?", "Old ears. Good ears."],
  "clue-stir": [
    "Did that just move?",
    "Furniture doesn't walk.",
    "Keep still when I'm looking at you.",
  ],
  "clue-giggle": [
    "I know that giggle.",
    "Chairs don't giggle.",
    "Aha! Somebody's ticklish.",
  ],
  "clue-lost": [
    "There was something there. I'm sure of it.",
    "Gone! How strange.",
  ],
};

/** What she says to her things, and perhaps to you. */
const USES: Record<`use-${Exclude<UseId, AboardUse>}`, readonly string[]> = {
  "use-sit": ["Oh, my knees.", "I'll just sit down a moment."],
  "use-switch": ["Let's have some light.", "On. Off. On. There."],
  "use-pour": ["A little tea.", "Cold. That's odd."],
  "use-drop": ["In you go, umbrella."],
  "use-water": ["Drink up, dear.", "You look thirsty."],
  "use-hug": ["Who's a good bear?", "You've put on weight, bear."],
  "use-bin": ["Trash goes in there."],
  "use-wind": ["Tick tock. That's better."],
  "use-read": ["Where was I? Ah. The dragon."],
  "use-squeak": ["Squeak. Every time."],
  "use-plump": ["Nice and fluffy."],
  "use-dust": ["Dust, dust, dust."],
  "use-shake": ["No spiders. Good."],
  "use-knock": ["Sounds ripe to me."],
  "use-play": ["I've still got it.", "I never could play."],
  "use-hang": ["My hat lives there."],
  "use-spin": ["Round and round. Stop. Peru!"],
  "use-dress": ["Green is your color."],
  "use-rock": ["Giddy up, horsey!"],
  "use-sweep": ["Sweep, sweep, sweep."],
};

const GRAN = {
  ...CLUES,
  ...USES,
  ...ABOARD.gran,
  hello: [
    "No peeking. That goes for me, too.",
    "Off you go, dear. I'm not looking.",
    "Eyes shut. Be nice to my teapots.",
    "Right. I'll count, and you disappear.",
  ],
  /**
   * While she counts, and seldom (counting.ts). No numbers: she would seem to
   * skip some. And she can't see and mustn't help, so no hints.
   */
  aside: [
    "I'm not peeking, dear.",
    "Now, where are my glasses?",
    "I can hear you thinking.",
    "No breaking anything, please.",
    "I do like this bit.",
    "I can be patient. I can.",
    "It's very dark in here.",
    "Careful, sweetie.",
    "I'm putting my detective face on.",
    "Too late for the bathroom now.",
  ],
  hurry: [
    "In a hurry, are we?",
    "Faster? All right, dear.",
    "Hold on to your hat.",
  ],
  ready: ["Ready or not, here I come!", "Here I come, ready or not!"],
  call: [
    "Come out, come out, wherever you are!",
    "Where are you hiding, dear?",
    "I know you're in here somewhere.",
    "Yoo-hoo! Anybody home?",
    "Somebody's being very, very quiet.",
  ],
  lean: ["Hmm. What's this?", "Let me see."],
  oops: ["Just what it looks like.", "Oops. Excuse me."],
  fooled: [
    "Somebody fooled me.",
    "Oh, that was clever.",
    "Fooled. Me, of all people.",
  ],
  doubt: ["Oh no. Not that trick again.", "Nobody would be that silly."],
  check: ["Nobody in here.", "Not in there. Oh, fiddlesticks."],
  bluff: ["Nobody in here. Off I go."],
  gasp: ["There you are!", "Aha!", "Found you!"],
  tag: ["Got you! One. Two. Three.", "Tag! Off you go. One. Two. Three."],
  lost: ["Now, where have you got to?", "Quick little feet."],
  secret: ["So that's how you do it."],
  caught: [
    "Got you, sweetie. Cocoa?",
    "Gran one. Furniture zero.",
    "You made a very good one.",
  ],
  kettle: [
    "All right, you win. Come out!",
    "I give up, dear. The cocoa's ready.",
  ],
  home: ["Home free! Well, look at you!", "Home already? Oh, you're fast!"],
} as const;

/** What gave you away. */
const TOLD: Record<
  `told-${Exclude<ClueKind, "place" | "feet"> | Odd | "saw" | "spot"}`,
  readonly string[]
> = {
  "told-wrong": ["That doesn't live there. She knows her own house."],
  "told-many": ["One too many. She counts."],
  "told-moved": ["It stood somewhere else before. She remembers."],
  "told-again": ["You've been that before. She remembers."],
  "told-door": ["You ran, and the door stayed open. It told on you."],
  "told-prints": ["Your feet were wet. The floor told on you."],
  "told-floor": ["That lives on a table. She saw it on the floor."],
  "told-way": ["Right in the way. Nobody leaves things there."],
  "told-alone": ["All alone in the middle. That looked odd."],
  "told-hunch": ["She only had a feeling. Bad luck."],
  "told-dog": ["Biscuit was pleased to see you. Too pleased."],
  "told-noise": ["You were loud, and she listens."],
  "told-stir": ["You moved, and she was looking."],
  "told-giggle": ["The giggle got out."],
  "told-lost": ["It was there, and then it wasn't. She noticed."],
  "told-spot": ["She took a look in there, just in case."],
  "told-saw": ["She saw you. You were being you."],
};

/** What you made the house say. */
const LIED: Record<
  `lied-${Exclude<ClueKind, "feet"> | "any"}`,
  readonly string[]
> = {
  "lied-wrong": ["You put that there. She went for it."],
  "lied-many": ["One too many, and she picked the real one."],
  "lied-moved": ["You moved it, and she blamed it."],
  "lied-again": ["She was so sure that was you."],
  "lied-door": ["You left that door open for her."],
  "lied-prints": ["Your footprints told her a fib."],
  "lied-place": ["An odd place, she thought. It wasn't you."],
  "lied-hunch": ["She had a feeling. A wrong one."],
  "lied-dog": ["Biscuit only wanted his ball."],
  "lied-noise": ["The noise was there. You weren't."],
  "lied-stir": ["Something moved. Not you."],
  "lied-giggle": ["She thought that one giggled."],
  "lied-lost": ["Gone, she thought. It wasn't you."],
  "lied-any": ["She poked the real one."],
};

/** What she did to you, and never knew. */
const USED: Record<`used-${Exclude<UseId, AboardUse>}`, readonly string[]> = {
  "used-sit": ["She sat on you. She never knew."],
  "used-switch": ["She tried to switch you on."],
  "used-pour": ["She poured you. You had no tea."],
  "used-drop": ["She put an umbrella in you."],
  "used-water": ["She watered you. You didn't even grow."],
  "used-hug": ["She hugged you. She thought you were the bear."],
  "used-bin": ["She put her trash in you."],
  "used-wind": ["She wound you up. You didn't tick."],
  "used-read": ["She read you. Nice pictures."],
  "used-squeak": ["She squeezed you, and you didn't squeak."],
  "used-plump": ["She fluffed you up."],
  "used-dust": ["She dusted you, and you didn't sneeze."],
  "used-shake": ["She shook you for spiders."],
  "used-knock": ["She knocked on you. You kept quiet."],
  "used-play": ["She played a tune on you."],
  "used-hang": ["She hung her hat on you."],
  "used-spin": ["She spun you right round."],
  "used-dress": ["She put a coat on you."],
  "used-rock": ["She took you for a ride."],
  "used-sweep": ["She swept the floor with you."],
};

const HOUSE = {
  ...TOLD,
  ...LIED,
  ...USED,
  ...WHAT,
  ...ABOARD.house,
  ...TOGETHER_WORDS,
  ...FRONT,
  ...ANSWERS,
  ...CLANK_WORDS,
  ...WHYS,
  ...BONES,
  "tell-doubted": ["It was you. She wouldn't believe it."],
  "tell-never": ["She was this close. She never noticed."],
  "tell-swap": ["You took its place. She never noticed."],
  "tell-shelf": ["Just where it belongs. She never noticed."],
  "tell-cover": ["Tucked away, and so quiet. Clever."],
  "tell-kin": ["One more of the same. She never noticed."],
  "tell-home": ["And you ran for it."],
  // What to do, as it comes up: one at a time, five words at the most, and
  // never what a button in plain view says already.
  "how-pocket": ["These are yours tonight."],
  "how-be": ["Tap one to be it."],
  "how-hide": ["Tap a place to hide."],
  "how-hiding": ["Find a good hiding place."],
  "how-drag": ["Drag one where it fits."],
  "how-next": ["Now be something else."],
  "how-still": ["Now stay still."],
  "how-room": ["Tap your room to go in."],
  // In your room, as a thing.
  "how-slide": ["Drag yourself."],
  "how-turn": ["Turn the wheel."],
  "how-look": ["Look around first."],
  "how-breathe": ["Hold on, then let go."],
  "how-balance": ["Keep the cup level."],
  "how-titters": ["Catch all the giggles!"],
  "how-sneeze": ["Finger under your nose!"],
  "how-run": ["Run, and hide again!"],
  "how-clock": ["Run home! Tap the clock!"],
  "how-walk": ["Tap where to go."],
  "how-put": ["Tap where it should go."],
  "in-drag": ["Drag to move."],
  "in-look": ["Two fingers look around."],
  "in-go": ["Tap to walk."],
  "in-turn": ["Drag to look around."],
  "night-1": ["Gran knows where everything lives."],
  "night-2": ["Tonight, she has counted some things."],
  "night-3": ["Tonight, she remembers."],
  "night-4": [
    "Tonight, Biscuit is awake. And you have two chances, not three.",
  ],
  "night-5": ["Tonight, she only pretends to leave."],
  "night-6": ["Tonight, all of it. Quicker."],
} as const;

const ONES = [
  "",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty"];
export const numberWord = (n: number): string =>
  n < 20
    ? ONES[n]
    : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`;

export type GranCue = keyof typeof GRAN;
export type HouseCue = keyof typeof HOUSE;
export type Cue = GranCue | HouseCue;

export const SCRIPT: Readonly<Record<Cue, readonly string[]>> = {
  ...GRAN,
  ...HOUSE,
};
export const speakerOf = (cue: Cue): Speaker =>
  cue in GRAN ? "gran" : "house";

/** What she learns about a clue that fooled her, in her notebook. */
export const NOTES: Record<ClueKind, string> = {
  wrong: "Things get moved about. Look twice.",
  many: "One too many may be one of mine.",
  moved: "What moved may be nothing.",
  again: "Not the same trick. Not every time.",
  door: "Never trust a door.",
  prints: "Never trust a footprint.",
  place: "Things end up in odd places.",
  hunch: "A feeling is only a feeling.",
  dog: "Never trust Biscuit.",
  noise: "Never trust a squeak.",
  stir: "My eyes play tricks.",
  giggle: "Things giggle. Apparently.",
  lost: "Things come and go.",
  feet: "Curtains swing. Feet don't.",
};

export const SPOT_NAMES: Record<SpotKind, string> = {
  curtain: "Behind the curtain",
  table: "Under the table",
  sofa: "Behind the sofa",
  coats: "In the coats",
  understairs: "Under the stairs",
  bath: "Behind the shower curtain",
  screen: "Behind the screen",
  sacks: "Behind the sacks",
  armchair: "Behind the armchair",
  den: "In the blanket fort",
  theatre: "Behind the puppet theater",
  bunk: "Under the bunk",
  counter: "Behind the counter",
  sail: "Behind the sail",
  flags: "Behind the flags",
};

export const ROOM_NAMES: Record<RoomId, string> = {
  pantry: "In the pantry",
  kitchen: "In the kitchen",
  hall: "In the hall",
  living: "In the living room",
  bathroom: "In the bathroom",
  landing: "In the upstairs hall",
  bedroom: "In my bedroom",
  children: "In the children's room",
  attic: "In the attic",
  bunks: "In the bunk room",
  washroom: "In the washroom",
  galley: "In the ship's kitchen",
  stores: "In the storeroom",
  captain: "In the captain's cabin",
  foyer: "By the bell",
  saloon: "In the lounge",
  sundeck: "On the sun deck",
  wheelhouse: "In the wheelhouse",
  chartroom: "In the map room",
};
