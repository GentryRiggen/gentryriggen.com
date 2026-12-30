import type { Question } from "../types";
import { tapAsk } from "./choices";

export const WORD_READING: Question[] = [
  {
    id: "word-reading-1-001",
    skill: "word-reading",
    level: 1,
    say: "Here is a silly sentence. Can you read it out loud?",
    otherWay: "Something funny is going on in these words. Read them to me.",
    passage: "A fish can shop on a ship.",
    expected: { kind: "readAloud", targets: ["fish", "shop", "ship"] },
    hint: "Look for S and H side by side. Together they make one quiet sound, like the end of the word hush.",
    answer: "It says, a fish can shop on a ship.",
    lesson: {
      open: "Not knowing a word yet is how every reader starts. Let's take this one in little bits. I go first, then you.",
      openAgain:
        "Here is another way. Put a finger to your lips, like you want a noisy room to be quiet. The sound you make is S and H working as a team. The team can start a word, or end one.",
      steps: [
        {
          ask: {
            say: "Listen to these words. Then read them back to me.",
            passage: "A fish can",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["fish"] },
          },
          hint: "S and H are at the end of the second word. Let that quiet sound last a little.",
          answer: "It says, a fish can.",
        },
        {
          ask: {
            say: "Now these words. Listen, then read them back.",
            passage: "can shop on",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["shop"] },
          },
          hint: "This time S and H come first. Start the second word with the quiet sound.",
          answer: "It says, can shop on.",
        },
        {
          ask: {
            say: "Here is the last bit. Listen, then read it back.",
            passage: "on a ship.",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["ship"] },
          },
          hint: "Start the last word with the quiet sound. Close your lips to finish it.",
          answer: "It says, on a ship.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new one, all yours. Read it out loud.",
        passage: "The shell is in a dish.",
        expected: { kind: "readAloud", targets: ["shell", "dish"] },
      },
      {
        say: "Try this new sentence. Read it out loud.",
        passage: "I wish I had a red shed.",
        expected: { kind: "readAloud", targets: ["wish", "shed"] },
      },
    ],
    samples: {
      right: [
        "A fish can shop on a ship.",
        "a fish can shop on a ship",
        "a fish can sh shop on a ship",
        "um okay a fish can can shop on a on a ship ha that's silly",
      ],
      wrong: [
        "a fins can sop on a sip",
        "there's a fish in a boat",
        "the fish is swimming",
      ],
    },
  },
  {
    id: "word-reading-6-001",
    skill: "word-reading",
    level: 6,
    say: "Some of these words are built from smaller parts. Read the sentence out loud.",
    otherWay:
      "This sentence is short, but its words are not. Take them piece by piece and read it to me.",
    passage: "The careless inventor redesigned her unbelievable flying sofa.",
    expected: {
      kind: "readAloud",
      targets: ["careless", "redesigned", "unbelievable"],
    },
    hint: "Cover the beginning or the ending of a long word. Read the part that is left, then put the pieces back.",
    answer:
      "It says, the careless inventor redesigned her unbelievable flying sofa.",
    lesson: {
      open: "Long words trip up everybody, grown-ups too. The trick is to take them apart. I'll read a piece, then you read it back.",
      openAgain:
        "Here is another way. A long word is like a train. One car carries the main meaning. Smaller cars hook on at the front and at the back. Read one car at a time, then run the whole train.",
      steps: [
        {
          ask: {
            say: "Listen to these three words. Then read them back.",
            passage: "The careless inventor",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["careless"] },
          },
          hint: "Find care inside the second word. The ending on it means without.",
          answer:
            "It says, the careless inventor. Careless means without much care.",
        },
        {
          ask: {
            say: "Listen to the next three. Then read them back.",
            passage: "redesigned her unbelievable",
            hearFirst: true,
            expected: {
              kind: "readAloud",
              targets: ["redesigned", "unbelievable"],
            },
          },
          hint: "Find design inside the first word. The two letters in front of it mean again.",
          answer:
            "It says, redesigned her unbelievable. Redesigned means designed again.",
        },
        {
          ask: {
            say: "Here is the longest word of all, and two friends. Listen, then read them back.",
            passage: "unbelievable flying sofa.",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["unbelievable"] },
          },
          hint: "Look for most of believe in the middle of the longest word. The two letters in front of it mean not.",
          answer:
            "It says, unbelievable flying sofa. Unbelievable means hard to believe.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new sentence with words built the same way. Read it out loud.",
        passage: "The restless dragon unfolded its remarkable wings.",
        expected: {
          kind: "readAloud",
          targets: ["restless", "unfolded", "remarkable"],
        },
      },
      {
        say: "Try this new one, piece by piece. Read it out loud.",
        passage: "An unbreakable robot refilled the bottomless soup bowl.",
        expected: {
          kind: "readAloud",
          targets: ["unbreakable", "refilled", "bottomless"],
        },
      },
    ],
    samples: {
      right: [
        "The careless inventor redesigned her unbelievable flying sofa.",
        "the careless inventor redesigned her unbelievable flying sofa",
        "the care careless inventor re redesigned her unbelievable flying sofa",
        "okay the careless inventor um redesigned her un unbeliev unbelievable flying sofa wait a flying sofa",
      ],
      wrong: [
        "the car less in for red signed her flying so far",
        "the careful invention designed a believable flying sofa",
        "something about a flying sofa",
      ],
    },
  },
  {
    id: "word-reading-1-002",
    skill: "word-reading",
    level: 1,
    ...tapAsk(
      "Look hard at these words. Which one says ship?",
      ["sip", "*ship", "shop", "chip"],
      { quiet: true }
    ),
    otherWay:
      "One of these words is ship, the kind that sails. Can you find it?",
    hint: "Say ship slowly. Listen for the first sound, then the middle sound.",
    answer:
      "S and H make the first sound, I is in the middle, and P is at the end. That says ship.",
    lesson: {
      open: "Some words look almost like twins, so they trip up lots of readers. Let's find the little parts that make them different.",
      openAgain:
        "Here is another way. Say the word slowly and stretch it out like a rubber band. Listen for the front, the middle and the end. Then put your finger under each word and see if the letters match all three.",
      steps: [
        {
          ask: tapAsk(
            "Listen to the start of shell and shoe. Which letters make that sound?",
            ["ch", "*sh", "th"],
            { quiet: true }
          ),
          hint: "It takes two letters. One starts the word sun, and the other starts the word hat.",
          answer: "It is S and H. Together they make one quiet sound.",
        },
        {
          ask: tapAsk(
            "Now listen to the middle of ship. Which letter makes that sound?",
            ["*i", "e", "o"],
            { quiet: true }
          ),
          hint: "It is the same sound that starts the word itch.",
          answer: "It is the letter I, the same sound that starts itch.",
        },
        {
          ask: tapAsk(
            "Which of these words starts the same way as shell?",
            ["chat", "sled", "*shed"],
            { quiet: true }
          ),
          hint: "Look at the first two letters of each word. You want S and H.",
          answer: "Shed starts like shell. S and H are at the front.",
        },
      ],
    },
    prove: tapAsk(
      "Which one of these words says fish?",
      ["fist", "dish", "fit", "*fish"],
      { quiet: true }
    ),
    checks: [
      tapAsk(
        "Which one of these words says shut?",
        ["*shut", "such", "shot", "hut"],
        {
          quiet: true,
        }
      ),
      tapAsk(
        "Which one of these words says wish?",
        ["with", "dish", "*wish", "wash"],
        {
          quiet: true,
        }
      ),
      tapAsk(
        "Which one of these words says rush?",
        ["rash", "rust", "hush", "*rush"],
        {
          quiet: true,
        }
      ),
    ],
  },
  {
    id: "word-reading-5-001",
    skill: "word-reading",
    level: 5,
    ...tapAsk(
      "These long words look a lot alike. Which one says invisible?",
      ["invincible", "indivisible", "*invisible", "invaluable"],
      { quiet: true }
    ),
    otherWay:
      "Something you can't see is invisible. Which of these is that word?",
    hint: "They all start with I N. Look closely at the next three letters, right after that.",
    answer:
      "In invisible, the letters right after I N are V I S, like the start of visit. The other words have different letters there.",
    lesson: {
      open: "These words are look-alikes, and they fool grown-ups too. The trick is to check the middle, not just the front. Let's take a few apart.",
      openAgain:
        "Here is another way. Don't trust the first letters, because lots of long words start the same. Slide your finger under the word, one beat at a time. If a beat doesn't match what you heard, move on to the next word.",
      steps: [
        {
          ask: tapAsk(
            "A shorter word hides inside invisible. It means that something can be seen. Which word is it?",
            ["vision", "*visible", "divisible"],
            { quiet: true }
          ),
          hint: "Take the first two letters off invisible. Everything after that stays.",
          answer:
            "It is visible. The I N in front means not, so invisible means not able to be seen.",
        },
        {
          ask: tapAsk(
            "A hero nobody can beat is invincible. That word starts with I N. Which three letters come next?",
            ["*vin", "vis", "div"],
            { quiet: true }
          ),
          hint: "Say the word slowly. The second beat sounds like the start of vinegar.",
          answer: "It is V I N, the same as the start of vinegar.",
        },
        {
          ask: tapAsk(
            "Now be a letter detective. Which of these words has V I S inside it?",
            ["elevation", "celebration", "*television"],
            { quiet: true }
          ),
          hint: "Slide your finger along each word and stop at the V. Look at the two letters after it.",
          answer:
            "Television has it. V, I, S come right after the letters T E L E.",
        },
      ],
    },
    prove: tapAsk(
      "Here are three more look-alikes. Which one says experiment?",
      ["experience", "*experiment", "expedition", "experimental"],
      { quiet: true }
    ),
    checks: [
      tapAsk(
        "Which one of these words says conversation?",
        ["*conversation", "conservation", "concentration", "conversion"],
        { quiet: true }
      ),
      tapAsk(
        "Which one of these words says electricity?",
        ["electrician", "electronic", "electrical", "*electricity"],
        { quiet: true }
      ),
      tapAsk(
        "Which one of these words says exploration?",
        ["explanation", "explosion", "*exploration", "expiration"],
        { quiet: true }
      ),
    ],
  },
  {
    id: "word-reading-2-001",
    skill: "word-reading",
    level: 2,
    say: "There is a sneaky letter in some of these words. Can you read this out loud?",
    otherWay:
      "This animal has been very busy. Read the words to me and find out how.",
    passage: "The snake made a kite and a cape.",
    expected: { kind: "readAloud", targets: ["snake", "made", "kite", "cape"] },
    hint: "Look for words that end in E. That E is silent, and it makes the other vowel say its own name.",
    answer: "It says, the snake made a kite and a cape.",
    lesson: {
      open: "Silent letters fool nearly everybody at first. Let's take this in little bits. I go first, then you.",
      openAgain:
        "Here is another way. Think of the word hop. Put an E on the end, and it turns into hope. The E makes no sound of its own. It only tells the O to say its name.",
      steps: [
        {
          ask: {
            say: "Listen to these words. Then read them back to me.",
            passage: "The snake made",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["snake", "made"] },
          },
          hint: "The last two words both end in a silent E. The A in each one says its own name.",
          answer: "It says, the snake made.",
        },
        {
          ask: {
            say: "Here is what he made. Listen, then read it back.",
            passage: "made a kite",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["kite"] },
          },
          hint: "Look at the last word. The I says its own name, and the E is silent.",
          answer: "It says, made a kite.",
        },
        {
          ask: {
            say: "Here is the end of it. Listen, then read it back.",
            passage: "and a cape.",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["cape"] },
          },
          hint: "Cover the last letter of the last word, and it says cap. Now let the E change it.",
          answer: "It says, and a cape.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new one, all yours. Read it out loud.",
        passage: "We rode a bike to the lake.",
        expected: { kind: "readAloud", targets: ["rode", "bike", "lake"] },
      },
      {
        say: "Try this new sentence. Read it out loud.",
        passage: "The mule hid a bone in a hole.",
        expected: { kind: "readAloud", targets: ["mule", "bone", "hole"] },
      },
    ],
    samples: {
      right: [
        "The snake made a kite and a cape.",
        "the snake maid a kite and a cape",
        "the sn snake made a kit kite and a cape",
        "um the snake made a made a kite and a a cape like a superhero",
      ],
      wrong: [
        "the snack mad a kit and a cap",
        "there's a snake with a kite",
        "the snake can fly",
      ],
    },
  },
  {
    id: "word-reading-5-002",
    skill: "word-reading",
    level: 5,
    say: "The endings of these long words are worth a look. Read the sentence out loud.",
    otherWay:
      "Something odd came in the mail, and look what it started. Read it to me.",
    passage: "The mysterious invitation caused a huge celebration.",
    expected: {
      kind: "readAloud",
      targets: ["mysterious", "invitation", "celebration"],
    },
    hint: "The ending T I O N sounds like shun. Read the start of the word first, then add the ending.",
    answer: "It says, the mysterious invitation caused a huge celebration.",
    lesson: {
      open: "Long words like these are really short pieces in a row. I'll read a few words, then you read them back.",
      openAgain:
        "Here is another way. Lots of long words share the same few endings. Once you know how an ending sounds, you know the end of hundreds of words. So cover the ending, read what is left, and then let the ending back in.",
      steps: [
        {
          ask: {
            say: "Listen to these three words. Then read them back.",
            passage: "The mysterious invitation",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["mysterious"] },
          },
          hint: "Most of the word mystery is hiding in the second word. The ending O U S sounds like the word us.",
          answer:
            "It says, the mysterious invitation. Mysterious means full of mystery.",
        },
        {
          ask: {
            say: "Listen to the next three. Then read them back.",
            passage: "invitation caused a",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["invitation"] },
          },
          hint: "The first word starts out a lot like invite. Then comes the shun sound at the end.",
          answer:
            "It says, invitation caused a. An invitation is what you get when somebody invites you.",
        },
        {
          ask: {
            say: "Here is the end of the sentence. Listen, then read it back.",
            passage: "a huge celebration.",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["celebration"] },
          },
          hint: "The last word has four beats, and the last beat is the shun sound.",
          answer:
            "It says, a huge celebration. A celebration is when people celebrate.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new sentence with endings like those. Read it out loud.",
        passage: "The nervous magician asked for our attention.",
        expected: { kind: "readAloud", targets: ["nervous", "attention"] },
      },
      {
        say: "Try this new one, piece by piece. Read it out loud.",
        passage: "A curious penguin interrupted the whole conversation.",
        expected: { kind: "readAloud", targets: ["curious", "conversation"] },
      },
    ],
    samples: {
      right: [
        "The mysterious invitation caused a huge celebration.",
        "the mysterious invitation caused a huge celebration",
        "the mis mysterious invitation caused a huge cel celebration",
        "okay the mysterious in invitation um caused a huge celebration oh like a party",
      ],
      wrong: [
        "the mister invited a huge celery",
        "the mystery invited us to celebrate",
        "somebody got an invitation to a party",
      ],
    },
  },
];
