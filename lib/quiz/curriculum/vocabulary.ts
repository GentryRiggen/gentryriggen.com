import type { Question } from "../types";
import { tapAsk } from "./choices";

export const VOCABULARY: Question[] = [
  {
    id: "vocabulary-2-001",
    skill: "vocabulary",
    level: 2,
    say: "The dog jumped in the lake. He came out soaked, and he shook himself all over us! What does soaked mean?",
    otherWay:
      "Someone left a boot out in the rain all night. In the morning it was soaked. What does soaked mean?",
    expected: {
      kind: "phrase",
      accept: [
        "wet",
        "very wet",
        "really wet",
        "all wet",
        "super wet",
        "so wet",
        "soaking wet",
        "really really wet",
        "wet all over",
        "it means wet",
        "it means very wet",
        "it means really wet",
        "covered in water",
        "full of water",
        "dripping",
        "dripping wet",
      ],
      mustInclude: "Says wet, dripping, or covered in or full of water.",
      commonMistakes: ["cold", "dirty", "happy", "clean", "it means he swam"],
    },
    hint: "Think about where the dog had just been. What would his fur feel like?",
    answer: "Soaked means very wet, all the way through.",
    lesson: {
      open: "That word is a good one to wonder about. The story can help us work it out. Picture that dog.",
      openAgain:
        "Here is another way. Pretend a beep covers up the strange word. What word of your own could go there, so the story still makes sense? That is probably close to what it means.",
      steps: [
        {
          ask: {
            say: "The dog jumped in a lake. What is a lake made of?",
            expected: {
              kind: "phrase",
              accept: [
                "water",
                "it's water",
                "lots of water",
                "it's made of water",
              ],
              mustInclude: "Says water.",
              commonMistakes: ["fish", "sand", "mud"],
            },
          },
          hint: "You can swim in it, and so can fish.",
          answer: "A lake is made of water.",
        },
        {
          ask: {
            say: "He went in with a big splash. How much of him did the water touch?",
            expected: {
              kind: "phrase",
              accept: [
                "all",
                "all of him",
                "all of it",
                "everything",
                "everywhere",
                "the whole dog",
                "his whole body",
                "his whole self",
                "a lot",
                "a lot of him",
              ],
              mustInclude: "Says all of him, his whole body, or a lot.",
              commonMistakes: ["his feet", "none", "a little"],
            },
          },
          hint: "Think of his nose, his tail, and his tummy.",
          answer: "The water touched all of him, from his nose to his tail.",
        },
        {
          ask: {
            say: "Then he shook himself next to us. What flew out of his fur?",
            expected: {
              kind: "phrase",
              accept: [
                "water",
                "the water",
                "lots of water",
                "drops",
                "drops of water",
                "water drops",
                "lake water",
              ],
              mustInclude: "Says water or drops.",
              commonMistakes: ["hair", "bugs", "dirt"],
            },
          },
          hint: "We all wished we had an umbrella.",
          answer: "Water flew out, because his fur was full of it.",
        },
      ],
    },
    checks: [
      {
        say: "The giant yawned and yawned. He was so weary that he fell asleep in his soup. What does weary mean?",
        expected: {
          kind: "phrase",
          accept: [
            "tired",
            "very tired",
            "really tired",
            "so tired",
            "super tired",
            "sleepy",
            "very sleepy",
            "really sleepy",
            "it means tired",
            "it means sleepy",
            "he was tired",
            "he was sleepy",
            "exhausted",
          ],
          mustInclude: "Says tired, sleepy, or needing rest.",
          commonMistakes: ["hungry", "big", "sick", "bored"],
        },
      },
      {
        say: "The mouse was famished. She ate the cheese, the crackers, and then the box! What does famished mean?",
        expected: {
          kind: "phrase",
          accept: [
            "hungry",
            "very hungry",
            "really hungry",
            "so hungry",
            "super hungry",
            "it means hungry",
            "it means very hungry",
            "she was hungry",
            "starving",
          ],
          mustInclude: "Says hungry or starving, or wanting a lot of food.",
          commonMistakes: ["full", "greedy", "fast", "she ate a lot"],
        },
      },
    ],
    samples: {
      right: [
        "wet",
        "really really wet",
        "he's all wet from the lake",
        "it's like when you go in the pool and you come out and you're dripping everywhere",
      ],
      wrong: ["cold", "it means he jumped", "dirty"],
    },
  },
  {
    id: "vocabulary-5-001",
    skill: "vocabulary",
    level: 5,
    say: "The cat was reluctant to get in the bath. She held on to the door with all four paws. What does reluctant mean?",
    otherWay:
      "My dog zooms to the park, but he is reluctant to walk home. I have to beg him the whole way. What does reluctant mean?",
    expected: {
      kind: "phrase",
      accept: [
        "not wanting to",
        "not wanting to do something",
        "you don't want to",
        "you don't want to do it",
        "you don't want to do something",
        "didn't want to",
        "she didn't want to",
        "she doesn't want to",
        "he doesn't want to",
        "she didn't want to do it",
        "she didn't want to get in",
        "don't want to",
        "don't want to do it",
        "it means you don't want to",
        "it means you don't want to do something",
        "it means not wanting to",
        "it means she didn't want to",
        "unwilling",
        "not willing",
      ],
      mustInclude:
        "Says not wanting to do something, or being unwilling or slow to do it. Refusing is also fine. Only naming a feeling, such as scared, is close.",
      commonMistakes: ["scared", "strong", "stuck", "excited", "wet"],
    },
    hint: "Why would a cat grab the door? Think about how she feels about that bath.",
    answer:
      "Reluctant means you don't really want to do something. The cat's paws gave her away.",
    lesson: {
      open: "You don't need a dictionary for this one. The story leaves clues, so let's look at them one by one.",
      openAgain:
        "Here is another way. Swap in a word you already know, and see if the story still makes sense. The cat was excited to get in the bath? That doesn't fit what her paws are doing. So the word must mean something close to the opposite.",
      steps: [
        {
          ask: {
            say: "First, think of someone who loves baths. The tub is full and warm. What do they do?",
            expected: {
              kind: "open",
              accept: [
                "get in",
                "they get in",
                "jump in",
                "they jump in",
                "they jump right in",
                "hop in",
                "go in",
                "take a bath",
                "they take a bath",
              ],
              mustInclude: "Says they get in or take the bath.",
              commonMistakes: ["run away", "let the water out", "hide"],
            },
          },
          hint: "Their toy boat is already floating in there.",
          answer: "They get right in.",
        },
        {
          ask: {
            say: "Now look at the cat. She is holding on to the door with all four paws. What is she trying not to do?",
            expected: {
              kind: "phrase",
              accept: [
                "get in",
                "go in",
                "get in the bath",
                "go in the bath",
                "get in the tub",
                "go in the tub",
                "take a bath",
                "have a bath",
                "get wet",
                "go in the water",
                "get in the water",
              ],
              mustInclude: "Says get in the bath, or get wet.",
              commonMistakes: ["let go", "fall", "open the door"],
            },
          },
          hint: "Something warm and splashy is waiting for her.",
          answer: "She is trying not to get in the bath.",
        },
        {
          ask: {
            say: "Someone asks you to clean up, and you groan and move like a snail. How do you feel about cleaning up?",
            expected: {
              kind: "open",
              accept: [
                "i don't want to",
                "i don't want to do it",
                "you don't want to",
                "you don't want to do it",
                "don't want to",
                "i don't like it",
                "you don't like it",
                "i hate it",
                "bad",
                "not happy",
                "annoyed",
                "grumpy",
              ],
              mustInclude:
                "Says they don't want to, don't like it, or feel unhappy about it.",
              commonMistakes: ["happy", "excited", "you are a snail"],
            },
          },
          hint: "A groan is a big clue. Would you groan about ice cream?",
          answer:
            "You don't want to do it. You might still do it, but not gladly.",
        },
      ],
    },
    checks: [
      {
        say: "The old bridge looked flimsy. It wobbled when a squirrel ran across it. What does flimsy mean?",
        expected: {
          kind: "phrase",
          accept: [
            "weak",
            "not strong",
            "it's not strong",
            "not very strong",
            "it means weak",
            "it means not strong",
            "easy to break",
            "it breaks easily",
            "it could break",
            "might break",
            "it might break",
            "about to break",
            "wobbly",
            "not sturdy",
            "not safe",
            "it's weak",
          ],
          mustInclude:
            "Says weak, wobbly, not sturdy, not safe, or likely to break or fall.",
          commonMistakes: ["old", "scary", "small", "tall"],
        },
      },
      {
        say: "The explorer was astonished. Her mouth fell open, and she dropped her map. What does astonished mean?",
        expected: {
          kind: "phrase",
          accept: [
            "surprised",
            "very surprised",
            "really surprised",
            "super surprised",
            "so surprised",
            "it means surprised",
            "it means very surprised",
            "she was surprised",
            "shocked",
            "she was shocked",
            "it means shocked",
            "amazed",
            "she was amazed",
            "it means amazed",
          ],
          mustInclude: "Says surprised, shocked, or amazed.",
          commonMistakes: ["scared", "lost", "clumsy", "tired"],
        },
      },
    ],
    samples: {
      right: [
        "she didn't want to",
        "it means you don't want to do it",
        "like when you really don't wanna do something",
        "um so the cat is holding the door because she hates baths so it's like when you don't want to but someone's making you",
      ],
      wrong: ["she was strong", "it means she likes the bath", "stuck"],
    },
  },
  {
    id: "vocabulary-1-001",
    skill: "vocabulary",
    level: 1,
    ...tapAsk(
      "The whale was enormous. It was as long as two buses! What does enormous mean?",
      ["very wet", "very old", "*very big", "very slow"]
    ),
    otherWay:
      "An enormous ship came in. The people next to it looked like ants! What does enormous mean?",
    hint: "Think about how long two buses are. What is that whale like?",
    answer: "Enormous means very big.",
    lesson: {
      open: "That is a fun word to say, and the story can help us with it. Let's picture that whale.",
      openAgain:
        "Here is another way. Take out the word you don't know, and put one of the choices there. Say it all again. Do that with each choice. Keep the one that fits with the rest of the story.",
      steps: [
        {
          ask: tapAsk("Which of these could be as long as a whale?", [
            "a shoe",
            "*a jet",
            "a bed",
          ]),
          hint: "You would need lots of steps to walk from one end of it to the other.",
          answer: "A jet could. Some jets are even longer.",
        },
        {
          ask: tapAsk("What if that whale tried to get in your bathtub?", [
            "*It would not fit.",
            "It would fit just right.",
            "It would look too small.",
          ]),
          hint: "Think of two buses in your bathroom.",
          answer: "It would not fit. There is just too much whale!",
        },
        {
          ask: tapAsk("Which of these animals would you call enormous?", [
            "an ant",
            "a frog",
            "*an elephant",
          ]),
          hint: "Pick the one you could never lift.",
          answer: "An elephant. It is one of the biggest animals on land.",
        },
      ],
    },
    prove: tapAsk(
      "The bed was cozy. The cat curled up in it, shut her eyes and purred. What does cozy mean?",
      ["*warm and soft", "hard and cold", "old and broken", "loud and bright"]
    ),
    checks: [
      tapAsk(
        "The cat was furious. A bird had taken her lunch! What does furious mean?",
        ["very sleepy", "*very mad", "very happy", "very shy"]
      ),
      tapAsk(
        "The street was silent. Not one dog barked, and not one car went by. What does silent mean?",
        ["with no rain", "with no lights", "with no trees", "*with no sound"]
      ),
      tapAsk(
        "The path was slippery. Our feet slid all over the place! What does slippery mean?",
        ["*easy to fall on", "fun to look at", "full of holes", "hard to find"]
      ),
    ],
  },
  {
    id: "vocabulary-2-002",
    skill: "vocabulary",
    level: 2,
    say: "An egg is fragile, so hold it with two hands and walk slowly. What does fragile mean?",
    otherWay:
      "The box says fragile on it, and there are glass cups inside. Nobody may drop it! What does fragile mean?",
    expected: {
      kind: "phrase",
      accept: [
        "easy to break",
        "it's easy to break",
        "it can break",
        "it could break",
        "it might break",
        "it will break",
        "it breaks",
        "it breaks easily",
        "it can break easily",
        "breaks easily",
        "you can break it",
        "you could break it",
        "breakable",
        "it's breakable",
        "easily broken",
        "it means it can break",
        "it means it could break",
        "it means it breaks easily",
        "it means easy to break",
        "delicate",
      ],
      mustInclude:
        "Says it can break, or breaks easily. Only saying to be careful or gentle is close.",
      commonMistakes: ["heavy", "small", "round", "it means slow"],
    },
    hint: "What would happen to the egg if you let go of it?",
    answer: "Fragile means easy to break.",
    lesson: {
      open: "You can see that word on lots of boxes. Let's find out why people want you to know it.",
      openAgain:
        "Here is another way. Look at what people do around the word. They slow down. They use both hands. They put soft paper all around. Ask yourself what they are afraid of.",
      steps: [
        {
          ask: {
            say: "You drop an egg on a hard floor. What happens to the egg?",
            expected: {
              kind: "phrase",
              accept: [
                "it breaks",
                "breaks",
                "it broke",
                "it will break",
                "it cracks",
                "it cracks open",
                "it breaks open",
                "cracks",
                "it gets broken",
                "it smashes",
                "it goes splat",
                "splat",
                "it makes a mess",
              ],
              mustInclude: "Says it breaks, cracks or makes a mess.",
              commonMistakes: ["it bounces", "it rolls away", "nothing"],
            },
          },
          hint: "You would need to clean up some yellow goo.",
          answer: "It breaks.",
        },
        {
          ask: {
            say: "Now you drop a sock on that floor. What happens to the sock?",
            expected: {
              kind: "open",
              accept: [
                "nothing",
                "nothing happens",
                "nothing happens to it",
                "it's fine",
                "it's okay",
                "it just lands",
                "it lands",
                "it lands on the floor",
                "it falls",
                "it just falls",
                "it just sits there",
                "it just lies there",
                "it stays the same",
                "it doesn't break",
                "it gets dirty",
              ],
              mustInclude:
                "Says nothing much, that it is fine, or that it lands on the floor.",
              commonMistakes: ["it breaks", "it cracks", "it bounces up high"],
            },
          },
          hint: "Would you need to clean up any goo this time?",
          answer: "Nothing much. The sock is just fine.",
        },
        {
          ask: {
            say: "You dropped two things on the floor. If you had to carry them up the stairs, which one would you be more careful with?",
            expected: {
              kind: "phrase",
              accept: [
                "the egg",
                "egg",
                "an egg",
                "it's the egg",
                "with the egg",
                "the first one",
              ],
              mustInclude: "Says the egg.",
              commonMistakes: ["the sock", "both"],
            },
          },
          hint: "Think about which one made the mess.",
          answer:
            "The egg. One little bump could crack it, and that is why we call it fragile.",
        },
      ],
    },
    checks: [
      {
        say: "The old fish soup was revolting. The cat sniffed it, made a face and ran away! What does revolting mean?",
        expected: {
          kind: "phrase",
          accept: [
            "yucky",
            "gross",
            "disgusting",
            "nasty",
            "stinky",
            "icky",
            "awful",
            "really gross",
            "very gross",
            "super gross",
            "so gross",
            "really yucky",
            "very yucky",
            "it's gross",
            "it's yucky",
            "it was gross",
            "it was yucky",
            "it's disgusting",
            "it was disgusting",
            "it means gross",
            "it means yucky",
            "it means disgusting",
            "it smells bad",
            "it smelled bad",
            "it tastes bad",
            "it tasted bad",
            "yuck",
          ],
          mustInclude:
            "Says gross, yucky, disgusting, or that it smells or tastes bad.",
          commonMistakes: ["hot", "yummy", "spicy", "funny"],
        },
      },
      {
        say: "The kite soared. Soon it was over the trees, and then over the birds! What does soared mean?",
        expected: {
          kind: "phrase",
          accept: [
            "flew",
            "it flew",
            "flew high",
            "flew up",
            "flew up high",
            "it flew high",
            "it flew up",
            "it flew up high",
            "it flew really high",
            "flew really high",
            "flew very high",
            "it flew away high",
            "went up",
            "it went up",
            "went high",
            "it went high",
            "went up high",
            "it went up high",
            "went up in the sky",
            "it went up in the sky",
            "it means it flew high",
            "it means it flew",
            "it means flew high",
            "it means fly high",
            "fly high",
            "flying high",
            "flying",
            "fly",
          ],
          mustInclude: "Says flew, or went up high.",
          commonMistakes: ["fell", "got stuck", "broke", "it was red"],
        },
      },
    ],
    samples: {
      right: [
        "it can break",
        "easy to break",
        "that it breaks if you drop it",
        "like when you have to be really careful with something cause it's glass and it could break",
      ],
      wrong: ["it's heavy", "it's an egg", "it means walk slow"],
    },
  },
  {
    id: "vocabulary-6-001",
    skill: "vocabulary",
    level: 6,
    ...tapAsk(
      "My brother said there was a dragon in the yard. I was skeptical, so I went to look for myself. What does skeptical mean?",
      [
        "glad to hear a story",
        "*not sure it is true",
        "afraid of an animal",
        "too tired to listen",
      ]
    ),
    otherWay:
      "The sign said the dog could drive a bus. We were skeptical, and we asked to see it. What does skeptical mean?",
    hint: "Would you believe that right away? Think about why someone would want to go and look.",
    answer:
      "Skeptical means not sure that something is true. A skeptical person wants to see some proof.",
    lesson: {
      open: "That isn't a word you hear every day. The story shows you what the person did, though, and that is a big clue.",
      openAgain:
        "Here is another way. What people do in a story tells you what they think. So find what the person did right after the strange word. Then pick the meaning that explains why they did it.",
      steps: [
        {
          ask: tapAsk(
            "Somebody tells you there is a dragon in your yard. What is the first thing most people would think?",
            [
              "There must be two.",
              "*That can't be right.",
              "I'd better feed it.",
            ]
          ),
          hint: "How many dragons have you seen in a yard?",
          answer: "Most people would think, that can't be right.",
        },
        {
          ask: tapAsk(
            "What did the skeptical person do about the dragon?",
            ["*went to check", "ran back inside", "told a joke"],
            {
              passage:
                "My brother said there was a dragon in the yard. I was skeptical, so I went to look for myself.",
              hearFirst: true,
            }
          ),
          hint: "Listen for what comes right after the word skeptical.",
          answer:
            "The skeptical person went to check. It is hard to believe in a dragon before you see it.",
        },
        {
          ask: tapAsk("Which of these would a skeptical person say?", [
            "What a great story!",
            "I knew that all along!",
            "*How do you know that?",
          ]),
          hint: "They would want some proof before they agreed.",
          answer:
            "They would ask, how do you know that? They are not saying no. They just want proof.",
        },
      ],
    },
    prove: tapAsk(
      "The crew had to improvise. Their sail was gone, so they tied some bed sheets to the mast. What does improvise mean?",
      [
        "go to bed early",
        "follow every rule",
        "*use what you have",
        "give up and go home",
      ]
    ),
    checks: [
      tapAsk(
        "The lake was tranquil that morning. The water was as smooth as glass, and nobody made a sound. What does tranquil mean?",
        [
          "cold and dangerous",
          "busy and crowded",
          "deep and muddy",
          "*calm and peaceful",
        ]
      ),
      tapAsk(
        "The puppy was persistent. He tried the stairs again and again until he got to the top. What does persistent mean?",
        [
          "*never giving up",
          "always sleepy",
          "learning to walk",
          "easy to scare",
        ]
      ),
      tapAsk(
        "The desert looked barren. There was sand and rock for miles, and not one tree or flower. What does barren mean?",
        [
          "hard to walk on",
          "far from the sea",
          "*with nothing growing",
          "full of wild animals",
        ]
      ),
    ],
  },
];
