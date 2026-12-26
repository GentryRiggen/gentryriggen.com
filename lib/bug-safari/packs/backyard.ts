/** More bugs, in the same shape and with the same care as bugs.ts. */
import type { Bug } from "../bugs";

export const BACKYARD_IDS = [
  "earthworm",
  "gardenant",
  "earwig",
  "centipede",
  "millipede",
  "slug",
  "housefly",
  "molecricket",
  "inchworm",
  "shieldbug",
  "thornbug",
  "acornweevil",
  "mosquito",
] as const;

export const BACKYARD_BUGS: Readonly<
  Record<(typeof BACKYARD_IDS)[number], Bug>
> = {
  earthworm: {
    id: "earthworm",
    name: "Earthworm",
    place: "backyard",
    way: "crawl",
    trick: "stomp",
    clue: "I'm long and pink and wiggly. I have no legs, and I love wet dirt!",
    secrets: [
      "A worm has no lungs. It breathes through its skin! That's why it has to stay damp.",
      "If you shake the ground, worms come up to the top. They think a hungry mole is coming!",
      "A worm swallows dirt and old leaves, and poops out super soil. Plants love worm poop!",
    ],
    spots: [
      {
        at: "head",
        label: "Front end",
        text: "No eyes and no ears! But its skin can feel if it's light or dark.",
      },
      {
        at: "belt",
        label: "Smooth belt",
        text: "This belt means the worm is a grown-up. It makes a tiny case there to keep its eggs in.",
      },
      {
        at: "rings",
        label: "Bristly rings",
        text: "Its rings have tiny bristles that grip the dirt. That's how it gets along with no legs!",
      },
    ],
    outside:
      "Look on wet grass after rain. Wet your hands before you hold it, then put it back somewhere shady.",
    legs: 0,
    kind: "Worm",
    sizeMm: 120,
    sizeLike: "an ice pop stick",
  },
  gardenant: {
    id: "gardenant",
    name: "Garden Ant",
    place: "backyard",
    way: "crawl",
    clue: "I'm tiny and black, and I march in a long line with my sisters.",
    secrets: [
      "When an ant finds food, she leaves a smelly trail. All her sisters follow the smell to the snack!",
      "Garden ants are farmers! They tickle tiny bugs called aphids, who give them sweet drops to drink.",
      "An ant has two tummies. One is for her own dinner. The other is for food to share!",
    ],
    spots: [
      {
        at: "antenna",
        label: "Antennae",
        text: "She smells and feels with these. When two ants meet, they tap each other hello.",
      },
      {
        at: "tummy",
        label: "Sharing tummy",
        text: "When this is full of sweet juice, she feeds her sisters, mouth to mouth.",
      },
      {
        at: "jaws",
        label: "Jaws",
        text: "Her jaws are her hands. She carries food, dirt and even the babies in them, very gently.",
      },
    ],
    outside:
      "Put a crumb down near some ants, then wait and watch. Soon there may be a whole line of them!",
    legs: 6,
    kind: "Insect, an ant",
    sizeMm: 4,
    sizeLike: "a sesame seed",
  },
  earwig: {
    id: "earwig",
    name: "Earwig",
    place: "backyard",
    way: "hide",
    clue: "I sleep under flowerpots, and I have pincers on my bottom!",
    secrets: [
      "Do earwigs crawl into your ears? No! That's just an old story. They'd rather be under a pot.",
      "An earwig is a very good mother. She guards her eggs and cleans them, over and over.",
      "It has secret wings, folded up like paper. When they open, they're ten times bigger!",
    ],
    spots: [
      {
        at: "pincers",
        label: "Pincers",
        text: "Very curvy pincers mean it's a boy. A girl's pincers are much straighter.",
      },
      {
        at: "wings",
        label: "Tiny covers",
        text: "Its big wings are folded up under these little covers. But it hardly ever flies.",
      },
      {
        at: "antenna",
        label: "Antennae",
        text: "It comes out at night, and feels its way in the dark with these.",
      },
    ],
    outside:
      "Lift a flowerpot in the daytime and see who's asleep. Just look, then put the pot back gently.",
    legs: 6,
    kind: "Insect",
    sizeMm: 14,
    sizeLike: "a peanut",
  },
  centipede: {
    id: "centipede",
    name: "Centipede",
    place: "backyard",
    way: "crawl",
    clue: "I'm flat and fast, with lots and lots of legs. Zoom, under a stone I go!",
    secrets: [
      "Its name means a hundred legs, but this one has thirty. No centipede has exactly a hundred!",
      "When it hatches, it doesn't have all its legs yet. It grows more each time it changes its skin!",
      "It dries out easily, so it hides in damp, dark places all day. At night it comes out to run.",
    ],
    spots: [
      {
        at: "tail",
        label: "Backwards legs",
        text: "The last two legs point backwards. They look just like another pair of antennae!",
      },
      {
        at: "back",
        label: "Flat back",
        text: "It's as flat as a ribbon, so it can slip under stones and bark.",
      },
      {
        at: "claws",
        label: "Special claws",
        text: "Its very first legs turned into little claws, with venom in them. So we look, and don't touch.",
      },
    ],
    outside:
      "Gently lift a stone or a log, and look quickly! Don't touch, because it can nip. Then put the stone back.",
    legs: 30,
    kind: "Centipede, not an insect",
    sizeMm: 30,
    sizeLike: "a paper clip",
  },
  millipede: {
    id: "millipede",
    name: "Millipede",
    place: "backyard",
    way: "hide",
    clue: "I have more legs than anyone here, but I walk slowly. I curl up like a cinnamon roll!",
    secrets: [
      "Most of its rings have four legs each. A centipede has only two legs on each ring!",
      "One kind of millipede has more than a thousand legs. That's more than any other animal!",
      "When something bothers it, it lets out a stinky juice. Yuck! Then it's left alone.",
    ],
    spots: [
      {
        at: "rings",
        label: "Shiny rings",
        text: "Uh-oh! It can curl up flat in a coil, with its head safe in the middle and its legs tucked in.",
      },
      {
        at: "legs",
        label: "White legs",
        text: "This one has around two hundred legs. They move in waves, so they don't get in a tangle!",
      },
      {
        at: "antenna",
        label: "Antennae",
        text: "It taps the ground with these to find out what's in front of it.",
      },
    ],
    outside:
      "Look under old logs and wet leaves. Watch it but don't hold it, because its stinky juice can sting eyes.",
    legs: 200,
    kind: "Millipede, not an insect",
    sizeMm: 40,
    sizeLike: "your thumb",
  },
  slug: {
    id: "slug",
    name: "Leopard Slug",
    place: "backyard",
    way: "crawl",
    clue: "I have spots like a leopard, but I'm slow and slimy. Where's my shell? It's a secret!",
    secrets: [
      "A slug is like a snail with no house. But this one has a little flat shell hidden under its skin!",
      "It breathes through one hole in its side. The hole opens and closes, like a tiny window.",
      "A slug has thousands of teeth! They're too small to see, and they scrape up its food.",
    ],
    spots: [
      {
        at: "eye",
        label: "Four feelers",
        text: "The two long feelers have eyes on the ends. The two short ones are for smelling and tasting.",
      },
      {
        at: "cloak",
        label: "Spotty cloak",
        text: "The secret shell is hidden under here. Look on this slug's right side for its breathing hole.",
      },
      {
        at: "tail",
        label: "Slimy foot",
        text: "Its whole underneath is one big foot. It slides on slime, and leaves a shiny trail.",
      },
    ],
    outside:
      "Take a flashlight out on a damp night, and look by old logs. Just look: slug slime is hard to wash off!",
    legs: 0,
    kind: "Slug, a snail's cousin",
    sizeMm: 120,
    sizeLike: "your whole hand",
  },
  housefly: {
    id: "housefly",
    name: "House Fly",
    place: "backyard",
    way: "fly",
    clue: "Bzzzz! I love your picnic, and I can walk on the ceiling.",
    secrets: [
      "A fly tastes with its feet! It walks on your sandwich to find out if it's yummy.",
      "A fly can't chew. It spits on its food to make it runny, then slurps it all up. Ew!",
      "A fly sees faster than you do. Your quick hand looks slow to a fly, so it zips away in time.",
    ],
    spots: [
      {
        at: "eye",
        label: "Giant eyes",
        text: "Its eyes are so big and round that it can see nearly all around itself at once.",
      },
      {
        at: "foot",
        label: "Sticky feet",
        text: "Each foot has two tiny claws and two sticky pads. That's how it walks on the ceiling!",
      },
      {
        at: "wing",
        label: "Two wings",
        text: "Most flying insects have four wings. A fly has two, and two tiny knobs that help it balance.",
      },
    ],
    outside:
      "Look on a sunny wall. Watch it rub its feet together: it's cleaning them! And cover up your lunch.",
    legs: 6,
    kind: "Insect, a fly",
    sizeMm: 7,
    sizeLike: "a popcorn kernel",
  },
  molecricket: {
    id: "molecricket",
    name: "Mole Cricket",
    place: "backyard",
    way: "crawl",
    trick: "stomp",
    clue: "I'm brown and velvety, and I dig tunnels with hands like shovels.",
    secrets: [
      "Is it a mole? Is it a cricket? It's a cricket that digs like a mole!",
      "The boy sings in a tunnel shaped like a trumpet. It makes his song super loud!",
      "It can dig, and it can swim! Its velvety coat holds on to air, so it floats.",
    ],
    spots: [
      {
        at: "shovel",
        label: "Shovel hands",
        text: "These wide front legs have big strong claws. They push the dirt aside, just like a mole's hands.",
      },
      {
        at: "ear",
        label: "Ears on legs",
        text: "Its ears are on its front legs! They're tiny slits, just below the knees.",
      },
      {
        at: "wing",
        label: "Singing wings",
        text: "The boys sing by rubbing these short wings together. Prrrrrr!",
      },
    ],
    outside:
      "They live deep underground, so they're hard to find. On a warm night, listen for a long, low purr.",
    legs: 6,
    kind: "Insect, a cricket",
    sizeMm: 40,
    sizeLike: "a big strawberry",
  },
  inchworm: {
    id: "inchworm",
    name: "Inchworm",
    place: "meadow",
    way: "perch",
    clue: "Stretch, scrunch, stretch! I walk as if I'm measuring the twig.",
    secrets: [
      "It has legs at the front and legs at the back, but none in the middle. So it walks in loops!",
      "When it's scared, it holds on with its back feet and sticks out straight. Now it's a twig!",
      "It isn't a worm at all. It's a baby moth! One day it will grow wings.",
    ],
    spots: [
      {
        at: "middle",
        label: "Bendy middle",
        text: "There are no legs here, so its middle goes up in a big loop when the back feet catch up.",
      },
      {
        at: "grip",
        label: "Grippy back feet",
        text: "These four soft feet hold on tight while the front end reaches out for the next step.",
      },
      {
        at: "head",
        label: "Silk maker",
        text: "It makes silk with its mouth. If it falls off a leaf, it dangles on its own thread!",
      },
    ],
    outside:
      "In spring, look under trees for little green ones hanging on threads. Let one measure your finger!",
    legs: 10,
    kind: "Insect, a baby moth",
    sizeMm: 25,
    sizeLike: "a bottle cap",
  },
  shieldbug: {
    id: "shieldbug",
    name: "Shield Bug",
    place: "meadow",
    way: "crawl",
    trick: "shake",
    clue: "I'm green like a leaf, and shaped like a knight's shield. Bother me, and I make a stink!",
    secrets: [
      "Some people call it a stink bug. If it's bothered, it lets out a smelly juice. Phew!",
      "Before winter it turns brown, to match the old leaves. In spring it's green again!",
      "Baby shield bugs are round and have no wings. They get those when they're all grown up.",
    ],
    spots: [
      {
        at: "shield",
        label: "Shield",
        text: "This big triangle covers part of its wings. The whole bug is shaped like a shield.",
      },
      {
        at: "wing",
        label: "Wing tips",
        text: "These brown tips are the ends of its wings, folded one over the other.",
      },
      {
        at: "straw",
        label: "Straw mouth",
        text: "Its mouth is a straw for sipping plant juice. It keeps the straw folded under its body.",
      },
    ],
    outside:
      "Look on sunny leaves and bushes. Be slow and gentle with it, and it won't make a stink.",
    legs: 6,
    kind: "Insect, a true bug",
    sizeMm: 13,
    sizeLike: "a blueberry",
  },
  thornbug: {
    id: "thornbug",
    name: "Thorn Bug",
    place: "jungle",
    way: "perch",
    clue: "I look just like a thorn on a twig. Look again: thorns don't have feet!",
    secrets: [
      "A mother thorn bug stays with her babies. She guards them while they grow up on the twig.",
      "In danger, the babies all shake the twig together. Mother feels it, and hurries over to help!",
      "Lots of them sit on one twig together. Then it looks like a branch full of thorns!",
    ],
    spots: [
      {
        at: "thorn",
        label: "Thorn hat",
        text: "The thorn is part of its back. It starts just behind the head, and grows up tall and pointy.",
      },
      {
        at: "eye",
        label: "Eyes",
        text: "Peek under the hat! There's a little face down here, with an eye on each side.",
      },
      {
        at: "wing",
        label: "Hidden wings",
        text: "Its thin, clear wings are tucked in under the thorn. Yes, this thorn can fly!",
      },
    ],
    outside:
      "In warm places like Florida, look closely at twigs. Is one of those thorns looking back at you?",
    legs: 6,
    kind: "Insect, a treehopper",
    sizeMm: 12,
    sizeLike: "a thorn on a rose",
  },
  acornweevil: {
    id: "acornweevil",
    name: "Acorn Weevil",
    place: "meadow",
    way: "crawl",
    trick: "shake",
    clue: "I have the longest, bendiest nose you've ever seen, and I love oak trees.",
    secrets: [
      "That long snout isn't only a nose. There's a tiny mouth with jaws, right at the tip!",
      "A mother drills a hole in an acorn with her snout. Then she lays an egg inside. What a cosy nursery!",
      "The baby grows up inside the acorn. Then it chews a round hole, wiggles out and digs into the ground.",
    ],
    spots: [
      {
        at: "snout",
        label: "Long snout",
        text: "This one is a girl. Girls have longer snouts than boys, because they do the drilling.",
      },
      {
        at: "antenna",
        label: "Bendy antennae",
        text: "Its antennae grow out of its snout! They bend in the middle, like elbows.",
      },
      {
        at: "coat",
        label: "Speckled coat",
        text: "Its brown speckles match the oak tree, so it's hard to see.",
      },
    ],
    outside:
      "Look for old acorns with a neat round hole in them. A baby weevil climbed out of there!",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 8,
    sizeLike: "a sunflower seed",
  },
  mosquito: {
    id: "mosquito",
    name: "Mosquito",
    place: "backyard",
    way: "fly",
    trick: "snack",
    clue: "Eeeeeee! I sing a tiny, high song on summer nights.",
    secrets: [
      "Only the girls bite! They need it to make their eggs. The boys just sip sweet juice from flowers.",
      "Some mosquitoes love the smell of stinky feet! So wash those toes.",
      "Baby mosquitoes live in water. Most of them breathe through a little tube, like a snorkel!",
    ],
    spots: [
      {
        at: "antenna",
        label: "Feathery antennae",
        text: "These are extra fluffy, so it's a boy. He uses them to hear the girls' wings humming.",
      },
      {
        at: "wing",
        label: "Humming wings",
        text: "That high eeeee sound is its wings, beating hundreds of times every second!",
      },
      {
        at: "straw",
        label: "Long straw",
        text: "He sips flower juice through this. A boy can't bite you at all!",
      },
    ],
    outside:
      "They like to be out in the evening. Tip old water out of pots and buckets, and fewer will come.",
    legs: 6,
    kind: "Insect, a fly",
    sizeMm: 6,
    sizeLike: "a grain of rice",
  },
};
