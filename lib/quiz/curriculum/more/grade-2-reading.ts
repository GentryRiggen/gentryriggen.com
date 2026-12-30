import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

const WORDS: Question[] = [
  {
    id: "word-reading-3-001",
    skill: "word-reading",
    level: 3,
    ...tapAsk(
      "These words start and end the same way. Which one says float?",
      ["flat", "flight", "*float", "fleet"],
      { quiet: true }
    ),
    otherWay: "A boat does this on the water. Can you find the word float?",
    hint: "Listen to the middle of float. Two letters work as a team there, and you hear only the O.",
    answer:
      "In float, O and A sit side by side. Together they say O, like in boat.",
    lesson: {
      open: "Only the middles of these words are different, so the middle does all the work. Let's look at some middles.",
      openAgain:
        "Here is another way. When two vowels sit side by side, the first one often says its own name, and the second one keeps quiet. So find the pair, say the name of the first letter, and then read the whole word.",
      steps: [
        {
          ask: tapAsk(
            "Listen to the middle of boat and road. Which two letters make that sound?",
            ["ee", "*oa", "ai"],
            { quiet: true }
          ),
          hint: "You hear an O. Look for the pair that starts with it.",
          answer: "It is O and A. Side by side, they say O.",
        },
        {
          ask: tapAsk(
            "Now listen to the middle of rain and train. Which two letters make that sound?",
            ["*ai", "oa", "ee"],
            { quiet: true }
          ),
          hint: "You hear the name of the very first letter of the alphabet.",
          answer: "It is A and I. Side by side, they say the name of A.",
        },
        {
          ask: tapAsk(
            "Which of these words has the same middle sound as boat?",
            ["feet", "nail", "*soap"],
            { quiet: true }
          ),
          hint: "Look for an O with an A right after it.",
          answer: "Soap does. It has O and A in the middle, just like boat.",
        },
      ],
    },
    prove: tapAsk(
      "Which one of these words says tail?",
      ["tall", "*tail", "tool", "tell"],
      { quiet: true }
    ),
    checks: [
      tapAsk(
        "Which one of these words says toast?",
        ["*toast", "test", "taste", "twist"],
        { quiet: true }
      ),
      tapAsk(
        "Which one of these words says paint?",
        ["pant", "point", "*paint", "pint"],
        { quiet: true }
      ),
      tapAsk(
        "Which one of these words says coach?",
        ["catch", "couch", "cooks", "*coach"],
        { quiet: true }
      ),
    ],
  },
  {
    id: "word-reading-3-002",
    skill: "word-reading",
    level: 3,
    say: "Some of these words have two beats. Can you read the sentence out loud?",
    otherWay:
      "Somebody is saving a snack in a funny place. Read this to me and find out who.",
    passage: "A rabbit hid a muffin inside the pilot's pocket.",
    expected: { kind: "readAloud", targets: ["rabbit", "muffin", "pocket"] },
    hint: "Look for two letters in the middle that are the same. Cut the word between them, and read each half.",
    answer: "It says, a rabbit hid a muffin inside the pilot's pocket.",
    lesson: {
      open: "A long word is only short bits joined together. I'll read a few words, and then you read them back.",
      openAgain:
        "Here is another way. Cover the end of a long word with your finger. Read the first bit. Then slide your finger away and read the rest. Now say both bits, close together.",
      steps: [
        {
          ask: {
            say: "Listen to how it starts. Then read it back to me.",
            passage: "A rabbit hid",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["rabbit"] },
          },
          hint: "The second word has two Bs in the middle. Cut it between them. The end says bit.",
          answer: "It says, a rabbit hid.",
        },
        {
          ask: {
            say: "Here is what was hidden. Listen, then read it back.",
            passage: "a muffin inside",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["muffin"] },
          },
          hint: "Cut the second word between its two Fs. The end says fin, like on a fish.",
          answer: "It says, a muffin inside.",
        },
        {
          ask: {
            say: "And here is where. Listen, then read it back.",
            passage: "the pilot's pocket.",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["pocket"] },
          },
          hint: "The last word has two beats. The first one rhymes with rock.",
          answer: "It says, the pilot's pocket.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new one, all yours. Read it out loud.",
        passage: "The kitten took a ribbon and a button to the picnic.",
        expected: {
          kind: "readAloud",
          targets: ["kitten", "ribbon", "button", "picnic"],
        },
      },
      {
        say: "Try this new sentence. Read it out loud.",
        passage: "A happy puppet had lunch on the carpet.",
        expected: { kind: "readAloud", targets: ["puppet", "carpet"] },
      },
    ],
    samples: {
      right: [
        "A rabbit hid a muffin inside the pilot's pocket.",
        "a rabbit hid a muffin inside the pilots pocket",
        "a rab rabbit hid a muff muffin inside the pilot's pocket",
        "um a rabbit hid a muffin inside the pilot's pocket ha he's gonna get crumbs",
      ],
      wrong: [
        "a rat hid a muff in the pie",
        "the bunny has a muffin",
        "there's a snack in his coat",
      ],
    },
  },
  {
    id: "word-reading-4-001",
    skill: "word-reading",
    level: 4,
    say: "Some of these words have an extra part at the front or the end. Read the sentence out loud.",
    otherWay:
      "This robot is getting ready for a visitor. Read it to me and find out how.",
    passage: "The cheerful robot unlocked the door and refilled the teapot.",
    expected: {
      kind: "readAloud",
      targets: ["cheerful", "unlocked", "refilled", "teapot"],
    },
    hint: "Find the short word you know inside the long one. Read that first, and then put the extra part back on.",
    answer:
      "It says, the cheerful robot unlocked the door and refilled the teapot.",
    lesson: {
      open: "Some words are built out of parts, the way a robot is. Let's take a few apart. I'll read, and then you read it back.",
      openAgain:
        "Here is another way. Put a finger over the first two letters of a long word. Is there a word you know under there? Read that one. Then lift your finger, and start again from the front.",
      steps: [
        {
          ask: {
            say: "Listen to these three words. Then read them back.",
            passage: "The cheerful robot",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["cheerful"] },
          },
          hint: "The second word starts with cheer. The end of it sounds like full.",
          answer:
            "It says, the cheerful robot. Cheerful means full of cheer, so this robot is happy.",
        },
        {
          ask: {
            say: "Now see what the robot did. Listen, then read it back.",
            passage: "unlocked the door",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["unlocked"] },
          },
          hint: "Look for lock in the first word. The two letters in front of it turn it around.",
          answer:
            "It says, unlocked the door. The U and the N at the front mean it isn't locked any more.",
        },
        {
          ask: {
            say: "Here is the last part. Listen, then read it back.",
            passage: "refilled the teapot.",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["refilled", "teapot"] },
          },
          hint: "Look for fill in the first word. The last word is two short words stuck together.",
          answer:
            "It says, refilled the teapot. The R and the E at the front mean the robot filled it again.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new sentence with words built the same way. Read it out loud.",
        passage: "The careful beetle unwrapped a colorful present.",
        expected: {
          kind: "readAloud",
          targets: ["careful", "unwrapped", "colorful"],
        },
      },
      {
        say: "Try this new one, part by part. Read it out loud.",
        passage: "A fearless mouse untied the boat and reopened the gate.",
        expected: {
          kind: "readAloud",
          targets: ["fearless", "untied", "reopened"],
        },
      },
    ],
    samples: {
      right: [
        "The cheerful robot unlocked the door and refilled the teapot.",
        "the cheerful robot unlocked the door and refilled the tea pot",
        "the cheer cheerful robot un unlocked the door and refilled the teapot",
        "okay the cheerful robot unlocked the door and um re refilled the teapot for his friends",
      ],
      wrong: [
        "the cheer robot looked at the door and filled the tea",
        "the happy robot opened a door and got some tea",
        "a robot is making tea",
      ],
    },
  },
  {
    id: "word-reading-4-002",
    skill: "word-reading",
    level: 4,
    ...tapAsk(
      "Two of these words are made of the very same letters. Which one says untied?",
      ["united", "until", "unite", "*untied"],
      { quiet: true }
    ),
    otherWay:
      "My shoelace keeps coming loose. Can you find the word untied for me?",
    hint: "Say untied slowly. After the U and the N, you hear the word tie. Which word has T, I, E in that order?",
    answer:
      "Untied has T, I, E in the middle, just like the word tie. United has the same letters in another order.",
    lesson: {
      open: "Some words are made of the same letters in a new order. They trick everybody now and then. Let's look closely.",
      openAgain:
        "Here is another way. Don't swallow the whole word in one gulp. Put your finger under it, and slide along one sound at a time. When a letter comes too early or too late, it's the wrong word.",
      steps: [
        {
          ask: tapAsk(
            "A shorter word is hiding in the middle of untied. Which one is it?",
            ["*tie", "tin", "ten"],
            { quiet: true }
          ),
          hint: "It's what you do with a shoelace.",
          answer:
            "It is tie. The U and the N in front turn it around, so untied means not tied.",
        },
        {
          ask: tapAsk(
            "Here are some more look-alikes. Which one says quiet?",
            ["quite", "*quiet", "quit"],
            { quiet: true }
          ),
          hint: "Say it slowly. It has two beats, and the T comes at the very end.",
          answer:
            "Quiet ends with E, T. In quite, those letters are the other way around.",
        },
        {
          ask: tapAsk(
            "And which of these says begin?",
            ["being", "bring", "*begin"],
            { quiet: true }
          ),
          hint: "The end of it rhymes with pin.",
          answer:
            "Begin ends with I, N. Being has the same letters, but it ends with I, N, G.",
        },
      ],
    },
    prove: tapAsk(
      "Which one of these words says tired?",
      ["tried", "*tired", "tied", "trade"],
      { quiet: true }
    ),
    checks: [
      tapAsk(
        "Which one of these words says slime?",
        ["smile", "slim", "*slime", "miles"],
        { quiet: true }
      ),
      tapAsk(
        "Which one of these words says left?",
        ["*left", "felt", "lift", "leaf"],
        { quiet: true }
      ),
      tapAsk(
        "Which one of these words says clam?",
        ["calm", "claim", "clap", "*clam"],
        { quiet: true }
      ),
    ],
  },
];

