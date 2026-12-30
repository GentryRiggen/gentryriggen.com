import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

const READING: Question[] = [
  {
    id: "key-details-1-003",
    skill: "key-details",
    level: 1,
    say: "Why does the crab want the can?",
    otherWay: "What does this crab need a can for?",
    passage:
      "Nip is a crab with no shell. He is not safe! He sees a tin can on the sand. He gets in, and it fits.",
    expected: {
      kind: "open",
      accept: [
        "he has no shell",
        "because he has no shell",
        "he doesn't have a shell",
        "because he doesn't have a shell",
        "he didn't have a shell",
        "he needs a shell",
        "for a shell",
        "to be his shell",
        "to use as a shell",
        "it's his shell",
        "it's his new shell",
        "to be safe",
        "to keep safe",
        "to keep him safe",
        "so he is safe",
        "he's not safe",
        "because he is not safe",
        "to hide",
        "to hide in",
        "to live in",
        "for a house",
        "for a home",
        "it's his house",
      ],
      mustInclude:
        "Says he has no shell, or that the can keeps him safe or gives him a place to hide or live. Only saying that it fits is close.",
      commonMistakes: [
        "it fits",
        "he likes cans",
        "he is hungry",
        "to play in it",
        "it was on the sand",
      ],
    },
    hint: "Read the start again. What is this crab missing?",
    answer:
      "He has no shell to keep him safe, so he uses the can as a shell. Some real crabs do this, too!",
    lesson: {
      open: "That is a funny thing to do with a can. Let's find out what this crab is up to. I'll read it to you.",
      openAgain:
        "Here is another way. When you want to know why, look for a problem first. What is wrong in the story? Then look at what somebody does to fix it.",
      steps: [
        {
          ask: {
            say: "Most crabs have something hard on the outside. What is this crab missing?",
            passage: "Nip is a crab with no shell. He is not safe!",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "a shell",
                "shell",
                "his shell",
                "the shell",
                "no shell",
                "he has no shell",
                "he doesn't have a shell",
              ],
              mustInclude: "Says a shell.",
              commonMistakes: ["his legs", "a can", "his mom"],
            },
          },
          hint: "Snails and turtles have one on their backs.",
          answer: "He is missing his shell.",
        },
        {
          ask: {
            say: "A shell is very hard. How does that help a crab?",
            expected: {
              kind: "open",
              accept: [
                "it keeps him safe",
                "it keeps it safe",
                "keeps him safe",
                "it keeps the crab safe",
                "to keep safe",
                "to be safe",
                "so it's safe",
                "it protects him",
                "it protects it",
                "it protects the crab",
                "so nothing can eat him",
                "so nothing eats it",
                "so fish can't eat it",
                "so it doesn't get hurt",
                "so he doesn't get hurt",
                "nothing can bite it",
                "it can hide",
                "he can hide in it",
                "it can hide in it",
                "it's like armor",
              ],
              mustInclude:
                "Says it keeps the crab safe from being hurt or eaten, or gives it a place to hide.",
              commonMistakes: [
                "it helps him swim",
                "it looks nice",
                "it makes him fast",
              ],
            },
          },
          hint: "Think of a hungry bird. What would it do to a crab that is soft all over?",
          answer: "It keeps the crab safe. A hungry bird can't get at him.",
        },
        {
          ask: {
            say: "This crab has no shell, and then he finds a can. What can he use it for?",
            passage: "He sees a tin can on the sand. He gets in, and it fits.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "a shell",
                "a new shell",
                "his shell",
                "for a shell",
                "as a shell",

                "to be his shell",
                "a house",
                "his house",
                "a home",
                "his home",
                "to hide",
                "to hide in",
                "to live in",
                "to be safe",
                "to keep safe",
                "to keep him safe",
              ],
              mustInclude:
                "Says as a shell or a home, or as a place to hide or be safe.",
              commonMistakes: ["to eat", "to put stuff in", "to play with"],
            },
          },
          hint: "The can is hard on the outside, and he can fit inside. What is that like?",
          answer:
            "He can use it as a shell. He needs something hard around him to be safe.",
        },
      ],
    },
    checks: [
      {
        say: "Why does the duck run to the pond?",
        passage:
          "A duck sits in the sun. He is so hot! He runs to the pond and jumps in. Now he feels good.",
        expected: {
          kind: "open",
          accept: [
            "he is hot",
            "he's hot",
            "because he's hot",
            "because he is hot",
            "he was hot",
            "because he was hot",
            "he is so hot",
            "he was so hot",
            "he's too hot",
            "it's hot",
            "to cool off",
            "to cool down",
            "to get cool",
            "so he can cool off",
            "so he can cool down",
            "he wants to cool off",
          ],
          mustInclude:
            "Says he is hot, or wants to cool off. Only saying to swim or jump in is close.",
          commonMistakes: [
            "to eat",
            "to see a fish",
            "he feels good",
            "to jump in",
          ],
        },
      },
      {
        say: "Why does the bug go in the crack?",
        passage:
          "A bug sits on a log. A big bird lands on the log! The bug hides in a crack. The bird can not get him.",
        expected: {
          kind: "open",
          accept: [
            "the bird",
            "because of the bird",
            "a bird came",
            "there's a bird",
            "to hide",
            "to hide from the bird",
            "he's hiding from the bird",
            "so the bird can't get him",
            "so the bird won't get him",
            "so the bird doesn't get him",
            "so the bird doesn't eat him",
            "so the bird won't eat him",
            "so the bird can't eat him",
            "the bird wants to eat him",
            "he's scared of the bird",
            "to be safe",
          ],
          mustInclude: "Says it is because of the bird, or to hide or be safe.",
          commonMistakes: ["he is sleepy", "he likes the crack", "the log"],
        },
      },
    ],
    samples: {
      right: [
        "he has no shell",
        "so he can be safe",
        "cause he needs a new shell to go in",
        "um because he doesn't got a shell and and something could eat him",
      ],
      wrong: ["because it fit", "he wants to eat it", "he likes the sand"],
    },
  },
  {
    id: "key-details-2-002",
    skill: "key-details",
    level: 2,
    ...tapAsk(
      "Who keeps the eggs safe?",
      ["the mom", "a crab", "*the dad", "nobody"],
      {
        passage:
          "Mom seahorse puts her eggs in a pouch. The pouch is on Dad! He keeps the eggs safe. Then tiny seahorses swim out.",
      }
    ),
    otherWay: "The eggs stay in a pouch until they hatch. Whose pouch is it?",
    hint: "Find the word pouch. Then see who it is on.",
    answer:
      "The dad does. The pouch is on him, and the eggs stay in there until they hatch.",
    lesson: {
      open: "Sea animals can surprise you, so this one is easy to mix up. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Put your finger on the word he or she. Now slide back until you bump into somebody. That is who it means.",
      steps: [
        {
          ask: tapAsk(
            "Where does Mom put her eggs?",
            ["*in a pouch", "in a nest", "in the sand"],
            {
              passage: "Mom seahorse puts her eggs in a pouch.",
              hearFirst: true,
            }
          ),
          hint: "It is a bit like a big pocket.",
          answer: "She puts them in a pouch.",
        },
        {
          ask: tapAsk(
            "Who has the pouch?",
            ["the mom", "*the dad", "the eggs"],
            {
              passage:
                "Mom seahorse puts her eggs in a pouch. The pouch is on Dad!",
              hearFirst: true,
            }
          ),
          hint: "Listen to the very last word.",
          answer: "The dad has the pouch. The mom only puts the eggs in.",
        },
        {
          ask: tapAsk(
            "This is about a seahorse family. Who does the word he mean?",
            ["the mom", "an egg", "*the dad"],
            {
              passage: "The pouch is on Dad! He keeps the eggs safe.",
              hearFirst: true,
            }
          ),
          hint: "Look at the sentence just before the word he. Who is in it?",
          answer:
            "It means the dad. When you see he or she, look back to find out who it is.",
        },
      ],
    },
    prove: tapAsk(
      "Who rings the bell?",
      ["the cat", "*the robot", "the crab", "nobody"],
      {
        passage:
          "The cat naps on the ship all day. The robot looks out for land. When he sees it, he rings a bell.",
      }
    ),
    checks: [
      tapAsk(
        "Who gets to the end first?",
        ["the frog", "nobody", "the duck", "*the snail"],
        {
          passage:
            "A frog and a snail have a race. The frog stops for a nap. The snail goes on and on. She wins!",
        }
      ),
      tapAsk(
        "Who gave the sock to Grandma?",
        ["*the cat", "the pup", "a robot", "a mouse"],
        {
          passage:
            "The pup hid a sock. The cat saw him do it. She got the sock and gave it to Grandma.",
        }
      ),
      tapAsk(
        "Who picked up the crumb?",
        ["the ant", "the bird", "*the beetle", "nobody"],
        {
          passage:
            "Ant wanted a crumb, but it was too big for her. Beetle came by. He picked it up for her.",
        }
      ),
    ],
  },
  {
    id: "main-idea-1-002",
    skill: "main-idea",
    level: 1,
    say: "What is all of this about? Tell me in one sentence.",
    otherWay:
      "Somebody asks what you just read. What would you say it was mostly about?",
    passage:
      "One robot can mop. One robot can lift a truck. One robot is up on Mars, and it digs in the red dust!",
    expected: {
      kind: "open",
      accept: [
        "what robots can do",
        "what robots do",
        "what a robot can do",
        "things robots can do",
        "things robots do",
        "all the things robots can do",
        "robots can do a lot",
        "robots can do a lot of things",
        "robots can do lots of things",
        "robots can do many things",
        "robots can do different things",
        "robots do lots of things",
        "robots can do jobs",
        "robots can do lots of jobs",
        "robots do jobs",
        "robots do lots of jobs",
        "robots do different jobs",
        "robots have jobs",
        "robots doing jobs",
        "robots doing things",
        "robots doing work",
        "robots working",
        "robot jobs",
        "jobs robots do",
        "robots can help",
        "robots can help people",
        "it's about what robots can do",
        "it's about robots doing jobs",
      ],
      mustInclude:
        "Says robots can do things, jobs or work. Naming only one job, or only robots, is close.",
      commonMistakes: [
        "robots",
        "mopping",
        "mars",
        "a robot can mop",
        "a truck",
      ],
    },
    hint: "Look for who is in every part. Then ask what each one is busy with.",
    answer:
      "It is about what robots can do. Each part tells about one robot and its job.",
    lesson: {
      open: "Each part tells us something new, so it's hard to know which bit to pick. Let's look for what they share.",
      openAgain:
        "Here is another way. Say one thing about the first part. Is it true about the next part, too? Keep going to the end. If it fits every part, you have found what it is all about.",
      steps: [
        {
          ask: {
            say: "Who do you meet in both of these parts?",
            passage: "One robot can mop. One robot can lift a truck.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "a robot",
                "robots",
                "robot",
                "the robot",
                "the robots",
                "one robot",
                "it's a robot",
                "there's a robot",
              ],
              mustInclude: "Says a robot or robots.",
              commonMistakes: ["a truck", "a mop", "a man"],
            },
          },
          hint: "It is a machine that can do a job by itself.",
          answer: "There is a robot in both parts.",
        },
        {
          ask: {
            say: "One robot mops the floor. What is a job you would give to a robot?",
            expected: {
              kind: "open",
              accept: [
                "clean my room",
                "clean the house",
                "clean up",
                "cleaning",
                "clean",
                "wash the dishes",
                "do the dishes",
                "make my bed",
                "cook",
                "cook dinner",
                "make me a snack",
                "do my homework",
                "take out the trash",
                "carry things",
                "feed the dog",
                "walk the dog",
                "drive",
                "drive me to school",
                "build a house",
                "play with me",
              ],
              mustInclude: "Names anything a robot could be asked to do.",
              commonMistakes: ["a robot", "nothing", "a truck"],
            },
          },
          hint: "Think of a job at home that nobody likes.",
          answer:
            "A robot can do all kinds of jobs, such as washing the dishes or carrying a box.",
        },
        {
          ask: tapAsk(
            "Which name fits every part of this story?",
            ["*Robots at Work", "The Red Dust", "The Big Truck"],
            {
              passage:
                "One robot can mop. One robot can lift a truck. One robot is up on Mars, and it digs in the red dust!",
              hearFirst: true,
            }
          ),
          hint: "Two of the names fit just one part.",
          answer:
            "Robots at Work fits every part, because each part has a robot and its job.",
        },
      ],
    },
    checks: [
      {
        say: "What is all of this about? Say it in one sentence.",
        passage:
          "Some boats are big and have beds. Some boats have a sail. And some boats go down, down, down in the sea!",
        expected: {
          kind: "open",
          accept: [
            "kinds of boats",
            "different boats",
            "different kinds of boats",
            "all kinds of boats",
            "lots of kinds of boats",
            "many kinds of boats",
            "lots of different boats",
            "all the kinds of boats",
            "boats are different",
            "boats are all different",
            "boats can be different",
            "there are different boats",
            "there are lots of boats",
            "there are lots of kinds of boats",
            "there are different kinds of boats",
            "what boats can do",
            "what boats have",
            "it's about different boats",
            "it's about kinds of boats",
          ],
          mustInclude:
            "Says there are different or many boats, or what boats have or do. Only boats, or only one kind of boat, is close.",
          commonMistakes: ["boats", "a sail", "the sea", "a big boat"],
        },
      },
      {
        say: "What is this one all about? Say it in one sentence.",
        passage:
          "A pig can nap in the mud. A cat can nap in the sun. A bat can nap upside down!",
        expected: {
          kind: "open",
          accept: [
            "animals napping",
            "animals nap",
            "how animals nap",
            "where animals nap",
            "animals taking naps",
            "animals take naps",
            "animals can nap",
            "animals that nap",
            "animals sleeping",
            "animals sleep",
            "how animals sleep",
            "where animals sleep",
            "ways animals sleep",
            "ways animals nap",
            "animals nap in different places",
            "animals nap in different ways",
            "animals sleep in different places",
            "animals sleep in different ways",
            "it's about animals napping",
            "it's about how animals nap",
          ],
          mustInclude:
            "Says animals napping or sleeping. Only one animal, only animals, or only naps, is close.",
          commonMistakes: ["a pig", "animals", "a bat is upside down", "mud"],
        },
      },
    ],
    samples: {
      right: [
        "what robots can do",
        "robots have lots of jobs",
        "it's about robots and they do stuff for you",
        "um there's robots and they um they can all do different things like mop and dig",
      ],
      wrong: ["trucks are heavy", "mars is red", "it's about a clean floor"],
    },
  },
  {
    id: "main-idea-2-002",
    skill: "main-idea",
    level: 2,
    ...tapAsk(
      "Which one tells what all of this is about?",
      [
        "*Animals have ways to hide.",
        "A crab puts on some weeds.",
        "Moths like to sit on bark.",
        "The sand is full of fish.",
      ],
      {
        passage:
          "This crab puts weeds on its back. This moth looks just like bark. This flat fish lies in the sand. Can you see them?",
      }
    ),
    otherWay: "Pick the one that goes with every animal here, not just one.",
    hint: "Think about why each animal does that. Is it the same for all of them?",
    answer:
      "It is about how animals hide. The crab, the moth and the fish each have a trick that makes them hard to see.",
    lesson: {
      open: "There are three animals here, so there is a lot to look at. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Cover up all but one sentence with your hand. Does your choice fit it? Move your hand and look at the next one. The right choice fits every time.",
      steps: [
        {
          ask: tapAsk(
            "Why would a crab put weeds on its back?",
            ["to go very fast", "to have some lunch", "*to be hard to see"],
            { passage: "This crab puts weeds on its back.", hearFirst: true }
          ),
          hint: "Picture that crab sitting in a lot of weeds.",
          answer: "The weeds make it hard to see. It looks like a plant!",
        },
        {
          ask: tapAsk(
            "The moth sits on a tree. What does a hungry bird see?",
            ["a big moth", "*just a tree", "a red leaf"],
            { passage: "This moth looks just like bark.", hearFirst: true }
          ),
          hint: "Bark is the rough, brown skin of a tree. The moth has the same colors.",
          answer: "The bird sees just a tree, so the moth is safe.",
        },
        {
          ask: tapAsk(
            "What do all three of these animals do?",
            ["*They hide.", "They swim.", "They fly."],
            {
              passage:
                "This crab puts weeds on its back. This moth looks just like bark. This flat fish lies in the sand. Can you see them?",
              hearFirst: true,
            }
          ),
          hint: "Try each one on the crab. Then try it on the moth, and on the fish.",
          answer:
            "They all hide. The moth doesn't swim, and the crab doesn't fly, so those don't fit every part.",
        },
      ],
    },
    prove: tapAsk(
      "This one is about homes. Which one tells what all of it is about?",
      [
        "Some homes are built out of snow.",
        "A lake is a good place to live.",
        "*There are many kinds of homes.",
        "Everyone wants a home in a tree.",
      ],
      {
        passage:
          "Some homes are made of snow. Some homes sit on a lake and float. Some homes are way up in the trees.",
      }
    ),
    checks: [
      tapAsk(
        "Here is a new one. Which one tells what all of it is about?",
        [
          "The wind is cold and loud.",
          "*The wind can do many jobs.",
          "Ships must have a big sail.",
          "Socks dry best in the sun.",
        ],
        {
          passage:
            "The wind can push a ship. It can spin a big wheel to make power. It can even dry your socks!",
        }
      ),
      tapAsk(
        "Here is one about an old ship. Which one tells what all of it is about?",
        [
          "Dogs love to go on a big ship.",
          "The band played for the dogs.",
          "The pool was very deep and cold.",
          "*There was a lot on this ship.",
        ],
        {
          passage:
            "This old ship had a pool and a gym. It had a band to play songs. It even had a place for dogs!",
        }
      ),
      tapAsk(
        "This one tells you about mud. Which one tells what all of it is about?",
        [
          "*how to make a mud brick",
          "how to dry off in the sun",
          "why mud is wet and brown",
          "where to find some mud",
        ],
        {
          passage:
            "First you mix mud and grass. Next you press it in a box. Then it dries in the sun. Now it is a brick!",
        }
      ),
    ],
  },
  {
    id: "inference-1-002",
    skill: "inference",
    level: 1,
    say: "What was that rock, really?",
    otherWay: "Bug made a big mistake. What was Bug sitting on?",
    passage:
      "Bug sat on a big green rock. The rock had two eyes! The rock said, Ribbit. Bug ran and ran.",
    expected: {
      kind: "phrase",
      accept: [
        "a frog",
        "frog",
        "it was a frog",
        "it's a frog",
        "a big frog",
        "a green frog",
        "a big green frog",
        "the rock was a frog",
        "the frog",
        "on a frog",
        "he was sitting on a frog",
        "a froggy",
        "a bullfrog",
        "a toad",
        "it was a toad",
      ],
      mustInclude: "Says a frog or a toad. Only saying an animal is close.",
      commonMistakes: ["a rock", "a bug", "a turtle", "an alligator"],
    },
    hint: "Rocks can't talk. What animal makes that sound?",
    answer:
      "It was a frog! The eyes and the ribbit give it away. Frogs eat bugs, so Bug was right to run.",
    lesson: {
      open: "Bug got it wrong, too, so you are in good company. Let's take a closer look at that rock.",
      openAgain:
        "Here is another way. Put all the clues next to each other. How does it look? What does it do? What does it sound like? Then think of just one thing that fits all of that.",
      steps: [
        {
          ask: {
            say: "Could that be a real rock?",
            passage: "Bug sat on a big green rock. The rock had two eyes!",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "no",
                "nope",
                "no it can't",
                "no it couldn't",
                "no it has eyes",
                "no because it has eyes",
                "no rocks don't have eyes",
                "rocks don't have eyes",
                "it has eyes",
                "no it's an animal",
              ],
              mustInclude: "Says no, or that rocks don't have eyes.",
              commonMistakes: ["yes", "maybe", "it's green"],
            },
          },
          hint: "Has a rock ever looked back at you?",
          answer: "No. Real rocks don't have eyes, so this is an animal.",
        },
        {
          ask: {
            say: "Now the rock says ribbit. Where would you go to hear that sound?",
            passage: "The rock said, Ribbit.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "a pond",
                "the pond",
                "pond",
                "to a pond",
                "to the pond",
                "at a pond",
                "at the pond",
                "by a pond",
                "in a pond",
                "a lake",
                "at the lake",
                "to the lake",
                "a swamp",
                "in the water",
                "by the water",
                "near water",
                "the zoo",
                "outside",
                "in the grass",
              ],
              mustInclude:
                "Names a place where frogs are, such as a pond, a lake, a swamp, water, outside or a zoo.",
              commonMistakes: ["in a car", "at the store", "in the sky"],
            },
          },
          hint: "Ducks swim there, and lily pads float on it.",
          answer:
            "You could go to a pond. Lots of animals that hop live there.",
        },
        {
          ask: {
            say: "It is green. It hops, it says ribbit, and it likes to eat bugs. What is it?",
            expected: {
              kind: "phrase",
              accept: [
                "a frog",
                "frog",
                "it's a frog",
                "it is a frog",
                "a toad",
                "a green frog",
                "a froggy",
                "the frog",
              ],
              mustInclude: "Says a frog or a toad.",
              commonMistakes: ["a rock", "a grasshopper", "a bird"],
            },
          },
          hint: "It lives by a pond, and it has long back legs.",
          answer: "It is a frog. That is what Bug was sitting on!",
        },
      ],
    },
    checks: [
      {
        say: "What was the big gray rock, really?",
        passage:
          "We sat on a big gray rock in the sea. Then the rock spit water up in the air, and it swam off!",
        expected: {
          kind: "phrase",
          accept: [
            "a whale",
            "whale",
            "it was a whale",
            "it's a whale",
            "a big whale",
            "a gray whale",
            "a big gray whale",
            "the rock was a whale",
            "the whale",
            "a blue whale",
          ],
          mustInclude:
            "Says a whale. Another sea animal, such as a dolphin, is close.",
          commonMistakes: ["a rock", "a boat", "a shark", "an elephant"],
        },
      },
      {
        say: "What is up in the tree?",
        passage:
          "It is dark. Cat looks up at a tree. Two big eyes look back at her! Then she hears, Whoo, whoo!",
        expected: {
          kind: "phrase",
          accept: [
            "an owl",
            "owl",
            "a owl",
            "it's an owl",
            "it is an owl",
            "the owl",
            "a big owl",
            "a hoot owl",
            "an owl is",
            "there's an owl",
          ],
          mustInclude: "Says an owl. Only saying a bird is close.",
          commonMistakes: ["a cat", "a ghost", "a bat", "eyes"],
        },
      },
    ],
    samples: {
      right: [
        "a frog",
        "it was a big frog",
        "a frog cause it said ribbit",
        "it's not a rock it's it's a froggy and he's gonna eat him",
      ],
      wrong: ["just a rock", "it was a snake", "a green hill"],
    },
  },
  {
    id: "inference-1-003",
    skill: "inference",
    level: 1,
    ...tapAsk(
      "Where do you think they are?",
      ["in a car", "on a bus", "on a ship", "*in a plane"],
      {
        passage:
          "We put on our belts. Up we go! Now the cars look like ants. Now all I can see is a cloud!",
      }
    ),
    otherWay:
      "Look at the things they can see. Where would you have to be to see them like that?",
    hint: "What could make a car look as small as an ant?",
    answer:
      "They are in a plane. The cars look tiny because they are far below, and there is a cloud outside.",
    lesson: {
      open: "The story never tells us the place, so we have to be detectives. Let's look at the clues.",
      openAgain:
        "Here is another way. Shut your eyes and make a picture in your head. Put in everything the story tells you. Then look at the whole picture. What place is it?",
      steps: [
        {
          ask: tapAsk("When does a car look as small as an ant?", [
            "when it is very old",
            "*when it is far away",
            "when it is very fast",
          ]),
          hint: "Think of looking down from the top of a very tall tower.",
          answer: "It looks small when it is far away.",
        },
        {
          ask: tapAsk(
            "Where would you be, if all you can see is a cloud?",
            ["*up in the sky", "down on a road", "under a bed"],
            {
              passage: "Now all I can see is a cloud!",
              hearFirst: true,
            }
          ),
          hint: "Where do you look to find a cloud?",
          answer: "You would be up in the sky.",
        },
        {
          ask: tapAsk(
            "You put on a belt. You go up and up, and soon the town looks tiny. What are you in?",
            ["a truck", "a boat", "*a plane"]
          ),
          hint: "It has two wings.",
          answer:
            "You are in a plane. The belt and the tiny town are the clues.",
        },
      ],
    },
    prove: tapAsk(
      "Where do you think this is?",
      ["in a bed", "at a pool", "*in a cave", "on a farm"],
      {
        passage:
          "It is dark and wet. Drip, drip, drip! Bats hang up on top. We are glad we have a lamp.",
      }
    ),
    checks: [
      tapAsk(
        "Where do you think these kids are?",
        ["*at camp", "at school", "at a shop", "on a bus"],
        {
          passage:
            "It is dark. We can see lots of stars. We sit by the fire, and then we get in the tent.",
        }
      ),
      tapAsk(
        "Where do you think this kid is?",
        ["at the doctor", "*at the library", "at the beach", "at the circus"],
        {
          passage:
            "Shh! There are books on all the walls. I sit on the rug and look. I can pick six to take home.",
        }
      ),
      tapAsk(
        "Where do you think this cat is?",
        ["in a cave", "up a tree", "on a train", "*on a ship"],
        {
          passage:
            "The deck tips up, and then it tips down. The cat can smell salt. A big wave gets her wet!",
        }
      ),
    ],
  },
  {
    id: "inference-2-002",
    skill: "inference",
    level: 2,
    say: "Why did Mouse go past the cat on the tips of his toes?",
    otherWay:
      "Mouse was very careful near the cat. What did he not want to happen?",
    passage:
      "Mouse took off his boots. He held his breath. He went past the cat on the tips of his toes. Then he ran!",
    expected: {
      kind: "open",
      accept: [
        "so the cat won't hear him",
        "so the cat doesn't hear him",
        "so the cat didn't hear him",
        "so the cat can't hear him",
        "so the cat wouldn't hear him",
        "he didn't want the cat to hear him",
        "so he doesn't wake the cat",
        "so he doesn't wake up the cat",
        "so he won't wake up the cat",
        "to not wake up the cat",
        "so the cat won't wake up",
        "so the cat doesn't wake up",
        "so the cat won't get him",
        "so the cat doesn't get him",
        "so the cat won't eat him",
        "so the cat doesn't eat him",
        "so the cat doesn't catch him",
        "so he doesn't get eaten",
        "so he won't get eaten",
        "to be quiet",
        "to be very quiet",
        "he was being quiet",
        "to sneak",
        "to sneak past the cat",
        "he was sneaking",
        "for the cat to hear him",
        "the cat to hear him",
        "the cat to wake up",
        "for the cat to wake up",
        "the cat to get him",
        "the cat to eat him",
        "to get eaten",
        "to wake up the cat",
        "he was scared of the cat",
        "because he's scared of the cat",
      ],
      mustInclude:
        "Says it was to be quiet or sneak, so the cat would not hear him, wake up, see him or get him, or that he was scared of the cat.",
      commonMistakes: [
        "his boots were too small",
        "his feet hurt",
        "he likes to dance",
        "because he ran",
      ],
    },
    hint: "Big boots go clomp, clomp, clomp. Why would he take them off?",
    answer:
      "He was being quiet, so the cat would not hear him. The story never says so, but his boots, his breath and his toes are all clues.",
    lesson: {
      open: "The story says what Mouse did, but it keeps the reason a secret. Let's look at the clues, one at a time.",
      openAgain:
        "Here is another way. Act it out. Do just what the story says. Then ask yourself, when would I do that? The reason you have is most likely the reason in the story, too.",
      steps: [
        {
          ask: {
            say: "What do big boots sound like on a hard floor?",
            passage: "Mouse took off his boots.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "loud",
                "really loud",
                "very loud",
                "they're loud",
                "noisy",
                "they're noisy",
                "stomp",
                "stomp stomp",
                "stomping",
                "clomp",
                "clomp clomp",
                "clomp clomp clomp",
                "thump",
                "bang",
                "boom",
                "they make noise",
                "they make a lot of noise",
              ],
              mustInclude: "Says loud or noisy, or makes a loud boot sound.",
              commonMistakes: ["quiet", "soft", "they are big"],
            },
          },
          hint: "Think of a giant coming down the stairs.",
          answer: "They are loud! So with no boots on, Mouse makes less noise.",
        },
        {
          ask: {
            say: "When do you walk on the tips of your toes?",
            expected: {
              kind: "open",
              accept: [
                "when somebody is asleep",
                "when someone is asleep",
                "when someone is sleeping",
                "when somebody is sleeping",
                "when the baby is sleeping",
                "when the baby is asleep",
                "when mom is sleeping",
                "at night",
                "when i'm sneaking",
                "when i sneak",
                "to be quiet",
                "when i want to be quiet",
                "when i have to be quiet",
                "to reach something",
                "when i can't reach",
                "when i dance",
                "when the floor is cold",
              ],
              mustInclude:
                "Names any time people really do it, such as to be quiet, to sneak, when somebody is asleep, or to reach something.",
              commonMistakes: ["never", "when i run", "on my toes"],
            },
          },
          hint: "Think of a time when you must not make a sound.",
          answer:
            "People do it when they don't want to make a sound, such as when a baby is asleep.",
        },
        {
          ask: {
            say: "A mouse has to go past a cat. What could happen if he makes a lot of noise?",
            expected: {
              kind: "open",
              accept: [
                "the cat would eat him",
                "the cat will eat him",
                "the cat could eat him",
                "it would eat him",
                "it will eat him",
                "he would get eaten",
                "he will get eaten",
                "he'll get eaten",
                "he gets eaten",
                "the cat will get him",
                "the cat would get him",
                "the cat would catch him",
                "the cat will catch him",
                "the cat would chase him",
                "the cat will chase him",
                "it will chase him",
                "the cat wakes up",
                "the cat will wake up",
                "the cat would wake up",
                "the cat will hear him",
                "the cat would hear him",
              ],
              mustInclude:
                "Says the cat would hear him, wake up, chase him, catch him or eat him.",
              commonMistakes: ["nothing", "he would fall", "the cat runs away"],
            },
          },
          hint: "What do cats like to do with mice?",
          answer:
            "The cat would hear him, and then it could chase him. So a smart mouse is very quiet.",
        },
      ],
    },
    checks: [
      {
        say: "Why did Goat put on all of those things?",
        passage:
          "Goat looked out at the hill. It was all white! He put on a coat, a hat and four mittens.",
        expected: {
          kind: "open",
          accept: [
            "it's cold",
            "it was cold",
            "because it's cold",
            "because it was cold",
            "it's cold outside",
            "it was cold out",
            "he was cold",
            "it's snowing",
            "it was snowing",
            "it snowed",
            "because it snowed",
            "there was snow",
            "there's snow",
            "snow",
            "because of the snow",
            "to stay warm",
            "to keep warm",
            "to be warm",
            "so he won't get cold",
            "so he doesn't get cold",
            "it's winter",
            "to play in the snow",
          ],
          mustInclude:
            "Says it is cold, snowy or winter, or that he wants to stay warm.",
          commonMistakes: [
            "to look nice",
            "he was going to bed",
            "it was dark",
          ],
        },
      },
      {
        say: "Why did the ship go so slowly?",
        passage:
          "It was night. Big hunks of ice sat in the sea. The ship went very, very slowly. A man looked out.",
        expected: {
          kind: "open",
          accept: [
            "so it won't hit the ice",
            "so it doesn't hit the ice",
            "so they don't hit the ice",
            "so they won't hit the ice",
            "to not hit the ice",
            "it could hit the ice",
            "because of the ice",
            "the ice",
            "there's ice",
            "there was ice",
            "ice was in the way",
            "so it won't crash",
            "so it doesn't crash",
            "so they don't crash",
            "to not crash",
            "so it won't sink",
            "so it doesn't sink",
            "to be careful",
            "they were being careful",
          ],
          mustInclude:
            "Says it is so the ship won't hit the ice, crash or sink, or that there is ice. Only saying it is dark is close.",
          commonMistakes: [
            "it was tired",
            "it ran out of gas",
            "the man was slow",
            "it was a little ship",
          ],
        },
      },
    ],
    samples: {
      right: [
        "so the cat won't hear",
        "he had to be quiet",
        "he's sneaking so the cat doesn't wake up",
        "cause um if he's loud the cat will wake up and then chomp he's all gone",
      ],
      wrong: [
        "his toes were cold",
        "he wanted to pet the cat",
        "because he can't walk",
      ],
    },
  },
  {
    id: "vocabulary-1-002",
    skill: "vocabulary",
    level: 1,
    say: "The robot fell in the mud, and then he rolled in the trash. He was filthy! What does filthy mean?",
    otherWay:
      "My boots were so filthy that Grandma made me leave them outside. What does filthy mean?",
    expected: {
      kind: "phrase",
      accept: [
        "dirty",
        "very dirty",
        "really dirty",
        "so dirty",
        "super dirty",
        "all dirty",
        "really really dirty",
        "very very dirty",
        "it means dirty",
        "it means very dirty",
        "it means really dirty",
        "he's dirty",
        "he was dirty",
        "he was really dirty",
        "dirty all over",
        "muddy",
        "all muddy",
        "messy",
        "covered in mud",
        "covered in dirt",
        "not clean",
        "he needs a bath",
      ],
      mustInclude:
        "Says dirty, muddy, messy, covered in mud, or needing a wash. Only smelly or yucky is close.",
      commonMistakes: ["smelly", "broken", "sad", "wet", "he fell down"],
    },
    hint: "Picture him getting up again. What does he look like now?",
    answer: "Filthy means very, very dirty.",
    lesson: {
      open: "Filthy sounds a bit yucky when you say it, and that is a clue. Let's find out what it means.",
      openAgain:
        "Here is another way. Look at what comes just before the strange word, and what comes just after it. The word sits in the middle, so it has to go with both sides.",
      steps: [
        {
          ask: {
            say: "Somebody in a white shirt falls in the mud. What does the shirt look like now?",
            expected: {
              kind: "phrase",
              accept: [
                "dirty",
                "it's dirty",
                "it is dirty",
                "all dirty",
                "really dirty",
                "very dirty",
                "brown",
                "it's brown",
                "all brown",
                "muddy",
                "it's muddy",
                "all muddy",
                "messy",
                "it's messy",
                "it has mud on it",
                "it's got mud on it",
              ],
              mustInclude: "Says dirty, muddy, messy or brown.",
              commonMistakes: ["white", "clean", "ripped"],
            },
          },
          hint: "What color is mud?",
          answer: "It is all brown and dirty.",
        },
        {
          ask: {
            say: "What do you do with a shirt that looks like that?",
            expected: {
              kind: "phrase",
              accept: [
                "wash it",
                "you wash it",
                "i wash it",
                "clean it",
                "you clean it",
                "put it in the wash",
                "put it in the washer",
                "put it in the washing machine",
                "put it in the laundry",
                "give it to my mom",
                "take it off",
                "change it",
              ],
              mustInclude:
                "Says wash it or clean it, or a way of getting that done. Taking it off is also right.",
              commonMistakes: ["wear it", "eat it", "nothing"],
            },
          },
          hint: "It takes water and soap.",
          answer: "You wash it, and then it is clean again.",
        },
        {
          ask: tapAsk(
            "Filthy things need a very good wash. Which one of these is filthy?",
            ["a new white sock", "*a pig in the mud", "a shiny spoon"]
          ),
          hint: "Which one would you not want on your bed?",
          answer: "The pig in the mud is filthy. Filthy means very dirty.",
        },
      ],
    },
    checks: [
      {
        say: "The loud bell startled the cat. She jumped right up in the air! What does startled mean?",
        expected: {
          kind: "phrase",
          accept: [
            "scared",
            "scared her",
            "it scared her",
            "it scared the cat",
            "it means scared",
            "she was scared",
            "she got scared",
            "surprised",
            "surprised her",
            "it surprised her",
            "it means surprised",
            "she was surprised",
            "frightened",
            "spooked",
            "shocked",
            "it made her jump",
          ],
          mustInclude: "Says scared, surprised, or made to jump.",
          commonMistakes: ["loud", "happy", "hurt", "woke up"],
        },
      },
      {
        say: "The bones were ancient. They were in the ground long before there were any people! What does ancient mean?",
        expected: {
          kind: "phrase",
          accept: [
            "old",
            "very old",
            "really old",
            "so old",
            "super old",
            "really really old",
            "it means old",
            "it means very old",
            "it means really old",
            "they were old",
            "from long ago",
            "from a long time ago",
            "a long time ago",
            "long ago",
          ],
          mustInclude: "Says old, or from a long time ago.",
          commonMistakes: ["big", "broken", "dirty", "a dinosaur"],
        },
      },
    ],
    samples: {
      right: [
        "dirty",
        "really really super dirty",
        "he has mud all over and he needs a bath",
        "it's when you're um like all covered in yucky mud and stuff",
      ],
      wrong: ["he fell down", "it means broken", "he was sad"],
    },
  },
  {
    id: "vocabulary-2-003",
    skill: "vocabulary",
    level: 2,
    say: "The ship sailed into the fog and vanished. We looked and looked for her! What does vanished mean?",
    otherWay:
      "I put my sandwich down next to the dog. When I looked back, it had vanished! What does vanished mean?",
    expected: {
      kind: "phrase",
      accept: [
        "disappeared",
        "it disappeared",
        "it means disappeared",
        "it means disappear",
        "disappear",
        "gone",
        "it's gone",
        "it was gone",
        "it means gone",
        "it's all gone",
        "went away",
        "it went away",
        "you can't see it",
        "you can't see it anymore",
        "you can't see it any more",
        "can't see it",
        "we couldn't see it",
        "we can't see it",
        "nobody can see it",
        "it's not there",
        "it's not there anymore",
        "it wasn't there",
      ],
      mustInclude:
        "Says gone, disappeared, not there, or can't be seen any more. Only lost is close.",
      commonMistakes: ["lost", "it sank", "it crashed", "foggy", "went fast"],
    },
    hint: "Fog is like a cloud that sits on the sea. The ship went right into it. What was left to look at?",
    answer: "Vanished means it was gone, and nobody could see it any more.",
    lesson: {
      open: "You might hear that word at a magic show. The story can help us with it.",
      openAgain:
        "Here is another way. Act out the story with a toy. When you get to the strange word, stop. What is your toy doing, or how does it feel? Say that in your own words.",
      steps: [
        {
          ask: {
            say: "Fog is like a thick white cloud that sits on the sea. Is it easy to see a ship in there?",
            expected: {
              kind: "phrase",
              accept: [
                "no",
                "nope",
                "no it's hard",
                "it's hard",
                "hard",
                "really hard",
                "not easy",
                "not really",
                "no it's not",
                "no it isn't",
                "no you can't see it",
                "no because of the fog",
              ],
              mustInclude: "Says no, or that it is hard.",
              commonMistakes: ["yes", "it's white"],
            },
          },
          hint: "Could you see your friend through a cloud?",
          answer: "No. Fog can hide even a very big ship.",
        },
        {
          ask: {
            say: "The fog is all around the ship now, top to bottom. How much of the ship can you see?",
            expected: {
              kind: "phrase",
              accept: [
                "none",
                "none of it",
                "nothing",
                "zero",
                "not any",
                "not any of it",
                "i can't see it",
                "you can't see it",
                "you can't see any of it",
                "no part of it",
                "not much",
                "it's gone",
              ],
              mustInclude: "Says none, nothing or not much.",
              commonMistakes: ["all of it", "half", "the top"],
            },
          },
          hint: "Think of hiding under a thick blanket. How much of you sticks out?",
          answer: "You can see none of it. The ship has vanished.",
        },
        {
          ask: {
            say: "A man does a magic trick, and the egg in his hand vanishes! What is in his hand now?",
            expected: {
              kind: "phrase",
              accept: [
                "nothing",
                "nothing at all",
                "nothing is",
                "there's nothing",
                "it's empty",
                "empty",
                "no egg",
                "not the egg",
                "the egg is gone",
                "it's gone",
                "air",
              ],
              mustInclude: "Says nothing, or that the egg is gone.",
              commonMistakes: ["an egg", "a bird", "a broken egg"],
            },
          },
          hint: "The trick worked, and everyone clapped. Can you still see that egg?",
          answer: "Nothing! When something vanishes, it is gone.",
        },
      ],
    },
    checks: [
      {
        say: "The pup was timid. When we came in, he hid behind a chair and peeked out at us. What does timid mean?",
        expected: {
          kind: "phrase",
          accept: [
            "shy",
            "very shy",
            "really shy",
            "he was shy",
            "it means shy",
            "scared",
            "a little scared",
            "he was scared",
            "it means scared",
            "scared of people",
            "afraid",
            "he was afraid",
            "nervous",
            "not brave",
          ],
          mustInclude: "Says shy, scared, nervous or not brave.",
          commonMistakes: ["playing", "small", "sleepy", "hiding"],
        },
      },
      {
        say: "The robot was stuck in the mud. We tugged on the rope until he popped out! What does tugged mean?",
        expected: {
          kind: "phrase",
          accept: [
            "pulled",
            "pull",
            "we pulled",
            "pulled hard",
            "pulled really hard",
            "pulled it",
            "pulling",
            "it means pull",
            "it means pulled",
            "it means pull hard",
            "you pull it",
            "you pull",
            "yanked",
          ],
          mustInclude: "Says pulled.",
          commonMistakes: ["pushed", "tied", "held", "dug"],
        },
      },
    ],
    samples: {
      right: [
        "gone",
        "it disappeared",
        "you can't see it no more",
        "it's like um it was there and then poof it's not there any more",
      ],
      wrong: ["it was foggy", "she sailed fast", "it sank to the bottom"],
    },
  },
  {
    id: "read-aloud-2-002",
    skill: "read-aloud",
    level: 2,
    say: "This story is about a robot who is far from home. Can you read it out loud to me?",
    otherWay:
      "Pretend you are telling this story at bedtime. Read it out loud.",
    passage:
      "The robot is on the moon. He has no pals. So he makes a dog out of moon dust!",
    expected: { kind: "readAloud" },
    hint: "Go one word at a time. If two letters team up, like the O and O in zoo, say them as one sound.",
    answer:
      "It says, the robot is on the moon. He has no pals. So he makes a dog out of moon dust!",
    lesson: {
      open: "That's fine. We can take turns. I'll read a bit first, and then you read the same bit.",
      openAgain:
        "Here is another way. Look at the whole line first, and find the words you know already. Now there are just a few left to work out. Say their sounds, and then read it all.",
      steps: [
        {
          ask: {
            say: "Listen to how it starts. Then read it back to me.",
            passage: "The robot is on the moon.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word has two Os in the middle. It rhymes with spoon.",
          answer: "It says, the robot is on the moon.",
        },
        {
          ask: {
            say: "This is the sad part. Listen, then read it back.",
            passage: "He has no pals.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "There are four short words. The last word means friends.",
          answer: "It says, he has no pals.",
        },
        {
          ask: {
            say: "Here is what the lonely robot does. Listen, then read it back.",
            passage: "So he makes a dog out of moon dust!",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word starts like dog, and it rhymes with must.",
          answer: "It says, so he makes a dog out of moon dust!",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, all yours. Read it out loud.",
        passage:
          "A snail got on a frog. The frog went hop! Hold on, snail, hold on!",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "My kite is stuck in a tree. A big bird sits on it. Now it is his bed!",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "The robot is on the moon. He has no pals. So he makes a dog out of moon dust!",
        "the robot is on the moon he has no pals so he makes a dog out of moon dust",
        "the robot is in the moon he has no pals so he made a dog out of moon dust",
        "the ro robot is on the um the moon he has no pals so he he makes a dog out of moon d dust",
      ],
      wrong: [
        "the robot has a dog",
        "there's a robot and he is up there and he wants a friend",
        "the rabbit is on the mountain he has no pants",
      ],
    },
  },
];

const MATH: Question[] = [
  {
    id: "add-subtract-1-002",
    skill: "add-subtract",
    level: 1,
    say: "An ant has 3 legs on one side, and just as many on the other side. How many legs does it have in all?",
    otherWay:
      "You look at an ant from the side, and you see 3 legs. Then you peek at its other side. How many legs is that in all?",
    expected: { kind: "number", value: 6 },
    sum: "3+3",
    hint: "Hold up 3 fingers for one side. Now put up fingers on your other hand for the other side.",
    answer: "An ant has 6 legs. 3 and 3 make 6.",
    lesson: {
      open: "Ants won't stand still, so it's hard to count their legs. Let's do some other animals first.",
      openAgain:
        "Here is another way. Draw a line down the middle of some paper. Put the same number of dots on each side of the line. Then count every dot.",
      steps: [
        {
          ask: {
            say: "A duck has 1 leg on one side, and the same on the other side. How many legs does it have?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Think of a duck on a walk. Left foot, right foot.",
          answer: "It has 2 legs. 1 and 1 make 2.",
        },
        {
          ask: {
            say: "A beetle has 2 wings on one side, and the same on the other side. How many wings does it have?",
            picture: { kind: "array", rows: 2, columns: 2 },
            expected: { kind: "number", value: 4 },
          },
          hint: "Count the wings on one side. Then keep on counting for the other side.",
          answer: "It has 4 wings. 2 and 2 make 4.",
        },
        {
          ask: {
            say: "A toy bug has 5 lights on one side, and the same on the other side. How many lights is that in all?",
            picture: { kind: "array", rows: 2, columns: 5 },
            expected: { kind: "number", value: 10 },
          },
          hint: "Both of your hands together can show you this one.",
          answer:
            "That is 10 lights. 5 and 5 make 10. You have to count both sides.",
        },
      ],
    },
    checks: [
      {
        say: "A spider has 4 legs on one side, and just as many on the other side. How many legs does it have in all?",
        expected: { kind: "number", value: 8 },
      },
      {
        say: "A little sub has 6 windows on one side, and the same on the other side. How many windows is that in all?",
        expected: { kind: "number", value: 12 },
      },
    ],
    samples: {
      right: [
        "six",
        "6",
        "six legs",
        "um three here and three over there so that's six",
      ],
      wrong: ["three", "eight", "four"],
    },
  },
  {
    id: "add-subtract-2-001",
    skill: "add-subtract",
    level: 2,
    say: "A boat needs the same number of frogs on both sides. The left has 4 big frogs and 3 little frogs. The right has 5. How many more does the right need?",
    otherWay:
      "Both sides of a boat need the same number of frogs. 4 big frogs and 3 little frogs sit on the left. Only 5 frogs sit on the right. How many more have to sit on the right?",
    expected: { kind: "number", value: 2 },
    sum: "4+3-5",
    hint: "First find out how many are on the full side. Then count up from 5 until you get there.",
    answer:
      "2 more frogs. 4 and 3 make 7, and 5 and 2 make 7, so both sides have the same.",
    lesson: {
      open: "Boats are fussy. They want the same on both sides, or they tip. Let's start with fewer frogs.",
      openAgain:
        "Here is another way. Get some blocks. Make a tower for the full side, and a tower for the other side. Put blocks on the short tower until they are the same. Count the blocks you put on.",
      steps: [
        {
          ask: {
            say: "The left side of a boat has 6 frogs, and the right side has 2. How many more frogs does the right side need to have the same number?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Hold up 2 fingers. Put up more until you have 6.",
          answer: "4 more. 2 and 4 make 6, so now both sides have 6.",
        },
        {
          ask: {
            say: "Now 4 big frogs and 3 little frogs sit on the left. How many frogs is that?",
            expected: { kind: "number", value: 7 },
          },
          hint: "Start at 4. Count on for each little frog.",
          answer: "That is 7 on the left. So the right needs that many, too.",
        },
        {
          ask: {
            say: "A seesaw has 5 ducks and 4 hens on the left. That is 9 birds. The right has 6 birds. How many more birds does the right need to have the same number?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Start at 6 and count up until you say 9. Put up a finger each time.",
          answer:
            "3 more birds. 6 and 3 make 9, and that is the same as the left side.",
        },
      ],
    },
    checks: [
      {
        say: "The left side of a boat has 6 big rats and 2 little rats. The right side has 5 rats. How many more rats does the right need to have the same number?",
        expected: { kind: "number", value: 3 },
      },
      {
        say: "The left side of a scale has 5 red blocks and 5 blue blocks. The right side has 6 blocks. How many more does the right need to have the same number?",
        expected: { kind: "number", value: 4 },
      },
    ],
    samples: {
      right: [
        "two",
        "2",
        "two more frogs",
        "four and three is seven so um five six seven it needs two",
      ],
      wrong: ["seven", "twelve", "three"],
    },
  },
  {
    id: "word-problems-2-001",
    skill: "word-problems",
    level: 2,
    say: "A robot dog is 11 blocks long. A robot cat is 8 blocks long. How many blocks longer is the dog?",
    otherWay:
      "Put the robot dog next to the robot cat. The dog is 11 blocks long, and the cat is 8. How many blocks of the dog stick out past the cat?",
    picture: { kind: "numberLine", from: 0, to: 12, marks: [8, 11] },
    expected: { kind: "number", value: 3 },
    sum: "11-8",
    hint: "Start where the cat ends, at 8. Count on until you get to the end of the dog.",
    answer: "The dog is 3 blocks longer. From 8 you count 9, 10, 11.",
    lesson: {
      open: "The word longer makes lots of people want to add. Let's put things side by side and look at them.",
      openAgain:
        "Here is another way. Draw a dot for each thing in the big group. Draw the small group right under it, dot under dot. Then count only the dots that have no partner.",
      steps: [
        {
          ask: {
            say: "A red worm is 5 blocks long. A blue worm is 4 blocks long. How many blocks longer is the red worm?",
            expected: { kind: "number", value: 1 },
          },
          hint: "Line up their heads. How much of the red worm sticks out?",
          answer: "Just 1 block. 4 and 1 more makes 5.",
        },
        {
          ask: {
            say: "A big sub is 10 blocks long. A little sub is 6 blocks long. How many blocks longer is the big sub?",
            picture: { kind: "numberLine", from: 0, to: 12, marks: [6, 10] },
            expected: { kind: "number", value: 4 },
          },
          hint: "Start at 6. Put up a finger for each number until you say 10.",
          answer: "It is 4 blocks longer. You say 7, 8, 9, 10.",
        },
        {
          ask: {
            say: "A toy whale is 9 blocks long. Next to it is a toy shark, 7 blocks long. How many blocks of the whale stick out past the shark?",
            picture: { kind: "numberLine", from: 0, to: 12, marks: [7, 9] },
            expected: { kind: "number", value: 2 },
          },
          hint: "Start at 7, where the shark ends. Count on until you say 9.",
          answer:
            "2 blocks stick out. That is what longer means, so the whale is 2 blocks longer.",
        },
      ],
    },
    checks: [
      {
        say: "The captain has 12 hats. The cook has 8 hats. How many more hats does the captain have than the cook?",
        expected: { kind: "number", value: 4 },
      },
      {
        say: "A frog jumps 10 blocks. A toad jumps 3 blocks. How many blocks farther does the frog jump?",
        picture: { kind: "numberLine", from: 0, to: 12, marks: [3, 10] },
        expected: { kind: "number", value: 7 },
      },
    ],
    samples: {
      right: [
        "three",
        "3",
        "three blocks longer",
        "um eight then nine ten eleven so it's three",
      ],
      wrong: ["nineteen", "eleven", "eight"],
    },
  },
  {
    id: "place-value-2-002",
    skill: "place-value",
    level: 2,
    ...tapAsk(
      "A ship has 46 rats on it. Then 10 more rats sneak on. How many rats is that?",
      ["47", "50", "36", "*56"]
    ),
    otherWay: "What number do you get when you put 46 and 10 together?",
    hint: "46 is 4 tens and 6 ones. How many tens will there be with one more?",
    answer:
      "Now there are 56 rats. One more ten makes 5 tens, and the 6 ones stay the same.",
    lesson: {
      open: "Counting 10 more, one at a time, takes a while. There is a shortcut. Let's find it.",
      openAgain:
        "Here is another way. Think of full egg boxes that hold 10 eggs each, and some loose eggs. If you get one more full box, the loose eggs don't change. Only the number of boxes does.",
      steps: [
        {
          ask: tapAsk(
            "You have 2 boxes with 10 shells in each. A crab gives you 1 more box of 10. How many boxes do you have now?",
            ["12", "*3", "30"]
          ),
          hint: "Count the boxes, and not the shells.",
          answer: "You have 3 boxes. That is 3 tens, or 30 shells.",
        },
        {
          ask: tapAsk(
            "25 is 2 tens and 5 ones. You put in 1 more ten. What happens to the 5 ones?",
            [
              "They all turn into tens.",
              "They turn into 6.",
              "*They stay the same.",
            ]
          ),
          hint: "The new ten comes in its own full box. Do the loose ones change?",
          answer:
            "They stay the same. Only the tens change, so 25 turns into 35.",
        },
        {
          ask: tapAsk(
            "32 is 3 tens and 2 ones. You put in 1 more ten. What number is it now?",
            ["*42", "33", "52"]
          ),
          hint: "Count the tens again. There is one more of them now.",
          answer: "It is 42. The 3 tens turn into 4 tens, and the 2 ones stay.",
        },
      ],
    },
    prove: tapAsk(
      "An old robot is 71 today. How old will it be 10 years from now?",
      ["72", "*81", "80", "91"]
    ),
    checks: [
      tapAsk(
        "28 bugs live in a log. Then 10 more bugs move in. How many bugs is that?",
        ["*38", "29", "30", "48"]
      ),
      tapAsk(
        "A sub is 63 feet down. It goes down 10 more feet. How many feet down is it now?",
        ["64", "70", "*73", "53"]
      ),
      tapAsk(
        "There are 54 ducks on a lake. Then 10 of them fly away. How many ducks are left?",
        ["53", "*44", "64", "50"]
      ),
    ],
  },
  {
    id: "time-money-2-002",
    skill: "time-money",
    level: 2,
    ...tapAsk("Which of these is the most money?", [
      "9 pennies",
      "3 nickels",
      "*1 quarter",
      "1 dime",
    ]),
    otherWay: "You can keep just one of these. Which would buy you the most?",
    hint: "Don't count the coins. Think about how many cents each kind is worth.",
    answer:
      "1 quarter is the most. It is worth 25 cents. The 9 pennies are just 9 cents.",
    lesson: {
      open: "Coins are sneaky. A big pile of them can be worth less than you think. Let's find out what they are worth.",
      openAgain:
        "Here is another way. Turn every coin into pennies in your head. A nickel is worth 5 pennies, a dime is worth 10, and a quarter is worth 25. Then see which pile of pennies is bigger.",
      steps: [
        {
          ask: tapAsk(
            "A penny is worth 1 cent. How many pennies are worth the same as a dime?",
            ["1", "*10", "5"]
          ),
          hint: "A dime is thin and small, but it is worth more than a nickel.",
          answer: "10 pennies. A dime is worth 10 cents.",
        },
        {
          ask: tapAsk(
            "A nickel is bigger than a dime or a penny. Which of the three is worth the most?",
            ["*a dime", "a nickel", "a penny"]
          ),
          hint: "The biggest coin is not always worth the most.",
          answer:
            "The dime is. It is small, but it is worth 10 cents. The nickel is worth 5.",
        },
        {
          ask: tapAsk(
            "A dime is 10 cents, a nickel is 5 cents, and a penny is 1 cent. Which of these is the most money?",
            ["8 pennies", "3 nickels", "*2 dimes"]
          ),
          hint: "Count dimes by tens. Count nickels by fives.",
          answer:
            "2 dimes are the most. They make 20 cents. 3 nickels make 15, and 8 pennies make just 8.",
        },
      ],
    },
    prove: tapAsk("Which of these is the least money?", [
      "1 nickel",
      "*4 pennies",
      "1 dime",
      "1 quarter",
    ]),
    checks: [
      tapAsk(
        "A robot has some coins in its pockets. Which pocket has the most money?",
        ["6 pennies", "1 nickel", "2 pennies", "*1 dime"]
      ),
      tapAsk("Which of these would buy you the most?", [
        "*2 dimes",
        "2 nickels",
        "2 pennies",
        "1 dime",
      ]),
      tapAsk("A crab has some coins. Which of these is worth the least?", [
        "1 quarter",
        "9 pennies",
        "*1 nickel",
        "3 nickels",
      ]),
    ],
  },
];

const WORLD: Question[] = [
  {
    id: "science-1-002",
    skill: "science",
    level: 1,
    say: "On a sunny day, a dark shape goes everywhere with you. It is your shadow. How does your body make it?",
    otherWay:
      "You step out in the sun, and there is your shadow on the ground. What is your body doing to make that dark shape?",
    expected: {
      kind: "open",
      accept: [
        "it blocks the sun",
        "it blocks the light",
        "it's blocking the sun",
        "it's blocking the light",
        "i block the sun",
        "i block the light",
        "you block the sun",
        "you block the light",
        "my body blocks the sun",
        "my body blocks the light",
        "your body blocks the sun",
        "your body blocks the light",
        "blocking the sun",
        "blocking the light",
        "by blocking the sun",
        "by blocking the light",
        "it stops the light",
        "it stops the sun",
        "i'm in the way",
        "you're in the way",
        "it's in the way",
        "it's in the way of the sun",
        "you get in the way of the sun",
        "the sun can't get through",
        "the sun can't get through you",
        "the sun can't go through you",
        "the light can't get through",
        "the light can't go through me",
        "the sun can't shine through me",
      ],
      mustInclude:
        "Says the body blocks, stops or is in the way of the sun or the light, or that light can't go through. Only saying the sun or the light is close.",
      commonMistakes: [
        "the sun",
        "it comes out of my feet",
        "because it's dark",
        "it follows me",
        "it's stuck to me",
      ],
    },
    hint: "Sunlight comes down in straight lines. What happens when it bumps into you?",
    answer:
      "Your body blocks the sunlight. The light can't get to the ground behind you, and that dark spot is your shadow.",
    lesson: {
      open: "People have played with these dark shapes for a very long time. Let's try it with a lamp.",
      openAgain:
        "Here is another way. Think of an umbrella in the rain. The rain hits the umbrella, so the spot under it stays dry. Light is like that. If something stands in it, there is a spot the light never hits.",
      steps: [
        {
          ask: {
            say: "A lamp shines on a wall. You hold up your hand in front of the lamp. What do you see on the wall?",
            expected: {
              kind: "phrase",
              accept: [
                "a shadow",
                "shadow",
                "my shadow",
                "the shadow",
                "a shadow of my hand",
                "the shadow of my hand",
                "my hand's shadow",
                "a hand shadow",
                "my hand",
                "a hand",
                "the shape of my hand",

                "a dark spot",
                "a dark shape",
              ],
              mustInclude:
                "Says a shadow, a dark spot, or the shape of a hand.",
              commonMistakes: ["nothing", "a picture", "a light"],
            },
          },
          hint: "People do this to make a bunny on the wall.",
          answer: "You see a shadow, and it looks just like your hand.",
        },
        {
          ask: {
            say: "The lamp is on, but its light can't get to that dark spot on the wall. What is in the way?",
            expected: {
              kind: "phrase",
              accept: [
                "my hand",
                "your hand",
                "the hand",
                "a hand",
                "hand",
                "it's my hand",
                "my hand is",
                "your hand is",
                "my hand is in the way",
                "my fingers",
                "me",
              ],
              mustInclude: "Says the hand, or me.",
              commonMistakes: ["the wall", "the lamp", "the dark"],
            },
          },
          hint: "It is at the end of your arm.",
          answer: "Your hand is in the way. It blocks the light.",
        },
        {
          ask: {
            say: "The sun shines on a big tree. Behind the tree, there is a dark spot on the grass. Why can't the sun get to that spot?",
            expected: {
              kind: "open",
              accept: [
                "the tree is in the way",
                "the tree's in the way",
                "the tree is blocking it",
                "the tree is blocking the sun",
                "the tree blocks it",
                "the tree blocks the sun",
                "the tree blocks the light",
                "the tree stops it",
                "because of the tree",
                "because the tree is in the way",
                "because the tree is blocking it",
                "it can't go through the tree",
                "it can't get through the tree",
                "it's blocked",
                "the leaves are in the way",
              ],
              mustInclude: "Says the tree or its leaves are in the way.",
              commonMistakes: [
                "it's night",
                "it's too far",
                "the grass is wet",
              ],
            },
          },
          hint: "Can light go right through wood?",
          answer:
            "The tree is in the way. It blocks the light, and that makes a shadow.",
        },
      ],
    },
    checks: [
      {
        say: "It is a sunny day. A cat naps in a dark spot next to a big truck. Why doesn't the sun shine on the cat?",
        expected: {
          kind: "open",
          accept: [
            "the truck is in the way",
            "the truck's in the way",
            "the truck blocks it",
            "the truck blocks the sun",
            "the truck is blocking it",
            "the truck is blocking the sun",
            "the truck blocks the light",
            "because of the truck",
            "because the truck is in the way",
            "because the truck is blocking it",
            "it's in the truck's shadow",
            "it's in the shadow",
            "the truck makes a shadow",
            "the truck's shadow",
            "it's in the shade",
            "the truck makes shade",
          ],
          mustInclude:
            "Says the truck is in the way or blocks the sun, or that the cat is in its shadow or shade.",
          commonMistakes: [
            "it's night",
            "the cat is asleep",
            "it's cloudy",
            "the cat is hot",
          ],
        },
      },
      {
        say: "A plane flies over you on a sunny day, and a dark plane shape zips across the ground. How does the plane make that shape?",
        expected: {
          kind: "open",
          accept: [
            "it blocks the sun",
            "it blocks the light",
            "it's blocking the sun",
            "it's blocking the light",
            "by blocking the sun",
            "by blocking the light",
            "the plane blocks the sun",
            "the plane blocks the light",
            "the plane is blocking the sun",
            "it's in the way",
            "it's in the way of the sun",
            "it gets in the way of the sun",
            "it's in front of the sun",
            "it goes in front of the sun",
            "the sun can't get through it",
            "the sun can't go through it",
            "the light can't go through it",
          ],
          mustInclude:
            "Says the plane blocks or is in the way of the sun or the light. Only saying it is a shadow is close.",
          commonMistakes: [
            "it's a shadow",
            "it drops paint",
            "it's another plane",
            "with its smoke",
          ],
        },
      },
    ],
    samples: {
      right: [
        "you block the sun",
        "cause I'm in the way",
        "the light can't go through me so it's dark there",
        "um the sun is up there and and then you stand there and it can't get past you",
      ],
      wrong: [
        "it's stuck to my feet",
        "the ground is dirty",
        "it comes out at night",
      ],
    },
  },
  {
    id: "science-1-003",
    skill: "science",
    level: 1,
    ...tapAsk("A huge log and a tiny stone fall in a lake. What happens?", [
      "They both sink.",
      "*Only the stone sinks.",
      "Only the log sinks.",
      "They both float.",
    ]),
    otherWay:
      "Splash goes a great big log. Plip goes a little stone. What do they do in the water?",
    hint: "Don't think about big or small. Think about wood, and think about stone.",
    answer:
      "Only the stone sinks. A log floats, even when it is huge. A stone sinks, even when it is tiny.",
    lesson: {
      open: "This one fools lots of people, because big things look so heavy. Let's drop some things in the water and see.",
      openAgain:
        "Here is another way. Think about what a thing is made of. Wood floats if it is a twig, and it floats if it is a whole tree. Metal and stone like to go down, even in little bits.",
      steps: [
        {
          ask: tapAsk("You drop a stick in a pond. What does it do?", [
            "It sinks fast.",
            "It melts away.",
            "*It stays on top.",
          ]),
          hint: "Think of a stick going down a river. Where do you see it?",
          answer: "It stays on top. Wood is good at floating.",
        },
        {
          ask: tapAsk("You drop a little stone in a pond. What does it do?", [
            "*It goes down.",
            "It stays on top.",
            "It swims away.",
          ]),
          hint: "Plop! Can you still see it?",
          answer: "It goes down, even though it is little.",
        },
        {
          ask: tapAsk(
            "An apple is much bigger than a penny. They both go in a tub of water. Which one sinks?",
            ["the apple", "*the penny", "both of them"]
          ),
          hint: "In an old party game, you grab an apple out of a tub with your teeth. Where is that apple?",
          answer:
            "The penny sinks, and the apple floats. Being bigger does not make a thing sink.",
        },
      ],
    },
    prove: tapAsk(
      "A big beach ball and a little key fall in a pool. What happens?",
      [
        "*Only the key sinks.",
        "Only the ball sinks.",
        "They both sink.",
        "They both float.",
      ]
    ),
    checks: [
      tapAsk("A big pumpkin and a small nail fall in a pond. What happens?", [
        "They both sink.",
        "They both float.",
        "Only the pumpkin sinks.",
        "*Only the nail sinks.",
      ]),
      tapAsk("A leaf and a giant block of ice land on a lake. What happens?", [
        "Only the leaf sinks.",
        "Only the ice sinks.",
        "*They both float.",
        "They both sink.",
      ]),
      tapAsk(
        "A huge anchor and a small metal spoon fall in the sea. What happens?",
        [
          "They both float.",
          "*They both sink.",
          "Only the anchor sinks.",
          "Only the spoon sinks.",
        ]
      ),
    ],
  },
  {
    id: "science-2-002",
    skill: "science",
    level: 2,
    say: "Deep down in the sea, it is always dark. Some fish there make their own light. What could a fish use it for?",
    otherWay:
      "You are a fish, and you live so deep down that it is always dark. How would a light help you?",
    expected: {
      kind: "open",
      accept: [
        "to see",
        "to see in the dark",
        "to see stuff",
        "to see where it's going",
        "so it can see",
        "so they can see",
        "so i can see",
        "i could see",
        "i can see",
        "i could find food",
        "i could find my food",
        "seeing",
        "to find food",
        "to find its food",
        "to look for food",
        "to get food",
        "to catch food",
        "to catch fish",
        "to catch other fish",
        "to trick fish",
        "to trick other fish",
        "to trick the fish",
        "to find other fish",
        "to find its friends",
        "to find friends",
        "to find a mate",
        "to talk to other fish",
        "so its friends can find it",
        "so other fish can see it",
        "to scare other fish",
        "to scare sharks away",
        "it's like a flashlight",
      ],
      mustInclude:
        "Names a use that would help a fish in the dark, such as to see, to find or trick food, to find or signal to other fish, or to scare or confuse an enemy.",
      commonMistakes: [
        "to look pretty",
        "to stay warm",
        "to read",
        "to make it daytime",
      ],
    },
    hint: "Think of a hungry kid in a dark kitchen, with a flashlight.",
    answer:
      "It could use it to see, to find food, or to trick a smaller fish into coming close. Some fish have a light right in front of their teeth!",
    lesson: {
      open: "Not many people have been down there, so we have to use our heads. Let's pretend we are deep sea fish.",
      openAgain:
        "Here is another way. A light can do two jobs. It can help you find things, and it can help others find you. Think about who is looking, and what they are looking for.",
      steps: [
        {
          ask: {
            say: "The sun shines on the top of the sea. Why is it still dark at the bottom?",
            expected: {
              kind: "open",
              accept: [
                "it's too deep",
                "it's so deep",
                "it's really deep",
                "it's deep",
                "because it's deep",
                "because it's so deep",
                "it's too far",
                "it's too far down",
                "it's far away",
                "the sun can't get there",
                "the sun can't reach",
                "the sun can't reach it",
                "the light can't get there",
                "the light can't reach",
                "the light can't go that far",
                "the light doesn't go down there",
                "the sun doesn't go down there",
                "there's too much water",
                "the water blocks it",
                "the water is in the way",
              ],
              mustInclude:
                "Says it is too deep or far, that light can't get there, or that water is in the way.",
              commonMistakes: [
                "it's night",
                "the sun is asleep",
                "the fish turned it off",
              ],
            },
          },
          hint: "Think about how far down the bottom is.",
          answer:
            "It is much too deep. The water soaks up the sunlight before it gets there.",
        },
        {
          ask: {
            say: "You are hungry, and it is dark in the kitchen. You turn on a flashlight. What can you do now?",
            expected: {
              kind: "open",
              accept: [
                "see",
                "i can see",
                "you can see",
                "see the food",
                "see food",
                "see stuff",
                "find food",
                "find the food",
                "find some food",
                "find a snack",
                "find something to eat",
                "get food",
                "get a snack",
                "get something to eat",
                "eat",
                "eat something",
                "look for food",
                "make a snack",
              ],
              mustInclude: "Says see, or find, get or eat food.",
              commonMistakes: ["go to sleep", "nothing", "turn it off"],
            },
          },
          hint: "Which way is the fridge? Now you know!",
          answer: "Now you can see, so you can find something to eat.",
        },
        {
          ask: {
            say: "A little fish in the dark sea swims up to a pretty light. But there is a mouth full of teeth behind the light! What will happen?",
            expected: {
              kind: "open",
              accept: [
                "it gets eaten",
                "it will get eaten",
                "it'll get eaten",
                "he gets eaten",
                "the fish gets eaten",
                "the little fish gets eaten",
                "it gets eated",
                "it eats it",
                "it eats him",
                "it will eat it",
                "it will eat him",
                "it eats the fish",
                "the big fish eats it",
                "the big fish will eat it",
                "chomp",
                "it gets bit",
                "it bites it",
                "it will bite it",
                "it will swim away",
              ],
              mustInclude:
                "Says the little fish gets eaten or bitten, or has to get away.",
              commonMistakes: ["they play", "the light goes out", "nothing"],
            },
          },
          hint: "The big fish is hungry, and its light was a trick.",
          answer:
            "Chomp! It gets eaten. A fish can use a light to trick its food into coming close.",
        },
      ],
    },
    checks: [
      {
        say: "A firefly is a bug that can blink a light. It blinks at other fireflies in the dark. Why would it do that?",
        expected: {
          kind: "open",
          accept: [
            "to talk",
            "to talk to them",
            "to say hi",
            "to say hello",
            "to say i'm here",
            "to say come here",
            "to find a friend",
            "to find friends",
            "to find its friends",
            "to find a mate",
            "to find each other",
            "so they can find it",
            "so they can find each other",
            "so they can see it",
            "so they see it",
            "so they know where it is",
            "to tell them where it is",
            "to show where it is",
            "to call them",
            "to get them to come",
          ],
          mustInclude:
            "Says it is to talk to, call, find or be seen or found by other fireflies.",
          commonMistakes: [
            "it's hot",
            "it's on fire",
            "to stay warm",
            "it's broken",
          ],
        },
      },
      {
        say: "A ship turns on its lights when it sails at night. How do the lights help?",
        expected: {
          kind: "open",
          accept: [
            "so it can see",
            "so they can see",
            "to see",
            "to see in the dark",
            "they can see",
            "they can see where they're going",
            "to see where it's going",
            "so they can see where they're going",
            "so other ships can see it",
            "so other boats can see it",
            "so people can see it",
            "so other ships see it",
            "so it doesn't crash",
            "so it won't crash",
            "so they don't crash",
            "so nobody crashes into it",
            "so no one bumps into it",
            "so it doesn't hit anything",
          ],
          mustInclude:
            "Says it is to see, to be seen, or so that nobody crashes.",
          commonMistakes: [
            "to go fast",
            "to look nice",
            "to scare fish",
            "to stay warm",
          ],
        },
      },
    ],
    samples: {
      right: [
        "to see",
        "so they can find their food",
        "to trick the other fish and eat them",
        "um it's dark so so they need it like a flashlight to find stuff",
      ],
      wrong: ["it's just pretty", "so they stay warm", "because they're fish"],
    },
  },
  {
    id: "places-people-1-002",
    skill: "places-people",
    level: 1,
    ...tapAsk(
      "An old castle had deep water all around it, and just one bridge. What was the water for?",
      [
        "*to keep enemies out",
        "to give ducks a home",
        "to wash all the pots",
        "to sail big ships on",
      ]
    ),
    otherWay:
      "Long ago, people dug a deep ditch around a castle and filled it with water. That was hard work! What did they do it for?",
    hint: "The people in the castle could pull up the bridge. Who would be stuck outside?",
    answer:
      "It was to keep enemies out. With the bridge up, nobody could just walk in. That water is called a moat.",
    lesson: {
      open: "A castle looks fancy, but every part of it had a job to do. Let's find out what some of the parts did.",
      openAgain:
        "Here is another way. People don't do hard work for nothing. So when you see something odd that people built, ask what was bothering them. Then ask how this would fix it.",
      steps: [
        {
          ask: tapAsk(
            "Castle walls were made of stone, and they were very thick. What was good about that?",
            [
              "*They were hard to break.",
              "They were nice and soft.",
              "They were easy to move.",
            ]
          ),
          hint: "What would happen if you gave a wall like that a kick?",
          answer: "They were hard to break, so the people inside were safe.",
        },
        {
          ask: tapAsk(
            "You want to get to the castle door, but the bridge is up. What is in the way?",
            ["a soft bed", "a big dog", "*deep water"]
          ),
          hint: "You would get very wet.",
          answer: "Deep water is in the way, all around the castle.",
        },
        {
          ask: tapAsk(
            "A castle has deep water around it, and a bridge that can go up and down. Enemies are coming! What should the people inside do?",
            ["Wash the bridge.", "*Pull the bridge up.", "Put the bridge down."]
          ),
          hint: "Which one would stop someone from walking in?",
          answer:
            "Pull the bridge up! Then the deep water keeps the enemies out.",
        },
      ],
    },
    prove: tapAsk(
      "A castle had a very tall tower, and somebody stood on top of it all day. What was that person's job?",
      [
        "to feed all the birds",
        "to patch up the roof",
        "*to look out for danger",
        "to hang up the wash",
      ]
    ),
    checks: [
      tapAsk(
        "A lighthouse is a tall tower by the sea, with a very bright light on top. What is the light for?",
        [
          "to help fish go to sleep",
          "*to help ships at night",
          "to keep the tower warm",
          "to make the sea look nice",
        ]
      ),
      tapAsk(
        "Some people live by a river that gets very high. They build their house on tall legs. What do the legs do?",
        [
          "help the house walk",
          "keep the roof clean",
          "let the house swim",
          "*keep the floor dry",
        ]
      ),
      tapAsk(
        "An old ship had a tub way up on its mast, just big enough for a person. What did that person do up there?",
        [
          "*look for land",
          "catch some fish",
          "take a hot bath",
          "steer the ship",
        ]
      ),
    ],
  },
  {
    id: "places-people-2-001",
    skill: "places-people",
    level: 2,
    say: "Long ago, nobody had a fridge. In winter, people cut big blocks of ice from a lake and saved them for summer. What was the ice for?",
    otherWay:
      "It is a hot day, long ago, and there are no fridges yet. But you saved a big block of ice from the winter! What would you use it for?",
    expected: {
      kind: "open",
      accept: [
        "to keep food cold",
        "keep food cold",
        "keeping food cold",
        "to keep the food cold",
        "to keep their food cold",
        "to keep my food cold",
        "to keep things cold",
        "to keep stuff cold",
        "to keep milk cold",
        "to keep the milk cold",
        "to keep meat cold",
        "so the food stays cold",
        "so their food stays cold",
        "so the food doesn't go bad",
        "so the food won't go bad",
        "so their food doesn't go bad",
        "to make a fridge",
        "for a fridge",
        "to use as a fridge",
        "it was like a fridge",
        "for food",
        "for their food",
        "for cold drinks",
        "for drinks",
        "to put in drinks",
        "to put in their drinks",
        "to make drinks cold",
        "to make ice cream",
        "to cool off",
        "to cool down",
        "to stay cool",
      ],
      mustInclude:
        "Says it kept food, drinks or other things cold, or kept food from going bad. Cooling people off is also right.",
      commonMistakes: [
        "to skate on",
        "to make a house",
        "to make a snowman",
        "for the winter",
      ],
    },
    hint: "What do you keep in a fridge, and why do you keep it in there?",
    answer:
      "It kept their food cold all summer, so it didn't go bad. They covered the ice with straw or sawdust so it wouldn't melt too soon.",
    lesson: {
      open: "Cutting ice was a cold, wet job, so they must have had a good reason. Let's work it out.",
      openAgain:
        "Here is another way. Think of a machine you have at home, and the job it does. Now make the machine go away. The job still has to be done! What could do it with no plug and no switch?",
      steps: [
        {
          ask: {
            say: "You leave some milk out on a hot day, and you forget about it. What happens to the milk?",
            expected: {
              kind: "open",
              accept: [
                "it goes bad",
                "goes bad",
                "it gets bad",
                "it will go bad",
                "it turns bad",
                "it spoils",
                "it gets spoiled",
                "it rots",
                "it gets rotten",
                "it goes sour",
                "it gets sour",
                "it gets yucky",
                "it gets gross",
                "it gets stinky",
                "it stinks",
                "it smells bad",
                "it gets warm",
                "it gets hot",
                "you can't drink it",
              ],
              mustInclude:
                "Says it goes bad, sour, smelly or yucky, or gets warm.",
              commonMistakes: ["it freezes", "nothing", "somebody drinks it"],
            },
          },
          hint: "Would you want to take a sip?",
          answer: "It goes bad. Milk has to be cold to stay good.",
        },
        {
          ask: {
            say: "You put the milk in a box with a big block of ice. What does the ice do to the milk?",
            expected: {
              kind: "open",
              accept: [
                "keeps it cold",
                "it keeps it cold",
                "it keeps the milk cold",
                "keeps the milk cold",
                "makes it cold",
                "it makes it cold",
                "it makes the milk cold",
                "it gets cold",
                "it stays cold",
                "cold",
                "keeps it cool",
                "it keeps it cool",
                "it cools it",
                "it cools it down",
                "it freezes it",
                "freezes it",
                "so it doesn't go bad",
              ],
              mustInclude:
                "Says it makes or keeps the milk cold, or stops it going bad.",
              commonMistakes: ["it melts", "makes it wet", "nothing"],
            },
          },
          hint: "Think of what ice does to a drink.",
          answer: "It keeps the milk cold, so the milk stays good.",
        },
        {
          ask: {
            say: "Long ago, people kept food in an ice box, next to a block of ice. What do we have now that does the same job?",
            expected: {
              kind: "phrase",
              accept: [
                "a fridge",
                "fridge",
                "the fridge",
                "a refrigerator",
                "refrigerator",
                "the refrigerator",
                "a freezer",
                "freezer",
                "the freezer",
                "a cooler",
              ],
              mustInclude: "Says a fridge, a freezer or a cooler.",
              commonMistakes: ["a microwave", "a stove", "a lunch box"],
            },
          },
          hint: "It hums, and a light goes on when you open its door.",
          answer: "A fridge does that job now. Both of them keep food cold.",
        },
      ],
    },
    checks: [
      {
        say: "Long ago, houses had no heaters. How could people stay warm in the winter?",
        expected: {
          kind: "open",
          accept: [
            "a fire",
            "fire",
            "make a fire",
            "with a fire",
            "with fire",
            "they made a fire",
            "light a fire",
            "sit by the fire",
            "by the fire",
            "a fireplace",
            "the fireplace",
            "burn wood",
            "a stove",
            "blankets",
            "a blanket",
            "with blankets",
            "lots of blankets",
            "coats",
            "wear a coat",
            "wear coats",
            "warm clothes",
            "wear warm clothes",
            "wear lots of clothes",
            "cuddle",
            "with fur",
          ],
          mustInclude:
            "Names a way to get warm that needs no power, such as a fire, blankets, warm clothes or sitting close together.",
          commonMistakes: [
            "turn on the heat",
            "a heater",
            "go outside",
            "a hair dryer",
          ],
        },
      },
      {
        say: "Long ago, houses had no sinks, and no pipes to bring in water. Where could people get their water?",
        expected: {
          kind: "open",
          accept: [
            "a well",
            "the well",
            "from a well",
            "from the well",
            "a river",
            "the river",
            "from a river",
            "from the river",
            "in the river",
            "a lake",
            "the lake",
            "from a lake",
            "from the lake",
            "a stream",
            "a creek",
            "a pond",
            "from a pond",
            "a spring",
            "rain",
            "the rain",
            "from the rain",
            "rain water",
            "a pump",
          ],
          mustInclude:
            "Names a place water comes from without pipes, such as a well, a river, a lake or rain.",
          commonMistakes: [
            "the bathtub",
            "the store",
            "a water bottle",
            "the hose",
          ],
        },
      },
    ],
    samples: {
      right: [
        "to keep the food cold",
        "so the milk doesn't go bad",
        "it was like their fridge",
        "um they put the ice in a box and then they put the the meat in there so it won't get yucky",
      ],
      wrong: [
        "to go ice skating",
        "to build an igloo",
        "because it was winter",
      ],
    },
  },
];

export const GRADE_1_QUESTIONS: Question[] = [...READING, ...MATH, ...WORLD];

export const GRADE_1_PAGES: Record<string, Page> = {
  "key-details-1-003": {
    about: "why the crab wanted a can",
    page: "A crab with no shell can use a can to stay safe.",
    doodle: "crab",
  },
  "key-details-2-002": {
    about: "who looks after seahorse eggs",
    page: "A seahorse dad carries the eggs in his pouch.",
    doodle: "egg",
  },
  "main-idea-1-002": {
    about: "what the robot story was all about",
    page: "Robots can do many jobs, even on Mars.",
    doodle: "robot",
  },
  "main-idea-2-002": {
    about: "what the crab, the moth and the flat fish all do",
    page: "Many animals stay safe by being hard to see.",
    doodle: "bug",
  },
  "inference-1-002": {
    about: "what Bug was really sitting on",
    page: "A rock that says ribbit is really a frog.",
    doodle: "bug",
  },
  "inference-1-003": {
    about: "how to tell where a story happens",
    page: "Cars look tiny when you look down from a plane.",
    doodle: "plane",
  },
  "inference-2-002": {
    about: "why Mouse went past the cat on his toes",
    page: "Mouse took off his boots so the cat would not hear him.",
    doodle: "paw",
  },
  "vocabulary-1-002": {
    about: "what filthy means",
    page: "Filthy means very, very dirty.",
    doodle: "mop",
  },
  "vocabulary-2-003": {
    about: "what vanished means",
    page: "Vanished means gone, so nobody can see it.",
    doodle: "boat",
  },
  "read-aloud-2-002": {
    about: "reading the story of the robot on the moon",
    page: "The robot on the moon made a dog out of dust.",
    doodle: "moon",
  },
  "add-subtract-1-002": {
    about: "how many legs an ant has",
    page: "An ant has 6 legs, 3 on each side.",
    doodle: "ant",
  },
  "add-subtract-2-001": {
    about: "how to make both sides of a boat the same",
    page: "4 and 3 is the same as 5 and 2.",
    doodle: "boat",
  },
  "word-problems-2-001": {
    about: "how much longer the robot dog is",
    page: "11 is 3 more than 8.",
    doodle: "robot",
  },
  "place-value-2-002": {
    about: "what happens when you add 10",
    page: "When you add 10 to 46, the 6 stays the same.",
    doodle: "blocks",
  },
  "time-money-2-002": {
    about: "which coins are worth the most",
    page: "1 quarter is worth more than 9 pennies.",
    doodle: "star",
  },
  "science-1-002": {
    about: "what makes a shadow",
    page: "A shadow is a dark spot where something blocks the light.",
    doodle: "sun",
  },
  "science-1-003": {
    about: "what sinks and what floats",
    page: "A huge log floats, but a tiny stone sinks.",
    doodle: "drop",
  },
  "science-2-002": {
    about: "why a deep sea fish would want a light",
    page: "Some fish in the dark, deep sea make their own light.",
    doodle: "fish",
  },
  "places-people-1-002": {
    about: "why a castle had water all around it",
    page: "Deep water around a castle kept enemies out.",
    doodle: "house",
  },
  "places-people-2-001": {
    about: "how people kept food cold before fridges",
    page: "Before fridges, people kept food cold with ice from a lake.",
    doodle: "snow",
  },
};

export const GRADE_1_MUDDLES: Muddle[] = [
  {
    questionId: "add-subtract-1-001",
    claim:
      "A bus has 10 seats, and 5 frogs sit down. I counted back, 10, 9, 8, 7, 6. So 6 seats are empty.",
    isRight: false,
    then: {
      say: "How many seats are empty?",
      expected: { kind: "number", value: 5 },
    },
    oh: "Oh! 5. I counted the 10, and I should have started at 9.",
    look: "10 take away 5 is 5.",
  },
  {
    questionId: "word-problems-1-001",
    claim:
      "4 birds sat on a ship. Some more birds came, and then there were 9. I added 4 and 9, so 13 birds came.",
    isRight: false,
    then: {
      say: "How many birds came?",
      expected: { kind: "number", value: 5 },
    },
    oh: "Oh! 5. The first 4 birds were already in the 9.",
    look: "4 birds and 5 more birds make 9 birds.",
  },
  {
    questionId: "place-value-1-001",
    claim:
      "I looked at 19 and 31. The 9 is the biggest part I can see, so 19 is more.",
    isRight: false,
    then: {
      say: "Which number is more?",
      expected: { kind: "number", value: 31 },
    },
    oh: "Oh! 31. It has 3 tens, and 19 has just 1 ten.",
    look: "31 is more than 19.",
  },
  {
    questionId: "place-value-2-002",
    claim:
      "I had 64 shells, and a crab gave me 10 more. I made the 4 go up by one. Now I have 65.",
    isRight: false,
    then: {
      say: "How many shells do I have?",
      expected: { kind: "number", value: 74 },
    },
    oh: "Oh! 74. The tens go up, and the 4 stays the same.",
    look: "64 and 10 more is 74.",
  },
  {
    questionId: "place-value-2-001",
    claim:
      "I have 6 full boxes of 10 shells, and 1 more. I counted 10, 20, 30, 40, 50, 60. So that is 61.",
    isRight: true,
    then: {
      say: "How many shells do I have?",
      expected: { kind: "number", value: 61 },
    },
    oh: "Oh, good! 61. We got the same.",
    look: "6 tens and 1 more make 61.",
  },
  {
    questionId: "add-subtract-2-001",
    claim:
      "One side has 6 ducks and 2 hens. That is 8. The other side has 3 ducks, so it needs 8 more to match.",
    isRight: false,
    then: {
      say: "How many more does the other side need?",
      expected: { kind: "number", value: 5 },
    },
    oh: "Oh! 5. I forgot that 3 ducks were there already.",
    look: "6 and 2 is the same as 3 and 5.",
  },
  {
    questionId: "time-money-2-002",
    claim:
      "I put a nickel next to a dime. The nickel is bigger, so it must be worth more.",
    isRight: false,
    then: {
      say: "Which coin is worth more?",
      expected: {
        kind: "phrase",
        accept: [
          "the dime",
          "a dime",
          "dime",
          "dimes",
          "the dime is",
          "it's the dime",
          "the small one",
          "the little one",
          "the smaller one",
        ],
        mustInclude: "Says the dime, or the smaller coin.",
        commonMistakes: ["the nickel", "they are the same", "a penny"],
      },
    },
    oh: "Oh! The dime. I only looked at how big they are.",
    look: "A dime is worth 10 cents, and a nickel is worth 5 cents.",
  },
  {
    questionId: "time-money-2-001",
    claim:
      "The short hand is between 2 and 3. The long hand points straight down. So I say it is two thirty.",
    isRight: true,
    then: {
      say: "What time is it?",
      picture: { kind: "clock", hour: 2, minute: 30 },
      expected: {
        kind: "phrase",
        accept: [
          "2:30",
          "230",
          "two thirty",
          "2 thirty",
          "it's 2:30",
          "it's two thirty",
          "half past two",
          "half past 2",
          "half after two",
        ],
        mustInclude: "Says 2:30, in any way.",
        commonMistakes: ["3:30", "2 o'clock", "two six", "6:10"],
      },
    },
    oh: "Oh, good! Two thirty. We got the same.",
    look: "The short hand has passed the 2 but not the 3, so it is two thirty.",
  },
  {
    questionId: "science-1-003",
    claim:
      "A coconut is heavy, and a metal fork is light. So in the sea, the coconut sinks and the fork floats.",
    isRight: false,
    then: {
      say: "Which one sinks?",
      expected: {
        kind: "phrase",
        accept: [
          "the fork",
          "a fork",
          "fork",
          "the metal fork",
          "the fork does",
          "the fork sinks",
          "only the fork",
          "it's the fork",
        ],
        mustInclude: "Says the fork, and not the coconut.",
        commonMistakes: ["the coconut", "both", "none of them"],
      },
    },
    oh: "Oh! The fork. I thought heavy things always sink.",
    look: "A big coconut floats, and a little metal fork sinks.",
  },
  {
    questionId: "science-2-001",
    claim:
      "I see the moon at night. So when the sun comes up, the moon must always go away.",
    isRight: false,
    then: {
      say: "When else can you see the moon?",
      expected: {
        kind: "phrase",
        accept: [
          "in the day",
          "the day",
          "day",
          "daytime",
          "in the daytime",
          "during the day",
          "when it's day",
          "in the morning",
          "morning",
          "in the afternoon",
          "when it's light out",
          "when the sun is out",
          "when the sun is up",
        ],
        mustInclude: "Says in the day, or any time when it is light out.",
        commonMistakes: ["at night", "never", "at bedtime"],
      },
    },
    oh: "Oh! In the day. I just never looked up for it.",
    look: "Sometimes you can see the moon in the day, too.",
  },
  {
    questionId: "science-1-002",
    claim:
      "I looked right at a lamp. The light was in front of me, so my shadow was in front of me, too.",
    isRight: false,
    then: {
      say: "Where was my shadow?",
      expected: {
        kind: "phrase",
        accept: [
          "behind you",
          "behind",
          "it was behind you",
          "it's behind you",
          "behind your back",
          "at the back",
          "in the back",
          "in back of you",
          "on the other side",
          "the other side",
          "on the wall behind you",
          "on the floor behind you",
        ],
        mustInclude: "Says behind, at the back, or on the other side.",
        commonMistakes: ["in front", "on the lamp", "under the bed"],
      },
    },
    oh: "Oh! Behind me. I was in the way of the light.",
    look: "Your shadow is on the side away from the light.",
  },
  {
    questionId: "key-details-2-002",
    claim:
      "I read about emperor penguins. The mom goes off to find food. So the dad is the one who keeps the egg warm.",
    isRight: true,
    then: {
      say: "Who keeps the egg warm?",
      expected: {
        kind: "phrase",
        accept: [
          "the dad",
          "dad",
          "a dad",
          "the daddy",
          "daddy",
          "his dad",
          "the father",
          "the dad penguin",
          "the daddy penguin",
          "the dad does",
        ],
        mustInclude: "Says the dad.",
        commonMistakes: ["the mom", "nobody", "the egg"],
      },
    },
    oh: "Oh, good! The dad. We think the same.",
    look: "An emperor penguin dad keeps the egg warm on top of his feet.",
  },
];
