import type { BoonId, FindId, ThingId, ValleyId } from "../types";

/**
 * The narrator's script. She is dry and brief, and talks to the grown-up a
 * little over the player's head. 3 to 9 words. No cheering, no lessons, and
 * what she says of the real world is true.
 *
 * The screens and `when.ts` ask for a cue, never for a line: what is heard
 * often has many versions, and the one not heard for longest comes. After a
 * change run `node scripts/quiz/run.mjs floodgate-voice` (a test minds that).
 */
export interface Line {
  /** What is recorded. */
  readonly say: string;
  /** What the screen shows, in its picture-book spelling. */
  readonly caption: string;
}
export type Said = string | Line;

const OPEN = {
  "hello-creek": [
    "Dry Creek. It hasn't rained for ages.",
    "Dry Creek. The ducks have moved out.",
    "Dry Creek. At least the name's honest.",
  ],
  "hello-canyon": [
    "Red Canyon. Everything's thirsty. Even the cactus.",
    "Red Canyon. A river made this. Slowly.",
    "Red Canyon. It could do with some green.",
  ],
  "hello-volcano": [
    "Hot Rock Island. They meant the name.",
    "Two rivers here. Only one is water.",
    "Hot Rock Island. Newer than it looks.",
  ],
  "hello-beach": [
    "Castle Beach. The tide's coming. It always does.",
    "Castle Beach. The sea wants its sand back.",
    "Castle Beach. Bring a spade. Bring two.",
  ],
} satisfies Record<`hello-${ValleyId}`, readonly Said[]>;

const HOW = {
  "first-gate": ["There's a river behind that gate. Let it out."],
  "still-gate": ["The brass handle. Pull it down."],
  "first-dig": ["Now dig the river a path."],
  "how-dig": ["Drag to dig. Water takes the lowest way."],
  "how-pile": ["Earth makes dams. The river nibbles them."],
  "how-stone": ["Stone. The river has to go round."],
  "how-boom": ["Tap to blast. Stand well back."],
  "how-toy": ["Drop something in. See if it floats."],
  "first-flood": ["Here it comes. All of it."],
  "first-tank": ["Shut the gate, it fills. Wait longer, get more."],
  "first-rock": ["That's rock. Digging won't do it. Boom will."],
  "first-close": ["Come in close for a finer cut."],
  "how-depths": ["Dark is deep. Pale is high."],
  "lava-water": ["Lava meets water. Hello, new rock."],
} satisfies Record<string, readonly Said[]>;

/** What a place wants, when its pin is tapped or nothing has woken for long. */
const WANTS: Record<`wants-${ValleyId}-${string}`, readonly Said[]> = {
  "wants-creek-mill": ["The mill has stopped. It wants a river."],
  "wants-creek-fountain": ["Somebody never finished that ditch. You could."],
  "wants-creek-pond": ["The pond needs the water higher. Try a dam."],
  "wants-creek-pumpkins": ["Thirsty pumpkins. There's a rock in their canal."],
  "wants-creek-sawmill": ["The sawmill's up high. Save up some river."],
  "wants-canyon-pool": ["That pool's right under the falls. Handy."],
  "wants-canyon-far": ["Dig to the palms. The sand digs back."],
  "wants-canyon-shelf": ["That one's on a shelf. Raise the river."],
  "wants-canyon-mine": ["Rocks in front of the mine. Boom."],
  "wants-canyon-garden": ["A step too high. Let the river pile up."],
  "wants-volcano-pond": ["The pond's on the stream. Open the gate."],
  "wants-volcano-fountain": ["The village fountain's dry. Dig a ditch to it."],
  "wants-volcano-lamp": ["The lighthouse needs a road. Lava makes good road."],
  "wants-volcano-steps": ["The steps are out. The lava's plugged, up top."],
  "wants-volcano-field": ["That field's above the stream. Raise the stream."],
  "wants-beach-pond": ["The stream runs right through the pond. Start there."],
  "wants-beach-moat": ["A castle needs a moat. The sea's right there."],
  "wants-beach-mill": ["The mill's behind the dunes. Lift the water over."],
  "wants-beach-pool": ["There's rock between it and the sea. For now."],
  "wants-beach-field": ["That one's up high. Save it a big wave."],
};

