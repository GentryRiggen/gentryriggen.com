import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

/** The word is heard and the choices are not: reading them is the task. */
const tapWord = (say: string, labels: string[]) =>
  tapAsk(say, labels, { quiet: true });

/** Reading words, one spelling pattern at a time, for grade 3. */
export const WORDS_GRADE_3: Question[] = [
  {
    id: "word-reading-5-003",
    skill: "word-reading",
    level: 5,
    ...tapWord("All of these start with D and I. Which one says direction?", [
      "dictation",
      "*direction",
      "director",
      "digestion",
    ]),
    otherWay: "Left is one, and so is right. Which word is direction?",
    hint: "Say direction slowly. The second beat sounds like the word wreck, and the last one sounds like shun.",
    answer:
      "D, I, R, E, C comes first. Then T, I, O, N sounds like shun. That says direction.",
    lesson: {
      open: "Lots of long words share a small ending that isn't said the way it's spelled. Learn it once, and it helps you everywhere. Let's look closely.",
      openAgain:
        "Here is another way. When a long word ends in T, I, O, N or S, I, O, N, don't sound out the letters. Take them as one beat. Then all you have to read is the part in front.",
      steps: [
        {
          ask: tapWord(
            "Listen to the end of station and motion. Which four letters make that beat?",
            ["ting", "*tion", "ture"]
          ),
          hint: "It sounds like shun, but it isn't spelled that way. The last letter is an N.",
          answer: "It is T, I, O, N. Together they sound like shun.",
        },
        {
          ask: tapWord(
            "The end of television has a softer buzz in it. Which of these words ends just like it?",
            ["*decision", "addition", "position"]
          ),
          hint: "Look for an S near the end, not a T.",
          answer:
            "Decision does. It ends with S, I, O, N, just like television.",
        },
        {
          ask: tapWord(
            "Subtraction has a shorter word inside it. Which word is it?",
            ["contract", "subway", "*subtract"]
          ),
          hint: "It's what you do when you take one number away from another.",
          answer:
            "It is subtract. Put I, O, N on the end, and the T joins in to sound like shun.",
        },
      ],
    },
    prove: tapWord(
      "Two weeks at the lake would be a nice one. Which of these words says vacation?",
      ["vocation", "variation", "location", "*vacation"]
    ),
    checks: [
      tapWord(
        "You ask for it before you borrow a bike. Which of these words says permission?",
        ["promotion", "persuasion", "*permission", "possession"]
      ),
      tapWord(
        "The volcano made one, and you could hear it for miles. Which of these words says explosion?",
        ["*explosion", "exploration", "expansion", "expression"]
      ),
      tapWord(
        "She has four hundred spoons, and no two are alike. Which of these words says collection?",
        ["collision", "connection", "correction", "*collection"]
      ),
    ],
  },
  {
    id: "word-reading-5-004",
    skill: "word-reading",
    level: 5,
    ...tapWord(
      "Three of these start with the same three letters. Which one says adventure?",
      ["advantage", "*adventure", "advertise", "departure"]
    ),
    otherWay:
      "A map, a cave and a dragon make a good one. Which word is adventure?",
    hint: "Say adventure slowly. It has three beats, and the last one sounds like the start of church.",
    answer:
      "A, D, V, E, N comes first. Then T, U, R, E sounds like the start of church. That says adventure.",
    lesson: {
      open: "Here are two endings that don't sound the way they look. They sit at the end of some very good words. Let's take them one at a time.",
      openAgain:
        "Here is another way. Say picture, and listen to how it ends. Most long words with T, U, R, E at the end finish like that. Now say famous. Words with O, U, S at the end finish like that one.",
      steps: [
        {
          ask: tapWord(
            "Listen to the end of nature and picture. Which four letters are there?",
            ["tore", "*ture", "tion"]
          ),
          hint: "It sounds like the start of church, but there is no C in it. The second letter is a U.",
          answer:
            "It is T, U, R, E. At the end of a long word, it often sounds like the start of church.",
        },
        {
          ask: tapWord(
            "Now listen to the end of famous and nervous. Which three letters are there?",
            ["*ous", "ing", "ure"]
          ),
          hint: "It sounds just like the little word us, but there is one more letter in front.",
          answer:
            "It is O, U, S. You don't hear the O, so it sounds like the word us.",
        },
        {
          ask: tapWord(
            "Dangerous has a shorter word inside it. Which word is it?",
            ["ranger", "dancer", "*danger"]
          ),
          hint: "Cover the last three letters. What is left is a good word for a warning sign.",
          answer: "It is danger. Dangerous means full of danger.",
        },
      ],
    },
    prove: tapWord(
      "A bathtub for an elephant would have to be this. Which of these words says enormous?",
      ["*enormous", "envious", "numerous", "anonymous"]
    ),
    checks: [
      tapWord(
        "Chairs, beds and tables are all this. Which of these words says furniture?",
        ["fracture", "furnace", "future", "*furniture"]
      ),
      tapWord(
        "He gave away more than half of his popcorn. Which of these words says generous?",
        ["genuine", "gentle", "*generous", "general"]
      ),
      tapWord(
        "It has six legs and green fur, and nobody knows its name. Which of these words says creature?",
        ["*creature", "creator", "treasure", "crater"]
      ),
    ],
  },
  {
    id: "word-reading-5-005",
    skill: "word-reading",
    level: 5,
    ...tapWord(
      "One of these means the opposite of terrible. Which one says terrible?",
      ["horrible", "*terrible", "territory", "terrific"]
    ),
    otherWay:
      "Soup made from old socks would taste like this. Which word is terrible?",
    hint: "Terrible starts just like terrific, so the start won't help you much. Check the ending.",
    answer: "T, E, R, R comes first, and then I, B, L, E. That says terrible.",
    lesson: {
      open: "Two endings sound just about the same, but one letter is different. You see them on long words all the time. Let's put them side by side.",
      openAgain:
        "Here is another way. Cover the ending. If a whole word is left, like wash or break, the ending is usually A, B, L, E. If only a piece of a word is left, it's usually I, B, L, E.",
      steps: [
        {
          ask: tapWord(
            "You can wash it, so it is washable. Which four letters hooked on to wash?",
            ["ance", "*able", "ible"]
          ),
          hint: "They spell a word of their own. If you can swim, you are this to swim.",
          answer: "It is A, B, L, E. Washable means able to be washed.",
        },
        {
          ask: tapWord(
            "Drop a glass, and it might break. Which of these words means easy to break?",
            ["*breakable", "breakfast", "remarkable"]
          ),
          hint: "The word break is at the front. Then comes the ending that means it can happen.",
          answer: "It is breakable. Break and able are both whole words.",
        },
        {
          ask: tapWord(
            "One of these ends in I, B, L, E, not in A, B, L, E. Which one is it?",
            ["enjoyable", "washable", "*horrible"]
          ),
          hint: "Look at the letter right in front of the B.",
          answer:
            "It is horrible. Take the ending off, and there is no whole word left.",
        },
      ],
    },
    prove: tapWord(
      "This armchair feels like a cloud. Which of these words says comfortable?",
      ["comforting", "uncomfortable", "comparable", "*comfortable"]
    ),
    checks: [
      tapWord(
        "If something can happen, it is this. Which of these words says possible?",
        ["*possible", "positive", "passable", "plausible"]
      ),
      tapWord(
        "A kitten asleep in a slipper is this. Which of these words says adorable?",
        ["adjustable", "adoring", "*adorable", "admirable"]
      ),
      tapWord(
        "You can eat every bit of this cake, even the flowers. Which of these words says edible?",
        ["legible", "*edible", "audible", "editable"]
      ),
    ],
  },
  {
    id: "word-reading-5-006",
    skill: "word-reading",
    level: 5,
    ...tapWord(
      "Watch both the front and the back of these words. Which one says disagree?",
      ["disappear", "*disagree", "disgrace", "degree"]
    ),
    otherWay:
      "You say cats are best, and I say dogs are. Which word is disagree?",
    hint: "Say disagree slowly. After the front part, listen for the word agree.",
    answer:
      "D, I, S at the front means not, and then comes agree. So disagree is the opposite of agree.",
    lesson: {
      open: "A few letters at the front of a word can turn its meaning around. A handful of these front parts turn up again and again. Let's try some out.",
      openAgain:
        "Here is another way. Read the front part as one beat, and stop. Then read the rest as if it were a word by itself. Now ask what the front part does. Does it say not, or wrongly, or again, or before?",
      steps: [
        {
          ask: tapWord(
            "You thought the sign said ducks, but it said trucks. Which word tells what you did to the sign?",
            ["*misread", "unread", "reread"]
          ),
          hint: "The front part you want means wrongly. It's at the front of mistake, too.",
          answer: "You misread it. M, I, S means wrongly.",
        },
        {
          ask: tapWord(
            "The oven has to be hot before the cake goes in. Which word means to warm it up ahead of time?",
            ["repeat", "*preheat", "reheat"]
          ),
          hint: "The front part you want means before.",
          answer:
            "It is preheat. P, R, E means before. Reheat means to heat something again.",
        },
        {
          ask: tapWord(
            "A wave knocked the sandcastle down. Which word means to make it all over again?",
            ["builder", "building", "*rebuild"]
          ),
          hint: "The front part you want means again.",
          answer: "It is rebuild. R and E at the front mean again.",
        },
      ],
    },
    prove: tapWord(
      "The rabbit went into the hat, and then the hat was empty. Which of these words says disappear?",
      ["*disappear", "disappoint", "disapprove", "reappear"]
    ),
    checks: [
      tapWord(
        "You don't see a purple banana every day. Which of these words says unusual?",
        ["unequal", "uneasy", "*unusual", "usually"]
      ),
      tapWord(
        "The ink got wet, so do the letter over. Which of these words says rewrite?",
        ["recite", "reunite", "rewind", "*rewrite"]
      ),
      tapWord(
        "It's easy to do this to a long word, by leaving out one letter. Which of these words says misspell?",
        ["misplace", "misled", "*misspell", "dispel"]
      ),
    ],
  },
  {
    id: "word-reading-5-007",
    skill: "word-reading",
    level: 5,
    ...tapWord(
      "The mole dug right through the hill. Which of these words says through?",
      ["*through", "tough", "though", "thought"]
    ),
    otherWay:
      "The train went through the tunnel. Can you find the word through?",
    hint: "Listen to the start of through. You hear one more sound after the T and the H.",
    answer:
      "T, H and R come first. Then O, U, G, H sounds like the end of blue. That says through.",
    lesson: {
      open: "The letters O, U, G, H can sound many different ways. Nearly everybody who learns to read English finds that strange. Let's sort a few of them out.",
      openAgain:
        "Here is another way. Don't stare at O, U, G, H, because lots of words have it. Look at the letters around it. What comes in front? Is there a T at the end? Those letters tell the words apart.",
      steps: [
        {
          ask: tapWord("Which of these words rhymes with go?", [
            "tough",
            "*though",
            "through",
          ]),
          hint: "It starts with the same sound as them, and there is no R in it.",
          answer:
            "It is though. Here, O, U, G, H says the name of the letter O.",
        },
        {
          ask: tapWord("Which of these words rhymes with stuff?", [
            "bough",
            "dough",
            "*rough",
          ]),
          hint: "It's the opposite of smooth.",
          answer:
            "It is rough. The G and the H sound like an F. Enough ends the same way.",
        },
        {
          ask: tapWord("Which of these words rhymes with caught?", [
            "*bought",
            "boat",
            "bout",
          ]),
          hint: "It's what you did at the shop, if you came home with something new.",
          answer: "It is bought. Thought ends the same way.",
        },
      ],
    },
    prove: tapWord(
      "That joke makes me laugh every time. Which of these words says laugh?",
      ["launch", "loaf", "lounge", "*laugh"]
    ),
    checks: [
      tapWord(
        "I thought of a good name for my goldfish. Which of these words says thought?",
        ["through", "*thought", "taught", "though"]
      ),
      tapWord(
        "Three pancakes are enough for one mouse. Which of these words says enough?",
        ["rough", "through", "*enough", "eight"]
      ),
      tapWord(
        "The mouse roared, though she was very small. Which of these words says though?",
        ["tough", "through", "thorough", "*though"]
      ),
    ],
  },
  {
    id: "word-reading-5-008",
    skill: "word-reading",
    level: 5,
    say: "Four of these words are long ones. Can you read the sentence out loud?",
    otherWay:
      "Somebody came home to a big surprise. Read it to me, and find out who had been busy.",
    passage: "An adorable creature rearranged the kitchen during our vacation.",
    expected: {
      kind: "readAloud",
      targets: ["adorable", "creature", "rearranged", "vacation"],
    },
    hint: "Cover the ending of a long word, and read the front. Then let the ending back in.",
    answer:
      "It says, an adorable creature rearranged the kitchen during our vacation.",
    lesson: {
      open: "Long words are easier in pieces, and you have met these pieces before. I'll read a bit first, and then you read it back.",
      openAgain:
        "Here is another way. Put your finger under a long word, and move it one beat at a time. Say each beat when you get to it. At the end, go back and say the whole word in one go.",
      steps: [
        {
          ask: {
            say: "Listen to who it was. Then read it back to me.",
            passage: "An adorable creature",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["adorable", "creature"] },
          },
          hint: "The second word ends like table. The third one ends like picture.",
          answer:
            "It says, an adorable creature. Adorable means easy to adore.",
        },
        {
          ask: {
            say: "Now hear what it did. Listen, then read it back.",
            passage: "rearranged the kitchen",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["rearranged"] },
          },
          hint: "The first word has arrange in it. The two letters in front mean again.",
          answer:
            "It says, rearranged the kitchen. The creature put everything in a new place.",
        },
        {
          ask: {
            say: "Here is when it happened. Listen, then read it back.",
            passage: "during our vacation.",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["vacation"] },
          },
          hint: "The last word has three beats, and the last beat sounds like shun.",
          answer: "It says, during our vacation.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new sentence with long words like those. Read it out loud.",
        passage: "A famous chef misplaced his edible sculpture.",
        expected: {
          kind: "readAloud",
          targets: ["famous", "misplaced", "edible", "sculpture"],
        },
      },
      {
        say: "Try this new one, beat by beat. Read it out loud.",
        passage:
          "Our dangerous mixture made an incredible explosion of bubbles.",
        expected: {
          kind: "readAloud",
          targets: ["dangerous", "mixture", "incredible", "explosion"],
        },
      },
    ],
    samples: {
      right: [
        "An adorable creature rearranged the kitchen during our vacation.",
        "an adorable creature re arranged the kitchen during our vacation",
        "an ador adorable creature rearranged the kitchen during our vaca vacation",
        "okay an adorable creature um rearranged the the kitchen during our vacation oh no what a mess",
      ],
      wrong: [
        "a door able creator arranged the chicken in our location",
        "a cute monster made a mess in the kitchen",
        "somebody went away and it moved all their stuff",
      ],
    },
  },
  {
    id: "word-reading-6-002",
    skill: "word-reading",
    level: 6,
    ...tapWord(
      "Three of these start with the same two letters. Which one says excitement?",
      ["*excitement", "excellent", "exciting", "agreement"]
    ),
    otherWay:
      "You feel it the night before a big trip. Which word is excitement?",
    hint: "Say excitement slowly. You hear excite first, and then one more beat that starts with an M.",
    answer: "Excite comes first, and then M, E, N, T. That says excitement.",
    lesson: {
      open: "An ending can turn a word into a new kind of word. Four of them turn up all the time. Let's see what they do.",
      openAgain:
        "Here is another way. Each of these endings is a single beat, and it's always spelled the same way. So spot the ending first. Cover it, read the word in front, and then put the ending back.",
      steps: [
        {
          ask: tapWord(
            "Be kind, and you show kindness. Which four letters hooked on to kind?",
            ["ment", "*ness", "less"]
          ),
          hint: "The first letter also starts the word nose.",
          answer:
            "It is N, E, S, S. Kindness is what you show when you are kind.",
        },
        {
          ask: tapWord(
            "The mouse walked right up to the cat. She has no fear at all. Which word tells what she is?",
            ["fearful", "fearing", "*fearless"]
          ),
          hint: "One ending means full of, and another one means without. You want without.",
          answer:
            "She is fearless. L, E, S, S means without. Fearful means full of fear.",
        },
        {
          ask: tapWord(
            "Movement has a shorter word inside it. Which word is it?",
            ["*move", "moth", "movie"]
          ),
          hint: "Cover the last four letters. The part that is left is the opposite of stay still.",
          answer: "It is move. A movement is what you make when you move.",
        },
      ],
    },
    prove: tapWord(
      "This road goes on and on, and it never stops. Which of these words says endless?",
      ["needless", "*endless", "ending", "restless"]
    ),
    checks: [
      tapWord(
        "The lamp went out, and this was all around us. Which of these words says darkness?",
        ["dampness", "darkest", "harness", "*darkness"]
      ),
      tapWord(
        "This engine can pull a hundred cars. Which of these words says powerful?",
        ["*powerful", "powered", "playful", "powerless"]
      ),
      tapWord(
        "It's hard and gray, and people walk on it. Which of these words says pavement?",
        ["payment", "movement", "*pavement", "basement"]
      ),
    ],
  },
  {
    id: "word-reading-6-003",
    skill: "word-reading",
    level: 6,
    ...tapWord(
      "These words are built in layers. Which one says uncomfortable?",
      ["uncontrollable", "*uncomfortable", "comfortable", "unforgettable"]
    ),
    otherWay:
      "A bed full of pine cones would be this. Which word is uncomfortable?",
    hint: "Uncomfortable has a front part that means not. After that, listen for the word comfort.",
    answer:
      "U, N means not. Comfort is in the middle, and A, B, L, E is at the end. That says uncomfortable.",
    lesson: {
      open: "Some words grow at both ends. One part hooks on at the front, and another one at the back. Find the word in the middle, and the rest is easy.",
      openAgain:
        "Here is another way. Peel the word like an onion. Take off the front part, and then the end part. Read the word that is left in the middle. Then put the layers back on, one at a time.",
      steps: [
        {
          ask: tapWord(
            "Peel both ends off unhelpful. Which word is left in the middle?",
            ["*help", "hello", "held"]
          ),
          hint: "Take off U and N at the front, and F, U, L at the end.",
          answer: "It is help. Somebody unhelpful doesn't help at all.",
        },
        {
          ask: tapWord(
            "You can use this bag again and again. Which of these words tells you that about it?",
            ["useless", "*reusable", "unusable"]
          ),
          hint: "The front part you want means again.",
          answer:
            "It is reusable. R and E mean again, then comes use, and then the ending that means it can be done.",
        },
        {
          ask: tapWord(
            "One says honey is best, and the other says jam is. Which word names what they have?",
            ["agreement", "excitement", "*disagreement"]
          ),
          hint: "You want a front part that means not. The word in the middle is agree.",
          answer:
            "It is a disagreement. D, I, S means not, and agree is in the middle.",
        },
      ],
    },
    prove: tapWord(
      "The magician was there, and then she was gone. Which of these words says disappearance?",
      ["disappointment", "appearance", "disappearing", "*disappearance"]
    ),
    checks: [
      tapWord(
        "Nobody can make out what this note says. Which of these words says unreadable?",
        ["readable", "unbearable", "*unreadable", "unreliable"]
      ),
      tapWord(
        "You thought I had the key, and I thought you did. Which of these words says misunderstanding?",
        ["*misunderstanding", "misunderstood", "outstanding", "understanding"]
      ),
      tapWord(
        "The old wheel was square, so we got a round one. Which of these words says replacement?",
        ["placement", "*replacement", "replacing", "refreshment"]
      ),
    ],
  },
  {
    id: "word-reading-6-004",
    skill: "word-reading",
    level: 6,
    ...tapWord(
      "The first beat gives this one away. Which one says hibernate?",
      ["celebrate", "*hibernate", "hesitate", "habitat"]
    ),
    otherWay: "A groundhog does this all winter long. Which word is hibernate?",
    hint: "Say hibernate slowly. In the first beat, you hear a vowel that says its own name.",
    answer:
      "The first beat is only H and I, so the I says its own name. Two more beats come after it. That says hibernate.",
    lesson: {
      open: "Long words are made of beats. Some beats end in a vowel, and in others, a letter shuts the vowel in. That changes how the vowel sounds.",
      openAgain:
        "Here is another way. Think of each beat as a room. If nothing stands after the vowel, the door is open, and the vowel often calls out its own name. If a letter stands after it, the door is shut, and the vowel makes its short sound.",
      steps: [
        {
          ask: tapWord("Fantastic has three beats. Which one comes first?", [
            "fast",
            "fat",
            "*fan",
          ]),
          hint: "Cut the word between the N and the T.",
          answer:
            "The first beat is fan. The N shuts the vowel in, so the A makes its short sound.",
        },
        {
          ask: tapWord(
            "Go is an open beat, and got is a shut one. Which of these is open?",
            ["*me", "met", "men"]
          ),
          hint: "Look for the word with nothing after the vowel.",
          answer:
            "It is me. Nothing comes after the E, so it says its own name.",
        },
        {
          ask: tapWord(
            "In one of these words, the first beat is open. Which word is it?",
            ["magnetic", "*microscope", "hamburger"]
          ),
          hint: "Say the first beat of each word, and stop there. Listen for a vowel that says its own name.",
          answer:
            "It is microscope. The first beat is M and I, and the I says its own name.",
        },
      ],
    },
    prove: tapWord(
      "What a fantastic trick! Which of these words says fantastic?",
      ["fantasy", "gymnastic", "*fantastic", "fanatic"]
    ),
    checks: [
      tapWord(
        "Hot melted rock can come out of the top of it. Which of these words says volcano?",
        ["*volcano", "vanilla", "tornado", "volunteer"]
      ),
      tapWord(
        "She looks for clues, and she finds them. Which of these words says detective?",
        ["detecting", "deceptive", "defective", "*detective"]
      ),
      tapWord(
        "A good spy does this when something is odd. Which of these words says investigate?",
        ["investment", "instigate", "*investigate", "invigorate"]
      ),
    ],
  },
  {
    id: "word-reading-6-005",
    skill: "word-reading",
    level: 6,
    ...tapWord(
      "Three of these start with I, but they don't all start with the same sound. Which one says island?",
      ["instead", "inland", "*island", "eyelid"]
    ),
    otherWay:
      "It's a piece of land with water all the way around it. Which word is island?",
    hint: "The first sound in island is the name of the letter I. The next letter is silent.",
    answer:
      "The S is silent. You say the name of the letter I, and then you say land. That says island.",
    lesson: {
      open: "A few words keep a letter that has no sound. Others spell a plain sound in a strange way. Let's find the odd part in some of them.",
      openAgain:
        "Here is another way. In your mind, draw a ring around the odd part of the word. Look at that ring for a moment. The next time you meet the word, your eyes will go straight to it.",
      steps: [
        {
          ask: tapWord(
            "The word answer has a letter that nobody says. Which letter is it?",
            ["s", "n", "*w"]
          ),
          hint: "It's the letter that starts the word water.",
          answer: "It is the letter W. Long ago, people really did say it.",
        },
        {
          ask: tapWord(
            "In the middle of special, you hear the sound that starts shell. Which two letters make it?",
            ["ch", "*ci", "sh"]
          ),
          hint: "There is no H anywhere in this word.",
          answer: "It is C and I. In ocean, C and E make that same sound.",
        },
        {
          ask: tapWord("Which of these words has a silent T in it?", [
            "*castle",
            "basket",
            "cactus",
          ]),
          hint: "A king and a queen could live in it.",
          answer:
            "It is castle. You hear the S, and then the L, but not the T.",
        },
      ],
    },
    prove: tapWord(
      "You use one when you lift something heavy. Which of these words says muscle?",
      ["musical", "muzzle", "museum", "*muscle"]
    ),
    checks: [
      tapWord(
        "It's deep and salty, and whales sing in it. Which of these words says ocean?",
        ["*ocean", "open", "oxen", "onion"]
      ),
      tapWord(
        "You ask, and I give you one. Which of these words says answer?",
        ["another", "*answer", "anger", "ancient"]
      ),
      tapWord(
        "Today isn't like any other day. Which of these words says special?",
        ["speckle", "spiral", "species", "*special"]
      ),
    ],
  },
  {
    id: "word-reading-6-006",
    skill: "word-reading",
    level: 6,
    say: "This is a case for somebody very brave. Can you read the sentence out loud?",
    otherWay:
      "Something of mine has gone missing. Read this to me, and find out who is on the case.",
    passage:
      "A fearless detective investigated the disappearance of my umbrella.",
    expected: {
      kind: "readAloud",
      targets: ["fearless", "detective", "investigated", "disappearance"],
    },
    hint: "Look for the word you know in the middle of a long one. Then add the front and the back.",
    answer:
      "It says, a fearless detective investigated the disappearance of my umbrella.",
    lesson: {
      open: "You know the parts of these words already. The trick is to keep going until the last beat. I'll read a bit, and then you read it back.",
      openAgain:
        "Here is another way. Read the sentence once in your head, and find the longest word. Work that one out first, beat by beat. Now start again from the front, and it won't surprise you.",
      steps: [
        {
          ask: {
            say: "Listen to who is on the case. Then read it back to me.",
            passage: "A fearless detective",
            hearFirst: true,
            expected: { kind: "readAloud", targets: ["fearless", "detective"] },
          },
          hint: "The second word is fear, and then the ending that means without.",
          answer: "It says, a fearless detective. Fearless means without fear.",
        },
        {
          ask: {
            say: "Now hear what the detective did. Listen, then read it back.",
            passage: "investigated the disappearance",
            hearFirst: true,
            expected: {
              kind: "readAloud",
              targets: ["investigated", "disappearance"],
            },
          },
          hint: "The first word has five beats. The last word has appear hiding in it.",
          answer:
            "It says, investigated the disappearance. To investigate is to look for clues.",
        },
        {
          ask: {
            say: "Here is what was missing. Listen, then read it back.",
            passage: "the disappearance of my umbrella.",
            hearFirst: true,
            expected: {
              kind: "readAloud",
              targets: ["disappearance", "umbrella"],
            },
          },
          hint: "The last word has three beats, and the first one is shut by an M.",
          answer: "It says, the disappearance of my umbrella.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new sentence with long words in it. Read it out loud.",
        passage:
          "An unexpected volcano caused great excitement in the basement.",
        expected: {
          kind: "readAloud",
          targets: ["unexpected", "volcano", "excitement", "basement"],
        },
      },
      {
        say: "Try this new one, piece by piece. Read it out loud.",
        passage:
          "The forgetful astronaut wore her uncomfortable helmet backwards.",
        expected: {
          kind: "readAloud",
          targets: ["forgetful", "astronaut", "uncomfortable", "backwards"],
        },
      },
    ],
    samples: {
      right: [
        "A fearless detective investigated the disappearance of my umbrella.",
        "a fearless detective investigated the disappearance of my umbrella",
        "a fear fearless detective invest investigated the disappearance of my umbrella",
        "um a fearless detective investigated the dis disappearance of my umbrella I bet it was the dog",
      ],
      wrong: [
        "a fearful detector invested in the appearance of an umbrella",
        "a detective is looking for an umbrella",
        "somebody lost their umbrella in the rain",
      ],
    },
  },
];

