import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

/** More stories to understand, and to read aloud, for grade 1. */
export const STORIES_GRADE_1: Question[] = [
  {
    id: "key-details-1-004",
    skill: "key-details",
    level: 1,
    ...tapAsk(
      "Where is the duck now?",
      ["in the tub", "in a box", "*in my bag", "in my bed"],
      {
        passage:
          "My duck likes to hide. He hid in a box. He hid in the tub. Now he is in my bag, and my lunch is gone!",
      }
    ),
    otherWay:
      "Somebody calls the duck, and he says quack. Where does the quack come from?",
    hint: "He hid in more than one place. Look for the word now.",
    answer:
      "He is in the bag. The box and the tub came first, and the word now tells you where he is at the end.",
    lesson: {
      open: "This duck will not stay put, so it is easy to lose him. I'll read it to you, and we'll follow him.",
      openAgain:
        "Here is another way. Read with your finger, and stop each time you get to a new place. Say the place out loud. The last one you say is where to look.",
      steps: [
        {
          ask: tapAsk(
            "Where did the duck hide first?",
            ["in the tub", "*in a box", "in my bed"],
            {
              passage: "My duck likes to hide. He hid in a box.",
              hearFirst: true,
            }
          ),
          hint: "It has four sides, and it can have a lid.",
          answer: "He hid in a box first.",
        },
        {
          ask: tapAsk(
            "Then he got out. Where did he hide next?",
            ["*in the tub", "in a van", "in a hat"],
            { passage: "He hid in the tub.", hearFirst: true }
          ),
          hint: "You fill it up when you want to get clean.",
          answer: "He hid in the tub. But he did not stay there!",
        },
        {
          ask: tapAsk(
            "One word tells you that this is the last place he went. Which word is it?",
            ["lunch", "gone", "*now"],
            {
              passage: "Now he is in my bag, and my lunch is gone!",
              hearFirst: true,
            }
          ),
          hint: "Which of these words is about time?",
          answer: "The word is now. He is in the bag, and he ate the lunch!",
        },
      ],
    },
    prove: tapAsk(
      "Where is the hat?",
      ["on the bed", "*on the goat", "on a hook", "on the rug"],
      {
        passage:
          "Where is my hat? It is not on the bed. It is not on a hook. Oh no! The goat has it on!",
      }
    ),
    checks: [
      tapAsk(
        "Where is the fox's lunch?",
        ["by a tree", "in his den", "in a nest", "*in a hole"],
        {
          passage:
            "The fox dug a hole and hid his lunch in it. Then he had a nap by a tree. Now he can not find his lunch!",
        }
      ),
      tapAsk(
        "Where is the cat now?",
        ["*on a mat", "on the shelf", "on the bed", "on the cake"],
        {
          passage:
            "Gran put a cake on the shelf. The cat got up on the shelf! So Gran set the cat down on a mat. The cake is safe.",
        }
      ),
      tapAsk(
        "Where is the king's ring now?",
        ["on the king", "in the sand", "*in a fish", "on a ship"],
        {
          passage:
            "The king fell in the lake. His ring came off, and a fish ate it. Now the king has to get that fish!",
        }
      ),
    ],
  },
  {
    id: "key-details-1-005",
    skill: "key-details",
    level: 1,
    say: "Why does the frog shut his eyes when he eats?",
    otherWay: "The frog's eyes have a job to do when he eats. What is it?",
    passage:
      "Gulp! The frog eats a big bug. He shuts his eyes when he eats. His eyes help push the bug down!",
    expected: {
      kind: "open",
      accept: [
        "to push the bug down",
        "to help push the bug down",
        "to push it down",
        "to push the food down",
        "his eyes push the bug down",
        "his eyes push it down",
        "his eyes help push the bug down",
        "his eyes help push it down",
        "they push the bug down",
        "they push it down",
        "they help push the bug down",
        "because his eyes push the bug down",
        "because his eyes help push the bug down",
        "because they push the bug down",
        "so his eyes can push the bug down",
        "so the bug goes down",
        "to get the bug down",
        "to make the bug go down",
        "to help him swallow",
        "to swallow",
        "to swallow the bug",
        "so he can swallow it",
      ],
      mustInclude:
        "Says his eyes push the bug or the food down, or help him swallow. Only saying that it helps him eat is close.",
      commonMistakes: [
        "he is sleepy",
        "he is scared",
        "the bug is yucky",
        "he doesn't want to see the bug",
        "he likes bugs",
      ],
    },
    hint: "Read the last part again. What do his eyes help to do?",
    answer:
      "His eyes push the bug down. When a real frog shuts his eyes, they sink in and help him swallow.",
    lesson: {
      open: "You might think this frog is just sleepy. Let's find out what is really going on. I'll read it to you.",
      openAgain:
        "Here is another way. Say what the animal does, and then say the word because. Now look for the part of the story that can come next. If it makes sense, you have the reason.",
      steps: [
        {
          ask: tapAsk(
            "The frog eats that bug whole. Where does the bug have to go?",
            ["out to his toes", "*down to his tummy", "up to his nose"],
            {
              passage: "Gulp! The frog eats a big bug.",
              hearFirst: true,
            }
          ),
          hint: "Where does your lunch go?",
          answer:
            "It has to go down to his tummy. It is a big bug, so that is hard!",
        },
        {
          ask: tapAsk(
            "What do the frog's eyes help to do?",
            ["look for more bugs", "keep the bug warm", "*push the bug down"],
            {
              passage: "His eyes help push the bug down!",
              hearFirst: true,
            }
          ),
          hint: "Listen for the word that comes right after help.",
          answer: "They help push the bug down.",
        },
        {
          ask: {
            say: "Your friend sees the frog with his eyes shut and says, look, he is asleep! What would you tell your friend?",
            passage:
              "He shuts his eyes when he eats. His eyes help push the bug down!",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "he's eating",
                "he is eating",
                "he's just eating",
                "no he's eating",
                "no he is eating",
                "he's eating a bug",
                "he is eating a bug",
                "no he's eating a bug",
                "he's not asleep",
                "he's not asleep he's eating",
                "he's not sleeping he's eating",
                "his eyes push the bug down",
                "his eyes are pushing the bug down",
                "he's pushing the bug down",
                "he's swallowing",
                "he's swallowing a bug",
              ],
              mustInclude:
                "Says he is eating or swallowing, or that his eyes push the bug down, or that he isn't asleep.",
              commonMistakes: ["be quiet", "yes he is", "he is tired"],
            },
          },
          hint: "What just went into his mouth?",
          answer:
            "He isn't asleep. He is eating, and his eyes are busy pushing the bug down!",
        },
      ],
    },
    checks: [
      {
        say: "Why does the hen want dust on her back?",
        passage:
          "The hen sits in the dust. She kicks it up on her back. This is her bath! The dust helps get the bugs off.",
        expected: {
          kind: "open",
          accept: [
            "to get the bugs off",
            "to get bugs off",
            "to get the bugs off her",
            "it gets the bugs off",
            "it helps get the bugs off",
            "because it gets the bugs off",
            "so the bugs come off",
            "so the bugs go away",
            "she has bugs on her",
            "because she has bugs",
            "it's her bath",
            "it's a bath",
            "because it's her bath",
            "because it's a bath",
            "to take a bath",
            "she's taking a bath",
            "to get clean",
            "to be clean",
            "to clean herself",
          ],
          mustInclude:
            "Says it gets the bugs off, or that it is a bath or gets her clean.",
          commonMistakes: [
            "she is hot",
            "to hide",
            "she likes to get dirty",
            "to make a nest",
          ],
        },
      },
      {
        say: "Why does the rabbit hit the grass with his leg?",
        passage:
          "A rabbit sees a fox. Thump, thump! He hits the grass with his leg. That tells the rest to run and hide.",
        expected: {
          kind: "open",
          accept: [
            "to tell the rest to run",
            "to tell the rest to hide",
            "to tell the rest to run and hide",
            "to tell the others to run",
            "to tell them to run",
            "to tell them to hide",
            "to tell his friends to run",
            "to tell the other rabbits to run",
            "to tell the other rabbits",
            "so they run",
            "so they can run",
            "so they can hide",
            "so they run away",
            "so they know the fox is there",
            "to warn them",
            "to warn the others",
            "to warn the other rabbits",
            "he saw a fox",
            "he sees a fox",
            "because he sees a fox",
            "because there's a fox",
            "because of the fox",
            "a fox is coming",
          ],
          mustInclude:
            "Says it tells the others to run or hide, or warns them, or that there is a fox.",
          commonMistakes: [
            "he is mad",
            "his leg hurts",
            "to dig a hole",
            "he is dancing",
          ],
        },
      },
    ],
    samples: {
      right: [
        "to push the bug down",
        "cause his eyes help push it down",
        "so he can swallow the bug",
        "um when he shuts them the the eyes go in and and they push the bug down",
      ],
      wrong: [
        "he's sleepy",
        "because he doesn't want to look at the bug",
        "it tastes bad",
      ],
    },
  },
  {
    id: "key-details-2-003",
    skill: "key-details",
    level: 2,
    ...tapAsk(
      "What does the chick do just after it pecks a hole?",
      [
        "It kicks the egg.",
        "It says peep.",
        "It eats a bug.",
        "*It takes a nap.",
      ],
      {
        passage:
          "The chick is still in the egg. First it says peep, peep! Next it pecks a hole. Then it takes a nap. Last, it kicks its way out.",
      }
    ),
    otherWay: "Now there is a hole in the egg. What comes next?",
    hint: "Find the word hole. Then read the part that comes after it.",
    answer:
      "It takes a nap. It is hard to peck a hole in an egg, so a chick has a long rest before it gets out.",
    lesson: {
      open: "There are four things to keep in order here, and that is a lot. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Hold up one finger for each thing that happens, and say it as you go. Then find the finger that the question is about, and look at the ones on each side of it.",
      steps: [
        {
          ask: tapAsk(
            "What does the chick do first of all?",
            ["It pecks a hole.", "*It says peep.", "It takes a nap."],
            {
              passage:
                "The chick is still in the egg. First it says peep, peep!",
              hearFirst: true,
            }
          ),
          hint: "The hen can hear it through the shell.",
          answer: "It says peep. The hen can hear it in there!",
        },
        {
          ask: tapAsk(
            "The chick wants to get out. What does it do next?",
            ["*It pecks a hole.", "It sees the hen.", "It runs off."],
            { passage: "Next it pecks a hole.", hearFirst: true }
          ),
          hint: "Its beak is just right for this job.",
          answer: "It pecks a hole. That is hard work!",
        },
        {
          ask: tapAsk(
            "What does the chick do last of all?",
            ["It takes a nap.", "It says peep.", "*It gets out."],
            {
              passage: "Then it takes a nap. Last, it kicks its way out.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the word last. What comes after it?",
          answer: "It gets out. The nap came just before that.",
        },
      ],
    },
    prove: tapAsk(
      "What does Fox do last?",
      [
        "He sits down.",
        "He cuts up a plum.",
        "*He eats the cup.",
        "He gets some milk.",
      ],
      {
        passage:
          "Fox cuts up a plum. Next he gets a cup of milk. He sits down and has his snack. Then he eats the cup!",
      }
    ),
    checks: [
      tapAsk(
        "What did Jen put on the bed first?",
        ["a snake", "*a pig", "two frogs", "a cat"],
        {
          passage:
            "Jen put her toy pig on the bed. Next came two frogs and a snake. Last of all, Jen got in. Bump! She fell off the end.",
        }
      ),
      tapAsk(
        "What does Duck do just before he ends up in the pond?",
        [
          "*He rides down fast.",
          "He rides up the hill.",
          "He gets on his bike.",
          "He gets on a bus.",
        ],
        {
          passage:
            "Duck gets on his bike. He rides up the hill. Then he rides down so fast that he ends up in the pond. Splash!",
        }
      ),
      tapAsk(
        "This one is true. What is the last thing that happens to the frog?",
        [
          "It is still an egg.",
          "It gets its legs.",
          "It grows a tail.",
          "*Its tail is gone.",
        ],
        {
          passage:
            "A frog starts as an egg. Next it has a tail but no legs. Then it gets legs. Last of all, the tail goes away!",
        }
      ),
    ],
  },
  {
    id: "key-details-2-004",
    skill: "key-details",
    level: 2,
    ...tapAsk(
      "Who has the cake at the end?",
      ["the yak", "*the chimp", "the skunk", "the king"],
      {
        passage:
          "The chimp made a cake for the yak. The yak gave it to the skunk. The skunk did not want it. So he gave it to the chimp!",
      }
    ),
    otherWay: "That cake went from one pal to the next. Who got it last?",
    hint: "Follow the cake with your finger. Each time somebody gives it away, look for who gets it.",
    answer:
      "The chimp has it. He made it, and it came all the way back to him!",
    lesson: {
      open: "That cake goes all over the place, so it is easy to lose. I'll read it to you, and we'll follow it.",
      openAgain:
        "Here is another way. Find something small and pretend it is in the story. Move it along each time it goes to somebody new. When the story stops, look where it is.",
      steps: [
        {
          ask: tapAsk(
            "Who made the cake?",
            ["the yak", "the skunk", "*the chimp"],
            {
              passage: "The chimp made a cake for the yak.",
              hearFirst: true,
            }
          ),
          hint: "It is the animal you meet first.",
          answer: "The chimp made it. The yak is the one who got it.",
        },
        {
          ask: tapAsk(
            "The yak did not keep the cake. Who got it next?",
            ["*the skunk", "the duck", "the chimp"],
            { passage: "The yak gave it to the skunk.", hearFirst: true }
          ),
          hint: "This animal is black and white, and it can make a big stink.",
          answer: "The skunk got it.",
        },
        {
          ask: tapAsk(
            "Look at the word he. Who gave the cake away this time?",
            ["the yak", "*the skunk", "the chimp"],
            {
              passage: "The skunk did not want it. So he gave it to the chimp!",
              hearFirst: true,
            }
          ),
          hint: "Look back at the part before it. Who did not want the cake?",
          answer:
            "The skunk gave it away, and the chimp got it. So the cake went all the way around!",
        },
      ],
    },
    prove: tapAsk(
      "Who has the hat?",
      ["the fox", "the pig", "nobody", "*the bat"],
      {
        passage:
          "The bat can not find her hat. The fox looks on the shelf. The pig looks in the tub. The hat is on the bat!",
      }
    ),
    checks: [
      tapAsk(
        "This one is true. Who gets clean?",
        ["the shrimp", "the crab", "*the fish", "the whale"],
        {
          passage:
            "A big fish has small pests on him. A shrimp hops on and eats them up. The fish gets clean, and the shrimp gets lunch!",
        }
      ),
      tapAsk(
        "Who drives the bus?",
        ["*the goat", "the hen", "the duck", "the dog"],
        {
          passage:
            "The duck and the hen get on the bus. Who is that up in front? It is a goat! He honks, and off they go.",
        }
      ),
      tapAsk(
        "Who gets in the pond first?",
        ["the king", "a fish", "nobody", "*the elf"],
        {
          passage:
            "The elf tells the king to jump in the pond. The king says, You go first! So the elf jumps in. Brrr!",
        }
      ),
    ],
  },
  {
    id: "main-idea-1-003",
    skill: "main-idea",
    level: 1,
    ...tapAsk(
      "What is this mostly about?",
      [
        "*all kinds of hats",
        "a cat that is mad",
        "a cook and his hat",
        "the way to a mine",
      ],
      {
        passage:
          "A cook has a tall hat. A man in a mine has a hat with a lamp. A king has a hat with gems. My cat has one, and she hates it!",
      }
    ),
    otherWay:
      "Which one goes with the cook, the man, the king and the cat, not just one of them?",
    hint: "One word comes up again and again. Look for it.",
    answer:
      "It is about all kinds of hats. The cook and his hat are in there, too, but that is only one part.",
    lesson: {
      open: "There are a lot of people in this one, and a cat as well. I'll read it to you, and we'll look for what they share.",
      openAgain:
        "Here is another way. Cover up one part with your hand. Is the rest still about the same thing? Then the part you hid was only a small bit. The big idea is still there when you cover up a bit.",
      steps: [
        {
          ask: tapAsk(
            "What do the cook and the man in the mine both have?",
            ["a lamp", "a cat", "*a hat"],
            {
              passage:
                "A cook has a tall hat. A man in a mine has a hat with a lamp.",
              hearFirst: true,
            }
          ),
          hint: "You put it on your head.",
          answer:
            "They both have a hat. One is tall, and one has a lamp on it.",
        },
        {
          ask: tapAsk(
            "Here come a king and a cat. What is the same about them?",
            [
              "*They both have a hat.",
              "They both have a cake.",
              "They both have gems.",
            ],
            {
              passage:
                "A king has a hat with gems. My cat has one, and she hates it!",
              hearFirst: true,
            }
          ),
          hint: "My cat has one. One what? Look back at the king.",
          answer:
            "They both have a hat. So there is a hat in every part of this.",
        },
        {
          ask: tapAsk("Which one is true, but tells about only one part?", [
            "There are many hats.",
            "*A cook has a tall hat.",
            "Hats are not all the same.",
          ]),
          hint: "Look for the one that leaves out the king and the cat.",
          answer:
            "The one about the cook. It is true, but the big idea has to fit every part.",
        },
      ],
    },
    prove: tapAsk(
      "What is this one mostly about?",
      [
        "where moles live",
        "how to get a clam",
        "*why animals dig",
        "what a fox eats",
      ],
      {
        passage:
          "A mole digs to make a home. A fox digs to get a snack. A clam digs to hide in the sand.",
      }
    ),
    checks: [
      tapAsk(
        "Here is a new one. What is it mostly about?",
        [
          "some frogs are red",
          "*things that are red",
          "how to stop a truck",
          "where frogs can live",
        ],
        {
          passage:
            "A stop sign is red. A fire truck is red. Some frogs are red, too. That tells a snake, Do not eat me!",
        }
      ),
      tapAsk(
        "This one has pets in it, and chimps. What is it mostly about?",
        [
          "a cat on your leg",
          "how to wash a pup",
          "where chimps live",
          "*ways to say hi",
        ],
        {
          passage:
            "A pup licks your chin. A cat rubs on your leg. Chimps hug! They all say hi, but not one of them can talk.",
        }
      ),
      tapAsk(
        "This one tells you about trees. What is it mostly about?",
        [
          "*what trees give us",
          "where to get nuts",
          "how to make a desk",
          "why it gets so hot",
        ],
        {
          passage:
            "A tree can give us nuts. A tree can give us plums. It can give us shade when it is hot. It can even be a desk one day!",
        }
      ),
    ],
  },
  {
    id: "main-idea-1-004",
    skill: "main-idea",
    level: 1,
    ...tapAsk(
      "What is a good name for this story?",
      [
        "The Drum Is Lost",
        "The Dog Runs Off",
        "Hob Takes a Nap",
        "*Hob Gets a Drum",
      ],
      {
        passage:
          "Hob the pig got a drum. Bang, bang! The hen hid. The dog ran off. So Hob gave the hen and the dog a drum, too!",
      }
    ),
    otherWay:
      "If this story was a book, what would you put on the front of it?",
    hint: "A name has to fit the start, the middle and the end. What do you hear about all the way through?",
    answer:
      "Hob Gets a Drum is a good name, because the drum is in every part. The dog does run off, but that is only one part.",
    lesson: {
      open: "A small part of a story can look like a good name, so this is easy to mix up. I'll read it to you, and we'll look for the big part.",
      openAgain:
        "Here is another way. Pretend you can see only the name on a book. What do you think will be in it? If that is just what the story tells, it is a good name. If most of the story is missing, pick a new one.",
      steps: [
        {
          ask: tapAsk(
            "What does Hob the pig get?",
            ["a hen", "*a drum", "a bath"],
            {
              passage: "Hob the pig got a drum. Bang, bang!",
              hearFirst: true,
            }
          ),
          hint: "You hit it, and it goes bang.",
          answer: "He gets a drum, and he plays it right away.",
        },
        {
          ask: tapAsk(
            "Why do you think the hen hid?",
            ["She was in a race.", "It was time for bed.", "*It was too loud."],
            {
              passage: "Bang, bang! The hen hid. The dog ran off.",
              hearFirst: true,
            }
          ),
          hint: "What did she hear just before that?",
          answer: "It was too loud. The hen did not like that drum!",
        },
        {
          ask: tapAsk(
            "What is there at the start, and again at the end?",
            ["*a drum", "a nap", "a bus"],
            {
              passage:
                "Hob the pig got a drum. Bang, bang! The hen hid. The dog ran off. So Hob gave the hen and the dog a drum, too!",
              hearFirst: true,
            }
          ),
          hint: "Hob has one, and then the hen and the dog get one, too.",
          answer: "There is a drum. So a good name should have it in there.",
        },
      ],
    },
    prove: tapAsk(
      "What is a good name for this one?",
      [
        "*Too Many Fish",
        "Jan Has a Bath",
        "A Trip to a Lake",
        "Jan and the Cat",
      ],
      {
        passage:
          "Jan had one fish. The next day she had ten fish! Now the tub is full of fish, and Jan can not have a bath.",
      }
    ),
    checks: [
      tapAsk(
        "This one is about a hen. What is a good name for it?",
        [
          "The Hen Runs Away",
          "*A Duck in the Nest",
          "How to Cook an Egg",
          "Lunch for Six Chicks",
        ],
        {
          passage:
            "A hen sat on six eggs. Five chicks came out. Then a duck came out! The hen did not mind at all.",
        }
      ),
      tapAsk(
        "This one is about Tim. What is a good name for it?",
        [
          "Tim Gets a New Flag",
          "A Fast Trip on a Ship",
          "*Tim and the Box Ship",
          "The Box with a Cat in It",
        ],
        {
          passage:
            "Tim made a ship from a big box. He put a flag on top. Then it got wet, and his ship went flat!",
        }
      ),
      tapAsk(
        "This one is about a snail. What is a good name for it?",
        [
          "Snail Wins the Big Race",
          "Snail Naps on a Step",
          "Snail Gets a New Shell",
          "*Snail Goes to the Shop",
        ],
        {
          passage:
            "Snail set off for the shop at six. He went as fast as he could. When he got there, it was shut! So he had a nap on the step.",
        }
      ),
    ],
  },
  {
    id: "main-idea-2-003",
    skill: "main-idea",
    level: 2,
    ...tapAsk(
      "Which one tells what all of this is about?",
      [
        "A fox can keep his nose warm.",
        "Fish swim best in a big lake.",
        "*Tails can help in many ways.",
        "A dog wags when he sees you.",
      ],
      {
        passage:
          "A dog wags his tail to say hi. A fish swims with its tail. When a fox naps, he puts his tail on his nose like a blanket!",
      }
    ),
    otherWay: "Which one is true for the dog, the fish and the fox?",
    hint: "One word is in every part. What does each animal do with that thing?",
    answer:
      "Tails can help in many ways. A fox can keep his nose warm, too, but that is only one of the ways.",
    lesson: {
      open: "Each part has a new animal, so it's hard to know which one to pick. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Ask the same thing about each choice. Does it tell about all of it, or just one part? Put the ones about just one part to the side. Then see what is left.",
      steps: [
        {
          ask: tapAsk(
            "What does the fish do with its tail?",
            ["It says hi.", "*It swims.", "It eats."],
            {
              passage:
                "A dog wags his tail to say hi. A fish swims with its tail.",
              hearFirst: true,
            }
          ),
          hint: "Think of how a fish gets from place to place.",
          answer:
            "It swims. The dog says hi with his, but a fish pushes with it.",
        },
        {
          ask: tapAsk(
            "What is the fox's tail like, when he naps?",
            ["*a warm blanket", "a cold wet rock", "a very loud bell"],
            {
              passage:
                "When a fox naps, he puts his tail on his nose like a blanket!",
              hearFirst: true,
            }
          ),
          hint: "What do you pull up over you in bed?",
          answer: "It is like a warm blanket. That is a cozy fox!",
        },
        {
          ask: tapAsk("Which one leaves out the dog and the fish?", [
            "Tails are good to have.",
            "*A fox has a soft tail.",
            "Animals use their tails.",
          ]),
          hint: "Look for the one that names just one animal.",
          answer:
            "The one about the fox. The big idea has to be about the dog and the fish as well.",
        },
      ],
    },
    prove: tapAsk(
      "This one is about ice. Which one tells what all of it is about?",
      [
        "It is fun to drink cold milk.",
        "*Ice is good for many things.",
        "Ice can help when you get a bump.",
        "Skates have to be very sharp.",
      ],
      {
        passage:
          "You can skate on ice. You can put ice in a drink. You can put it on a bump, so it will not hurt so much.",
      }
    ),
    checks: [
      tapAsk(
        "Here is a new one. Which one tells what all of it is about?",
        [
          "A bat can hang on tight.",
          "All ducks can swim well.",
          "Chimps live in the trees.",
          "*Some moms give rides.",
        ],
        {
          passage:
            "A small chimp rides on Mom's back. A small bat hangs on when Mom flies. Some small ducks get on Mom's back for a swim!",
        }
      ),
      tapAsk(
        "This one tells you what to do. Which one tells what all of it is about?",
        [
          "*how to plant a bean",
          "how to dig a big hole",
          "how to cook a bean",
          "where to buy a bean",
        ],
        {
          passage:
            "Dig a small hole. Drop in a bean. Fill the hole and wet it. Then you have to wait. Do not dig it up to look!",
        }
      ),
      tapAsk(
        "This one is about bugs. Which one tells what all of it is about?",
        [
          "Silk is soft and thin.",
          "Plums are good to eat.",
          "*Some bugs can help us.",
          "Ladybugs eat small pests.",
        ],
        {
          passage:
            "Bees help a tree make plums. Ladybugs eat the pests on our plants. One kind of moth helps us make silk. Thanks, bugs!",
        }
      ),
    ],
  },
  {
    id: "main-idea-2-004",
    skill: "main-idea",
    level: 2,
    say: "What is this story mostly about? Tell me in one sentence.",
    otherWay:
      "A friend wants to know about this story. What would you say, in just one sentence?",
    passage:
      "Gus is a dog, but he wants to be a cat. He naps on a shelf. He licks his legs. He even tries to purr. Ruff!",
    expected: {
      kind: "open",
      accept: [
        "a dog who wants to be a cat",
        "a dog that wants to be a cat",
        "a dog wants to be a cat",
        "a dog wanting to be a cat",
        "the dog wants to be a cat",
        "gus wants to be a cat",
        "he wants to be a cat",
        "gus is a dog who wants to be a cat",
        "gus is a dog but he wants to be a cat",
        "it's about a dog who wants to be a cat",
        "it's about a dog that wants to be a cat",
        "a dog who thinks he's a cat",
        "a dog that thinks he's a cat",
        "a dog who thinks he is a cat",
        "a dog that thinks it's a cat",
        "a dog that acts like a cat",
        "a dog who acts like a cat",
        "a dog acting like a cat",
        "a dog trying to be a cat",
        "a dog who tries to be a cat",
        "a dog pretending to be a cat",
        "a dog who pretends to be a cat",
      ],
      mustInclude:
        "Says a dog, or Gus, wants to be, thinks he is, or acts like a cat. Only a dog, only a cat, or only one thing he does is close.",
      commonMistakes: [
        "a dog",
        "a cat",
        "gus",
        "a dog takes a nap",
        "a dog who licks his legs",
      ],
    },
    hint: "Every part is about Gus. Why does he do all of those funny things?",
    answer:
      "It is about a dog who wants to be a cat. The shelf, the licks and the purr are all part of that.",
    lesson: {
      open: "Gus does a lot of odd things, so it's hard to put it all in one sentence. Let's find out what he is up to.",
      openAgain:
        "Here is another way. Start with who, and then say what. Who is the story about? What do they want, or what keeps going on? Put those two bits together, and you have your sentence.",
      steps: [
        {
          ask: tapAsk(
            "What kind of animal is Gus, really?",
            ["a cat", "*a dog", "a bat"],
            {
              passage: "Gus is a dog, but he wants to be a cat.",
              hearFirst: true,
            }
          ),
          hint: "Listen to the start, just before the word but.",
          answer: "Gus is a dog. But that is not what he wants to be!",
        },
        {
          ask: tapAsk(
            "Who else naps up high and licks their legs?",
            ["*cats", "fish", "ducks"],
            {
              passage: "He naps on a shelf. He licks his legs.",
              hearFirst: true,
            }
          ),
          hint: "They say meow.",
          answer: "Cats do. So Gus is doing what cats do.",
        },
        {
          ask: {
            say: "You meet Gus on the street. What is so funny about him?",
            passage: "He even tries to purr. Ruff!",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "he wants to be a cat",
                "he thinks he's a cat",
                "he thinks he is a cat",
                "he acts like a cat",
                "he's acting like a cat",
                "he tries to be a cat",
                "he's trying to be a cat",
                "he's a dog but he wants to be a cat",
                "he's a dog and he wants to be a cat",
                "he's a dog that wants to be a cat",
                "he's a dog and he tries to purr",
                "he tries to purr",
                "he's trying to purr",
                "dogs don't purr",
                "dogs can't purr",
                "he can't purr",
              ],
              mustInclude:
                "Says he wants to be or acts like a cat, or that a dog is trying to purr.",
              commonMistakes: ["he is a dog", "he is loud", "he bites"],
            },
          },
          hint: "Out comes a ruff, not a purr! Who does he wish he could be?",
          answer: "He is a dog, but he wants to be a cat. It isn't going well!",
        },
      ],
    },
    checks: [
      {
        say: "What is this one mostly about? Tell me in one sentence.",
        passage:
          "Ann wants to make her bed. Her pup is in it. She gets him out. He gets back in. She gets him out. He gets back in!",
        expected: {
          kind: "open",
          accept: [
            "a pup who won't get out of the bed",
            "a pup that won't get out of the bed",
            "a puppy that won't get out of bed",
            "a dog that won't get out of the bed",
            "the pup won't get out of the bed",
            "the dog won't get out of the bed",
            "the puppy won't get out of the bed",
            "the pup won't stay out of the bed",
            "the dog won't stay out of the bed",
            "the pup keeps getting in the bed",
            "the dog keeps getting in the bed",
            "the puppy keeps getting in the bed",
            "the pup keeps getting back in",
            "the dog keeps getting back in",
            "a pup that keeps getting in the bed",
            "a dog that keeps getting in the bed",
            "ann can't make her bed",
            "a girl can't make her bed",
            "ann can't make her bed because of the pup",
            "a girl who can't make her bed",
            "a girl trying to make her bed",
            "a girl trying to make her bed and the pup won't get out",
          ],
          mustInclude:
            "Says the pup won't stay out of the bed or wants to be in it, or that Ann is trying to make her bed and can't. Only a pup, or only a bed, is close.",
          commonMistakes: ["a pup", "a bed", "ann", "a girl goes to sleep"],
        },
      },
      {
        say: "Here is one more. What is it mostly about, in one sentence?",
        passage:
          "Dan can not sleep. He hears a tap, tap, tap! He gets his lamp and looks out. It is just a branch that taps on the glass.",
        expected: {
          kind: "open",
          accept: [
            "a boy who hears a noise",
            "a boy who heard a noise",
            "a boy hears a noise",
            "dan hears a noise",
            "dan hears a tap",
            "dan hears a tapping noise",
            "a boy hears a tapping noise",
            "a boy who hears tapping",
            "a boy who can't sleep because of a noise",
            "dan can't sleep because of a noise",
            "he can't sleep because of a noise",
            "he can't sleep because of the tapping",
            "a branch keeps dan up",
            "a branch that keeps dan awake",
            "a noise that was just a branch",
            "a noise at night",
            "a scary noise that was just a branch",
            "he heard a noise and it was just a branch",
            "a boy hears a noise and it's a branch",
          ],
          mustInclude:
            "Says that Dan, or a boy, hears a sound, or can't sleep because of a sound, or that the sound was just a branch. Only not sleeping, or only a branch, is close.",
          commonMistakes: ["a branch", "a boy", "a lamp", "a boy goes to bed"],
        },
      },
    ],
    samples: {
      right: [
        "a dog who wants to be a cat",
        "gus thinks he's a cat",
        "it's about this dog and he's trying to act like a cat",
        "um there's a dog named Gus and he he does all the cat stuff cause he wants to be one",
      ],
      wrong: ["it's about a cat", "a dog takes a nap", "he sits on a shelf"],
    },
  },
  {
    id: "vocabulary-1-003",
    skill: "vocabulary",
    level: 1,
    ...tapAsk(
      "The cave was gloomy. I held up my hand, and I could not see it! What does gloomy mean?",
      ["very cold", "*very dark", "very big", "very loud"]
    ),
    otherWay:
      "It was a gloomy day. Black clouds hid the sun, and we had to turn on the lamps. What does gloomy mean?",
    hint: "Why could I not see my own hand?",
    answer: "Gloomy means very dark. A gloomy place has hardly any light.",
    lesson: {
      open: "Gloomy is a good word for a spooky story. Let's go into that cave and look for clues.",
      openAgain:
        "Here is another way. Shut your eyes and step into the story. What is it like in there? Say it in your own words first. Then look for the choice that is the most like yours.",
      steps: [
        {
          ask: tapAsk("At night you turn off every light. What is it like?", [
            "very loud",
            "very wet",
            "*very dark",
          ]),
          hint: "Look all around you. Can you see much?",
          answer: "It is very dark, so you can't see much.",
        },
        {
          ask: tapAsk("What would help you the most in a gloomy cave?", [
            "*a lamp",
            "a spoon",
            "a ball",
          ]),
          hint: "You want to see where you put your feet.",
          answer: "A lamp would help, because then you could see.",
        },
        {
          ask: tapAsk("Which of these is a gloomy place?", [
            "a beach in the sun",
            "*a shed with no lamp",
            "a shop full of lights",
          ]),
          hint: "In which one would you bump into things?",
          answer: "The shed with no lamp is gloomy. Gloomy means very dark.",
        },
      ],
    },
    prove: tapAsk(
      "The duck was swift. He ran past the dog, the bike and the bus! What does swift mean?",
      ["very wet", "very old", "very shy", "*very fast"]
    ),
    checks: [
      tapAsk(
        "The cat was drowsy. Her eyes kept closing, and her head went down, down, down. What does drowsy mean?",
        ["*very sleepy", "very hungry", "very happy", "very clean"]
      ),
      tapAsk(
        "The pup gobbled his lunch. I looked away for one second, and he was licking the empty dish! What does gobbled mean?",
        [
          "dropped it all",
          "gave it away",
          "*ate it very fast",
          "hid it in a hole",
        ]
      ),
      tapAsk(
        "The path was crooked. It went this way, then that way, and then this way again! What does crooked mean?",
        ["very short", "*not straight", "full of mud", "not very wide"]
      ),
    ],
  },
  {
    id: "vocabulary-1-004",
    skill: "vocabulary",
    level: 1,
    ...tapAsk(
      "Put rain and coat together, and you get raincoat. What is a raincoat?",
      [
        "a coat made of rain",
        "a day with no rain",
        "rain that is cold",
        "*a coat for wet days",
      ]
    ),
    otherWay: "You put on your raincoat and go out. What did you put on?",
    hint: "The last bit tells you what it is. The first bit tells you when you need it.",
    answer:
      "It is a coat for wet days. Coat tells you what it is, and rain tells you when to wear it.",
    lesson: {
      open: "Some long words are just two short words holding hands. When you know them both, you can work out the long one.",
      openAgain:
        "Here is another way. Start at the end of the word. That bit tells you what the thing is. Then go back to the start. That bit tells you what kind it is, or what it is for.",
      steps: [
        {
          ask: tapAsk("Which two words can you hear in raincoat?", [
            "*rain and coat",
            "ran and cat",
            "rain and boat",
          ]),
          hint: "Say it slowly, and stop in the middle.",
          answer: "You can hear rain and coat.",
        },
        {
          ask: tapAsk("So what kind of thing is a raincoat?", [
            "a kind of rain",
            "a kind of boat",
            "*a kind of coat",
          ]),
          hint: "It has two sleeves, and you can zip it up.",
          answer: "It is a kind of coat. The last bit tells you what it is.",
        },
        {
          ask: tapAsk(
            "Now think about the first bit, rain. What does it tell you?",
            [
              "how big the coat is",
              "*when to wear the coat",
              "who the coat belongs to",
            ]
          ),
          hint: "Look out of the window. Do you need it today?",
          answer:
            "It tells you when to wear the coat. You need it on a wet day.",
        },
      ],
    },
    prove: tapAsk(
      "Put sand and box together, and you get sandbox. What is a sandbox?",
      [
        "*a box with sand in it",
        "a box made out of sand",
        "sand that looks like a box",
        "sand that is in your shoe",
      ]
    ),
    checks: [
      tapAsk(
        "Put moon and light together, and you get moonlight. What is moonlight?",
        [
          "a lamp on the moon",
          "a moon with no light",
          "*light from the moon",
          "a trip to the moon",
        ]
      ),
      tapAsk(
        "Put fish and bowl together, and you get fishbowl. What is a fishbowl?",
        [
          "a fish like a bowl",
          "*a bowl for a fish",
          "a bowl made of fish",
          "a fish with a bowl",
        ]
      ),
      tapAsk("What kind of thing is a toothbrush?", [
        "a tooth",
        "a comb",
        "a cup",
        "*a brush",
      ]),
    ],
  },
  {
    id: "vocabulary-2-004",
    skill: "vocabulary",
    level: 2,
    ...tapAsk(
      "There are four bowls of soup on the table. Which word tells about the hottest one?",
      ["warm", "cool", "*boiling", "hot"]
    ),
    otherWay:
      "Put the bowls of soup in a row, from the coldest to the hottest. Which word goes at the very end?",
    hint: "One of these soups has bubbles popping up all over it.",
    answer:
      "Boiling is the strongest word. Boiling soup is so hot that it bubbles.",
    lesson: {
      open: "These words are all about the same thing, so they are easy to mix up. Let's put them in a row.",
      openAgain:
        "Here is another way. Think of a ladder. Put the weakest word on the bottom step. Put a stronger one on the step above it. Keep going up. The strongest word is at the top.",
      steps: [
        {
          ask: tapAsk("Which soup do you have to blow on before you eat it?", [
            "cold soup",
            "*hot soup",
            "cool soup",
          ]),
          hint: "You can see steam coming up from it.",
          answer: "You blow on hot soup, so it won't burn your tongue.",
        },
        {
          ask: tapAsk("Which word is even stronger than hot?", [
            "*boiling",
            "warm",
            "chilly",
          ]),
          hint: "Think of a pot on the stove with big bubbles in it.",
          answer:
            "Boiling is stronger. Warm is weaker than hot, and chilly is a bit cold.",
        },
        {
          ask: tapAsk(
            "Words for dirty can be weak or strong, too. Which one is the strongest?",
            ["dusty", "clean", "*filthy"]
          ),
          hint: "Think of a pig who had a roll in the mud.",
          answer:
            "Filthy is the strongest. Dusty is just a little dirty, and filthy is dirty all over.",
        },
      ],
    },
    prove: tapAsk(
      "Four friends made a cake. Which word tells about the best cake of all?",
      ["okay", "*amazing", "good", "fine"]
    ),
    checks: [
      tapAsk(
        "A dog hears a loud bang. Which word tells you that he is the most scared?",
        ["*terrified", "nervous", "calm", "brave"]
      ),
      tapAsk(
        "Four bugs sit on a leaf. Which word tells about the smallest bug of all?",
        ["small", "big", "long", "*tiny"]
      ),
      tapAsk(
        "A goat ate Gran's best hat. Which word tells you that Gran is the most mad?",
        ["calm", "cross", "*furious", "okay"]
      ),
    ],
  },
  {
    id: "vocabulary-2-005",
    skill: "vocabulary",
    level: 2,
    say: "Here are a duck, an owl, a bee and a hen. Three of them are the same kind of animal. Which one doesn't belong, and why?",
    otherWay:
      "A book has a page with a duck, an owl, a bee and a hen on it. One of them is on the wrong page. Which one, and why?",
    expected: {
      kind: "open",
      accept: [
        "the bee because it's a bug",
        "the bee because it's not a bird",
        "the bee because it is not a bird",
        "the bee because it's an insect",
        "the bee because the others are birds",
        "the bee because the rest are birds",
        "the bee because they're all birds",
        "the bee because it doesn't have feathers",
        "the bee because it has no feathers",
        "the bee because it doesn't have a beak",
        "the bee it's a bug",
        "the bee it's not a bird",
        "the bee is a bug",
        "the bee is an insect",
        "the bee is not a bird",
        "the bee isn't a bird",
        "a bee is a bug",
        "a bee is not a bird",
        "a bee isn't a bird",
      ],
      mustInclude:
        "Says the bee, and a reason about what kind of animal it is: a bug and not a bird, or no feathers or beak, or six legs. The bee with no reason, or because it is small or stings, is close. Another animal with a true reason is close.",
      commonMistakes: [
        "the duck because it swims",
        "the owl because it's up at night",
        "the hen because it can't fly",
        "they all belong",
      ],
    },
    hint: "Look at what they have all over them. Three of them match.",
    answer:
      "The bee doesn't belong. The duck, the owl and the hen are birds, but a bee is a bug.",
    lesson: {
      open: "They all have wings, so this one is tricky. Let's look at what else they have.",
      openAgain:
        "Here is another way. Find one name that fits three of them, such as pets, or toys, or food. Then look at the one that is left over. It is the odd one out, and the name is your reason.",
      steps: [
        {
          ask: tapAsk("What does a duck have all over it?", [
            "soft fur",
            "a hard shell",
            "*feathers",
          ]),
          hint: "A pillow can be full of them.",
          answer: "A duck has feathers. An owl and a hen do, too.",
        },
        {
          ask: tapAsk(
            "Ducks, owls and hens all have feathers and a beak. What do we call animals like that?",
            ["bugs", "*birds", "pets"]
          ),
          hint: "They lay their eggs in a nest.",
          answer: "They are all birds.",
        },
        {
          ask: {
            say: "How can you tell that a bee isn't one of them?",
            expected: {
              kind: "open",
              accept: [
                "it has no feathers",
                "it doesn't have feathers",
                "no feathers",
                "it doesn't have any feathers",
                "bees don't have feathers",
                "it has no beak",
                "it doesn't have a beak",
                "it's a bug",
                "because it's a bug",
                "a bee is a bug",
                "it's an insect",
                "it has six legs",
                "it has more legs",
                "it has a stinger",
                "it has stripes and no feathers",
              ],
              mustInclude:
                "Says something true that a bee has and a bird doesn't, or a bird has and a bee doesn't, or that it is a bug.",
              commonMistakes: ["it flies", "it has wings", "it is yellow"],
            },
          },
          hint: "Think of what a hen has. Can you find it on a bee?",
          answer:
            "A bee has six legs, and it has no beak and no feathers. It is a bug!",
        },
      ],
    },
    checks: [
      {
        say: "Here are a sock, a hat, a spoon and a mitten. Three of them go together. Which one doesn't belong, and why?",
        expected: {
          kind: "open",
          accept: [
            "the spoon because you don't wear it",
            "the spoon because you can't wear it",
            "the spoon because you eat with it",
            "the spoon because you use it to eat",
            "the spoon because it's for eating",
            "the spoon because it's not clothes",
            "the spoon because the others are clothes",
            "the spoon because you wear the others",
            "the spoon because you wear all the other ones",
            "the spoon you can't wear it",
            "the spoon you don't wear it",
            "the spoon you eat with it",
            "you can't wear a spoon",
            "you don't wear a spoon",
            "a spoon is for eating",
            "the spoon is for eating",
            "the spoon is not clothes",
          ],
          mustInclude:
            "Says the spoon, and that you can't wear it, it isn't clothes, it is for eating, or it is hard and the others are soft. The spoon with no reason is close.",
          commonMistakes: [
            "the hat because it goes on your head",
            "the mitten because it's for snow",
            "the sock because it's stinky",
          ],
        },
      },
      {
        say: "Here are a truck, a bed, a bike and a bus. Three of them go together. Which one is the odd one out, and why?",
        expected: {
          kind: "open",
          accept: [
            "the bed because you can't ride it",
            "the bed because you don't ride it",
            "the bed because you can't drive it",
            "the bed because you sleep in it",
            "the bed because you sleep on it",
            "the bed because it's for sleeping",
            "the bed because it doesn't have wheels",
            "the bed because it has no wheels",
            "the bed because it doesn't go",
            "the bed because it doesn't move",
            "the bed because it can't go anywhere",
            "the bed because the others have wheels",
            "the bed you sleep in it",
            "the bed you can't ride it",
            "the bed doesn't have wheels",
            "a bed doesn't have wheels",
            "a bed has no wheels",
            "you can't ride a bed",
            "you can't drive a bed",
            "you sleep in a bed",
          ],
          mustInclude:
            "Says the bed, and that you can't ride it, it has no wheels, it doesn't go places, it stays in the house, or it is for sleeping. The bed with no reason is close.",
          commonMistakes: [
            "the bike because it has two wheels",
            "the bus because it's the biggest",
            "the truck because it's loud",
          ],
        },
      },
    ],
    samples: {
      right: [
        "the bee cause it's a bug",
        "the bee because all the other ones are birds",
        "the bee it doesn't have feathers",
        "um the bee because a duck and a owl and a hen are birds and and a bee is like an insect",
      ],
      wrong: [
        "the duck cause he goes in the water",
        "the hen because it can't fly",
        "they all have wings",
      ],
    },
  },
  {
    id: "inference-1-004",
    skill: "inference",
    level: 1,
    ...tapAsk("How does Yak feel?", ["*scared", "sleepy", "mad", "proud"], {
      passage:
        "Yak has to sing to all his pals. His legs shake. He looks down at his feet. Then he says, Can I go last?",
    }),
    otherWay: "Look at what Yak does and what he says. What is he feeling?",
    hint: "Think of a time when you had to stand up in front of everybody.",
    answer:
      "Yak is scared. His legs shake, he looks down, and he wants to go last. Those are all clues.",
    lesson: {
      open: "The story never tells you how Yak feels, but it shows you. Let's look at what he does.",
      openAgain:
        "Here is another way. Do what they do in the story. Make the same face, and move the same way. Then stop and see how you feel. They feel like that, too.",
      steps: [
        {
          ask: tapAsk(
            "Yak is about to sing, and his legs shake. Why?",
            [
              "He wants to run a race.",
              "*He thinks it may go wrong.",
              "He has a bug on his leg.",
            ],
            {
              passage: "Yak has to sing to all his pals. His legs shake.",
              hearFirst: true,
            }
          ),
          hint: "Everybody is looking at him. What could he be thinking?",
          answer: "He thinks it may go wrong, with all of his pals looking on.",
        },
        {
          ask: tapAsk(
            "Yak looks at his feet. What does he not want to look at?",
            ["his ten toes", "a big snack", "*all his pals"],
            { passage: "He looks down at his feet.", hearFirst: true }
          ),
          hint: "Who is waiting to hear him sing?",
          answer: "He does not want to look at all his pals.",
        },
        {
          ask: tapAsk(
            "Does Yak want to sing right now?",
            ["Yes, he can't wait.", "*No, not at all.", "Yes, he loves it."],
            { passage: "Then he says, Can I go last?", hearFirst: true }
          ),
          hint: "When you can't wait to do something, do you ask to go last?",
          answer: "No, not at all. He hopes that his turn never comes!",
        },
      ],
    },
    prove: tapAsk(
      "Which part tells you that Fox is mad?",
      [
        "Hen wins the game.",
        "Fox plays a game with Hen.",
        "*Fox stamps his feet.",
        "The game has a box.",
      ],
      {
        passage:
          "Fox and Hen play a game. Hen wins. Fox stamps his feet! He kicks the box and goes home.",
      }
    ),
    checks: [
      tapAsk("How does Meg feel?", ["sad", "scared", "mad", "*proud"], {
        passage:
          "Meg made a ship out of sticks. It did not sink! She ran to show Gran. Look, look, I did it! she said.",
      }),
      tapAsk(
        "How does the small duck feel?",
        ["silly", "*sad", "mad", "glad"],
        {
          passage:
            "The big ducks swim off to play. One small duck is left on the bank. He sits down with his back to them. Sniff, sniff.",
        }
      ),
      tapAsk(
        "Which part tells you that the cat was scared?",
        [
          "Dad had a pan.",
          "The cat has a tail.",
          "*The cat hid.",
          "There is a bed.",
        ],
        {
          passage:
            "Bang! The cat ran and hid under the bed. Her tail got big and fat. But it was just Dad, and he had dropped a pan.",
        }
      ),
    ],
  },
  {
    id: "inference-1-005",
    skill: "inference",
    level: 1,
    say: "What do you think will happen next?",
    otherWay: "Turn the page in your head. What do you see now?",
    passage:
      "Ben makes a tall, tall stack of blocks. Up, up, up! Then in runs his cat. She likes to jump on things.",
    expected: {
      kind: "open",
      accept: [
        "the blocks will fall",
        "the blocks will fall down",
        "the blocks fall down",
        "the blocks are going to fall",
        "the blocks are going to fall down",
        "they will fall",
        "they will fall down",
        "they fall down",
        "it will fall down",
        "it will fall",
        "it falls down",
        "it's going to fall down",
        "the cat will jump on the blocks",
        "the cat will jump on it",
        "the cat jumps on the blocks",
        "the cat is going to jump on the blocks",
        "she will jump on the blocks",
        "she'll jump on it",
        "the cat will knock it down",
        "the cat will knock them down",
        "the cat will knock over the blocks",
        "the cat will knock the blocks over",
        "the cat will knock down the blocks",
        "the cat is going to knock it down",
        "the cat knocks it over",
        "the cat will break it",
        "crash",
      ],
      mustInclude:
        "Says the blocks will fall, or that the cat will jump on them, bump them or knock them down, or that Ben will try to stop her. Only saying that the cat will jump is close.",
      commonMistakes: [
        "ben makes a stack",
        "the cat goes to sleep",
        "he makes it taller",
        "the cat eats",
      ],
    },
    hint: "What does this cat like to do? And what is right there in front of her?",
    answer:
      "The cat will jump on the blocks, and they will all fall down. Look out, Ben!",
    lesson: {
      open: "The story stops too soon, so we get to work out the rest. Let's look at the clues.",
      openAgain:
        "Here is another way. Play the story in your head like a movie, and don't stop where the words stop. Let it go on for a bit. What do you see?",
      steps: [
        {
          ask: tapAsk(
            "What is a very tall stack of blocks like?",
            ["hard to tip over", "*easy to tip over", "stuck to the rug"],
            {
              passage: "Ben makes a tall, tall stack of blocks. Up, up, up!",
              hearFirst: true,
            }
          ),
          hint: "Give it a tiny bump. What does it do?",
          answer: "It is easy to tip over. One small bump will do it.",
        },
        {
          ask: tapAsk(
            "What does this cat like to do?",
            ["*jump on things", "sleep on a rug", "sit by the fire"],
            {
              passage: "Then in runs his cat. She likes to jump on things.",
              hearFirst: true,
            }
          ),
          hint: "Listen to the last part.",
          answer: "She likes to jump on things. Oh dear!",
        },
        {
          ask: tapAsk(
            "The cat jumps, and she lands right on the stack. What do you hear?",
            ["a soft purr", "a small sniff", "*a loud crash"]
          ),
          hint: "Think of all those blocks and one hard floor.",
          answer: "You hear a loud crash, and there are blocks all over!",
        },
      ],
    },
    checks: [
      {
        say: "What will happen if Pig does not come back soon?",
        passage:
          "Pig turns on the tap to fill the tub. Then he goes to look for his duck. The tub is full now, but the tap is still on!",
        expected: {
          kind: "open",
          accept: [
            "the water will spill",
            "the water will spill out",
            "the water will come out",
            "the water will go on the floor",
            "the water will go everywhere",
            "the water will go all over",
            "water will go all over the floor",
            "water everywhere",
            "it will spill",
            "it will spill over",
            "it's going to spill",
            "it will overflow",
            "it's going to overflow",
            "the tub will overflow",
            "it will flood",
            "it's going to flood",
            "there will be a flood",
            "the bathroom will flood",
            "the floor will get wet",
            "the floor will be wet",
            "it will make a mess",
          ],
          mustInclude:
            "Says the water will spill over, flood or get the floor wet. Only saying it will be too full is close.",
          commonMistakes: [
            "he takes a bath",
            "the water gets cold",
            "he finds his duck",
          ],
        },
      },
      {
        say: "What do you think the chipmunk will do?",
        passage:
          "Beth has a nut on top of her hat. She sits by a tree. A chipmunk looks down at her. Yum! He loves nuts.",
        expected: {
          kind: "open",
          accept: [
            "take the nut",
            "he will take the nut",
            "he'll take the nut",
            "he's going to take the nut",
            "take it",
            "get the nut",
            "he will get the nut",
            "he's going to get the nut",
            "grab the nut",
            "he will grab the nut",
            "steal the nut",
            "he will steal the nut",
            "he's going to steal the nut",
            "eat the nut",
            "he will eat the nut",
            "he's going to eat the nut",
            "eat it",
            "jump on her hat",
            "he will jump on her hat",
            "jump on her head",
            "he will jump on her head",
            "run down and get it",
          ],
          mustInclude:
            "Says he will get, take or eat the nut, or jump on her hat. Only saying he will come down is close.",
          commonMistakes: [
            "go to sleep",
            "he will run away",
            "he looks at her",
          ],
        },
      },
    ],
    samples: {
      right: [
        "the blocks are gonna fall down",
        "the cat's gonna jump on it",
        "she knocks it all over",
        "um the cat jumps on the on the blocks and then crash and Ben is mad",
      ],
      wrong: [
        "he makes a stack of blocks",
        "the cat has a nap",
        "they eat lunch",
      ],
    },
  },
  {
    id: "inference-2-003",
    skill: "inference",
    level: 2,
    ...tapAsk(
      "Where do you think this is?",
      [
        "at the toy shop",
        "at the cake shop",
        "at the book shop",
        "*at the hair shop",
      ],
      {
        passage:
          "A man puts a cape on me, but I can't fly. I have to sit still. Snip, snip! Bits fall in my lap. Now I can see!",
      }
    ),
    otherWay:
      "You sit still, you have a cape on, and something goes snip. Where are you?",
    hint: "What gets in your eyes when it is too long?",
    answer:
      "This is the hair shop. The snip is the sound of the scissors, and the cape keeps the bits of hair off you.",
    lesson: {
      open: "This one is a bit like a riddle, because it never says the place. Let's look at the clues.",
      openAgain:
        "Here is another way. Try out the places, one by one. Would you hear that sound there? Would you see those things there? Only one place fits all of the clues.",
      steps: [
        {
          ask: tapAsk(
            "What makes that sound?",
            ["a drum", "*scissors", "a spoon"],
            { passage: "Snip, snip!", hearFirst: true }
          ),
          hint: "You use them to cut paper.",
          answer: "Scissors do. So somebody is cutting something.",
        },
        {
          ask: tapAsk(
            "Bits fall down, and then the kid can see. What was in the way?",
            ["a big hat", "some sand", "*long hair"],
            {
              passage: "Bits fall in my lap. Now I can see!",
              hearFirst: true,
            }
          ),
          hint: "It grows and grows, and it can hang in your eyes.",
          answer: "Long hair was in the way, and now it is short.",
        },
        {
          ask: tapAsk(
            "So what is the cape for?",
            [
              "*to keep the hair off",
              "to help the kid fly up",
              "to play a king in a play",
            ],
            {
              passage: "A man puts a cape on me, but I can't fly.",
              hearFirst: true,
            }
          ),
          hint: "What is falling down all over the place?",
          answer:
            "It is to keep the hair off. So this must be a place where people cut hair.",
        },
      ],
    },
    prove: tapAsk(
      "Where do you think this kid is?",
      ["at the zoo", "at the pool", "*at an ice rink", "at a snack shop"],
      {
        passage:
          "I put on my skates and hold on to the wall. A small kid zips past me. I let go. Bump! Brrr, now I am cold and wet.",
      }
    ),
    checks: [
      tapAsk(
        "Where do you think Rex the dog is?",
        ["at the park", "*at the vet", "at the beach", "at the farm"],
        {
          passage:
            "Rex hides under my chair. A sad cat sits in a box next to us. Then a man picks up Rex and looks at his bad leg.",
        }
      ),
      tapAsk(
        "Where do you think they are?",
        ["*at the movies", "on a big ship", "in the woods", "in a cold cave"],
        {
          passage:
            "We sit in a row in the dark. Crunch, crunch! A huge robot runs right at us. But we just sit there and eat.",
        }
      ),
      tapAsk(
        "Where do you think this is?",
        [
          "on a fast train",
          "on a big slide",
          "in a row boat",
          "*in an elevator",
        ],
        {
          passage:
            "The doors shut. I push the ten. Up, up, up we go! Ding! The doors slide back, and we get off at the top.",
        }
      ),
    ],
  },
  {
    id: "inference-2-004",
    skill: "inference",
    level: 2,
    say: "What do you think Max is going to do?",
    otherWay: "Max has a secret plan. What do you think it is?",
    passage:
      "Max gets a box, some tape and a big red bow. He runs to his room and shuts the door. Do not come in, Gran! he yells.",
    expected: {
      kind: "open",
      accept: [
        "wrap a present",
        "wrap a gift",
        "wrap a present for gran",
        "wrap a present for his gran",
        "wrap a gift for gran",
        "wrap up a present",
        "wrap up a present for gran",
        "wrap a present for his grandma",
        "he's going to wrap a present",
        "he is going to wrap a present",
        "he's going to wrap a gift",
        "he's wrapping a present",
        "he's wrapping a present for gran",
        "make a present",
        "make a present for gran",
        "he's going to make a present",
        "he's making a present",
        "he's making a present for gran",
        "make a gift for gran",
        "give gran a present",
        "give her a present",
        "he's going to give gran a present",
        "get a present ready",
        "make a surprise for gran",
        "surprise gran",
        "he's going to surprise gran",
      ],
      mustInclude:
        "Says he will wrap, make or give a present, or make a surprise for Gran. Only saying he will make something, or put something in the box, is close.",
      commonMistakes: [
        "shut the door",
        "go to bed",
        "he is mad at gran",
        "hide in the box",
      ],
    },
    hint: "When do you see a box with a big bow on it?",
    answer:
      "He is going to wrap a present for Gran. The bow is a clue, and so is the shut door. It has to be a surprise!",
    lesson: {
      open: "Max won't tell us his plan, so we have to work it out. Let's look at what he has and what he says.",
      openAgain:
        "Here is another way. Look at each thing somebody has, and think of what it is for. Then find one job that needs all of those things. That job is the plan.",
      steps: [
        {
          ask: tapAsk(
            "What might you put a big red bow on?",
            ["*a present", "a sandwich", "a wet sock"],
            {
              passage: "Max gets a box, some tape and a big red bow.",
              hearFirst: true,
            }
          ),
          hint: "You might get one on your birthday.",
          answer: "You might put it on a present, and put tape on it, too.",
        },
        {
          ask: tapAsk(
            "Why does Max shut the door?",
            [
              "He is going to sleep.",
              "*He has a secret.",
              "He is cold in there.",
            ],
            {
              passage:
                "He runs to his room and shuts the door. Do not come in, Gran! he yells.",
              hearFirst: true,
            }
          ),
          hint: "There is something in there that nobody should see yet.",
          answer: "He has a secret, and he doesn't want it to get out.",
        },
        {
          ask: {
            say: "Who do you think the big red bow is for, and how can you tell?",
            passage: "Do not come in, Gran! he yells.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "it's for gran",
                "for gran",
                "gran",
                "for his gran",
                "his grandma",
                "for grandma",
                "it's for his grandma",
                "gran because she can't come in",
                "gran because he won't let her in",
                "gran because he said don't come in",
                "gran because it's a surprise",
                "for gran because he doesn't want her to see",
                "it's for gran because she can't look",
              ],
              mustInclude:
                "Says it is for Gran. A reason is nice, but it isn't needed.",
              commonMistakes: ["max", "for him", "for the dog"],
            },
          },
          hint: "Who is the one person he won't let in?",
          answer:
            "It is for Gran. She can't come in, because it would spoil the surprise.",
        },
      ],
    },
    checks: [
      {
        say: "What do you think Liz is going to do in there?",
        passage:
          "Liz gets six books and a lamp. She hangs a sheet on two chairs to make a tent. Then she gets in and picks up the top book.",
        expected: {
          kind: "open",
          accept: [
            "read",
            "read a book",
            "read books",
            "read her books",
            "read the books",
            "read the top book",
            "read all the books",
            "she's going to read",
            "she is going to read",
            "she's going to read a book",
            "she's going to read her books",
            "she will read",
            "she will read a book",
            "read in her tent",
            "read in the tent",
            "look at books",
            "look at her books",
          ],
          mustInclude:
            "Says read or look at her books. Only saying play or camp in the tent is close.",
          commonMistakes: [
            "go to sleep",
            "make a tent",
            "sit on a chair",
            "eat a snack",
          ],
        },
      },
      {
        say: "What do you think the cat is going to do?",
        passage:
          "The cat sits by the fish tank. She licks her lips. She looks back to see if I am there. Then she puts one paw on the lid.",
        expected: {
          kind: "open",
          accept: [
            "get the fish",
            "get a fish",
            "catch the fish",
            "catch a fish",
            "eat the fish",
            "eat a fish",
            "grab the fish",
            "grab a fish",
            "take the fish",
            "steal the fish",
            "she's going to get the fish",
            "she's going to eat the fish",
            "she's going to catch the fish",
            "she's going to try to get the fish",
            "she wants to eat the fish",
            "try to get the fish",
            "try to eat the fish",
            "open the lid",
            "take off the lid",
            "take the lid off",
            "open the tank",
            "put her paw in the tank",
          ],
          mustInclude:
            "Says she will get, catch or eat a fish, or open the lid. Only saying she will look at the fish is close.",
          commonMistakes: [
            "go to sleep",
            "have a swim",
            "drink the water",
            "look at me",
          ],
        },
      },
    ],
    samples: {
      right: [
        "wrap a present",
        "he's gonna make a surprise for his gran",
        "he's making a present and she can't see it",
        "um he has the bow and the tape so he's gonna he's gonna wrap a present for his grandma",
      ],
      wrong: ["he's going to bed", "he's mad at gran", "he will open the door"],
    },
  },
  {
    id: "read-aloud-1-002",
    skill: "read-aloud",
    level: 1,
    say: "This little story is about some fish on a trip. Can you read it out loud to me?",
    otherWay:
      "Pretend all of your toys want to hear this one. Read it out loud to them.",
    passage:
      "Ten fish got on a big ship. The ship sank! The fish did not get mad.",
    expected: { kind: "readAloud" },
    hint: "Go one word at a time. When you see S and H side by side, they make one sound, like in shell.",
    answer:
      "It says, ten fish got on a big ship. The ship sank! The fish did not get mad.",
    lesson: {
      open: "That's fine. Let's share it. I'll read a bit first, and then you read the same bit.",
      openAgain:
        "Here is another way. Put your finger under a word and say each sound. Then say the sounds again, a bit closer together. Do it one more time, and you will hear the word.",
      steps: [
        {
          ask: {
            say: "Listen to how it starts. Then read it back to me.",
            passage: "Ten fish got on a big ship.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "Two of the words have S and H in them. One has it at the end, and one at the start.",
          answer: "It says, ten fish got on a big ship.",
        },
        {
          ask: {
            say: "Oh dear. Listen to what happens. Then read it back.",
            passage: "The ship sank!",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word rhymes with bank and tank.",
          answer: "It says, the ship sank!",
        },
        {
          ask: {
            say: "This is the funny part. Listen, then read it back.",
            passage: "The fish did not get mad.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word rhymes with sad and dad.",
          answer: "It says, the fish did not get mad. Fish don't mind a swim!",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new one, all yours. Read it out loud.",
        passage: "A bug is in a jug. The jug is in a tub. Rub a dub, bug!",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new one. Read it out loud.",
        passage: "The king had a nap on a log. Then the log got up and ran!",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "Ten fish got on a big ship. The ship sank! The fish did not get mad.",
        "ten fish got on a big ship the ship sank the fish did not get mad",
        "ten fish got on the big ship the ship sank the fish did not get mad",
        "ten f fish got on a a big ship the ship um sank the fish did not get mad",
      ],
      wrong: [
        "the fish are on a boat and it goes down",
        "ten fish swim and they are happy",
        "ten dogs got in a big van",
      ],
    },
  },
  {
    id: "read-aloud-1-003",
    skill: "read-aloud",
    level: 1,
    say: "Here is a story about a very big pet. Can you read it out loud to me?",
    otherWay:
      "Somebody in the next room wants to hear this, too. Read it out loud, nice and clear.",
    passage:
      "My pet yak is big. He sat on my bed. Crack! Now we nap on the rug.",
    expected: { kind: "readAloud" },
    hint: "The words are all short. Point to one, say its sounds, and then slide them together.",
    answer:
      "It says, my pet yak is big. He sat on my bed. Crack! Now we nap on the rug.",
    lesson: {
      open: "No problem. We can read it as a team. I'll go first, and then you read the same bit.",
      openAgain:
        "Here is another way. Look for the little words you know, such as my and is and on. Read those first. Now there are just a few new ones to sound out.",
      steps: [
        {
          ask: {
            say: "Listen to who this is about. Then read it back to me.",
            passage: "My pet yak is big.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The third word is an animal. It rhymes with back, and it starts like yes.",
          answer: "It says, my pet yak is big.",
        },
        {
          ask: {
            say: "Now listen to what he did. Then read it back.",
            passage: "He sat on my bed. Crack!",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word starts with C and R. Say the two sounds close together.",
          answer: "It says, he sat on my bed. Crack!",
        },
        {
          ask: {
            say: "So where do they sleep? Listen, then read it back.",
            passage: "Now we nap on the rug.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word rhymes with bug and hug.",
          answer: "It says, now we nap on the rug.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, all yours. Read it out loud.",
        passage:
          "Sam has a red wig. The wig has legs! It is not a wig. It is a cat.",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "The pig dug a pit. He fell in it. Then his pals fell in, too!",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "My pet yak is big. He sat on my bed. Crack! Now we nap on the rug.",
        "my pet yak is big he sat on my bed crack now we nap on the rug",
        "my pet yak is big he sat on the bed crack now we nap on the rug",
        "my pet y yak is big he he sat on my bed um crack now we nap on on the rug",
      ],
      wrong: [
        "there is a yak and he broke the bed",
        "my pet cat is red he ran to me",
        "my dog can sit he likes his bed and we go to sleep",
      ],
    },
  },
  {
    id: "read-aloud-2-003",
    skill: "read-aloud",
    level: 2,
    say: "This one is about a gift from Gran. Can you read it out loud to me?",
    otherWay:
      "You are the voice of this story, and I am all ears. Read it out loud.",
    passage:
      "Gran gave the snake a nice bike. He gave it back. He has no legs!",
    expected: { kind: "readAloud" },
    hint: "Look for an E at the end of a word. You don't hear it, but it makes the A or the I say its own name.",
    answer:
      "It says, Gran gave the snake a nice bike. He gave it back. He has no legs!",
    lesson: {
      open: "There are some sneaky words in this one, so let's take turns. I'll read a bit, and then you read the same bit.",
      openAgain:
        "Here is another way. Look at the end of each word before you start it. Is there an E there? Then get ready to say the letter name in the middle, not the short sound.",
      steps: [
        {
          ask: {
            say: "Listen to how it starts. Then read it back to me.",
            passage: "Gran gave the snake a nice bike.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "Lots of these words end with a sneaky E. The last word is something you ride.",
          answer: "It says, Gran gave the snake a nice bike.",
        },
        {
          ask: {
            say: "Now listen to what he did next. Then read it back.",
            passage: "He gave it back.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "There are four words. The last one rhymes with sack and pack.",
          answer: "It says, he gave it back.",
        },
        {
          ask: {
            say: "Here is why. Listen, then read it back.",
            passage: "He has no legs!",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word rhymes with eggs.",
          answer: "It says, he has no legs! It is hard to ride like that.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, all yours. Read it out loud.",
        passage:
          "A whale came up to chat with me. I said hi. He got me all wet!",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "I made a cake as big as a truck. Then the cake drove off with my dog!",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "Gran gave the snake a nice bike. He gave it back. He has no legs!",
        "gran gave the snake a nice bike he gave it back he has no legs",
        "gran gave a snake a nice bike he gave it back he has no legs",
        "gran g gave the snake a a nice bike um he gave it back he has no no legs",
      ],
      wrong: [
        "there's a snake and he got a bike for his birthday",
        "gran has a snake and it is on a bike",
        "the snack is nice and he ate it",
      ],
    },
  },
];

export const STORIES_GRADE_1_PAGES: Record<string, Page> = {
  "key-details-1-004": {
    about: "where the duck was hiding",
    page: "The duck hid in a bag and ate the lunch.",
    doodle: "drop",
  },
  "key-details-1-005": {
    about: "why a frog shuts his eyes to eat",
    page: "A frog's eyes help push his food down.",
    doodle: "bug",
  },
  "key-details-2-003": {
    about: "what a chick does to get out of its egg",
    page: "A chick pecks a hole, takes a nap, and then gets out.",
    doodle: "egg",
  },
  "key-details-2-004": {
    about: "who ended up with the cake",
    page: "The chimp gave a cake away, and it came back to him.",
    doodle: "cake",
  },
  "main-idea-1-003": {
    about: "what the story with all the hats was about",
    page: "A cook, a king and a cat can all have a hat.",
    doodle: "star",
  },
  "main-idea-1-004": {
    about: "how to pick a good name for a story",
    page: "A good name for a story fits every part of it.",
    doodle: "bang",
  },
  "main-idea-2-003": {
    about: "what animals do with their tails",
    page: "A fox can use his tail as a blanket.",
    doodle: "paw",
  },
  "main-idea-2-004": {
    about: "what the story of Gus was mostly about",
    page: "Gus is a dog who wants to be a cat.",
    doodle: "bone",
  },
  "vocabulary-1-003": {
    about: "what gloomy means",
    page: "Gloomy means very dark, like a cave.",
    doodle: "bat",
  },
  "vocabulary-1-004": {
    about: "how two short words make a long one",
    page: "A raincoat is a coat for wet days.",
    doodle: "drop",
  },
  "vocabulary-2-004": {
    about: "which words are the strongest",
    page: "Boiling is a stronger word than hot.",
    doodle: "sun",
  },
  "vocabulary-2-005": {
    about: "which animal is the odd one out",
    page: "A bee has wings, but it is a bug, not a bird.",
    doodle: "bee",
  },
  "inference-1-004": {
    about: "how to tell what Yak was feeling",
    page: "Shaky legs can mean that somebody is scared.",
    doodle: "star",
  },
  "inference-1-005": {
    about: "what comes next when a cat meets a stack of blocks",
    page: "A jumpy cat can knock down a tall stack of blocks.",
    doodle: "blocks",
  },
  "inference-2-003": {
    about: "where you wear a cape but can't fly",
    page: "At the hair shop, a cape keeps the hair off you.",
    doodle: "house",
  },
  "inference-2-004": {
    about: "what Max was up to in his room",
    page: "Tape, a box and a bow mean that a present is coming.",
    doodle: "cake",
  },
  "read-aloud-1-002": {
    about: "reading the story of the fish on a ship",
    page: "When the ship sank, the fish did not mind.",
    doodle: "fish",
  },
  "read-aloud-1-003": {
    about: "reading the story of the big pet yak",
    page: "A yak is too big to sit on a bed.",
    doodle: "bed",
  },
  "read-aloud-2-003": {
    about: "reading the story of the snake and the bike",
    page: "A snake can't ride a bike, because it has no legs.",
    doodle: "letter",
  },
};

export const STORIES_GRADE_1_MUDDLES: Muddle[] = [
  {
    questionId: "key-details-1-005",
    claim:
      "I looked out, and my friend's coat was all wet. It was raining, too. So I think the wet coat made it rain.",
    isRight: false,
    then: {
      say: "Why was the coat wet, then?",
      expected: {
        kind: "open",
        accept: [
          "because it was raining",
          "because it's raining",
          "it was raining",
          "it's raining",
          "because of the rain",
          "the rain",
          "the rain made it wet",
          "the rain got it wet",
          "it got rained on",
          "the rain got on it",
          "they were out in the rain",
        ],
        mustInclude: "Says the rain made it wet.",
        commonMistakes: ["it was dirty", "it made the rain", "it was new"],
      },
    },
    oh: "Oh! The rain came first. I had it the wrong way around.",
    look: "The rain made the coat wet.",
  },
  {
    questionId: "key-details-2-003",
    claim:
      "I know how to get dressed. First you put on your shoes. Then you put on your socks.",
    isRight: false,
    then: {
      say: "What did I get wrong?",
      expected: {
        kind: "open",
        accept: [
          "socks go first",
          "the socks go first",
          "socks go on first",
          "your socks go on first",
          "you put your socks on first",
          "you put on your socks first",
          "put your socks on first",
          "first you put on your socks",
          "first socks then shoes",
          "socks then shoes",
          "socks and then shoes",
          "shoes go on last",
          "shoes go after socks",
          "it's the wrong order",
          "you did it backwards",
        ],
        mustInclude:
          "Says socks go on first, or shoes after, or that the order is the wrong way around.",
        commonMistakes: [
          "shoes go first",
          "you need a hat",
          "you don't have feet",
        ],
      },
    },
    oh: "Oh! Socks first. No wonder they would not fit.",
    look: "First you put on your socks, and then your shoes.",
  },
  {
    questionId: "main-idea-1-004",
    claim:
      "I read about a whale who learns to sing. In one part, she eats a snack. So I named the story The Snack.",
    isRight: false,
    then: {
      say: "What would be a good name for it, then?",
      expected: {
        kind: "open",
        accept: [
          "the singing whale",
          "singing whale",
          "the whale who sings",
          "the whale who learns to sing",
          "the whale that sings",
          "the whale sings",
          "a whale who sings",
          "whale sings",
          "whale learns to sing",
          "the whale learns to sing",
          "the whale's song",
          "the whale song",
          "a whale sings a song",
          "the whale who can sing",
        ],
        mustInclude:
          "Any name about a whale who sings. Only the whale, or only singing, is close.",
        commonMistakes: ["the snack", "the whale's lunch", "the fish"],
      },
    },
    oh: "Oh! The singing is the big part. The snack was just a bit.",
    look: "The Singing Whale is a good name, because it fits the whole story.",
  },
  {
    questionId: "vocabulary-1-004",
    claim:
      "I can hear butter in butterfly, and I can hear fly. So a butterfly is a fly made of butter.",
    isRight: false,
    then: {
      say: "What is a butterfly, then?",
      expected: {
        kind: "open",
        accept: [
          "a bug with wings",
          "a bug with pretty wings",
          "a bug with big wings",
          "a bug that flies",
          "a bug",
          "it's a bug",
          "an insect",
          "it's an insect",
          "an insect with wings",
          "an insect that flies",
          "an animal with wings",
          "an animal that flies",
          "it used to be a caterpillar",
          "it was a caterpillar",
          "a caterpillar that grew wings",
          "a caterpillar that turned into a butterfly",
        ],
        mustInclude:
          "Says a bug or insect, or an animal with wings, or that it was a caterpillar.",
        commonMistakes: ["a fly", "butter", "a bird", "a flower"],
      },
    },
    oh: "Oh! A bug with big, pretty wings, and no butter at all.",
    look: "A butterfly is a bug with wings. The two words can't always tell you.",
  },
  {
    questionId: "vocabulary-2-005",
    claim:
      "A bat has two wings, and it can fly. An owl has two wings, and it can fly. So a bat is a bird, too.",
    isRight: false,
    then: {
      say: "How can you tell that a bat isn't a bird?",
      expected: {
        kind: "open",
        accept: [
          "it has fur",
          "it has fur not feathers",
          "it's furry",
          "bats have fur",
          "it doesn't have feathers",
          "it has no feathers",
          "bats don't have feathers",
          "it doesn't have a beak",
          "it has no beak",
          "it has teeth",

          "it doesn't lay eggs",
          "bats don't lay eggs",
          "it's a mammal",
          "bats are mammals",
        ],
        mustInclude:
          "Says something true that a bat has and a bird doesn't, or a bird has and a bat doesn't, such as fur, teeth, no feathers, no beak or no eggs, or that it is a mammal.",
        commonMistakes: ["it can fly", "it has wings", "it is black"],
      },
    },
    oh: "Oh! It has fur, and not one feather. Wings are not enough.",
    look: "A bat can fly, but it has fur and no feathers, so it isn't a bird.",
  },
  {
    questionId: "inference-1-005",
    claim:
      "The sky is black, and I can hear thunder. The wind is blowing hard. I think rain will come next.",
    isRight: true,
    then: {
      say: "What do you think will come next?",
      expected: {
        kind: "open",
        accept: [
          "rain",
          "the rain",
          "it will rain",
          "it's going to rain",
          "it is going to rain",
          "a storm",
          "a big storm",
          "a thunderstorm",
          "lightning",
          "it will storm",
          "there will be a storm",
        ],
        mustInclude: "Says rain, a storm or lightning.",
        commonMistakes: ["the sun", "it will be hot", "nothing"],
      },
    },
    oh: "Oh, good! Rain or a storm. We think the same.",
    look: "A black sky, wind and thunder are clues that rain may come.",
  },
];