/** The first time it wakes; later it is one of `done`. */
const WOKE: Record<`woke-${ValleyId}-${string}`, readonly Said[]> = {
  "woke-creek-mill": ["The mill's turning. Bread by Tuesday."],
  "woke-creek-fountain": ["The fountain's playing. It still remembers how."],
  "woke-creek-pond": ["A pond again. The ducks will hear."],
  "woke-creek-pumpkins": ["The pumpkins have had a drink. Stand back."],
  "woke-creek-sawmill": ["The sawmill's going. So much for the quiet."],
  "woke-canyon-pool": ["Shade and water. You may sit down."],
  "woke-canyon-far": ["An oasis. A real one. You can check."],
  "woke-canyon-shelf": ["Water on a shelf. Don't tell the plumber."],
  "woke-canyon-mine": ["The wheel's turning at the mine. Still no gold."],
  "woke-canyon-garden": ["A garden on a cliff. Don't step back."],
  "woke-volcano-pond": ["A pond on a volcano. Why not."],
  "woke-volcano-fountain": ["The village has water. And, nearby, lava."],
  "woke-volcano-lamp": ["The lamp's lit. That's one less shipwreck."],
  "woke-volcano-steps": ["Brand new rock. Still warm. Don't sit."],
  "woke-volcano-field": ["That'll grow. Old ash makes good soil."],
  "woke-beach-pond": ["A pond, ten steps from the sea. Luxury."],
  "woke-beach-moat": ["Now that's a proper castle."],
  "woke-beach-mill": ["The mill's turning. Sand in the bread, though."],
  "woke-beach-pool": ["A rock pool. Somewhere, a crab approves."],
  "woke-beach-field": ["Vegetables by the sea. Slightly salted."],
};

const FOUND: Record<`find-${FindId}`, readonly Said[]> = {
  "find-trex": [
    {
      caption: "A T. rex. Teeth as long as bananas.",
      say: "A tee rex. Teeth as long as bananas.",
    },
  ],
  "find-minecart": ["A mine cart. The gold's gone. I checked."],
  "find-mammoth": ["A mammoth. A furry flap kept its bottom warm."],
  "find-pharaoh": ["A pharaoh. They packed snacks for the afterlife."],
  "find-pot": ["A very old pot. No cookies. I looked."],
  "find-rocket": ["A rocket. It went up. Then it came down."],
  "find-submarine": ["A submarine. The one boat that sinks on purpose."],
  "find-stonehead": ["A stone head. The real ones have bodies."],
  "find-treasure": ["Buried treasure. Real pirates mostly just spent it."],
  "find-anchor": ["An anchor. Somewhere, a ship is still drifting."],
  "find-whale": ["Whale bones. It breathed air, like you."],
  "find-bottle": ["A message in a bottle. It says: nice digging."],
};

const VALLEY = {
  done: [
    "There it goes.",
    "Look at that. It works.",
    "As if you'd planned it.",
    "Awake at last. It says thank you.",
    "That's one less thirsty thing.",
    "It hasn't done that for years.",
    "There. That only took a river.",
    "You'd think it had never been dry.",
    "Good. It was getting embarrassing.",
    "The river did the work. You did the thinking.",
  ],
  last: [
    "One left. It's always the awkward one.",
    "Just the one left. The hard one.",
    "One to go. Somebody saved it for last.",
  ],
  "awake-creek": [
    "Everything's awake. Dry Creek needs a new name.",
    "That's all of them. Tell the ducks.",
  ],
  "awake-canyon": [
    "Red Canyon's gone green. That was you.",
    "All awake. Even the cactus looks pleased.",
  ],
  "awake-volcano": [
    "The whole island's awake. Still hot, though.",
    "All awake. The volcano is pretending not to notice.",
  ],
  "awake-beach": [
    "Castle Beach is full. Of water, mostly.",
    "All awake. The crabs are holding a party.",
  ],
  peek: [
    "Hello. That's no rock.",
    "Something's sticking out of the ground there.",
    "That's an odd shape for a stone.",
    "Somebody left something down there. Keep going.",
  ],
  rock: [
    "Still rock. It won't get softer.",
    "You've scratched it. That's about all.",
    "It's been there longer than you have.",
    "Rock again. Go round, or go boom.",
  ],
  undo: [
    "That never happened.",
    "Taken back. The river won't tell.",
    "Good. I didn't like to say.",
    "Gone. We won't speak of it.",
  ],
  "put-back": [
    "Good as new. Try it another way.",
    "As it was. Nobody saw a thing.",
    "Dry again. Sorry, ducks.",
    "Back to the beginning. Rivers don't get that.",
  ],
} satisfies Record<string, readonly Said[]>;