const ALOUD: Question[] = [
  {
    id: "read-aloud-3-001",
    skill: "read-aloud",
    level: 3,
    say: "This is a story about a very proud captain. Can you read it out loud to me?",
    otherWay:
      "Here is a story from the sea. Read it to me, and give the captain a voice of his own.",
    passage:
      "A snail was the captain of a small boat. “Full speed ahead!” he shouted. The boat did not move. It was tied to a tree. The snail still had a great trip.",
    expected: { kind: "readAloud" },
    hint: "If a word stops you, say the first part, then add the rest. Take a breath at every period.",
    answer:
      "It says, a snail was the captain of a small boat. “Full speed ahead!” he shouted. The boat did not move. It was tied to a tree. The snail still had a great trip.",
    lesson: {
      open: "Let's sail through it together. I'll read a bit first, and then you read the same bit.",
      openAgain:
        "Here is another way. Every period is like a red light. Read up to it, stop, and take a breath. Then go on to the next one. Short trips are easier than one long one.",
      steps: [
        {
          ask: {
            say: "Listen to how it starts. Then read it back to me.",
            passage: "A snail was the captain of a small boat.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The longest word is the boss of a boat. It starts with cap.",
          answer: "It says, a snail was the captain of a small boat.",
        },
        {
          ask: {
            say: "Now the captain talks. Listen, then read it back.",
            passage: "“Full speed ahead!” he shouted.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The little marks go around the words he says. The last word starts with S and H.",
          answer: "It says, full speed ahead, he shouted.",
        },
        {
          ask: {
            say: "Here is how it ends. Listen, then read it back.",
            passage: "The snail still had a great trip.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The word before trip has a tricky middle. It rhymes with late.",
          answer: "It says, the snail still had a great trip.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, all yours. Read it out loud.",
        passage:
          "Two frogs found a red balloon. They blew and blew until it was as big as a house. Then a bird sat on it. Pop! The frogs ended up in a tree.",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "The moon robot rolled up a hill and took a picture of the Earth. “I can see my house from here,” it said.",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "A snail was the captain of a small boat. Full speed ahead, he shouted. The boat did not move. It was tied to a tree. The snail still had a great trip.",
        "a snail was the captain of a small boat full speed ahead he shouted the boat didn't move it was tied to a tree the snail still had a great trip",
        "a snail was the cap captain of a small boat full speed ahead he shouted the boat did not move it was tied to a tree the snail still had a grape trip",
        "um a snail was the captain of a small boat full full speed ahead he sh shouted the boat did not move it was tied to a a tree the snail still had a great trip",
      ],
      wrong: [
        "a snail had a boat and it was stuck",
        "the small captain had a boat and he should go but it was a tree",
        "it's about a snail who wants to go fast",
      ],
    },
  },
  {
    id: "read-aloud-3-002",
    skill: "read-aloud",
    level: 3,
    say: "This one is true, and it's about an animal in the sea. Can you read it out loud to me?",
    otherWay:
      "How do you nap in the sea? Read this out loud, as if you were telling somebody who doesn't know.",
    passage:
      "Sea otters sleep on their backs in the water. They wrap long seaweed around them so they do not drift off. Some otters even hold paws!",
    expected: { kind: "readAloud" },
    hint: "One long word is two short words stuck together. Find the first short word, and then the next one.",
    answer:
      "It says, sea otters sleep on their backs in the water. They wrap long seaweed around them so they do not drift off. Some otters even hold paws!",
    lesson: {
      open: "This page has a nice surprise at the end. Let's get there a bit at a time. I go first, and then you.",
      openAgain:
        "Here is another way. Read a sentence slowly, just to find out what the words are. Then read it one more time, the way you would tell it to a friend. The second time feels much easier.",
      steps: [
        {
          ask: {
            say: "Listen to the first bit. Then read it back to me.",
            passage: "Sea otters sleep on their backs",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The second word has two Ts in the middle. Cut it between them.",
          answer: "It says, sea otters sleep on their backs.",
        },
        {
          ask: {
            say: "Here is why they wrap up. Listen, then read it back.",
            passage: "so they do not drift off.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The longest word starts with D and R. Say them close together.",
          answer: "It says, so they do not drift off.",
        },
        {
          ask: {
            say: "And here is the sweet part. Listen, then read it back.",
            passage: "Some otters even hold paws!",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word is what a cat walks on.",
          answer: "It says, some otters even hold paws!",
        },
      ],
    },
    checks: [
      {
        say: "Here is another true one, all yours. Read it out loud.",
        passage:
          "A blue whale is the biggest animal on Earth. It can be longer than two school buses. But the food it eats is tiny!",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new page about a bird. Read it out loud.",
        passage:
          "A woodpecker taps on a tree to find bugs. It has a very long tongue. When the tongue is not in use, it curls back around the bird's skull!",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "Sea otters sleep on their backs in the water. They wrap long seaweed around them so they do not drift off. Some otters even hold paws!",
        "see otters sleep on their backs in the water they wrap long sea weed around them so they do not drift off some otters even hold paws",
        "sea otters sleep on their backs in the water they wrap a long seaweed around them so they don't drift off some otters even hold paws",
        "sea ot otters sleep on their backs in the water um they wrap long seaweed around them so they do not drift dr drift off some otters even hold pause aww",
      ],
      wrong: [
        "otters live in the sea and they sleep",
        "see others sleep on the water they went along the sea",
        "it's about otters who hold hands",
      ],
    },
  },
  {
    id: "read-aloud-4-001",
    skill: "read-aloud",
    level: 4,
    say: "This story has a surprise in it. Read it out loud, and let me hear when you find it.",
    otherWay:
      "Pretend this is a radio show, and you are the star. Read the story out loud.",
    passage:
      "The smallest robot in the button factory had one job. It counted buttons. One night, a button got up and walked off on six tiny legs. The robot thought about this for a long time. Then it wrote, “One of the buttons was a ladybug.”",
    expected: { kind: "readAloud" },
    hint: "Slow down at the long words, and take them one beat at a time. The marks near the end go around what the robot wrote.",
    answer:
      "It says, the smallest robot in the button factory had one job. It counted buttons. One night, a button got up and walked off on six tiny legs. The robot thought about this for a long time. Then it wrote, “One of the buttons was a ladybug.”",
    lesson: {
      open: "Reading a story to somebody takes some practice, even for grown-ups. Let's warm up on the tricky bits. I'll read each one first.",
      openAgain:
        "Here is another way. Read it once in a whisper, just for you, and notice which words slow you down. Say those words three times each. Then read the whole story out loud.",
      steps: [
        {
          ask: {
            say: "Listen to how it begins. Then read it back.",
            passage: "The smallest robot in the button factory",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word has three beats. It starts with fact.",
          answer: "It says, the smallest robot in the button factory.",
        },
        {
          ask: {
            say: "Now something odd happens. Listen, then read it back.",
            passage: "a button got up and walked off on six tiny legs.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "There is a quiet L in walked. Don't say it.",
          answer: "It says, a button got up and walked off on six tiny legs.",
        },
        {
          ask: {
            say: "Here is what the robot wrote down. Listen, then read it back.",
            passage: "“One of the buttons was a ladybug.”",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word is two short words stuck together. The second one is bug.",
          answer: "It says, one of the buttons was a ladybug.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, all yours. Read it out loud.",
        passage:
          "The pilot looked out of her window and saw a goose. The goose looked back at her. For a mile they flew side by side. Then the goose turned left, and the pilot waved goodbye.",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "The old bus makes a noise for every kind of weather. It hums when it is sunny, coughs in the rain and sneezes in the snow. Today it did all three, so nobody knew which hat to take.",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "The smallest robot in the button factory had one job. It counted buttons. One night, a button got up and walked off on six tiny legs. The robot thought about this for a long time. Then it wrote, one of the buttons was a ladybug.",
        "the smallest robot in the button factory had one job it counted buttons one night a button got up and walked off on six tiny legs the robot thought about this for a long time then it wrote one of the buttons was a lady bug",
        "the smallest robot in the button factory had a job it counted buttons one night a button got up and walked off on six tiny legs the robot thought about it for a long time then it wrote one of the buttons was a ladybug",
        "the small smallest robot in the button fac factory had one job it counted buttons one night a button got up and walk walked off on six tiny legs um the robot thought about this for a long time then it wrote one of the buttons was a ladybug ha it was a bug",
      ],
      wrong: [
        "the robot counts buttons and one is a bug",
        "the small robot in the store had a job one night the button walked and the robot wrote it",
        "it's about a robot who finds a ladybug at work",
      ],
    },
  },
];

const DETAILS: Question[] = [
  {
    id: "key-details-3-001",
    skill: "key-details",
    level: 3,
    say: "Why did the captain shut off the engine?",
    otherWay:
      "The boat was going along just fine. So what made the captain stop the engine?",
    passage:
      "Mina wanted to hear a whale. She let a microphone down into the sea and put on her headphones. All she could hear was the boat going chug, chug, chug. The captain shut off the engine. Then Mina heard a song!",
    expected: {
      kind: "open",
      accept: [
        "it was too loud",
        "it was loud",
        "because it was too loud",
        "because it was loud",
        "it was too noisy",
        "it was noisy",
        "the engine was too loud",
        "the engine was loud",
        "the boat was too loud",
        "the boat was loud",
        "it made too much noise",
        "it was making noise",
        "so she could hear",
        "so mina could hear",
        "so she could hear the whale",
        "so mina could hear the whale",
        "so mina can hear the whale",
        "so they could hear the whale",
        "to hear the whale",
        "so she could hear the song",
        "to make it quiet",
        "so it would be quiet",
        "so it's quiet",
        "she couldn't hear",
        "she couldn't hear the whale",
      ],
      mustInclude:
        "Says the engine was loud, or that it was so that Mina could hear the whale. Only saying it was to stop the boat is close.",
      commonMistakes: [
        "to stop the boat",
        "they were home",
        "it was broken",
        "it ran out of gas",
        "they saw a whale",
      ],
    },
    hint: "Look at the sentence just before that. What was coming through the headphones?",
    answer:
      "The engine was so loud that Mina could only hear the boat. With it off, she could hear the whale sing.",
    lesson: {
      open: "Let's go along on this trip and keep our ears open. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. When somebody does something in a story, look for the trouble that comes just before it. What they do next is how they fix it.",
      steps: [
        {
          ask: {
            say: "What did Mina want to hear?",
            passage: "Mina wanted to hear a whale.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "a whale",
                "whale",
                "the whale",
                "whales",
                "a whale song",
                "a whale singing",
              ],
              mustInclude: "Says a whale.",
              commonMistakes: ["the boat", "music", "the captain"],
            },
          },
          hint: "It lives in the sea, and it's one of the biggest animals there is.",
          answer: "She wanted to hear a whale.",
        },
        {
          ask: {
            say: "She put on her headphones. What did she hear?",
            passage: "All she could hear was the boat going chug, chug, chug.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "the boat",
                "a boat",
                "just the boat",
                "only the boat",
                "chug chug chug",
                "chug chug",
                "chugging",
                "the engine",
                "the motor",
                "the boat going chug",
                "the noise of the boat",
              ],
              mustInclude: "Says the boat, its engine or the chugging noise.",
              commonMistakes: ["a whale", "a song", "nothing"],
            },
          },
          hint: "It was a noise, and it wasn't what she hoped for.",
          answer: "She heard the boat. Its engine was going chug, chug, chug.",
        },
        {
          ask: {
            say: "A friend is whispering to you, and a blender is buzzing right next to you. What would you do about the blender?",
            expected: {
              kind: "open",
              accept: [
                "turn it off",
                "i would turn it off",
                "turn off the blender",
                "shut it off",
                "switch it off",
                "stop it",
                "make it stop",
                "stop the blender",
                "unplug it",
                "i'd turn it off",
                "move away from it",
                "go away from it",
                "go somewhere quiet",
              ],
              mustInclude:
                "Says to turn it off or stop it, or to get away from it.",
              commonMistakes: [
                "nothing",
                "make a smoothie",
                "listen to it",
                "turn it up",
              ],
            },
          },
          hint: "You can't hear one word that your friend says!",
          answer:
            "You would turn it off. The captain did the same thing with the engine.",
        },
      ],
    },
    checks: [
      {
        say: "Why did Leo take off his shoe?",
        passage:
          "Leo was walking in the park. Something in his shoe poked him with every step. He sat down, took the shoe off and shook it. Out fell a tiny toy dinosaur!",
        expected: {
          kind: "open",
          accept: [
            "something was in it",
            "there was something in it",
            "something was in his shoe",
            "there was something in his shoe",
            "something poked him",
            "something was poking him",
            "it was poking him",
            "it poked him",
            "a dinosaur was in it",
            "there was a dinosaur in it",
            "there was a dinosaur in his shoe",
            "a toy was in it",
            "there was a toy in it",
            "a toy dinosaur",
            "a dinosaur",
            "to get it out",
            "to see what was in it",
            "to shake it out",
          ],
          mustInclude: "Says something was in it, or was poking him.",
          commonMistakes: [
            "he was tired",
            "his feet were hot",
            "it was too small",
            "he was home",
          ],
        },
      },
      {
        say: "Why did the bees go back in?",
        passage:
          "The bees were ready to go out and look for flowers. Then rain began to fall. To a bee, one drop is huge! They all went back in to wait.",
        expected: {
          kind: "open",
          accept: [
            "the rain",
            "rain",
            "because of the rain",
            "it was raining",
            "because it was raining",
            "it's raining",
            "it started raining",
            "it started to rain",
            "it rained",
            "so they don't get wet",
            "so they won't get wet",
            "so they wouldn't get wet",
            "they don't want to get wet",
            "they would get wet",
            "the drops are too big",
            "the drops were too big",
            "the drops are huge",
          ],
          mustInclude: "Says it was the rain, or so they wouldn't get wet.",
          commonMistakes: [
            "they were tired",
            "it was night",
            "a bear came",
            "to make honey",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it was too loud",
        "so she could hear the whale",
        "cause the boat was noisy",
        "um because the engine goes chug chug and and she can't hear the whale when it's on",
      ],
      wrong: [
        "because they got there",
        "the engine was broken",
        "to catch a fish",
      ],
    },
  },
  {
    id: "key-details-3-002",
    skill: "key-details",
    level: 3,
    say: "How does this spider know that a bug is there?",
    otherWay:
      "The door is shut, and the spider can't look out. So how can she tell that a bug has come?",
    passage:
      "A trapdoor spider lives in a hole. She makes a door for it out of silk and dirt. Then she waits under the door with her feet on some silk threads. When a bug walks by, it bumps a thread. Out jumps the spider!",
    expected: {
      kind: "open",
      accept: [
        "she feels it",
        "she can feel it",
        "she feels it with her feet",
        "with her feet",
        "her feet feel it",
        "the thread moves",
        "the threads move",
        "the thread shakes",
        "the threads shake",
        "the silk moves",
        "the silk shakes",
        "she feels the thread move",
        "she feels the threads move",
        "she feels the thread",
        "she feels the threads",
        "she feels the silk move",
        "it bumps a thread",
        "it bumps the thread",
        "the bug bumps a thread",
        "the bug bumps the thread",
        "it touches the thread",
        "the bug touches the thread",
        "the bug touches the silk",
        "she feels the bug",
      ],
      mustInclude:
        "Says the bug bumps or moves a thread, or that she feels it with her feet.",
      commonMistakes: [
        "she sees it",
        "she hears it",
        "she smells it",
        "she looks out",
        "it knocks on the door",
      ],
    },
    hint: "What are her feet doing while she waits? Find that part, and then read what comes next.",
    answer:
      "The bug bumps a silk thread, and the thread moves. The spider feels that with her feet.",
    lesson: {
      open: "This spider is a clever one. Let's sneak up on her, a bit at a time. I'll read to you.",
      openAgain:
        "Here is another way. The question starts with how, so look for the place where it happens. Find the bug in the story. What does it do by mistake? Then see who finds out.",
      steps: [
        {
          ask: {
            say: "What are the spider's feet on?",
            passage:
              "Then she waits under the door with her feet on some silk threads.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "silk threads",
                "silk",
                "threads",
                "a thread",
                "the threads",
                "the silk",
                "silk thread",
                "some threads",
                "string",
                "strings",
                "a web",
                "her web",
              ],
              mustInclude: "Says silk, threads, strings or a web.",
              commonMistakes: ["the door", "the dirt", "the bug"],
            },
          },
          hint: "They are long and thin, and a spider makes them herself.",
          answer: "Her feet are on some silk threads.",
        },
        {
          ask: {
            say: "What do you think the thread does when a bug bumps it?",
            passage: "When a bug walks by, it bumps a thread.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "it moves",
                "it shakes",
                "it wiggles",
                "it wobbles",
                "it jiggles",
                "it bounces",
                "it vibrates",
                "it shakes a little",
                "it moves a little",
                "it pulls",
                "moves",
                "shakes",
              ],
              mustInclude: "Says it moves, shakes or wiggles.",
              commonMistakes: ["nothing", "it rings", "it catches fire"],
            },
          },
          hint: "Think of what a guitar string does when you touch it.",
          answer: "It moves, and it moves all the way down to the spider.",
        },
        {
          ask: {
            say: "You and a friend each hold one end of a rope. Your eyes are shut, and your friend shakes the rope. How can you tell?",
            expected: {
              kind: "open",
              accept: [
                "i feel it",
                "you feel it",
                "i can feel it",
                "you can feel it",
                "i would feel it",
                "feel it",
                "by feeling it",
                "it moves",
                "the rope moves",
                "it shakes",
                "my hand feels it",
                "my hand moves",
                "with my hands",
                "with my hand",
                "it moves in my hand",
              ],
              mustInclude: "Says you feel it, or that the rope moves.",
              commonMistakes: ["i see it", "i can't", "he tells me"],
            },
          },
          hint: "Your eyes are no use here. What about your hand?",
          answer:
            "You feel it in your hand. The spider does the same thing with her feet.",
        },
      ],
    },
    checks: [
      {
        say: "How does this mole find a worm?",
        passage:
          "The star-nosed mole lives in dark, wet tunnels. It can hardly see at all. On its nose is a ring of tiny pink feelers, like a star. The mole taps the ground with them, very fast, until it touches a worm.",
        expected: {
          kind: "open",
          accept: [
            "with its nose",
            "its nose",
            "with his nose",
            "it uses its nose",
            "it feels with its nose",
            "it feels it with its nose",
            "it feels it",
            "it feels for it",
            "by feeling",
            "it taps the ground",
            "it taps the ground with its nose",
            "it taps with its nose",
            "it touches it",
            "it touches it with its nose",
            "with its feelers",
            "with the feelers",
            "with its star",
            "by touching",
          ],
          mustInclude:
            "Says with its nose or feelers, or by feeling, touching or tapping. Only smelling is close.",
          commonMistakes: [
            "it sees it",
            "it listens",
            "it digs",
            "it waits for one",
          ],
        },
      },
      {
        say: "How does the chick know which penguin is its dad?",
        passage:
          "A penguin dad comes back from the sea with food. There are hundreds of chicks on the ice, and all the dads look the same. So he calls. His own chick knows the sound, and it calls back.",
        expected: {
          kind: "open",
          accept: [
            "the sound",
            "by the sound",
            "it knows the sound",
            "he calls",
            "his call",
            "by his call",
            "it knows his call",
            "his voice",
            "by his voice",
            "it knows his voice",
            "it hears him",
            "it hears his voice",
            "it hears his call",
            "it hears the sound",
            "he makes a sound",
            "it listens",
          ],
          mustInclude: "Says it knows his call, voice or sound.",
          commonMistakes: [
            "it sees him",
            "he looks different",
            "he has food",
            "it smells him",
          ],
        },
      },
    ],
    samples: {
      right: [
        "she feels it with her feet",
        "the thread moves",
        "cause it touches the string",
        "um the bug bumps the the silk thing and then she feels it move",
      ],
      wrong: ["she sees it", "she peeks out the door", "it knocks"],
    },
  },
  {
    id: "key-details-4-001",
    skill: "key-details",
    level: 4,
    say: "Why didn't a person go up first?",
    otherWay:
      "The brothers could have climbed in themselves. Why did they send a sheep, a duck and a rooster?",
    passage:
      "In 1783, two brothers in France made a huge balloon and filled it with hot air. Nobody knew if it was safe to breathe up that high. So the first riders were a sheep, a duck and a rooster. They flew for about eight minutes and came down in some woods. The sheep was fine. It was looking for lunch.",
    expected: {
      kind: "open",
      accept: [
        "nobody knew if it was safe",
        "they didn't know if it was safe",
        "to see if it was safe",
        "to see if it's safe",
        "to make sure it was safe",
        "to find out if it was safe",
        "to check if it was safe",
        "to test if it was safe",
        "in case it wasn't safe",
        "it might not be safe",
        "maybe it wasn't safe",
        "to see if you can breathe",
        "to see if you could breathe",
        "to see if you can breathe up there",
        "to see if they could breathe",
        "they didn't know if you could breathe",
        "they didn't know if you can breathe up there",
        "nobody knew if you could breathe up there",
        "to try it out",
        "to try it first",
        "to test it",
        "it was too dangerous",
        "it could be dangerous",
        "it might be dangerous",
      ],
      mustInclude:
        "Says nobody knew if it was safe, or if you could breathe up there, or that the animals were to try it out.",
      commonMistakes: [
        "they liked animals",
        "people were too heavy",
        "ducks can fly",
        "the sheep was hungry",
        "there was no room",
      ],
    },
    hint: "Find the sentence that begins with nobody. What was the big question about the air?",
    answer:
      "Nobody knew if it was safe to breathe up that high. The animals tried it first, and they were fine.",
    lesson: {
      open: "This really happened, and it must have looked very funny. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Put yourself in the story. You are standing next to that balloon, and nobody has ever gone up in one. What would you want to find out before you climb in?",
      steps: [
        {
          ask: {
            say: "What did nobody know yet?",
            passage: "Nobody knew if it was safe to breathe up that high.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "if it was safe",
                "if it's safe",
                "if it was safe up there",
                "if it was safe up high",
                "if it was safe to breathe",
                "if it was safe to breathe up there",
                "if it was safe to breathe up that high",
                "if you could breathe",
                "if you can breathe",
                "if you can breathe up there",
                "if you could breathe up there",
                "if people could breathe",
                "if they could breathe",
                "if there was air",
              ],
              mustInclude:
                "Says if it was safe, or if you could breathe up there.",
              commonMistakes: [
                "how to fly",
                "how to make a balloon",
                "where it would land",
              ],
            },
          },
          hint: "It's about the air up there. What do you do with air all day long?",
          answer: "They didn't know if it was safe to breathe up that high.",
        },
        {
          ask: {
            say: "There were three riders. Which of them can't fly without a balloon at all?",
            passage: "So the first riders were a sheep, a duck and a rooster.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "the sheep",
                "a sheep",
                "sheep",
                "the sheep can't",
                "it's the sheep",
                "only the sheep",
              ],
              mustInclude: "Says the sheep.",
              commonMistakes: ["the duck", "the rooster", "all of them"],
            },
          },
          hint: "Two of them have feathers. Who has wool?",
          answer:
            "The sheep. It lives on the ground, just like people, so it was a good one to try.",
        },
        {
          ask: {
            say: "The animals came back down. What did that tell the brothers?",
            passage: "The sheep was fine. It was looking for lunch.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "it was safe",
                "it's safe",
                "that it was safe",
                "that it's safe",
                "it was safe up there",
                "that it was safe up there",
                "people can go up",
                "people could go up",
                "people can go",
                "people could go too",
                "they could go up",
                "they can go up",
                "you can breathe up there",
                "you could breathe up there",
                "that you can breathe up there",
                "it works",
                "it worked",
                "the balloon works",
              ],
              mustInclude:
                "Says it was safe, that you can breathe up there, or that people could go up too.",
              commonMistakes: [
                "sheep are hungry",
                "it was not safe",
                "sheep can fly",
              ],
            },
          },
          hint: "The sheep felt well enough to eat. What could the brothers try next?",
          answer:
            "It told them it was safe up there. Before the year was over, people went up too!",
        },
      ],
    },
    checks: [
      {
        say: "What was the cat's main job on the ship?",
        passage:
          "Long ago, nearly every sailing ship had a cat. Sailors kept their bread and rope down below, where it was dark. Rats and mice chewed on all of it. A good cat put an end to that. It was also very nice and warm to sleep next to.",
        expected: {
          kind: "open",
          accept: [
            "to catch mice",
            "catch mice",
            "catching mice",
            "to catch rats",
            "catch rats",
            "catching rats",
            "to catch rats and mice",
            "to catch the rats and mice",
            "to catch the mice",
            "to catch the rats",
            "to eat the mice",
            "to eat the rats",
            "to chase the mice",
            "to chase the rats",
            "to get rid of the mice",
            "to get rid of the rats",
            "to stop the rats",
            "to keep the mice away",
            "to keep the rats away",
            "to keep the rats and mice away",
            "to hunt mice",
            "to save the food",
          ],
          mustInclude:
            "Says it caught, chased or kept off the rats or mice, or saved the food or rope from them.",
          commonMistakes: [
            "to keep them warm",
            "to sleep",
            "to play",
            "to catch fish",
          ],
        },
      },
      {
        say: "Why did the astronauts leave their boots on the moon?",
        passage:
          "When the first astronauts left the moon, they wanted to bring home bags of heavy rocks. But their little ship could only lift so much. So they threw out things they were done with, even their moon boots. The boots are still up there!",
        expected: {
          kind: "open",
          accept: [
            "the ship was too heavy",
            "it was too heavy",
            "to make the ship lighter",
            "to make it lighter",
            "so the ship was lighter",
            "so it wouldn't be too heavy",
            "so it's not too heavy",
            "because of the rocks",
            "the rocks were heavy",
            "to bring the rocks",
            "so they could bring the rocks",
            "so they could take the rocks",
            "to make room for the rocks",
            "for the rocks",
            "they had too much stuff",
            "they had too much",
            "the ship could only lift so much",
            "they were done with them",
            "they didn't need them",
            "they didn't need them anymore",
          ],
          mustInclude:
            "Says the ship could only lift so much, that it was to bring the rocks, or that they didn't need the boots any more.",
          commonMistakes: [
            "they forgot them",
            "they were dirty",
            "for the next people",
            "they were too small",
          ],
        },
      },
    ],
    samples: {
      right: [
        "to see if it was safe",
        "cause they didn't know if you could breathe up there",
        "in case something went wrong",
        "um nobody ever did it before and and maybe there's no air so the sheep went first",
      ],
      wrong: [
        "because the sheep wanted to",
        "people were too big",
        "so the duck could fly",
      ],
    },
  },
  {
    id: "key-details-4-002",
    skill: "key-details",
    level: 4,
    ...tapAsk(
      "You see a gray tail in the sea, and it goes up and down. What is it?",
      ["a shark", "*a dolphin", "both of them", "you can't tell"],
      {
        passage:
          "Dolphins and sharks can both be gray, and both have a fin on top. But a shark is a fish, and it breathes under water. A dolphin has to come up for air. Look at the tail, too. A shark's tail goes side to side. A dolphin's tail goes up and down.",
      }
    ),
    otherWay:
      "Look at that tail! It isn't going side to side. It's going up and down. Who is it?",
    hint: "There are two sentences about tails near the end. Read them one more time.",
    answer:
      "It is a dolphin. A dolphin's tail goes up and down, and a shark's tail goes side to side.",
    lesson: {
      open: "These two get mixed up all the time, even by grown-ups at the beach. Let's sort them out.",
      openAgain:
        "Here is another way. Make two lists in your head, one for each animal. When you read a fact, ask which list it goes on. If it goes on both lists, it can't help you tell them apart.",
      steps: [
        {
          ask: tapAsk(
            "What can be the same about a dolphin and a shark?",
            ["how they swim", "*their color", "how they breathe"],
            {
              passage:
                "Dolphins and sharks can both be gray, and both have a fin on top. But a shark is a fish, and it breathes under water.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the word both.",
          answer: "Their color. They can both be gray.",
        },
        {
          ask: tapAsk(
            "Which one has to come up for air?",
            ["the shark", "both of them", "*the dolphin"],
            {
              passage:
                "But a shark is a fish, and it breathes under water. A dolphin has to come up for air.",
              hearFirst: true,
            }
          ),
          hint: "One of them is a fish. It's the other one.",
          answer: "The dolphin does. A shark can breathe under water.",
        },
        {
          ask: tapAsk(
            "Which way does a shark's tail go?",
            ["*side to side", "up and down", "round and round"],
            {
              passage:
                "A shark's tail goes side to side. A dolphin's tail goes up and down.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the shark, and stop there.",
          answer:
            "Side to side. So when a tail goes the other way, it isn't a shark.",
        },
      ],
    },
    prove: tapAsk(
      "You find a small animal with dry, bumpy skin. What is it most likely to be?",
      ["a frog", "a fish", "*a toad", "a duck"],
      {
        passage:
          "Most frogs have smooth, wet skin and long legs for jumping. Most toads have dry, bumpy skin and short legs, so they take little hops. Both of them eat bugs.",
      }
    ),
    checks: [
      tapAsk(
        "This one has its mouth shut, and you can still see lots of its bottom teeth. What is it?",
        ["*a crocodile", "an alligator", "both of them", "neither one"],
        {
          passage:
            "Crocodiles and alligators look a lot alike. But an alligator has a wide nose, and a crocodile's nose is thin. And when a crocodile shuts its mouth, you can still see many of its bottom teeth. An alligator's are hidden.",
        }
      ),
      tapAsk(
        "What is the same about butterflies and moths?",
        ["when they fly", "how they rest", "*where they eat", "how they sleep"],
        {
          passage:
            "Many butterflies and moths get food from flowers. Most butterflies fly in the day, and most moths fly at night. A butterfly often rests with its wings up. A moth often rests with its wings flat.",
        }
      ),
      tapAsk(
        "What can the sun do that the moon can't?",
        [
          "move across the sky",
          "look like a circle",
          "shine down on us",
          "*make its own light",
        ],
        {
          passage:
            "The sun and the moon both look like circles, and both move across our sky. The sun is so hot that it makes its own light. The moon is a cold ball of rock. It only shines because the sun lights it up.",
        }
      ),
    ],
  },
];

const IDEAS: Question[] = [
  {
    id: "main-idea-3-001",
    skill: "main-idea",
    level: 3,
    ...tapAsk(
      "Which one tells what the whole page is about?",
      [
        "Sloths like to eat leaves.",
        "*Sloths are very slow.",
        "Sloths have green fur.",
        "Sloths live in trees.",
      ],
      {
        passage:
          "A sloth takes its time. It eats one leaf, and it chews and chews. It climbs down from its tree only about once a week. It moves so little that green stuff grows in its fur!",
      }
    ),
    otherWay:
      "You can tell a friend only one thing about this page. Which one says the most about all of it?",
    hint: "Hold each one up to the page. Does every part talk about it, or just one part?",
    answer:
      "Sloths are very slow. The chewing, the climbing and even the green fur all tell you that.",
    lesson: {
      open: "This animal is a champion at something. Let's find out what. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Say each sentence again in two or three words. Then listen to your list. What does it keep telling you, over and over? That is what the whole page is about.",
      steps: [
        {
          ask: tapAsk(
            "How often does a sloth climb down?",
            ["every day", "*once a week", "all the time"],
            {
              passage: "It climbs down from its tree only about once a week.",
              hearFirst: true,
            }
          ),
          hint: "Listen to the very end of the sentence.",
          answer: "Only about once a week. It's in no rush!",
        },
        {
          ask: tapAsk(
            "Why can green stuff grow in its fur?",
            [
              "It likes the color green.",
              "It rolls in the grass.",
              "*It hardly ever moves.",
            ],
            {
              passage: "It moves so little that green stuff grows in its fur!",
              hearFirst: true,
            }
          ),
          hint: "Green stuff grows on old stones, too. What do stones never do?",
          answer: "It hardly ever moves, so the green stuff has time to grow.",
        },
        {
          ask: tapAsk(
            "Here is all of it. Which word goes with every part?",
            ["*slow", "hungry", "green"],
            {
              passage:
                "A sloth takes its time. It eats one leaf, and it chews and chews. It climbs down from its tree only about once a week. It moves so little that green stuff grows in its fur!",
              hearFirst: true,
            }
          ),
          hint: "Try each word on the eating, then on the climbing, then on the fur.",
          answer:
            "Slow goes with every part, so that is what the page is about.",
        },
      ],
    },
    prove: tapAsk(
      "This one is about ships. Which one tells what all of it is about?",
      [
        "Divers use a special flag.",
        "Ships can spell names.",
        "*Flags can send messages.",
        "Some ships have a doctor.",
      ],
      {
        passage:
          "One flag on a ship can mean we need a doctor. Another one says a diver is down below. With enough flags, a ship can even spell its name!",
      }
    ),
    checks: [
      tapAsk(
        "Read this new one. Which one tells what all of it is about?",
        [
          "*An octopus is very clever.",
          "An octopus likes jars.",
          "An octopus lives in a tank.",
          "An octopus can squirt.",
        ],
        {
          passage:
            "An octopus can work out how to open a jar. It can find its way through a maze. One octopus even learned to turn off a light by squirting water at it!",
        }
      ),
      tapAsk(
        "Here is a new one about space. Which one tells what all of it is about?",
        [
          "Pencils can float in space.",
          "Nobody can sleep or wash in space.",
          "Astronauts need more pencils.",
          "*Small jobs are harder in space.",
        ],
        {
          passage:
            "In space, water won't stay in a sink. You have to tie your bed to the wall. Put your pencil down, and it floats off! Astronauts have to learn how to do little things all over again.",
        }
      ),
      tapAsk(
        "Here is a new one about worms. Which one tells what all of it is about?",
        [
          "Worms live in long tunnels.",
          "*Worms are good for plants.",
          "Worms like to eat old leaves.",
          "Plants need lots of air.",
        ],
        {
          passage:
            "Worm tunnels let air and water get down to the roots of plants. Worms eat old leaves and turn them into plant food. If a garden has lots of worms, a gardener is happy.",
        }
      ),
    ],
  },
  {
    id: "main-idea-3-002",
    skill: "main-idea",
    level: 3,
    say: "What is this page mostly about? Try to say it in one sentence.",
    otherWay:
      "You are telling a friend about this page, and you get only one sentence. What do you say?",
    passage:
      "A helicopter can land on a roof. It can stay still in the air. It can fly sideways, and even backward. Most planes can't do any of that!",
    expected: {
      kind: "open",
      accept: [
        "what helicopters can do",
        "what a helicopter can do",
        "helicopters can do lots of things",
        "helicopters can do a lot of things",
        "a helicopter can do lots of things",
        "a helicopter can do a lot of things",
        "all the things helicopters can do",
        "all the things a helicopter can do",
        "things a helicopter can do",
        "things helicopters can do",
        "helicopters can do things planes can't",
        "a helicopter can do things a plane can't",
        "helicopters can do things that planes can't",
        "helicopters can fly in lots of ways",
        "helicopters can fly any way",
        "helicopters can go any way",
        "helicopters can fly in any direction",
        "helicopters can do cool things",
        "how helicopters fly",
      ],
      mustInclude:
        "Says helicopters can do lots of things, fly in special ways or do what planes can't. Only saying helicopters is close.",
      commonMistakes: [
        "it can land on a roof",
        "planes",
        "it can go backward",
        "flying",
        "a roof",
      ],
    },
    hint: "First say who it is about. Then say what every part tells you about it.",
    answer:
      "It is about the special things a helicopter can do that most planes can't.",
    lesson: {
      open: "There are lots of little facts here, and one big idea that holds them all. Let's look for it together.",
      openAgain:
        "Here is another way. A page is like a bag of toys, and every fact is one toy. The main idea is what you would write on the outside of the bag, so people know what's in there.",
      steps: [
        {
          ask: {
            say: "Who or what is this about?",
            passage:
              "A helicopter can land on a roof. It can stay still in the air.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "a helicopter",
                "helicopter",
                "helicopters",
                "the helicopter",
              ],
              mustInclude: "Says a helicopter.",
              commonMistakes: ["a roof", "a plane", "a bird"],
            },
          },
          hint: "It has long blades on top that spin around.",
          answer: "It is about a helicopter.",
        },
        {
          ask: {
            say: "Is this something most planes can do?",
            passage: "It can fly sideways, and even backward.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "no",
                "nope",
                "no it isn't",
                "no it's not",
                "no they can't",
                "no planes can't",
                "no planes can't do that",
                "not really",
                "they can't",
              ],
              mustInclude: "Says no.",
              commonMistakes: ["yes", "all of them can"],
            },
          },
          hint: "Did you ever see a plane back up in the sky?",
          answer:
            "No. Most planes can only go forward, so this is something special.",
        },
        {
          ask: {
            say: "Here is all of it. What name would you give this page?",
            passage:
              "A helicopter can land on a roof. It can stay still in the air. It can fly sideways, and even backward. Most planes can't do any of that!",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "helicopters",
                "the helicopter",
                "helicopter",
                "what helicopters can do",
                "what a helicopter can do",
                "helicopters can do lots of things",
                "all about helicopters",
                "amazing helicopters",
                "the amazing helicopter",
                "cool helicopters",
                "helicopters are cool",
                "helicopters are amazing",
                "super helicopters",
                "the super helicopter",
              ],
              mustInclude: "Any title about helicopters.",
              commonMistakes: ["the roof", "planes", "going backward"],
            },
          },
          hint: "Think of who it is about, and what makes it special.",
          answer:
            "You could call it, what helicopters can do. A good name fits every part.",
        },
      ],
    },
    checks: [
      {
        say: "What is all of this mostly about? Say it in one sentence.",
        passage:
          "Some birds build a nest from mud. Some use sticks. One bird ties grass into a nest like a little hanging basket. Another one sews leaves together with its beak!",
        expected: {
          kind: "open",
          accept: [
            "birds build nests in different ways",
            "birds make nests in different ways",
            "birds make different nests",
            "birds make different kinds of nests",
            "birds make all kinds of nests",
            "birds build different nests",
            "birds make nests out of different things",
            "birds use different things to make nests",
            "different kinds of nests",
            "different kinds of bird nests",
            "all kinds of nests",
            "how birds build nests",
            "how birds make nests",
            "how birds make their nests",
            "birds building nests",
            "birds make nests",
            "birds build nests",
          ],
          mustInclude:
            "Says birds make nests, in different ways or of different things. Only birds, or only nests, is close.",
          commonMistakes: [
            "birds",
            "mud",
            "birds can sew",
            "sticks and leaves",
          ],
        },
      },
      {
        say: "What is the big idea here? Say it in one sentence.",
        passage:
          "A tugboat is small, but it has a huge engine. It can push a giant ship into its parking spot. It can pull a broken ship all the way home.",
        expected: {
          kind: "open",
          accept: [
            "tugboats are strong",
            "a tugboat is strong",
            "tugboats are small but strong",
            "a tugboat is small but strong",
            "tugboats are little but strong",
            "how strong tugboats are",
            "how strong a tugboat is",
            "tugboats are powerful",
            "tugboats are very strong",
            "tugboats move big ships",
            "tugboats can move big ships",
            "tugboats push big ships",
            "a tugboat can move big ships",
            "a small boat can move a big ship",
            "a little boat can move a big ship",
            "what tugboats do",
            "what a tugboat can do",
            "tugboats help big ships",
          ],
          mustInclude:
            "Says a tugboat is strong, or that it moves or looks after big ships. Only tugboats is close.",
          commonMistakes: [
            "boats",
            "it has an engine",
            "a broken ship",
            "parking",
          ],
        },
      },
    ],
    samples: {
      right: [
        "all the things helicopters can do",
        "helicopters can do stuff that planes can't",
        "it's about how a helicopter can go every way",
        "um a helicopter can can land anywhere and go backwards and planes can't do that",
      ],
      wrong: ["it's about a roof", "planes are fast", "going backward"],
    },
  },
  {
    id: "main-idea-4-001",
    skill: "main-idea",
    level: 4,
    say: "What is the main idea of this passage? Say it in one sentence.",
    otherWay:
      "What does the writer most want you to know about beavers? Say it in one sentence.",
    passage:
      "When beavers build a dam, the stream behind it turns into a pond. Ducks move in. Frogs lay eggs in the quiet water. Deer come to drink. In a dry summer, the pond may be the only water around. And it all began with some busy teeth.",
    expected: {
      kind: "open",
      accept: [
        "beavers help other animals",
        "beavers help animals",
        "beavers help lots of animals",
        "beavers help lots of other animals",
        "beavers make homes for other animals",
        "beavers make a home for other animals",
        "beavers make ponds for other animals",
        "beavers make a pond for other animals",
        "beavers make a pond for lots of animals",
        "beaver dams help other animals",
        "beaver dams help animals",
        "beaver ponds help other animals",
        "a beaver dam helps lots of animals",
        "a beaver dam helps other animals",
        "dams help other animals",
        "dams help animals",
        "beavers make a place for other animals",
        "beavers make a place for animals to live",
        "beavers make water for other animals",
        "beavers build dams and it helps other animals",
        "when beavers build a dam it helps other animals",
        "the pond helps lots of animals",
      ],
      mustInclude:
        "Says that beavers, their dams or their ponds help other animals, or give them water or a home. Only saying that beavers build dams or ponds is close.",
      commonMistakes: [
        "beavers build dams",
        "beavers have big teeth",
        "frogs lay eggs",
        "it was a dry summer",
        "ducks live in a pond",
      ],
    },
    hint: "The ducks, the frogs and the deer all got the same thing. What was it, and who made it?",
    answer:
      "When beavers build a dam, they make a pond, and lots of other animals use it.",
    lesson: {
      open: "There are lots of animals in this one, but only one of them did all the work. Let's find the big idea.",
      openAgain:
        "Here is another way. Take out one sentence, like the one about the frogs. Does the rest still make sense? Then that was a detail. The main idea is the thing you can't take out.",
      steps: [
        {
          ask: {
            say: "What happens to the stream when beavers build a dam?",
            passage:
              "When beavers build a dam, the stream behind it turns into a pond.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "it turns into a pond",
                "it becomes a pond",
                "it makes a pond",
                "it's a pond",
                "a pond",
                "pond",
                "it gets deep",
                "it gets bigger",
                "it turns into a lake",
                "it stops",
              ],
              mustInclude:
                "Says it turns into a pond, or gets deep or big, or stops running.",
              commonMistakes: ["it goes away", "it dries up", "nothing"],
            },
          },
          hint: "The water can't run on, so it stays there and gets deeper. What do we call that?",
          answer: "It turns into a pond.",
        },
        {
          ask: {
            say: "What is the pond good for, if you are one of these animals?",
            passage:
              "Ducks move in. Frogs lay eggs in the quiet water. Deer come to drink.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "they can live there",
                "to live there",
                "to live in",
                "living there",
                "a home",
                "it's a home",
                "a place to live",
                "to drink",
                "they can drink",
                "for drinking",
                "drinking",
                "to lay eggs",
                "to swim",
                "they can swim",
                "swimming",
                "water",
                "they get water",
                "it gives them water",
              ],
              mustInclude:
                "Names a use, such as living there, drinking, laying eggs or swimming.",
              commonMistakes: ["nothing", "building a dam", "for beavers"],
            },
          },
          hint: "Pick one of the animals. What does it do at the pond?",
          answer: "It gives them water, and some of them live there.",
        },
        {
          ask: {
            say: "The ducks, the frogs and the deer didn't make the pond. Who could they thank for it?",
            expected: {
              kind: "phrase",
              accept: [
                "the beavers",
                "beavers",
                "the beaver",
                "a beaver",
                "they can thank the beavers",
              ],
              mustInclude: "Says the beavers.",
              commonMistakes: ["the rain", "the fish", "nobody"],
            },
          },
          hint: "Whose busy teeth cut down all that wood?",
          answer:
            "They could thank the beavers! That is the main idea. Beavers make a place that lots of animals use.",
        },
      ],
    },
    checks: [
      {
        say: "What is the main idea here? Say it in one sentence.",
        passage:
          "Swim fins look a lot like the feet of a duck. A strap that sticks shut was copied from a prickly seed that stuck to a dog. One fast train got a new nose, shaped like the beak of a bird that dives. When people are stuck, they often look outside.",
        expected: {
          kind: "open",
          accept: [
            "people copy nature",
            "people copied nature",
            "people copy animals",
            "people copy animals and plants",
            "people copy things from nature",
            "people get ideas from nature",
            "people get ideas from animals",
            "people get ideas from animals and plants",
            "we get ideas from nature",
            "we get ideas from animals",
            "we copy animals",
            "we copy nature",
            "ideas come from nature",
            "good ideas come from nature",
            "nature gives us ideas",
            "nature gives people ideas",
            "animals give us ideas",
            "people get ideas from outside",
            "people make things that are like animals",
            "inventions come from nature",
          ],
          mustInclude:
            "Says people copy, or get ideas from, nature, animals or plants. Saying people look outside, or at nature, when they are stuck is right, too.",
          commonMistakes: [
            "ducks have good feet",
            "a fast train",
            "people get stuck",
            "animals",
          ],
        },
      },
      {
        say: "What is this whole passage telling you? Say it in one sentence.",
        passage:
          "Long ago, a letter could take months to cross the sea on a sailing ship. Then steamships did it in about a week. Planes could do it in a day. Now you tap a button, and your message is there before you can blink.",
        expected: {
          kind: "open",
          accept: [
            "messages got faster",
            "messages get there faster now",
            "messages are faster now",
            "sending messages got faster",
            "sending letters got faster",
            "sending a letter got faster",
            "letters got faster",
            "mail got faster",
            "it got faster to send messages",
            "it got faster to send a message",
            "it got faster to send letters",
            "it's faster to send a message now",
            "it's faster now",
            "it got faster",
            "it got faster and faster",
            "how messages got faster",
            "how sending messages changed",
            "how sending letters changed",
            "how we send messages changed",
          ],
          mustInclude:
            "Says that sending letters or messages got faster, or changed over time.",
          commonMistakes: [
            "ships are slow",
            "planes are fast",
            "letters",
            "tap a button",
          ],
        },
      },
    ],
    samples: {
      right: [
        "beavers make a pond and it helps other animals",
        "beavers help lots of animals",
        "it's about how a beaver dam makes a home for ducks and frogs and stuff",
        "um the beavers build a dam and then all the the other animals get water",
      ],
      wrong: ["ducks like ponds", "beavers have sharp teeth", "it was summer"],
    },
  },
  {
    id: "main-idea-4-002",
    skill: "main-idea",
    level: 4,
    ...tapAsk(
      "One sentence is true, but it's in the wrong passage. Which one doesn't belong here?",
      [
        "*Camels live there, too.",
        "The roots drink up rain.",
        "The stem holds water.",
        "The skin is like wax.",
      ],
      {
        passage:
          "A cactus is good at saving water. Its roots drink up rain as soon as it falls. Camels live in the desert, too. Its fat green stem can hold water for a long time. A skin like wax keeps the water from getting out.",
      }
    ),
    otherWay:
      "All but one of these tell you how a cactus saves water. Which is the odd one out?",
    hint: "Say the big idea first. A cactus is good at saving water. Now hold each sentence up to that.",
    answer:
      "The one about camels. It's true, but it doesn't tell you how a cactus saves water.",
    lesson: {
      open: "A sentence can be true and still be in the wrong place. Let's hunt for it.",
      openAgain:
        "Here is another way. Think of a box with a name on it. Everything in the box has to match the name. Pick up the sentences one at a time, and ask if each one goes in this box, or in some other one.",
      steps: [
        {
          ask: tapAsk(
            "This is how it begins. What will the rest most likely be about?",
            [
              "what lives in a hot desert",
              "*how a cactus saves water",
              "how to water a cactus",
            ],
            {
              passage: "A cactus is good at saving water.",
              hearFirst: true,
            }
          ),
          hint: "The first sentence often tells you what is coming.",
          answer:
            "How a cactus saves water. So every sentence should have something to do with that.",
        },
        {
          ask: tapAsk(
            "Does this sentence go with saving water?",
            [
              "No, it's about the color green.",
              "No, it's only about the stem.",
              "*Yes, the stem keeps the water.",
            ],
            {
              passage: "Its fat green stem can hold water for a long time.",
              hearFirst: true,
            }
          ),
          hint: "What is inside that fat stem?",
          answer: "Yes. The stem keeps the water for later, so it belongs.",
        },
        {
          ask: tapAsk(
            "And what is this sentence about?",
            ["*an animal", "a cactus", "some water"],
            {
              passage: "Camels live in the desert, too.",
              hearFirst: true,
            }
          ),
          hint: "Does it have roots, or does it have legs?",
          answer:
            "It's about an animal. Nothing in it tells you how a cactus saves water.",
        },
      ],
    },
    prove: tapAsk(
      "This one is about a train station. Which sentence doesn't belong?",
      [
        "A tall one is by the door.",
        "The biggest is over the tracks.",
        "A tiny one is in a shop.",
        "*The cafe has good soup.",
      ],
      {
        passage:
          "The old train station is full of clocks. A tall one is by the door. A tiny one is in a shop. The cafe has good soup. The biggest is over the tracks, so nobody is ever late.",
      }
    ),
    checks: [
      tapAsk(
        "Here is a new one about bats. Which sentence doesn't belong?",
        [
          "They fly when the bugs are out.",
          "They find bugs by sound.",
          "*A baby bat is called a pup.",
          "One bat eats lots of bugs.",
        ],
        {
          passage:
            "Bats are good at hunting. They fly when the bugs are out. They find bugs by sound. A baby bat is called a pup. One bat eats lots of bugs in a night.",
        }
      ),
      tapAsk(
        "Here is a new one about robots. Which sentence doesn't belong?",
        [
          "*Volcanoes are made of rock.",
          "Robots can go under the sea.",
          "Robots can work on Mars.",
          "Robots can look in volcanoes.",
        ],
        {
          passage:
            "Robots can go where people can't. Robots can go under the sea, down to the very bottom. Robots can look in volcanoes. Volcanoes are made of rock. Robots can work on Mars, too.",
        }
      ),
      tapAsk(
        "Here is a new one about ducks. Which sentence doesn't belong?",
        [
          "Its feet push like paddles.",
          "*Its eggs are quite big.",
          "Its beak scoops up plants.",
          "Its feathers stay dry.",
        ],
        {
          passage:
            "A duck is made for life on the water. Its feet push like paddles. Its feathers stay dry. Its eggs are quite big. Its beak scoops up plants from the mud.",
        }
      ),
    ],
  },
];

