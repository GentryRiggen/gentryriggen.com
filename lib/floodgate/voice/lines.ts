import type { FindId, Goal, ValleyId } from "../types";

/**
 * Everything the narrator says. `say` is what was recorded: change one and run
 * `node scripts/quiz/run.mjs floodgate-voice` (clips.test.ts minds that).
 * `caption` is what the screen shows, with its picture-book spelling.
 */
export interface Line {
  readonly say: string;
  readonly caption: string;
  /** A how-to or a hint gives way; a find or a win doesn't. */
  readonly matters?: true;
}

const line = (caption: string, say = caption): Line => ({ caption, say });
const big = (caption: string, say = caption): Line => ({
  caption,
  say,
  matters: true,
});

const HELLO: Record<`hello-${ValleyId}`, Line> = {
  "hello-creek": line("Dry Creek. It hasn't rained for ages."),
  "hello-canyon": line("Red Canyon. Everything's thirsty. Even the rocks."),
  "hello-volcano": line("Hot Rock Island. Mind the lava. It's lava."),
  "hello-beach": line("Castle Beach. The tide's coming. It always does."),
};

const HOW = {
  "first-gate": line("Pull the big lever. Go on."),
  "first-dig": line("Now dig the river a path."),
  "how-dig": line("Drag to dig. Water takes the lowest way."),
  "how-pile": line("Pile up earth. The river will nibble it."),
  "how-stone": line("Stone. The river can't stand stone."),
  "how-boom": line("Tap to blast. Then stand well back."),
  "how-toy": line("Drop something in. See if it floats."),
  "first-flood": line("Here it comes. All of it."),
  "no-earth": line("That's all the earth you've got."),
  "put-back": line("Good as new. Try it another way."),
  "lava-water": big("Lava meets water. Hello, new rock."),
} satisfies Record<string, Line>;

const THIRSTY: Record<`thirsty-${Goal["drawn"]}`, Line> = {
  "thirsty-wheel": line("That mill has stopped. It wants a river."),
  "thirsty-fountain": line("The fountain's dry. Send it some water."),
  "thirsty-pond": line("That pond has lost its water."),
  "thirsty-field": line("That field would love a drink."),
  "thirsty-oasis": line("Those palms are thirsty. Dig them a stream."),
  "thirsty-moat": line("A castle needs a moat. A moat needs water."),
  "thirsty-lamp": line("The lighthouse is dark. Somebody should get there."),
  "thirsty-steps": line("Lava and water make rock. Build some steps."),
  "thirsty-rockpool": line("The rock pools are empty. The sea could help."),
};

const FOUND: Record<`find-${FindId}`, Line> = {
  "find-trex": big(
    "A T. rex! Teeth as big as bananas.",
    "A tee rex! Teeth as big as bananas."
  ),
  "find-minecart": big("A mine cart! The gold's gone. I checked."),
  "find-mammoth": big("A mammoth! A furry flap kept its bottom warm."),
  "find-pharaoh": big("A pharaoh! They were buried with snacks for later."),
  "find-pot": big("A very old pot! No cookies. I looked."),
  "find-rocket": big("A rocket! It went up. Then it came down."),
  "find-submarine": big("A submarine! The one boat that sinks on purpose."),
  "find-stonehead": big("A stone head! The real ones have bodies underground."),
  "find-treasure": big("Buried treasure! Real pirates hardly ever did that."),
  "find-anchor": big("An anchor! Somewhere, a ship is still drifting."),
  "find-whale": big(
    "Whale bones! A blue whale's tongue weighs as much as an elephant."
  ),
  "find-bottle": big("A message in a bottle! It says: nice digging."),
};

const SAID = {
  "done-1": big("There it goes!"),
  "done-2": big("Look at that. It works."),
  "done-3": big("Perfect. As if you'd planned it."),
  "done-4": big("Awake at last. It says thank you."),
  "awake-creek": big("Everything's awake. Dry Creek needs a new name."),
  "awake-canyon": big("Red Canyon's turning green. That was you."),
  "awake-volcano": big("The lamp is lit. The whole island's awake."),
  "awake-beach": big("Castle Beach is full. Of water, mostly."),
  "burst-1": line("And there goes the dam."),
  "burst-2": line("Well. It was a good dam."),
  "burst-3": line("That was holding something back."),
  "burst-4": line("The river says no."),
  "burst-5": line("Nobody could have stopped that. Probably."),
  "edge-1": line("Over the edge. Safe travels."),
  "edge-2": line("And it's off the map."),
  "edge-3": line("That's a long way down."),
  "edge-4": line("There's always one that wants to leave."),
  "hold-start": big("Keep the town dry. Build something."),
  "hold-ready": line("Ready? Let it come."),
  "held-1": big("It held! The next one's bigger."),
  "held-2": big("Still dry. Who built this?"),
  "held-3": big("Dry as toast. Here comes more."),
  "over-1": big("Wet feet in town. So close."),
  "over-2": big("The town's going to need towels."),
  "hold-best": big("Your best yet. The town is clapping."),
} satisfies Record<string, Line>;

export const LINES = { ...HELLO, ...HOW, ...THIRSTY, ...FOUND, ...SAID };
export type LineId = keyof typeof LINES;
export const LINE_IDS = Object.keys(LINES) as LineId[];
export const captionOf = (id: LineId): string => LINES[id].caption;

/** Lines that can stand in for each other: `burst-1` may come out as another. */
const kinOf = (id: LineId): readonly LineId[] => {
  const stem = /^(\D+)-\d+$/.exec(id)?.[1];
  return stem
    ? LINE_IDS.filter((other) => new RegExp(`^${stem}-\\d+$`).test(other))
    : [id];
};

/** Nothing is said again within this long. */
export const AGAIN_MS = 4 * 60_000;

/**
 * Which line to say when `id` is asked for: itself or one of its kin, the one
 * not heard for longest. Null when all of them were heard just now.
 */
export function lineToSay(
  id: LineId,
  heardAt: ReadonlyMap<LineId, number>,
  now: number
): LineId | null {
  const heard = (one: LineId) => heardAt.get(one) ?? -Infinity;
  let pick: LineId = id;
  for (const one of kinOf(id)) if (heard(one) < heard(pick)) pick = one;
  return now - heard(pick) < AGAIN_MS ? null : pick;
}
