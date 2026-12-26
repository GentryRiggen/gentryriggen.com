/** More bugs, in the same shape and with the same care as bugs.ts. */
import type { Bug } from "../bugs";

export const DESERT_IDS = [
  "scorpion",
  "tarantula",
  "fogbeetle",
  "velvetmite",
  "honeypotant",
  "antlion",
  "dungbeetle",
  "jewelbeetle",
  "whirligig",
  "waterboatman",
  "dragonflynymph",
  "waterscorpion",
  "springtail",
] as const;

export const DESERT_BUGS: Readonly<Record<(typeof DESERT_IDS)[number], Bug>> = {
  scorpion: {
    id: "scorpion",
    name: "Desert Scorpion",
    place: "desert",
    way: "crawl",
    trick: "purple",
    clue: "I have two big pincers and a curly tail. Shine a purple light on me, and see what happens!",
    secrets: [
      "Under a purple light called ultraviolet, a scorpion glows blue-green! Nobody knows for sure why.",
      "Baby scorpions ride on their mother's back. They stay there until they change their first skin.",
      "Under its belly are two little combs. They brush over the sand to feel what's there.",
    ],
    spots: [
      {
        at: "claw",
        label: "Pincers",
        text: "These are for holding on tight. Tiny hairs on them can feel the air move.",
      },
      {
        at: "tail",
        label: "Curly tail",
        text: "There's a stinger at the very end. That's why we look at scorpions and never touch.",
      },
      {
        at: "eye",
        label: "Eyes",
        text: "It has two eyes on top and more little ones at the sides. Even so, it can't see very well.",
      },
    ],
    outside:
      "In warm, dry places, look with a grown-up and never touch. By day it hides under rocks.",
    legs: 8,
    kind: "Arachnid, a spider's cousin",
    sizeMm: 80,
    sizeLike: "a crayon",
  },
  tarantula: {
    id: "tarantula",
    name: "Tarantula",
    place: "desert",
    way: "crawl",
    clue: "I'm a big, fluffy spider, and I live in a hole with silk on the walls.",
    secrets: [
      "Its hair isn't just for looks. The hairs feel tiny shakes, so it knows when somebody is coming.",
      "A girl tarantula can live for more than twenty years. That's longer than most dogs!",
      "To grow, it wriggles out of its old skin. If it had lost a leg, it can grow a new one!",
    ],
    spots: [
      {
        at: "eye",
        label: "Eight eyes",
        text: "It has eight tiny eyes, close together, but it can't see much. It feels its way instead.",
      },
      {
        at: "fluff",
        label: "Fluffy bottom",
        text: "When it's scared, it kicks off tiny itchy hairs. So we look, and we never touch.",
      },
      {
        at: "foot",
        label: "Soft feet",
        text: "Soft, hairy pads on its feet help it climb, even up something smooth.",
      },
    ],
    outside:
      "In warm, dry places, look for a round hole with silk at the door. Just look, and don't touch or poke.",
    legs: 8,
    kind: "Spider",
    sizeMm: 60,
    sizeLike: "a hen's egg",
  },
  fogbeetle: {
    id: "fogbeetle",
    name: "Fog-Basking Beetle",
    place: "desert",
    way: "crawl",
    clue: "When the fog blows in, I stand on my head and have a drink!",
    secrets: [
      "It hardly ever rains in its desert. So this beetle drinks the fog instead!",
      "Head down, bottom up! Fog turns into drops on its back, and they roll down to its mouth.",
      "It's a beetle that can't fly. Its hard covers are joined together, with no wings inside.",
    ],
    spots: [
      {
        at: "back",
        label: "Drippy back",
        text: "See the drops? They gather on its back, then run down. Drip, drip, drip!",
      },
      {
        at: "mouth",
        label: "Mouth",
        text: "It keeps its mouth down low, right where the drops arrive.",
      },
      {
        at: "legs",
        label: "Long back legs",
        text: "Its back legs are very long. Up goes its bottom, into the foggy wind!",
      },
    ],
    outside:
      "It lives only in the Namib Desert in Africa. At home, look for tiny drops on webs on a foggy day.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 20,
    sizeLike: "a cherry",
  },
  velvetmite: {
    id: "velvetmite",
    name: "Velvet Mite",
    place: "desert",
    way: "crawl",
    clue: "I look like a tiny red cushion with eight legs. I come out after the rain.",
    secrets: [
      "Most of the time it stays down in the soil. After a big rain, up it comes for a walk!",
      "Red means: I taste yucky! A scientist tried one, and the bitter taste lasted for an hour.",
      "A baby velvet mite has six legs, but a grown-up has eight. It gets two more as it grows!",
    ],
    spots: [
      {
        at: "fur",
        label: "Velvet coat",
        text: "It looks like velvet because it's covered in short, thick hairs.",
      },
      {
        at: "feeler",
        label: "Little feelers",
        text: "These two bits by its mouth aren't legs. Count again: there are still eight!",
      },
      {
        at: "leg",
        label: "Eight legs",
        text: "It's a cousin of spiders, so it has eight legs. Insects only have six.",
      },
    ],
    outside:
      "After rain, look for little red dots walking on the ground. Watch them, and let them walk on.",
    legs: 8,
    kind: "Arachnid, a spider's cousin",
    sizeMm: 10,
    sizeLike: "a shirt button",
  },
  honeypotant: {
    id: "honeypotant",
    name: "Honeypot Ant",
    place: "desert",
    way: "crawl",
    clue: "My tummy is full of sweet juice. It's as round and shiny as a grape!",
    secrets: [
      "Its friends feed it sweet juice until its tummy is as big as a small grape!",
      "It hangs from the ceiling at home, under the ground. It's a living snack cupboard!",
      "When food is hard to find, a friend strokes its feelers. Then it gives them a sweet drink.",
    ],
    spots: [
      {
        at: "tummy",
        label: "Honey tummy",
        text: "The dark stripes are hard plates. The skin between them stretches like a balloon!",
      },
      {
        at: "jaws",
        label: "Mouth",
        text: "Ants share food mouth to mouth. For an ant, that's good manners!",
      },
      {
        at: "antenna",
        label: "Feelers",
        text: "Ants use these to smell, to touch, and to ask a friend for a snack.",
      },
    ],
    outside:
      "Its home is deep under dry ground. But watch any ants near you: do two stop and tap feelers?",
    legs: 6,
    kind: "Insect, an ant",
    sizeMm: 12,
    sizeLike: "a coffee bean",
  },
  antlion: {
    id: "antlion",
    name: "Antlion",
    place: "desert",
    way: "hide",
    clue: "I'm called a doodlebug, because I draw squiggly lines in the sand!",
    secrets: [
      "It leaves loopy trails in the sand, like doodles. That's why people call it a doodlebug!",
      "It walks backward to dig a little pit. Then it hides at the bottom and waits for its dinner.",
      "It's only a baby! When it grows up, it has long, lacy wings and looks like a damselfly.",
    ],
    spots: [
      {
        at: "jaws",
        label: "Big jaws",
        text: "It holds its curved jaws wide open under the sand, and waits, and waits.",
      },
      {
        at: "head",
        label: "Flat head",
        text: "Its flat head works like a shovel. Flick! Out of the pit goes the sand.",
      },
      {
        at: "bottom",
        label: "Bottom",
        text: "This baby can't poop! It has to save it all up until it grows its wings.",
      },
    ],
    outside:
      "Look for little pits, like funnels, in dry sand under a porch or a rock. Watch, but don't dig.",
    legs: 6,
    kind: "Insect, a lacewing's cousin",
    sizeMm: 12,
    sizeLike: "a sunflower seed",
  },
  dungbeetle: {
    id: "dungbeetle",
    name: "Dung Beetle",
    place: "desert",
    way: "crawl",
    clue: "I roll a ball that's bigger than I am. Can you guess what it's made of?",
    secrets: [
      "The ball is poop! It's dinner, too. The beetle rolls it away before anybody else can take it.",
      "It looks at the sky to roll in a straight line. At night, one kind follows the Milky Way!",
      "When the sand is hot, it climbs up on its ball to cool its feet!",
    ],
    spots: [
      {
        at: "ball",
        label: "Round ball",
        text: "First it dances round and round on top, looking at the sky. Then off it rolls!",
      },
      {
        at: "legs",
        label: "Back legs",
        text: "It pushes with its back legs. So it walks backward, with its head down. Can you do that?",
      },
      {
        at: "head",
        label: "Rake head",
        text: "Its head has a row of points, like a rake. That's good for digging and patting.",
      },
    ],
    outside:
      "In a field, look near old cow pats. Use your eyes, not your hands!",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 25,
    sizeLike: "a bottle cap",
  },
  jewelbeetle: {
    id: "jewelbeetle",
    name: "Jewel Beetle",
    place: "desert",
    way: "fly",
    clue: "I shine green and purple, like treasure. I come out in the hot sun.",
    secrets: [
      "Its green isn't paint. Very thin layers in its shell bounce the light, and that makes it gleam.",
      "Long ago in Japan, people made a little shrine shine with these beetles' wing covers.",
      "The babies live inside wood. In one kind, a beetle came out after fifty-one years!",
    ],
    spots: [
      {
        at: "shell",
        label: "Shiny covers",
        text: "Look from the side and the colour changes! The word for that is iridescent.",
      },
      {
        at: "eye",
        label: "Big eyes",
        text: "See how big its eyes are? They fill up the sides of its head.",
      },
      {
        at: "stripe",
        label: "Purple stripes",
        text: "Soft wings are folded up under these stripes. It opens the covers to fly.",
      },
    ],
    outside:
      "On a hot, sunny day, look at logs and tree trunks. Jewel beetles live in most parts of the world.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 35,
    sizeLike: "a paper clip",
  },
  whirligig: {
    id: "whirligig",
    name: "Whirligig Beetle",
    place: "pond",
    way: "water",
    trick: "dip",
    clue: "Round and round I go, zooming in circles on top of the pond!",
    secrets: [
      "Its two eyes are split, so it's like having four! Two look up, and two look under the water.",
      "When something scares it, it zooms round in fast circles. That's how it got its name.",
      "When it dives, it takes a bubble of air along, like a tiny scuba diver.",
    ],
    spots: [
      {
        at: "eye",
        label: "Four eyes",
        text: "These look up at the sky. Now peek underneath: there are two more, looking down!",
      },
      {
        at: "bubble",
        label: "Air bubble",
        text: "It keeps air under its wing covers, so it can breathe under the water.",
      },
      {
        at: "paddle",
        label: "Paddles",
        text: "Its middle and back legs are short and flat, like paddles. Its front legs are for grabbing.",
      },
    ],
    outside:
      "Look for shiny dots zooming about together on a calm pond. Take a grown-up with you.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 6,
    sizeLike: "a lentil",
  },
  waterboatman: {
    id: "waterboatman",
    name: "Water Boatman",
    place: "pond",
    way: "water",
    trick: "dip",
    clue: "I row through the pond with two long oars. They're my legs!",
    secrets: [
      "It rows with its long back legs. Little hairs on them push the water, just like oars.",
      "One tiny kind is the loudest animal in the world for its size! It sings at the bottom of rivers.",
      "It wears a thin, silvery bubble of air, so it can stay under the water.",
    ],
    spots: [
      {
        at: "oar",
        label: "Oars",
        text: "Swish! Both oars push at the same time, just like in a rowing boat.",
      },
      {
        at: "scoop",
        label: "Little scoops",
        text: "Its front legs are short. They stir up tiny green bits from the mud to eat.",
      },
      {
        at: "wing",
        label: "Wings",
        text: "It can fly, too! At night it may fly to a new pond, or to a bright light.",
      },
    ],
    outside:
      "Look in a still pond with a grown-up. It swims the right way up. Its cousin swims upside down!",
    legs: 6,
    kind: "Insect, a true bug",
    sizeMm: 12,
    sizeLike: "a black bean",
  },
  dragonflynymph: {
    id: "dragonflynymph",
    name: "Baby Dragonfly",
    place: "pond",
    way: "crawl",
    trick: "dip",
    clue: "I live at the bottom of the pond. One day I'll have four shiny wings!",
    secrets: [
      "It breathes through its bottom! It pulls water in, and its gills are inside there.",
      "To go fast, it squirts water out of its bottom. Whoosh! It's a tiny jet.",
      "It can live underwater for years. Then it climbs up a stem, and out comes a dragonfly!",
    ],
    spots: [
      {
        at: "tail",
        label: "Clever bottom",
        text: "This end does two jobs. It's for breathing, and it's for zooming!",
      },
      {
        at: "pads",
        label: "Baby wings",
        text: "These are its wings, but they aren't ready yet. They're still packed up small.",
      },
      {
        at: "lip",
        label: "Folding lip",
        text: "Its lip is folded up under its chin. It shoots out to grab dinner, faster than you can blink!",
      },
    ],
    outside:
      "In summer, look on stems by a pond. You may find the empty skin that a dragonfly climbed out of!",
    legs: 6,
    kind: "Insect, a young dragonfly",
    sizeMm: 45,
    sizeLike: "a thin little battery, called a triple A",
  },
  waterscorpion: {
    id: "waterscorpion",
    name: "Water Scorpion",
    place: "pond",
    way: "crawl",
    trick: "dip",
    clue: "I look like an old brown leaf with a long, thin tail. I live in the pond.",
    secrets: [
      "Its tail is a snorkel! It pokes the tip out of the water to get some air.",
      "It isn't a scorpion at all. It's an insect, and its tail can't sting.",
      "It lives in the water, but it would rather walk than swim. It creeps about very slowly.",
    ],
    spots: [
      {
        at: "snorkel",
        label: "Snorkel",
        text: "Two long halves fit together to make one thin tube for air.",
      },
      {
        at: "arms",
        label: "Grabbing arms",
        text: "It folds up its front legs, like a mantis does. It walks on the other four.",
      },
      {
        at: "back",
        label: "Leafy back",
        text: "It's flat and brown. When it hides in the dead leaves, it's very hard to see.",
      },
    ],
    outside:
      "Look in shallow, muddy ponds with a grown-up. Don't pick it up, because it can give you a nip.",
    legs: 6,
    kind: "Insect, a true bug",
    sizeMm: 22,
    sizeLike: "a penny",
  },
  springtail: {
    id: "springtail",
    name: "Springtail",
    place: "log",
    way: "hop",
    trick: "fwoop",
    clue: "I'm as tiny as a dot, and I have a secret spring. Boing!",
    secrets: [
      "It has a little spring folded up under its tummy. Snap! It flips up into the air.",
      "It does the fastest backflips on Earth! It can spin more than twenty times in one jump.",
      "It has six legs, but it isn't an insect. It's a cousin, from a family older than the dinosaurs.",
    ],
    spots: [
      {
        at: "spring",
        label: "Secret spring",
        text: "This little fork stays folded up tight. When it lets go, boing!",
      },
      {
        at: "antenna",
        label: "Feelers",
        text: "Its feelers have elbows, so they can bend and tap all around.",
      },
      {
        at: "tube",
        label: "Sticky tube",
        text: "Under here is a sticky little tube. It can help the springtail stop when it lands.",
      },
    ],
    outside:
      "Look very closely at damp leaves and old logs. A magnifying glass helps a lot!",
    legs: 6,
    kind: "Springtail, an insect's cousin",
    sizeMm: 2,
    sizeLike: "the tip of a pencil",
  },
};