const MEANINGS: Question[] = [
  {
    id: "vocabulary-3-001",
    skill: "vocabulary",
    level: 3,
    say: "The pup ran up the hill ten times. By lunch he was exhausted, and he fell asleep in his bowl. What does exhausted mean?",
    otherWay:
      "The ant carried a big crumb all day. At night she was exhausted, and she could hardly lift one leg. What does exhausted mean?",
    expected: {
      kind: "phrase",
      accept: [
        "tired",
        "very tired",
        "really tired",
        "so tired",
        "super tired",
        "very very tired",
        "he was tired",
        "he was very tired",
        "he was really tired",
        "it means tired",
        "it means very tired",
        "it means really tired",
        "it means you're tired",
        "it means you're really tired",
        "when you're really tired",
        "sleepy",
        "he was sleepy",
        "it means sleepy",
        "worn out",
        "he needed a nap",
        "no energy",
        "out of energy",
      ],
      mustInclude: "Says tired, sleepy, worn out or out of energy.",
      commonMistakes: ["hungry", "happy", "hot", "he ran", "full"],
    },
    hint: "Think about everything he did before lunch. How would you feel?",
    answer: "Exhausted means very, very tired.",
    lesson: {
      open: "That's a big word for something everybody feels now and then. The story can help us with it.",
      openAgain:
        "Here is another way. Take the strange word out and leave a hole. He ran up a hill ten times, and then he was something. Which word would you put in the hole? Try a few, and see what fits with the end of the story.",
      steps: [
        {
          ask: {
            say: "You run up a big hill ten times. How do your legs feel?",
            expected: {
              kind: "phrase",
              accept: [
                "tired",
                "very tired",
                "really tired",
                "they feel tired",
                "they're tired",
                "heavy",
                "wobbly",
                "sore",
                "weak",
                "worn out",
                "like jelly",
                "they hurt",
                "achy",
              ],
              mustInclude: "Says tired, or how tired legs feel.",
              commonMistakes: ["fast", "cold", "good"],
            },
          },
          hint: "Do they want to run up it one more time?",
          answer: "Tired! They want a rest.",
        },
        {
          ask: {
            say: "The pup had a nice soft bed in the next room. Why did he fall asleep in his bowl?",
            expected: {
              kind: "open",
              accept: [
                "he was too tired",
                "he was tired",
                "he was so tired",
                "he was very tired",
                "he was really tired",
                "too tired",
                "because he was tired",
                "because he was too tired",
                "because he was so tired",
                "he was sleepy",
                "he was too sleepy",
                "he couldn't walk",
                "he couldn't walk any more",
                "he was too tired to walk",
                "he was too tired to go to bed",
                "he couldn't stay awake",
              ],
              mustInclude: "Says he was too tired to go any farther.",
              commonMistakes: [
                "he likes his bowl",
                "he was hungry",
                "it's softer",
              ],
            },
          },
          hint: "How many more steps did he have in him?",
          answer: "He was too tired to take even one more step.",
        },
        {
          ask: {
            say: "After a little walk, you feel a bit sleepy. How would you feel after you climb a whole mountain?",
            expected: {
              kind: "phrase",
              accept: [
                "exhausted",
                "i'd be exhausted",
                "tired",
                "very tired",
                "really tired",
                "super tired",
                "so tired",
                "very very tired",
                "really really tired",
                "very sleepy",
                "really sleepy",
                "worn out",
              ],
              mustInclude: "Says exhausted or very tired.",
              commonMistakes: ["fine", "bored", "a little sleepy"],
            },
          },
          hint: "Make the feeling much, much bigger.",
          answer: "Very, very tired. That is when you say exhausted!",
        },
      ],
    },
    checks: [
      {
        say: "The bus was packed. There were kids in every seat, and a cat on the driver's hat. What does packed mean?",
        expected: {
          kind: "phrase",
          accept: [
            "full",
            "very full",
            "really full",
            "so full",
            "it was full",
            "it means full",
            "it means it's full",
            "too full",
            "crowded",
            "it was crowded",
            "it means crowded",
            "no room",
            "no more room",
            "there's no room",
            "no room left",
            "stuffed",
            "full of kids",
            "full of people",
            "lots of people",
            "a lot of people",
          ],
          mustInclude: "Says full, crowded, or that there was no room left.",
          commonMistakes: ["noisy", "fast", "late", "ready to go"],
        },
      },
      {
        say: "The crab was cautious. He looked left, he looked right, and only then did he come out. What does cautious mean?",
        expected: {
          kind: "phrase",
          accept: [
            "careful",
            "very careful",
            "really careful",
            "being careful",
            "he was careful",
            "he was being careful",
            "it means careful",
            "to be careful",
            "you're careful",
            "he checks first",
            "he looks first",
            "making sure it's safe",
            "to make sure it's safe",
            "safe",
            "being safe",
          ],
          mustInclude:
            "Says careful, or making sure it is safe. Shy, nervous or scared is close.",
          commonMistakes: ["slow", "hungry", "brave", "lost"],
        },
      },
    ],
    samples: {
      right: [
        "tired",
        "very tired",
        "he's all worn out",
        "um like when you run and run and then you're so tired you gotta lie down",
      ],
      wrong: ["he was hungry", "he was fast", "happy"],
    },
  },
  {
    id: "vocabulary-3-002",
    skill: "vocabulary",
    level: 3,
    say: "The wind blew down the mouse's tower of cheese, so he had to rebuild it. What does rebuild mean?",
    otherWay:
      "A wave washed over our sandcastle, and we had to rebuild it. What does rebuild mean?",
    expected: {
      kind: "phrase",
      accept: [
        "build it again",
        "build again",
        "to build it again",
        "to build again",
        "it means build it again",
        "it means build again",
        "it means to build it again",
        "it means to build again",
        "build something again",
        "to build something again",
        "building it again",
        "he built it again",
        "make it again",
        "to make it again",
        "he makes it again",
        "it means make it again",
        "build it over",
        "build it over again",
        "build it one more time",
        "build a new one",
        "make a new one",
        "put it back up",
        "put it back together",
        "do it again",
      ],
      mustInclude: "Says build or make it again, or put it back up.",
      commonMistakes: [
        "knock it down",
        "build a house",
        "break it",
        "build it bigger",
        "eat it",
      ],
    },
    hint: "You know the word build. Now look at the two letters in front. They are in replay and refill, too.",
    answer:
      "Rebuild means to build it again. The R and the E at the front often mean again.",
    lesson: {
      open: "Some words have a little part stuck on the front, and that part is a clue. Let's find out what it says.",
      openAgain:
        "Here is another way. Cover the first two letters with your finger. There's a word you know under there! Now take your finger away, and ask what those two letters do to it.",
      steps: [
        {
          ask: {
            say: "You see a funny part in a movie, and you push replay. What happens?",
            expected: {
              kind: "open",
              accept: [
                "it plays again",
                "it plays it again",
                "you see it again",
                "i see it again",
                "you watch it again",
                "i watch it again",
                "you get to see it again",
                "it goes again",
                "it starts again",
                "it starts over",
                "it goes back",
                "it does it again",
                "it happens again",
                "it shows it again",
                "again",
              ],
              mustInclude: "Says it plays or happens again, or goes back.",
              commonMistakes: ["it stops", "it's over", "it gets loud"],
            },
          },
          hint: "Once wasn't enough. You want to laugh at it some more.",
          answer: "It plays again, from the start.",
        },
        {
          ask: {
            say: "You finish your milk, and somebody refills your cup. How does the cup look now?",
            expected: {
              kind: "phrase",
              accept: [
                "full",
                "it's full",
                "full again",
                "it's full again",
                "full of milk",
                "it's full of milk",
                "there's milk in it",
                "it has milk in it",
                "it has more milk",
                "it's got milk in it",
                "like before",
              ],
              mustInclude: "Says it is full again, or has milk in it.",
              commonMistakes: ["empty", "dirty", "broken"],
            },
          },
          hint: "Could you take another big drink?",
          answer: "It's full again, just like it was before.",
        },
        {
          ask: {
            say: "Think of replay and refill. What do the R and the E at the front of those words tell you?",
            expected: {
              kind: "phrase",
              accept: [
                "again",
                "it means again",
                "they mean again",
                "do it again",
                "to do it again",
                "you do it again",
                "doing it again",
                "one more time",
                "over again",
                "it happens again",
                "back",
              ],
              mustInclude: "Says again, or one more time. Back is right, too.",
              commonMistakes: ["not", "stop", "it's a letter"],
            },
          },
          hint: "Was that the first time you did it, or not?",
          answer: "They tell you that it happens again.",
        },
      ],
    },
    checks: [
      {
        say: "The knight didn't like his pink shield, so he had to repaint it. What does repaint mean?",
        expected: {
          kind: "phrase",
          accept: [
            "paint it again",
            "paint again",
            "to paint it again",
            "to paint again",
            "it means paint it again",
            "it means to paint it again",
            "it means paint again",
            "painting it again",
            "paint something again",
            "he painted it again",
            "paint it over",
            "paint over it",
            "paint it over again",
            "paint it a new color",
            "paint it another color",
            "paint it a different color",
            "paint it one more time",
          ],
          mustInclude: "Says paint it again, over or in a new color.",
          commonMistakes: ["wash it", "make it pink", "throw it out"],
        },
      },
      {
        say: "I loved the end of that book so much that I had to reread it. What does reread mean?",
        expected: {
          kind: "phrase",
          accept: [
            "read it again",
            "read again",
            "to read it again",
            "to read again",
            "it means read it again",
            "it means to read it again",
            "it means read again",
            "reading it again",
            "read something again",
            "you read it again",
            "i read it again",
            "read it over",
            "read it over again",
            "read it twice",
            "read it two times",
            "read it one more time",
          ],
          mustInclude: "Says read it again.",
          commonMistakes: ["read it out loud", "read a new book", "finish it"],
        },
      },
    ],
    samples: {
      right: [
        "build it again",
        "make it again",
        "you build it one more time",
        "like it fell down so so you have to build it all over again",
      ],
      wrong: ["break it", "build a house", "it fell down"],
    },
  },
  {
    id: "vocabulary-4-001",
    skill: "vocabulary",
    level: 4,
    say: "A houseboat and a boathouse are not the same thing. What is a houseboat?",
    otherWay:
      "Somebody says, come and see my houseboat! What are you going to see?",
    expected: {
      kind: "phrase",
      accept: [
        "a boat you live in",
        "a boat you live on",
        "a boat you can live in",
        "a boat you can live on",
        "a boat that you live in",
        "a boat that you can live in",
        "a boat people live in",
        "a boat people live on",
        "a boat that people live in",
        "a boat that is a house",
        "a boat that's a house",
        "a boat that is like a house",
        "a boat like a house",
        "a boat with a house on it",
        "a boat with a house in it",
        "a house on a boat",
        "a house on the water",
        "a house that floats",
        "a floating house",
        "a boat house you live in",
        "a boat you can sleep in",
        "a boat",
        "it's a boat",
      ],
      mustInclude:
        "Says it is a boat, or a house that floats. A house for boats is the other one, and wrong.",
      commonMistakes: [
        "a house for boats",
        "a house for a boat",
        "a place to keep a boat",
        "a house by a lake",
      ],
    },
    hint: "The last part of the word tells you what it is. The first part tells you what kind.",
    answer:
      "A houseboat is a boat, and it's made to live on. A boathouse is a house, and it's made for boats.",
    lesson: {
      open: "These words are twins that got their parts mixed up. Let's try it with a dog first.",
      openAgain:
        "Here is another way. Ask two questions about the word. What is it? Look at the end. What kind is it? Look at the start. So a snowman is a man, and he's the snow kind.",
      steps: [
        {
          ask: {
            say: "What is a doghouse?",
            expected: {
              kind: "phrase",
              accept: [
                "a house for a dog",
                "a house for dogs",
                "a house for your dog",
                "a dog's house",
                "a little house for a dog",
                "a small house for a dog",
                "a house that a dog lives in",
                "a house where a dog lives",
                "where a dog sleeps",
                "where a dog lives",
                "where dogs sleep",
                "where dogs live",
                "a place for a dog",
                "a house",
                "it's a house",
              ],
              mustInclude: "Says it is a house, or a place where a dog lives.",
              commonMistakes: ["a dog", "a pet", "a bone"],
            },
          },
          hint: "It stands in the yard, and somebody with a tail naps in it.",
          answer: "It's a house, and it's the dog kind.",
        },
        {
          ask: {
            say: "Now turn it around. If Rex the pup lives indoors, you could call him a house dog. So what is a house dog?",
            expected: {
              kind: "phrase",
              accept: [
                "a dog that lives in a house",
                "a dog that lives in the house",
                "a dog that lives inside",
                "a dog who lives inside",
                "a dog in a house",
                "a dog in the house",
                "a dog that stays inside",
                "an inside dog",
                "a kind of dog",
                "a pet dog",
                "it's a dog",
                "a dog",
              ],
              mustInclude: "Says it is a dog.",
              commonMistakes: ["a house", "a doghouse", "a house for dogs"],
            },
          },
          hint: "Look at the last word. Does it bark, or does it have a roof?",
          answer: "It's a dog, and it's the house kind.",
        },
        {
          ask: {
            say: "So a boathouse is a house. What do you think people keep in it?",
            expected: {
              kind: "phrase",
              accept: [
                "boats",
                "a boat",
                "their boats",
                "their boat",
                "the boat",
                "the boats",
                "ships",
                "canoes",
              ],
              mustInclude: "Says boats.",
              commonMistakes: ["dogs", "people", "water"],
            },
          },
          hint: "It stands next to a lake. The first part of the word will tell you.",
          answer:
            "They keep boats in it. So now you know which one is the house, and which one floats!",
        },
      ],
    },
    checks: [
      {
        say: "Milk chocolate and chocolate milk are not the same thing. What is chocolate milk?",
        expected: {
          kind: "phrase",
          accept: [
            "milk with chocolate in it",
            "milk with chocolate",
            "milk that has chocolate in it",
            "milk that tastes like chocolate",
            "milk that's chocolate",
            "milk and chocolate mixed",
            "milk mixed with chocolate",
            "a drink",
            "it's a drink",
            "a chocolate drink",
            "a drink with chocolate in it",
            "something you drink",
            "you drink it",
            "it's milk",
            "brown milk",
          ],
          mustInclude: "Says it is milk or a drink.",
          commonMistakes: [
            "a candy bar",
            "chocolate with milk in it",
            "candy",
            "a cow",
          ],
        },
      },
      {
        say: "Race cars and car races are not the same thing. What is a car race?",
        expected: {
          kind: "phrase",
          accept: [
            "a race with cars",
            "a race for cars",
            "a race",
            "it's a race",
            "a race that cars are in",
            "a race where cars go fast",
            "when cars race",
            "when cars are racing",
            "cars racing",
            "cars having a race",
            "cars go fast and one wins",
            "when cars go fast and one wins",
            "a contest with cars",
          ],
          mustInclude: "Says it is a race, or cars racing.",
          commonMistakes: ["a car", "a fast car", "a car that races"],
        },
      },
    ],
    samples: {
      right: [
        "a boat you live on",
        "a boat that's like a house",
        "it's a boat with a bed in it",
        "um like a boat but but people live in it it's got a kitchen and stuff",
      ],
      wrong: [
        "a house for boats",
        "a house by the lake",
        "where you park boats",
      ],
    },
  },
  {
    id: "vocabulary-4-002",
    skill: "vocabulary",
    level: 4,
    ...tapAsk("Which of these words is the coldest?", [
      "cool",
      "chilly",
      "*freezing",
      "warm",
    ]),
    otherWay:
      "You are writing a story about the South Pole in winter. Which word do you need?",
    hint: "Put them in a line, from the warmest day to the day you need three coats.",
    answer:
      "Freezing is the coldest. Cool and chilly are only a little bit cold.",
    lesson: {
      open: "Words can be weak or strong, even when they mean nearly the same. Let's line some up.",
      openAgain:
        "Here is another way. Act the words out. Do each one with your whole body. The word that makes you act the biggest is the strongest one.",
      steps: [
        {
          ask: tapAsk("Which of these words is the biggest?", [
            "large",
            "*gigantic",
            "medium",
          ]),
          hint: "You would use it for a whale, or for a mountain.",
          answer: "Gigantic. It's much bigger than just large.",
        },
        {
          ask: tapAsk("Which of these is the quietest?", [
            "*whisper",
            "shout",
            "chat",
          ]),
          hint: "You do it when a baby is asleep.",
          answer: "Whisper is the quietest, and shout is the loudest.",
        },
        {
          ask: tapAsk("Which of these is the fastest?", [
            "walk",
            "jog",
            "*zoom",
          ]),
          hint: "A rocket does it. It even sounds like one.",
          answer:
            "Zoom is the fastest. Walk is slow, and jog is in the middle.",
        },
      ],
    },
    prove: tapAsk("Which of these words is the happiest?", [
      "okay",
      "pleased",
      "fine",
      "*thrilled",
    ]),
    checks: [
      tapAsk("Which of these words is the wettest?", [
        "damp",
        "*soaked",
        "dry",
        "misty",
      ]),
      tapAsk("Which of these is the loudest?", [
        "hum",
        "mumble",
        "*roar",
        "sigh",
      ]),
      tapAsk("Which of these words is the most tired?", [
        "*exhausted",
        "awake",
        "sleepy",
        "rested",
      ]),
    ],
  },
];