export const WORDS_GRADE_3_PAGES: Record<string, Page> = {
  "word-reading-5-003": {
    about: "words that end in tion and sion",
    page: "T, I, O and N at the end sound like shun.",
    doodle: "bang",
  },
  "word-reading-5-004": {
    about: "words that end in ture and ous",
    page: "The end of famous sounds just like the word us.",
    doodle: "book",
  },
  "word-reading-5-005": {
    about: "words that end in able and ible",
    page: "Something washable is able to be washed.",
    doodle: "drop",
  },
  "word-reading-5-006": {
    about: "parts that go on the front of a word",
    page: "R and E at the front of rebuild mean again.",
    doodle: "blocks",
  },
  "word-reading-5-007": {
    about: "though, through, thought and enough",
    page: "Though rhymes with go, and through rhymes with blue.",
    doodle: "letter",
  },
  "word-reading-5-008": {
    about: "reading about the creature in the kitchen",
    page: "The creature rearranged the kitchen, so it put everything somewhere new.",
    doodle: "house",
  },
  "word-reading-6-002": {
    about: "what ness, ment, ful and less do",
    page: "Fearless means without fear, and fearful means full of it.",
    doodle: "star",
  },
  "word-reading-6-003": {
    about: "words with a part on both ends",
    page: "Uncomfortable has comfort hiding in the middle.",
    doodle: "bed",
  },
  "word-reading-6-004": {
    about: "open and shut beats in long words",
    page: "Hibernate starts with an open beat, so the I says its name.",
    doodle: "frame",
  },
  "word-reading-6-005": {
    about: "words with an odd part inside",
    page: "The S in island is silent.",
    doodle: "whale",
  },
  "word-reading-6-006": {
    about: "reading about the missing umbrella",
    page: "To investigate is to look for clues, like a detective.",
    doodle: "drop",
  },
};

export const WORDS_GRADE_3_MUDDLES: Muddle[] = [];
