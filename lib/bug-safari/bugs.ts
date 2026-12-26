/**
 * Every bug in the game. All of it is true: these facts are read aloud to a
 * child who will repeat them at dinner. Keep sentences short, say "bug" for
 * any small creature (snails and spiders too), and never make one scary.
 */

import { BACKYARD_BUGS, BACKYARD_IDS } from "./packs/backyard";
import { DESERT_BUGS, DESERT_IDS } from "./packs/desert";
import { GLOW_BUGS, GLOW_IDS } from "./packs/glow";
import { READY_TRICKS, type TrickId } from "./tricks";

export const PLACE_IDS = [
  "meadow",
  "beach",
  "backyard",
  "pond",
  "log",
  "night",
  "jungle",
  "desert",
] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

export const BUG_IDS = [
  "ladybug",
  "monarch",
  "bumblebee",
  "grasshopper",
  "mantis",
  "hermitcrab",
  "fiddlercrab",
  "sandhopper",
  "tigerbeetle",
  "globeskimmer",
  "dragonfly",
  "damselfly",
  "strider",
  "divingbeetle",
  "caddisfly",
  "pillbug",
  "stagbeetle",
  "snail",
  "jumpingspider",
  "stickinsect",
  "firefly",
  "lunamoth",
  "cricket",
  "orbweaver",
  "cicada",
  "morpho",
  "hercules",
  "leafcutter",
  "orchidmantis",
  "giraffeweevil",
  ...BACKYARD_IDS,
  ...DESERT_IDS,
  ...GLOW_IDS,
] as const;
export type BugId = (typeof BUG_IDS)[number];

/** How it gets about, which decides how it is found and caught. */
export type Way =
  /** Walks on the ground. */
  | "crawl"
  /** Walks, and springs away once while being caught. */
  | "hop"
  /** Flies about, resting on flowers. */
  | "fly"
  /** Skates on the pond, or swims in it. */
  | "water"
  /** Sits still somewhere special: a web, a twig, a tree trunk. */
  | "perch"
  /** Waits under a stone or a leaf until it is lifted. */
  | "hide";

/**
 * The second hint for the ones that sit still and match: where to look, but
 * never which one. (The first hint is the bug's own clue.)
 */
export const HIDEOUTS: Partial<Record<BugId, string>> = {
  mantis: "It likes tall green stems. Check every one, from top to bottom!",
  stickinsect:
    "It looks just like a twig. Check every branch. Which one has legs?",
  cicada: "It sits on tree bark, high or low. There's more than one tree!",
  orbweaver: "Look for a big round web shining in the moonlight.",
  orchidmantis: "Look at every orchid. One of the flowers has eyes!",
  inchworm:
    "It holds on tight and sticks out like a little green shoot. Look along the thin stems!",
  slug: "It loves wet wood. Look all over the fence, up high and down low!",
  thornbug:
    "It sits on a thorny stem. Look at every thorn. Which one has eyes?",
  leafinsect:
    "It hangs out with big green leaves just like it. Which leaf has legs?",
  deadleafbutterfly:
    "Look up! It hangs with its wings shut, among the crinkly brown leaves.",
};

/** A place on the body to tap. `at` names an anchor on the 3D model. */
export interface Spot {
  at: string;
  label: string;
  text: string;
}

export interface Bug {
  id: BugId;
  name: string;
  place: PlaceId;
  way: Way;
  /** Only met by this trick, never just walking about (see tricks.ts). */
  trick?: TrickId;
  /** Said for a bug not met yet. */
  clue: string;
  /** Three facts, opened by the first, second and third meeting. */
  secrets: readonly [string, string, string];
  spots: readonly Spot[];
  /** Where to look for a real one, kindly. */
  outside: string;
  legs: number;
  /** What it is, in a few words. */
  kind: string;
  /** Body length, or across the wings when `isSpan`, in millimetres. */
  sizeMm: number;
  isSpan?: boolean;
  /** "About as big as ...". */
  sizeLike: string;
}