const CLUES: Question[] = [
  {
    id: "inference-3-001",
    skill: "inference",
    level: 3,
    say: "Why did the dog go back under the bed?",
    otherWay:
      "The dog took one look and changed his mind. What do you think he saw out there?",
    passage:
      "Tess put on her boots and her big yellow coat. She took her umbrella off the hook. “Walk time!” she said. Her dog looked out of the door. Then he turned around and went back under the bed.",
    expected: {
      kind: "open",
      accept: [
        "it was raining",
        "it's raining",
        "because it was raining",
        "because it's raining",
        "he saw the rain",
        "he saw rain",
        "rain",
        "the rain",
        "because of the rain",
        "he doesn't like rain",
        "he doesn't like the rain",
        "he didn't like the rain",
        "he hates rain",
        "he doesn't want to get wet",
        "he didn't want to get wet",
        "so he won't get wet",
        "so he doesn't get wet",
        "to stay dry",
        "he didn't want to go out in the rain",
        "he doesn't want to go out in the rain",
        "it was wet",
        "it was wet outside",
        "it was rainy",
      ],
      mustInclude:
        "Says it was raining or wet, or that he didn't want to get wet. Only saying he didn't want to go is close.",
      commonMistakes: [
        "he was tired",
        "he was hungry",
        "he lost his toy",
        "he saw a cat",
      ],
    },
    hint: "The story doesn't tell you, but Tess gives it away. When would you put all of those things on?",
    answer:
      "It was raining, and he didn't want to get wet. The boots, the coat and the umbrella are the clues.",
    lesson: {
      open: "The story leaves something out on purpose. But it gives us clues, so let's pick them up one by one.",
      openAgain:
        "Here is another way. Be a detective, and count your clues on your fingers. Then look for one answer that makes sense of all of them, not just one of them.",
      steps: [
        {
          ask: {
            say: "What is the weather like?",
            passage:
              "Tess put on her boots and her big yellow coat. She took her umbrella off the hook.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "rainy",
                "it's rainy",
                "raining",
                "it's raining",
                "it was raining",
                "rain",
                "wet",
                "it's wet",
                "stormy",
                "bad",
              ],
              mustInclude: "Says rainy or wet.",
              commonMistakes: ["sunny", "hot", "snowy"],
            },
          },
          hint: "The thing on the hook is the best clue. When do you open one?",
          answer: "It's raining. That is what an umbrella is for.",
        },
        {
          ask: {
            say: "Lots of dogs run off when it's time for a bath. What don't they like about it?",
            expected: {
              kind: "open",
              accept: [
                "getting wet",
                "they don't like getting wet",
                "they don't like to get wet",
                "being wet",
                "they get wet",
                "it's wet",
                "the water",
                "water",
                "they don't like water",
                "they hate water",
                "the soap",
                "soap",
              ],
              mustInclude: "Says the water, the soap or getting wet.",
              commonMistakes: ["the bed", "they like it", "the towel"],
            },
          },
          hint: "Think of how they shake and shake when it's over.",
          answer: "They don't like getting wet.",
        },
        {
          ask: {
            say: "Now put it together. What did he see out there?",
            passage:
              "Her dog looked out of the door. Then he turned around and went back under the bed.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "rain",
                "the rain",
                "he saw rain",
                "he saw the rain",
                "it was raining",
                "it's raining",
                "puddles",
                "water",
                "wet stuff",
                "lots of rain",
              ],
              mustInclude: "Says rain, water or puddles.",
              commonMistakes: ["a cat", "tess", "his toy", "a bus"],
            },
          },
          hint: "It's the reason that Tess has boots on.",
          answer: "He saw the rain, so he went back to where it was dry.",
        },
      ],
    },
    checks: [
      {
        say: "What big thing is this bird getting ready to do?",
        passage:
          "The little bird stood on the edge of the nest. It looked down. It flapped its wings. Then it sat back down. “Maybe after lunch,” it said.",
        expected: {
          kind: "phrase",
          accept: [
            "fly",
            "to fly",
            "flying",
            "it wants to fly",
            "it's going to fly",
            "learn to fly",
            "learning to fly",
            "try to fly",
            "fly for the first time",
            "its first flight",
            "leave the nest",
            "jump out of the nest",
            "jump out",
            "jump",
          ],
          mustInclude: "Says fly, or jump out of or leave the nest.",
          commonMistakes: ["eat lunch", "sleep", "lay an egg", "sit down"],
        },
      },
      {
        say: "Where do you think Owen spent the day?",
        passage:
          "Owen took off his shoes at the door, and sand ran out of them. He hung up a wet towel. He put four shells on the table. Then he had a big, big yawn.",
        expected: {
          kind: "phrase",
          accept: [
            "the beach",
            "at the beach",
            "a beach",
            "on the beach",
            "he went to the beach",
            "he was at the beach",
            "the sea",
            "at the sea",
            "by the sea",
            "the ocean",
            "at the ocean",
            "the seaside",
          ],
          mustInclude:
            "Says the beach, the sea or the ocean. A lake or a pool is close.",
          commonMistakes: [
            "at school",
            "in bed",
            "in a sandbox",
            "at the store",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it was raining",
        "he doesn't want to get wet",
        "cause it's all rainy and yucky out",
        "um he saw the rain and and dogs don't like to get wet so he went back to bed",
      ],
      wrong: ["he was hungry", "he lost his ball", "he wants to play"],
    },
  },
  {
    id: "inference-3-002",
    skill: "inference",
    level: 3,
    say: "Who do you think ate the seeds?",
    otherWay: "The bird feeder is empty, and it wasn't the birds! Who was it?",
    passage:
      "In the morning there was snow on the ground. A line of tiny tracks went from the big oak tree to the bird feeder and back. All the seeds were gone. High up in the oak tree, somebody with a bushy tail was fast asleep.",
    expected: {
      kind: "phrase",
      accept: [
        "a squirrel",
        "the squirrel",
        "squirrel",
        "squirrels",
        "it was a squirrel",
        "it was the squirrel",
        "a squirrel did",
        "the squirrel did",
        "i think a squirrel",
        "i think it was a squirrel",
        "a chipmunk",
      ],
      mustInclude: "Says a squirrel. A chipmunk is fine, too.",
      commonMistakes: ["a bird", "the birds", "a mouse", "a fox", "a cat"],
    },
    hint: "Follow the tracks to where they stop. Who is up there now?",
    answer:
      "It was a squirrel. The tracks go to its tree, and it has a bushy tail.",
    lesson: {
      open: "Somebody had a big breakfast and left us some clues. Let's follow them.",
      openAgain:
        "Here is another way. Think of everybody who could have done it. Then cross them off, one at a time, when a clue doesn't fit. The one who is left did it.",
      steps: [
        {
          ask: {
            say: "Where did the tracks come from?",
            passage:
              "A line of tiny tracks went from the big oak tree to the bird feeder and back.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "the tree",
                "a tree",
                "from the tree",
                "from a tree",
                "the oak tree",
                "from the oak tree",
                "the big oak tree",
                "from the big oak tree",
                "an oak tree",
              ],
              mustInclude: "Says the tree.",
              commonMistakes: ["the house", "the bird feeder", "the sky"],
            },
          },
          hint: "It's tall, and it's full of acorns.",
          answer: "They came from the oak tree, and they went back there, too.",
        },
        {
          ask: {
            say: "There were tracks in the snow all the way. Why does that tell you it wasn't a bird?",
            expected: {
              kind: "open",
              accept: [
                "birds fly",
                "birds can fly",
                "a bird would fly",
                "a bird can fly",
                "birds don't walk",
                "birds don't make tracks",
                "a bird doesn't walk",
                "because birds fly",
                "because birds can fly",
                "they fly",
                "they can fly",
                "it would fly",
                "birds have wings",
                "they don't need to walk",
              ],
              mustInclude:
                "Says birds fly, or wouldn't walk all that way or leave a line of tracks.",
              commonMistakes: [
                "birds are small",
                "birds don't eat seeds",
                "it was cold",
              ],
            },
          },
          hint: "How does a bird get from one place to another?",
          answer:
            "A bird would fly there, and it wouldn't leave a long line of tracks.",
        },
        {
          ask: {
            say: "Here is the best clue. What animal could it be?",
            passage:
              "High up in the oak tree, somebody with a bushy tail was fast asleep.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "a squirrel",
                "squirrel",
                "the squirrel",
                "it's a squirrel",
                "squirrels",
                "a chipmunk",
              ],
              mustInclude: "Says a squirrel. A chipmunk is fine, too.",
              commonMistakes: ["a bird", "a cat", "a fox", "an owl"],
            },
          },
          hint: "It loves nuts, and it hides them for the winter.",
          answer:
            "It's a squirrel! It's full of seeds, and now it needs a nap.",
        },
      ],
    },
    checks: [
      {
        say: "What went by the window?",
        passage:
          "Something went by the window with a loud hum. It had one red light and one green light. It got smaller and smaller, up and up, until it was just a dot over the clouds.",
        expected: {
          kind: "phrase",
          accept: [
            "a plane",
            "an airplane",
            "plane",
            "airplane",
            "the plane",
            "it was a plane",
            "it was an airplane",
            "a jet",
            "a jet plane",
            "a helicopter",
          ],
          mustInclude:
            "Says a plane, a jet or a helicopter. A rocket or a drone is close.",
          commonMistakes: ["a bird", "a car", "a star", "a balloon"],
        },
      },
      {
        say: "Who came out of the sea in the night?",
        passage:
          "In the morning there was a wide track on the beach, as if somebody had dragged a heavy bowl out of the sea and back again. At the top was a pile of sand. Under it were a hundred round white eggs.",
        expected: {
          kind: "phrase",
          accept: [
            "a turtle",
            "turtle",
            "the turtle",
            "a sea turtle",
            "sea turtle",
            "it was a turtle",
            "it was a sea turtle",
            "a mom turtle",
            "a mommy turtle",
            "a mother turtle",
            "a big turtle",
          ],
          mustInclude: "Says a turtle.",
          commonMistakes: ["a crab", "a fish", "a bird", "a person"],
        },
      },
    ],
    samples: {
      right: [
        "a squirrel",
        "it was the squirrel",
        "I think a squirrel cause of the tail",
        "um there's tracks to the tree so so it's a squirrel and he's sleeping now",
      ],
      wrong: ["a bird", "the owl", "a bear"],
    },
  },
  {
    id: "inference-4-001",
    skill: "inference",
    level: 4,
    say: "What is really going on with this captain?",
    otherWay:
      "The captain says everything is fine. Do you believe her? What is really happening?",
    passage:
      "“I know just where we are,” said Captain Bo. She turned the map one way, and then the other way. She looked at the stars, and then at the map again. “What a pretty island,” she said. “That's why I keep sailing past it.”",
    expected: {
      kind: "open",
      accept: [
        "she's lost",
        "she is lost",
        "they're lost",
        "they are lost",
        "she got lost",
        "she's lost but she won't say it",
        "she's lost and she won't say it",
        "she doesn't know where she is",
        "she doesn't know where they are",
        "she doesn't know where she's going",
        "she doesn't know where to go",
        "she doesn't know the way",
        "she doesn't know which way to go",
        "she can't read the map",
        "she can't find the way",
        "she's going in circles",
        "she is going in circles",
        "they're going in circles",
        "they are going in circles",
        "she's sailing in circles",
        "she keeps going in circles",
      ],
      mustInclude:
        "Says she is lost, doesn't know where they are, can't read the map or is going in circles.",
      commonMistakes: [
        "she likes the island",
        "she knows where she is",
        "she's looking at the stars",
        "she wants to stop there",
      ],
    },
    hint: "Don't go by what she says. Look at what she does with the map, and how many times they pass that island.",
    answer:
      "She is lost! She keeps turning the map, and they keep sailing past the same island.",
    lesson: {
      open: "People in stories don't always say what is true. That makes it fun to catch them. Let's look at what this captain does.",
      openAgain:
        "Here is another way. Cover up everything the captain says. Now you can only see what she does. What would you think, if you were watching her from the shore?",
      steps: [
        {
          ask: {
            say: "Why would somebody keep turning a map around like that?",
            passage: "She turned the map one way, and then the other way.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "they can't read it",
                "she can't read it",
                "they don't know how to read it",
                "they don't know which way is up",
                "she doesn't know which way is up",
                "they don't understand it",
                "she doesn't understand it",
                "they're confused",
                "she's confused",
                "they're lost",
                "she's lost",
                "they don't know where they are",
                "she doesn't know where she is",
                "to find the way",
                "to find the right way",
                "to see which way to go",
                "to see which way is right",
                "they don't know which way to go",
              ],
              mustInclude:
                "Says they can't read it, are lost or confused, or are trying to find the way.",
              commonMistakes: ["it's fun", "it's broken", "it's windy"],
            },
          },
          hint: "Would you do that if you knew where you were?",
          answer: "Somebody does that when they can't work out where they are.",
        },
        {
          ask: {
            say: "How can a ship go past the same island again and again?",
            passage: "“That's why I keep sailing past it.”",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "it's going in circles",
                "it goes in circles",
                "going in circles",
                "by going in circles",
                "they're going in circles",
                "she's going in circles",
                "it goes in a circle",
                "it's going in a circle",
                "in a circle",
                "in circles",
                "it goes around and around",
                "they go around and around",
                "around and around",
                "it goes around it",
                "it keeps going around",
                "it keeps coming back",
                "it comes back",
                "it turns around",
              ],
              mustInclude: "Says it goes around, in a circle or comes back.",
              commonMistakes: [
                "the island moves",
                "it's a big island",
                "it's fast",
              ],
            },
          },
          hint: "Think of a toy train. It passes the same tree every time. What shape is its track?",
          answer: "The ship is going around in a big circle.",
        },
        {
          ask: {
            say: "A boy says he isn't sleepy. Then he gives a great big yawn. Is he sleepy?",
            expected: {
              kind: "phrase",
              accept: [
                "yes",
                "yeah",
                "yep",
                "yes he is",
                "he is",
                "yes because he yawned",
                "yes he yawned",
                "yes he's sleepy",
                "he's sleepy",
                "he is sleepy",
              ],
              mustInclude: "Says yes.",
              commonMistakes: ["no", "he said no", "no he isn't"],
            },
          },
          hint: "Which one can you trust more, his words or his yawn?",
          answer:
            "Yes, he is. What people do can tell you more than what they say.",
        },
      ],
    },
    checks: [
      {
        say: "What does the troll really want?",
        passage:
          "“I don't even like cake,” said the troll. He walked past the cake. He walked past it again, a bit closer. Then he asked if anybody was going to finish it.",
        expected: {
          kind: "phrase",
          accept: [
            "the cake",
            "cake",
            "some cake",
            "to eat the cake",
            "to eat it",
            "to eat cake",
            "to have some cake",
            "he wants the cake",
            "he wants cake",
            "he wants some cake",
            "he wants to eat the cake",
            "he wants to eat it",
            "a piece of cake",
            "a slice of cake",
          ],
          mustInclude: "Says the cake.",
          commonMistakes: [
            "to go for a walk",
            "he doesn't like cake",
            "a friend",
          ],
        },
      },
      {
        say: "How does Hippo really feel?",
        passage:
          "“This water isn't cold at all,” said Hippo. His teeth went click, click, click. He got out, put on two sweaters and asked for some hot soup.",
        expected: {
          kind: "phrase",
          accept: [
            "cold",
            "he's cold",
            "he is cold",
            "he feels cold",
            "very cold",
            "really cold",
            "so cold",
            "he's very cold",
            "he's really cold",
            "freezing",
            "he's freezing",
            "he feels freezing",
            "chilly",
          ],
          mustInclude: "Says cold.",
          commonMistakes: ["hot", "hungry", "he's not cold", "happy"],
        },
      },
    ],
    samples: {
      right: [
        "she's lost",
        "they're lost and she won't say it",
        "she has no clue where they are",
        "um she keeps going by the same island so so she's going around and around she's lost",
      ],
      wrong: [
        "she loves the island",
        "she's looking for treasure",
        "she's a good captain",
      ],
    },
  },
  {
    id: "inference-4-002",
    skill: "inference",
    level: 4,
    say: "How do the cows feel about the robot by the end?",
    otherWay:
      "At first the cows just stared. What do they think of the robot now?",
    passage:
      "On Monday a robot came to work on the farm. The cows stared at it for an hour. The robot bowed. It said good morning to each cow by name. By Friday, the cows would not come in from the field unless the robot was at the gate.",
    expected: {
      kind: "open",
      accept: [
        "they like it",
        "they like him",
        "they like the robot",
        "they love it",
        "they love him",
        "they love the robot",
        "they trust it",
        "they trust him",
        "they trust the robot",
        "they're friends",
        "they are friends",
        "they're friends with it",
        "it's their friend",
        "he's their friend",
        "happy",
        "they're happy",
        "they feel happy",
        "good",
        "they want it there",
        "they want it to be there",
        "they got used to it",
        "they're used to it",
      ],
      mustInclude:
        "Says they like it, trust it, want it there or are friends with it.",
      commonMistakes: [
        "they don't like it",
        "they are staring",
        "they're mad at it",
        "they think it's weird",
        "they are hungry",
      ],
    },
    hint: "Look at Friday. What won't the cows do when the robot isn't there?",
    answer:
      "They like it, and they trust it. Now they won't even come in without it.",
    lesson: {
      open: "Cows can't tell us how they feel, but they can show us. Let's watch them all week.",
      openAgain:
        "Here is another way. Look at how things are at the start, and how they are at the end. What is different? Then look in the middle to see what made it change.",
      steps: [
        {
          ask: {
            say: "How do you think the cows felt on that first day?",
            passage:
              "On Monday a robot came to work on the farm. The cows stared at it for an hour.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "surprised",
                "they were surprised",
                "confused",
                "they were confused",
                "curious",
                "they were curious",
                "weird",
                "nervous",
                "shy",
                "scared",
                "a little scared",
                "they were scared",
                "worried",
                "not sure",
                "they weren't sure",
                "they didn't know what it was",
                "they thought it was weird",
              ],
              mustInclude:
                "Says surprised, curious, confused, unsure, nervous or something like it.",
              commonMistakes: ["they loved it", "sleepy", "hungry"],
            },
          },
          hint: "They had never seen one before. When do you stare at something for that long?",
          answer: "They were surprised, and maybe not so sure about it.",
        },
        {
          ask: {
            say: "How is this robot treating the cows?",
            passage:
              "The robot bowed. It said good morning to each cow by name.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "nice",
                "nicely",
                "it's nice",
                "it's being nice",
                "he's nice",
                "he's being nice",
                "very nice",
                "really nice",
                "kind",
                "it's kind",
                "it's being kind",
                "polite",
                "it's polite",
                "it's being polite",
                "friendly",
                "it's friendly",
                "good",
                "like friends",
                "like people",
              ],
              mustInclude: "Says nicely, politely, kindly or like friends.",
              commonMistakes: ["mean", "it's bossy", "it's milking them"],
            },
          },
          hint: "What if somebody new did that for you?",
          answer: "It's being polite and kind. It even learned their names!",
        },
        {
          ask: {
            say: "It's Friday, and the robot isn't at the gate. What do the cows do?",
            passage:
              "By Friday, the cows would not come in from the field unless the robot was at the gate.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "they don't come in",
                "they don't come",
                "they won't come in",
                "they won't come",
                "they stay out",
                "they stay outside",
                "they stay in the field",
                "they stay there",
                "stay in the field",
                "stay there",
                "they wait",
                "they wait for it",
                "they wait for the robot",
                "wait for the robot",
                "nothing",
                "they don't move",
              ],
              mustInclude:
                "Says they stay in the field, wait or don't come in.",
              commonMistakes: ["they come in", "they run off", "they go home"],
            },
          },
          hint: "Unless means only if. They come in only if it's there.",
          answer:
            "They stay in the field and wait for it. That's what you do for a friend.",
        },
      ],
    },
    checks: [
      {
        say: "What happened between Jo and Ravi?",
        passage:
          "On Monday, Jo sat on the bench with his book. On Tuesday, Ravi sat down too, and asked what the book was about. By Friday, there were two boys laughing on the bench, and nobody was reading.",
        expected: {
          kind: "open",
          accept: [
            "they became friends",
            "they became good friends",
            "they're friends",
            "they are friends",
            "they're friends now",
            "they are friends now",
            "they made friends",
            "they got to be friends",
            "they turned into friends",
            "they were friends",
            "friends",
            "they like each other",
            "they got to know each other",
            "he made a friend",
            "jo made a friend",
          ],
          mustInclude: "Says they became friends, or like each other.",
          commonMistakes: [
            "they lost the book",
            "they read the book",
            "they had a fight",
            "they sat down",
          ],
        },
      },
      {
        say: "How does the old cat feel about the kitten now?",
        passage:
          "On Monday, the old cat hissed at the new kitten. On Tuesday, she hissed again, but not so loud. By Sunday, the kitten was asleep on her tail, and the old cat didn't move an inch.",
        expected: {
          kind: "open",
          accept: [
            "she likes it",
            "she likes him",
            "she likes her",
            "she likes the kitten",
            "she loves it",
            "she loves him",
            "she loves her",
            "she loves the kitten",
            "they're friends",
            "they are friends",
            "happy",
            "good",
            "she got used to it",
            "she's used to it",
            "she doesn't mind",
            "she doesn't mind it",
            "she's okay with it",
            "she cares about it",
            "she doesn't want to wake it up",
            "she doesn't want to wake it",
          ],
          mustInclude:
            "Says she likes it, cares about it, got used to it or doesn't mind it.",
          commonMistakes: [
            "she is mad",
            "she doesn't like it",
            "she wants to bite it",
            "her tail is stuck",
          ],
        },
      },
    ],
    samples: {
      right: [
        "they like it",
        "they love him now",
        "it's their friend",
        "um first they were like what's that but but now they want him to be there so they like him",
      ],
      wrong: [
        "they are mad",
        "they want to eat grass",
        "they think it's a tractor",
      ],
    },
  },
];

