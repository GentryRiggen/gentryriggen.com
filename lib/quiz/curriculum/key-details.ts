import type { Question } from "../types";
import { tapAsk } from "./choices";

export const KEY_DETAILS: Question[] = [
  {
    id: "key-details-1-001",
    skill: "key-details",
    level: 1,
    say: "Where did the pup put the bone?",
    otherWay: "If you wanted to find that bone, where would you look?",
    passage:
      "Pip is a pup. He dug in the mud and got a bone. Then he hid it in my sock!",
    expected: {
      kind: "phrase",
      accept: [
        "sock",
        "a sock",
        "in a sock",
        "in the sock",
        "in my sock",
        "in your sock",
        "inside a sock",
        "it was in the sock",
        "it is in the sock",
        "he hid it in the sock",
        "he hid it in my sock",
        "he put it in a sock",
        "he put it in my sock",
      ],
      mustInclude: "Says the sock. Whose sock doesn't matter.",
      commonMistakes: ["in the mud", "in a hole", "he hid it"],
    },
    hint: "The bone was in the mud first. Read the last part to see where it went next.",
    answer: "The bone is in the sock. The last part tells us Pip hid it there.",
    lesson: {
      open: "Good, now we get to go looking. I'll read the story to you, and we'll follow that pup.",
      openAgain:
        "Here is another way. The word where is asking for a place. So hunt for little words like in, on, and under. The place comes right after them. If there is more than one place, check which one the question wants.",
      steps: [
        {
          ask: {
            say: "What did the pup find when he dug?",
            passage: "Pip is a pup. He dug in the mud and got a bone.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "bone",
                "a bone",
                "the bone",
                "he found a bone",
                "he got a bone",
              ],
              mustInclude: "Says a bone.",
              commonMistakes: ["mud", "a sock", "a bug"],
            },
          },
          hint: "It is something dogs love to chew.",
          answer: "He found a bone.",
        },
        {
          ask: {
            say: "What did the pup do with the bone after that?",
            passage: "Then he hid it in my sock!",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "hid it",
                "he hid it",
                "hide it",
                "he hided it",
                "he hid the bone",
                "he hid it in my sock",
                "he hid it in a sock",
                "he put it in my sock",
                "he put it in a sock",
              ],
              mustInclude: "Says he hid it, or put it in the sock.",
              commonMistakes: ["he ate it", "he dug it up", "he lost it"],
            },
          },
          hint: "Did he want everyone to see it?",
          answer: "He hid it, so no one would find it.",
        },
        {
          ask: {
            say: "One thing in this part goes on your foot. What is it?",
            passage: "Then he hid it in my sock!",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: ["sock", "a sock", "the sock", "my sock", "socks"],
              mustInclude: "Says a sock.",
              commonMistakes: ["a shoe", "a bone", "a toe"],
            },
          },
          hint: "It is soft, and it goes on before your shoe.",
          answer: "It is a sock. That is a funny place for a bone!",
        },
      ],
    },
    checks: [
      {
        say: "Where is the frog's hat now?",
        passage:
          "A frog got a red hat. Then he went for a swim. He left his hat on a log.",
        expected: {
          kind: "phrase",
          accept: [
            "log",
            "a log",
            "on a log",
            "on the log",
            "it is on a log",
            "it's on the log",
            "he left it on a log",
            "he left it on the log",
          ],
          mustInclude: "Says the log.",
          commonMistakes: ["on his head", "in the pond", "he left it"],
        },
      },
      {
        say: "Where did the cat hide the pen?",
        passage:
          "The cat got my pen. She ran up the steps. She hid it in my bed!",
        expected: {
          kind: "phrase",
          accept: [
            "bed",
            "in bed",
            "in my bed",
            "in the bed",
            "in your bed",
            "in a bed",
            "she hid it in my bed",
            "she hid it in the bed",
            "she put it in the bed",
          ],
          mustInclude: "Says the bed.",
          commonMistakes: ["on the steps", "up the steps", "under a rug"],
        },
      },
    ],
    samples: {
      right: [
        "in the sock",
        "a sock",
        "he hid it in my sock",
        "um first he got it in the mud and then and then he put it in the sock",
      ],
      wrong: ["in the mud", "he hid it", "in his dog house"],
    },
  },
  {
    id: "key-details-1-002",
    skill: "key-details",
    level: 1,
    say: "What made the crab fall in?",
    otherWay: "The crab was up on the rock, and then it wasn't. What did that?",
    passage:
      "A big crab sat on a rock. A wave hit the rock. Splash! The crab fell in the sea.",
    expected: {
      kind: "phrase",
      accept: [
        "wave",
        "a wave",
        "the wave",
        "a big wave",
        "the big wave",
        "it was a wave",
        "it was the wave",
        "the wave did",
        "the wave did it",
        "a wave hit it",
        "a wave hit the rock",
        "the wave hit the rock",
        "the wave hit it",
        "the wave pushed it",
        "the wave pushed him",
        "the wave knocked it in",
        "the wave knocked it off",
        "water",
        "the water",
      ],
      mustInclude: "Says the wave, or the water. Only saying splash is close.",
      commonMistakes: ["the rock", "it jumped in", "a fish", "the wind"],
    },
    hint: "Read the middle part again. Something came and hit the rock.",
    answer:
      "A wave did it. The wave hit the rock, and then the crab fell in the sea.",
    lesson: {
      open: "Lots of things happen to this crab in a very short time. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. When something happens in a story, go back one step. Read the part that comes just before it. That is often what made it happen.",
      steps: [
        {
          ask: {
            say: "Where was the crab at the start?",
            passage: "A big crab sat on a rock.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "rock",
                "a rock",
                "the rock",
                "on a rock",
                "on the rock",
                "it was on a rock",
                "it was on the rock",
                "he was on a rock",
                "it sat on a rock",
                "sitting on a rock",
                "on top of a rock",
              ],
              mustInclude: "Says on a rock.",
              commonMistakes: ["in the sea", "on the sand", "in a hole"],
            },
          },
          hint: "Listen for what the crab sat on.",
          answer: "It was on a rock.",
        },
        {
          ask: {
            say: "You hear a big splash close by. What do you think will get on you?",
            passage: "A wave hit the rock. Splash!",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "water",
                "the water",
                "some water",
                "lots of water",
                "sea water",
                "drops",
                "drops of water",
                "water drops",
                "i get wet",
                "i will get wet",
                "you get wet",
                "you will get wet",
                "wet",
              ],
              mustInclude: "Says water, or getting wet.",
              commonMistakes: ["sand", "mud", "nothing"],
            },
          },
          hint: "You might want a towel.",
          answer: "Water will. A wave is a big push of water.",
        },
        {
          ask: {
            say: "What did the crab do right after the splash?",
            passage: "Splash! The crab fell in the sea.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "it fell in",
                "it fell",
                "fell in",
                "fell",
                "he fell in",
                "he fell",
                "the crab fell in",
                "the crab fell",
                "it fell in the sea",
                "he fell in the sea",
                "the crab fell in the sea",
                "fell in the sea",
                "it fell in the water",
                "he fell in the water",
                "fell in the water",
                "it went in",
                "it went in the water",
                "it got wet",
                "he got wet",
                "the crab got wet",
                "got wet",
                "it swam",
                "he swam",
                "the crab swam",
                "swam",
                "it went under",
                "he went under",
                "the crab went under",
                "went under",
              ],
              mustInclude:
                "Says it fell or went in, got wet, swam, or went under.",
              commonMistakes: ["it ran away", "it sat down", "it got out"],
            },
          },
          hint: "It was up high. Then where did it end up?",
          answer:
            "It fell in the sea. First came the wave, and then the crab fell.",
        },
      ],
    },
    checks: [
      {
        say: "What made the leaf fall?",
        passage:
          "A bug sat on a leaf. A big wind came. The leaf fell, and so did the bug!",
        expected: {
          kind: "phrase",
          accept: [
            "wind",
            "the wind",
            "a wind",
            "a big wind",
            "the big wind",
            "it was the wind",
            "it was windy",
            "the wind did",
            "the wind did it",
            "the wind blew it",
            "the wind blew it off",
            "the wind blew the leaf",
            "because of the wind",
          ],
          mustInclude: "Says the wind.",
          commonMistakes: ["the bug", "the bug was too big", "the tree"],
        },
      },
      {
        say: "What made the box fall?",
        passage:
          "The cat got in a box. The dog ran up and gave it a bump. Thud! The box fell off the step.",
        expected: {
          kind: "phrase",
          accept: [
            "dog",
            "the dog",
            "a dog",
            "the dog did",
            "the dog did it",
            "it was the dog",
            "the dog bumped it",
            "the dog bumped the box",
            "the dog ran into it",
            "the dog hit it",
            "the dog pushed it",
            "the dog knocked it off",
          ],
          mustInclude: "Says the dog, or that the dog bumped it.",
          commonMistakes: ["the cat", "the box was too big", "the step"],
        },
      },
    ],
    samples: {
      right: [
        "a wave",
        "the water",
        "the wave hit the rock and he fell",
        "um it was sitting there and then this big wave came and it went splash and knocked it in",
      ],
      wrong: ["it jumped in", "the rock", "a shark"],
    },
  },
  {
    id: "key-details-2-001",
    skill: "key-details",
    level: 2,
    ...tapAsk(
      "What does the robot do right after he mops the deck?",
      [
        "He plugs himself in.",
        "He mops it again.",
        "*He feeds the cat.",
        "He steers the ship.",
      ],
      {
        passage:
          "Bolt is a robot on a ship. First he mops the deck. Next he feeds the cat. Last of all, he sits down and plugs himself in.",
      }
    ),
    otherWay:
      "The robot has three jobs, and he starts with the mop. What is his second job?",
    hint: "Find the word next in the story. Read what comes after it.",
    answer:
      "He feeds the cat. The word next tells us that this job comes after the mopping.",
    lesson: {
      open: "This robot has a lot to do, so it's easy to mix up his jobs. I'll read them to you, one at a time.",
      openAgain:
        "Here is another way. Hold up a finger for each thing that happens in the story, in order. Then touch the finger for the part you know, and move along by one.",
      steps: [
        {
          ask: tapAsk(
            "Which word tells you that no job came before this one?",
            ["mops", "*first", "deck"],
            { passage: "First he mops the deck.", hearFirst: true }
          ),
          hint: "You also use this word for the kid at the front of a line.",
          answer: "It is the word first. Nothing comes before first.",
        },
        {
          ask: tapAsk(
            "Now the robot has a new job. Who gets something to eat?",
            ["*the cat", "the robot", "the fish"],
            { passage: "Next he feeds the cat.", hearFirst: true }
          ),
          hint: "Listen for who he feeds.",
          answer:
            "The cat does. The word next tells you this comes after the first job.",
        },
        {
          ask: tapAsk(
            "When does the robot sit down?",
            [
              "at the very start",
              "while he mops the deck",
              "*after his other jobs",
            ],
            {
              passage: "Last of all, he sits down and plugs himself in.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the word last. What does that tell you?",
          answer:
            "He sits down after his other jobs. Last means nothing else comes later.",
        },
      ],
    },
    prove: tapAsk(
      "What does the bug do right after she has a drink?",
      [
        "She wakes up early.",
        "*She hides from a bird.",
        "She takes a long nap.",
        "She eats the wet leaf.",
      ],
      {
        passage:
          "The bug wakes up. She drinks from a wet leaf. Then she hides from a bird. At the end of the day, she takes a nap.",
      }
    ),
    checks: [
      tapAsk(
        "What do they do right after they get on the ship?",
        [
          "They pack a lunch.",
          "They swim to a rock.",
          "They all go to sleep.",
          "*They wave at whales.",
        ],
        {
          passage:
            "We pack a lunch. We get on a big ship. Then we wave at the whales. On the way home, we all sleep.",
        }
      ),
      tapAsk(
        "What did the pup do before his bath?",
        [
          "He ran in the sun.",
          "*He rolled in mud.",
          "He got very dry.",
          "He ate his lunch.",
        ],
        {
          passage:
            "The pup had a bath today. Before that, he rolled in the mud! After his bath, he ran in the sun to get dry.",
        }
      ),
      tapAsk(
        "Which thing does the frog do last?",
        [
          "*She sings a song.",
          "She eats a fly.",
          "She sits on a log.",
          "She takes a swim.",
        ],
        {
          passage:
            "A frog eats a fly. Next she takes a swim in the pond. After that, she sings a song.",
        }
      ),
    ],
  },
  {
    id: "key-details-5-001",
    skill: "key-details",
    level: 5,
    say: "How does the spider get air down to its web?",
    otherWay:
      "The web is deep under water, but there is air inside it. How did the air get there?",
    passage:
      "One kind of spider spends nearly its whole life under water, even though it breathes air. First it spins a web between water plants. Then it swims to the top and traps a bubble of air on its hairy belly. It lets the bubble go under the web. Trip by trip, the web fills up like a tiny tent.",
    expected: {
      kind: "open",
      accept: [
        "it carries it",
        "it carries bubbles",
        "it carries a bubble",
        "it carries bubbles down",
        "it carries a bubble down",
        "it carries it in bubbles",
        "it carries it on its belly",
        "it carries air on its belly",
        "it carries a bubble on its belly",
        "it brings bubbles",
        "it brings bubbles down",
        "it brings a bubble down",
        "it brings down bubbles",
        "it traps a bubble",
        "it traps bubbles",
        "it traps a bubble on its belly",
        "it traps it on its belly",
        "it traps bubbles on its belly",
        "it traps a bubble of air on its belly",
        "in bubbles",
        "in a bubble",
        "with bubbles",
        "with a bubble",
        "bubbles",
        "a bubble",
        "on its belly",
        "on its hairy belly",
        "it puts a bubble on its belly",
        "it swims up and gets a bubble",
        "it swims up and gets bubbles",
        "it gets bubbles from the top",
      ],
      mustInclude:
        "Says it brings or traps bubbles, or carries air on its belly or hair. Only saying it swims to the top is close.",
      commonMistakes: [
        "it holds its breath",
        "it spins a web",
        "it swims to the top",
        "with a straw",
      ],
    },
    hint: "Find the part where the spider swims up to the top. What does it do there?",
    answer:
      "It traps a bubble of air on its hairy belly and swims down with it. It does that again and again.",
    lesson: {
      open: "This spider lives such a strange life that it's a lot to take in. I'll read it to you, a part at a time.",
      openAgain:
        "Here is another way. A question that starts with how is asking for the steps. So find the place where the job begins, and follow it until the job is done. You can leave out the parts that are about something else.",
      steps: [
        {
          ask: {
            say: "What does this spider need that is hard to get down there?",
            passage:
              "One kind of spider spends nearly its whole life under water, even though it breathes air.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "air",
                "it needs air",
                "the air",
                "some air",
                "fresh air",
                "oxygen",
                "air to breathe",
                "to breathe",
                "it needs to breathe",
                "breathing",
              ],
              mustInclude: "Says air or oxygen, or that it needs to breathe.",
              commonMistakes: ["food", "water", "a web", "plants"],
            },
          },
          hint: "You would run out of it, too, if you sat at the bottom of a pool.",
          answer:
            "It needs air, and there isn't any down there for a spider to breathe.",
        },
        {
          ask: {
            say: "What does the spider pick up at the top?",
            passage:
              "Then it swims to the top and traps a bubble of air on its hairy belly.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "a bubble",
                "bubble",
                "the bubble",
                "bubbles",
                "air",
                "some air",
                "the air",
                "a bubble of air",
                "an air bubble",
                "air bubbles",
                "bubbles of air",
              ],
              mustInclude: "Says a bubble, or air.",
              commonMistakes: ["a bug", "a leaf", "its web", "food"],
            },
          },
          hint: "It is round, and it would pop if you poked it.",
          answer:
            "It picks up a bubble of air. The hairs on its belly hold the bubble in place.",
        },
        {
          ask: {
            say: "Why do you think the spider has to make so many trips?",
            passage:
              "It lets the bubble go under the web. Trip by trip, the web fills up like a tiny tent.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "to fill it up",
                "to fill up the web",
                "to fill the web",
                "to fill it",
                "to fill the web up",
                "to get enough air",
                "to get more air",
                "it needs more air",
                "it needs a lot of air",
                "it needs lots of air",
                "because it needs more air",
                "one bubble isn't enough",
                "one bubble is not enough",
                "because one bubble isn't enough",
                "one isn't enough",
                "the bubbles are small",
                "the bubble is small",
                "because the bubbles are small",
                "because the bubble is small",
                "the bubbles are tiny",
                "because the bubbles are tiny",
                "it can only carry one",
                "it can only carry one bubble",
                "it can only carry a little",
                "it can only bring a little",
              ],
              mustInclude:
                "Says one bubble is too small or not enough, or that it needs to fill the web or get more air.",
              commonMistakes: ["it forgets", "it likes to swim", "it is lost"],
            },
          },
          hint: "Think about how big a spider's belly is.",
          answer:
            "Each bubble is tiny, so it takes many trips to fill the web.",
        },
      ],
    },
    checks: [
      {
        say: "How does the otter keep from drifting away while it sleeps?",
        passage:
          "A sea otter often sleeps floating on its back. The water is always moving, so it could drift far away. Before a nap, it may wrap itself up in long seaweed, like a burrito. The seaweed grows up from the bottom of the sea, so the otter stays put.",
        expected: {
          kind: "open",
          accept: [
            "seaweed",
            "with seaweed",
            "in seaweed",
            "in the seaweed",
            "it uses seaweed",
            "it wraps up in seaweed",
            "it wraps itself in seaweed",
            "it wraps itself up in seaweed",
            "it wraps itself up",
            "it wraps seaweed around itself",
            "it wraps itself in the seaweed",
            "it gets wrapped in seaweed",
            "it gets wrapped up in seaweed",
            "it rolls in seaweed",
            "it rolls in the seaweed",
            "it rolls up in seaweed",
            "it rolls up in the seaweed",
            "it rolls itself in seaweed",
            "it rolls itself up in seaweed",
            "it rolls over in the seaweed",
            "it's wrapped in seaweed",
            "it holds on to seaweed",
            "it ties itself with seaweed",
          ],
          mustInclude: "Says it wraps or rolls itself up in seaweed.",
          commonMistakes: [
            "it sleeps on a rock",
            "it swims all night",
            "it sleeps on its back",
          ],
        },
      },
      {
        say: "How did the sailors find out how deep the water was?",
        passage:
          "Long ago, sailors had no machine to tell them how deep the water was. They tied a heavy lump of lead to a rope with knots in it, and dropped it over the side. When the lead hit the bottom, they counted how many knots had gone under.",
        expected: {
          kind: "open",
          accept: [
            "they counted the knots",
            "they counted knots",
            "counting the knots",
            "counting knots",
            "by counting the knots",
            "by counting knots",
            "they counted how many knots",
            "with a rope",
            "a rope",
            "they used a rope",
            "with the rope",
            "a rope with knots",
            "with a rope with knots",
            "they used a rope with knots",
            "they used a rope with knots in it",
            "they dropped a rope",
            "they dropped a rope in",
            "they dropped a rope with a weight",
            "they dropped the rope over the side",
            "with knots",
            "they used knots",
          ],
          mustInclude: "Says they used a rope or line, or counted the knots.",
          commonMistakes: [
            "they swam down",
            "they guessed",
            "with a machine",
            "with a stick",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it brings bubbles down",
        "it traps a bubble on its belly",
        "with bubbles from the top",
        "okay so it goes up and it gets a bubble stuck on its hair and then it swims back down and lets it go in the web",
      ],
      wrong: [
        "it holds its breath",
        "it makes a web",
        "it doesn't need any air",
      ],
    },
  },
  {
    id: "key-details-6-001",
    skill: "key-details",
    level: 6,
    ...tapAsk(
      "What put an end to the flying that day?",
      [
        "The brothers got very cold.",
        "*The wind flipped the plane.",
        "The engine ran out of gas.",
        "The plane landed too hard.",
      ],
      {
        passage:
          "On a windy December day in 1903, the Wright brothers took turns flying their new airplane. The first flight lasted just 12 seconds. The fourth one lasted 59 seconds. Then, while the plane was sitting on the sand, a strong gust of wind flipped it over. It never flew again, but it had already done something new.",
      }
    ),
    otherWay:
      "The plane flew four times that day, and then never again. Why not?",
    hint: "Find the fourth flight. Then read what happened after it.",
    answer:
      "A gust of wind flipped the plane over while it sat on the sand, and it never flew again.",
    lesson: {
      open: "A lot happens on one day in this passage, so it's easy to lose your place. I'll read it to you, a part at a time.",
      openAgain:
        "Here is another way. Turn the question into a hunt. Pick its most important word. Then slide down the passage, looking for that word or another word that means the same. When you find it, read the sentence before it and the sentence after it.",
      steps: [
        {
          ask: tapAsk(
            "How did the flights change as the day went on?",
            ["They got lower.", "They got bumpier.", "*They got longer."],
            {
              passage:
                "The first flight lasted just 12 seconds. The fourth one lasted 59 seconds.",
              hearFirst: true,
            }
          ),
          hint: "Listen to the two numbers.",
          answer:
            "They got longer. The first took 12 seconds, and the fourth took 59.",
        },
        {
          ask: tapAsk(
            "What was the plane doing when the trouble came?",
            [
              "*It was sitting still.",
              "It was taking off.",
              "It was up in the air.",
            ],
            {
              passage:
                "Then, while the plane was sitting on the sand, a strong gust of wind flipped it over.",
              hearFirst: true,
            }
          ),
          hint: "Listen for where the plane was.",
          answer:
            "It was sitting still on the sand. The flying had already stopped for a while.",
        },
        {
          ask: tapAsk(
            "What does the passage say about the plane after that?",
            [
              "It was soon fixed.",
              "*It was done flying.",
              "It was sold to a farmer.",
            ],
            {
              passage:
                "It never flew again, but it had already done something new.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the word never.",
          answer: "It was done flying. It never went up again.",
        },
      ],
    },
    prove: tapAsk(
      "Why were the cameras switched off?",
      [
        "to cool them down",
        "to help it go faster",
        "*to save power",
        "to keep them clean",
      ],
      {
        passage:
          "The spacecraft Voyager 1 left Earth in 1977. It flew past Jupiter and Saturn and sent back pictures. Years later, far from home, it turned its camera around and took one last picture of Earth. Soon after that, its cameras were switched off, so that its power would last longer.",
      }
    ),
    checks: [
      tapAsk(
        "What harm did the mice do on the ships?",
        [
          "They woke up the crew.",
          "They scared the cats.",
          "They hid in the beds.",
          "*They chewed the ropes.",
        ],
        {
          passage:
            "Sailors used to take cats along on long trips. Mice got into the food and chewed holes in the ropes. A good cat kept the mice away, and many sailors thought that cats brought good luck, too.",
        }
      ),
      tapAsk(
        "What do the ants use the leaves for?",
        [
          "*growing their food",
          "keeping off the rain",
          "making soft beds",
          "hiding from birds",
        ],
        {
          passage:
            "Leafcutter ants march home with bits of leaf over their heads. You might think the leaves are lunch, but they are not. The ants chew them up and use them to grow a kind of fungus under the ground. The fungus is what feeds the nest.",
        }
      ),
      tapAsk(
        "What did the student want to find out?",
        [
          "if spiders get sick in space",
          "how long a spider can live",
          "*if spiders can spin up there",
          "what spiders eat in space",
        ],
        {
          passage:
            "In 1973, two spiders named Arabella and Anita rode up to a space station. A student had asked if a spider could make a web with no gravity to help. The first webs were messy, but after a few days they looked much better.",
        }
      ),
    ],
  },
];
