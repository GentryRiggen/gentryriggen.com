import type { Question } from "../types";
import { tapAsk } from "./choices";

export const SCIENCE: Question[] = [
  {
    id: "science-2-001",
    skill: "science",
    level: 2,
    say: "Here is a secret. The stars are still up in the sky at lunchtime. So why can't you see them then?",
    otherWay:
      "Stars don't turn off in the morning. So what makes them so hard to see all day?",
    expected: {
      kind: "open",
      accept: [
        "the sun",
        "because of the sun",
        "the sun is too bright",
        "because the sun is too bright",
        "the sun is bright",
        "because the sun is out",
        "the sun is out",
        "it's too bright",
        "because it's too bright",
        "the sky is too bright",
        "it's too light out",
        "it's too light",
        "because it's light out",
        "the sunlight",
        "the daylight",
        "because it's not dark",
      ],
      mustInclude:
        "Says the sun, daylight or the bright sky hides them, or that it isn't dark enough. Only saying it's daytime is close.",
      commonMistakes: [
        "they go away",
        "they are asleep",
        "the clouds",
        "they turn off",
        "they are too far away",
      ],
    },
    hint: "Think of a flashlight in a dark room. Now think of that flashlight outside at lunchtime.",
    answer:
      "The sun makes the daytime sky so bright that the stars' small lights can't be seen.",
    lesson: {
      open: "People wondered about this for a very long time, so you're in good company. Let's try it with a flashlight.",
      openAgain:
        "Here is another way. Someone whispers in a quiet room, and you hear it. Then they whisper next to a marching band. The whisper is still there, but something much bigger covers it up. Light can do that too.",
      steps: [
        {
          ask: {
            say: "You shine a flashlight at the wall in a dark room. Can you see the spot of light?",
            expected: {
              kind: "phrase",
              accept: [
                "yes",
                "yeah",
                "yep",
                "yes you can",
                "yes i can",
                "yes because it's dark",
              ],
              mustInclude: "Says yes.",
              commonMistakes: ["no", "only if the light is on"],
            },
          },
          hint: "Picture your room at bedtime, with a bright spot on the wall.",
          answer: "Yes. A small light is easy to see in the dark.",
        },
        {
          ask: {
            say: "Now you shine it on the ground outside, on a sunny day. How easy is it to see the spot of light?",
            expected: {
              kind: "open",
              accept: [
                "not easy",
                "it's not easy",
                "not very easy",
                "not easy at all",
                "not that easy",
                "hard",
                "it's hard",
                "very hard",
                "really hard",
                "it's really hard",
                "impossible",
                "you can't see it",
                "i can't see it",
                "can't see it",
                "it's hard to see",
                "hard to see",
                "you can barely see it",
                "you can hardly see it",
                "nothing",
                "it's gone",
                "it disappears",
                "not bright",
                "it's not bright",
                "faint",
                "it's invisible",
              ],
              mustInclude:
                "Says it is not easy or is hard to see, that it can't be seen, or that it is faint or weak.",
              commonMistakes: ["easy", "very easy", "it's bright", "the same"],
            },
          },
          hint: "The ground is already lit up. Would the spot show up much?",
          answer:
            "It is hard to see, even though the flashlight is still shining.",
        },
        {
          ask: {
            say: "A star in the sky is like that little spot of light. What big, bright light is up there in the day?",
            expected: {
              kind: "phrase",
              accept: [
                "sun",
                "the sun",
                "it's the sun",
                "sunlight",
                "sunshine",
              ],
              mustInclude: "Says the sun. Only saying a star is close.",
              commonMistakes: ["the moon", "a plane"],
            },
          },
          hint: "It keeps us warm, and it comes up every morning.",
          answer: "It is the sun, and it lights up the whole sky.",
        },
      ],
    },
    checks: [
      {
        say: "A toy robot blinks its tiny light outside at noon. You look right at it, but you can hardly see the blink. Why?",
        expected: {
          kind: "open",
          accept: [
            "it's too bright",
            "because it's too bright",
            "it's too bright outside",
            "because it's too bright outside",
            "the sun is too bright",
            "because the sun is too bright",
            "the sun is out",
            "because of the sun",
            "the sun",
            "it's light out",
            "because it's light out",
            "it's not dark",
            "because it's not dark",
          ],
          mustInclude:
            "Says it is bright, sunny or light out, or not dark enough. Only saying it's daytime is close.",
          commonMistakes: [
            "it is too small",
            "the robot is broken",
            "the battery is dead",
            "the light is off",
          ],
        },
      },
      {
        say: "A boat has a small lamp. At night you can see it from far away. At noon you can hardly see it. Why?",
        expected: {
          kind: "open",
          accept: [
            "it's too bright",
            "because it's too bright",
            "it's too bright outside",
            "the sun is too bright",
            "because the sun is too bright",
            "the sun is out",
            "because the sun is out",
            "because of the sun",
            "the sun",
            "it's light out",
            "because it's light out",
            "it's not dark",
            "because it's not dark",
          ],
          mustInclude:
            "Says it is bright, sunny or light out at noon, or that it is dark at night. Only saying it's daytime is close.",
          commonMistakes: [
            "the lamp is off",
            "it is too far away",
            "the lamp is broken",
          ],
        },
      },
    ],
    samples: {
      right: [
        "the sun is too bright",
        "because it's too light outside",
        "cause the sun is out",
        "um because the sun is like really really big and shiny and then you can't see the little ones",
      ],
      wrong: [
        "because they go to sleep",
        "the clouds are in the way",
        "they only come out at night",
      ],
    },
  },
  {
    id: "science-1-001",
    skill: "science",
    level: 1,
    ...tapAsk("A duck has wide, flat feet. What do they help the duck do?", [
      "climb a tree",
      "hold a nut",
      "dig a hole",
      "*swim in a pond",
    ]),
    otherWay:
      "Not many birds have wide, flat feet, but a duck does. What do feet like that help it do?",
    hint: "Think of a paddle on a little boat. What does the paddle do?",
    answer:
      "They help the duck swim. Its feet push on the water, just like paddles.",
    lesson: {
      open: "Animals carry their tools with them all day long. Let's look at what this tool can do.",
      openAgain:
        "Here is another way. Look at the shape first, and forget the animal. Wide and flat is good for pushing. Sharp is good for poking. Long is good for reaching. Then ask what the animal needs to do.",
      steps: [
        {
          ask: tapAsk(
            "Which of these is wide and flat, a bit like a duck's foot?",
            ["a straw", "*a paddle", "a nail"]
          ),
          hint: "You hold it when you sit in a little boat.",
          answer: "A paddle is wide and flat.",
        },
        {
          ask: tapAsk(
            "You sit in a boat and push the water back with a paddle. What does the boat do?",
            ["*It goes forward.", "It stays still.", "It goes down."]
          ),
          hint: "Think of a pool. You put your feet on the wall and push. Which way do you go?",
          answer:
            "It goes forward. You push the water one way, and the boat goes the other way.",
        },
        {
          ask: tapAsk(
            "Some people put big, flat fins on their feet at the pool. What do the fins help them do?",
            ["stay warm and dry", "run on the grass", "*go fast in water"]
          ),
          hint: "The fins are a lot like the paddle.",
          answer:
            "They help them go fast in water, because they push more of it.",
        },
      ],
    },
    prove: tapAsk(
      "A mole has big, strong front paws with long claws. What do they help the mole do?",
      [
        "fly in the dark",
        "*dig in the dirt",
        "sing to its pups",
        "float on a lake",
      ]
    ),
    checks: [
      tapAsk(
        "A bird called a heron has long, thin legs. What do they help it do?",
        [
          "*stand in water",
          "sleep in a nest",
          "crack open nuts",
          "hide by a rock",
        ]
      ),
      tapAsk(
        "A woodpecker has a hard, sharp beak. What does it help the bird do?",
        [
          "stay dry in rain",
          "swim under water",
          "*dig into a tree",
          "keep its feet warm",
        ]
      ),
      tapAsk(
        "A frog has long, strong back legs. What do they help the frog do?",
        [
          "hear a loud bug",
          "*jump a long way",
          "see in the dark",
          "stay very still",
        ]
      ),
    ],
  },
  {
    id: "science-5-001",
    skill: "science",
    level: 5,
    ...tapAsk(
      "You leave a little water in a dish by a sunny window. Two days later, the dish is dry. Where did the water go?",
      ["into the dish", "into the window", "*into the air", "into the sun"]
    ),
    otherWay:
      "Nobody drank the water in the dish, and nobody spilled it. It got lower and lower until it was gone. Where did it go?",
    hint: "Think of the steam over a hot bath. Which way does it go?",
    answer:
      "It went into the air. The sun warmed the water, and bit by bit it turned into a gas you can't see. That is called evaporating.",
    lesson: {
      open: "Water is good at vanishing tricks. Let's find out how it does this one.",
      openAgain:
        "Here is another way. Water is made of bits that are much too small to see, and they never stop moving. Warm bits move faster. Some of the ones at the top go so fast that they break away and float off.",
      steps: [
        {
          ask: tapAsk(
            "You wash your socks and hang them up outside. When would they dry the soonest?",
            ["*on a hot day", "on a cold day", "on a rainy day"]
          ),
          hint: "Think about what the sun does to wet things.",
          answer: "On a hot day. Water leaves faster when it is warm.",
        },
        {
          ask: tapAsk(
            "When water turns into a gas, its bits are too small to see. What has happened to the water?",
            [
              "It is gone for good.",
              "It turned into dust.",
              "*It is still around.",
            ]
          ),
          hint: "Stir sugar into tea, and you can't see it. Can you still taste it?",
          answer:
            "It is still around. It only changed into something you can't see.",
        },
        {
          ask: tapAsk(
            "You breathe on a cold window, and tiny drops of water show up. Where did they come from?",
            ["out of the glass", "*out of your breath", "down from the rain"]
          ),
          hint: "What touched the window just before the drops showed up?",
          answer:
            "They came out of your breath. Air can carry water, even when you can't see it.",
        },
      ],
    },
    prove: tapAsk(
      "You wipe a mirror with a wet cloth. A few minutes later, the mirror is dry. What happened to the water?",
      [
        "*It went into the air.",
        "It went into the glass.",
        "It turned into dust.",
        "It stuck to the mirror.",
      ]
    ),
    checks: [
      tapAsk(
        "You hang up a wet towel outside. Which kind of day would dry it the soonest?",
        ["cold and rainy", "cold and foggy", "cool and still", "*hot and windy"]
      ),
      tapAsk(
        "A fish tank has no leaks, but the water gets a little lower each week. What is happening?",
        [
          "The fish drink it all up.",
          "*It is going into the air.",
          "The glass soaks it all up.",
          "It sinks under the sand.",
        ]
      ),
      tapAsk(
        "You fill two cups with the same amount of water, and put a lid on one of them. A week later, which cup has more water?",
        [
          "*the one with a lid",
          "the one with no lid",
          "both are the same",
          "neither has any",
        ]
      ),
    ],
  },
];
