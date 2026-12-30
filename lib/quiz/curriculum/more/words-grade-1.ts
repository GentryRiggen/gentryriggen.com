import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

/** The word is heard and the choices are not: reading them is the task. */
const tapWord = (say: string, labels: string[]) =>
  tapAsk(say, labels, { quiet: true });

/** Reading words, one spelling pattern at a time, for grade 1. */
export const WORDS_GRADE_1: Question[] = [
  {
    id: "word-reading-1-003",
    skill: "word-reading",
    level: 1,
    ...tapWord("Look at how these words start. Which one says chin?", [
      "*chin",
      "shin",
      "can",
      "thin",
    ]),
    otherWay:
      "It's the bottom of your face, right under your mouth. Which word is chin?",
    hint: "Say chin slowly. It starts the same way as cheese, and two letters team up to make that sound.",
    answer:
      "C and H make the first sound, I is in the middle, and N is at the end. That says chin.",
    lesson: {
      open: "Some letters like to work in pairs. When two of them team up, they make one new sound. Let's meet two pairs.",
      openAgain:
        "Here is another way. Say the word to yourself, and feel what your mouth does. If your tongue peeks out between your teeth, look for T and H. If it sounds like the end of a sneeze, look for C and H.",
      steps: [
        {
          ask: tapWord(
            "Listen to the start of chair and cheese. Which letters make that sound?",
            ["sh", "*ch", "th"]
          ),
          hint: "It takes two letters. One starts the word cat, and the other starts the word hat.",
          answer: "It is C and H. Together they make one sound.",
        },
        {
          ask: tapWord(
            "Now listen to the start of thumb and think. Which letters make that sound?",
            ["sh", "ch", "*th"]
          ),
          hint: "Your tongue peeks out between your teeth. The first letter also starts the word top.",
          answer: "It is T and H. Your tongue peeks out when you say it.",
        },
        {
          ask: tapWord("Which of these words ends the same way as teeth?", [
            "*moth",
            "mop",
            "mush",
          ]),
          hint: "Look at the last two letters of each word. You want T and H.",
          answer: "Moth ends like teeth. T and H are at the end.",
        },
      ],
    },
    prove: tapWord(
      "Two and two make four. That is a bit of math. Which of these words says math?",
      ["mat", "*math", "mash", "match"]
    ),
    checks: [
      tapWord("Way too much jam! Which of these words says much?", [
        "moth",
        "mud",
        "mush",
        "*much",
      ]),
      tapWord(
        "The tub is full of warm water. Which of these words says bath?",
        ["bat", "bash", "*bath", "path"]
      ),
      tapWord("An axe can do this to a log. Which of these words says chop?", [
        "*chop",
        "hop",
        "chip",
        "shop",
      ]),
    ],
  },
  {
    id: "word-reading-1-004",
    skill: "word-reading",
    level: 1,
    ...tapWord(
      "Look all the way to the end of these words. Which one says duck?",
      ["dug", "luck", "dock", "*duck"]
    ),
    otherWay: "It swims on the pond, and it says quack. Which word is duck?",
    hint: "Say duck slowly. Listen to the middle, and then to the very last sound.",
    answer:
      "D is first, U is in the middle, and C and K finish it with one sound. That says duck.",
    lesson: {
      open: "Some words end with two letters that make only one sound. You don't say it twice. Let's look at a few endings.",
      openAgain:
        "Here is another way. Read up to the middle of the word, and wait there. Now look at the end. If the last two letters are twins, say them once. If they are C and K, say them once too, like at the end of sock.",
      steps: [
        {
          ask: tapWord(
            "Listen to the end of sock and neck. Which letters make that sound?",
            ["*ck", "sh", "ll"]
          ),
          hint: "Two letters share one sound here. One starts the word cat, and the other starts the word kite.",
          answer: "It is C and K. Side by side, they make just one sound.",
        },
        {
          ask: tapWord(
            "Now listen to the end of ball and doll. Which letters make that sound?",
            ["ss", "ck", "*ll"]
          ),
          hint: "It's the sound that starts the word leg. The letter that makes it has a twin here.",
          answer:
            "It is L and L. They stand side by side, but you say the sound once.",
        },
        {
          ask: tapWord("Which of these words rhymes with pick?", [
            "sock",
            "*sick",
            "sack",
          ]),
          hint: "Listen to the middle of pick. It's the same sound that starts the word itch.",
          answer: "Sick does. It ends with I, C and K, just like pick.",
        },
      ],
    },
    prove: tapWord("It goes ding dong. Which of these words says bell?", [
      "bill",
      "ball",
      "*bell",
      "belt",
    ]),
    checks: [
      tapWord(
        "You do this to a ball with your foot. Which of these words says kick?",
        ["kiss", "*kick", "king", "pick"]
      ),
      tapWord(
        "The ball went past the net, so it was a miss. Which of these words says miss?",
        ["*miss", "mitt", "mess", "mix"]
      ),
      tapWord(
        "It's fun to roll all the way down one. Which of these words says hill?",
        ["hid", "*hill", "hall", "hull"]
      ),
    ],
  },
  {
    id: "word-reading-1-005",
    skill: "word-reading",
    level: 1,
    ...tapWord("Listen all the way to the end. Which one says hand?", [
      "hang",
      "had",
      "land",
      "*hand",
    ]),
    otherWay: "It has five fingers. Which word is hand?",
    hint: "Say hand slowly. After the middle, there are two more sounds, close together.",
    answer:
      "H and A come first. Then come N and D, and you can hear them both. That says hand.",
    lesson: {
      open: "Lots of words finish with two sounds pressed close together. It's easy to miss one of them. Let's listen for both.",
      openAgain:
        "Here is another way. Say the word as slowly as a snail. Hold up a finger for each sound you hear. Then look at the letters, and see if every finger has one.",
      steps: [
        {
          ask: tapWord(
            "Listen to the end of sand and bend. Which two letters do you hear?",
            ["*nd", "st", "mp"]
          ),
          hint: "First comes the sound that starts nose. Then comes the sound that starts dog.",
          answer: "It is N and D. You hear them both, one after the other.",
        },
        {
          ask: tapWord(
            "Now listen to the end of jump and camp. Which two letters do you hear?",
            ["nd", "nk", "*mp"]
          ),
          hint: "Your lips close for both of these sounds. The first one also starts the word moon.",
          answer: "It is M and P. Your lips close for both of them.",
        },
        {
          ask: tapWord("Which of these words ends the same way as best?", [
            "net",
            "*nest",
            "neck",
          ]),
          hint: "Look for S and T, side by side at the end.",
          answer: "Nest does. S and T are at the end of both words.",
        },
      ],
    },
    prove: tapWord(
      "It lights up a dark room. Which of these words says lamp?",
      ["land", "lump", "*lamp", "lap"]
    ),
    checks: [
      tapWord("You wash the cups in it. Which of these words says sink?", [
        "sing",
        "*sink",
        "sank",
        "sick",
      ]),
      tapWord(
        "The frog jumps into it with a splash. Which of these words says pond?",
        ["*pond", "bond", "pod", "pop"]
      ),
      tapWord(
        "After a long walk, you sit down for one. Which of these words says rest?",
        ["west", "red", "*rest", "rust"]
      ),
    ],
  },
  {
    id: "word-reading-1-006",
    skill: "word-reading",
    level: 1,
    ...tapWord("The start is the tricky part this time. Which one says flag?", [
      "*flag",
      "flap",
      "fang",
      "lag",
    ]),
    otherWay: "It flies at the top of a pole. Which word is flag?",
    hint: "Say flag slowly. You hear two sounds before the middle, so look for two letters at the front.",
    answer:
      "F and L are at the front, and you hear them both. Then come A and G. That says flag.",
    lesson: {
      open: "Some words start with two sounds, one right behind the other. It's easy to skip one. Let's listen to a few of them.",
      openAgain:
        "Here is another way. Say the first sound and hold on to it. Then slide right into the next sound, like going down a slide. Now read the rest of the word.",
      steps: [
        {
          ask: tapWord(
            "Listen to the start of blue and blanket. Which two letters do you hear?",
            ["br", "fl", "*bl"]
          ),
          hint: "The first sound also starts the word bug. The next one starts the word leg.",
          answer: "It is B and L, one right after the other.",
        },
        {
          ask: tapWord(
            "Now listen to the start of tree and train. Which two letters are at the front?",
            ["st", "*tr", "bl"]
          ),
          hint: "The first letter also starts the word top. The next one starts the word red.",
          answer: "It is T and R. They are at the front of tree and train.",
        },
        {
          ask: tapWord("Which of these words starts the same way as star?", [
            "*step",
            "tent",
            "sled",
          ]),
          hint: "Look at the first two letters of each word. You want S and T.",
          answer: "Step does. S and T are at the front of both words.",
        },
      ],
    },
    prove: tapWord(
      "Throw it, and the dog will run and get it. Which of these words says stick?",
      ["sick", "stuck", "tick", "*stick"]
    ),
    checks: [
      tapWord(
        "We went on one to see the whales. Which of these words says trip?",
        ["tip", "*trip", "trap", "rip"]
      ),
      tapWord(
        "Put one on top of another to make a tower. Which of these words says block?",
        ["black", "sock", "*block", "lock"]
      ),
      tapWord(
        "It's big, and it can carry a load of sand. Which of these words says truck?",
        ["track", "tuck", "trick", "*truck"]
      ),
    ],
  },
  {
    id: "word-reading-1-007",
    skill: "word-reading",
    level: 1,
    ...tapWord("I said hello to a bee. Which of these words says said?", [
      "sad",
      "*said",
      "sand",
      "side",
    ]),
    otherWay: "The pig said please. Can you find the word said?",
    hint: "Your ears want an E in the middle of said. The word has two other letters there.",
    answer:
      "It is S, A, I, D. It rhymes with red, but it has A and I in the middle.",
    lesson: {
      open: "A few little words don't sound the way they look. Every reader just has to get to know them. Let's make friends with some.",
      openAgain:
        "Here is another way. Look hard at the word, and then shut your eyes. Can you still see it? Now open them and look again. A tricky word gets easier each time you meet it.",
      steps: [
        {
          ask: tapWord(
            "Listen to the end of was, as in, it was hot. It sounds like a Z, but it isn't one. Which letter is it?",
            ["x", "c", "*s"]
          ),
          hint: "This letter also starts the word sun.",
          answer: "It is the letter S. In was, it sounds like a Z.",
        },
        {
          ask: tapWord(
            "The tiny word of, as in a cup of milk, plays a trick too. You hear a V at the end. Which letter is really there?",
            ["p", "*f", "b"]
          ),
          hint: "The same letter starts the word fish.",
          answer: "It is the letter F. In this tiny word, it sounds like a V.",
        },
        {
          ask: tapWord(
            "One of these words rhymes with red, but it doesn't look like it. Which one?",
            ["*said", "sad", "seed"]
          ),
          hint: "It's the word for telling what somebody told you. Look for A and I in the middle.",
          answer:
            "It is said. It has A and I in the middle, and it still rhymes with red.",
        },
      ],
    },
    prove: tapWord("The robot can see you. Which of these words says you?", [
      "*you",
      "your",
      "yes",
      "yum",
    ]),
    checks: [
      tapWord("It was a very big egg. Which of these words says was?", [
        "saw",
        "wag",
        "*was",
        "has",
      ]),
      tapWord("They are two happy frogs. Which of these words says they?", [
        "then",
        "the",
        "them",
        "*they",
      ]),
      tapWord("I want a cup of milk. Which of these words says of?", [
        "*of",
        "on",
        "off",
        "if",
      ]),
    ],
  },
  {
    id: "word-reading-1-008",
    skill: "word-reading",
    level: 1,
    ...tapWord("Look at how these words end. Which one says jumping?", [
      "bumping",
      "jump",
      "*jumping",
      "jumps",
    ]),
    otherWay: "The frog is jumping over a log. Which word is jumping?",
    hint: "Say jumping slowly. It has two beats, and the second one is how the word sing ends.",
    answer: "Jump comes first, and then I, N, G at the end. That says jumping.",
    lesson: {
      open: "Little endings can hook on to a word, like a wagon on a truck. The word stays, and the ending changes it a bit. Let's look at two of them.",
      openAgain:
        "Here is another way. Cover the ending with your finger. Read the word that is left. Then lift your finger, and add the ending back on.",
      steps: [
        {
          ask: tapWord(
            "One cat, two cats. Which letter hooked on to the end?",
            ["*s", "m", "g"]
          ),
          hint: "It's the letter that sounds like a hissing snake.",
          answer:
            "It is the letter S. It can mean that there is more than one.",
        },
        {
          ask: tapWord(
            "I help, and now I am helping. Which three letters hooked on to the end?",
            ["ang", "*ing", "ink"]
          ),
          hint: "They sound just like the end of ring.",
          answer: "It is I, N, G. It can mean that something is happening now.",
        },
        {
          ask: tapWord("Take the ending off fishing. Which word is left?", [
            "fist",
            "fin",
            "*fish",
          ]),
          hint: "Cover the last three letters. The part that is left can swim.",
          answer: "Fish is left. Put I, N, G on the end, and it says fishing.",
        },
      ],
    },
    prove: tapWord(
      "I have two of them, and ten fingers. Which of these words says hands?",
      ["hats", "*hands", "bands", "hand"]
    ),
    checks: [
      tapWord(
        "The duck is kicking up the water. Which of these words says kicking?",
        ["*kicking", "kick", "kicks", "picking"]
      ),
      tapWord(
        "The bug hops from leaf to leaf. Which of these words says hops?",
        ["hopping", "hop", "hips", "*hops"]
      ),
      tapWord(
        "The frogs are singing to the moon. Which of these words says singing?",
        ["ringing", "*singing", "sing", "sings"]
      ),
    ],
  },
  {
    id: "word-reading-2-002",
    skill: "word-reading",
    level: 2,
    ...tapWord(
      "One little letter makes all the difference here. Which one says cape?",
      ["*cape", "cap", "tape", "cup"]
    ),
    otherWay: "A superhero wears one on the back. Which word is cape?",
    hint: "Say cape slowly. The A says its own name, so something at the end must be helping it.",
    answer:
      "The E at the end is silent. It makes the A say its own name, so cap turns into cape.",
    lesson: {
      open: "There is a letter that can sit at the end of a word and make no sound at all. It still has a job to do. Let's find out what the job is.",
      openAgain:
        "Here is another way. Put your finger over the last letter, and read what you see. Then lift your finger, and let the middle letter shout its own name.",
      steps: [
        {
          ask: tapWord(
            "I have a pin. I want to turn it into a pine tree. Which letter do I put at the end?",
            ["t", "s", "*e"]
          ),
          hint: "It will be silent there. The same letter starts the word egg.",
          answer:
            "It is the letter E. Put it on the end of pin, and you get pine.",
        },
        {
          ask: tapWord(
            "In tape, the A says its own name. In which of these words does the A do that too?",
            ["glad", "*game", "gap"]
          ),
          hint: "Look at the end of each word for the silent letter.",
          answer: "Game does. The silent E makes the A say its name.",
        },
        {
          ask: tapWord("Which of these words says hide?", [
            "*hide",
            "had",
            "hid",
          ]),
          hint: "The I says its own name. Look for the letter that helps it.",
          answer: "Hide has a silent E at the end. Without the E, it says hid.",
        },
      ],
    },
    prove: tapWord(
      "Hop on the camel and go for a ride. Which of these words says ride?",
      ["rude", "red", "*ride", "rid"]
    ),
    checks: [
      tapWord(
        "A block of ice can have this shape. Which of these words says cube?",
        ["tube", "cub", "cute", "*cube"]
      ),
      tapWord(
        "Write one, and leave it for a friend to find. Which of these words says note?",
        ["nut", "nose", "*note", "not"]
      ),
      tapWord(
        "You can climb up one, like a monkey. Which of these words says rope?",
        ["rip", "*rope", "robe", "ripe"]
      ),
    ],
  },
  {
    id: "word-reading-2-003",
    skill: "word-reading",
    level: 2,
    ...tapWord("These words look a lot alike. Which one says snail?", [
      "smile",
      "snack",
      "small",
      "*snail",
    ]),
    otherWay: "It carries its house on its back. Which word is snail?",
    hint: "Say snail slowly. In the middle you hear the name of the letter A, and two letters make that sound.",
    answer:
      "A and I sit in the middle, and they say the name of A. That says snail.",
    lesson: {
      open: "Sometimes two letters share one job. One of them speaks up, and the other keeps quiet. Let's meet two pairs like that.",
      openAgain:
        "Here is another way. Listen for where the sound is. In the middle of a word, the pair is often A and I, like in rain. At the very end, it is often A and Y, like in day.",
      steps: [
        {
          ask: tapWord(
            "Listen to the middle of sail and brain. Which two letters make that sound?",
            ["ee", "*ai", "oa"]
          ),
          hint: "You hear the name of a letter. That letter comes first in the pair.",
          answer:
            "It is A and I. In the middle of a word, they can say the name of A.",
        },
        {
          ask: tapWord(
            "Now listen to the end of day and way. Which two letters make that sound?",
            ["*ay", "oy", "ow"]
          ),
          hint: "The first letter also starts the word ant. The other one starts the word yes.",
          answer:
            "It is A and Y. At the end of a word, they can say the name of A.",
        },
        {
          ask: tapWord("Which of these words rhymes with day?", [
            "ham",
            "had",
            "*hay",
          ]),
          hint: "Look for the pair that lives at the end of a word.",
          answer: "Hay does. A and Y are at the end of both words.",
        },
      ],
    },
    prove: tapWord(
      "It runs on tracks, and it goes choo choo. Which of these words says train?",
      ["tan", "*train", "twin", "trail"]
    ),
    checks: [
      tapWord("Sit, and stay right there. Which of these words says stay?", [
        "star",
        "say",
        "stag",
        "*stay",
      ]),
      tapWord(
        "Hook lots of metal rings together to make one. Which of these words says chain?",
        ["chair", "chat", "*chain", "chin"]
      ),
      tapWord(
        "You can carry four cups on it. Which of these words says tray?",
        ["*tray", "trap", "tree", "try"]
      ),
    ],
  },
  {
    id: "word-reading-2-004",
    skill: "word-reading",
    level: 2,
    ...tapWord("The middle is the part to watch. Which one says sheep?", [
      "ship",
      "*sheep",
      "sleep",
      "shop",
    ]),
    otherWay: "It has a woolly coat, and it says baa. Which word is sheep?",
    hint: "Say sheep slowly. In the middle you hear the name of the letter E, and two letters do that job.",
    answer:
      "E and E sit in the middle, and they say the name of E. That says sheep.",
    lesson: {
      open: "Here are two pairs of letters that can make the very same sound. Readers have to know them both. Let's meet them.",
      openAgain:
        "Here is another way. Smile wide, and say the word tree. Your mouth keeps that smile for the whole sound. When you feel that smile in a word, look for E and E, or for E and A.",
      steps: [
        {
          ask: tapWord(
            "Listen to the middle of green and feet. Which two letters make that sound?",
            ["ai", "*ee", "oa"]
          ),
          hint: "The two letters are twins.",
          answer: "It is E and E. Side by side, they say the name of E.",
        },
        {
          ask: tapWord(
            "Leaf has the same sound, but it isn't spelled with twins. Which two letters are in the middle of leaf?",
            ["ai", "oa", "*ea"]
          ),
          hint: "The first letter is the one whose name you hear. The other one starts the word ant.",
          answer: "It is E and A. In leaf, they say the name of E.",
        },
        {
          ask: tapWord("Which of these words rhymes with seat?", [
            "*heat",
            "hot",
            "hat",
          ]),
          hint: "Look for the pair in the middle, with a T after it.",
          answer: "Heat does. E and A say the name of E in both words.",
        },
      ],
    },
    prove: tapWord(
      "Plant it, water it, and wait for a sunflower. Which of these words says seed?",
      ["*seed", "send", "shed", "sled"]
    ),
    checks: [
      tapWord(
        "Players on the same side make a team. Which of these words says team?",
        ["ten", "time", "*team", "tame"]
      ),
      tapWord(
        "A shark has rows and rows of them. Which of these words says teeth?",
        ["teach", "tenth", "tooth", "*teeth"]
      ),
      tapWord(
        "It's a sweet fruit with fuzzy skin. Which of these words says peach?",
        ["*peach", "pinch", "patch", "pouch"]
      ),
    ],
  },
  {
    id: "word-reading-2-005",
    skill: "word-reading",
    level: 2,
    ...tapWord("Only one of these is an animal. Which one says goat?", [
      "gate",
      "got",
      "coat",
      "*goat",
    ]),
    otherWay: "It has horns and a little beard. Which word is goat?",
    hint: "Say goat slowly. In the middle you hear the name of the letter O. Look for two letters there.",
    answer:
      "O and A sit in the middle, and they say the name of O. That says goat.",
    lesson: {
      open: "You can hear the name of the letter O in lots of words. It can be spelled in more than one way. Let's look at two of them.",
      openAgain:
        "Here is another way. Make your mouth round, like a fish. That's how the sound feels. If it's in the middle of the word, look for O and A. If it's at the very end, look for O and W.",
      steps: [
        {
          ask: tapWord(
            "Listen to the middle of coat and foam. Which two letters make that sound?",
            ["ai", "ee", "*oa"]
          ),
          hint: "You hear the name of a letter. That letter comes first in the pair.",
          answer: "It is O and A. Side by side, they say the name of O.",
        },
        {
          ask: tapWord(
            "Now listen to the end of snow and grow. Which two letters make that sound?",
            ["*ow", "ee", "ay"]
          ),
          hint: "The first letter is O. The second one starts the word wet.",
          answer: "It is O and W. In snow and grow, they say the name of O.",
        },
        {
          ask: tapWord("Which of these words rhymes with snow?", [
            "log",
            "*low",
            "lost",
          ]),
          hint: "Look for O and W at the very end.",
          answer: "Low does. O and W are at the end of both words.",
        },
      ],
    },
    prove: tapWord(
      "Everybody claps at the end of one. Which of these words says show?",
      ["*show", "shop", "shoe", "shot"]
    ),
    checks: [
      tapWord(
        "Bread comes out of the oven as one of these. Which of these words says loaf?",
        ["leaf", "*loaf", "loft", "lot"]
      ),
      tapWord(
        "Do this to a candle, and it goes out. Which of these words says blow?",
        ["black", "blob", "*blow", "glow"]
      ),
      tapWord(
        "It looks like a frog, but it has bumps. Which of these words says toad?",
        ["told", "*toad", "load", "tide"]
      ),
    ],
  },
  {
    id: "word-reading-2-006",
    skill: "word-reading",
    level: 2,
    ...tapWord("Three of these can't swim at all. Which one says shark?", [
      "shack",
      "sharp",
      "*shark",
      "short",
    ]),
    otherWay: "It has a fin, and rows and rows of teeth. Which word is shark?",
    hint: "Say shark slowly. In the middle, you hear the name of the letter R.",
    answer:
      "S and H start it. Then A and R sound like the name of the letter R, and K is at the end. That says shark.",
    lesson: {
      open: "The letter R is bossy. When it comes after a vowel, the vowel changes its sound. Let's see what it does.",
      openAgain:
        "Here is another way. Think of a pirate who shouts. If you hear the pirate in a word, look for A and R. If you hear the little word or in there, look for O and R.",
      steps: [
        {
          ask: tapWord(
            "Listen to the end of car and star. Which two letters make that sound?",
            ["ir", "*ar", "ay"]
          ),
          hint: "It sounds like the name of the letter R. The letter in front of it also starts the word ant.",
          answer:
            "It is A and R. Together they sound like the name of the letter R.",
        },
        {
          ask: tapWord(
            "Now listen to the middle of corn and storm. Which two letters make that sound?",
            ["*or", "ar", "ow"]
          ),
          hint: "Your mouth starts out round. That is the first letter. The second one is the bossy one.",
          answer: "It is O and R. Side by side, they say the little word or.",
        },
        {
          ask: tapWord("Which of these words rhymes with car?", [
            "for",
            "fur",
            "*far",
          ]),
          hint: "Look for A and R at the end.",
          answer: "Far does. A and R are at the end of both words.",
        },
      ],
    },
    prove: tapWord(
      "You pick up your peas with it. Which of these words says fork?",
      ["park", "*fork", "fort", "fog"]
    ),
    checks: [
      tapWord(
        "The cows go in there when it rains. Which of these words says barn?",
        ["*barn", "born", "ban", "bran"]
      ),
      tapWord(
        "The wind howls, and there is thunder. Which of these words says storm?",
        ["steam", "stem", "start", "*storm"]
      ),
      tapWord("A rhino has one on its nose. Which of these words says horn?", [
        "thorn",
        "harm",
        "*horn",
        "honk",
      ]),
    ],
  },
  {
    id: "word-reading-2-007",
    skill: "word-reading",
    level: 2,
    ...tapWord("Look closely at the middles. Which one says bird?", [
      "bride",
      "*bird",
      "born",
      "bid",
    ]),
    otherWay: "It has feathers and a beak. Which word is bird?",
    hint: "Say bird slowly. Two letters share the sound in the middle, and the second one is R.",
    answer:
      "B is first, I and R share the sound in the middle, and D is at the end. That says bird.",
    lesson: {
      open: "Three pairs of letters all make one and the same sound. That is a lot to keep track of, for anybody. Let's meet them one by one.",
      openAgain:
        "Here is another way. When you see E and R, or I and R, or U and R, don't read the vowel by itself. Read the two together. They growl, just like the middle of the word girl.",
      steps: [
        {
          ask: tapWord(
            "Listen to the middle of girl and bird. Which two letters make that sound?",
            ["*ir", "ar", "or"]
          ),
          hint: "The first letter also starts the word itch.",
          answer: "It is I and R. They share one sound, a bit like a growl.",
        },
        {
          ask: tapWord(
            "Here is a new pair with the same sound. Which of these words rhymes with turn?",
            ["born", "*burn", "barn"]
          ),
          hint: "Look for a U with an R right after it.",
          answer:
            "Burn does. This time the pair is U and R, and the sound is the same.",
        },
        {
          ask: tapWord(
            "And here is the last pair. I gave her a flower. Which of these words says her?",
            ["he", "hen", "*her"]
          ),
          hint: "It has three letters, and the last one is the bossy R.",
          answer:
            "Her ends with E and R. That is the same growling sound again.",
        },
      ],
    },
    prove: tapWord(
      "The fox ran ahead of all the others, so she came in first. Which of these words says first?",
      ["frost", "fist", "fast", "*first"]
    ),
    checks: [
      tapWord(
        "It has buttons and two sleeves. Which of these words says shirt?",
        ["*shirt", "sheet", "short", "shut"]
      ),
      tapWord(
        "It's a green plant that likes the shade. Which of these words says fern?",
        ["fan", "fun", "farm", "*fern"]
      ),
      tapWord(
        "You stand on a board and ride a wave. Which of these words says surf?",
        ["sniff", "self", "*surf", "scarf"]
      ),
    ],
  },
  {
    id: "word-reading-2-008",
    skill: "word-reading",
    level: 2,
    ...tapWord("Look at how these words end. Which one says landed?", [
      "handed",
      "lands",
      "landing",
      "*landed",
    ]),
    otherWay: "A bee landed on my nose. Which word is landed?",
    hint: "Say landed slowly. It has two beats, and it already happened.",
    answer:
      "Land comes first, and then E and D. This time you can hear the E. That says landed.",
    lesson: {
      open: "When something already happened, a word often gets a new ending. That ending can sound three different ways. Let's listen.",
      openAgain:
        "Here is another way. Take the ending off, and read the word that is left. Then use it to tell about yesterday. Your mouth will find the right sound for the ending all by itself.",
      steps: [
        {
          ask: tapWord(
            "Today the frogs jump. Which of these words tells what they did yesterday?",
            ["*jumped", "jumping", "jumps"]
          ),
          hint: "It already happened, so look for E and D at the end.",
          answer: "It is jumped. The E is silent, and the D sounds like a T.",
        },
        {
          ask: tapWord(
            "You can hear the ending of one of these as a beat of its own. Which word has two beats?",
            ["helped", "*rested", "kicked"]
          ),
          hint: "Clap each word softly. You want the one that gets two claps.",
          answer:
            "Rested has two beats. After a T or a D, this ending gets a beat of its own.",
        },
        {
          ask: tapWord(
            "The puppies stayed in the mud all day. Which of these words says stayed?",
            ["stays", "staying", "*stayed"]
          ),
          hint: "It already happened, so you want E and D at the end.",
          answer: "Stayed ends with E and D. You don't hear the E, only the D.",
        },
      ],
    },
    prove: tapWord(
      "The robot dusted the top of the clock. Which of these words says dusted?",
      ["*dusted", "dusting", "dusts", "rusted"]
    ),
    checks: [
      tapWord(
        "We camped in a tent by the lake. Which of these words says camped?",
        ["camps", "*camped", "stamped", "camping"]
      ),
      tapWord(
        "The snail waited for the bus. Which of these words says waited?",
        ["*waited", "waiting", "wanted", "waits"]
      ),
      tapWord("It rained on the picnic. Which of these words says rained?", [
        "trained",
        "rains",
        "*rained",
        "raining",
      ]),
    ],
  },
  {
    id: "word-reading-2-009",
    skill: "word-reading",
    level: 2,
    ...tapWord("Three of these start the same way. Which one says raincoat?", [
      "railroad",
      "*raincoat",
      "rainbow",
      "sailboat",
    ]),
    otherWay: "You wear it when it pours. Which word is raincoat?",
    hint: "Two short words are stuck together to make raincoat. Read the front one, and then the back one.",
    answer:
      "Rain and coat are two short words. Stuck together, they say raincoat.",
    lesson: {
      open: "Some long words are only two short words holding hands. Find the place where they join, and you can read them both.",
      openAgain:
        "Here is another way. Cover the second half of the word with your hand. Read the first half. Then slide your hand over, and read the other half. Now say them one after the other, without a gap.",
      steps: [
        {
          ask: tapWord("Put sun and set together. Which word do they make?", [
            "*sunset",
            "sunburn",
            "upset",
          ]),
          hint: "Look for sun at the front and set at the back.",
          answer: "Sun and set make sunset. That's when the sun goes down.",
        },
        {
          ask: tapWord(
            "Cupcake is made of two words, and the first one is cup. Which word is the second one?",
            ["cape", "lake", "*cake"]
          ),
          hint: "Cover the front of the word. The part that is left can have candles on it.",
          answer: "It is cake. Cup and cake make cupcake.",
        },
        {
          ask: tapWord("Which of these is made of two short words?", [
            "sleeping",
            "*starfish",
            "stamped",
          ]),
          hint: "Look for a word you know at the front, and another one at the back.",
          answer: "Starfish is. The two short words are star and fish.",
        },
      ],
    },
    prove: tapWord(
      "It holds your lunch and your books. Which of these words says backpack?",
      ["*backpack", "backstop", "unpack", "backyard"]
    ),
    checks: [
      tapWord(
        "It goes pop, pop, pop in the pot. Which of these words says popcorn?",
        ["unicorn", "acorn", "popping", "*popcorn"]
      ),
      tapWord(
        "You find it on the beach, and hold it to your ear. Which of these words says seashell?",
        ["seashore", "eggshell", "*seashell", "seaside"]
      ),
      tapWord(
        "Flip it up, and catch it in the pan. Which of these words says pancake?",
        ["cupcake", "*pancake", "pinecone", "handshake"]
      ),
    ],
  },
  {
    id: "word-reading-2-010",
    skill: "word-reading",
    level: 2,
    ...tapWord(
      "The ducks were late for lunch. Which of these words says were?",
      ["wore", "*were", "here", "where"]
    ),
    otherWay: "The socks were on the dog. Can you find the word were?",
    hint: "There is no H in were, and it rhymes with her.",
    answer:
      "It is W, E, R, E. The E at the end is silent, and the word rhymes with her.",
    lesson: {
      open: "A few short words have a vowel that sounds all wrong. They fool lots of readers. Let's get to know them.",
      openAgain:
        "Here is another way. Look at the word, and find the part that isn't fair. Say to yourself, that part is just like that. The rest of the word plays by the rules.",
      steps: [
        {
          ask: tapWord(
            "Come and some look as if they rhyme with home, but they don't. Which word do they rhyme with?",
            ["*gum", "game", "room"]
          ),
          hint: "Say them softly, and listen to the middle. It's the same sound that starts the word up.",
          answer:
            "They rhyme with gum. The O sounds like a short U, and the E is silent.",
        },
        {
          ask: tapWord(
            "A cow does not fly. Which of these words rhymes with does in that sentence?",
            ["shoes", "*buzz", "goes"]
          ),
          hint: "Think of the noise a bee makes.",
          answer: "It rhymes with buzz, even though it looks like goes.",
        },
        {
          ask: tapWord(
            "Where is the cat? This word asks about a place. Which one says where?",
            ["were", "we", "*where"]
          ),
          hint: "The little word here is hiding at the end of it.",
          answer: "It is W, H, E, R, E. The word here is hiding inside where.",
        },
      ],
    },
    prove: tapWord("What is in the box? Which of these words says what?", [
      "*what",
      "want",
      "that",
      "hat",
    ]),
    checks: [
      tapWord("Come and look at the moon. Which of these words says come?", [
        "came",
        "can",
        "*come",
        "comb",
      ]),
      tapWord("I would like some jam. Which of these words says some?", [
        "seem",
        "same",
        "home",
        "*some",
      ]),
      tapWord("A penguin does not fly. Which of these words says does?", [
        "dose",
        "goes",
        "*does",
        "did",
      ]),
    ],
  },
];