export const BUGS: Readonly<Record<BugId, Bug>> = {
  ladybug: {
    id: "ladybug",
    name: "Ladybug",
    place: "meadow",
    way: "crawl",
    clue: "I'm small and round and red, with seven black spots.",
    secrets: [
      "A ladybug isn't really a bug. It's a beetle! Those red shells are covers that keep its wings safe.",
      "One hungry ladybug can eat fifty tiny plant pests in a day. Gardeners love them!",
      "When a ladybug is scared, stinky yellow juice comes out of its knees. Yuck! Birds leave it alone.",
    ],
    spots: [
      {
        at: "shell",
        label: "Wing covers",
        text: "These hard red covers pop open like doors. Soft wings are folded up inside.",
      },
      {
        at: "head",
        label: "Head",
        text: "See the white patches? They aren't its eyes. The real eyes are small and black.",
      },
      {
        at: "foot",
        label: "Sticky feet",
        text: "Tiny sticky hairs on its feet let it walk up a window, and even upside down.",
      },
    ],
    outside:
      "Look on roses and tall weeds in spring. Let one walk onto your finger!",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 7,
    sizeLike: "a pea",
  },
  monarch: {
    id: "monarch",
    name: "Monarch Butterfly",
    place: "meadow",
    way: "fly",
    clue: "I flutter on orange wings with black stripes.",
    secrets: [
      "Butterflies taste with their feet! A monarch stands on a leaf to find out if it's yummy.",
      "In autumn, monarchs fly all the way to Mexico. Some go three thousand miles!",
      "A baby monarch is a stripy caterpillar. It eats only one plant, called milkweed.",
    ],
    spots: [
      {
        at: "wing",
        label: "Wings",
        text: "The wings are covered in tiny scales, like dust. That's why we never touch them.",
      },
      {
        at: "tongue",
        label: "Curly tongue",
        text: "Its tongue is a long straw, rolled up in a curl. It unrolls to sip from flowers.",
      },
      {
        at: "antenna",
        label: "Antennae",
        text: "Butterflies have little knobs on the ends of their antennae. They use them to smell.",
      },
    ],
    outside: "Plant milkweed and flowers, and monarchs may come to visit you.",
    legs: 6,
    kind: "Insect, a butterfly",
    sizeMm: 95,
    isSpan: true,
    sizeLike: "a playing card",
  },
  bumblebee: {
    id: "bumblebee",
    name: "Bumblebee",
    place: "meadow",
    way: "fly",
    clue: "Bzzz! I'm round and fuzzy, with yellow stripes.",
    secrets: [
      "Bumblebees carry food home in baskets on their back legs. The yellow food is called pollen.",
      "On a cold morning, a bumblebee shivers to warm up its flying muscles.",
      "Bumblebees shake flowers with a loud buzz so the pollen falls out. That helps tomatoes grow!",
    ],
    spots: [
      {
        at: "fuzz",
        label: "Fuzzy coat",
        text: "The fuzz keeps it warm, and pollen sticks to it like crumbs on a sweater.",
      },
      {
        at: "basket",
        label: "Pollen basket",
        text: "This yellow lump is a ball of pollen. It's lunch for the baby bees at home.",
      },
      {
        at: "wing",
        label: "Wings",
        text: "Its wings flap about two hundred times every second. That's the buzz you hear!",
      },
    ],
    outside:
      "Watch them on flowers. They're gentle if you stay calm and don't touch.",
    legs: 6,
    kind: "Insect, a bee",
    sizeMm: 17,
    sizeLike: "a grape",
  },
  grasshopper: {
    id: "grasshopper",
    name: "Grasshopper",
    place: "meadow",
    way: "hop",
    clue: "I'm green like the grass. Boing! I have great big jumping legs.",
    secrets: [
      "A grasshopper can jump twenty times as long as its body. That's like you jumping over two school buses!",
      "Its ears aren't on its head. They're on the sides of its belly!",
      "Grasshoppers make music by rubbing their back legs on their wings, like a violin.",
    ],
    spots: [
      {
        at: "legs",
        label: "Jumping legs",
        text: "These big back legs bend and store up power, like a spring. Then, boing!",
      },
      {
        at: "eye",
        label: "Big eyes",
        text: "It has two big eyes, and three tiny extra ones. That's five eyes!",
      },
      {
        at: "mouth",
        label: "Mouth",
        text: "Its jaws go side to side, not up and down. Munch, munch, munch on grass.",
      },
    ],
    outside: "Walk slowly through long grass in summer and see who hops away.",
    legs: 6,
    kind: "Insect",
    sizeMm: 40,
    sizeLike: "your thumb",
  },
  mantis: {
    id: "mantis",
    name: "Praying Mantis",
    place: "meadow",
    way: "perch",
    clue: "I stand very still and hold my arms up. I can turn my head to look at you.",
    secrets: [
      "A mantis can turn its head to look over its shoulder. Hardly any other insect can do that!",
      "A praying mantis has just one ear, and it's in the middle of its chest.",
      "Baby mantises hatch all together, more than a hundred at once. They look like tiny grown-ups.",
    ],
    spots: [
      {
        at: "arms",
        label: "Folded arms",
        text: "It holds its arms like it's saying please. They're for grabbing dinner, very fast!",
      },
      {
        at: "eye",
        label: "Eyes",
        text: "Its eyes see how far away things are, just like yours do.",
      },
      {
        at: "wing",
        label: "Leaf wings",
        text: "Its folded wings look like a leaf. That's called camouflage. It means hiding by matching.",
      },
    ],
    outside:
      "Look on bushes at the end of summer. Look slowly, they hide well.",
    legs: 6,
    kind: "Insect",
    sizeMm: 75,
    sizeLike: "a sticky note",
  },
  hermitcrab: {
    id: "hermitcrab",
    name: "Hermit Crab",
    place: "beach",
    way: "crawl",
    clue: "I live at the beach, and I carry a borrowed house on my back.",
    secrets: [
      "It doesn't grow its own shell. It finds an empty one, and moves to a bigger one as it grows!",
      "Sometimes hermit crabs line up from big to small. Then they all swap shells!",
      "It breathes with gills, like a fish does. The gills must stay wet, so it loves damp places.",
    ],
    spots: [
      {
        at: "shell",
        label: "Borrowed shell",
        text: "A sea snail made this shell. The crab's soft back end curls up inside and holds on tight.",
      },
      {
        at: "claw",
        label: "Big claw",
        text: "One claw is bigger. When the crab hides, that claw shuts the door!",
      },
      {
        at: "eye",
        label: "Eyes on stalks",
        text: "Its eyes sit up high on stalks, so it can peek out of its shell.",
      },
    ],
    outside:
      "Look on the beach at low tide. Hold it low and gently, then put it back where you found it.",
    legs: 10,
    kind: "Crustacean, like crabs and shrimp",
    sizeMm: 40,
    sizeLike: "a ping-pong ball",
  },
  fiddlercrab: {
    id: "fiddlercrab",
    name: "Fiddler Crab",
    place: "beach",
    way: "crawl",
    clue: "I have one tiny claw and one giant claw. I wave the giant one!",
    secrets: [
      "Only the boys have a giant claw. They wave it at the girls, like saying: look at me!",
      "It eats the good bits out of the sand. Then it leaves the clean sand in tiny balls.",
      "If a fiddler crab loses its giant claw, it can grow a new one!",
    ],
    spots: [
      {
        at: "claw",
        label: "Giant claw",
        text: "This claw can be more than a third of its whole weight. Imagine an arm that heavy!",
      },
      {
        at: "spoon",
        label: "Little claw",
        text: "The little claw is its spoon. It scoops up sand to find tiny things to eat.",
      },
      {
        at: "eye",
        label: "Tall eyes",
        text: "Its eyes stand up on long stalks, to keep watch for danger.",
      },
    ],
    outside:
      "Look on muddy, sandy shores at low tide. Stand very still, and they'll come out of their holes.",
    legs: 10,
    kind: "Crustacean, like crabs and shrimp",
    sizeMm: 24,
    sizeLike: "a big coin",
  },
  sandhopper: {
    id: "sandhopper",
    name: "Sand Hopper",
    place: "beach",
    way: "hop",
    clue: "Boing! I hop about on the sand, near the old seaweed.",
    secrets: [
      "Some people call it a sand flea, but it isn't a flea. It's a cousin of crabs and shrimp!",
      "It sleeps all day, buried in the damp sand. At night it comes out to eat old seaweed.",
      "It can find its way to the sea by looking at the sun, and even the moon!",
    ],
    spots: [
      {
        at: "tail",
        label: "Springy tail",
        text: "It tucks its tail under its belly, then flicks it out. Boing!",
      },
      {
        at: "antenna",
        label: "Antennae",
        text: "These help it find its way by moonlight. Isn't that clever?",
      },
      {
        at: "back",
        label: "Bendy back",
        text: "Its back is made of many little plates, so it can bend and curl.",
      },
    ],
    outside:
      "At the beach, gently lift some old seaweed and see who hops. Then put it back.",
    legs: 14,
    kind: "Crustacean, like crabs and shrimp",
    sizeMm: 16,
    sizeLike: "a jelly bean",
  },
  tigerbeetle: {
    id: "tigerbeetle",
    name: "Tiger Beetle",
    place: "beach",
    way: "crawl",
    clue: "I'm a shiny beetle, and I run faster than you'd believe. Zoom!",
    secrets: [
      "It runs so fast that it can't see where it's going! It has to stop to look, then run again.",
      "When the sand is too hot, it stands up tall on its long legs to keep its body cool.",
      "The babies live in a hole in the ground. They close the door with their own flat heads!",
    ],
    spots: [
      {
        at: "legs",
        label: "Running legs",
        text: "Long, thin legs, made for running. Zoom, stop. Zoom, stop.",
      },
      {
        at: "eye",
        label: "Big eyes",
        text: "Its eyes are so big that its head is wider than its neck.",
      },
      {
        at: "shell",
        label: "Shiny shell",
        text: "Bronze with creamy squiggles. On the sand, that makes it hard to spot.",
      },
    ],
    outside:
      "On a sunny day, look on bare sand by the water. It flies off just ahead of your feet!",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 12,
    sizeLike: "a raisin",
  },
  globeskimmer: {
    id: "globeskimmer",
    name: "Globe Skimmer",
    place: "beach",
    way: "fly",
    clue: "I'm a golden dragonfly, and I travel over the sea.",
    secrets: [
      "This little dragonfly travels farther than almost any other insect. It can even fly over the ocean!",
      "It saves its strength by gliding on the wind, with its wings held out like a kite.",
      "It lays its eggs in rain puddles. The babies grow up fast, before the puddle dries!",
    ],
    spots: [
      {
        at: "wing",
        label: "Wide wings",
        text: "The back wings are extra wide where they join its body. That's good for gliding.",
      },
      {
        at: "eye",
        label: "Giant eyes",
        text: "Its eyes are so big that they touch each other on top of its head.",
      },
      {
        at: "tail",
        label: "Golden tail",
        text: "It's yellow and gold, like the sun. Another name for it is the wandering glider.",
      },
    ],
    outside:
      "Look up on warm, windy days. It lives almost everywhere on Earth where it's warm.",
    legs: 6,
    kind: "Insect, a dragonfly",
    sizeMm: 45,
    sizeLike: "your thumb",
  },
  dragonfly: {
    id: "dragonfly",
    name: "Green Darner Dragonfly",
    place: "pond",
    way: "fly",
    clue: "I zoom over the water on four clear wings.",
    secrets: [
      "A dragonfly can fly forwards, backwards and sideways, and stop in the air like a helicopter.",
      "Baby dragonflies live under the water. They climb out when it's time to get their wings.",
      "Dragonflies had cousins that lived before the dinosaurs. Their wings were as wide as a big bird's!",
    ],
    spots: [
      {
        at: "eye",
        label: "Giant eyes",
        text: "Each eye is made of thousands of tiny eyes. It can see nearly all the way around!",
      },
      {
        at: "wing",
        label: "Four wings",
        text: "Each of the four wings can move by itself. That's how it does its tricks.",
      },
      {
        at: "tail",
        label: "Long body",
        text: "This long part isn't a stinger. A dragonfly can't sting you at all.",
      },
    ],
    outside:
      "Sit by a pond on a sunny day and keep still. They'll fly past you.",
    legs: 6,
    kind: "Insect",
    sizeMm: 76,
    sizeLike: "a sticky note",
  },
  damselfly: {
    id: "damselfly",
    name: "Bluet Damselfly",
    place: "pond",
    way: "fly",
    clue: "I'm thin and bright blue. I fold my wings when I rest.",
    secrets: [
      "A damselfly folds its wings together when it rests. A dragonfly keeps them open. Now you can tell!",
      "A baby damselfly breathes under water with three little feathers on its tail.",
      "Damselflies fold their legs into a basket to scoop up tiny flies in the air.",
    ],
    spots: [
      {
        at: "eye",
        label: "Eyes",
        text: "Its eyes sit far apart, one on each side, like a little hammer.",
      },
      {
        at: "wing",
        label: "Folded wings",
        text: "Wings together? It's a damselfly. Wings out flat? It's a dragonfly.",
      },
      {
        at: "tail",
        label: "Blue body",
        text: "On a cold day, this bright blue can turn dull and grey. It comes back in the sun!",
      },
    ],
    outside: "Look for a thin blue line sitting on the grass beside a pond.",
    legs: 6,
    kind: "Insect",
    sizeMm: 32,
    sizeLike: "a paper clip",
  },
  strider: {
    id: "strider",
    name: "Water Strider",
    place: "pond",
    way: "water",
    clue: "I can walk on water!",
    secrets: [
      "Water striders walk on top of the water and never sink.",
      "They feel tiny ripples with their feet. That tells them when somebody is near.",
      "They zoom! In one second a strider can go a hundred times as long as its own body.",
    ],
    spots: [
      {
        at: "foot",
        label: "Dry feet",
        text: "Thousands of tiny hairs on its feet hold air, so its feet never get wet.",
      },
      {
        at: "middle",
        label: "Rowing legs",
        text: "The middle legs row, like oars on a boat. The back legs steer.",
      },
      {
        at: "front",
        label: "Short front legs",
        text: "Count carefully! Two short legs hide at the front. They're for holding food.",
      },
    ],
    outside: "Look for them on slow streams and ponds, always with a grown-up.",
    legs: 6,
    kind: "Insect, a true bug",
    sizeMm: 12,
    sizeLike: "a raisin, with long legs",
  },
  divingbeetle: {
    id: "divingbeetle",
    name: "Diving Beetle",
    place: "pond",
    way: "water",
    clue: "I swim under the water with legs like paddles.",
    secrets: [
      "A diving beetle carries its own air! It keeps a bubble under its wings, like a scuba diver.",
      "It can fly, too. At night it may fly off to find a new pond.",
      "The babies are such good hunters that people call them water tigers.",
    ],
    spots: [
      {
        at: "paddle",
        label: "Paddle legs",
        text: "These back legs have rows of hairs, like paddles. Swish, swish!",
      },
      {
        at: "shell",
        label: "Air tank",
        text: "The bubble of air sits right here, under the smooth wing covers.",
      },
      {
        at: "edge",
        label: "Gold edge",
        text: "Its body is smooth and flat with a gold edge, just like a speedy little boat.",
      },
    ],
    outside:
      "With a grown-up, look into a still pond. They come up to the top for air.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 30,
    sizeLike: "a big grape",
  },
  caddisfly: {
    id: "caddisfly",
    name: "Caddisfly Baby",
    place: "pond",
    way: "hide",
    clue: "I built my own house out of tiny stones. Look under something by the water!",
    secrets: [
      "This baby builds a house out of little stones, and carries it everywhere it goes.",
      "It sticks the stones together with silk, like a spider's thread, but it works under water!",
      "It grows up to look like a little brown moth, and flies away.",
    ],
    spots: [
      {
        at: "house",
        label: "Stone house",
        text: "Every stone was picked by hand. Well, by foot! Some build with sticks or shells instead.",
      },
      {
        at: "head",
        label: "Head",
        text: "It peeks out to eat. If you surprise it, it pops right back in.",
      },
      {
        at: "foot",
        label: "Legs",
        text: "Six legs at the front pull the whole house along.",
      },
    ],
    outside:
      "If you find one under a stone in a stream, that means the water is nice and clean.",
    legs: 6,
    kind: "Insect, still a baby",
    sizeMm: 20,
    sizeLike: "a jelly bean",
  },
  pillbug: {
    id: "pillbug",
    name: "Pill Bug",
    place: "log",
    way: "hide",
    clue: "I hide under stones. When I'm scared, I roll up into a ball!",
    secrets: [
      "A pill bug isn't an insect. Its cousins are crabs and shrimp! It even breathes with gills.",
      "A mother pill bug carries her babies in a pouch on her tummy, like a kangaroo.",
      "A pill bug can drink with its mouth, and with its bottom! Really!",
    ],
    spots: [
      {
        at: "armor",
        label: "Armour",
        text: "These hard plates slide over each other, so it can roll up tight like a ball.",
      },
      {
        at: "legs",
        label: "Lots of legs",
        text: "Seven legs on this side and seven on that side. That's fourteen!",
      },
      {
        at: "antenna",
        label: "Feelers",
        text: "It can't see very well, so it feels its way in the dark with these.",
      },
    ],
    outside:
      "Lift a stone, say hello, and put the stone back gently. It's their roof!",
    legs: 14,
    kind: "Not an insect, a crab's cousin",
    sizeMm: 12,
    sizeLike: "a bean",
  },
  stagbeetle: {
    id: "stagbeetle",
    name: "Stag Beetle",
    place: "log",
    way: "crawl",
    clue: "I'm big and brown, with jaws like a deer's antlers.",
    secrets: [
      "Boy stag beetles have giant jaws. They use them to wrestle, and hardly ever get hurt.",
      "Stag beetle babies live inside old wood for years, munching. So please leave old logs alone!",
      "Grown-up stag beetles don't chew at all. They lick sweet juice from trees and fruit.",
    ],
    spots: [
      {
        at: "jaws",
        label: "Giant jaws",
        text: "They look scary, but they're for pushing other boy beetles off a branch.",
      },
      {
        at: "shell",
        label: "Wing covers",
        text: "Yes, it can fly! It opens these covers and takes off, slow and loud.",
      },
      {
        at: "antenna",
        label: "Antennae",
        text: "They bend like an elbow and end in a tiny fan, to catch smells in the air.",
      },
    ],
    outside: "Look near old tree stumps on warm summer evenings.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 50,
    sizeLike: "a big strawberry",
  },
  snail: {
    id: "snail",
    name: "Garden Snail",
    place: "log",
    way: "crawl",
    clue: "I'm very slow, and my house is on my back.",
    secrets: [
      "A snail has thousands of teeth! They're so tiny that you can't see them.",
      "A snail glides on slime. It could slide over something sharp and not get hurt.",
      "When it's too dry, a snail seals its door and sleeps until the rain comes.",
    ],
    spots: [
      {
        at: "eye",
        label: "Eyes on stalks",
        text: "Its eyes are on the tips of the long stalks. It can pull them in, one at a time!",
      },
      {
        at: "shell",
        label: "Swirly shell",
        text: "A baby snail hatches with a shell. It grows bigger, round and round, as the snail grows.",
      },
      {
        at: "foot",
        label: "One big foot",
        text: "A snail has no legs at all. It has just one big, slimy foot.",
      },
    ],
    outside: "Go out after the rain and look on walls and leaves.",
    legs: 0,
    kind: "Not an insect, an octopus's cousin",
    sizeMm: 32,
    sizeLike: "a walnut",
  },
  jumpingspider: {
    id: "jumpingspider",
    name: "Jumping Spider",
    place: "log",
    way: "hop",
    clue: "I'm fuzzy, with great big eyes. I love to jump!",
    secrets: [
      "A jumping spider has eight eyes. Two are huge, and they can see colours!",
      "Before it jumps, it sticks down a silk thread, like a safety rope.",
      "Boy jumping spiders dance for the girls. They wave their arms and wiggle.",
    ],
    spots: [
      {
        at: "eye",
        label: "Big eyes",
        text: "It will turn around to look at you. It's as curious as you are!",
      },
      {
        at: "mouth",
        label: "Shiny green",
        text: "This kind has shiny green jaws. They sparkle like metal.",
      },
      {
        at: "legs",
        label: "Eight legs",
        text: "Spiders have eight legs, so they're not insects. Insects have six.",
      },
    ],
    outside:
      "Look on sunny walls and fences. Watch with your eyes, not your hands.",
    legs: 8,
    kind: "Not an insect, a spider",
    sizeMm: 13,
    sizeLike: "a blueberry",
  },
  stickinsect: {
    id: "stickinsect",
    name: "Stick Insect",
    place: "log",
    way: "perch",
    clue: "Am I a twig? Look again. I'm standing very still on a branch.",
    secrets: [
      "A stick insect looks just like a twig, so hungry birds go right past it.",
      "It rocks from side to side when it walks, like a twig in the wind.",
      "If a young stick insect loses a leg, it can grow a new one!",
    ],
    spots: [
      {
        at: "body",
        label: "Twig body",
        text: "It even has bumps like a real twig. What a great costume!",
      },
      {
        at: "legs",
        label: "Long legs",
        text: "It can hold its front legs straight out, so it looks even longer.",
      },
      {
        at: "head",
        label: "Head",
        text: "There's its little face. It eats only leaves, and mostly at night.",
      },
    ],
    outside: "Look for a twig that's walking! Try oak and hazel trees.",
    legs: 6,
    kind: "Insect",
    sizeMm: 90,
    sizeLike: "a new crayon",
  },
  firefly: {
    id: "firefly",
    name: "Firefly",
    place: "night",
    way: "fly",
    clue: "I carry my own little light.",
    secrets: [
      "A firefly's light isn't hot at all. It's the coolest light there is.",
      "They talk with light! Each kind of firefly has its own secret flashing code.",
      "Firefly babies glow too. People call them glow-worms.",
    ],
    spots: [
      {
        at: "light",
        label: "Glowing light",
        text: "Two special juices mix inside with air, and out comes light!",
      },
      {
        at: "shell",
        label: "Wing covers",
        text: "Surprise! A firefly isn't a fly. It's a beetle, and here are its wing covers.",
      },
      {
        at: "head",
        label: "Hidden head",
        text: "Its head hides under a little shield, like a baseball cap.",
      },
    ],
    outside:
      "On warm summer nights, turn off the lights and look over the grass.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 12,
    sizeLike: "a raisin",
  },
  lunamoth: {
    id: "lunamoth",
    name: "Luna Moth",
    place: "night",
    way: "fly",
    clue: "I'm pale green like the moon, with two long tails.",
    secrets: [
      "A grown-up luna moth never eats. It doesn't even have a mouth that works!",
      "It lives as a moth for only about a week. So it's very special to see one.",
      "Those long tails twirl in the dark and trick hungry bats, so the moth gets away.",
    ],
    spots: [
      {
        at: "tail",
        label: "Long tails",
        text: "The tails spin as it flies. A bat hears the tails and misses the moth.",
      },
      {
        at: "wing",
        label: "Pretend eyes",
        text: "These round spots look like eyes. They can give a hungry bird a surprise.",
      },
      {
        at: "antenna",
        label: "Feathery antennae",
        text: "These feathers can smell another moth from very, very far away.",
      },
    ],
    outside:
      "Look near a porch light late on a spring night, close to the woods.",
    legs: 6,
    kind: "Insect, a moth",
    sizeMm: 105,
    isSpan: true,
    sizeLike: "a drink coaster",
  },
  cricket: {
    id: "cricket",
    name: "Field Cricket",
    place: "night",
    way: "hop",
    clue: "Chirp, chirp! Listen for my song in the dark.",
    secrets: [
      "Only boy crickets chirp. They sing by rubbing their wings together.",
      "A cricket's ears are on its front legs, just under the knees!",
      "Crickets chirp faster when it's warm. You can use one to guess how hot it is!",
    ],
    spots: [
      {
        at: "ear",
        label: "Ears on its legs",
        text: "Here's an ear, on its leg! Imagine hearing with your knees.",
      },
      {
        at: "wing",
        label: "Music wings",
        text: "One wing has tiny bumps, like a comb. The other one scrapes it. Chirp!",
      },
      {
        at: "antenna",
        label: "Long feelers",
        text: "Its feelers are longer than its whole body. Very handy in the dark.",
      },
    ],
    outside:
      "Listen on summer evenings. Walk closer very quietly, or it stops singing.",
    legs: 6,
    kind: "Insect",
    sizeMm: 25,
    sizeLike: "a peanut",
  },
  orbweaver: {
    id: "orbweaver",
    name: "Orb Weaver Spider",
    place: "night",
    way: "perch",
    clue: "I made a round web, and I'm sitting right in the middle.",
    secrets: [
      "Many orb weavers build a brand new web every night. It takes about an hour!",
      "In the morning, she eats her old web, so she can make new silk from it.",
      "Spider silk is super strong. Ounce for ounce, it's stronger than steel!",
    ],
    spots: [
      {
        at: "body",
        label: "Round body",
        text: "Silk is made in here. It comes out of tiny taps at the back.",
      },
      {
        at: "legs",
        label: "Listening legs",
        text: "She feels the web shake with her feet. That's how she knows dinner is here.",
      },
      {
        at: "eye",
        label: "Eight tiny eyes",
        text: "She has eight eyes, but can't see well. She feels her way instead.",
      },
    ],
    outside:
      "Look for webs with dew on them early in the morning. Don't break them!",
    legs: 8,
    kind: "Not an insect, a spider",
    sizeMm: 18,
    sizeLike: "a marble",
  },
  cicada: {
    id: "cicada",
    name: "Cicada",
    place: "night",
    way: "perch",
    clue: "I'm on the tree trunk. I'm the loudest singer of all!",
    secrets: [
      "Baby cicadas live under the ground for years. Some wait for seventeen years!",
      "Cicadas are some of the loudest insects in the world, as loud as a lawn mower.",
      "When it grows up, a cicada climbs out of its old skin and leaves it on the tree.",
    ],
    spots: [
      {
        at: "eye",
        label: "Five eyes",
        text: "Two big eyes on the sides, and three tiny ones, like jewels, in the middle.",
      },
      {
        at: "wing",
        label: "Window wings",
        text: "The wings are clear like windows. You can see right through them.",
      },
      {
        at: "body",
        label: "Drum tummy",
        text: "Boy cicadas have a little drum on each side. They click it super fast to sing.",
      },
    ],
    outside:
      "In summer, look on tree trunks for the empty brown skins they leave.",
    legs: 6,
    kind: "Insect, a true bug",
    sizeMm: 33,
    sizeLike: "a strawberry",
  },
  morpho: {
    id: "morpho",
    name: "Blue Morpho Butterfly",
    place: "jungle",
    way: "fly",
    clue: "My wings flash bright, shiny blue.",
    secrets: [
      "There's no blue paint in its wings. Tiny shapes bounce the light, and it looks blue. Like magic!",
      "Under its wings it's brown, with spots like eyes. When it lands, it disappears!",
      "It doesn't drink from flowers much. It loves the juice of squishy old fruit.",
    ],
    spots: [
      {
        at: "wing",
        label: "Shiny wings",
        text: "Spin me around and watch the blue change. The light is doing that!",
      },
      {
        at: "edge",
        label: "Black edges",
        text: "Black edges make the blue look even brighter.",
      },
      {
        at: "antenna",
        label: "Antennae",
        text: "It finds sweet, ripe fruit by smelling with these.",
      },
    ],
    outside:
      "It lives in rainforests far away. You might meet one in a butterfly house!",
    legs: 6,
    kind: "Insect, a butterfly",
    sizeMm: 130,
    isSpan: true,
    sizeLike: "your whole hand",
  },
  hercules: {
    id: "hercules",
    name: "Hercules Beetle",
    place: "jungle",
    way: "crawl",
    clue: "I'm a giant beetle, with one very long horn.",
    secrets: [
      "This is one of the biggest beetles in the world. With its horn, it's longer than your hand!",
      "Boys have the big horns. They use them to lift each other up, like wrestlers.",
      "Its shell changes colour! It's yellow-green when it's dry, and black when it's wet.",
    ],
    spots: [
      {
        at: "horn",
        label: "Big horns",
        text: "Two horns close together like a pinch. The strongest beetle wins!",
      },
      {
        at: "shell",
        label: "Colour shell",
        text: "Every one has its own pattern of dark spots.",
      },
      {
        at: "foot",
        label: "Strong hooks",
        text: "Hooks on its feet hold tight to trees, even in a storm.",
      },
    ],
    outside:
      "It lives in the rainforests of Central and South America. A zoo may have one!",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 150,
    sizeLike: "a dollar bill",
  },
  leafcutter: {
    id: "leafcutter",
    name: "Leafcutter Ant",
    place: "jungle",
    way: "crawl",
    clue: "I'm carrying a piece of leaf, much bigger than me.",
    secrets: [
      "Leafcutter ants are farmers! They don't eat the leaves. They grow a garden on them, and eat that.",
      "An ant can carry many times its own weight. That's like you lifting a car!",
      "Sometimes a tiny ant rides on top of the leaf, to keep the big one safe.",
    ],
    spots: [
      {
        at: "leaf",
        label: "Leaf",
        text: "It carries the leaf over its head, like a green umbrella.",
      },
      {
        at: "jaws",
        label: "Scissor jaws",
        text: "Its jaws shake very fast to cut the leaf, like tiny electric scissors.",
      },
      {
        at: "antenna",
        label: "Elbow antennae",
        text: "Ants have antennae that bend. They tap each other to talk.",
      },
    ],
    outside:
      "These live in warm places far away, but every garden has ants. Try following one home!",
    legs: 6,
    kind: "Insect, an ant",
    sizeMm: 9,
    sizeLike: "a grain of rice",
  },
  orchidmantis: {
    id: "orchidmantis",
    name: "Orchid Mantis",
    place: "jungle",
    way: "perch",
    clue: "I look just like a pink and white flower.",
    secrets: [
      "It looks so much like a flower that real bees come to visit it!",
      "It can slowly change colour, from white to pink, over a few days.",
      "The girls are much, much bigger than the boys.",
    ],
    spots: [
      {
        at: "legs",
        label: "Petal legs",
        text: "These flat parts look like petals, but they're its legs!",
      },
      {
        at: "eye",
        label: "Pointy eyes",
        text: "Its eyes are tall and pointy, and it can turn its head to see you.",
      },
      {
        at: "arms",
        label: "Folded arms",
        text: "It keeps its arms tucked in and waits, as still as a flower.",
      },
    ],
    outside:
      "It lives in the rainforests of Asia. Look for it in a zoo's bug house!",
    legs: 6,
    kind: "Insect",
    sizeMm: 60,
    sizeLike: "a big flower",
  },
  giraffeweevil: {
    id: "giraffeweevil",
    name: "Giraffe Weevil",
    place: "jungle",
    way: "crawl",
    clue: "I'm red and black, with a neck like a giraffe!",
    secrets: [
      "Boys have the super long necks. The girls' necks are much shorter.",
      "They live in just one place in the whole world: an island called Madagascar.",
      "The mother rolls up a leaf like a sleeping bag, and lays one egg inside.",
    ],
    spots: [
      {
        at: "neck",
        label: "Long neck",
        text: "It bends in the middle, like a digger. Boys use their necks to push and wrestle.",
      },
      {
        at: "shell",
        label: "Red shell",
        text: "Bright red wing covers. And yes, it can fly!",
      },
      {
        at: "head",
        label: "Tiny head",
        text: "All that neck for such a little head!",
      },
    ],
    outside:
      "Madagascar is very far away. But weevils with long noses may live in your garden!",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 25,
    sizeLike: "a peanut",
  },
  ...BACKYARD_BUGS,
  ...DESERT_BUGS,
  ...GLOW_BUGS,
};