/** Who lives there: `engine/life.ts` has the same animals. */
const ANIMALS = {
  "back-creek": [
    "Here come the sheep. Word gets around.",
    "The ducks are back. They're not paying rent.",
  ],
  "back-canyon": [
    "Goats. They'll eat the scenery.",
    "Look who heard about the water.",
  ],
  "back-volcano": [
    "Pigs on a volcano. Nobody's asked them why.",
    "Somebody's come down for a drink.",
  ],
  "back-beach": [
    "Here come the crabs. Sideways.",
    "The gulls are back. Hide your lunch.",
  ],
  "afloat-creek": [
    "Sheep can swim. They don't advertise it.",
    "The sheep's fine. It does this every flood.",
  ],
  "afloat-canyon": [
    "Goats can swim. They'd rather climb.",
    "Not bothered at all. Look at that face.",
  ],
  "afloat-volcano": [
    "Pigs are good swimmers. Really.",
    "That pig is having a lovely time.",
  ],
  "afloat-beach": [
    "The crabs haven't even noticed.",
    "A flood. The crabs call it Tuesday.",
  ],
} satisfies Record<`${"back" | "afloat"}-${ValleyId}`, readonly Said[]>;

const RIVER = {
  tank: [
    "It's getting heavy back there.",
    "The river's piling up behind the gate.",
    "Something's creaking. That'll be the gate.",
    "All that river, and nowhere to go.",
    "It's still coming. You just can't see it.",
    "I'd stand to one side.",
  ],
  full: [
    "That's full. Whenever you're ready.",
    "Full. The gate would like a word.",
    "It won't hold any more. No hurry.",
    "That's a whole river in there.",
    "Full to the top. After you.",
    "Nobody lean on the gate.",
  ],
  surge: [
    "That had been waiting a while.",
    "You did ask for a flood.",
    "So that's what was behind the gate.",
    "The valley's had its wash.",
    "Well. That's one way to water it.",
    "I think that was all of it.",
    "Anyone need a towel?",
    "That'll have found the gaps.",
    "It's in a better mood now.",
  ],
  small: [
    "A small one. Wait longer for a big one.",
    "Somebody was in a hurry.",
    "A modest flood. Very polite.",
    "That was more of a rinse.",
  ],
  burst: [
    "And there goes the dam.",
    "Well. It was a good dam.",
    "The river says no.",
    "Nobody could have stopped that. Probably.",
    "Water always finds the weak bit.",
    "It held right up until it didn't.",
    "The river had other plans.",
    "So that's where the crack was.",
    "Beavers mend theirs every night.",
    "That was holding something back.",
    "Some dams just want to be rivers.",
  ],
  edge: [
    "Over the edge. Safe travels.",
    "And it's off the map.",
    "That's a long way down.",
    "There's always one that wants to leave.",
    "Somebody downstream is in for a surprise.",
    "It'll be missed. Briefly.",
    "Gone. It didn't even wave.",
    "Past the edge, it's somebody else's.",
    "One less thing to tidy up.",
  ],
} satisfies Record<string, readonly Said[]>;

/** Some things deserve their own goodbye. */
const GOODBYE = {
  "edge-piano": ["There goes the piano. No more lessons."],
  "edge-duck": ["The duck meant to do that."],
  "edge-toilet": ["Flushed. In a manner of speaking."],
  "edge-gnome": ["The gnome always wanted to travel."],
  "edge-bathtub": ["The bathtub has left. Nobody was in it."],
  "edge-house": ["That was a house. Everybody was out."],
  "edge-outhouse": ["The outhouse. It was empty. I checked."],
} satisfies Partial<Record<`edge-${ThingId}`, readonly Said[]>>;

const YEARS = {
  "years-start": [
    "Keep the town dry. Build something.",
    "A town and a river. Keep them apart.",
    "The town's nervous. Build it a dam.",
  ],
  come: [
    "Here it comes. Nobody move.",
    "This one's bigger. They all are.",
    "Let's see what you've built.",
    "Quiet, please. River coming through.",
    "Ready or not. It isn't asking.",
  ],
  held: [
    "It held. Who built this?",
    "Dry as toast. For now.",
    "Not a wet sock in town.",
    "The town slept through that.",
    "Held. The river's gone to get friends.",
    "Dry feet all round. Carry on.",
    "It leaned a bit. It's fine.",
    "Somebody should give you a hard hat.",
    "That dam's earning its keep.",
  ],
  over: [
    "Wet feet in town. So close.",
    "The town's going to need towels.",
    "Well, the gardens needed it.",
    "Everybody's upstairs. They're fine. Slightly damp.",
    "The river wins that one. Wind it back.",
    "It came in without knocking.",
    "Dams are hard. Ask a beaver.",
    "Swimming lessons in town today. Free.",
    "The cats saw it coming.",
    "It found the front door.",
  ],
  best: [
    "Three drops. The town is clapping.",
    "Perfect. Somebody write it down.",
    "Three drops. They're naming the dam after you.",
  ],
  wet: [
    "Oh. That's somebody's carpet.",
    "It's found a door.",
    "That's the wrong side of the door.",
    "Somebody's slippers are floating.",
  ],
  grow: [
    "Somebody wants to move in. Where to?",
    "New neighbours. Pick them a spot.",
    "Another house. River view, or dry feet?",
    "Better view by the river. Also, more river.",
  ],
  year: [
    "The next one's bigger. They always are.",
    "Another year, another river.",
    "The river's had a year to think about it.",
    "New year. Same river. More of it.",
  ],
  "years-over": [
    "Six years. The town's still here. Thanks to you.",
    "That's the last flood. They'll put up a statue.",
  ],
  "no-earth": [
    "That's all the earth you've got.",
    "Out of earth. Dig some up.",
    "Empty. The river's noticed.",
  ],
} satisfies Record<string, readonly Said[]>;

