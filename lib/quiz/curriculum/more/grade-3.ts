import type { Question } from "../../types";
import { tapAsk, tapPicture } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

const WATER_BEARS =
  "A water bear is a chubby animal, too small to see well without a lens. Scientists have frozen water bears, dried them out for years, and even sent them into space. When the water bears got some water again, many of them just walked off.";

export const GRADE_3_QUESTIONS: Question[] = [
  {
    id: "key-details-5-002",
    skill: "key-details",
    level: 5,
    ...tapAsk(
      "What does the anglerfish use her light for?",
      [
        "to see where she is going",
        "*to bring small fish close",
        "to scare away bigger fish",
        "to find her way back home",
      ],
      {
        passage:
          "Far down in the sea, where no sunlight reaches, an anglerfish waits. A thin rod grows out of her head, with a tiny glowing light at the end. Small fish see the light and swim over for a closer look. The anglerfish hardly moves at all. She just opens her mouth.",
      }
    ),
    otherWay:
      "The anglerfish has a light of her own. What good does it do her?",
    hint: "Find the part about the small fish. What do they do when they see the light?",
    answer:
      "It brings small fish close. They swim over to look at the light, and she eats them without chasing anybody.",
    lesson: {
      open: "It's dark down there, so this is an easy fish to lose. I'll read it to you, a part at a time.",
      openAgain:
        "Here is another way. When a question asks what something is for, look at what happens because of it. First find the thing. Then read on, and see who does something about it.",
      steps: [
        {
          ask: tapAsk(
            "Where is the anglerfish's light?",
            [
              "*on a rod from her head",
              "on the tip of her tail",
              "on a rock beside her",
            ],
            {
              passage:
                "A thin rod grows out of her head, with a tiny glowing light at the end.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the part of her that the rod grows out of.",
          answer:
            "It is on a rod that grows out of her head. It works a lot like a fishing rod.",
        },
        {
          ask: tapAsk(
            "What do the small fish do when they see the light?",
            [
              "They swim away from it.",
              "They stop and fall asleep.",
              "*They swim right up to it.",
            ],
            {
              passage:
                "Small fish see the light and swim over for a closer look.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the words closer look.",
          answer: "They swim right up to it. They want a closer look.",
        },
        {
          ask: tapAsk(
            "The anglerfish hardly moves. How does she still get her dinner?",
            [
              "She chases it very fast.",
              "*Her dinner swims to her.",
              "She eats plants on rocks.",
            ],
            {
              passage:
                "Small fish see the light and swim over for a closer look. The anglerfish hardly moves at all. She just opens her mouth.",
              hearFirst: true,
            }
          ),
          hint: "Think about who does all the swimming.",
          answer:
            "Her dinner swims to her. The light does the work, and she just waits.",
        },
      ],
    },
    prove: tapAsk(
      "What does the crab use the stinging animals for?",
      [
        "to keep its claws warm",
        "to help it walk better",
        "*to keep hungry fish off",
        "to feed to its babies",
      ],
      {
        passage:
          "A boxer crab is about as big as a coin. It walks around with a tiny stinging animal in each claw, like a boxer in gloves. When a hungry fish comes too close, the crab waves them in its face. Many fish decide to eat something else.",
      }
    ),
    checks: [
      tapAsk(
        "What does a camel's hump do for the camel?",
        [
          "It stores water for later.",
          "It gives riders a seat.",
          "It helps it walk faster.",
          "*It stores fat for later.",
        ],
        {
          passage:
            "People often say that a camel keeps water in its hump. It doesn't. The hump is full of fat. When there is nothing to eat for days, the camel's body uses up the fat, and the hump gets smaller and floppy. After some good meals, it stands up again.",
        }
      ),
      tapAsk(
        "What does the slime do for the hagfish?",
        [
          "*It makes a shark let go.",
          "It helps it hunt at night.",
          "It keeps its skin clean.",
          "It glues its eggs to rocks.",
        ],
        {
          passage:
            "A hagfish has a messy way to get out of trouble. When a shark bites it, it lets out slime. The slime swells up in the sea water and fills the shark's mouth with goo. The shark backs off, choking, and the hagfish swims away.",
        }
      ),
      tapAsk(
        "What is the sand on the train for?",
        [
          "to put out small fires",
          "*to help the wheels grip",
          "to make the train heavy",
          "to clean the dirty rails",
        ],
        {
          passage:
            "Train wheels are smooth steel, and so are the rails. On a wet day, the wheels can slip. So many trains carry a box of dry sand. When the wheels start to spin, the driver drops a little sand in front of them, and they hold on to the rails again.",
        }
      ),
    ],
  },
  {
    id: "key-details-6-002",
    skill: "key-details",
    level: 6,
    say: "It was only a puff of wind. Why did it tip the ship over so easily?",
    otherWay:
      "A puff of wind is not a storm. What was wrong with the ship, if a puff could push it over?",
    passage:
      "In 1628, a grand new warship called the Vasa set sail for the first time. She was very tall, with rows of heavy cannons. There was not enough weight down low to hold her steady. A puff of wind tipped her over, and water poured in through the open gun holes. She sank before she was out of the harbor.",
    expected: {
      kind: "open",
      accept: [
        "it was too heavy on top",
        "it was too heavy at the top",
        "it was heavy on top",
        "she was too heavy on top",
        "too heavy on top",
        "it was top heavy",
        "top heavy",
        "there wasn't enough weight at the bottom",
        "there wasn't enough weight down low",
        "there was not enough weight down low",
        "there wasn't enough weight on the bottom",
        "not enough weight at the bottom",
        "not enough weight down low",
        "not enough weight on the bottom",
        "it needed more weight at the bottom",
        "it needed more weight down low",
        "it was too light at the bottom",
        "the bottom was too light",
        "the cannons were too high up",
        "all the heavy stuff was up high",
        "it was too tall",
        "she was too tall",
        "it was too tall and heavy",
        "it wasn't steady",
        "it wasn't balanced",
        "it was wobbly",
      ],
      mustInclude:
        "Says the ship was too heavy up high, too tall, badly balanced or unsteady, or had too little weight down low. Only saying that it was heavy, or that water came in, is close.",
      commonMistakes: [
        "the wind was strong",
        "there was a storm",
        "it hit a rock",
        "water came in",
        "it was old",
      ],
    },
    hint: "Find the sentence about weight. Where was some of it missing?",
    answer:
      "The ship was too heavy up high, with too little weight down low to hold it steady. So a puff of wind was enough to push it over.",
    lesson: {
      open: "This ship is very famous, and not for its sailing. I'll read you what happened, a part at a time.",
      openAgain:
        "Here is another way. The reason for something often comes before it. So find the moment when the trouble starts. Then step back a sentence or two, and see what was already wrong.",
      steps: [
        {
          ask: {
            say: "What was the ship carrying that weighed a lot?",
            passage: "She was very tall, with rows of heavy cannons.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "cannons",
                "cannon",
                "the cannons",
                "heavy cannons",
                "rows of cannons",
                "lots of cannons",
                "a lot of cannons",
                "it was cannons",
                "guns",
                "big guns",
              ],
              mustInclude: "Says cannons or guns.",
              commonMistakes: ["gold", "people", "food", "sails"],
            },
          },
          hint: "They go boom.",
          answer:
            "It was carrying cannons, in rows along its tall sides. That is a lot of metal to put up there.",
        },
        {
          ask: {
            say: "Where did the ship need more weight?",
            passage: "There was not enough weight down low to hold her steady.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "down low",
                "low down",
                "low",
                "down",
                "at the bottom",
                "the bottom",
                "in the bottom",
                "on the bottom",
                "at the bottom of the ship",
                "in the bottom of the ship",
                "down at the bottom",
                "down below",
                "underneath",
              ],
              mustInclude: "Says down low, or at the bottom.",
              commonMistakes: ["on top", "at the front", "on the sails"],
            },
          },
          hint: "It is the part of a ship you can't see when it is in the water.",
          answer:
            "Down low, at the bottom. Weight down there helps a ship to stay upright.",
        },
        {
          ask: {
            say: "You put a heavy book on top of a tall paper cup. Then somebody bumps the table. What does the cup do?",
            expected: {
              kind: "phrase",
              accept: [
                "it falls",
                "it falls over",
                "it falls down",
                "it tips over",
                "it tips",
                "it will fall",
                "it will fall over",
                "it would fall",
                "it would fall over",
                "it would fall down",
                "falls over",
                "falls down",
                "falls",
                "fall over",
                "tips over",
                "the cup falls over",
                "it gets squished",
                "it gets crushed",
                "the book falls",
                "the book falls off",
              ],
              mustInclude:
                "Says that it falls, tips over or gets squashed, or that the book falls.",
              commonMistakes: ["nothing", "it stays there", "it floats"],
            },
          },
          hint: "Would you like to carry it across the room like that?",
          answer:
            "It tips over. When the heavy part is up high, a small push is enough. That is what happened to the ship.",
        },
      ],
    },
    checks: [
      {
        say: "Nobody planned for the tower to lean. Why does it?",
        passage:
          "Builders began the famous tower in Pisa more than 800 years ago. When they got to the third floor, it started to lean. The ground under one side was too soft to hold it up. They kept on building anyway. Today people come from all over the world to see it, and it still isn't straight.",
        expected: {
          kind: "open",
          accept: [
            "the ground is soft",
            "the ground was soft",
            "the ground is too soft",
            "the ground was too soft",
            "because the ground was soft",
            "because the ground was too soft",
            "soft ground",
            "it's on soft ground",
            "it was on soft ground",
            "they built it on soft ground",
            "the ground was soft on one side",
            "the ground is soft on one side",
            "one side was too soft",
            "one side was soft",
            "the dirt was too soft",
            "the dirt was soft",
            "the ground couldn't hold it up",
            "the ground couldn't hold it",
            "it sank on one side",
            "one side sank",
            "the ground is squishy",
          ],
          mustInclude:
            "Says the ground was soft or couldn't hold it up, or that one side sank.",
          commonMistakes: [
            "it is too tall",
            "the wind pushed it",
            "it is very old",
            "so people come and see it",
          ],
        },
      },
      {
        say: "Why did the spacecraft get too close to Mars?",
        passage:
          "In 1999, a spacecraft got to Mars after a trip of nine months. Then it was lost. Two teams on Earth had worked on it. One team did its math in pounds, but the other team used metric. Nobody noticed that the numbers didn't match, and the spacecraft flew much too close to the planet.",
        expected: {
          kind: "open",
          accept: [
            "the numbers didn't match",
            "their numbers didn't match",
            "because the numbers didn't match",
            "the numbers were wrong",
            "the numbers were different",
            "they had different numbers",
            "they got the numbers mixed up",
            "they mixed up the numbers",
            "they used different numbers",
            "they measured differently",
            "they measured in different ways",
            "they used different measurements",
            "they used different kinds of measuring",
            "the teams used different numbers",
            "the teams measured differently",
            "one used pounds and one used metric",
            "one team used pounds and the other used metric",
            "one team used pounds and one used metric",
            "they did the math different",
            "they did the math differently",
            "the math was wrong",
          ],
          mustInclude:
            "Says the two teams measured or did the math in different ways, or that the numbers were wrong or didn't match. Only saying that somebody made a mistake is close.",
          commonMistakes: [
            "it ran out of gas",
            "it was too fast",
            "it was lost",
            "Mars pulled it",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it was too heavy on top",
        "there wasn't enough weight on the bottom part",
        "because it was so tall it was all wobbly",
        "okay so they put like all these cannons up there and nothing heavy at the bottom so um it just tipped over",
      ],
      wrong: [
        "it was a really big storm",
        "it hit a rock",
        "because somebody made a hole in it",
      ],
    },
  },
  {
    id: "main-idea-6-002",
    skill: "main-idea",
    level: 6,
    ...tapAsk(
      "Which sentence tells the main idea of this passage?",
      [
        "Some water bears have been sent out into space.",
        "Scientists like to look at tiny animals.",
        "*A water bear can live through almost anything.",
        "Water bears are chubby and very hard to see.",
      ],
      { passage: WATER_BEARS }
    ),
    otherWay:
      "Somebody wants to know what this passage says, and you may read them only one sentence. Which one do you pick?",
    hint: "The best one has room for the freezing, the drying out and the trip to space.",
    answer:
      "The main idea is that a water bear can live through almost anything. The freezing, the drying and the trip to space all show how tough it is.",
    lesson: {
      open: "Some very odd things happen to one small animal here. Let's hear about them, and see what they add up to.",
      openAgain:
        "Here is another way. Take each choice, and hold it up against every sentence. If it only goes with one of them, it is too small. If it says more than the passage does, it is too big. Look for the one that fits.",
      steps: [
        {
          ask: tapAsk(
            "Would most animals be fine after all that?",
            [
              "Yes, they would like it.",
              "*No, most of them would die.",
              "Yes, but only the big ones.",
            ],
            {
              passage:
                "Scientists have frozen water bears, dried them out for years, and even sent them into space.",
              hearFirst: true,
            }
          ),
          hint: "Think of a goldfish. Which of those would you try on it?",
          answer: "No. Any one of those would be the end of most animals.",
        },
        {
          ask: tapAsk(
            "What was the surprise?",
            [
              "*Many of them were fine.",
              "They had grown much bigger.",
              "They had all gone missing.",
            ],
            {
              passage:
                "When the water bears got some water again, many of them just walked off.",
              hearFirst: true,
            }
          ),
          hint: "Listen to what they did after they got some water.",
          answer:
            "Many of them were fine. They got a little water, and off they went.",
        },
        {
          ask: tapAsk(
            "Which title fits the whole passage?",
            [
              "How to Freeze a Bear",
              "Animals Lost in Space",
              "*The Toughest Tiny Animal",
            ],
            { passage: WATER_BEARS, hearFirst: true }
          ),
          hint: "A good title has room for everything that happened, not just one part of it.",
          answer:
            "The Toughest Tiny Animal fits it all. Being tough is what every part of the passage shows.",
        },
      ],
    },
    prove: tapAsk(
      "Here is a new passage. Which sentence tells its main idea?",
      [
        "*Venus would be a terrible place to visit.",
        "Venus is almost the same size as Earth.",
        "The clouds on Venus are made of acid.",
        "People are going to live on Venus soon.",
      ],
      {
        passage:
          "Venus is almost as big as Earth, but don't pack your bags. It is hot enough there to melt some metals. The clouds are made of acid. The air presses down as hard as the water deep in the sea. The spacecraft that landed there all stopped working within a few hours.",
      }
    ),
    checks: [
      tapAsk(
        "Read this new passage. Which sentence tells its main idea?",
        [
          "Dried peas can be shot out of a long tube.",
          "*Some people had the job of waking others up.",
          "People long ago got up later than we do now.",
          "A long pole can reach a high bedroom window.",
        ],
        {
          passage:
            "Before most people had alarm clocks, some English towns had knocker-uppers. They walked the streets while it was still dark and tapped on bedroom windows with a long pole. One woman shot dried peas at the glass through a tube. People paid them a little each week, and got to work on time.",
        }
      ),
      tapAsk(
        "Here is a new passage about volcanoes. Which sentence tells its main idea?",
        [
          "Hawaii was made by volcanoes in the sea.",
          "A volcano can wreck everything around it.",
          "Coffee and grapes grow well in old ash.",
          "*Volcanoes do some good as well as harm.",
        ],
        {
          passage:
            "A volcano can wreck everything around it. But old ash turns into rich soil, and farmers grow coffee and grapes in it. Hawaii would not be there at all without volcanoes, because they built it up from the sea floor. In some places, the heat under the ground even makes electricity.",
        }
      ),
      tapAsk(
        "Here is a new passage about crows. Which sentence tells its main idea?",
        [
          "Crows like nuts more than any other kind of food.",
          "Some crows can turn a twig into a hook.",
          "*Crows are very good at working things out.",
          "Crows do not like people who are mean.",
        ],
        {
          passage:
            "A crow has a hard nut and no way to open it. So it drops the nut on a road, and waits for a car to crack it. Another kind of crow bends twigs into hooks, to pull bugs out of holes. Crows can even learn which people are mean, and stay away from them.",
        }
      ),
    ],
  },
  {
    id: "main-idea-5-003",
    skill: "main-idea",
    level: 5,
    say: "What is the most important thing this passage tells you? Say it in one sentence.",
    otherWay:
      "Pretend you are telling somebody what you just read, and you get one sentence. What would you say?",
    passage:
      "In space, your body has it too easy. You float everywhere, so your legs hardly work, and your muscles and bones get weaker. That's why astronauts exercise for about 2 hours every day. They run on a treadmill, with straps to hold them down. They even have a bike with no seat.",
    expected: {
      kind: "open",
      accept: [
        "astronauts have to exercise",
        "astronauts have to exercise a lot",
        "astronauts have to exercise every day",
        "astronauts have to exercise in space",
        "astronauts need to exercise",
        "astronauts need to exercise every day",
        "astronauts need to exercise in space",
        "astronauts exercise every day",
        "astronauts exercise in space",
        "astronauts exercise to stay strong",
        "astronauts exercise so they don't get weak",
        "astronauts have to exercise to stay strong",
        "astronauts have to exercise so they don't get weak",
        "astronauts have to exercise or they get weak",
        "astronauts have to work out",
        "astronauts have to work out every day",
        "you have to exercise in space",
        "you need to exercise in space",
        "you have to exercise in space or you get weak",
        "how astronauts stay strong",
        "how astronauts stay strong in space",
        "how astronauts exercise in space",
        "why astronauts exercise",
        "why astronauts have to exercise",
        "space makes you weak so you have to exercise",
      ],
      mustInclude:
        "Says that astronauts exercise or have to exercise in space, or how they stay strong there. Saying why is good but not needed. Only saying that floating makes you weak, only naming space or astronauts, or only one small fact, such as the bike, is close.",
      commonMistakes: [
        "space",
        "astronauts",
        "astronauts float",
        "the bike has no seat",
        "how to be an astronaut",
      ],
    },
    hint: "There is a problem in this passage, and something people do about it. Put the two together.",
    answer:
      "Astronauts have to exercise every day, because floating makes their bodies weak. The straps and the bike are only details.",
    lesson: {
      open: "This passage has a problem in it, and then what people do about the problem. I'll read you some of it, and we'll find both.",
      openAgain:
        "Here is another way. Many passages are made of two parts, a problem and what somebody does about it. Find both parts. Then join them with the word so, and you have your sentence.",
      steps: [
        {
          ask: {
            say: "What happens to an astronaut's muscles in space?",
            passage:
              "You float everywhere, so your legs hardly work, and your muscles and bones get weaker.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "they get weak",
                "they get weaker",
                "they get weaker and weaker",
                "they get really weak",
                "weaker",
                "weak",
                "get weak",
                "get weaker",
                "they become weak",
                "they turn weak",
                "they are weak",
                "they get smaller",
                "they shrink",
                "they're not strong",
                "they are not strong anymore",
              ],
              mustInclude: "Says they get weaker or smaller.",
              commonMistakes: [
                "they get stronger",
                "they float",
                "they get bigger",
              ],
            },
          },
          hint: "Carrying you around is what keeps your legs strong. Up there, they never have to.",
          answer: "They get weaker, because floating is no work at all.",
        },
        {
          ask: {
            say: "Why do they need straps when they run?",
            passage: "They run on a treadmill, with straps to hold them down.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "so they don't float away",
                "so they don't float",
                "so they won't float away",
                "so they don't float off",
                "they would float away",
                "because they would float away",
                "because they float",
                "they'd float away",
                "to stay down",
                "so they stay down",
                "to keep them down",
                "to hold them down",
                "so they stay on it",
                "so they stay on the treadmill",
                "so they don't fly away",
                "there's no gravity",
                "because there's no gravity",
              ],
              mustInclude:
                "Says they would float away, that the straps keep them down, or that there is no gravity.",
              commonMistakes: [
                "so they don't get tired",
                "so they go faster",
                "to look cool",
              ],
            },
          },
          hint: "One good step on Earth brings you back to the ground. What would it do up there?",
          answer:
            "They would float away with the first step. So the straps are a part of how they exercise.",
        },
        {
          ask: {
            say: "Finish this sentence for me. Floating makes astronauts weak, so every day they have to do what?",
            passage:
              "That's why astronauts exercise for about 2 hours every day.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "exercise",
                "exercise for 2 hours",
                "exercise a lot",
                "they exercise",
                "they have to exercise",
                "do exercise",
                "do exercises",
                "work out",
                "they work out",
                "they have to work out",
                "run",
                "run and ride a bike",
                "run on a treadmill",
                "ride a bike",
              ],
              mustInclude:
                "Says exercise, work out, or a kind of exercise, such as run.",
              commonMistakes: ["sleep", "eat", "float", "rest"],
            },
          },
          hint: "It takes them 2 hours, and it makes them puff.",
          answer:
            "They have to exercise. Floating makes astronauts weak, so they exercise every day. That is the main idea.",
        },
      ],
    },
    checks: [
      {
        say: "What is this passage mostly about? Say it in one sentence.",
        passage:
          "Winter in Antarctica is dark, windy and far below freezing. So emperor penguins stand together in one big, tight crowd. The birds on the outside block the wind, and the birds in the middle warm up. Then they all shuffle along, so that everybody gets a turn in the middle.",
        expected: {
          kind: "open",
          accept: [
            "how penguins stay warm",
            "how penguins keep warm",
            "how emperor penguins stay warm",
            "how emperor penguins keep warm",
            "how penguins stay warm in winter",
            "how penguins stay warm in the winter",
            "how penguins keep each other warm",
            "how penguins help each other stay warm",
            "penguins stay warm together",
            "penguins keep each other warm",
            "penguins help each other stay warm",
            "penguins stand together to stay warm",
            "penguins stand together to keep warm",
            "penguins huddle to stay warm",
            "penguins huddle to keep warm",
            "penguins huddle together to stay warm",
            "penguins huddle together to keep warm",
            "penguins take turns staying warm",
            "penguins take turns to stay warm",
            "penguins work together to stay warm",
            "how penguins live in the cold",
            "penguins work together",
            "penguins help each other",
          ],
          mustInclude:
            "Says penguins crowd together, help each other or have a way to stay warm. Only naming penguins, or only saying that it is cold, is close.",
          commonMistakes: [
            "penguins",
            "winter",
            "it is cold in Antarctica",
            "penguins like the snow",
          ],
        },
      },
      {
        say: "What is the big idea of this passage? Say it in one sentence.",
        passage:
          "A sloth does nothing fast. It can take weeks to use up one meal. It climbs down from its tree about once a week, to go to the bathroom. It moves so little that tiny green plants grow in its fur. That turns out to be handy, because a green sloth is hard to see in a tree.",
        expected: {
          kind: "open",
          accept: [
            "sloths are slow",
            "sloths are very slow",
            "sloths are really slow",
            "sloths are super slow",
            "sloths are so slow",
            "a sloth is slow",
            "a sloth is very slow",
            "a sloth is really slow",
            "sloths move slowly",
            "sloths move really slow",
            "sloths move very slowly",
            "sloths do everything slowly",
            "sloths do everything slow",
            "sloths are slow at everything",
            "sloths live very slowly",
            "sloths don't move much",
            "sloths hardly move",
            "sloths don't do anything fast",
            "sloths are never fast",
            "sloths are lazy",
            "how slow sloths are",
            "how slow a sloth is",
          ],
          mustInclude:
            "Says sloths are slow, lazy, or hardly move. Only naming sloths, or only one small fact, is close.",
          commonMistakes: [
            "sloths",
            "sloths are green",
            "sloths live in trees",
            "sloths go to the bathroom once a week",
          ],
        },
      },
    ],
    samples: {
      right: [
        "astronauts have to exercise every day",
        "it's about how astronauts stay strong up there",
        "if you go to space you gotta work out a lot",
        "um so when you're floating you get like really weak so the astronauts have to run and stuff for two hours",
      ],
      wrong: [
        "it's about space",
        "the bike doesn't have a seat",
        "how rockets fly",
      ],
    },
  },
  {
    id: "inference-5-003",
    skill: "inference",
    level: 5,
    say: "What did the parrot do wrong?",
    otherWay:
      "There was no treasure 9 steps from the tree. How did the parrot get it so wrong?",
    passage:
      "The captain couldn't find her glasses, so the parrot read the map to her. “Walk 9 steps from the tree,” it said. She walked 9 steps and dug until dark. No treasure. That night, the parrot turned the map around and looked again. It coughed. “Captain,” it said, “how do you feel about 6?”",
    expected: {
      kind: "open",
      accept: [
        "it read the map upside down",
        "he read the map upside down",
        "she read the map upside down",
        "the parrot read the map upside down",
        "it read it upside down",
        "he read it upside down",
        "it held the map upside down",
        "it had the map upside down",
        "he had the map upside down",
        "the map was upside down",
        "it was upside down",
        "upside down",
        "the number was upside down",
        "the 6 was upside down",
        "it read the 6 upside down",
        "it said 9 but it was 6",
        "it said 9 and it was 6",
        "it was 6 not 9",
        "it was 6",
        "it was really 6",
        "it should be 6",
        "it was supposed to be 6",
        "it should have said 6",
        "it thought the 6 was a 9",
        "it thought 6 was 9",
        "it mixed up 6 and 9",
        "it mixed up the 6 and the 9",
        "it read the wrong number",
        "it said the wrong number",
        "it told her the wrong number",
        "it got the number wrong",
        "it read the map wrong",
        "the parrot read the map wrong",
        "it had the map the wrong way",
      ],
      mustInclude:
        "Says the map or the number was upside down, or that the parrot read the map or the number wrong.",
      commonMistakes: [
        "it took the treasure",
        "it hid her glasses",
        "it coughed",
        "it dug in the wrong place",
        "nothing",
      ],
    },
    hint: "Draw a 9 in the air with your finger. What would it look like from the other side of a table?",
    answer:
      "It read the map upside down. A 6 looks like a 9 that way, so the captain dug in the wrong place.",
    lesson: {
      open: "The parrot isn't going to own up, so we'll have to catch it. I'll read you the clues.",
      openAgain:
        "Here is another way. When somebody does a thing twice, look for what they changed the second time. That's often what was wrong the first time. People don't always say so, but you can see it in what they do.",
      steps: [
        {
          ask: {
            say: "Why didn't the captain just read the map herself?",
            passage:
              "The captain couldn't find her glasses, so the parrot read the map to her.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "she couldn't see",
                "she couldn't see it",
                "she can't see",
                "she can't see it",
                "she couldn't read it",
                "she can't see without her glasses",
                "she couldn't see without her glasses",
                "she didn't have her glasses",
                "she didn't have her glasses on",
                "she lost her glasses",
                "she couldn't find her glasses",
                "she needed her glasses",
                "no glasses",
                "her glasses were lost",
                "because she lost her glasses",
              ],
              mustInclude:
                "Says she had no glasses, or couldn't see or read it.",
              commonMistakes: [
                "she was asleep",
                "the parrot hid it",
                "she was lazy",
              ],
            },
          },
          hint: "Something was missing from the end of her nose.",
          answer:
            "She couldn't see it without her glasses. So she had to trust a parrot.",
        },
        {
          ask: {
            say: "What did the parrot do before it looked at the map again?",
            passage:
              "That night, the parrot turned the map around and looked again.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "turned it around",
                "it turned it around",
                "he turned it around",
                "turned it",
                "it turned it",
                "it turned the map around",
                "it turned the map",
                "turned the map around",
                "turned the map",
                "it flipped it",
                "flipped it",
                "flipped it over",
                "it flipped the map",
                "it turned it upside down",
                "turned it upside down",
                "it turned it the other way",
                "turned it the other way",
                "it spun it around",
              ],
              mustInclude: "Says it turned or flipped the map.",
              commonMistakes: ["it ate it", "it folded it", "it coughed"],
            },
          },
          hint: "Listen for what comes just before the words looked again.",
          answer:
            "It turned the map around. So maybe it had the map the wrong way the first time.",
        },
        {
          ask: {
            say: "You write a 6 on some paper, and then you turn the paper upside down. What number does it look like now?",
            expected: {
              kind: "phrase",
              accept: [
                "9",
                "nine",
                "a 9",
                "a nine",
                "it looks like a 9",
                "it looks like a nine",
                "it looks like 9",
                "it looks like nine",
                "number 9",
                "it turns into a 9",
                "it turns into a nine",
              ],
              mustInclude: "Says 9.",
              commonMistakes: ["6", "8", "0", "a backwards 6"],
            },
          },
          hint: "Which other number has one loop and one tail?",
          answer:
            "It looks like a 9. That is what the parrot saw, because it had the map the wrong way up.",
        },
      ],
    },
    checks: [
      {
        say: "How did the knight really feel?",
        passage:
          "The knight said that he was not afraid of the cave. He said it four times. There was no wind that night, but when he got to the opening, his armor began to rattle. “You go in first,” he told his horse.",
        expected: {
          kind: "phrase",
          accept: [
            "scared",
            "he was scared",
            "he felt scared",
            "he's scared",
            "very scared",
            "really scared",
            "he was really scared",
            "he was very scared",
            "super scared",
            "scared of the cave",
            "he was scared of the cave",
            "afraid",
            "he was afraid",
            "really afraid",
            "nervous",
            "he was nervous",
            "worried",
            "he was worried",
            "frightened",
            "he was frightened",
            "terrified",
            "he was terrified",
            "not brave",
          ],
          mustInclude: "Says scared, afraid, nervous or worried.",
          commonMistakes: ["brave", "he was brave", "cold", "happy", "mad"],
        },
      },
      {
        say: "Whose footprints were the explorers following?",
        passage:
          "Two explorers were lost in the snow. They found some footprints and followed them, past a broken tree and around a hill. After an hour, they walked past the same broken tree. Now there were twice as many footprints. “It has found a friend,” whispered one of them. The other looked down at his own boots.",
        expected: {
          kind: "phrase",
          accept: [
            "their own",
            "their own footprints",
            "their own ones",
            "it was their own",
            "they were their own",
            "they were following their own",
            "they were following their own footprints",
            "theirs",
            "it was theirs",
            "they were theirs",
            "their footprints",
            "them",
            "it was them",
            "it's them",
            "they were following themselves",
            "themselves",
            "their boots",
            "from their boots",
          ],
          mustInclude: "Says the footprints were the explorers' own.",
          commonMistakes: [
            "a monster",
            "a bear",
            "a bear and its friend",
            "bigfoot",
            "somebody else",
          ],
        },
      },
    ],
    samples: {
      right: [
        "he had the map upside down",
        "it was supposed to be six",
        "it said the wrong number of steps",
        "so the six looked like a nine because um the parrot was holding it upside down the whole time",
      ],
      wrong: [
        "it stole the treasure",
        "it lost the captain's glasses",
        "it was coughing too much",
      ],
    },
  },
  {
    id: "inference-6-002",
    skill: "inference",
    level: 6,
    say: "Why did it take the keeper so long to find his hat?",
    otherWay:
      "His hat was probably right where he always put it. So what was he up to?",
    passage:
      "It was the keeper's last night at the lighthouse. From now on, a machine would light the lamp. He polished the glass twice. He climbed the stairs he had grumbled about for 30 years, and stopped to pat the rail. “A machine won't know the gulls,” he said. Then it took him a very long time to find his hat.",
    expected: {
      kind: "open",
      accept: [
        "he didn't want to leave",
        "he didn't want to go",
        "because he didn't want to leave",
        "because he didn't want to go",
        "he doesn't want to leave",
        "he doesn't want to go",
        "he didn't really want to leave",
        "he didn't really want to go",
        "he didn't want to leave the lighthouse",
        "he wanted to stay",
        "he wants to stay",
        "he wanted to stay longer",
        "he wanted to stay there",
        "so he could stay longer",
        "to stay longer",
        "he was sad",
        "he was sad to leave",
        "he was sad to go",
        "because he was sad",
        "he was sad about leaving",
        "he loved the lighthouse",
        "he loved it there",
        "he liked it there",
        "he liked the lighthouse",
        "he will miss it",
        "he'll miss it",
        "he was going to miss it",
        "he's going to miss it",
        "he was going to miss the lighthouse",
        "he was pretending",
        "he was pretending he couldn't find it",
      ],
      mustInclude:
        "Says he didn't want to leave, wanted to stay longer, was sad, would miss it, or was only pretending. Only saying that he lost it, or that it was dark, is wrong.",
      commonMistakes: [
        "he lost it",
        "it was dark",
        "he forgot where it was",
        "he was old",
        "a gull took it",
      ],
    },
    hint: "He polished the glass twice, and he patted the rail. What do those tell you about how he felt?",
    answer:
      "He didn't want to leave. He grumbled about the place, but he loved it, and looking for a hat gave him a little more time there.",
    lesson: {
      open: "Some people never say how they feel. This man grumbles, so don't listen to that. Watch what he does.",
      openAgain:
        "Here is another way. Put yourself in the story. Do the same things as him, one after another, in the same place. Then ask what you would have to be feeling to do all of them.",
      steps: [
        {
          ask: {
            say: "People pat a good dog, or an old car. Why would somebody pat a rail?",
            passage:
              "He climbed the stairs he had grumbled about for 30 years, and stopped to pat the rail.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "they like it",
                "because they like it",
                "he likes it",
                "because he likes it",
                "he liked it",
                "because he liked it",
                "he loves it",
                "because he loves it",
                "he loved it",
                "they love it",
                "because they love it",
                "to say goodbye",
                "to say bye",
                "he was saying goodbye",
                "it means goodbye",
                "to say thank you",
                "to say good job",
                "because it did a good job",
                "he will miss it",
                "he's going to miss it",
                "to be nice to it",
                "it's like his friend",
              ],
              mustInclude:
                "Says liking or loving it, thanking it, being kind to it, missing it, or saying goodbye.",
              commonMistakes: [
                "it was dirty",
                "he was mad at it",
                "to hold on",
                "so he doesn't fall",
              ],
            },
          },
          hint: "Would you pat something you couldn't stand?",
          answer:
            "He was fond of it. So he liked those stairs more than he let on.",
        },
        {
          ask: {
            say: "How do you think the keeper feels about the gulls?",
            passage: "“A machine won't know the gulls,” he said.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "he likes them",
                "he loves them",
                "he likes the gulls",
                "he loves the gulls",
                "he really likes them",
                "they're his friends",
                "they are his friends",
                "they're like his friends",
                "he cares about them",
                "he'll miss them",
                "he will miss them",
                "he's going to miss them",
                "he misses them",
                "he's worried about them",
                "he is worried about them",
                "sad",
                "he feels sad",
                "good",
                "happy",
                "he knows them",
              ],
              mustInclude:
                "Says he likes them, knows them, cares about them, is worried about them or will miss them.",
              commonMistakes: [
                "he hates them",
                "he is scared of them",
                "they are too loud",
              ],
            },
          },
          hint: "He has got to know them. Would you bother with that if you didn't care?",
          answer: "He cares about them, and he will miss them.",
        },
        {
          ask: {
            say: "You're having a great time at a friend's house, and somebody says it's time to go. It takes you ages to find your shoes. Why?",
            expected: {
              kind: "open",
              accept: [
                "i don't want to go",
                "i don't want to leave",
                "i don't want to go home",
                "you don't want to go",
                "you don't want to leave",
                "you don't want to go home",
                "because i don't want to go",
                "because i don't want to leave",
                "because you don't want to go",
                "because you don't want to leave",
                "because you don't want to go home",
                "because i don't want to go home",
                "i want to stay",
                "you want to stay",
                "because i want to stay",
                "because you want to stay",
                "to stay longer",
                "so i can stay longer",
                "so you can stay longer",
                "so i can play more",
                "because i'm having fun",
                "because you're having fun",
                "i'm pretending",
                "you're pretending",
              ],
              mustInclude:
                "Says not wanting to go, wanting to stay or play longer, having fun, or pretending.",
              commonMistakes: [
                "i lost them",
                "they are too small",
                "somebody took them",
              ],
            },
          },
          hint: "Do you really not know where they are?",
          answer:
            "You don't want to go, so you make it last a bit longer. The keeper did just the same with his hat.",
        },
      ],
    },
    checks: [
      {
        say: "What did the mayor really think of the soup?",
        passage:
          "The inventor was proud of her new robot cook. It rolled in and gave everybody a bowl of gray soup. “How delicious,” said the mayor. When nobody was looking, he tipped his bowl into a flower pot. By the end of dinner, the flower had lost all its petals.",
        expected: {
          kind: "open",
          accept: [
            "he didn't like it",
            "he did not like it",
            "he didn't like the soup",
            "he really didn't like it",
            "he hated it",
            "he hated the soup",
            "it was bad",
            "it was really bad",
            "it was gross",
            "it was yucky",
            "it was disgusting",
            "it was nasty",
            "it was terrible",
            "it was horrible",
            "it was awful",
            "it tasted bad",
            "it tasted gross",
            "bad",
            "gross",
            "yucky",
            "disgusting",
            "nasty",
            "that it was bad",
            "that it was gross",
            "that it was yucky",
            "that it was disgusting",
            "he thought it was bad",
            "he thought it was gross",
            "he thought it was yucky",
            "he thought it was disgusting",
          ],
          mustInclude: "Says he didn't like it, or that it was bad.",
          commonMistakes: [
            "it was delicious",
            "he liked it",
            "it was too hot",
            "he was full",
          ],
        },
      },
      {
        say: "Why did the guard say good morning to the old dinosaur a second time?",
        passage:
          "The museum guard always said good morning to the old dinosaur bones by the door. One day, a new dinosaur came, twice as big. The guard said good morning to the old one, and then to the new one. He looked back at the old bones for a while. Then he said it to them again.",
        expected: {
          kind: "open",
          accept: [
            "so it didn't feel left out",
            "so it doesn't feel left out",
            "so it won't feel left out",
            "so it wouldn't feel left out",
            "so he didn't feel left out",
            "so it wasn't sad",
            "so it isn't sad",
            "so it's not sad",
            "so it wouldn't be sad",
            "so it won't be sad",
            "so it doesn't feel sad",
            "so it doesn't get sad",
            "so it wasn't jealous",
            "so it wouldn't be jealous",
            "so it won't be jealous",
            "so it doesn't get jealous",
            "so it didn't feel bad",
            "so it doesn't feel bad",
            "so its feelings didn't get hurt",
            "he didn't want it to be sad",
            "he didn't want it to be jealous",
            "he didn't want it to feel left out",
            "he didn't want it to feel bad",
            "he felt bad for it",
            "he felt sorry for it",
            "he likes it more",
            "he likes it better",
            "he liked the old one better",
            "he still likes it",
            "it's his favorite",
            "to be nice",
            "to be nice to it",
          ],
          mustInclude:
            "Says he didn't want it to feel left out, sad, jealous or forgotten, that he was being kind, or that he still likes it, or likes it best.",
          commonMistakes: [
            "it didn't hear him",
            "he forgot",
            "it was asleep",
            "it was a new day",
          ],
        },
      },
    ],
    samples: {
      right: [
        "he didn't want to go",
        "because he loved the lighthouse",
        "he was sad so he was just pretending to look for it",
        "well he's been there like thirty years and he's gonna miss it so um he's going slow on purpose",
      ],
      wrong: [
        "he lost it",
        "because it was too dark to see",
        "the machine put it somewhere",
      ],
    },
  },
  {
    id: "inference-6-003",
    skill: "inference",
    level: 6,
    ...tapAsk(
      "What was the rain in this story?",
      [
        "*soda from somebody's cup",
        "water from a dark cloud",
        "mud from a deep puddle",
        "juice from a ripe orange",
      ],
      {
        passage:
          "The ground shook. A huge shadow covered the sun. Everyone dropped their crumbs and ran for the tunnel. Then came the rain, only it was sweet and brown and fizzy. It took all afternoon to dry out the beds. “Picnics,” said the queen, and she sighed.",
      }
    ),
    otherWay:
      "Something fell on the queen and her crew, and it got into all the beds. What was it?",
    hint: "Think about how it tasted, and what color it was. Then think about who carries crumbs into a tunnel.",
    answer:
      "It was soda from somebody's cup. The story is about ants at a picnic, and to an ant, a spilled drink is a flood.",
    lesson: {
      open: "Whoever is telling this story is very small, and doesn't know what our things are called. So we'll have to work it out.",
      openAgain:
        "Here is another way. Make the story into a picture in your head, and then step back from it. How big is everybody in it? What would you see if you were standing right there?",
      steps: [
        {
          ask: tapAsk(
            "Who is this story about?",
            ["people on a train", "*some ants at work", "birds in a nest"],
            {
              passage: "Everyone dropped their crumbs and ran for the tunnel.",
              hearFirst: true,
            }
          ),
          hint: "Who carries crumbs around, and lives in a tunnel?",
          answer:
            "It is about ants. They carry crumbs, they live in tunnels, and they have a queen.",
        },
        {
          ask: tapAsk(
            "What would feel like that to an ant?",
            [
              "a leaf in the wind",
              "a cloud in the sky",
              "*a person walking by",
            ],
            {
              passage: "The ground shook. A huge shadow covered the sun.",
              hearFirst: true,
            }
          ),
          hint: "Which of these could make the ground shake?",
          answer:
            "A person walking by. One big foot could shake the ground and block out the sun.",
        },
        {
          ask: tapAsk(
            "Which of these is sweet, brown and fizzy?",
            ["*soda", "milk", "mud"],
            {
              passage:
                "Then came the rain, only it was sweet and brown and fizzy.",
              hearFirst: true,
            }
          ),
          hint: "It comes in a can, and it tickles your nose.",
          answer:
            "Soda is. So it wasn't rain at all. Somebody spilled a drink on the ants.",
        },
      ],
    },
    prove: tapAsk(
      "What was the island really?",
      ["a sunken ship", "a pile of rocks", "a big iceberg", "*a sleepy whale"],
      {
        passage:
          "The sailors rowed out to a small gray island. It had no trees, and it felt oddly smooth and warm. They lit a fire to cook their dinner. Just as the pot began to boil, the island gave a great shiver. It blew a jet of water into the air, and then it dived.",
      }
    ),
    checks: [
      tapAsk(
        "Who is this story about?",
        [
          "a very hungry bat",
          "*a very noisy bug",
          "a very small owl",
          "a very lost mole",
        ],
        {
          passage:
            "It had been under the ground for 17 years. One warm night, it dug its way up, climbed a tree, and wriggled out of its old skin. Its new wings were still soft. By the next week there were thousands of them in the trees, and nobody on the street could sleep.",
        }
      ),
      tapAsk(
        "Where is the captain?",
        [
          "under the sea",
          "in a hot desert",
          "*on the moon",
          "at the North Pole",
        ],
        {
          passage:
            "The captain gave one small push, and sailed slowly over a rock as big as a car. Her boots left marks that no wind would ever blow away. She tapped her radio. Far off in the black sky hung a small blue ball, and everybody she knew was on it.",
        }
      ),
      tapAsk(
        "What happened to the snowman?",
        [
          "He walked back home.",
          "He fell into a pond.",
          "A rabbit ate him up.",
          "*He melted in the sun.",
        ],
        {
          passage:
            "By noon, the snowman's hat was lying on the grass. Next to it were two sticks, a carrot and a very big puddle. A rabbit looked at the carrot, and then she looked up at the bright blue sky. “Thank you,” she said.",
        }
      ),
    ],
  },
  {
    id: "vocabulary-5-002",
    skill: "vocabulary",
    level: 5,
    say: "The ship was abandoned. The beds were made and the table was set, but there was dust on everything, and not one person on board. What does abandoned mean?",
    otherWay:
      "The birds built a nest in May. By July it was abandoned, with just one old feather in it. What does abandoned mean?",
    expected: {
      kind: "phrase",
      accept: [
        "left behind",
        "left alone",
        "left",
        "it was left",
        "it was left behind",
        "it was left alone",
        "it got left behind",
        "it means left behind",
        "it means left alone",
        "everyone left",
        "everybody left",
        "everyone left it",
        "everybody left it",
        "they left",
        "they left it",
        "they left it behind",
        "they left it there",
        "people left",
        "people left it",
        "somebody left it",
        "someone left it",
        "somebody left it behind",
        "when people leave something",
        "when you leave something",
        "when you leave something behind",
        "when everybody leaves",
        "nobody is there",
        "nobody's there",
        "nobody is there anymore",
        "nobody's there anymore",
        "no one is there",
        "no one is there anymore",
        "nobody lives there",
        "nobody lives there anymore",
        "no one lives there",
        "no one lives there anymore",
        "nobody uses it anymore",
        "nobody wants it anymore",
        "everyone is gone",
        "everybody is gone",
        "everyone went away",
        "everybody went away",
      ],
      mustInclude:
        "Says left behind or left alone, that the people went away, or that nobody is there or uses it any more. Only saying empty, old or dusty is close.",
      commonMistakes: ["old", "dusty", "scary", "clean", "sunk", "haunted"],
    },
    hint: "Somebody made those beds. Where is that somebody now?",
    answer:
      "Abandoned means left behind for good. The people went away, and nobody came back for the ship.",
    lesson: {
      open: "There's a mystery inside this word. Let's take a look around the ship, and see what we can work out.",
      openAgain:
        "Here is another way. Look at what is still in the story, and then at what is missing. The beds are there, and the table is there. What's missing is what the word is all about.",
      steps: [
        {
          ask: {
            say: "The table on the ship is set with plates and forks. What does that tell you?",
            expected: {
              kind: "open",
              accept: [
                "people were there",
                "there were people",
                "there were people there",
                "people used to be there",
                "people lived there",
                "people used to live there",
                "somebody was there",
                "someone was there",
                "somebody lived there",
                "someone lived there",
                "somebody set it",
                "someone set it",
                "somebody set the table",
                "someone set the table",
                "they were going to eat",
                "they were about to eat",
                "somebody was going to eat",
                "someone was going to eat",
                "people were going to eat",
                "people were about to eat",
                "it was dinner time",
                "it's time to eat",
              ],
              mustInclude:
                "Says that people had been there, or that somebody was going to eat.",
              commonMistakes: [
                "ghosts",
                "it is clean",
                "nobody was ever there",
              ],
            },
          },
          hint: "Do plates walk to the table by themselves?",
          answer: "People had been there. Somebody set that table.",
        },
        {
          ask: {
            say: "Now there is thick dust all over the plates. What does the dust tell you?",
            expected: {
              kind: "open",
              accept: [
                "it's been a long time",
                "it was a long time ago",
                "a long time",
                "they've been gone a long time",
                "they were gone a long time",
                "nobody has been there for a long time",
                "nobody was there for a long time",
                "no one has been there for a long time",
                "nobody has been there",
                "nobody was there",
                "nobody is there",
                "no one is there",
                "nobody cleaned it",
                "nobody cleaned",
                "nobody cleans it",
                "no one cleaned it",
                "nobody used them",
                "nobody ate",
                "it's old",
                "they're old",
                "they never came back",
                "they didn't come back",
              ],
              mustInclude:
                "Says a long time has gone by, or that nobody has been there, eaten or cleaned.",
              commonMistakes: ["it was windy", "they are messy", "it is sand"],
            },
          },
          hint: "Your own table isn't that dusty. Why not?",
          answer:
            "Nobody has been there for a long time. They went away, and they never came back.",
        },
        {
          ask: tapAsk(
            "A family moves away and leaves an old car in a field. They never come back for it. Which word fits the car?",
            ["borrowed", "repaired", "*abandoned"]
          ),
          hint: "Nobody lent it to anyone, and nobody fixed it. It just sits there on its own.",
          answer:
            "The car is abandoned. Its people left it behind for good, like the ship.",
        },
      ],
    },
    checks: [
      {
        say: "The soup had a peculiar smell, a bit like roses and a bit like feet. Nobody had smelled anything like it. What does peculiar mean?",
        expected: {
          kind: "phrase",
          accept: [
            "strange",
            "very strange",
            "really strange",
            "it means strange",
            "it's strange",
            "weird",
            "very weird",
            "really weird",
            "kind of weird",
            "it means weird",
            "it's weird",
            "it was weird",
            "it smells weird",
            "odd",
            "it means odd",
            "unusual",
            "it means unusual",
            "different",
            "it means different",
            "funny",
            "not normal",
            "it's not normal",
            "it means not normal",
            "new",
          ],
          mustInclude:
            "Says strange, weird, odd, different or unusual. Only saying that it is bad or stinky is close.",
          commonMistakes: ["bad", "stinky", "yummy", "gross", "hot"],
        },
      },
      {
        say: "The bear woke up ravenous. She ate all the fish in the camper's cooler, and then she started on the cooler. What does ravenous mean?",
        expected: {
          kind: "phrase",
          accept: [
            "hungry",
            "very hungry",
            "really hungry",
            "super hungry",
            "so hungry",
            "very very hungry",
            "really really hungry",
            "extra hungry",
            "she was hungry",
            "she was very hungry",
            "she was really hungry",
            "she was so hungry",
            "it means hungry",
            "it means very hungry",
            "it means really hungry",
            "it means you're hungry",
            "it means you're really hungry",
            "starving",
            "she was starving",
            "it means starving",
            "hungry for everything",
          ],
          mustInclude: "Says hungry or starving.",
          commonMistakes: ["angry", "full", "tired", "early", "strong"],
        },
      },
    ],
    samples: {
      right: [
        "everybody left",
        "it means they left it behind",
        "like nobody lives there anymore",
        "um like when there used to be people but then they went away and they just left the ship there",
      ],
      wrong: ["it means dusty", "it's a pirate ship", "it was sinking"],
    },
  },
  {
    id: "vocabulary-6-002",
    skill: "vocabulary",
    level: 6,
    ...tapAsk(
      "The ice was treacherous. The explorers crossed one at a time, with a rope around each of them. What does treacherous mean?",
      ["far from home", "nice to look at", "hard to find", "*full of danger"]
    ),
    otherWay:
      "The road was treacherous that night. There was ice under the snow, and cars kept sliding. What does treacherous mean?",
    hint: "Those explorers are being very careful. Why would each of them want a rope?",
    answer:
      "Treacherous means full of danger, and often it is danger you can't see. The ice looked solid, but it could crack.",
    lesson: {
      open: "You may never have met this word before. That's fine, because the explorers are acting it out for you.",
      openAgain:
        "Here is another way. Nobody ties on a rope for fun. When people in a story do something careful, they have a reason. Work out the reason, and you are very close to the word.",
      steps: [
        {
          ask: tapAsk(
            "The explorers crossed the ice one at a time. What were they worried about?",
            [
              "*The ice might break.",
              "They might get bored.",
              "The ice might be dirty.",
            ]
          ),
          hint: "What could happen if they all stood on it together?",
          answer:
            "The ice might break if too many of them stood on it at once.",
        },
        {
          ask: tapAsk(
            "Each explorer had a rope tied on. What was the rope for?",
            [
              "to hold their coats shut",
              "*to pull them back out",
              "to measure the snow",
            ]
          ),
          hint: "Think about what the others could do if one of them fell in.",
          answer: "The others could pull them back out if they fell in.",
        },
        {
          ask: tapAsk(
            "Treacherous things can hurt you before you see them coming. Which of these is treacherous?",
            [
              "a nap in a soft chair",
              "a walk to the kitchen",
              "*a rocky path in thick fog",
            ]
          ),
          hint: "In which one could you fall without any warning?",
          answer:
            "A rocky path in thick fog. The danger is there, and you can't see it.",
        },
      ],
    },
    prove: tapAsk(
      "The scientist was baffled. The footprints went to the middle of the room, and there they stopped. What does baffled mean?",
      [
        "happy with the answer",
        "*unable to explain it",
        "too tired to go on",
        "angry with a friend",
      ]
    ),
    checks: [
      tapAsk(
        "The robot's orders were vague. They said to put the thing somewhere near the other thing. What does vague mean?",
        [
          "very hard to hear",
          "written long ago",
          "*not clear enough",
          "full of big words",
        ]
      ),
      tapAsk(
        "One kind of beetle has a durable shell. A car can drive over it, and the beetle walks away. What does durable mean?",
        ["*hard to break", "nice to touch", "heavy to lift", "easy to paint"]
      ),
      tapAsk(
        "The treasure was inaccessible. It lay at the bottom of a deep crack, and no arm or rope was long enough. What does inaccessible mean?",
        [
          "worth a lot of money",
          "lost a long time ago",
          "made of solid gold",
          "*impossible to reach",
        ]
      ),
    ],
  },
  {
    id: "read-aloud-6-002",
    skill: "read-aloud",
    level: 6,
    say: "It is midnight in a museum, and you are telling the story. Read it out loud.",
    otherWay:
      "Pretend somebody is listening to you with their eyes shut. Read them this story out loud.",
    passage:
      "The museum was silent after midnight. Slowly, the enormous dinosaur skeleton stretched its neck. “Are the visitors gone?” whispered the woolly mammoth. “Finally,” said the dinosaur. “My knees are aching. Whoever designed this position never tried it.” Together they tiptoed to the cafeteria, and carefully shared one blueberry muffin.",
    expected: { kind: "readAloud" },
    hint: "Read a long word one beat at a time, and then say it again all together. Take a breath at each period.",
    answer:
      "It says, the museum was silent after midnight. Slowly, the enormous dinosaur skeleton stretched its neck. “Are the visitors gone?” whispered the woolly mammoth. “Finally,” said the dinosaur. “My knees are aching. Whoever designed this position never tried it.” Together they tiptoed to the cafeteria, and carefully shared one blueberry muffin.",
    lesson: {
      open: "Some of these words are nearly as big as the dinosaur. We'll take three pieces. I'll read each one, and then you read it back.",
      openAgain:
        "Here is another way. Give each animal its own voice. When you see the marks that mean somebody is talking, stop for a moment and get the voice ready. That also gives you time to look at the next long word.",
      steps: [
        {
          ask: {
            say: "Here is how it starts. Listen, then read it back.",
            passage: "The museum was silent after midnight.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The second word has three beats, and the middle beat is the loud one. It sounds like the letter Z.",
          answer: "It says, the museum was silent after midnight.",
        },
        {
          ask: {
            say: "The dinosaur has something to grumble about. Listen, then read it back.",
            passage: "Whoever designed this position never tried it.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "In the second word, the letter G keeps quiet, just like it does in the word sign.",
          answer: "It says, whoever designed this position never tried it.",
        },
        {
          ask: {
            say: "Now they go for a snack. Listen, then read it back.",
            passage: "Together they tiptoed to the cafeteria",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word has five beats. Clap them as you say it.",
          answer: "It says, together they tiptoed to the cafeteria.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story to read. Read it out loud.",
        passage:
          "The invisible inventor had one serious problem. The teacher never noticed when he raised his hand. Eventually he bought an enormous purple umbrella, and suddenly the whole class was full of questions.",
        expected: { kind: "readAloud" },
      },
      {
        say: "This new story is on a ship. Read it out loud.",
        passage:
          "Lightning flashed above the ancient ship. The nervous passengers gathered around the captain. “Remain calm,” she announced. “My bathtub gets much rougher than this ocean.”",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "The museum was silent after midnight. Slowly, the enormous dinosaur skeleton stretched its neck. Are the visitors gone? whispered the woolly mammoth. Finally, said the dinosaur. My knees are aching. Whoever designed this position never tried it. Together they tiptoed to the cafeteria and carefully shared one blueberry muffin.",
        "the museum was silent after midnight slowly the enormous dinosaur skeleton stretched its neck is everybody gone whispered the woolly mammoth finally said the dinosaur my knees are itching whoever designed this position never tried it together they tiptoed to the cafeteria and carefully shared a blueberry muffin",
        "the museum was silent after midnight slowly the enormous dinosaur skeleton stretched his neck is everybody gone whispered the wooly mammoth finally said the dinosaur my knees are aching whoever designed this position never tried it together they tiptoed to the cafeteria and carefully shared one blueberry muffin",
        "the mu museum was silent after midnight slowly the enormous the enormous dinosaur skeleton stretched its neck is everybody gone whispered the woolly mammoth um finally said the dinosaur my knees are aching whoever designed this position never tried it together they tiptoed to the caf cafeteria and carefully shared one blueberry muffin",
      ],
      wrong: [
        "the museum was silent and then the dinosaur woke up and ate a muffin",
        "the music was slient after the enormous dinosaur stretch is everybody going the mammoth fine said my knees whoever this never tried they to the café one muffin",
        "it's about a dinosaur in a museum and his knees are sore",
      ],
    },
  },
  {
    id: "multiply-divide-5-002",
    skill: "multiply-divide",
    level: 5,
    ...tapAsk(
      "5 rows of 8 ants is 40 ants. How many ants do you add to make it 6 rows of 8?",
      ["1 more", "*8 more", "6 more", "40 more"]
    ),
    otherWay: "5 times 8 is 40. How much bigger is 6 times 8?",
    hint: "Picture one new row marching in. How many ants are in that row?",
    answer:
      "You add 8 more, because the new row has 8 ants in it. So 6 times 8 is 48.",
    lesson: {
      open: "You can get a hard one from an easy one, if you watch what happens to the rows. Let's try it.",
      openAgain:
        "Here is another way. Times is a short way to say how many groups. If you get one more group, you get everything that is in the group, not just one thing. If a group goes away, everything in it goes too.",
      steps: [
        {
          ask: tapAsk(
            "2 rows of 6 ants is 12 ants. How many are in 3 rows of 6?",
            ["13", "15", "*18"]
          ),
          hint: "One whole row joins in. How many ants come with it?",
          answer: "There are 18. The new row brought 6 ants with it.",
        },
        {
          ask: tapAsk(
            "Now a row goes away. 10 rows of 4 ants is 40 ants. How many are in 9 rows of 4?",
            ["39", "*36", "31"]
          ),
          hint: "How many ants march off when one row leaves?",
          answer: "There are 36. A row of 4 left, and 40 take away 4 is 36.",
        },
        {
          ask: tapAsk("5 times 7 is 35. What is 6 times 7?", [
            "*42",
            "36",
            "41",
          ]),
          hint: "It is one more seven. That's not the same as one more.",
          answer: "It is 42. One more seven is 7 more, and 35 and 7 is 42.",
        },
      ],
    },
    prove: tapAsk(
      "5 rows of 9 beetles is 45 beetles. How many beetles do you add to make it 6 rows of 9?",
      ["6 more", "1 more", "5 more", "*9 more"]
    ),
    checks: [
      tapAsk("10 times 6 is 60. What is 9 times 6?", ["59", "51", "*54", "50"]),
      tapAsk("2 times 8 is 16. What is 3 times 8?", ["17", "*24", "19", "18"]),
      tapAsk("5 times 4 is 20. What is 7 times 4?", ["*28", "22", "27", "24"]),
    ],
  },
  {
    id: "word-problems-6-001",
    skill: "word-problems",
    level: 6,
    say: "26 sailors want to row to an island together. Each boat holds 8 sailors. How many boats do they need, so that nobody is left behind?",
    otherWay:
      "Every boat has room for 8 people, and 26 people are going at the same time. How many boats must they take?",
    expected: { kind: "number", value: 4 },
    sum: "(26-2)/8+1",
    hint: "Fill up one boat after another. When the full boats have gone, is anybody still on the beach?",
    answer:
      "They need 4 boats. 3 full boats take 24 sailors, and the last 2 sailors need a boat too.",
    lesson: {
      open: "Let's load the boats, and keep an eye on who is still standing on the beach.",
      openAgain:
        "Here is another way. Numbers don't always share out evenly, and then you have to go back to the story. Ask what happens to the ones left over. Sometimes they are no use to anybody. Sometimes they need a whole extra place of their own.",
      steps: [
        {
          ask: {
            say: "3 boats fill up, with 8 sailors in each. How many sailors is that?",
            picture: { kind: "array", rows: 3, columns: 8 },
            expected: { kind: "number", value: 24 },
          },
          hint: "8 and 8 is 16. Then add one more boat.",
          answer: "That is 24 sailors. 3 boats of 8 is 24.",
        },
        {
          ask: {
            say: "There are 26 sailors, and 24 of them are in the boats. How many are still on the beach?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Start at 24, and count up to 26.",
          answer: "2 sailors are still on the beach.",
        },
        {
          ask: {
            say: "3 boats are full, and 2 sailors are still on the beach. How many boats do they need altogether?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Would you leave those sailors there, or get out another boat?",
          answer:
            "They need 4. The last boat is nearly empty, but those 2 sailors still need it.",
        },
      ],
    },
    checks: [
      {
        say: "17 astronauts go for a drive on the moon, and each car holds 3. How many cars do they need, to all go at once?",
        expected: { kind: "number", value: 6 },
      },
      {
        say: "A shop has 30 wheels. Every toy car needs 4 wheels. How many toy cars can the shop finish?",
        expected: { kind: "number", value: 7 },
      },
    ],
    samples: {
      right: [
        "four",
        "4",
        "4 boats",
        "so three boats is twenty four and then there's two guys left so um they need four",
      ],
      wrong: ["three", "3 boats and 2 left over", "eighteen"],
    },
  },
  {
    id: "fractions-5-002",
    skill: "fractions",
    level: 5,
    ...tapAsk(
      "A snail has gone one half of the way along a branch. Which of these is just as far?",
      ["one third", "three fourths", "*two fourths", "two thirds"]
    ),
    otherWay: "Which of these is another name for one half?",
    hint: "Cut the branch into 4 equal parts in your head. How many of them make a half?",
    answer:
      "Two fourths is just as far. Cut a branch into 4 equal parts, and 2 of them make a half.",
    lesson: {
      open: "The same amount can go by more than one name, a bit like a spy. Let's catch one half using another name.",
      openAgain:
        "Here is another way. Fold a strip of paper down the middle, and then fold it again. Open it up. There are more parts now, and they are smaller, but the paper is still the same size. The middle hasn't moved.",
      steps: [
        {
          ask: tapPicture("Which bar is exactly half colored?", [
            ["one third", { kind: "fractionBar", parts: 3, shaded: 1 }],
            ["*two fourths", { kind: "fractionBar", parts: 4, shaded: 2 }],
            ["three fourths", { kind: "fractionBar", parts: 4, shaded: 3 }],
          ]),
          hint: "Look for the bar with just as much color as no color.",
          answer:
            "That bar has 2 of its 4 equal parts colored. So two fourths is the same as a half.",
        },
        {
          ask: tapAsk(
            "A pizza is cut into 8 equal slices. How many slices make half of the pizza?",
            ["2", "6", "*4"]
          ),
          hint: "Two friends share it, and they get the same number of slices each.",
          answer:
            "4 slices make half of it. So four eighths is one more name for a half.",
        },
        {
          ask: tapAsk(
            "A cake is cut into 6 equal slices, and a robot eats half of the cake. What fraction is that?",
            ["*three sixths", "two sixths", "five sixths"]
          ),
          hint: "First work out how many slices are in half of the cake.",
          answer:
            "It is three sixths. 3 is half of 6, so three sixths and one half are the same amount.",
        },
      ],
    },
    prove: tapAsk(
      "A submarine has used up one half of its air. Which of these is the same amount?",
      ["*four eighths", "two eighths", "three eighths", "six eighths"]
    ),
    checks: [
      tapAsk(
        "An ant has climbed one third of the way up a wall. Which of these is just as far?",
        ["one sixth", "*two sixths", "three sixths", "two thirds"]
      ),
      tapAsk(
        "A rocket's tank is three fourths full. Which of these is the same amount?",
        ["four eighths", "five eighths", "seven eighths", "*six eighths"]
      ),
      tapAsk(
        "A hungry robot eats one whole pizza. Which of these is the same amount?",
        ["one fourth", "one eighth", "*four fourths", "four eighths"]
      ),
    ],
  },
  {
    id: "time-money-6-001",
    skill: "time-money",
    level: 6,
    say: "A robot movie starts at 3:40, and it is 45 minutes long. What time does it end?",
    otherWay: "It is 3:40 now. What time will it be in 45 minutes?",
    expected: {
      kind: "phrase",
      accept: [
        "4:25",
        "425",
        "four twenty five",
        "it's 4:25",
        "it's four twenty five",
        "25 minutes past 4",
        "25 minutes after 4",
        "35 minutes to 5",
      ],
      mustInclude: "Says 4:25, in any way.",
      commonMistakes: ["3:85", "4:15", "4:20", "3:45", "4:45", "4:05"],
    },
    hint: "First work out how long it is until 4 o'clock. Then see how much of the movie is still to come.",
    answer:
      "It ends at 4:25. The first 20 minutes take you to 4 o'clock, and there are 25 minutes left after that.",
    lesson: {
      open: "Clocks are odd. They start again after 60 minutes, not after 100. So we'll stop for a rest at the next hour.",
      openAgain:
        "Here is another way. Draw a line, and write the start time at one end. Make one jump to the next full hour. Then make a second jump with the minutes you have left. The place where you land is your time.",
      steps: [
        {
          ask: {
            say: "It is 3:40. How many minutes is it until 4 o'clock?",
            expected: { kind: "number", value: 20 },
          },
          hint: "An hour has 60 minutes, and 40 of them have gone by.",
          answer: "It is 20 minutes until 4 o'clock.",
        },
        {
          ask: {
            say: "The movie is 45 minutes long, and 20 of them are over. How many minutes are left?",
            expected: { kind: "number", value: 25 },
          },
          hint: "Take 2 tens away from 45.",
          answer: "There are 25 minutes left.",
        },
        {
          ask: {
            say: "It is 4 o'clock, and there are 25 minutes left of the movie. What time will it end?",
            expected: {
              kind: "phrase",
              accept: [
                "4:25",
                "425",
                "four twenty five",
                "it's 4:25",
                "it's four twenty five",
                "25 minutes past 4",
                "25 minutes after 4",
                "35 minutes to 5",
              ],
              mustInclude: "Says 4:25, in any way.",
              commonMistakes: ["4:05", "5:25", "4:20", "3:25"],
            },
          },
          hint: "The hour stays the same. The minutes start from zero, and go up.",
          answer:
            "It will end at 4:25. Getting to the full hour first makes the rest easy.",
        },
      ],
    },
    checks: [
      {
        say: "A boat leaves at 2:50, and the trip takes 30 minutes. What time does the boat get there?",
        expected: {
          kind: "phrase",
          accept: [
            "3:20",
            "320",
            "three twenty",
            "it's 3:20",
            "it's three twenty",
            "20 minutes past 3",
            "20 minutes after 3",
            "40 minutes to 4",
          ],
          mustInclude: "Says 3:20, in any way.",
          commonMistakes: ["2:80", "3:30", "2:30", "3:10"],
        },
      },
      {
        say: "A cake goes into the oven at 5:45. It bakes for 25 minutes. What time is it ready?",
        expected: {
          kind: "phrase",
          accept: [
            "6:10",
            "610",
            "six ten",
            "it's 6:10",
            "it's six ten",
            "10 minutes past 6",
            "10 minutes after 6",
            "50 minutes to 7",
          ],
          mustInclude: "Says 6:10, in any way.",
          commonMistakes: ["5:70", "6:25", "5:20", "6:15"],
        },
      },
    ],
    samples: {
      right: [
        "four twenty five",
        "4:25",
        "it ends at 4:25",
        "um so twenty minutes is four o'clock and then twenty five more so four twenty five",
      ],
      wrong: ["three eighty five", "four fifteen", "forty five minutes"],
    },
  },
  {
    id: "add-subtract-5-001",
    skill: "add-subtract",
    level: 5,
    say: "A lighthouse has 503 steps, and a snail has climbed 498 of them. How many steps does it still have to climb?",
    otherWay:
      "The snail is on step 498, and the top is step 503. How many more steps is that?",
    expected: { kind: "number", value: 5 },
    sum: "503-498",
    hint: "Those two numbers are close together. Start at 498, and count up.",
    answer:
      "The snail has 5 steps to go. From 498 it is 2 steps to 500, and then 3 more to the top.",
    lesson: {
      open: "Those are big numbers for a small animal. But look where it is on the stairs. We can climb the rest with it.",
      openAgain:
        "Here is another way. Taking away can also mean finding the gap. Think of two towers that are nearly the same height. You wouldn't measure both of them from the ground. You would only look at the bit that sticks up.",
      steps: [
        {
          ask: {
            say: "The snail is on step 498. How many more steps is it to step 500?",
            expected: { kind: "number", value: 2 },
          },
          hint: "What comes after 498? Keep going until you say 500.",
          answer: "It is 2 steps. 499, and then 500.",
        },
        {
          ask: {
            say: "Now the snail is on step 500, and the top is step 503. How many more steps is that?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Look at how much more than 500 it is.",
          answer: "It is 3 more steps.",
        },
        {
          ask: {
            say: "Another snail is on step 296, and it wants to get to step 304. How many steps is that?",
            expected: { kind: "number", value: 8 },
          },
          hint: "First go up to 300, and then go on to 304. Put the two jumps together.",
          answer:
            "It is 8 steps. It takes 4 to get to 300, and 4 more to get to 304. When two numbers are close, counting up is the easy way.",
        },
      ],
    },
    checks: [
      {
        say: "A ship is 605 feet long, and a dock is 596 feet long. How many feet of the ship stick out past the dock?",
        expected: { kind: "number", value: 9 },
      },
      {
        say: "A robot needs 401 bolts, and it has 389. How many more bolts does it need?",
        expected: { kind: "number", value: 12 },
      },
    ],
    samples: {
      right: [
        "five",
        "5",
        "5 steps",
        "so four ninety nine five hundred and then um one two three so it's five",
      ],
      wrong: ["one hundred and ninety", "195", "two"],
    },
  },
  {
    id: "science-5-002",
    skill: "science",
    level: 5,
    say: "A tiny steel nail sinks. A steel ship is as heavy as a thousand elephants, and it floats. Why does the ship float?",
    otherWay:
      "Drop a steel nail in the sea, and down it goes. A huge steel ship stays up. How can that be?",
    expected: {
      kind: "open",
      accept: [
        "it's hollow",
        "because it's hollow",
        "it's hollow inside",
        "the ship is hollow",
        "it has air in it",
        "it has air inside",
        "it has air inside it",
        "because it has air in it",
        "because it has air inside",
        "it has a lot of air in it",
        "it has lots of air in it",
        "there's air in it",
        "there's air inside",
        "there's air inside it",
        "because there's air in it",
        "because there's air inside",
        "it's full of air",
        "it's filled with air",
        "because of the air",
        "the air",
        "air",
        "it's empty inside",
        "because of its shape",
        "because of the shape",
        "the shape",
        "it's the shape",
        "it's shaped like a bowl",
        "it's wide",
        "it's big and wide",
        "it's spread out",
        "it pushes the water",
        "it pushes the water away",
        "it pushes a lot of water away",
        "it pushes water out of the way",
        "it moves a lot of water",
        "the water pushes it up",
        "the water holds it up",
      ],
      mustInclude:
        "Says it is hollow or has air or empty space inside, or its shape is wide or like a bowl, or it pushes a lot of water away, or the water pushes it up. Only saying that it is big is close.",
      commonMistakes: [
        "it is light",
        "it is big",
        "it has an engine",
        "it is going fast",
        "it is made of wood",
      ],
    },
    hint: "A nail is solid all the way through. What would you find if you walked around inside the ship?",
    answer:
      "The ship is wide and hollow, with a lot of air inside. It pushes a lot of water out of the way, and that water pushes back and holds it up.",
    lesson: {
      open: "It does seem like it should go straight to the bottom. Let's try it out in a tub of water, with some clay.",
      openAgain:
        "Here is another way. Climb into a very full bath, and some of the water has to make room for you. That water pushes back. The more of it you move out of the way, the harder it pushes you up. A big, wide shape moves a lot.",
      steps: [
        {
          ask: {
            say: "You roll some clay into a ball and drop it in the water. What does the ball do?",
            expected: {
              kind: "phrase",
              accept: [
                "it sinks",
                "sinks",
                "sink",
                "it will sink",
                "it would sink",
                "it sinks down",
                "it sinks to the bottom",
                "it goes down",
                "it goes to the bottom",
                "it falls to the bottom",
                "it goes under",
                "the ball sinks",
                "it splashes and sinks",
              ],
              mustInclude: "Says it sinks or goes down.",
              commonMistakes: ["it floats", "it bounces", "it melts"],
            },
          },
          hint: "It is a lot like a small stone.",
          answer: "It sinks, just like the nail.",
        },
        {
          ask: {
            say: "Now you make the same clay into a thin, wide bowl, and set it on the water. What could it do this time?",
            expected: {
              kind: "phrase",
              accept: [
                "float",
                "floats",
                "it floats",
                "it could float",
                "it can float",
                "it will float",
                "it would float",
                "it might float",
                "it floats on the water",
                "it floats on top",
                "it stays up",
                "it stays on top",
                "it doesn't sink",
                "it won't sink",
              ],
              mustInclude: "Says it floats or stays up.",
              commonMistakes: ["it sinks", "it gets heavier", "it breaks"],
            },
          },
          hint: "What does a bowl look a little bit like, when it's on the water?",
          answer:
            "It can float. It weighs the same as before, so the new shape made the difference.",
        },
        {
          ask: {
            say: "A glass bottle with its lid on floats. Fill it up with water, and it sinks. What was inside it when it could float?",
            expected: {
              kind: "phrase",
              accept: [
                "air",
                "the air",
                "just air",
                "only air",
                "it was air",
                "air was in it",
                "air was inside",
                "there was air",
                "there was air in it",
                "it had air in it",
                "it had air inside",
                "nothing but air",
                "nothing just air",
                "oxygen",
              ],
              mustInclude: "Says air. Only saying nothing is close.",
              commonMistakes: ["water", "juice", "the lid", "a message"],
            },
          },
          hint: "You can't see it, but you are breathing it right now.",
          answer:
            "Air was inside it, and air is very light. A ship is like that bottle. It is mostly air inside its steel walls.",
        },
      ],
    },
    checks: [
      {
        say: "A steel ship gets a big hole in its side, below the water. Why does it sink?",
        expected: {
          kind: "open",
          accept: [
            "water gets in",
            "water gets inside",
            "the water gets in",
            "the water gets inside",
            "because water gets in",
            "because the water gets in",
            "water goes in",
            "water goes inside",
            "the water goes in",
            "the water goes inside",
            "because water goes in",
            "because the water goes in",
            "water comes in",
            "the water comes in",
            "because the water comes in",
            "it fills up with water",
            "it fills with water",
            "it gets filled with water",
            "it gets full of water",
            "because it fills up with water",
            "it's full of water",
            "the air gets out",
            "the air goes out",
            "the air comes out",
            "it gets too heavy",
            "it gets heavy",
            "it gets heavier",
            "the water makes it heavy",
          ],
          mustInclude:
            "Says water gets in, the air gets out, or it gets heavier.",
          commonMistakes: [
            "it is made of steel",
            "the engine stops",
            "the captain jumps off",
          ],
        },
      },
      {
        say: "In a pool, you float better after you take a big, deep breath and hold it. Why does that help?",
        expected: {
          kind: "open",
          accept: [
            "air",
            "the air",
            "because of the air",
            "there's air in you",
            "there's air inside you",
            "because there's air in you",
            "because there's air inside you",
            "you have air in you",
            "you have air inside you",
            "you have air in your lungs",
            "you have air in your body",
            "because you have air in you",
            "you have more air in you",
            "you're full of air",
            "because you're full of air",
            "your lungs are full of air",
            "your lungs fill up with air",
            "the air makes you float",
            "the air holds you up",
            "the air in your lungs",
            "air floats",
            "air makes you float",
            "you're like a balloon",
            "it's like a balloon",
            "you blow up like a balloon",
          ],
          mustInclude:
            "Says there is air inside you, or that you are like a balloon or get bigger. Only saying that you are lighter is close.",
          commonMistakes: [
            "so you don't drown",
            "you are strong",
            "the water is warm",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it's full of air",
        "because it's hollow and the nail isn't",
        "it's like a big bowl so it can float",
        "um because the ship has like a lot of rooms with nothing in them just air and the nail is only metal",
      ],
      wrong: [
        "because it's not that heavy",
        "the engine keeps it up",
        "because it's painted",
      ],
    },
  },
  {
    id: "science-6-001",
    skill: "science",
    level: 6,
    say: "In movies, spaceships blow up with a huge boom. In real space, you wouldn't hear a thing. Why not?",
    otherWay:
      "Stick a ringing bell on the outside of a spaceship, and nobody floating next to it can hear it. What is missing out there?",
    expected: {
      kind: "open",
      accept: [
        "there's no air",
        "there is no air",
        "because there's no air",
        "because there is no air",
        "there's no air in space",
        "there is no air in space",
        "because there's no air in space",
        "because there is no air in space",
        "no air",
        "space has no air",
        "space doesn't have air",
        "space doesn't have any air",
        "there isn't any air",
        "there isn't any air in space",
        "air",
        "the air",
        "sound needs air",
        "because sound needs air",
        "sound needs air to travel",
        "sound can't travel in space",
        "because sound can't travel in space",
        "sound doesn't travel in space",
        "sound can't move in space",
        "there's nothing for the sound to go through",
        "there's nothing to carry the sound",
        "there's nothing there",
        "there's nothing in space",
        "space is empty",
        "no oxygen",
        "there's no oxygen",
        "there's no oxygen in space",
      ],
      mustInclude:
        "Says there is no air, or nothing, in space to carry the sound, or that sound can't travel there. Only saying that space is quiet is close.",
      commonMistakes: [
        "it is too far away",
        "space is quiet",
        "there is no gravity",
        "you have a helmet on",
      ],
    },
    hint: "A sound has to be carried from the thing to your ear. What is all around you right now that isn't out there?",
    answer:
      "There is no air in space. A sound is a shake that gets passed along, and with no air there is nothing to pass it on.",
    lesson: {
      open: "Movie makers know about this one, and they put the boom in anyway. Let's find out what a sound really is.",
      openAgain:
        "Here is another way. Think of a long line of people standing close together. Give the first one a gentle push, and the push goes all the way down the line. Now take out everybody in the middle. The push has nobody to pass it on. Sound is like that push.",
      steps: [
        {
          ask: {
            say: "Put your fingers on your throat, and hum. What can you feel?",
            expected: {
              kind: "open",
              accept: [
                "it's shaking",
                "shaking",
                "it shakes",
                "my throat is shaking",
                "it's vibrating",
                "vibrating",
                "it vibrates",
                "vibrations",
                "vibration",
                "a vibration",
                "it's buzzing",
                "buzzing",
                "it buzzes",
                "a buzz",
                "it's moving",
                "it moves",
                "moving",
                "it tickles",
                "it's wiggling",
                "it wiggles",
                "wiggling",
                "a rumble",
                "it rumbles",
                "humming",
              ],
              mustInclude: "Says shaking, buzzing, tickling or moving.",
              commonMistakes: ["nothing", "it is warm", "my skin", "a bone"],
            },
          },
          hint: "Try a long, low hum, like a truck.",
          answer: "It shakes. Every sound starts with something shaking.",
        },
        {
          ask: {
            say: "Somebody bangs a drum on the other side of a field. What does the sound go through to get to you?",
            expected: {
              kind: "phrase",
              accept: [
                "air",
                "the air",
                "it's the air",
                "through the air",
                "it goes through the air",
                "it goes in the air",
                "it travels through the air",
                "in the air",
                "the sky",
                "the wind",
                "air waves",
              ],
              mustInclude:
                "Says air. The wind or the sky is also fine, and so is the ground.",
              commonMistakes: ["a wire", "the drum", "nothing", "light"],
            },
          },
          hint: "It fills the whole field, and you can only feel it when it moves.",
          answer:
            "It goes through the air. The drum shakes the air, and the air passes the shake along to your ear.",
        },
        {
          ask: {
            say: "There is no air on the moon. Two astronauts are standing there, and their radios break. What happens if one of them shouts?",
            expected: {
              kind: "open",
              accept: [
                "nothing",
                "nothing happens",
                "nobody hears it",
                "nobody hears",
                "nobody can hear it",
                "nobody can hear",
                "nobody can hear him",
                "nobody can hear her",
                "nobody can hear them",
                "no one hears it",
                "no one can hear",
                "no one can hear it",
                "the other one can't hear",
                "the other one can't hear it",
                "the other one can't hear him",
                "the other one can't hear them",
                "the other one doesn't hear",
                "the other one doesn't hear it",
                "the other one won't hear it",
                "the other one won't hear",
                "they can't hear it",
                "they can't hear",
                "they can't hear each other",
                "they won't hear it",
                "you can't hear it",
                "you can't hear them",
                "there's no sound",
                "no sound",
                "it's silent",
              ],
              mustInclude:
                "Says the other one can't hear it, or that there is no sound.",
              commonMistakes: [
                "the other one hears it",
                "it is really loud",
                "there is an echo",
              ],
            },
          },
          hint: "What could carry the shout across from one to the other?",
          answer:
            "The other one hears nothing, because there is no air to carry the shout. It is just the same out in space.",
        },
      ],
    },
    checks: [
      {
        say: "Your ear is flat on a wooden table. A friend scratches the far end, and it sounds very loud. What is carrying the sound?",
        expected: {
          kind: "phrase",
          accept: [
            "the table",
            "through the table",
            "it's the table",
            "it's going through the table",
            "it goes through the table",
            "the table is",
            "in the table",
            "wood",
            "the wood",
            "through the wood",
            "it's going through the wood",
            "it goes through the wood",
            "in the wood",
          ],
          mustInclude:
            "Says the table or the wood. Only saying the air is close.",
          commonMistakes: ["the floor", "my ear", "my friend", "nothing"],
        },
      },
      {
        say: "There is no air down in the deep sea, but whales can hear each other from miles away. How does the sound get there?",
        expected: {
          kind: "open",
          accept: [
            "water",
            "the water",
            "through the water",
            "it goes through the water",
            "it goes through water",
            "it travels through the water",
            "it travels through water",
            "it travels in the water",
            "it goes in the water",
            "it moves through the water",
            "in the water",
            "by the water",
            "with the water",
            "the water carries it",
            "water carries it",
            "the water carries the sound",
            "sound can go through water",
            "sound goes through water",
            "sound can travel through water",
            "sound travels through water",
          ],
          mustInclude: "Says it goes through the water.",
          commonMistakes: [
            "bubbles",
            "they are really loud",
            "they have big ears",
            "through the air",
          ],
        },
      },
    ],
    samples: {
      right: [
        "there's no air",
        "because sound can't go anywhere in space",
        "it needs air to carry it and there isn't any",
        "um cause like space is empty and the sound needs something to go through and there's nothing",
      ],
      wrong: [
        "because it's too far away",
        "there's no gravity",
        "because the spaceship is small",
      ],
    },
  },
  {
    id: "science-6-002",
    skill: "science",
    level: 6,
    ...tapAsk(
      "High up on a dry mountain, you find the fossil of a fish in the rock. What is the best way to explain it?",
      [
        "People took fish up there to eat.",
        "Some fish used to live on land.",
        "A big bird dropped it up there.",
        "*That rock was once under water.",
      ]
    ),
    otherWay:
      "Climbers have found fossils of sea animals near the top of the highest mountain in the world. How could that be?",
    hint: "A fossil gets made in the place where the animal is buried. Where do fish live and die?",
    answer:
      "That rock was once under water. The fish was buried in mud, the mud turned to rock, and the land was slowly pushed up.",
    lesson: {
      open: "A fossil is a bit like a note from long ago, and this one seems to be in the wrong place. Let's work out what it says.",
      openAgain:
        "Here is another way. A place can change a lot in millions of years, but a fossil can't. It still shows who lived there back then. So don't ask what the place is like now. Ask what that animal or plant needed.",
      steps: [
        {
          ask: tapAsk(
            "A dead fish sinks into the mud, and more mud piles up on top. After a very, very long time, what does the mud turn into?",
            ["clean water", "*hard rock", "green grass"]
          ),
          hint: "What do people have to dig a fossil out of?",
          answer: "It turns into hard rock, with the fish still inside it.",
        },
        {
          ask: tapAsk(
            "The land moves, but only about as fast as your fingernails grow. What could that do in millions of years?",
            [
              "*lift the sea floor up high",
              "nothing you would notice",
              "teach the fish how to walk",
            ]
          ),
          hint: "A small push that never stops adds up to a lot.",
          answer:
            "It could lift the sea floor up high. That is how some mountains were made.",
        },
        {
          ask: tapAsk(
            "You find the fossil of a palm leaf in a land of ice and snow. What was that place like when the palm was growing?",
            ["It was snowy.", "It was dark.", "*It was warm."]
          ),
          hint: "Where do palm trees grow today?",
          answer:
            "It was warm. A fossil tells you what a place was like back then, not what it is like now.",
        },
      ],
    },
    prove: tapAsk(
      "Somebody digs up fossil sea shells in the middle of a desert. What was that place like when the shells were alive?",
      [
        "It was a hot, dry desert.",
        "*It was covered by the sea.",
        "It was covered in thick ice.",
        "It was a big, snowy hill.",
      ]
    ),
    checks: [
      tapAsk(
        "You find the fossil of an animal with long, sharp, pointed teeth. What did it most likely eat?",
        ["*other animals", "leaves and grass", "seeds and nuts", "mud and sand"]
      ),
      tapAsk(
        "A dry, rocky hill is full of fossil frogs. What was most likely there when the frogs were alive?",
        [
          "a sheet of thick ice",
          "a hot, sandy desert",
          "*a pond or a swamp",
          "a windy mountain top",
        ]
      ),
      tapAsk(
        "Some dinosaur footprints are now in stone. Big ones and small ones go along side by side. What do they most likely show?",
        [
          "One dinosaur that shrank.",
          "*A parent and its young.",
          "A fish out for a walk.",
          "A dinosaur with odd shoes.",
        ]
      ),
    ],
  },
  {
    id: "places-people-5-002",
    skill: "places-people",
    level: 5,
    say: "Long ago, sailors were at sea for months with no fridge. They ate dry crackers and salty meat, not fresh bread and milk. Why?",
    otherWay:
      "You are packing for three months at sea, and there is no fridge. Why is a box of crackers a better idea than fresh bread?",
    expected: {
      kind: "open",
      accept: [
        "it doesn't go bad",
        "it won't go bad",
        "it wouldn't go bad",
        "because it doesn't go bad",
        "because it won't go bad",
        "so it doesn't go bad",
        "so it won't go bad",
        "so it wouldn't go bad",
        "crackers don't go bad",
        "they don't go bad",
        "it would go bad",
        "it goes bad",
        "because it would go bad",
        "they would go bad",
        "fresh food goes bad",
        "fresh food would go bad",
        "milk goes bad",
        "the milk goes bad",
        "the milk would go bad",
        "milk would go bad",
        "because the milk would go bad",
        "bread goes bad",
        "the bread would go bad",
        "it would rot",
        "it would get rotten",
        "it would spoil",
        "the milk would spoil",
        "it would get moldy",
        "the bread would get moldy",
        "bread gets moldy",
        "it lasts longer",
        "it lasts a long time",
        "it lasts",
        "because it lasts longer",
        "because it lasts a long time",
        "they last longer",
        "they last a long time",
        "it stays good",
        "it stays good longer",
        "it keeps longer",
      ],
      mustInclude:
        "Says dry or salty food lasts, or that fresh food would go bad, rot or get moldy. Only saying that they had no fridge is close.",
      commonMistakes: [
        "they liked it",
        "it tastes better",
        "they were poor",
        "the milk would spill",
      ],
    },
    hint: "Think about a glass of milk that sat in a warm room for a month. Would you drink it?",
    answer:
      "Fresh food would go bad long before they got there. Dry food and salty food can last for months.",
    lesson: {
      open: "Let's pack a ship the way they did it back then. It's a long trip, and there are no stores out there.",
      openAgain:
        "Here is another way. Every food has a sort of clock in it. For some foods, the clock runs out in a few days. For others, it runs for months. When no new food is coming, you want the slow clocks.",
      steps: [
        {
          ask: {
            say: "You find a piece of bread in the bottom of your bag. It has been there for a month. What is it like?",
            expected: {
              kind: "open",
              accept: [
                "moldy",
                "it's moldy",
                "it is moldy",
                "it's all moldy",
                "it has mold on it",
                "green",
                "it's green",
                "it turned green",
                "fuzzy",
                "it's fuzzy",
                "rotten",
                "it's rotten",
                "gross",
                "it's gross",
                "yucky",
                "it's yucky",
                "disgusting",
                "it's disgusting",
                "stinky",
                "it's stinky",
                "it smells bad",
                "hard",
                "it's hard",
                "old",
                "it's old",
                "stale",
                "it's stale",
                "squished",
                "it's squished",
                "bad",
                "it's bad",
                "it went bad",
                "crumbs",
              ],
              mustInclude:
                "Says moldy, green, hard, stale, squashed, smelly or bad in any way.",
              commonMistakes: ["fresh", "yummy", "the same as before", "soft"],
            },
          },
          hint: "Would you hold it with your fingers, or with a long stick?",
          answer: "It is green and fuzzy, and nobody wants it.",
        },
        {
          ask: {
            say: "Grapes go bad in a few weeks, but raisins last for months. Raisins are made from grapes. What was taken out of them?",
            expected: {
              kind: "phrase",
              accept: [
                "water",
                "the water",
                "all the water",
                "it was water",
                "they took out the water",
                "they took the water out",
                "the juice",
                "juice",
                "all the juice",
                "they dried them",
                "they dried them out",
                "they got dried",
                "the wet stuff",
                "the wetness",
              ],
              mustInclude: "Says water or juice, or that they were dried.",
              commonMistakes: ["the seeds", "the sugar", "the skin", "the air"],
            },
          },
          hint: "Squeeze a grape, and then squeeze a raisin. What comes out of only one of them?",
          answer:
            "The water was taken out. The tiny things that spoil food need water, so dry food lasts.",
        },
        {
          ask: {
            say: "A ship has fresh strawberries and dry crackers on board, and it's a trip of 3 months. Which food should the crew eat first?",
            expected: {
              kind: "phrase",
              accept: [
                "the strawberries",
                "the berries",
                "berries",
                "the fresh strawberries",
                "the fresh food",
                "the fresh ones",
                "the fruit",
                "the strawberries first",
                "the strawberries because they go bad",
                "the strawberries because they'll go bad",
                "the strawberries because they will go bad",
                "the strawberries because they would go bad",
                "they should eat the strawberries",
                "they should eat the strawberries first",
              ],
              mustInclude:
                "Says the strawberries. A reason is good but not needed.",
              commonMistakes: ["the crackers", "both", "it doesn't matter"],
            },
          },
          hint: "Which of them would look very sad after a week?",
          answer:
            "The strawberries. They go bad in days, and the crackers will still be fine in 3 months.",
        },
      ],
    },
    checks: [
      {
        say: "Before fridges, people cut blocks of ice from frozen lakes, and kept them in a barn all summer. What was the ice good for?",
        expected: {
          kind: "open",
          accept: [
            "to keep food cold",
            "keep food cold",
            "keeping food cold",
            "it keeps food cold",
            "to keep the food cold",
            "to keep their food cold",
            "to keep food from going bad",
            "so food doesn't go bad",
            "so the food doesn't go bad",
            "so their food doesn't go bad",
            "so the food won't go bad",
            "to keep milk cold",
            "to keep the milk cold",
            "to keep things cold",
            "to keep stuff cold",
            "keeping things cold",
            "it keeps things cold",
            "to make things cold",
            "to keep drinks cold",
            "cold drinks",
            "for cold drinks",
            "to put in drinks",
            "for drinks",
            "for food",
            "for their food",
            "to keep cool",
            "to stay cool",
            "to cool down",
            "to make ice cream",
            "like a fridge",
          ],
          mustInclude:
            "Says keeping food, drinks, other things or people cold.",
          commonMistakes: [
            "to skate on",
            "to build a house",
            "to make snowballs",
            "to feed the cows",
          ],
        },
      },
      {
        say: "Long before fridges, people caught lots of fish at once, and hung them for days over a smoky fire. What was that for?",
        expected: {
          kind: "open",
          accept: [
            "to make it last",
            "to make it last longer",
            "to make them last",
            "to make them last longer",
            "so it lasts longer",
            "so they last longer",
            "so it lasts",
            "so they last",
            "so it would last",
            "so they would last",
            "so they would last longer",
            "so it doesn't go bad",
            "so they don't go bad",
            "so it won't go bad",
            "so they won't go bad",
            "so it wouldn't go bad",
            "so they wouldn't go bad",
            "so the fish doesn't go bad",
            "so the fish don't go bad",
            "to keep it from going bad",
            "to keep them from going bad",
            "to dry it",
            "to dry them",
            "to dry it out",
            "to dry them out",
            "to dry the fish",
            "to save it for later",
            "to save them for later",
            "so they could eat it later",
            "so they could eat them later",
            "so they had food in the winter",
            "to keep the bugs away",
          ],
          mustInclude:
            "Says to make the fish last, keep it from going bad, dry it, keep bugs off it or save it for later. Only saying to cook it, or for the taste, is close.",
          commonMistakes: [
            "to cook it",
            "to keep warm",
            "to catch more fish",
            "to scare the bears",
          ],
        },
      },
    ],
    samples: {
      right: [
        "because milk goes bad",
        "the crackers last a long time",
        "so it doesn't get all moldy",
        "well if you had bread for like a month on a boat it would get green stuff on it and crackers don't",
      ],
      wrong: [
        "because sailors like salty stuff",
        "they didn't have any money",
        "so they don't get seasick",
      ],
    },
  },
  {
    id: "places-people-6-002",
    skill: "places-people",
    level: 6,
    say: "Long ago, every town set its clock by the sun, and no two towns quite agreed. Then came trains. Why was that a problem?",
    otherWay:
      "It is noon in your town, but in a town far to the east, it is 10 minutes past. Now a train runs between them. What could go wrong?",
    expected: {
      kind: "open",
      accept: [
        "you could miss the train",
        "you would miss the train",
        "you might miss the train",
        "you'd miss the train",
        "you could miss your train",
        "you miss the train",
        "people could miss the train",
        "people would miss the train",
        "people might miss the train",
        "people missed the train",
        "people would miss their train",
        "people missed their trains",
        "they would miss the train",
        "they could miss the train",
        "they might miss the train",
        "they missed the train",
        "you don't know when the train comes",
        "you don't know when the train is coming",
        "you wouldn't know when the train is coming",
        "you wouldn't know when the train comes",
        "nobody knew when the train was coming",
        "nobody knew when the train would come",
        "nobody knows when the train comes",
        "they didn't know when the train was coming",
        "they didn't know when the train would come",
        "they don't know when the train comes",
        "people didn't know when the train was coming",
        "the train would be late",
        "the train could be late",
        "the train would be early",
        "the train would come at the wrong time",
        "the trains would be late",
        "you would be late",
        "people would be late",
        "the trains could crash",
        "the trains would crash",
        "trains could crash",
        "people got mixed up",
        "people would get mixed up",
        "people would get confused",
        "it was confusing",
        "it would be confusing",
      ],
      mustInclude:
        "Says that people could miss a train or not know when one was coming, that trains would seem late or early, that trains could crash, or that people would get mixed up. Only repeating that the clocks were different is close.",
      commonMistakes: [
        "trains are loud",
        "trains are slow",
        "the sun went down",
        "people were scared of trains",
      ],
    },
    hint: "Picture yourself with a ticket in your hand. Your clock says one thing, and the station clock says another.",
    answer:
      "Nobody could be sure when a train would come. So whole parts of the country set their clocks to the same time, and we still do that today.",
    lesson: {
      open: "When you walked everywhere, nobody cared if the next town's clock was a few minutes off. Let's see what changed.",
      openAgain:
        "Here is another way. Think of a game where every player has different rules. That is fine as long as they each play alone. The trouble starts when they play together. Trains made all the towns play together.",
      steps: [
        {
          ask: {
            say: "You and a friend are going to meet at 3 o'clock. But your friend's clock is 10 minutes slow. What happens?",
            expected: {
              kind: "open",
              accept: [
                "my friend is late",
                "my friend is going to be late",
                "my friend will be late",
                "my friend would be late",
                "your friend is late",
                "your friend will be late",
                "your friend would be late",
                "the friend is late",
                "they're late",
                "they are late",
                "they will be late",
                "they would be late",
                "they'll be late",
                "he's late",
                "he will be late",
                "he would be late",
                "she's late",
                "she will be late",
                "she would be late",
                "late",
                "they come late",
                "they get there late",
                "i have to wait",
                "you have to wait",
                "i would have to wait",
                "you would have to wait",
                "i'm early",
                "you're early",
                "we don't meet",
                "we miss each other",
                "we don't get there at the same time",
              ],
              mustInclude:
                "Says the friend is late, that you have to wait, or that you don't get there together.",
              commonMistakes: [
                "nothing",
                "my friend is early",
                "we get there at the same time",
              ],
            },
          },
          hint: "Your friend's clock still says 10 minutes to 3. Is your friend going to rush?",
          answer:
            "Your friend is late, and thinks they are right on time. You both trusted your clocks.",
        },
        {
          ask: tapAsk(
            "Noon used to mean that the sun was at its highest. The sun comes up in the east first. Which town got to noon first?",
            [
              "the one in the west",
              "*the one in the east",
              "both at the same time",
            ]
          ),
          hint: "Who sees the sun first in the morning?",
          answer:
            "The town in the east did. So each town was right about its own sun, and the clocks still didn't match.",
        },
        {
          ask: {
            say: "A train leaves at noon, but your clock is 10 minutes slow. You walk in when your clock says noon. What do you see?",
            expected: {
              kind: "open",
              accept: [
                "the train is gone",
                "the train's gone",
                "it's gone",
                "it is gone",
                "the train left",
                "the train already left",
                "it left",
                "it already left",
                "the train has left",
                "that the train is gone",
                "that the train left",
                "no train",
                "there's no train",
                "there is no train",
                "nothing",
                "an empty track",
                "just the tracks",
                "the tracks",
                "i missed it",
                "i missed the train",
                "you missed it",
                "you missed the train",
                "the train going away",
                "the train driving away",
                "the train leaving",
                "the back of the train",
              ],
              mustInclude:
                "Says the train has gone or is going, or that you missed it.",
              commonMistakes: [
                "the train is waiting",
                "the train is just coming",
                "the train is late",
              ],
            },
          },
          hint: "When your slow clock says noon, what time is it really?",
          answer:
            "The train has gone. It left 10 minutes ago. That is why trains and towns had to agree on the time.",
        },
      ],
    },
    checks: [
      {
        say: "On every road, a red light means stop. What could go wrong if each town picked its own color for stop?",
        expected: {
          kind: "open",
          accept: [
            "cars would crash",
            "cars could crash",
            "cars might crash",
            "the cars would crash",
            "the cars could crash",
            "cars crash",
            "people would crash",
            "people could crash",
            "people might crash",
            "you could crash",
            "you would crash",
            "you might crash",
            "they would crash",
            "they could crash",
            "there would be crashes",
            "crashes",
            "a crash",
            "a car crash",
            "car crashes",
            "accidents",
            "an accident",
            "a car accident",
            "there would be accidents",
            "people could get hurt",
            "people would get hurt",
            "people wouldn't know when to stop",
            "you wouldn't know when to stop",
            "nobody would know when to stop",
            "they wouldn't know when to stop",
            "people wouldn't stop",
            "people would get mixed up",
            "people would get confused",
            "it would be confusing",
          ],
          mustInclude:
            "Says there could be crashes, people could get hurt, or people would be mixed up or not know when to stop.",
          commonMistakes: [
            "nothing",
            "it would look pretty",
            "the lights would break",
          ],
        },
      },
      {
        say: "Long ago, some people measured with their own feet. You order a bed 6 feet long from a builder with tiny feet. What could go wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's too small",
            "it is too small",
            "it would be too small",
            "it could be too small",
            "it will be too small",
            "the bed is too small",
            "the bed would be too small",
            "the bed will be too small",
            "too small",
            "it's too short",
            "it would be too short",
            "it could be too short",
            "it will be too short",
            "the bed is too short",
            "the bed would be too short",
            "the bed will be too short",
            "too short",
            "it would be small",
            "a small bed",
            "a tiny bed",
            "it would be tiny",
            "i wouldn't fit",
            "you wouldn't fit",
            "i don't fit",
            "you don't fit",
            "my feet stick out",
            "my feet would stick out",
            "your feet would stick out",
            "it's the wrong size",
            "it would be the wrong size",
            "the bed is the wrong size",
          ],
          mustInclude:
            "Says the bed is too small or short, is the wrong size, or doesn't fit.",
          commonMistakes: [
            "it is too big",
            "it breaks",
            "his feet hurt",
            "it is too soft",
          ],
        },
      },
    ],
    samples: {
      right: [
        "you could miss the train",
        "nobody knows when it's coming",
        "the trains might crash into each other",
        "um because if your clock says like twelve and the train's clock says a different time then you get there and it's gone",
      ],
      wrong: [
        "because trains are really loud",
        "the trains didn't have any gas",
        "because people liked horses",
      ],
    },
  },
];

export const GRADE_3_PAGES: Record<string, Page> = {
  "key-details-5-002": {
    about: "how an anglerfish gets her dinner",
    page: "An anglerfish uses a light to bring small fish close.",
    doodle: "fish",
  },
  "key-details-6-002": {
    about: "why the Vasa tipped over",
    page: "A ship needs enough weight down low to stay upright.",
    doodle: "boat",
  },
  "main-idea-6-002": {
    about: "what the water bear passage is about",
    page: "A water bear can live through freezing, drying out, and even space.",
    doodle: "bug",
  },
  "main-idea-5-003": {
    about: "what astronauts do to stay strong",
    page: "Astronauts exercise every day, because floating makes them weak.",
    doodle: "moon",
  },
  "inference-5-003": {
    about: "what the parrot did wrong with the map",
    page: "A 6 looks like a 9 when it is upside down.",
    doodle: "letter",
  },
  "inference-6-002": {
    about: "why the keeper couldn't find his hat",
    page: "The keeper loved his lighthouse, and didn't want to leave.",
    doodle: "house",
  },
  "inference-6-003": {
    about: "what fell on the ants",
    page: "To an ant, a spilled drink is a flood.",
    doodle: "ant",
  },
  "vocabulary-5-002": {
    about: "what abandoned means",
    page: "Abandoned means left behind for good.",
    doodle: "bed",
  },
  "vocabulary-6-002": {
    about: "what treacherous means",
    page: "Treacherous means full of danger, often danger you can't see.",
    doodle: "snow",
  },
  "read-aloud-6-002": {
    about: "reading the story of the museum at midnight",
    page: "The dinosaur in the museum had aching knees.",
    doodle: "bone",
  },
  "multiply-divide-5-002": {
    about: "getting 6 times 8 from 5 times 8",
    page: "6 times 8 is 8 more than 5 times 8.",
    doodle: "rows",
  },
  "word-problems-6-001": {
    about: "how many boats 26 sailors need",
    page: "If each boat holds 8, 26 sailors need 4 boats.",
    doodle: "boat",
  },
  "fractions-5-002": {
    about: "other names for one half",
    page: "Two fourths is the same amount as one half.",
    doodle: "pie",
  },
  "time-money-6-001": {
    about: "when the robot movie ends",
    page: "45 minutes after 3:40 is 4:25.",
    doodle: "clock",
  },
  "add-subtract-5-001": {
    about: "how far it is from 498 to 503",
    page: "It is only 5 steps from 498 to 503.",
    doodle: "blocks",
  },
  "science-5-002": {
    about: "why a steel ship floats",
    page: "A steel ship floats because it is wide and full of air.",
    doodle: "boat",
  },
  "science-6-001": {
    about: "why you can't hear a boom in space",
    page: "There is no air in space to carry a sound.",
    doodle: "bang",
  },
  "science-6-002": {
    about: "how a fish fossil got up a mountain",
    page: "Some mountain rock was once at the bottom of the sea.",
    doodle: "fish",
  },
  "places-people-5-002": {
    about: "what sailors ate before there were fridges",
    page: "Dry food and salty food can last for months.",
    doodle: "boat",
  },
  "places-people-6-002": {
    about: "why trains made towns agree on the time",
    page: "Trains only work if everybody agrees what time it is.",
    doodle: "clock",
  },
};

export const GRADE_3_MUDDLES: Muddle[] = [
  {
    questionId: "multiply-divide-5-001",
    claim:
      "A robot has 5 rows of buttons, with 3 in each row. I did 5 and 3, and I got 8 buttons.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "you added",
          "you added them",
          "you added it",
          "you just added",
          "you added and you have to multiply",
          "you're supposed to multiply",
          "you have to multiply",
          "you need to multiply",
          "you should multiply",
          "you have to times it",
          "you have to times them",
          "you didn't multiply",
          "you didn't times it",
          "it's 5 times 3",
          "it's 15",
          "15",
          "fifteen",
          "you only counted one row",
          "every row has 3",
          "each row has 3",
        ],
        mustInclude:
          "Says he added when he should have multiplied, that every row has 3 of its own, or just that it is 15.",
        commonMistakes: ["it's 53", "it's 2", "you counted too many"],
      },
    },
    oh: "Oh! It's 15. I added the rows to the buttons.",
    look: "5 rows of 3 is 15, because each row has 3 of its own.",
  },
  {
    questionId: "fractions-5-001",
    claim:
      "I want one tenth of a pie, and not one half. 10 is a bigger number than 2, so I'll get more pie.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "a half is more",
          "one half is more",
          "half is more",
          "a half is bigger",
          "one half is bigger",
          "half is bigger",
          "a tenth is smaller",
          "one tenth is smaller",
          "a tenth is tiny",
          "tenths are smaller",
          "the pieces are smaller",
          "the pieces get smaller",
          "10 pieces are smaller",
          "it's cut into more pieces",
          "you cut it into more pieces",
          "you get a smaller piece",
          "you get less",
          "a bigger number on the bottom means smaller pieces",
          "the bigger the number the smaller the piece",
        ],
        mustInclude:
          "Says that tenths are smaller pieces, that more pieces means smaller ones, or just that a half is more.",
        commonMistakes: [
          "they are the same",
          "a tenth is more",
          "10 is bigger than 2",
        ],
      },
    },
    oh: "Oh! I'd get a tiny slice. I only looked at how big the number was.",
    look: "One half of a pie is more than one tenth of it.",
  },
  {
    questionId: "place-value-5-001",
    claim: "I looked at the 4 in 640. It's a 4, so I think it is worth 4.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 40",
          "it's worth 40",
          "40",
          "forty",
          "it's in the tens place",
          "it's in the tens",
          "it's in the tens spot",
          "it's 4 tens",
          "4 tens",
          "it's a ten",
          "it's tens",
          "you forgot the place",
          "it matters where it is",
          "it's not in the ones place",
          "it's not in the ones",
        ],
        mustInclude:
          "Says it is in the tens place, that it is 4 tens, or just that it is worth 40.",
        commonMistakes: ["it's 400", "it's worth 640", "it's 0"],
      },
    },
    oh: "Oh! It's 40. I didn't look at where the 4 was.",
    look: "The 4 in 640 is worth 40, because it is in the tens place.",
  },
  {
    questionId: "add-subtract-5-001",
    claim:
      "I did 603 take away 596. In every place, I took the small digit from the big one, and I got 193.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 7",
          "7",
          "seven",
          "you should count up",
          "you could count up",
          "just count up",
          "count up",
          "they're close together",
          "the numbers are close together",
          "it's too big",
          "that's too much",
          "you can't swap them",
          "you can't switch them",
          "you switched the numbers",
          "you did it backwards",
          "you have to borrow",
          "you have to regroup",
          "you didn't borrow",
          "you didn't regroup",
          "you forgot to borrow",
        ],
        mustInclude:
          "Says he turned some digits around or didn't borrow or regroup, that the numbers are close together, that counting up is better, or just that it is 7.",
        commonMistakes: ["it's 107", "it's 1,199", "you should add"],
      },
    },
    oh: "Oh! It's 7. You can't swap the digits around like that.",
    look: "603 take away 596 is 7. The two numbers are very close together.",
  },
  {
    questionId: "time-money-6-001",
    claim:
      "I went to sleep at 1:30, for 40 minutes. 30 and 40 is 70, so I woke up at 1:70.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 2:10",
          "2:10",
          "two ten",
          "it's two ten",
          "10 minutes past 2",
          "10 minutes after 2",
          "there's no 1:70",
          "1:70 isn't a time",
          "1:70 is not a time",
          "that's not a time",
          "clocks don't go to 70",
          "it doesn't go up to 70",
          "it only goes to 60",
          "clocks only go to 60",
          "clocks stop at 60",
          "an hour is 60 minutes",
          "there's only 60 minutes in an hour",
          "after 60 it's a new hour",
          "you went past the hour",
        ],
        mustInclude:
          "Says that an hour has only 60 minutes, that there is no such time, or just that it is 2:10.",
        commonMistakes: ["it's 1:10", "it's 2:70", "it's 1:40"],
      },
    },
    oh: "Oh! It was 2:10. A new hour starts after 60 minutes.",
    look: "40 minutes after 1:30 is 2:10.",
  },
  {
    questionId: "word-problems-6-001",
    claim:
      "14 robots are going out, and each car holds 4. That fills 3 cars, so 3 cars is enough.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "there's 2 left",
          "there are 2 left",
          "there's 2 more",
          "there's 2 left over",
          "there are 2 left over",
          "2 are left over",
          "2 robots are left",
          "2 robots don't have a car",
          "2 robots don't fit",
          "you forgot 2",
          "you forgot the last 2",
          "you left some behind",
          "some are left over",
          "some robots are left behind",
          "3 cars is only 12",
          "you need 4",
          "you need 4 cars",
          "it's 4",
          "4 cars",
          "you need one more",
          "you need one more car",
          "you need another car",
        ],
        mustInclude:
          "Says that some robots, or 2 of them, are left over, that one more car is needed, or just that it is 4 cars.",
        commonMistakes: ["it's 2 cars", "it's 5 cars", "it's 18"],
      },
    },
    oh: "Oh! They need 4. I left 2 robots standing in the street.",
    look: "14 robots need 4 cars, because the last 2 also have to go in one.",
  },
  {
    questionId: "main-idea-5-001",
    claim:
      "I read a whole page about how owls hunt. One line said that owls lay eggs. That's true, so it is the main idea.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's just a detail",
          "it's a detail",
          "that's just a detail",
          "that's a detail",
          "it's only one line",
          "it's only one part",
          "it's just one part",
          "it's just one fact",
          "it's just a small part",
          "it's only a little bit of it",
          "it's not what it's mostly about",
          "the whole page isn't about eggs",
          "it's not about eggs",
          "it's about hunting",
          "it's about owls hunting",
          "the main idea is how they hunt",
          "the main idea is owls hunting",
          "it's about how they hunt",
          "the main idea is the whole thing",
          "it has to be about the whole page",
        ],
        mustInclude:
          "Says that it is only one detail or a small part, that the main idea covers the whole page, or just that the page is about hunting.",
        commonMistakes: [
          "owls don't lay eggs",
          "it isn't true",
          "owls can fly",
        ],
      },
    },
    oh: "Oh! That was one little fact. The page was about hunting.",
    look: "The main idea is what the whole page is about, not just one true thing in it.",
  },
  {
    questionId: "vocabulary-5-002",
    claim:
      "The house on the corner is 200 years old, and a big family lives in it. It's so old that I call it abandoned.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "abandoned doesn't mean old",
          "it doesn't mean old",
          "it's just old",
          "it's old but it's not abandoned",
          "people live there",
          "people live in it",
          "people still live there",
          "somebody lives there",
          "someone lives there",
          "somebody lives in it",
          "someone lives in it",
          "the family lives there",
          "a family lives there",
          "the family is still there",
          "they're still there",
          "nobody left",
          "they didn't leave",
          "it means nobody lives there",
          "it means nobody is there",
          "abandoned means nobody lives there",
          "abandoned means left behind",
          "it means left behind",
          "it means everybody left",
        ],
        mustInclude:
          "Says that people still live there, that abandoned means left behind or that nobody is there, or that it doesn't mean old.",
        commonMistakes: [
          "it isn't that old",
          "it's too big",
          "old houses are scary",
        ],
      },
    },
    oh: "Oh! It isn't abandoned at all. It's only old.",
    look: "Abandoned means left behind. A house with a family in it isn't abandoned, however old it is.",
  },
  {
    questionId: "science-5-001",
    claim:
      "There was a puddle on the playground, and the sun dried it up. So that water is gone, and it isn't anywhere now.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it went into the air",
          "it went in the air",
          "it's in the air",
          "it goes into the air",
          "it goes in the air",
          "it's in the air now",
          "it went up in the air",
          "it went up into the air",
          "it went up",
          "it went into the sky",
          "it went to the sky",
          "it's in the sky",
          "it turned into gas",
          "it turned into a gas",
          "it's a gas",
          "it turned into vapor",
          "it's water vapor",
          "it evaporated",
          "it's in the clouds",
          "it went to the clouds",
          "it turned into a cloud",
          "it's still around",
          "it's still there but you can't see it",
          "you just can't see it",
          "it's not gone",
          "it comes back as rain",
        ],
        mustInclude:
          "Says that the water went up or into the air, turned into a gas, evaporated, or is still around. Saying that some of it went into the ground is also right.",
        commonMistakes: [
          "the sun drank it",
          "somebody mopped it up",
          "it turned into nothing",
        ],
      },
    },
    oh: "Oh! It's up in the air. I thought that if I couldn't see it, it was gone.",
    look: "When a puddle dries up, its water goes into the air. It isn't gone for good.",
  },
  {
    questionId: "multiply-divide-5-002",
    claim:
      "I know that 10 times 7 is 70. 9 times 7 is one seven less, so I think it's 63.",
    isRight: true,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "you didn't",
          "you were right",
          "you're right",
          "nowhere",
          "it is 63",
          "63",
          "sixty three",
        ],
        mustInclude: "Says that he was right after all, or that it is 63.",
        commonMistakes: ["it's 69", "it's 61", "you should take away 1"],
      },
    },
    oh: "Hm. I worked it out again, and I still get 63.",
    look: "9 times 7 is 63. That is 7 less than 70.",
  },
  {
    questionId: "fractions-5-002",
    claim:
      "I ate two eighths of a pie. A mouse ate one fourth of a pie the same size. We ate the same amount.",
    isRight: true,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "you didn't",
          "you were right",
          "you're right",
          "nowhere",
          "it is the same",
          "they are the same",
          "they're the same",
          "it's the same",
        ],
        mustInclude:
          "Says that he was right after all, or that the two are the same.",
        commonMistakes: [
          "you ate more",
          "the mouse ate more",
          "eighths are bigger",
        ],
      },
    },
    oh: "Hm. I looked at both pies again, and they still match.",
    look: "Two eighths of a pie is the same amount as one fourth of it.",
  },
  {
    questionId: "science-5-002",
    claim:
      "A grape sinks in water. A whole watermelon is much heavier than a grape, but I think it floats.",
    isRight: true,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "you didn't",
          "you were right",
          "you're right",
          "nowhere",
          "it does float",
          "it floats",
          "watermelons float",
          "a watermelon floats",
        ],
        mustInclude:
          "Says that he was right after all, or that a watermelon does float.",
        commonMistakes: [
          "it's too heavy",
          "heavy things sink",
          "a watermelon sinks",
        ],
      },
    },
    oh: "Hm. I tried it in the bath, and the watermelon stayed up.",
    look: "A watermelon floats and a grape sinks. So being heavy isn't what makes a thing sink.",
  },
];