export const GRADE_2_READING: Question[] = [
  ...WORDS,
  ...ALOUD,
  ...DETAILS,
  ...IDEAS,
  ...MEANINGS,
  ...CLUES,
];

export const GRADE_2_READING_PAGES: Record<string, Page> = {
  "word-reading-3-001": {
    about: "the two letters that make the O in boat",
    page: "When O and A sit together, they say O, like in boat.",
    doodle: "boat",
  },
  "word-reading-3-002": {
    about: "how to read a word with two beats",
    page: "Rabbit has two beats, so you can read it in two bites.",
    doodle: "cake",
  },
  "word-reading-4-001": {
    about: "words with an extra part at the front",
    page: "The R and the E at the front of refilled mean again.",
    doodle: "robot",
  },
  "word-reading-4-002": {
    about: "words made of the same letters",
    page: "Untied and united have the same letters in another order.",
    doodle: "letter",
  },
  "read-aloud-3-001": {
    about: "reading the story of the snail captain",
    page: "The snail's boat was tied to a tree the whole time.",
    doodle: "boat",
  },
  "read-aloud-3-002": {
    about: "reading how otters sleep",
    page: "Sea otters wrap up in seaweed so they don't drift off.",
    doodle: "paw",
  },
  "read-aloud-4-001": {
    about: "reading the story of the button factory",
    page: "One of the robot's buttons was really a ladybug.",
    doodle: "bug",
  },
  "key-details-3-001": {
    about: "why the captain shut off the engine",
    page: "Mina could hear the whale once the loud engine was off.",
    doodle: "whale",
  },
  "key-details-3-002": {
    about: "how a trapdoor spider knows a bug is there",
    page: "A trapdoor spider can feel a bug bump her silk threads.",
    doodle: "spider",
  },
  "key-details-4-001": {
    about: "why a sheep went up in a balloon first",
    page: "A sheep rode in a hot air balloon before people did.",
    doodle: "kite",
  },
  "key-details-4-002": {
    about: "how to tell a dolphin from a shark",
    page: "A dolphin's tail goes up and down, and a shark's doesn't.",
    doodle: "whale",
  },
  "main-idea-3-001": {
    about: "what the sloth page was all about",
    page: "Sloths do just about everything slowly.",
    doodle: "bed",
  },
  "main-idea-3-002": {
    about: "what the helicopter page was all about",
    page: "A helicopter can fly in ways that most planes can't.",
    doodle: "plane",
  },
  "main-idea-4-001": {
    about: "what beavers do for other animals",
    page: "When beavers make a pond, lots of other animals use it.",
    doodle: "drop",
  },
  "main-idea-4-002": {
    about: "spotting the sentence that doesn't belong",
    page: "A sentence can be true and still be in the wrong place.",
    doodle: "book",
  },
  "vocabulary-3-001": {
    about: "what exhausted means",
    page: "Exhausted means very, very tired.",
    doodle: "bed",
  },
  "vocabulary-3-002": {
    about: "what rebuild means",
    page: "Rebuild means build it again.",
    doodle: "blocks",
  },
  "vocabulary-4-001": {
    about: "what a houseboat is",
    page: "A houseboat is a boat, and a boathouse is a house.",
    doodle: "house",
  },
  "vocabulary-4-002": {
    about: "words for a little cold and very cold",
    page: "Freezing is much colder than cool or chilly.",
    doodle: "snow",
  },
  "inference-3-001": {
    about: "why the dog went back under the bed",
    page: "Boots, a coat and an umbrella tell you that it's raining.",
    doodle: "drop",
  },
  "inference-3-002": {
    about: "who ate all the seeds",
    page: "Tracks to a tree and a bushy tail mean a squirrel.",
    doodle: "snow",
  },
  "inference-4-001": {
    about: "what was really going on with the captain",
    page: "What people do can tell you more than what they say.",
    doodle: "boat",
  },
  "inference-4-002": {
    about: "how the cows changed their minds about the robot",
    page: "The robot was kind, so the cows learned to trust it.",
    doodle: "robot",
  },
};