const BOONS: Record<`boon-${BoonId}`, readonly Said[]> = {
  "boon-cart": ["A cartload of earth. Somebody's garden, I think."],
  "boon-masons": ["Masons. Stone costs no more than earth now."],
  "boon-sandbags": ["Sandbags. The doors can stand more water."],
  "boon-clay": ["Clay. The river hates the taste."],
  "boon-pumps": ["Pumps. A little water in town won't matter."],
  "boon-spade": ["A bigger spade. Twice the earth."],
};

const DARE = {
  three: [
    "Three drops. You've done this before.",
    "Not a swipe wasted.",
    "Perfect. I'd have used more.",
    "Three drops. That's all there are.",
    "That's how the river would've done it.",
  ],
  two: [
    "Two drops. There's a shorter way.",
    "Nearly perfect. That's the annoying kind.",
    "Two drops. The river enjoyed it.",
    "That'll do nicely. It could be shorter.",
  ],
  one: [
    "Done. The long way round.",
    "One drop. It still counts.",
    "It worked. We needn't count the swipes.",
    "You got there. So did the river.",
  ],
  lost: [
    "Not that way, then.",
    "The river had a better idea.",
    "Oh well. Water does that.",
    "That didn't go to plan.",
    "Nobody saw. Have another go.",
    "Close. The river doesn't do close.",
    "Now we know what doesn't work.",
    "It seemed a good idea upstream.",
  ],
  again: [
    "Once more, from the top.",
    "The river doesn't mind. Go on.",
    "Same again. Different, though.",
    "The first go was practice.",
  ],
  "all-dares": ["All six. The valley's run out of dares."],
} satisfies Record<string, readonly Said[]>;

/** The town as it grows. What it wishes for is said in the wish's own words. */
const TOWN = {
  "rank-1": [
    "Somebody's put the kettle on. It's a hamlet.",
    "A hamlet. That's a village with fewer biscuits.",
    "Lights in the windows. Somebody lives here again.",
  ],
  "rank-2": [
    "It's a village now. They've started complaining.",
    "A village. There's a school. Sorry.",
    "That's a village. It has its own gossip.",
  ],
  "rank-3": [
    "A whole town. It's got a clock and everything.",
    "It's a town. Somebody's already running for mayor.",
    "A town. You only brought the water.",
  ],
  "rank-4": [
    "A grand town. They've built a big wheel.",
    "It's a grand town. Mind the traffic.",
    "Grand. People send postcards from here now.",
  ],
  "rank-5": [
    "Not one empty bed. That was all you.",
    "Full house. The last one sleeps standing up.",
    "Everybody's home. Every single one of them.",
  ],
  granted: [
    "Just what they asked for. More or less.",
    "That'll keep them happy until Thursday.",
    "They wanted it. They got it. Well done.",
    "Somebody down there is very pleased.",
    "Word will get round that you do wishes.",
    "Done. They'll think of something else soon.",
    "They're telling everybody it was their idea.",
    "Lovely. They didn't even say please.",
    "That's the whole town in a good mood.",
  ],
  rebuilt: [
    "Good as new. They're getting quick.",
    "Back up again. Nobody even put down their tea.",
    "They've had practice at this.",
    "Same house, same spot. They're stubborn.",
    "Built it again. Slightly higher this time.",
  ],
  "folk-afloat": [
    "They've all got rubber rings. Sensible people.",
    "That's the bus to town today.",
    "Everybody's floating. Somebody brought a sandwich.",
    "They don't mind. It saves walking.",
  ],
} satisfies Record<string, readonly Said[]>;

export const SCRIPT = {
  ...OPEN,
  ...HOW,
  ...WANTS,
  ...WOKE,
  ...FOUND,
  ...VALLEY,
  ...ANIMALS,
  ...RIVER,
  ...GOODBYE,
  ...YEARS,
  ...BOONS,
  ...DARE,
  ...TOWN,
};
