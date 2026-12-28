/** More bugs, in the same shape and with the same care as bugs.ts. */
import type { Bug } from "../bugs";

export const GLOW_IDS = [
  "rosymaplemoth",
  "elephanthawkmoth",
  "atlasmoth",
  "cockchafer",
  "lacewing",
  "glowworm",
  "headlightbeetle",
  "railroadworm",
  "leafinsect",
  "deadleafbutterfly",
  "tortoisebeetle",
  "peacockspider",
  "wolfspider",
] as const;

export const GLOW_BUGS: Readonly<Record<(typeof GLOW_IDS)[number], Bug>> = {
  rosymaplemoth: {
    id: "rosymaplemoth",
    name: "Rosy Maple Moth",
    place: "night",
    way: "fly",
    trick: "lamp",
    clue: "I'm as fluffy as a teddy bear, and pink and yellow like candy.",
    secrets: [
      "A grown-up rosy maple moth never eats a thing. It has no working mouth!",
      "When it was a caterpillar, it was green with stripes and munched on maple leaves.",
      "It belongs to the giant silk moth family, but it's one of the smallest of them all.",
    ],
    spots: [
      {
        at: "fuzz",
        label: "Fluffy coat",
        text: "That fluff is made of tiny scales as thin as hairs. It's like wearing a fuzzy sweater.",
      },
      {
        at: "wing",
        label: "Candy wings",
        text: "The pink and yellow come from thousands of tiny scales, laid out like roof tiles.",
      },
      {
        at: "antenna",
        label: "Feather nose",
        text: "A boy moth smells with these feathers. He uses them to find a girl in the dark.",
      },
    ],
    outside:
      "On summer nights in eastern North America, look by a porch light near maple trees.",
    legs: 6,
    kind: "Insect, a moth",
    sizeMm: 45,
    isSpan: true,
    sizeLike: "a golf ball",
  },
  elephanthawkmoth: {
    id: "elephanthawkmoth",
    name: "Elephant Hawk-Moth",
    place: "night",
    way: "fly",
    trick: "lamp",
    clue: "I'm pink and green, and I'm named after an animal with a trunk.",
    secrets: [
      "Why elephant? Because its caterpillar looks just like a wriggly little elephant's trunk!",
      "It can see colors in the dark, when all we can see is gray.",
      "It doesn't land to have a drink. It hovers in the air in front of a flower!",
    ],
    spots: [
      {
        at: "eye",
        label: "Night eyes",
        text: "These big eyes catch so much light that it can find a flower by starlight.",
      },
      {
        at: "tongue",
        label: "Long straw",
        text: "It drinks sweet nectar through a tongue like a straw, then rolls it up.",
      },
      {
        at: "wing",
        label: "Speedy wings",
        text: "Long, pointed wings make it a fast flier, a bit like a little jet.",
      },
    ],
    outside:
      "In Europe, look for its fat caterpillar on fuchsia or willowherb at the end of summer.",
    legs: 6,
    kind: "Insect, a moth",
    sizeMm: 65,
    isSpan: true,
    sizeLike: "a tennis ball",
  },
  atlasmoth: {
    id: "atlasmoth",
    name: "Atlas Moth",
    place: "jungle",
    way: "fly",
    trick: "lamp",
    clue: "I'm one of the biggest moths in the world. Look out for the snakes on my wings!",
    secrets: [
      "Look at its wing tips. They look like two snake heads! That can fool a hungry bird.",
      "When it's scared, it drops to the ground and slowly flaps, so the pretend snakes move.",
      "This giant never eats. It lives on the food it saved up when it was a caterpillar.",
    ],
    spots: [
      {
        at: "snake",
        label: "Pretend snake",
        text: "Can you see the snake's eye and mouth? It's only a picture on the wing.",
      },
      {
        at: "window",
        label: "Little windows",
        text: "These patches have no color at all. You can see right through them!",
      },
      {
        at: "body",
        label: "Small body",
        text: "Such enormous wings, and such a little body! Nearly all of this moth is wing.",
      },
    ],
    outside:
      "They live in the forests of Asia. Some butterfly houses have them, resting on a wall.",
    legs: 6,
    kind: "Insect, a moth",
    sizeMm: 250,
    isSpan: true,
    sizeLike: "a dinner plate",
  },
  cockchafer: {
    id: "cockchafer",
    name: "May Bug",
    place: "night",
    way: "fly",
    trick: "lamp",
    clue: "Bzzz, bonk! I'm the clumsy beetle who bumps into your window in May.",
    secrets: [
      "A baby May bug lives under the ground for three or four years before it comes out to fly.",
      "Boys have seven leaves on each antenna, and girls have six. You can count them!",
      "It isn't a very good flier. It buzzes loudly and bumps into windows with lights on.",
    ],
    spots: [
      {
        at: "fan",
        label: "Fan antennae",
        text: "It opens these like little fans to smell the air. They help it find a friend in the dark.",
      },
      {
        at: "tail",
        label: "Pointy tail",
        text: "It looks like a stinger, but it isn't one. May bugs can't sting.",
      },
      {
        at: "shell",
        label: "Brown covers",
        text: "Two hard covers keep its flying wings safe. They pop up before it takes off.",
      },
    ],
    outside:
      "In Europe, listen for a loud buzz near trees and lit windows on warm evenings in May.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 28,
    sizeLike: "a grape",
  },
  lacewing: {
    id: "lacewing",
    name: "Green Lacewing",
    place: "night",
    way: "fly",
    trick: "lamp",
    clue: "My wings are like green lace, and my eyes shine like gold.",
    secrets: [
      "It has ears on its wings! They can hear a bat coming in the dark.",
      "Each egg sits on top of its own thin stalk, like a tiny balloon on a string.",
      "Some babies wear a coat of bits and pieces on their backs, so nobody can spot them.",
    ],
    spots: [
      {
        at: "eye",
        label: "Golden eyes",
        text: "These eyes really shine like gold. Each one is made of lots of tiny eyes.",
      },
      {
        at: "wing",
        label: "Lacy wings",
        text: "Count the wings: there are four! At rest, it holds them over its back like a tent.",
      },
      {
        at: "antenna",
        label: "Long feelers",
        text: "It smells the world with these. If you pick it up, it can make a stink of its own!",
      },
    ],
    outside:
      "Look by a lit window on a summer night. Gardeners love them, so let it fly home.",
    legs: 6,
    kind: "Insect",
    sizeMm: 28,
    isSpan: true,
    sizeLike: "a bottle cap",
  },
  glowworm: {
    id: "glowworm",
    name: "Glow-worm",
    place: "night",
    way: "crawl",
    trick: "flash",
    clue: "I can't fly, so I climb up the grass and shine my green light.",
    secrets: [
      "A glow-worm isn't a worm at all. It's a beetle! This one is a girl, and she has no wings.",
      "She shines her light to say, I'm over here! Then a boy with wings flies down to meet her.",
      "Baby glow-worms eat snails, but the grown-ups never eat anything.",
    ],
    spots: [
      {
        at: "light",
        label: "Tail light",
        text: "She makes this light inside her own body. It glows, but it doesn't get hot like a fire.",
      },
      {
        at: "head",
        label: "Hidden head",
        text: "Her little head is tucked under a shield, like a hood.",
      },
      {
        at: "foot",
        label: "Six little legs",
        text: "All six legs are up at the front. That's how you know she's an insect and not a worm.",
      },
    ],
    outside:
      "In Britain, look in long grass on a summer night. Look, but leave her there to shine.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 20,
    sizeLike: "a jelly bean",
  },
  headlightbeetle: {
    id: "headlightbeetle",
    name: "Headlight Beetle",
    place: "jungle",
    way: "crawl",
    trick: "flash",
    clue: "I walk around at night with two green headlights on.",
    secrets: [
      "It's one of the brightest glowing insects in the whole world.",
      "If it lands on its back, it goes click! It snaps its body and flips up into the air.",
      "It has a third light under its belly. You see that one when it opens its wings to fly.",
    ],
    spots: [
      {
        at: "lights",
        label: "Two headlights",
        text: "They look like big green eyes, but they aren't eyes at all. They're lamps!",
      },
      {
        at: "eye",
        label: "Real eyes",
        text: "Here are its real eyes, down at the front. They're small and black.",
      },
      {
        at: "hinge",
        label: "Click hinge",
        text: "It bends here. A little peg snaps into place, and click! Up it jumps.",
      },
    ],
    outside:
      "They live in warm places in the Americas. Look for two green lights in the dark.",
    legs: 6,
    kind: "Insect, a click beetle",
    sizeMm: 30,
    sizeLike: "a paper clip",
  },
  railroadworm: {
    id: "railroadworm",
    name: "Railroad Worm",
    place: "jungle",
    way: "crawl",
    trick: "flash",
    clue: "I have a red light in front and green lights down my sides. Choo choo!",
    secrets: [
      "In the dark it looks like a tiny train at night, with all of its windows lit up.",
      "It isn't a worm. It's a beetle! The girls never grow wings and keep looking like babies.",
      "A red light is very, very rare for an animal on land. Most bugs that glow are green or yellow.",
    ],
    spots: [
      {
        at: "headlight",
        label: "Red headlight",
        text: "Its whole head glows red, like the light on the back of a bike.",
      },
      {
        at: "windows",
        label: "Train windows",
        text: "Eleven green lights shine down each side. That's twenty-two little windows!",
      },
      {
        at: "foot",
        label: "Front feet",
        text: "It has just six legs, all up near its head. The rest of the train follows along.",
      },
    ],
    outside:
      "This one lives in South America. Fireflies are its cousins, so look for them at home.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 40,
    sizeLike: "your little finger",
  },
  leafinsect: {
    id: "leafinsect",
    name: "Leaf Insect",
    place: "jungle",
    way: "perch",
    clue: "Are you sure that's only a leaf? Leaves don't have six legs!",
    secrets: [
      "When it walks, it rocks from side to side, just like a leaf in the wind.",
      "Even its eggs are in disguise. They look just like little seeds!",
      "The girls look the most like leaves, but they can't fly. The boys are thinner, and they can.",
    ],
    spots: [
      {
        at: "wing",
        label: "Leafy back",
        text: "Look at the lines on its back. They're just like the lines on a real leaf.",
      },
      {
        at: "edge",
        label: "Nibbled edges",
        text: "Brown bits around the edge make it look like an old leaf that somebody nibbled.",
      },
      {
        at: "leg",
        label: "Leafy legs",
        text: "Even its legs have flat green flaps, like tiny leaves.",
      },
    ],
    outside:
      "They live in warm forests in Asia. Lots of zoos have them. Can you find one in its leaves?",
    legs: 6,
    kind: "Insect",
    sizeMm: 80,
    sizeLike: "a playing card",
  },
  deadleafbutterfly: {
    id: "deadleafbutterfly",
    name: "Dead Leaf Butterfly",
    place: "jungle",
    way: "perch",
    clue: "Shut, I'm a crinkly old leaf. Open, I'm bright blue and orange!",
    secrets: [
      "It closes its wings, and it's gone! It looks exactly like a dry brown leaf.",
      "The insides of its wings are a big surprise: shiny blue with a bright orange stripe.",
      "It can look different in the rainy season and the dry season, just like real leaves do.",
    ],
    spots: [
      {
        at: "rib",
        label: "Leaf line",
        text: "This dark line looks like the line down the middle of a leaf. It crosses both wings!",
      },
      {
        at: "stem",
        label: "Pretend stem",
        text: "Even the stalk of the leaf is there. It's a little tail on its back wing.",
      },
      {
        at: "tongue",
        label: "Drinking straw",
        text: "It sips ripe fruit and sweet tree sap through a tongue like a straw.",
      },
    ],
    outside:
      "They live in the forests of Asia. At a butterfly house, check the dry leaves twice!",
    legs: 6,
    kind: "Insect, a butterfly",
    sizeMm: 90,
    isSpan: true,
    sizeLike: "a teacup",
  },
  tortoisebeetle: {
    id: "tortoisebeetle",
    name: "Golden Tortoise Beetle",
    place: "log",
    way: "crawl",
    trick: "fwoop",
    clue: "I'm a tiny drop of shiny gold, with a see-through shell.",
    secrets: [
      "It can change color! If something bothers it, the gold fades and it turns orangey red.",
      "The gold is a trick of the light. Wet layers inside its shell shine like tiny mirrors.",
      "The babies hold an umbrella made of their own old poop! It keeps hungry bugs away.",
    ],
    spots: [
      {
        at: "shell",
        label: "Golden back",
        text: "It's as shiny as a gold ring, but only while the beetle is alive. It isn't real gold!",
      },
      {
        at: "rim",
        label: "See-through edge",
        text: "The edge of its shell is clear, like a little window all the way around.",
      },
      {
        at: "head",
        label: "Tucked-in head",
        text: "It can hide its head and feet under its shell, just like a tortoise.",
      },
    ],
    outside:
      "In North America, look for little holes in morning glory and sweet potato leaves.",
    legs: 6,
    kind: "Insect, a beetle",
    sizeMm: 6,
    sizeLike: "a lentil",
  },
  peacockspider: {
    id: "peacockspider",
    name: "Peacock Spider",
    place: "desert",
    way: "crawl",
    trick: "dance",
    clue: "I'm as small as a peppercorn, and I'm the best dancer in the desert!",
    secrets: [
      "He lifts up his bright fan and waves two legs in the air. It's a dance for a girl spider!",
      "He drums on the ground while he dances. She can feel the beat with her feet!",
      "The girls are plain brown. They watch the dance, and then they choose.",
    ],
    spots: [
      {
        at: "fan",
        label: "Bright fan",
        text: "When he isn't dancing, he folds the sides of his fan away around his body.",
      },
      {
        at: "legs",
        label: "Dancing legs",
        text: "He waves his third pair of legs, with their bright white tips, as he dances.",
      },
      {
        at: "eye",
        label: "Big eyes",
        text: "He has eight eyes. The two big ones in front see very well, and see colors, too.",
      },
    ],
    outside:
      "They live in Australia. At home, look for jumping spiders on a sunny wall.",
    legs: 8,
    kind: "Not an insect, a spider",
    sizeMm: 4,
    sizeLike: "a peppercorn",
  },
  wolfspider: {
    id: "wolfspider",
    name: "Wolf Spider",
    place: "night",
    way: "crawl",
    trick: "eyes",
    clue: "My eyes shine in your flashlight, and I carry my babies on my back.",
    secrets: [
      "Its eyes shine in a flashlight, just like a cat's! There are tiny mirrors inside them.",
      "A mother wolf spider gives all her babies a ride on her back, for a week or even longer.",
      "It doesn't wait in a web for its dinner. It goes hunting on foot, and it runs very fast!",
    ],
    spots: [
      {
        at: "eye",
        label: "Shiny eyes",
        text: "Eight eyes! There are four little ones in a row, two big ones, and two more on top.",
      },
      {
        at: "babies",
        label: "Babies on board",
        text: "These are her babies! They climb up as soon as they hatch, and hold on tight to her hairs.",
      },
      {
        at: "legs",
        label: "Running legs",
        text: "Hairs on its legs feel tiny shakes, so it knows when somebody is walking by.",
      },
    ],
    outside:
      "At night, hold a flashlight beside your eyes and look for green sparkles in the grass. Look, don't touch!",
    legs: 8,
    kind: "Not an insect, a spider",
    sizeMm: 20,
    sizeLike: "a grape",
  },
};