export const GRADE_2_READING_MUDDLES: Muddle[] = [
  {
    questionId: "key-details-3-002",
    claim:
      "A book told me that a snake has no ears you can see. So if I walk up behind it, it can't know that I'm there.",
    isRight: false,
    then: {
      say: "How could the snake know?",
      expected: {
        kind: "open",
        accept: [
          "it feels you",
          "it can feel you",
          "it feels it",
          "it can feel it",
          "it feels the ground",
          "it feels the ground move",
          "it feels the ground shake",
          "it can feel the ground shake",
          "the ground shakes",
          "it feels your feet",
          "it feels your footsteps",
          "it feels you walking",
          "it can feel you walking",
          "it can hear you",
          "it hears you",
          "it can smell you",
          "it smells you",
          "with its tongue",
          "it turns around",
          "it sees you",
        ],
        mustInclude:
          "Says it can feel the ground shake or your steps, or hear, smell or see you.",
        commonMistakes: ["it can't", "it has big ears", "somebody tells it"],
      },
    },
    oh: "Oh! It can feel my feet on the ground.",
    look: "A snake can feel your steps shake the ground.",
  },
  {
    questionId: "key-details-4-002",
    claim:
      "I want to tell a bee from a fly. They both have wings, so I look for wings. If it has wings, it's a bee.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "they both have wings",
          "both have wings",
          "both of them have wings",
          "flies have wings too",
          "a fly has wings too",
          "a fly has wings",
          "flies have wings",
          "it could be a fly",
          "it might be a fly",
          "that's the same",
          "wings are the same",
          "you need something different",
          "you have to look for something different",
          "look for stripes",
          "you should look for stripes",
          "bees have stripes",
          "lots of bugs have wings",
        ],
        mustInclude:
          "Says that flies have wings too, or that he should look for something that is different.",
        commonMistakes: [
          "bees don't have wings",
          "flies can't fly",
          "bees make honey",
        ],
      },
    },
    oh: "Oh! A fly has wings, too. I should look for something that's different.",
    look: "To tell two things apart, look for what is different.",
  },
  {
    questionId: "main-idea-3-001",
    claim:
      "I was reading a page about trains. There were fast trains, old trains, and trains that carry cars. So the whole page is about cars.",
    isRight: false,
    then: {
      say: "What is the whole page about?",
      expected: {
        kind: "phrase",
        accept: [
          "trains",
          "the trains",
          "it's about trains",
          "it's trains",
          "all kinds of trains",
          "different trains",
          "different kinds of trains",
          "kinds of trains",
          "lots of trains",
        ],
        mustInclude: "Says trains.",
        commonMistakes: ["cars", "fast trains", "driving"],
      },
    },
    oh: "Oh! Trains. The cars were only in one part of it.",
    look: "The page is about all kinds of trains.",
  },
  {
    questionId: "main-idea-4-001",
    claim:
      "I was reading a page about how to wash an elephant. One line said her name was Rosie. So the main idea is that she is called Rosie.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "that's just a detail",
          "it's just a detail",
          "that's a detail",
          "it's a detail",
          "it's only one line",
          "that's only one line",
          "it's just one line",
          "it's just one part",
          "that's just one part",
          "it's not about her name",
          "it's not about the name",
          "it's about washing",
          "it's about washing an elephant",
          "it's about how to wash an elephant",
          "it's about washing the elephant",
          "the main idea is washing an elephant",
          "the main idea is how to wash an elephant",
          "the whole page is about washing an elephant",
        ],
        mustInclude:
          "Says the name is only a detail or one part, or that the page is about washing an elephant.",
        commonMistakes: [
          "that's not her name",
          "elephants are big",
          "elephants don't wash",
        ],
      },
    },
    oh: "Oh! It's about washing an elephant. Her name was only one little part.",
    look: "The main idea is what the whole page is about, not one little part.",
  },
  {
    questionId: "vocabulary-3-002",
    claim:
      "My soup got cold, and somebody told me to reheat it. So I put it in the freezer. I think R E means not.",
    isRight: false,
    then: {
      say: "What does reheat mean?",
      expected: {
        kind: "phrase",
        accept: [
          "heat it again",
          "heat again",
          "to heat it again",
          "heat it up again",
          "heat it up",
          "make it hot again",
          "to make it hot again",
          "make it hot",
          "get it hot again",
          "warm it up",
          "warm it up again",
          "make it warm again",
          "it means heat it again",
          "it means make it hot again",
          "make it hot one more time",
        ],
        mustInclude: "Says heat it, or make it hot or warm, again.",
        commonMistakes: ["make it cold", "don't heat it", "eat it"],
      },
    },
    oh: "Oh! Heat it again. Now I have soup you can skate on.",
    look: "Reheat means to make it hot again.",
  },
  {
    questionId: "vocabulary-4-001",
    claim:
      "My friend has a goldfish bowl. It starts with goldfish, so I think a goldfish bowl is a kind of fish.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's a bowl",
          "it's a kind of bowl",
          "it's a bowl for fish",
          "it's a bowl for a fish",
          "it's a bowl for a goldfish",
          "it's a bowl with a fish in it",
          "a bowl",
          "a bowl for a goldfish",
          "it's where the fish lives",
          "it's where a goldfish lives",
          "the last word is bowl",
          "you have to look at the last word",
          "look at the last word",
          "you have to look at the end",
          "it ends in bowl",
        ],
        mustInclude:
          "Says it is a bowl, or that the last word tells you what it is.",
        commonMistakes: [
          "it's a goldfish",
          "it's gold",
          "fish don't like bowls",
        ],
      },
    },
    oh: "Oh! It's a bowl. I have to look at the last word.",
    look: "The last word tells you what a thing is. A goldfish bowl is a bowl.",
  },
  {
    questionId: "vocabulary-4-002",
    claim:
      "My bath is warm, the sand at the beach is hot, and the water in the pan is boiling. So I say boiling is the hottest word.",
    isRight: true,
    then: {
      say: "Which word is the hottest?",
      expected: {
        kind: "phrase",
        accept: [
          "boiling",
          "boiling is",
          "it's boiling",
          "the word boiling",
          "boiling hot",
          "the pan",
        ],
        mustInclude: "Says boiling.",
        commonMistakes: ["warm", "hot", "the beach"],
      },
    },
    oh: "Oh, good! Boiling. We think the same.",
    look: "Boiling is hotter than hot, and hot is hotter than warm.",
  },
  {
    questionId: "inference-3-002",
    claim:
      "My cheese is gone. There's a tiny round hole at the bottom of the wall, and tiny crumbs in front of it. So I think a mouse took it.",
    isRight: true,
    then: {
      say: "Who do you think took it?",
      expected: {
        kind: "phrase",
        accept: [
          "a mouse",
          "the mouse",
          "mouse",
          "mice",
          "it was a mouse",
          "a rat",
          "a little mouse",
        ],
        mustInclude: "Says a mouse, or another tiny animal.",
        commonMistakes: ["a cow", "the wall", "nobody"],
      },
    },
    oh: "Oh, good! We found the same clues.",
    look: "A tiny hole with crumbs in front of it is a good clue for a mouse.",
  },
  {
    questionId: "inference-4-001",
    claim:
      "The cook said his soup was the best in the world. Then he gave all of it to a plant. So I think he likes his soup.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "he doesn't like it",
          "he didn't like it",
          "he doesn't like the soup",
          "he didn't like the soup",
          "he didn't eat it",
          "he didn't drink it",
          "he didn't want it",
          "he gave it away",
          "he gave it to the plant",
          "he gave it to a plant",
          "he would eat it if he liked it",
          "if he liked it he would eat it",
          "the soup was bad",
          "it was bad",
          "it was yucky",
          "he just said that",
          "look at what he did",
          "you have to look at what he did",
        ],
        mustInclude:
          "Says the cook didn't like or didn't eat it, or that what he did counts more than what he said.",
        commonMistakes: [
          "plants don't like soup",
          "he likes it",
          "the plant was hungry",
        ],
      },
    },
    oh: "Oh! He doesn't like it one bit. The plant had to have it.",
    look: "Look at what people do, not only at what they say.",
  },
];
