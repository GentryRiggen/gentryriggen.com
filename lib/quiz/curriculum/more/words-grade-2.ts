import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

/** The word is heard and the choices are not: reading them is the task. */
const tapWord = (say: string, labels: string[]) =>
  tapAsk(say, labels, { quiet: true });

/** Reading words, one spelling pattern at a time, for grade 2. */
export const WORDS_GRADE_2: Question[] = [
  {
    id: "word-reading-3-003",
    skill: "word-reading",
    level: 3,
    ...tapWord("Watch the middles of these words. Which one says cloud?", [
      "*cloud",
      "could",
      "clown",
      "clod",
    ]),
    otherWay:
      "It floats in the sky, and now and then it looks like a whale. Which word is cloud?",
    hint: "Say cloud slowly. The middle sounds like what you shout when you bump your toe.",
    answer:
      "O and U sit in the middle, and they sound the way they do in out. That says cloud.",
    lesson: {
      open: "Some pairs of letters make a sound that neither one makes alone. Let's look at four pairs that make only two sounds.",
      openAgain:
        "Here is another way. If you hear the start of ouch in the word, look for O and U, or O and W. If you hear the start of oink, look for O and I, or O and Y.",
      steps: [
        {
          ask: tapWord(
            "Listen to the middle of mouth and shout. Which two letters make that sound?",
            ["*ou", "oi", "oa"]
          ),
          hint: "The first letter is O. The other one starts the word up.",
          answer:
            "It is O and U. In these words, they sound like the start of ouch.",
        },
        {
          ask: tapWord(
            "Now listen to the end of toy and boy. Which two letters make that sound?",
            ["ay", "ow", "*oy"]
          ),
          hint: "The first letter is O. The other one starts the word yes.",
          answer:
            "It is O and Y. In the middle of a word, O and I make the same sound.",
        },
        {
          ask: tapWord(
            "Which of these words has the same sound inside it as cow?",
            ["tone", "*town", "torn"]
          ),
          hint: "Look for an O with a W right after it.",
          answer: "Town does. O and W make the same sound in both words.",
        },
      ],
    },
    prove: tapWord(
      "Heads or tails? Toss it and see. Which of these words says coin?",
      ["join", "corn", "cone", "*coin"]
    ),
    checks: [
      tapWord(
        "The king wears it, even in the tub. Which of these words says crown?",
        ["clown", "crow", "*crown", "crane"]
      ),
      tapWord(
        "Water does this when it gets very hot. Which of these words says boil?",
        ["oil", "*boil", "ball", "bowl"]
      ),
      tapWord(
        "You can do this with one finger. Which of these words says point?",
        ["pond", "pint", "print", "*point"]
      ),
    ],
  },
  {
    id: "word-reading-3-004",
    skill: "word-reading",
    level: 3,
    ...tapWord(
      "You can only eat soup with one of these. Which one says spoon?",
      ["*spoon", "spun", "spine", "spool"]
    ),
    otherWay:
      "It goes in the soup, and then in your mouth. Which word is spoon?",
    hint: "Say spoon slowly. The middle is the sound an owl makes at night. Then check the last letter.",
    answer:
      "O and O make the owl sound in the middle, and N is at the end. That says spoon.",
    lesson: {
      open: "One sound can have three different spellings. This one is the sound an owl makes in the dark. Let's find the letters that can make it.",
      openAgain:
        "Here is another way. Round your lips, as if you want to puff at a feather. If a word makes your lips do that, look for O and O, or U and E, or E and W.",
      steps: [
        {
          ask: tapWord(
            "Listen to the middle of moon and food. Which two letters make that sound?",
            ["ou", "oa", "*oo"]
          ),
          hint: "The two letters are twins.",
          answer: "It is O and O. In moon and food, they make the owl sound.",
        },
        {
          ask: tapWord(
            "The end of chew and screw has the same sound, but another pair. Which two letters is it?",
            ["ow", "*ew", "aw"]
          ),
          hint: "The first letter also starts the word egg. The second one starts the word wet.",
          answer:
            "It is E and W. In chew and screw, they make the owl sound too.",
        },
        {
          ask: tapWord(
            "There is one more pair. Which of these words rhymes with glue?",
            ["*true", "tray", "tree"]
          ),
          hint: "Look for U and E at the very end.",
          answer: "True does. U and E are at the end of both words.",
        },
      ],
    },
    prove: tapWord(
      "The detective found one under the rug. Which of these words says clue?",
      ["claw", "club", "*clue", "clay"]
    ),
    checks: [
      tapWord(
        "Rain drums on it, on top of the house. Which of these words says roof?",
        ["reef", "root", "rough", "*roof"]
      ),
      tapWord(
        "The beanstalk got taller and taller. Which of these words says grew?",
        ["grow", "*grew", "green", "gray"]
      ),
      tapWord(
        "It keeps your foot dry in a puddle. Which of these words says boot?",
        ["*boot", "beat", "bolt", "boat"]
      ),
    ],
  },
  {
    id: "word-reading-3-005",
    skill: "word-reading",
    level: 3,
    ...tapWord("These four are easy to mix up. Which one says light?", [
      "lift",
      "late",
      "*light",
      "lit",
    ]),
    otherWay: "You switch it on when it gets dark. Which word is light?",
    hint: "Say light slowly. You hear the name of the letter I. The two letters after it are silent.",
    answer:
      "I, G and H work as a team, and they say the name of I. Then comes the T. That says light.",
    lesson: {
      open: "The name of the letter I can hide in some odd places. In one of them, it even has two silent friends. Let's hunt for it.",
      openAgain:
        "Here is another way. Don't try to say the G and the H. In these words they make no sound, and the I says its own name. And in a short word like my, the Y at the end does that job all alone.",
      steps: [
        {
          ask: tapWord(
            "Listen to the middle of right and bright. Which three letters say the name of I there?",
            ["ink", "ing", "*igh"]
          ),
          hint: "One of the letters also starts the word goat, but you don't hear it.",
          answer: "It is I, G and H. The G and the H are silent.",
        },
        {
          ask: tapWord(
            "The end of sky and fly has the same sound. Which letter makes it this time?",
            ["*y", "e", "w"]
          ),
          hint: "It's the letter that starts the word yellow.",
          answer:
            "It is the letter Y. At the end of these short words, it says the name of I.",
        },
        {
          ask: tapWord("Which of these words rhymes with pie?", [
            "toe",
            "*tie",
            "tea",
          ]),
          hint: "Look for I and E at the end.",
          answer: "Tie does. I and E are at the end of both words.",
        },
      ],
    },
    prove: tapWord(
      "Cutting an onion can make you do this. Which of these words says cry?",
      ["*cry", "crow", "carry", "crab"]
    ),
    checks: [
      tapWord(
        "The owl wakes up, and the stars come out. Which of these words says night?",
        ["neat", "*night", "net", "note"]
      ),
      tapWord("It's the opposite of wet. Which of these words says dry?", [
        "dirt",
        "day",
        "draw",
        "*dry",
      ]),
      tapWord(
        "The kite is far up in the sky. Which of these words says high?",
        ["hug", "*high", "hay", "hive"]
      ),
    ],
  },
  {
    id: "word-reading-3-006",
    skill: "word-reading",
    level: 3,
    ...tapWord(
      "There is a silent letter in the right word. Which one says knee?",
      ["need", "keen", "*knee", "kneel"]
    ),
    otherWay: "It's the part of your leg that bends. Which word is knee?",
    hint: "The first sound in knee also starts the word nose. But there is a silent letter in front of it.",
    answer:
      "The K is silent, and N makes the first sound. Then E and E say the name of E. That says knee.",
    lesson: {
      open: "Long ago, people said every letter in some of these words out loud. Now a few of the letters just sit there and say nothing. Let's find them.",
      openAgain:
        "Here is another way. Look out for three pairs. If a word starts with K and N, the K is silent. If it starts with W and R, the W is silent. And if it ends with M and B, the B is silent.",
      steps: [
        {
          ask: tapWord(
            "A letter sits at the front of knife, and nobody says it. Which letter is it?",
            ["*k", "w", "g"]
          ),
          hint: "It's the letter that starts the word king.",
          answer:
            "It is the letter K. When a word starts with K and N, the K is silent.",
        },
        {
          ask: tapWord(
            "Now listen to the end of lamb and thumb. One letter there is silent. Which letter is it?",
            ["p", "m", "*b"]
          ),
          hint: "It's the letter that starts the word boat.",
          answer:
            "It is the letter B. You hear the M, and then the word is over.",
        },
        {
          ask: tapWord(
            "Which of these words starts with the same sound as rabbit?",
            ["twist", "*wrist", "waist"]
          ),
          hint: "Look for a W with an R right after it. The W says nothing.",
          answer:
            "Wrist does. The W is silent, so the first sound you hear is R.",
        },
      ],
    },
    prove: tapWord(
      "It's the opposite of right. Which of these words says wrong?",
      ["rung", "*wrong", "wing", "strong"]
    ),
    checks: [
      tapWord(
        "It gets the tangles out of a lion's mane. Which of these words says comb?",
        ["*comb", "cone", "cob", "come"]
      ),
      tapWord(
        "Do this on the door before you go in. Which of these words says knock?",
        ["knack", "clock", "neck", "*knock"]
      ),
      tapWord(
        "You can do this with a pencil. Which of these words says write?",
        ["white", "wrote", "*write", "wit"]
      ),
    ],
  },
  {
    id: "word-reading-4-003",
    skill: "word-reading",
    level: 4,
    ...tapWord(
      "Three of these start with a hard sound. Which one says giant?",
      ["*giant", "grant", "garden", "gain"]
    ),
    otherWay:
      "He lives in a story, and he's as tall as a house. Which word is giant?",
    hint: "The first sound in giant is the one that starts jam, but the letter isn't a J. Listen for two beats, too.",
    answer:
      "The G sounds like a J here, because the letter after it is an I. That says giant.",
    lesson: {
      open: "Two letters of the alphabet can each make two sounds. The letter that comes next gives you a clue. Let's see how it works.",
      openAgain:
        "Here is another way. Look one letter past the C or the G. If you see an E, an I or a Y, the sound is usually soft, like in city and giant. With other letters, it's hard, like in cat and goat.",
      steps: [
        {
          ask: tapWord(
            "The start of city sounds like an S, but it isn't one. Which letter is it?",
            ["z", "*c", "k"]
          ),
          hint: "The same letter starts the word cat.",
          answer:
            "It is the letter C. In front of an E, an I or a Y, it usually sounds like an S.",
        },
        {
          ask: tapWord(
            "Which of these words starts with the same sound as jam?",
            ["*gem", "gum", "game"]
          ),
          hint: "Look at the letter after the G. You want an E.",
          answer: "Gem does. The E after the G makes it soft.",
        },
        {
          ask: tapWord("Which of these words ends with the sound of an S?", [
            "make",
            "music",
            "*mice",
          ]),
          hint: "Look for a C with an E right after it.",
          answer: "Mice does. The E at the end makes the C sound like an S.",
        },
      ],
    },
    prove: tapWord(
      "The door is open, and the bird flew out of it. Which of these words says cage?",
      ["cave", "edge", "*cage", "cake"]
    ),
    checks: [
      tapWord(
        "A clown paints his with a big red smile. Which of these words says face?",
        ["fact", "fake", "safe", "*face"]
      ),
      tapWord(
        "The rabbit came out of an empty hat. Which of these words says magic?",
        ["magnet", "*magic", "major", "music"]
      ),
      tapWord(
        "The bears do this when they hear a drum. Which of these words says dance?",
        ["dense", "dash", "dice", "*dance"]
      ),
    ],
  },
  {
    id: "word-reading-4-004",
    skill: "word-reading",
    level: 4,
    ...tapWord("All of these words have two beats. Which one says robot?", [
      "robber",
      "*robot",
      "rabbit",
      "rotten",
    ]),
    otherWay: "It's made of metal, and it beeps. Which word is robot?",
    hint: "Say robot in two bites. In the first bite, you hear the name of the letter O.",
    answer:
      "The first beat is R and O, and the O says its own name. The second beat is B, O, T. That says robot.",
    lesson: {
      open: "A word with two beats is like a cookie that snaps in half. You can take one half at a time. Let's snap a few.",
      openAgain:
        "Here is another way. Look at the letters between the two vowels. If there are two of them, cut in the middle, like in muffin. If there is only one, try a cut in front of it first, like in robot.",
      steps: [
        {
          ask: tapWord(
            "The word napkin has two beats. Which is the first one?",
            ["kin", "*nap", "pin"]
          ),
          hint: "Cut it between the P and the K, and read the front.",
          answer: "The first beat is nap. The second one is kin.",
        },
        {
          ask: tapWord(
            "In which of these does the first vowel say its own name, like in robot?",
            ["*tiger", "kitten", "basket"]
          ),
          hint: "Say the first beat of each word, and stop there. Listen for the name of a letter.",
          answer:
            "Tiger does. The first beat is only T and I, so the I says its name.",
        },
        {
          ask: tapWord(
            "The longest word doesn't always have the most beats. Which of these has two?",
            ["stretch", "crunch", "*lemon"]
          ),
          hint: "Clap each word softly. You want the one that gets two claps.",
          answer:
            "Lemon has two beats. Stretch is longer, but it has only one.",
        },
      ],
    },
    prove: tapWord(
      "Paper clips stick to it. Which of these words says magnet?",
      ["*magnet", "market", "minute", "magic"]
    ),
    checks: [
      tapWord(
        "It keeps your head safe on a bike. Which of these words says helmet?",
        ["hamlet", "velvet", "helper", "*helmet"]
      ),
      tapWord(
        "The train goes into it, right through the hill. Which of these words says tunnel?",
        ["turtle", "tulip", "*tunnel", "funnel"]
      ),
      tapWord(
        "It has eight legs and a web. Which of these words says spider?",
        ["*spider", "spinner", "spinach", "slider"]
      ),
    ],
  },
  {
    id: "word-reading-4-005",
    skill: "word-reading",
    level: 4,
    ...tapWord("Look at both ends of these words. Which one says candle?", [
      "*candle",
      "handle",
      "camel",
      "candy",
    ]),
    otherWay: "It burns on top of a birthday cake. Which word is candle?",
    hint: "Say candle slowly. The last beat has an L that you hear, and an E that you don't.",
    answer:
      "C, A, N comes first. Then D, L and E make the last beat together. That says candle.",
    lesson: {
      open: "Lots of words end with the same two letters. They look as if they are the wrong way round, but you soon get used to them. Let's listen.",
      openAgain:
        "Here is another way. Count back three letters from the end, and cut there. Those last three are a beat of their own, and the E keeps quiet. Read the front first, and then add that little beat.",
      steps: [
        {
          ask: tapWord(
            "Apple and little end with the same two letters. Which two are they?",
            ["ly", "*le", "ll"]
          ),
          hint: "The last letter is silent. It's the one that starts the word egg.",
          answer: "It is L and E. You hear the L, and the E is silent.",
        },
        {
          ask: tapWord("Which of these words rhymes with wiggle?", [
            "gargle",
            "goggle",
            "*giggle",
          ]),
          hint: "The ends are all alike, so listen to the front. You want the sound that starts itch.",
          answer: "Giggle does. Only the first letter is different.",
        },
        {
          ask: tapWord(
            "Dinner is on the table. Which of these words says table?",
            ["*table", "tale", "tablet"]
          ),
          hint: "It has two beats, and the E comes last.",
          answer:
            "Table ends with B, L and E. The A in front of them says its own name.",
        },
      ],
    },
    prove: tapWord(
      "It takes its house along on every walk. Which of these words says turtle?",
      ["tumble", "*turtle", "turkey", "total"]
    ),
    checks: [
      tapWord(
        "It has a hundred pieces, and one is under the couch. Which of these words says puzzle?",
        ["muzzle", "puddle", "purple", "*puzzle"]
      ),
      tapWord(
        "You need it to sew a button on. Which of these words says needle?",
        ["nettle", "needed", "*needle", "noodle"]
      ),
      tapWord(
        "It floats up out of the soap, and it pops. Which of these words says bubble?",
        ["bumble", "*bubble", "rubber", "babble"]
      ),
    ],
  },
  {
    id: "word-reading-4-006",
    skill: "word-reading",
    level: 4,
    ...tapWord(
      "I laughed because the hen wore socks. Which of these words says because?",
      ["beside", "became", "*because", "before"]
    ),
    otherWay:
      "The hen was warm because of her socks. Can you find the word because?",
    hint: "Because has two beats, and all of these start the same way. The last sound is like a Z.",
    answer:
      "It starts with be, and then come C, A, U, S and E. The S sounds like a Z. That says because.",
    lesson: {
      open: "These words turn up on almost every page. They don't follow the rules, so readers learn them by heart. Let's look for the odd part in each one.",
      openAgain:
        "Here is another way. Say the word just the way it looks, silly sounds and all. It might make you laugh, and that helps you remember it. Then say it the way it really sounds.",
      steps: [
        {
          ask: tapWord(
            "The word friend has a secret. Its last three letters are a word of their own. Which word?",
            ["*end", "ant", "and"]
          ),
          hint: "It's the last part of a story.",
          answer: "It is end. F, R, I comes first, and then the word end.",
        },
        {
          ask: tapWord(
            "One of these words rhymes with good, and it has a silent L. Which one is it?",
            ["cold", "cloud", "*could"]
          ),
          hint: "Would and should are its best friends, and they look a lot like it.",
          answer: "It is could. Could, would and should all have a silent L.",
        },
        {
          ask: tapWord(
            "One letter in the word people makes no sound at all. Which letter is it?",
            ["l", "*o", "p"]
          ),
          hint: "It's the letter that starts the word octopus.",
          answer:
            "It is the letter O. It sits in the middle, and nobody says it.",
        },
      ],
    },
    prove: tapWord(
      "Once there was a very tiny dragon. Which of these words says once?",
      ["one", "ounce", "only", "*once"]
    ),
    checks: [
      tapWord(
        "Lots of people came to see the giant pumpkin. Which of these words says people?",
        ["purple", "*people", "pebble", "pupil"]
      ),
      tapWord(
        "I would like to ride a camel. Which of these words says would?",
        ["*would", "wound", "could", "world"]
      ),
      tapWord(
        "My friend can stand on one foot. Which of these words says friend?",
        ["find", "field", "*friend", "fried"]
      ),
    ],
  },
];

