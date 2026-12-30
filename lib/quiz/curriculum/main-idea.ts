import type { Question } from "../types";
import { tapAsk } from "./choices";

const BEES =
  "When a honeybee finds good flowers, she does not keep it secret. She flies home and dances. The direction of her wiggle shows the other bees which way to go. A longer wiggle means a longer trip. Without a single word, she has given directions to the whole hive.";

export const MAIN_IDEA: Question[] = [
  {
    id: "main-idea-6-001",
    skill: "main-idea",
    level: 6,
    say: "What is the big idea of this passage? Try to say it in one sentence.",
    otherWay:
      "A friend asks what this passage was mostly about. What would you say, in one sentence?",
    passage: BEES,
    expected: {
      kind: "open",
      accept: [
        "bees dance to tell other bees where the flowers are",
        "bees dance to show other bees where the flowers are",
        "bees dance to give directions",
        "bees tell each other where flowers are by dancing",
        "bees use a dance to tell the other bees where to go",
        "how bees dance to tell other bees where flowers are",
        "how bees tell each other where the flowers are",
        "a bee does a dance to tell the hive where flowers are",
      ],
      mustInclude:
        "Says that bees tell or show other bees where to go, or where flowers or food are. Saying how is good but not required. Only naming bees, or only one small fact, is close.",
      commonMistakes: [
        "bees",
        "flowers",
        "a longer wiggle means a longer trip",
        "bees make honey",
        "a bee dances because she is happy",
      ],
    },
    hint: "Find the surprising thing she does when she gets home. Then ask yourself what it is for.",
    answer:
      "Bees dance to tell the rest of the hive where the good flowers are. Every sentence helps explain that.",
    lesson: {
      open: "Big ideas can hide behind lots of small facts, so this takes some digging. I'll read it to you a part at a time.",
      openAgain:
        "Here is another way. Think of a table. The small facts are the legs, and the big idea is the top they hold up. Ask what all the facts are holding up together. A fact that is only one leg isn't the answer.",
      steps: [
        {
          ask: {
            say: "What does the bee do when she gets home?",
            passage:
              "When a honeybee finds good flowers, she does not keep it secret. She flies home and dances.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "dance",
                "dances",
                "she dances",
                "she does a dance",
                "a dance",
                "dancing",
                "she wiggles",
              ],
              mustInclude: "Says she dances or wiggles.",
              commonMistakes: [
                "makes honey",
                "goes to sleep",
                "keeps it secret",
              ],
            },
          },
          hint: "It's something people do when music comes on.",
          answer: "She dances.",
        },
        {
          ask: {
            say: "What can the other bees learn by watching her?",
            passage:
              "The direction of her wiggle shows the other bees which way to go. A longer wiggle means a longer trip.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "which way to go",
                "where to go",
                "where the flowers are",
                "how far to go",
                "how far it is",
                "which way to go and how far",
                "how to get to the flowers",
                "how to find the flowers",
                "the way to the flowers",
                "directions",
              ],
              mustInclude:
                "Says where to go, which way, how far, or how to find the flowers. Any one is enough.",
              commonMistakes: ["how to dance", "how to make honey", "to fly"],
            },
          },
          hint: "If you were a hungry bee, what would you want to know about those flowers?",
          answer: "They learn which way to fly, and how far.",
        },
        {
          ask: {
            say: "A good title fits every sentence, not just one. What title would you give this passage?",
            passage: BEES,
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "the bee dance",
                "the dancing bee",
                "the dancing bees",
                "dancing bees",
                "bee dance",
                "how bees talk",
                "how bees give directions",
                "how bees find flowers",
                "the wiggle dance",
                "dancing directions",
              ],
              mustInclude:
                "Any title about bees dancing, sharing news, or giving or finding directions. Only Bees or only Flowers is close.",
              commonMistakes: ["bees", "flowers", "honey"],
            },
          },
          hint: "Use what she does and why she does it. A silly title is fine if it fits.",
          answer: "One good title is, The Dance That Gives Directions.",
        },
      ],
    },
    checks: [
      {
        say: "What is this passage mostly about? Say it in one sentence.",
        passage:
          "An octopus has no shell to protect it. Luckily, it knows some tricks. It can squeeze into a tiny crack. It can change color to match the rocks. It can even squirt a cloud of dark ink and zoom away.",
        expected: {
          kind: "open",
          accept: [
            "how an octopus stays safe",
            "how octopuses stay safe",
            "how an octopus protects itself",
            "how octopuses protect themselves",
            "an octopus has tricks to stay safe",
            "an octopus has lots of ways to stay safe",
            "how an octopus hides and gets away",
            "octopuses have tricks to protect themselves",
          ],
          mustInclude:
            "Says an octopus has ways or tricks to stay safe, hide or get away. Only naming an octopus, or only one trick, is close.",
          commonMistakes: [
            "an octopus",
            "ink",
            "it can change color",
            "it has no shell",
          ],
        },
      },
      {
        say: "What is the big idea here? Say it in one sentence.",
        passage:
          "On the space station, you can't shake salt on your food. The grains would float off and get into the machines, so the salt is mixed into water. Bread makes crumbs, so astronauts use flat tortillas. Even juice comes in a bag with a straw.",
        expected: {
          kind: "open",
          accept: [
            "eating in space is different",
            "how astronauts eat in space",
            "how people eat in space",
            "astronauts have to eat in a different way",
            "food is different in space",
            "you have to eat differently in space",
            "eating in space is hard",
            "astronauts need special food",
          ],
          mustInclude:
            "Says that eating or food in space is different, tricky or done in a special way, or that it is about how astronauts eat. Only one small fact is close.",
          commonMistakes: [
            "salt",
            "space",
            "you can't have bread in space",
            "juice comes in a bag",
          ],
        },
      },
    ],
    samples: {
      right: [
        "bees dance to tell the other bees where the flowers are",
        "it's about how bees give directions with a dance",
        "that a bee can show her friends where to go",
        "so like when a bee finds flowers she goes home and does this dance thing and then all the other bees know where to go",
      ],
      wrong: [
        "flowers",
        "a longer wiggle is a longer trip",
        "it's about how bees make honey",
      ],
    },
  },
  {
    id: "main-idea-2-001",
    skill: "main-idea",
    level: 2,
    ...tapAsk(
      "Which one tells what the whole story is about?",
      [
        "An ant finds some food.",
        "*Ants work as a team.",
        "Ants dig a big room.",
        "Ants are very strong.",
      ],
      {
        passage:
          "One ant finds food and tells the rest. Two ants lift a big crumb. Ten ants dig a new room. They do it all side by side.",
      }
    ),
    otherWay:
      "Pick the one that fits every part of the story, not just one part.",
    hint: "Try each one on every sentence. Keep the one that always fits.",
    answer:
      "The whole story is about ants working as a team. In every part, ants help each other.",
    lesson: {
      open: "Finding the big idea is tricky, because every sentence says something true. This time I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Think of a big umbrella. The big idea is the umbrella, and every sentence has to fit under it. If your choice covers only one sentence, the umbrella is too small.",
      steps: [
        {
          ask: tapAsk(
            "Here is the first part. What does the ant do about the food?",
            ["It eats it all.", "It hides it.", "*It tells the others."],
            {
              passage: "One ant finds food and tells the rest.",
              hearFirst: true,
            }
          ),
          hint: "Listen for what comes right after finds food.",
          answer: "It tells the others, so they can all come and get some.",
        },
        {
          ask: tapAsk(
            "How do the ants get these big jobs done?",
            [
              "*They do them together.",
              "One strong ant does them.",
              "They wait for a new day.",
            ],
            {
              passage: "Two ants lift a big crumb. Ten ants dig a new room.",
              hearFirst: true,
            }
          ),
          hint: "Listen for how many ants there are each time.",
          answer: "They do them together. Two ants lift, and ten ants dig.",
        },
        {
          ask: tapAsk(
            "Now here is all of it. Which word fits every part?",
            ["eating", "*helping", "digging"],
            {
              passage:
                "One ant finds food and tells the rest. Two ants lift a big crumb. Ten ants dig a new room. They do it all side by side.",
              hearFirst: true,
            }
          ),
          hint: "Two of these words fit only one part. Look for the one that fits them all.",
          answer:
            "Helping fits every part. The ants help each other find food, lift and dig.",
        },
      ],
    },
    prove: tapAsk(
      "This one is about a cold day. Which one tells what all of it is about?",
      [
        "*Animals find ways to stay warm.",
        "A fox has a lot of thick fur.",
        "Animals love to play in the cold.",
        "A bear takes a nap in its den.",
      ],
      {
        passage:
          "It is so cold! A fox curls up in its thick fur. A bear naps in a den. The birds sit close on a branch.",
      }
    ),
    checks: [
      tapAsk(
        "Read this new one. Which one tells what all of it is about?",
        [
          "Some planes can land on water.",
          "*There are many kinds of planes.",
          "Jets can go faster than a truck.",
          "The best planes are very big.",
        ],
        {
          passage:
            "Jets go fast. Some planes land on water. Some planes are so small they have just one seat. One plane is so big it can lift a truck!",
        }
      ),
      tapAsk(
        "Here is a new one about a vet. Which one tells what all of it is about?",
        [
          "The vet has a pup and a cat.",
          "A bird has a very bad wing.",
          "The vet gives out lots of pills.",
          "*The vet helps sick animals.",
        ],
        {
          passage:
            "The vet wraps a pup's bad leg. She gives a sick cat a pill. Then she fixes a wing for a bird.",
        }
      ),
      tapAsk(
        "Here is a new one about the beach. Which one tells what all of it is about?",
        [
          "*Lots of animals live at the beach.",
          "Crabs dig deep holes in the sand.",
          "A starfish likes to sit in a pool.",
          "Gulls and crabs eat the same snack.",
        ],
        {
          passage:
            "Crabs dig in the sand. Gulls look for a snack. A starfish sits in a pool. Little bugs hop by the waves.",
        }
      ),
    ],
  },
  {
    id: "main-idea-5-001",
    skill: "main-idea",
    level: 5,
    ...tapAsk(
      "Which sentence tells the main idea of this passage?",
      [
        "Small fish like to hide from the big fish in portholes.",
        "Old ships sink when their metal gets too thin.",
        "*A sunken ship can turn into a home for sea life.",
        "Crabs would rather live in an engine room.",
      ],
      {
        passage:
          "When an old ship sinks, it can look like the end of its story. But soon tiny corals settle on the metal. Small fish hide in the portholes, and bigger fish come to hunt them. Crabs move into the engine room. After some years, the wreck can be busier than the sand around it ever was.",
      }
    ),
    otherWay:
      "If you could keep only one sentence to sum up this passage, which would you keep?",
    hint: "Look for the sentence that covers the whole passage, from the start to the end.",
    answer:
      "The main idea is that a sunken ship can turn into a home for sea life. The corals, the fish and the crabs are details that show it.",
    lesson: {
      open: "Main ideas are good at hiding, because the details around them are true too. This time I'll read to you, and we'll look at one part at a time.",
      openAgain:
        "Here is another way. Pretend a friend asks what you just read, and you have only one breath to tell them. You wouldn't pick one small fact. You would say the thing that all the facts are there to show.",
      steps: [
        {
          ask: tapAsk(
            "What do the corals, the fish and the crabs all do?",
            [
              "*They come to live at the wreck.",
              "They all hunt for smaller fish.",
              "They wear holes in the old metal.",
            ],
            {
              passage:
                "But soon tiny corals settle on the metal. Small fish hide in the portholes, and bigger fish come to hunt them. Crabs move into the engine room.",
              hearFirst: true,
            }
          ),
          hint: "Listen for where each animal goes.",
          answer: "They all come to live at the wreck.",
        },
        {
          ask: tapAsk(
            "What makes the wreck busier than the sand around it?",
            [
              "More ships sink there.",
              "*More animals live there.",
              "More divers swim there.",
            ],
            {
              passage:
                "Small fish hide in the portholes, and bigger fish come to hunt them. Crabs move into the engine room. After some years, the wreck can be busier than the sand around it ever was.",
              hearFirst: true,
            }
          ),
          hint: "Busy means a lot is going on. Think about who moved in.",
          answer:
            "More animals live there. The sand has few places to hide, and the wreck has lots.",
        },
        {
          ask: tapAsk(
            "Here is just one part. Could this be the main idea of the whole passage?",
            [
              "Yes, because every word of it is true.",
              "No, because it is not about any animals.",
              "*No, because it is only about the fish.",
            ],
            {
              passage:
                "Small fish hide in the portholes, and bigger fish come to hunt them.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the corals and the crabs. Are they in this part?",
          answer:
            "No. It is true, but it leaves out the corals and the crabs. It is one detail, and the main idea has to cover them all.",
        },
      ],
    },
    prove: tapAsk(
      "Here is a new passage. Which sentence tells its main idea?",
      [
        "*Sleeping in space takes some special tricks.",
        "Some astronauts wear eye masks when they sleep.",
        "A bed on a space station can go on a wall.",
        "Astronauts need more sleep than anyone else.",
      ],
      {
        passage:
          "On a space station there is no up or down, so a bed can go on a wall. Astronauts zip themselves into sleeping bags that are tied in place. If they didn't, they would drift around and bump into things. Some wear eye masks, because the station circles Earth so fast that they see the sun rise many times a day.",
      }
    ),
    checks: [
      tapAsk(
        "Read this new passage. Which sentence tells its main idea?",
        [
          "Some dogs have jobs at busy airports.",
          "Dogs can smell better than cats can.",
          "Dogs find hikers who are lost in snow.",
          "*Dogs help people by using their noses.",
        ],
        {
          passage:
            "A dog's nose is always working, and that can be good news for us. Dogs have found hikers lost in deep snow. At airports, some dogs sniff bags for things that aren't allowed. Others can smell when a person is about to get sick.",
        }
      ),
      tapAsk(
        "Here is a new passage about old airplanes. Which sentence tells its main idea?",
        [
          "Early planes were made of wood and cloth.",
          "*Flying was a rough ride in the early days.",
          "Farmers were the first people to fly planes.",
          "Pilots wore goggles so that they could see.",
        ],
        {
          passage:
            "Early airplanes were made of wood and cloth. Pilots sat outside in the wind and wore goggles to see. There was no heater, no snack and no bathroom. Some flights ended in a muddy field, with a surprised farmer looking on.",
        }
      ),
      tapAsk(
        "Here is a new passage about bugs. Which sentence tells its main idea?",
        [
          "A walking stick looks just like a little twig.",
          "Birds would rather eat a moth than a beetle.",
          "*Looking like something else keeps some bugs safe.",
          "Many moths have the same colors as tree bark.",
        ],
        {
          passage:
            "A walking stick looks just like a twig. Some moths match the bark of a tree. One beetle has the stripes of a wasp, so birds leave it alone. For a bug, a good costume can mean not being lunch.",
        }
      ),
    ],
  },
  {
    id: "main-idea-1-001",
    skill: "main-idea",
    level: 1,
    say: "What is all of this about? Try to say it in one sentence.",
    otherWay:
      "If you told a friend about this, what would you say it was mostly about?",
    passage:
      "Bats fly at night. Owls hunt at night. Foxes come out at night, too. They are all up when you are in bed!",
    expected: {
      kind: "open",
      accept: [
        "animals at night",
        "night animals",
        "animals that come out at night",
        "animals that are up at night",
        "animals that are awake at night",
        "animals that stay up at night",
        "animals that wake up at night",
        "animals come out at night",
        "animals are up at night",
        "animals are awake at night",
        "some animals come out at night",
        "some animals are up at night",
        "some animals are awake at night",
        "lots of animals come out at night",
        "what animals do at night",
        "it's about animals at night",
        "it's about night animals",
        "it's about animals that come out at night",
        "it's about what animals do at night",
      ],
      mustInclude:
        "Says animals that are up, out or busy at night. Naming only one animal, only animals, or only night is close.",
      commonMistakes: ["bats", "owls", "night", "animals", "you are in bed"],
    },
    hint: "Find the word you see again and again. Then think of one word for bats, owls and foxes.",
    answer:
      "It is about animals that are up at night. Every sentence tells about one of them.",
    lesson: {
      open: "Every part of this tells you something, so it's hard to know what to pick. I'll read it to you, and we'll look for what the parts share.",
      openAgain:
        "Here is another way. Put every part in one big box. Now you need to write on the lid what is in there. If you write down only one thing, the others don't belong. Find words that fit them all.",
      steps: [
        {
          ask: {
            say: "Bats, owls and foxes are not the same, but one word fits them all. What are they?",
            passage:
              "Bats fly at night. Owls hunt at night. Foxes come out at night, too.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "animals",
                "they're animals",
                "they are animals",
                "they are all animals",
                "animal",
                "an animal",
                "all animals",
                "wild animals",
                "night animals",
                "creatures",
              ],
              mustInclude: "Says animals or creatures.",
              commonMistakes: ["birds", "bugs", "pets"],
            },
          },
          hint: "Dogs, cows and frogs are that, too.",
          answer: "They are all animals.",
        },
        {
          ask: {
            say: "When do the bats fly and the owls hunt?",
            passage: "Bats fly at night. Owls hunt at night.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "night",
                "at night",
                "nighttime",
                "at nighttime",
                "in the night",
                "in the nighttime",
                "when it's dark",
                "when it is dark",
                "in the dark",
                "when it's night",
                "when i'm in bed",
                "when i'm asleep",
              ],
              mustInclude: "Says at night, or when it is dark.",
              commonMistakes: ["in the morning", "all day", "at lunch"],
            },
          },
          hint: "The moon is out then.",
          answer: "At night, when it is dark.",
        },
        {
          ask: {
            say: "Here is all of it. What name would you give this story?",
            passage:
              "Bats fly at night. Owls hunt at night. Foxes come out at night, too. They are all up when you are in bed!",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "night animals",
                "animals at night",
                "the night animals",
                "up at night",
                "awake at night",
                "up all night",
                "who is up at night",
                "animals in the night",
                "animals up at night",
                "the animals at night",
                "nighttime animals",
              ],
              mustInclude:
                "Any name about animals at night, or being up at night. Only one animal, or only night, is close.",
              commonMistakes: ["bats", "the owl", "bedtime"],
            },
          },
          hint: "Pick a name that fits the bats, the owls and the foxes.",
          answer: "One good name is, Who Is Up at Night. It fits every part.",
        },
      ],
    },
    checks: [
      {
        say: "What is all of this about? Say it in one sentence.",
        passage:
          "A pup can dig. A pup can chew. A pup can run after a ball. And oh, can a pup nap!",
        expected: {
          kind: "open",
          accept: [
            "what a pup can do",
            "what pups can do",
            "what a puppy can do",
            "what puppies can do",
            "what puppies do",
            "what pups do",
            "what dogs can do",
            "what a dog can do",
            "things a pup can do",
            "things pups can do",
            "things a puppy can do",
            "things puppies can do",
            "things puppies do",
            "all the things a pup can do",
            "all the things a puppy can do",
            "a pup can do lots of things",
            "pups can do lots of things",
            "puppies can do lots of things",
            "a puppy can do lots of things",
            "a pup can do a lot",
            "it's about what a pup can do",
            "it's about what puppies can do",
          ],
          mustInclude:
            "Says what a pup or dog can do, or that it can do many things. Only naming a pup, or only one thing it does, is close.",
          commonMistakes: ["a pup", "puppies", "digging", "a ball"],
        },
      },
      {
        say: "What is the big idea here? Say it in one sentence.",
        passage:
          "Some ships carry cars. Some ships carry food. Some ships carry people. One big ship carries planes!",
        expected: {
          kind: "open",
          accept: [
            "ships carry things",
            "ships can carry things",
            "ships carry lots of things",
            "ships can carry lots of things",
            "ships carry different things",
            "ships can carry different things",
            "ships carry all kinds of things",
            "ships can carry all kinds of things",
            "ships carry stuff",
            "ships can carry lots of stuff",
            "ships carry a lot of things",
            "what ships carry",
            "what ships can carry",
            "different ships carry different things",
            "things ships carry",
            "it's about what ships carry",
            "it's about what ships can carry",
            "it's about ships that carry things",
          ],
          mustInclude:
            "Says ships carry many or different things. Only naming ships, or only one thing they carry, is close.",
          commonMistakes: [
            "ships",
            "cars",
            "planes are big",
            "a ship has cars",
          ],
        },
      },
    ],
    samples: {
      right: [
        "animals at night",
        "it's about animals that wake up when it's dark",
        "some animals come out at night",
        "um there's bats and owls and foxes and they all come out in the night when I'm sleeping",
      ],
      wrong: ["bats", "it's about going to bed", "foxes are red"],
    },
  },
  {
    id: "main-idea-5-002",
    skill: "main-idea",
    level: 5,
    say: "What does this whole passage want you to know? Say it in one sentence.",
    otherWay:
      "A friend asks what you just read about, and you get only one sentence. What do you say?",
    passage:
      "A cat's whiskers are more than just long hairs. They reach out about as far as the sides of its body, so they tell the cat if it can fit through a gap. They can feel a tiny puff of air when something moves nearby. They even show how a cat feels. When a cat is curious, its whiskers often point forward.",
    expected: {
      kind: "open",
      accept: [
        "whiskers are useful",
        "whiskers are very useful",
        "whiskers are really useful",
        "a cat's whiskers are useful",
        "cat whiskers are useful",
        "whiskers are important",
        "a cat's whiskers are important",
        "whiskers help cats",
        "whiskers help a cat",
        "whiskers help the cat",
        "whiskers help cats a lot",
        "whiskers help cats in lots of ways",
        "whiskers help cats in many ways",
        "whiskers do a lot of things",
        "whiskers do lots of things",
        "whiskers do a lot of jobs",
        "whiskers do lots of jobs",
        "whiskers have lots of jobs",
        "whiskers have many jobs",
        "cats use their whiskers for lots of things",
        "cats use their whiskers for a lot of things",
        "cats use whiskers for lots of things",
        "cats need their whiskers",
        "how cats use their whiskers",
        "how cats use whiskers",
        "how whiskers help cats",
        "how whiskers help a cat",
        "what whiskers are for",
        "what whiskers do",
        "what cats use their whiskers for",
      ],
      mustInclude:
        "Says that whiskers are useful, do several things, or help a cat. Only naming whiskers or cats, or only one job, is close.",
      commonMistakes: [
        "cats",
        "whiskers",
        "whiskers are long",
        "cats can fit in small places",
        "cats are curious",
      ],
    },
    hint: "Each sentence tells you something new that they can do. What do all of those things add up to?",
    answer:
      "A cat's whiskers are useful, because they do many different jobs. Each fact in the passage is one of the jobs.",
    lesson: {
      open: "There are many facts here, and they all want to be the big one. I'll read you some of them, and we'll see what they have in common.",
      openAgain:
        "Here is another way. Ask two short questions. Who or what is this about? Then, what is the most important thing it says about that? Put your two answers together, and you have a sentence that covers it all.",
      steps: [
        {
          ask: {
            say: "A cat finds a hole in a fence. How could its whiskers help?",
            passage:
              "They reach out about as far as the sides of its body, so they tell the cat if it can fit through a gap.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "they tell it if it can fit",
                "they tell the cat if it can fit",
                "they tell it if it will fit",
                "they tell the cat if it will fit",
                "to see if it can fit",
                "to see if it fits",
                "to see if it will fit",
                "to tell if it can fit",
                "to know if it can fit",
                "if it can fit",
                "if it fits",
                "if it will fit",
                "it can tell if it fits",
                "it can tell if it can fit",
                "it can see if it fits",
                "it knows if it can fit",
                "it knows if it will fit",
                "so it knows if it can fit",
                "so it doesn't get stuck",
                "they measure it",
                "they measure the hole",
                "it can measure the hole",
              ],
              mustInclude:
                "Says they tell the cat if it can fit, measure the hole, or keep it from getting stuck.",
              commonMistakes: [
                "they make the hole bigger",
                "they tickle",
                "they pull it in",
              ],
            },
          },
          hint: "Think about what could go wrong if the cat just ran at the hole.",
          answer:
            "They tell the cat if the hole is wide enough for the rest of it.",
        },
        {
          ask: {
            say: "A mouse runs by in the dark. What could the whiskers do?",
            passage:
              "They can feel a tiny puff of air when something moves nearby.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "feel it",
                "they feel it",
                "they could feel it",
                "they can feel it",
                "feel the mouse",
                "they feel the mouse",
                "they could feel the mouse",
                "they can feel the mouse",
                "feel the air",
                "they feel the air",
                "they could feel the air",
                "they can feel the air",
                "feel the air move",
                "feel the puff of air",
                "feel a puff of air",
                "feel it move",
                "feel the mouse move",
                "sense it",
                "they could sense it",
                "tell the cat",
                "tell the cat it's there",
                "tell the cat where it is",
                "tell the cat there's a mouse",
                "help the cat find it",
                "help the cat catch it",
                "help it catch the mouse",
              ],
              mustInclude:
                "Says they feel the mouse or its puff of air, or help the cat find it.",
              commonMistakes: ["see it", "smell it", "nothing"],
            },
          },
          hint: "The mouse makes a small breeze as it goes past.",
          answer:
            "They could feel the air the mouse moves, even when it is too dark to see.",
        },
        {
          ask: {
            say: "Somebody tells you that whiskers are only there to look cute. What could you tell them?",
            passage: "A cat's whiskers are more than just long hairs.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "they help the cat",
                "they help cats",
                "they help it",
                "they are useful",
                "they're useful",
                "they do lots of things",
                "they do a lot of things",
                "they do stuff",
                "they do jobs",
                "they do lots of jobs",
                "they have jobs",
                "they have a job",
                "they are important",
                "they're important",
                "they can feel things",
                "they feel things",
                "they tell the cat if it can fit",
                "cats need them",
                "cats use them",
                "no they help the cat",
                "no they help cats",
                "no they're useful",
                "no they do lots of things",
              ],
              mustInclude:
                "Says whiskers help the cat, are useful, or do something. Only saying no is close.",
              commonMistakes: [
                "they do look cute",
                "they are just hairs",
                "that's right",
              ],
            },
          },
          hint: "Think about the hole in the fence, and the mouse in the dark.",
          answer:
            "You could tell them that whiskers have work to do. They measure, they feel, and they show a cat's mood.",
        },
      ],
    },
    checks: [
      {
        say: "What is the big idea of this passage? Say it in one sentence.",
        passage:
          "Before ships had computers, sailors looked for lighthouses at night. A light on the shore could warn them about rocks. Each lighthouse blinked in its own pattern, so sailors could work out where they were. In thick fog, some lighthouses blew a loud horn instead.",
        expected: {
          kind: "open",
          accept: [
            "lighthouses helped ships",
            "lighthouses help ships",
            "lighthouses helped sailors",
            "lighthouses help sailors",
            "lighthouses kept ships safe",
            "lighthouses keep ships safe",
            "lighthouses kept sailors safe",
            "lighthouses keep sailors safe",
            "lighthouses helped ships stay safe",
            "lighthouses helped sailors stay safe",
            "lighthouses helped keep ships safe",
            "lighthouses helped keep sailors safe",
            "how lighthouses helped ships",
            "how lighthouses helped sailors",
            "how lighthouses help ships",
            "how lighthouses help sailors",
            "how lighthouses kept ships safe",
            "how lighthouses kept sailors safe",
            "how lighthouses keep ships safe",
            "lighthouses were important",
            "lighthouses were useful",
            "what lighthouses are for",
            "what lighthouses did",
          ],
          mustInclude:
            "Says lighthouses helped ships or sailors, kept them safe, or told them things they needed to know. Only naming lighthouses, or only one fact, is close.",
          commonMistakes: [
            "lighthouses",
            "rocks",
            "they blink",
            "it was foggy",
          ],
        },
      },
      {
        say: "What is this passage mostly about? Say it in one sentence.",
        passage:
          "A sloth moves so slowly that tiny green algae can grow in its fur. The green makes the sloth hard to spot in a leafy tree. Eagles and wild cats notice things that move, so they may pass right by. A sloth doesn't have to win a race to get away.",
        expected: {
          kind: "open",
          accept: [
            "being slow helps sloths",
            "being slow helps a sloth",
            "being slow helps the sloth",
            "being slow helps sloths stay safe",
            "being slow helps a sloth stay safe",
            "being slow keeps sloths safe",
            "being slow keeps a sloth safe",
            "being slow keeps the sloth safe",
            "being slow helps sloths hide",
            "being slow helps a sloth hide",
            "being slow helps it hide",
            "being slow is good for sloths",
            "being slow is good for a sloth",
            "how being slow helps sloths",
            "how being slow helps a sloth",
            "how being slow keeps sloths safe",
            "how sloths stay safe",
            "how a sloth stays safe",
            "how sloths hide",
            "sloths stay safe by being slow",
            "sloths are safe because they are slow",
            "sloths are slow to stay safe",
            "sloths move slowly to stay safe",
            "moving slowly helps sloths",
            "moving slowly keeps sloths safe",
            "going slow helps sloths",
          ],
          mustInclude:
            "Says that being slow helps a sloth, or tells how a sloth stays safe or hidden. Only saying that sloths are slow, or only one fact, is close.",
          commonMistakes: ["sloths", "sloths are slow", "green fur", "trees"],
        },
      },
    ],
    samples: {
      right: [
        "whiskers help cats do lots of things",
        "it's about what cats use their whiskers for",
        "that whiskers are really useful",
        "so like a cat's whiskers aren't just for looking cute they can tell if it fits and they can feel stuff moving",
      ],
      wrong: [
        "cats",
        "whiskers point forward",
        "it's about cats catching mice",
      ],
    },
  },
];