export const WORDS_GRADE_1_PAGES: Record<string, Page> = {
  "word-reading-1-003": {
    about: "words like chop and bath",
    page: "C and H together start the word chin.",
    doodle: "blocks",
  },
  "word-reading-1-004": {
    about: "words that end like duck and bell",
    page: "C and K make just one sound at the end of duck.",
    doodle: "drop",
  },
  "word-reading-1-005": {
    about: "words that end with two sounds",
    page: "Hand ends with two sounds, N and then D.",
    doodle: "paw",
  },
  "word-reading-1-006": {
    about: "words that start with two sounds",
    page: "Flag starts with two sounds, F and then L.",
    doodle: "sled",
  },
  "word-reading-1-007": {
    about: "little words that don't play fair",
    page: "Said rhymes with red, but it has A and I inside.",
    doodle: "letter",
  },
  "word-reading-1-008": {
    about: "the endings on jumps and jumping",
    page: "Put I, N and G on jump, and it says jumping.",
    doodle: "bug",
  },
  "word-reading-2-002": {
    about: "how cap turns into cape",
    page: "Put an E on cap, and it turns into cape.",
    doodle: "kite",
  },
  "word-reading-2-003": {
    about: "words like rain and play",
    page: "A and I can say the name of A, like in snail.",
    doodle: "house",
  },
  "word-reading-2-004": {
    about: "words like tree and leaf",
    page: "E and A can sound like E and E, as in leaf.",
    doodle: "moon",
  },
  "word-reading-2-005": {
    about: "words like boat and snow",
    page: "O and W can say the name of O, like in snow.",
    doodle: "snow",
  },
  "word-reading-2-006": {
    about: "words like car and fork",
    page: "A and R together sound like the letter R, as in shark.",
    doodle: "star",
  },
  "word-reading-2-007": {
    about: "words like her and girl",
    page: "Her, bird and burn all have the same sound inside.",
    doodle: "bee",
  },
  "word-reading-2-008": {
    about: "the ending on jumped and landed",
    page: "E and D at the end can mean it already happened.",
    doodle: "clock",
  },
  "word-reading-2-009": {
    about: "words made of two words",
    page: "Raincoat is two words stuck together, rain and coat.",
    doodle: "drop",
  },
  "word-reading-2-010": {
    about: "short words with odd vowels",
    page: "Come and some rhyme with gum, not with home.",
    doodle: "letter",
  },
};

export const WORDS_GRADE_1_MUDDLES: Muddle[] = [];