export const WORDS_GRADE_2_PAGES: Record<string, Page> = {
  "word-reading-3-003": {
    about: "words with ou, ow, oi and oy",
    page: "O and U in cloud sound like the start of ouch.",
    doodle: "snow",
  },
  "word-reading-3-004": {
    about: "words with oo, ew and ue",
    page: "Moon, chew and glue all have the same sound inside.",
    doodle: "moon",
  },
  "word-reading-3-005": {
    about: "words with igh, ie and y",
    page: "In light, the G and the H don't make a sound.",
    doodle: "kite",
  },
  "word-reading-3-006": {
    about: "words with a silent letter",
    page: "The K in knee and the B in lamb are silent.",
    doodle: "letter",
  },
  "word-reading-4-003": {
    about: "the two sounds of C and G",
    page: "G can sound like a J, as in giant.",
    doodle: "blocks",
  },
  "word-reading-4-004": {
    about: "reading words two beats at a time",
    page: "Robot has two beats, and the first one ends with O.",
    doodle: "robot",
  },
  "word-reading-4-005": {
    about: "words that end like candle",
    page: "The E at the end of candle is silent.",
    doodle: "cake",
  },
  "word-reading-4-006": {
    about: "words you have to know by heart",
    page: "The word friend has the word end in it.",
    doodle: "book",
  },
};

export const WORDS_GRADE_2_MUDDLES: Muddle[] = [];