/** Everybody there is to find. One whose trick isn't built yet waits. */
export const ALL_BUGS: readonly Bug[] = BUG_IDS.map((id) => BUGS[id]).filter(
  (bug) => !bug.trick || READY_TRICKS.includes(bug.trick)
);

/** Who walks about in a place. The ones only a trick finds aren't here. */
export function bugsIn(place: PlaceId): Bug[] {
  return ALL_BUGS.filter((bug) => bug.place === place && !bug.trick);
}

/** The ones only a trick finds, for their own page in the Bug Book. */
export function trickBugs(): Bug[] {
  return ALL_BUGS.filter((bug) => bug.trick);
}

export interface Place {
  id: PlaceId;
  name: string;
  /** Said on arriving. */
  hello: string;
  /** How many different bugs must be met before it opens. */
  opensAt: number;
}

export const PLACES: Readonly<Record<PlaceId, Place>> = {
  meadow: {
    id: "meadow",
    name: "Sunny Meadow",
    hello: "Welcome to the meadow! Hold your finger on a bug to catch it.",
    opensAt: 0,
  },
  beach: {
    id: "beach",
    name: "Sandy Beach",
    hello: "Smell the sea! Somebody here carries a borrowed house.",
    opensAt: 1,
  },
  backyard: {
    id: "backyard",
    name: "Muddy Backyard",
    hello: "It just stopped raining! Lots of bugs love a muddy backyard.",
    opensAt: 5,
  },
  pond: {
    id: "pond",
    name: "Lily Pond",
    hello: "Shh! Who lives in the pond, and who lives on top of it?",
    opensAt: 3,
  },
  log: {
    id: "log",
    name: "Old Log",
    hello: "Bugs love to hide here. Tap the stones and leaves to peek under!",
    opensAt: 7,
  },
  night: {
    id: "night",
    name: "Moonlight Garden",
    hello: "It's night time. Some bugs are just waking up!",
    opensAt: 11,
  },
  jungle: {
    id: "jungle",
    name: "Faraway Jungle",
    hello:
      "We've flown far away, to see some of the most amazing bugs on Earth!",
    opensAt: 15,
  },
  desert: {
    id: "desert",
    name: "Red Desert",
    hello:
      "Hot sand, and hardly any water. These bugs have clever ways to live here!",
    opensAt: 20,
  },
};
