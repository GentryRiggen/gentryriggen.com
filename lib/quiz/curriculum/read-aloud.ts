import type { Question } from "../types";

export const READ_ALOUD: Question[] = [
  {
    id: "read-aloud-1-001",
    skill: "read-aloud",
    level: 1,
    say: "This little story is about a pet. Can you read it out loud to me?",
    otherWay: "You be the storyteller. Read this story in your best voice.",
    passage: "My pet bug is Zip. Zip can hop. Hop, Zip, hop! Zip is on my hat.",
    expected: { kind: "readAloud" },
    hint: "Go one word at a time. Say the sound of each letter, then push the sounds together.",
    answer:
      "It says, my pet bug is Zip. Zip can hop. Hop, Zip, hop! Zip is on my hat.",
    lesson: {
      open: "Okay, let's read it together, a little bit at a time. I'll read a bit first. Then you read the same bit.",
      openAgain:
        "Here is another way. Point under the first letter of a word. Slide your finger along and say each sound as you pass it. When you get to the end, say the whole word.",
      steps: [
        {
          ask: {
            say: "Listen to this bit. Then read it back to me.",
            passage: "My pet bug is Zip.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word is the pet's name. It starts with a buzzing sound.",
          answer: "It says, my pet bug is Zip.",
        },
        {
          ask: {
            say: "Here is what the pet can do. Listen, then read it back.",
            passage: "Zip can hop.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "There are three short words. Point to each one as you say it.",
          answer: "It says, Zip can hop.",
        },
        {
          ask: {
            say: "Now where is that pet? Listen, then read it back.",
            passage: "Zip is on my hat.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word has three sounds. It is something you wear on your head.",
          answer: "It says, Zip is on my hat.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new bit, all yours. Read it out loud.",
        passage: "My cat is Max. He can nap on a big rug.",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new bit. Read it out loud.",
        passage: "The wet pig ran in the mud. He did not get a bath!",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "My pet bug is Zip. Zip can hop. Hop, Zip, hop! Zip is on my hat.",
        "my pet bug is zip zip can hop hop zip hop zip is on my hat",
        "my pet bug is zip zip can hop hop zip hop zip is in my hat",
        "my p pet bug is um zip zip can hop hop zip hop he's zip is on my my hat",
      ],
      wrong: [
        "my bug can go on a hat",
        "there is a bug and he jumps",
        "my pet dog is big he can run and run",
      ],
    },
  },
  {
    id: "read-aloud-5-001",
    skill: "read-aloud",
    level: 5,
    say: "You are the narrator of this deep sea story. Read it out loud.",
    otherWay:
      "Imagine this is the start of a movie, and you are the voice telling it. Read it out loud.",
    passage:
      "The old submarine creaked as it slipped past the last of the sunlight. Outside the window, a tiny green light blinked. Then another light answered. “We have company,” the captain whispered. Hundreds of glowing jellyfish drifted by, as calm as lanterns in a parade.",
    expected: { kind: "readAloud" },
    hint: "Break a long word into beats and say one beat at a time. Take a breath at each period.",
    answer:
      "It says, the old submarine creaked as it slipped past the last of the sunlight. Outside the window, a tiny green light blinked. Then another light answered. “We have company,” the captain whispered. Hundreds of glowing jellyfish drifted by, as calm as lanterns in a parade.",
    lesson: {
      open: "There are some chewy words in this one. Let's practice the hardest bits. I'll read each one, then you read it back.",
      openAgain:
        "Here is another way. Read it as if you are telling a secret to a friend. Say the words that belong together in one breath, and rest at each period. If a word stops you, find a small piece you know and build out from there.",
      steps: [
        {
          ask: {
            say: "Listen to how it begins. Then read it back.",
            passage: "The old submarine creaked",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The longest word has three beats. The last beat sounds like the end of the word machine.",
          answer: "It says, the old submarine creaked.",
        },
        {
          ask: {
            say: "Now the captain speaks. Listen, then read it back.",
            passage: "“We have company,” the captain whispered.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The marks around the first three words mean someone is talking. The H in the last word comes after a W, and it hides.",
          answer: "It says, we have company, the captain whispered.",
        },
        {
          ask: {
            say: "Here is what they saw. Listen, then read it back.",
            passage: "Hundreds of glowing jellyfish drifted by",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The longest word is two words stuck together. Find the small word at the end of it first.",
          answer: "It says, hundreds of glowing jellyfish drifted by.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, all yours. Read it out loud.",
        passage:
          "The rescue helicopter hovered above the windy harbor. Its spotlight swept across the waves until something waved back. It was a very surprised octopus.",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "The astronaut opened her lunch and watched her sandwich float away. She chased it past the computers, around a corner, and straight into the captain's helmet.",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "The old submarine creaked as it slipped past the last of the sunlight. Outside the window, a tiny green light blinked. Then another light answered. We have company, the captain whispered. Hundreds of glowing jellyfish drifted by, as calm as lanterns in a parade.",
        "the old submarine creaked as it slipped past the last of the sunlight outside the window a tiny green light blinked then another light answered we have company the captain whispered hundreds of glowing jellyfish drifted by as calm as lanterns in the parade",
        "the old submarine cracked as it slipped past the last of the sunlight outside the window a tiny green light blinked then another light answered we have company the captain whispered hundreds of glowing jellyfish drifted by as calm as lanterns in a parade",
        "the old sub submarine creaked as it as it slipped past the last of the sunlight outside the window a tiny green light blinked um then another light answered we have company the captain whispered hundreds of glowing jelly jellyfish drifted by as calm as lan lanterns in a parade",
      ],
      wrong: [
        "the old submarine went down and there was a light and then jellyfish",
        "the old summer camp is lost out the window a tiny light then the captain hundred of jelly",
        "it's about a submarine and they see a bunch of jellyfish that glow",
      ],
    },
  },
  {
    id: "read-aloud-2-001",
    skill: "read-aloud",
    level: 2,
    say: "Here is a story about a dog in the snow. Can you read it out loud to me?",
    otherWay:
      "Pretend a friend is on the phone and wants to hear this story. Read it out loud.",
    passage:
      "My dog can ride on a sled. We go fast down the hill. He barks at all the trees!",
    expected: { kind: "readAloud" },
    hint: "Take one word at a time. Put your finger under it, say its sounds, then slide them together.",
    answer:
      "It says, my dog can ride on a sled. We go fast down the hill. He barks at all the trees!",
    lesson: {
      open: "That's all right. We can share it. I'll read a bit first, and then you read the same bit.",
      openAgain:
        "Here is another way. Read a sentence slowly, just to work out the words. Then read it again, the way you would say it to a friend. The second time is always easier.",
      steps: [
        {
          ask: {
            say: "Listen to how it starts. Then read it back to me.",
            passage: "My dog can ride on a sled.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word starts with two sounds close together, S and L. Say them both.",
          answer: "It says, my dog can ride on a sled.",
        },
        {
          ask: {
            say: "Now off they go. Listen, then read it back.",
            passage: "We go fast down the hill.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word rhymes with pill and will.",
          answer: "It says, we go fast down the hill.",
        },
        {
          ask: {
            say: "Here is the noisy part. Listen, then read it back.",
            passage: "He barks at all the trees!",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "In the last word, two Es sit side by side. Together they say E.",
          answer: "It says, he barks at all the trees!",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, all yours. Read it out loud.",
        passage:
          "The bus stops by the pond. Ten ducks get on. They all want to sit in front!",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "A crab sat on the sand. A wave came up. Now the crab is in the sea!",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "My dog can ride on a sled. We go fast down the hill. He barks at all the trees!",
        "my dog can ride on a sled we go fast down the hill he barks at all the trees",
        "my dog can ride on the sled we go fast down a hill he barks at all the trees",
        "my d dog can ride on a s sled we go um we go fast down the hill he barks at at all the trees",
      ],
      wrong: [
        "my dog likes snow and he runs",
        "the dog is on a sled and he barks",
        "my dad can drive a red car down the road",
      ],
    },
  },
  {
    id: "read-aloud-6-001",
    skill: "read-aloud",
    level: 6,
    say: "This story takes place high above the Earth. Read it out loud, and make it come alive.",
    otherWay:
      "Imagine you are reading this to a room full of people who love space. Read it out loud.",
    passage:
      "The repair robot rolled slowly along the outside of the space station. Below it, the whole Earth was turning, blue and white and silent. “One loose bolt, as promised,” it reported. It gave the bolt a gentle twist. Then, because nobody was watching, it waved at Australia.",
    expected: { kind: "readAloud" },
    hint: "Commas and periods show you where to rest. If a word is long, take it one beat at a time.",
    answer:
      "It says, the repair robot rolled slowly along the outside of the space station. Below it, the whole Earth was turning, blue and white and silent. “One loose bolt, as promised,” it reported. It gave the bolt a gentle twist. Then, because nobody was watching, it waved at Australia.",
    lesson: {
      open: "Even people who read out loud for a living practice first. Let's do that with a few pieces. I'll read each one, then you read it back.",
      openAgain:
        "Here is another way. Read it once in a whisper, only for yourself, and see which words slow you down. Work those out on their own. Then go back and read the whole thing for everybody.",
      steps: [
        {
          ask: {
            say: "Listen to how it begins. Then read it back.",
            passage: "The repair robot rolled slowly along the outside",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word is two short words put together. Look for the small word at the front of it.",
          answer: "It says, the repair robot rolled slowly along the outside.",
        },
        {
          ask: {
            say: "Now the robot speaks. Listen, then read it back.",
            passage: "“One loose bolt, as promised,” it reported.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The marks show which words the robot says. The word after the first one rhymes with moose.",
          answer: "It says, one loose bolt, as promised, it reported.",
        },
        {
          ask: {
            say: "Here is the funny part. Listen, then read it back.",
            passage: "because nobody was watching, it waved at Australia.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word is a place with kangaroos. Rest a little at the comma.",
          answer:
            "It says, because nobody was watching, it waved at Australia.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new one about a small traveler. Read it out loud.",
        passage:
          "A monarch butterfly weighs about as much as a paper clip. Still, it can fly thousands of miles to a warm forest. No other butterfly shows it the way, and it has never made the trip before.",
        expected: { kind: "readAloud" },
      },
      {
        say: "Try this new story. Read it out loud.",
        passage:
          "The ferry captain sounded the horn twice. A sleepy pelican on the railing opened one eye, considered the noise, and decided that it was not a pelican problem.",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "The repair robot rolled slowly along the outside of the space station. Below it, the whole Earth was turning, blue and white and silent. One loose bolt, as promised, it reported. It gave the bolt a gentle twist. Then, because nobody was watching, it waved at Australia.",
        "the repair robot rolled slowly along the outside of the space station below it the whole earth was turning blue and white and silent one loose bolt as promised it reported it gave the bolt a gentle twist then because nobody was watching it waved at australia",
        "the repair robot rolled slow along the outside of the space station below it the whole earth was turning blue and white and silent one lost bolt as promised it reported it gave the bolt a gentle twist then because nobody was watching it waved at australia",
        "the rep repair robot rolled slowly along the outside of the space station um below it the whole earth was turning blue and white and si silent one loose bolt as promised it reported it gave the bolt a gen gentle twist then because nobody was watching it waved at aus australia",
      ],
      wrong: [
        "the robot was on the space station and it fixed a bolt",
        "the red robot rolled along the side of the station and the earth was blue one bolt it said and then it waved",
        "it's about a robot in space who waves at a country",
      ],
    },
  },
];
