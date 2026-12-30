import type { Question } from "../../types";
import { tapAsk, tapPicture } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

const NUMBERS: Question[] = [
  {
    id: "add-subtract-3-001",
    skill: "add-subtract",
    level: 3,
    say: "38 crabs are on the beach. Then 7 more crabs come out of the sea. How many crabs is that?",
    otherWay:
      "There are 38 crabs in the sand, and 7 friends come along to dig with them. How many crabs are digging now?",
    picture: { kind: "numberLine", from: 30, to: 50, marks: [38] },
    expected: { kind: "number", value: 45 },
    sum: "38+7",
    hint: "How many more crabs would make 40? Send those first, and then the rest.",
    answer: "45 crabs. 38 and 2 is 40, and then there are 5 more.",
    lesson: {
      open: "Adding is easier when you stop at a nice round number on the way. Let's take these crabs there.",
      openAgain:
        "Here is another way. Think of a box that holds ten. Fill up the box that is nearly full, and see what is left in your hand. That goes in a new box. You only broke the small number into two bits.",
      steps: [
        {
          ask: {
            say: "38 crabs are on the beach. How many more would make 40?",
            picture: { kind: "numberLine", from: 0, to: 40, marks: [38, 40] },
            expected: { kind: "number", value: 2 },
          },
          hint: "Count up from 38, and put up a finger each time.",
          answer: "It takes 2 more. You say 39, and then 40.",
        },
        {
          ask: {
            say: "7 new crabs came, and 2 of them went to make 40. How many of the new ones are left?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Hold up 7 fingers, and fold down 2.",
          answer: "5 are left. 7 is 2 and 5.",
        },
        {
          ask: {
            say: "So there are 40 crabs, and 5 more walk up. How many crabs is that?",
            picture: { kind: "numberLine", from: 30, to: 50, marks: [40] },
            expected: { kind: "number", value: 45 },
          },
          hint: "40 is 4 tens. The new ones go in the ones place.",
          answer: "45. Stopping at 40 made it easy.",
        },
      ],
    },
    checks: [
      {
        say: "A bus has 47 bugs on it, and 6 more bugs get on. How many bugs are on the bus now?",
        picture: { kind: "numberLine", from: 40, to: 60, marks: [47] },
        expected: { kind: "number", value: 53 },
      },
      {
        say: "A robot has 56 buttons, and it gets 9 new ones. How many buttons is that?",
        picture: { kind: "numberLine", from: 50, to: 70, marks: [56] },
        expected: { kind: "number", value: 65 },
      },
    ],
    samples: {
      right: [
        "forty five",
        "45",
        "45 crabs",
        "okay so thirty eight and two is forty and then um five more so forty five",
      ],
      wrong: ["thirty one", "forty four", "thirty five"],
    },
  },
  {
    id: "add-subtract-4-001",
    skill: "add-subtract",
    level: 4,
    say: "A robot says 52 take away 18 is 46. How can you tell that it can't be right?",
    otherWay:
      "You have 52 grapes, and you eat 18 of them. A robot says you still have 46. How do you know the robot is wrong?",
    expected: {
      kind: "open",
      accept: [
        "it's too big",
        "it's too much",
        "it's too many",
        "that's too big",
        "that's too much",
        "that's too many",
        "46 is too big",
        "46 is too much",
        "46 is too many",
        "it should be less",
        "it has to be less",
        "it should be smaller",
        "it's 34",
        "34",
        "thirty four",
        "the answer is 34",
        "it should be 34",
        "because it's 34",
        "52 take away 10 is 42",
        "52 minus 10 is 42",
        "52 take away 10 is already 42",
        "that's only 6 less",
        "it's only 6 less",
        "46 is only 6 less",
        "46 is only 6 less than 52",
        "he only took away 6",
        "it only took away 6",
        "46 and 18 is more than 52",
        "46 and 18 is 64",
        "46 plus 18 is 64",
        "46 plus 18 is more than 52",
        "46 and 18 doesn't make 52",
      ],
      mustInclude:
        "Says 46 is too big or too close to 52, that taking away just 10 already makes 42, that 46 and 18 don't make 52, that the robot took the ones away the wrong way around, or that the answer is 34.",
      commonMistakes: [
        "it's too small",
        "it should be more",
        "it should be 70",
        "robots are always wrong",
        "because it's a robot",
      ],
    },
    hint: "You don't have to work it all out. Just take 10 away from 52, and look at where you are.",
    answer:
      "52 take away 10 is 42 already, and there is still more to take away. So 46 is too big. It's really 34.",
    lesson: {
      open: "You can catch a wrong answer without doing the whole sum. Let's sneak up on this one.",
      openAgain:
        "Here is another way. Turn the sum around and check it. Take what the robot says is left, and put back what was taken away. Do you get what you started with? If you don't, something went wrong.",
      steps: [
        {
          ask: {
            say: "Start with just a part of it. What is 52 take away 10?",
            picture: { kind: "numberLine", from: 30, to: 60, marks: [52] },
            expected: { kind: "number", value: 42 },
          },
          hint: "One of the tens goes away. The ones stay just as they are.",
          answer: "It is 42.",
        },
        {
          ask: tapAsk(
            "You are at 42, and you still have to take away 8. What do you know about the answer?",
            ["It's more than 42.", "It's exactly 42.", "*It's less than 42."]
          ),
          hint: "Are you going up the number line now, or down?",
          answer:
            "It's less than 42. So 46 can't be right, and you know it already!",
        },
        {
          ask: {
            say: "Now finish it. What is 42 take away 8?",
            picture: { kind: "numberLine", from: 30, to: 60, marks: [42] },
            expected: { kind: "number", value: 34 },
          },
          hint: "Take away 2 first, to get to 40. Then take away the 6 that are left.",
          answer: "It is 34. So that's the answer to 52 take away 18.",
        },
      ],
    },
    checks: [
      {
        say: "A parrot says 71 take away 19 is 68. How can you tell that it can't be right?",
        expected: {
          kind: "open",
          accept: [
            "it's too big",
            "it's too much",
            "that's too big",
            "that's too much",
            "68 is too big",
            "68 is too much",
            "it should be less",
            "it has to be less",
            "it should be smaller",
            "it's 52",
            "52",
            "fifty two",
            "the answer is 52",
            "it should be 52",
            "because it's 52",
            "71 take away 10 is 61",
            "71 minus 10 is 61",
            "71 take away 10 is already 61",
            "that's only 3 less",
            "it's only 3 less",
            "68 is only 3 less",
            "he only took away 3",
            "it only took away 3",
            "68 and 19 is more than 71",
            "68 and 19 is 87",
            "68 plus 19 is 87",
          ],
          mustInclude:
            "Says 68 is too big or too close to 71, that taking away 10 already makes 61, that 68 and 19 don't make 71, that the ones were taken away the wrong way around, or that it is 52.",
          commonMistakes: [
            "it's too small",
            "it should be more",
            "parrots can't count",
            "it should be 90",
          ],
        },
      },
      {
        say: "A parrot says 36 and 28 make 54. How can you tell that it can't be right?",
        expected: {
          kind: "open",
          accept: [
            "it's too small",
            "that's too small",
            "54 is too small",
            "it should be more",
            "it has to be more",
            "it should be bigger",
            "it's not enough",
            "it's 64",
            "64",
            "sixty four",
            "the answer is 64",
            "it should be 64",
            "because it's 64",
            "6 and 8 is 14",
            "6 plus 8 is 14",
            "6 and 8 is more than 4",
            "30 and 20 is already 50",
            "50 and 14 is 64",
            "it forgot the ten",
            "it forgot a ten",
            "he forgot the ten",
            "he forgot a ten",
            "he forgot to carry the one",
            "it forgot to carry",
          ],
          mustInclude:
            "Says 54 is too small, that 6 and 8 make 14 and so there is one more ten, or that it is 64.",
          commonMistakes: [
            "it's too big",
            "it should be less",
            "parrots can't count",
            "it should be 8",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it's too big",
        "cause it's thirty four",
        "52 take away 10 is 42 so it has to be less than that",
        "um you're taking a lot away so so it can't be forty six that's only like six less",
      ],
      wrong: [
        "because robots don't know math",
        "it's too small",
        "it should be 60",
      ],
    },
  },
  {
    id: "place-value-3-001",
    skill: "place-value",
    level: 3,
    ...tapAsk(
      "A toy shop has 4 boxes of 100 marbles, no bags of 10, and 7 marbles that rolled under the shelf. How many marbles is that?",
      ["47", "470", "740", "*407"]
    ),
    otherWay: "Which number is 4 hundreds, no tens and 7 ones?",
    hint: "It takes three digits, one for the hundreds, one for the tens and one for the ones. What do you write when there are no tens?",
    answer:
      "407. There are no tens, so a zero goes in the middle to keep that place.",
    lesson: {
      open: "A zero looks like nothing at all, but it has a job to do. Let's see what it is.",
      openAgain:
        "Here is another way. Draw three little houses in a row. The first one is for hundreds, the next is for tens, and the last is for ones. If nobody lives in a house, put a zero on the door. You can't take the house away!",
      steps: [
        {
          ask: tapAsk("You have 3 boxes of 100 marbles. How many marbles?", [
            "103",
            "*300",
            "30",
          ]),
          hint: "Count by hundreds, and put up a finger for each box.",
          answer: "300. It has 3 hundreds, and no tens or ones.",
        },
        {
          ask: tapAsk(
            "Now you have 3 boxes of 100, and 2 bags of 10. How many marbles?",
            ["*320", "302", "32"]
          ),
          hint: "The bags are tens. Which place is for the tens?",
          answer: "320. The 2 goes in the tens place, right in the middle.",
        },
        {
          ask: tapAsk("What does the zero in 506 tell you?", [
            "There are no ones.",
            "*There are no tens.",
            "There are no hundreds.",
          ]),
          hint: "Say the places from the left. Hundreds, tens, ones. Which place is the zero in?",
          answer:
            "It says there are no tens. Without it you would read 56, and that's a lot less.",
        },
      ],
    },
    prove: tapAsk("Which number is 6 hundreds, 3 tens and no ones?", [
      "603",
      "63",
      "*630",
      "360",
    ]),
    checks: [
      tapAsk("Which number is 2 hundreds, no tens and 9 ones?", [
        "*209",
        "290",
        "29",
        "902",
      ]),
      tapAsk(
        "There are 8 boxes of 100 pins and 5 bags of 10 pins, and that's all. How many pins?",
        ["805", "*850", "85", "580"]
      ),
      tapAsk(
        "Careful with this one. Which number is 5 ones, no tens and 7 hundreds?",
        ["507", "750", "75", "*705"]
      ),
    ],
  },
  {
    id: "place-value-4-001",
    skill: "place-value",
    level: 4,
    say: "A snail says 398 is more than 402, because it has such a big 9 and a big 8. What did the snail get wrong?",
    otherWay:
      "One jar has 398 beans, and another one has 402. A snail picks 398, because it can see a 9. What would you tell the snail?",
    expected: {
      kind: "open",
      accept: [
        "402 is more",
        "402 is bigger",
        "it's 402",
        "402 has more hundreds",
        "402 has 4 hundreds",
        "it has 4 hundreds",
        "398 only has 3 hundreds",
        "398 has only 3 hundreds",
        "it only has 3 hundreds",
        "4 hundreds is more than 3 hundreds",
        "4 hundreds is more",
        "you have to look at the hundreds",
        "you have to look at the hundreds first",
        "look at the hundreds",
        "look at the hundreds first",
        "he should look at the hundreds",
        "it should look at the hundreds",
        "he didn't look at the hundreds",
        "it didn't look at the hundreds",
        "the hundreds matter most",
        "the hundreds matter more",
        "look at the first number",
        "look at the first number first",
        "you have to look at the first number",
        "the 4 is bigger than the 3",
        "4 is more than 3",
        "4 is bigger than 3",
        "398 is less",
        "398 is smaller",
      ],
      mustInclude:
        "Says that 402 is more, that it has more hundreds, or that you look at the hundreds or the first digit first.",
      commonMistakes: [
        "9 is the biggest",
        "they are the same",
        "snails can't count",
        "the 2 is small",
        "nothing",
      ],
    },
    hint: "Which digit counts for the most, the one on the left or the one on the right?",
    answer:
      "402 is more. It has 4 hundreds, and 398 has only 3. Hundreds count for much more than tens and ones.",
    lesson: {
      open: "A big digit can fool you when it sits in a small place. Let's see how much each one is really worth.",
      openAgain:
        "Here is another way. Think of big boxes that hold 100 beans, and little bags that hold 10. Even 9 little bags can't fill up a big box. So whoever has the most big boxes wins, and you don't have to look at the bags at all.",
      steps: [
        {
          ask: {
            say: "How many hundreds are there in 398?",
            expected: { kind: "number", value: 3 },
          },
          hint: "The hundreds place is the first one on the left.",
          answer: "It has 3 hundreds.",
        },
        {
          ask: {
            say: "And how many hundreds are there in 402?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Look at the first digit on the left.",
          answer: "It has 4 hundreds. That's one whole hundred more.",
        },
        {
          ask: {
            say: "Count on from 398, to 399. What number comes next?",
            expected: { kind: "number", value: 400 },
          },
          hint: "The ones are full, and the tens are full, too. So you get a new hundred!",
          answer:
            "It is 400. You have to go past 398 to get to 402, so 402 is more.",
        },
      ],
    },
    checks: [
      {
        say: "A crab says 199 is more than 210, because it has two 9s. What did the crab get wrong?",
        expected: {
          kind: "open",
          accept: [
            "210 is more",
            "210 is bigger",
            "it's 210",
            "210 has more hundreds",
            "210 has 2 hundreds",
            "it has 2 hundreds",
            "199 only has 1 hundred",
            "199 has only 1 hundred",
            "it only has 1 hundred",
            "2 hundreds is more than 1 hundred",
            "2 hundreds is more",
            "you have to look at the hundreds",
            "you have to look at the hundreds first",
            "look at the hundreds",
            "look at the hundreds first",
            "he should look at the hundreds",
            "he didn't look at the hundreds",
            "look at the first number",
            "2 is more than 1",
            "2 is bigger than 1",
            "199 is less",
            "199 is smaller",
          ],
          mustInclude:
            "Says that 210 is more, that it has more hundreds, or that you look at the hundreds first.",
          commonMistakes: [
            "9 is the biggest",
            "they are the same",
            "crabs can't count",
            "nothing",
          ],
        },
      },
      {
        say: "A frog says 87 is more than 104, because 8 and 7 are big digits. What did the frog get wrong?",
        expected: {
          kind: "open",
          accept: [
            "104 is more",
            "104 is bigger",
            "it's 104",
            "104 has a hundred",
            "104 has 1 hundred",
            "it has a hundred",
            "104 is over a hundred",
            "104 is more than 100",
            "104 is more than a hundred",
            "87 is less than 100",
            "87 is less than a hundred",
            "87 has no hundreds",
            "87 doesn't have a hundred",
            "87 doesn't have any hundreds",
            "87 isn't even 100",
            "87 is less",
            "87 is smaller",
            "you have to look at the hundreds",
            "look at the hundreds",
            "look at the hundreds first",
            "he didn't look at the hundreds",
            "104 has three numbers",
            "104 has 3 digits",
          ],
          mustInclude:
            "Says that 104 is more, that it has a hundred and 87 has none, or that you look at the hundreds first.",
          commonMistakes: [
            "8 is the biggest",
            "they are the same",
            "frogs can't count",
            "nothing",
          ],
        },
      },
    ],
    samples: {
      right: [
        "402 is more cause it has 4 hundreds",
        "you gotta look at the hundreds",
        "398 only has three hundreds",
        "um the the first number is a four and that one's a three so the four one is bigger",
      ],
      wrong: ["the 9 is the biggest", "398 is more", "he should count to 9"],
    },
  },
];

const GROUPS: Question[] = [
  {
    id: "multiply-divide-3-001",
    skill: "multiply-divide",
    level: 3,
    say: "4 robots are looking at you, and each one has 3 eyes. How many eyes is that?",
    otherWay:
      "A robot has 3 eyes. There are 4 robots just like that. If you count every eye, how many do you get?",
    picture: { kind: "array", rows: 4, columns: 3 },
    expected: { kind: "number", value: 12 },
    sum: "3+3+3+3",
    hint: "Each row in the picture is one robot. Count the first row, and add on one row at a time.",
    answer: "12 eyes. 3 and 3 and 3 and 3 is 12.",
    lesson: {
      open: "That's a lot of eyes looking at us. Let's bring the robots in one at a time.",
      openAgain:
        "Here is another way. Jump along a number line. Start at zero. Every robot is one jump, and every jump is as long as the number of eyes. Where are you when all the robots have jumped?",
      steps: [
        {
          ask: {
            say: "First, 2 robots roll in, with 3 eyes each. How many eyes?",
            picture: { kind: "array", rows: 2, columns: 3 },
            expected: { kind: "number", value: 6 },
          },
          hint: "What is 3 and 3?",
          answer: "6 eyes. 3 and 3 is 6.",
        },
        {
          ask: {
            say: "Here comes one more robot. What is 6 eyes and 3 more?",
            picture: { kind: "array", rows: 3, columns: 3 },
            expected: { kind: "number", value: 9 },
          },
          hint: "Start at 6, and count on three times.",
          answer: "9 eyes. That's 3 robots now.",
        },
        {
          ask: {
            say: "And here is the last one. What is 9 eyes and 3 more?",
            picture: { kind: "array", rows: 4, columns: 3 },
            expected: { kind: "number", value: 12 },
          },
          hint: "Go from 9 to 10 first. Then add what is left of the 3.",
          answer:
            "12 eyes. Every robot brought the same number, so you added 3 again and again.",
        },
      ],
    },
    checks: [
      {
        say: "5 bugs go for a bike ride. Each bike has 2 wheels, and every bug has its own bike. How many wheels is that?",
        picture: { kind: "array", rows: 5, columns: 2 },
        expected: { kind: "number", value: 10 },
      },
      {
        say: "3 boats sail off, and there are 5 cats in each boat. How many cats is that?",
        picture: { kind: "array", rows: 3, columns: 5 },
        expected: { kind: "number", value: 15 },
      },
    ],
    samples: {
      right: [
        "twelve",
        "12",
        "12 eyes",
        "okay three six nine um twelve it's twelve",
      ],
      wrong: ["seven", "four", "nine"],
    },
  },
  {
    id: "multiply-divide-4-001",
    skill: "multiply-divide",
    level: 4,
    ...tapAsk("Which of these goes with 5 and 5 and 5?", [
      "5 frogs and 3 more frogs",
      "*3 ponds with 5 frogs each",
      "5 frogs, and 3 hop off",
      "5 ponds with 5 frogs each",
    ]),
    otherWay:
      "I'm adding 5 and 5 and 5 to count some frogs. Which frogs am I counting?",
    hint: "How many times did you add a 5? And what could each 5 be?",
    answer:
      "3 ponds with 5 frogs each. There is one 5 for every pond, and it makes 15 frogs.",
    lesson: {
      open: "Every sum has a little story hiding in it. Let's match some up.",
      openAgain:
        "Here is another way. Draw a ring for every number you add. Put that many dots in it. Now look at your picture. How many rings are there? And how many dots are in each ring?",
      steps: [
        {
          ask: tapAsk(
            "Each row in the picture is a boat full of ducks. Which sum goes with it?",
            ["4 and 3", "*4 and 4 and 4", "3 and 3 and 4"],
            { picture: { kind: "array", rows: 3, columns: 4 } }
          ),
          hint: "Say one number for each boat. How many ducks are in it?",
          answer: "4 and 4 and 4. That's one 4 for each boat.",
        },
        {
          ask: tapAsk(
            "2 nests have 6 eggs each. Which sum tells you how many eggs there are?",
            ["6 and 2", "2 and 2", "*6 and 6"]
          ),
          hint: "Look into one nest and say what you see. Then look into the next one.",
          answer:
            "6 and 6. You add the eggs, and you do it once for each nest.",
        },
        {
          ask: tapAsk(
            "A robot added 2 and 2 and 2 and 2. What was it counting?",
            [
              "*the wheels on 4 bikes",
              "the wheels on 2 bikes",
              "2 wheels and 4 bikes",
            ]
          ),
          hint: "How many twos did it add? There is one for each bike.",
          answer:
            "The wheels on 4 bikes. Each bike has 2 wheels, and there are 4 twos.",
        },
      ],
    },
    prove: tapAsk("Which of these goes with 4 and 4?", [
      "4 cats and 2 more cats",
      "4 boxes with 4 cats each",
      "4 cats, and 2 run off",
      "*2 boxes with 4 cats each",
    ]),
    checks: [
      tapAsk("Which of these goes with 10 and 10 and 10 and 10?", [
        "*4 bags with 10 nuts each",
        "10 nuts and 4 more nuts",
        "10 bags with 10 nuts each",
        "10 nuts, and 4 roll off",
      ]),
      tapAsk("Which of these goes with 2 and 2 and 2?", [
        "2 birds and 3 more birds",
        "2 birds, and 3 fly in",
        "*3 nests with 2 birds each",
        "2 nests with 2 birds each",
      ]),
      tapAsk("Which of these goes with 7 and 7 and 7?", [
        "7 jets and 3 more jets",
        "*3 ships with 7 jets each",
        "7 ships with 7 jets each",
        "7 jets, and 3 take off",
      ]),
    ],
  },
  {
    id: "word-problems-3-001",
    skill: "word-problems",
    level: 3,
    say: "Some birds were on a ship. 9 of them flew off, and now 6 are left. How many birds were there at the start?",
    otherWay:
      "9 birds left the ship, and 6 birds stayed. How many birds were on it before anybody left?",
    picture: { kind: "numberLine", from: 0, to: 20, marks: [6, 9] },
    expected: { kind: "number", value: 15 },
    sum: "9+6",
    hint: "Bring them all back in your head. Put the ones that flew off next to the ones that stayed.",
    answer: "15 birds. 9 flew off and 6 stayed, and that makes 15.",
    lesson: {
      open: "This story starts with a mystery number. So let's run it backward, like a silly movie.",
      openAgain:
        "Here is another way. Draw a big ring for all the birds at the start. Put the ones that left on one side of it, and the ones that stayed on the other. Every bird is on one side or the other, so the two sides make the whole ring.",
      steps: [
        {
          ask: {
            say: "2 frogs jump off a log, and 3 frogs stay on it. How many frogs were there before?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Let the frogs jump back on, and count them all.",
          answer: "5 frogs. The 2 that jumped and the 3 that stayed make 5.",
        },
        {
          ask: {
            say: "8 ducks swim off, and 2 ducks stay. How many ducks were there before?",
            expected: { kind: "number", value: 10 },
          },
          hint: "Did the story start with more ducks than there are now, or fewer?",
          answer:
            "10 ducks. There were more at the start, so you put them back together.",
        },
        {
          ask: {
            say: "Now back to the ship. 9 flew off, and 6 stayed. What is 9 and 6?",
            expected: { kind: "number", value: 15 },
          },
          hint: "Move 1 from the 6 to the 9, to make 10. What is left of the 6?",
          answer: "It is 15. That's how many birds there were at the start.",
        },
      ],
    },
    checks: [
      {
        say: "Some cookies were in a jar. A robot ate 8 of them, and now there are 5. How many cookies were there at the start?",
        picture: { kind: "numberLine", from: 0, to: 20, marks: [5, 8] },
        expected: { kind: "number", value: 13 },
      },
      {
        say: "A pilot had some stickers. She gave 10 of them away, and she has 14 left. How many did she have before that?",
        picture: { kind: "numberLine", from: 0, to: 30, marks: [10, 14] },
        expected: { kind: "number", value: 24 },
      },
    ],
    samples: {
      right: [
        "fifteen",
        "15",
        "15 birds",
        "um nine went and six stayed so so you put them back and it's fifteen",
      ],
      wrong: ["three", "nine", "six"],
    },
  },
  {
    id: "word-problems-4-001",
    skill: "word-problems",
    level: 4,
    say: "A robot snake is 45 inches long. Its friend is 20 inches shorter. They lie down nose to tail. How long are they together?",
    otherWay:
      "One robot snake is 45 inches long. The other one is 20 inches less than that. If they make one long line, how many inches is it?",
    expected: { kind: "number", value: 70 },
    sum: "45+(45-20)",
    hint: "There are two jobs here. First find out how long the friend is. Then put them together.",
    answer: "70 inches. The friend is 25 inches long, and 45 and 25 is 70.",
    lesson: {
      open: "There's a number missing in the middle of this story. So let's go and find that one first.",
      openAgain:
        "Here is another way. Draw a long line for the first snake, and a shorter line for its friend. Write a number next to each line. If you don't know one of the numbers yet, that's your first job.",
      steps: [
        {
          ask: {
            say: "The first snake is 45 inches long. Its friend is 20 inches shorter. How long is the friend?",
            picture: { kind: "numberLine", from: 0, to: 50, marks: [45] },
            expected: { kind: "number", value: 25 },
          },
          hint: "Shorter means take away. Take 2 tens away from 45.",
          answer: "The friend is 25 inches long.",
        },
        {
          ask: {
            say: "Now put 45 and 25 together. Start with the tens. What is 40 and 20?",
            expected: { kind: "number", value: 60 },
          },
          hint: "That is 4 tens and 2 tens.",
          answer: "It is 60, and we still have the ones to add.",
        },
        {
          ask: {
            say: "There is a 5 left from each snake. What is 60 and 5 and 5?",
            expected: { kind: "number", value: 70 },
          },
          hint: "Put the two fives together first. They make a ten.",
          answer: "It is 70. So the two snakes are 70 inches long together.",
        },
      ],
    },
    checks: [
      {
        say: "A train has 2 cars. The front car has 20 seats, and the back car has 5 more seats than that. How many seats are there on the train?",
        expected: { kind: "number", value: 45 },
      },
      {
        say: "A tower is 60 blocks high. The wind blows 20 blocks off. Then a robot puts 8 blocks back on. How many blocks high is it now?",
        expected: { kind: "number", value: 48 },
      },
    ],
    samples: {
      right: [
        "seventy",
        "70",
        "70 inches",
        "so the other one is twenty five and um forty five and twenty five is seventy",
      ],
      wrong: ["sixty five", "twenty five", "a hundred and ten"],
    },
  },
];

const MEASURES: Question[] = [
  {
    id: "time-money-3-001",
    skill: "time-money",
    level: 3,
    ...tapAsk(
      "You have 2 dimes and a nickel. Which of these is worth just as much?",
      ["*a quarter", "3 dimes", "3 nickels", "a dime"]
    ),
    otherWay:
      "You want to trade 2 dimes and a nickel for something that is worth the same. What do you take?",
    hint: "A dime is 10 cents, and a nickel is 5 cents. How many cents do you have?",
    answer:
      "A quarter. 2 dimes are 20 cents, and the nickel makes 25. A quarter is 25 cents, too.",
    lesson: {
      open: "Coins can trade places, as long as the cents come out the same. Let's count some.",
      openAgain:
        "Here is another way. Turn every coin into pennies in your head. A nickel is a little pile of pennies, a dime is a bigger pile, and a quarter is a big one. Now put the piles together, and see which side has more.",
      steps: [
        {
          ask: tapAsk("How much are 3 dimes worth?", [
            "3 cents",
            "15 cents",
            "*30 cents",
          ]),
          hint: "Count by tens, one ten for each dime.",
          answer: "30 cents. You count 10, 20, 30.",
        },
        {
          ask: tapAsk("You have a dime and a nickel. How much is that?", [
            "*15 cents",
            "20 cents",
            "2 cents",
          ]),
          hint: "Start with the dime. Then add on the nickel.",
          answer: "15 cents. That's 10 and 5 more.",
        },
        {
          ask: tapAsk("Which of these is worth 20 cents?", [
            "a nickel",
            "*2 dimes",
            "2 nickels",
          ]),
          hint: "Say how many cents each one is, before you pick.",
          answer: "2 dimes. 2 nickels only make 10 cents.",
        },
      ],
    },
    prove: tapAsk("Which of these is worth just as much as 4 nickels?", [
      "4 pennies",
      "*2 dimes",
      "a quarter",
      "4 dimes",
    ]),
    checks: [
      tapAsk("Which of these is worth just as much as a dime?", [
        "10 nickels",
        "a quarter",
        "*2 nickels",
        "5 pennies",
      ]),
      tapAsk("Which of these is worth just as much as 2 quarters?", [
        "2 dimes",
        "5 nickels",
        "10 pennies",
        "*5 dimes",
      ]),
      tapAsk("Which of these is worth just as much as 3 nickels?", [
        "3 pennies",
        "*15 pennies",
        "2 dimes",
        "a dime",
      ]),
    ],
  },
  {
    id: "time-money-3-002",
    skill: "time-money",
    level: 3,
    say: "A frog wants to buy a hat, and here are his coins. How many cents does he have?",
    otherWay: "Add up all the coins in the picture. How many cents is that?",
    picture: { kind: "coins", coins: ["dime", "quarter", "penny"] },
    expected: { kind: "number", value: 36 },
    sum: "25+10+1",
    hint: "Find the coin that is worth the most, and start with that one. Then count on.",
    answer:
      "36 cents. The quarter is 25, the dime makes 35, and the penny makes 36.",
    lesson: {
      open: "Coins are a bit sneaky, because the biggest number wins, not the biggest pile. Let's take them one at a time.",
      openAgain:
        "Here is another way. Put your coins in a line, and the one that is worth the most goes first. Touch them one by one. Each time, say how many cents you have so far. The last thing you say is your answer.",
      steps: [
        {
          ask: {
            say: "This coin is a quarter. How many cents is it worth?",
            picture: { kind: "coins", coins: ["quarter"] },
            expected: { kind: "number", value: 25 },
          },
          hint: "It's worth 2 dimes and a nickel.",
          answer: "A quarter is worth 25 cents.",
        },
        {
          ask: {
            say: "Now there is a quarter and a dime. How many cents is that?",
            picture: { kind: "coins", coins: ["quarter", "dime"] },
            expected: { kind: "number", value: 35 },
          },
          hint: "Start at 25, and go up by one ten.",
          answer: "35 cents. 25 and 10 more is 35.",
        },
        {
          ask: {
            say: "Now there is a quarter, a dime and 2 pennies. How many cents is that?",
            picture: {
              kind: "coins",
              coins: ["quarter", "dime", "penny", "penny"],
            },
            expected: { kind: "number", value: 37 },
          },
          hint: "Start at 35, and count on 1 for each penny.",
          answer:
            "37 cents. You count the big ones first, and the pennies come last.",
        },
      ],
    },
    checks: [
      {
        say: "A mouse is saving up for some cheese. How many cents does she have?",
        picture: { kind: "coins", coins: ["penny", "quarter", "nickel"] },
        expected: { kind: "number", value: 31 },
      },
      {
        say: "A robot found these coins in its pocket. How many cents is that?",
        picture: { kind: "coins", coins: ["quarter", "dime", "quarter"] },
        expected: { kind: "number", value: 60 },
      },
    ],
    samples: {
      right: [
        "thirty six",
        "36",
        "36 cents",
        "okay twenty five thirty five um thirty six",
      ],
      wrong: ["three", "three coins", "twenty six"],
    },
  },
  {
    id: "time-money-4-001",
    skill: "time-money",
    level: 4,
    say: "The rocket takes off at the time on this clock. What time is that?",
    otherWay: "Look at both hands of this clock. What time does it say?",
    picture: { kind: "clock", hour: 9, minute: 40 },
    expected: {
      kind: "phrase",
      accept: [
        "9:40",
        "940",
        "nine forty",
        "9 forty",
        "it's 9:40",
        "it's nine forty",
        "20 minutes to 10",
        "twenty minutes to ten",
        "40 minutes past 9",
        "forty minutes past nine",
        "forty minutes after nine",
      ],
      mustInclude:
        "Says 9:40, in any way, such as twenty to ten. The hour must be 9.",
      commonMistakes: ["10:40", "9:08", "8:50", "ten forty", "nine eight"],
    },
    hint: "The short hand hasn't got to the 10 yet. For the long hand, count by fives, starting at the 1.",
    answer:
      "It is nine forty. The short hand hasn't got to the 10, so the hour is still 9. The long hand is on the 8, and that's 40 minutes.",
    lesson: {
      open: "The hands of a clock each tell you something different. So let's ask them one at a time.",
      openAgain:
        "Here is another way. Find the short hand, and ask which number it just left. That is your hour, even if the next number is very close. Then start at the top and go around by fives, until you meet the long hand.",
      steps: [
        {
          ask: {
            say: "Look at the short hand. Which number did it already go past?",
            picture: { kind: "clock", hour: 9, minute: 40 },
            expected: { kind: "number", value: 9 },
          },
          hint: "The hands go around the way the numbers count up. Which number comes just before the hand?",
          answer:
            "It went past the 9. It's close to the 10, but it isn't there yet.",
        },
        {
          ask: {
            say: "The long hand points to the 8. Start at the 1, and count by fives. How many minutes is that?",
            picture: { kind: "clock", hour: 9, minute: 40 },
            expected: { kind: "number", value: 40 },
          },
          hint: "Say 5, 10, 15, and touch a number each time. Stop when you touch the 8.",
          answer: "It is 40 minutes.",
        },
        {
          ask: {
            say: "Here is another clock. The short hand is nearly at the 6, and the long hand is on the 10. What time is it?",
            picture: { kind: "clock", hour: 5, minute: 50 },
            expected: {
              kind: "phrase",
              accept: [
                "5:50",
                "550",
                "five fifty",
                "5 fifty",
                "it's 5:50",
                "it's five fifty",
                "10 minutes to 6",
                "ten minutes to six",
                "50 minutes past 5",
                "fifty minutes past five",
              ],
              mustInclude: "Says 5:50, in any way, such as ten to six.",
              commonMistakes: ["6:50", "5:10", "six fifty", "five ten"],
            },
          },
          hint: "Nearly at the 6 means it isn't 6 yet. And how many fives is it to the 10?",
          answer:
            "It is five fifty. The hour stays the same until the short hand gets to the next number.",
        },
      ],
    },
    checks: [
      {
        say: "The ship sails at the time on this clock. What time is that?",
        picture: { kind: "clock", hour: 3, minute: 20 },
        expected: {
          kind: "phrase",
          accept: [
            "3:20",
            "320",
            "three twenty",
            "3 twenty",
            "it's 3:20",
            "it's three twenty",
            "20 minutes past 3",
            "twenty minutes past three",
            "twenty minutes after three",
          ],
          mustInclude: "Says 3:20, in any way, such as twenty past three.",
          commonMistakes: ["4:20", "3:04", "three four", "4:15"],
        },
      },
      {
        say: "The pancake robot starts at the time on this clock. What time is that?",
        picture: { kind: "clock", hour: 7, minute: 55 },
        expected: {
          kind: "phrase",
          accept: [
            "7:55",
            "755",
            "seven fifty five",
            "7 fifty five",
            "it's 7:55",
            "it's seven fifty five",
            "5 minutes to 8",
            "five minutes to eight",
            "55 minutes past 7",
          ],
          mustInclude: "Says 7:55, in any way, such as five to eight.",
          commonMistakes: ["8:55", "8 o'clock", "7:11", "eight fifty five"],
        },
      },
    ],
    samples: {
      right: [
        "nine forty",
        "9:40",
        "twenty minutes to ten",
        "um the little one is almost at ten but but not yet so nine and the big one is forty so nine forty",
      ],
      wrong: ["ten forty", "nine eight", "eight fifty"],
    },
  },
  {
    id: "fractions-3-001",
    skill: "fractions",
    level: 3,
    ...tapAsk(
      "A robot cuts a sandwich into 2 parts. When can you call them halves?",
      [
        "when one is bigger",
        "when both are small",
        "*when they are equal",
        "any time there are 2",
      ]
    ),
    otherWay:
      "Cut a pie into 2 parts, and you don't always get halves. What has to be true?",
    hint: "You get one part and a friend gets the other. When would you both say that it's fair?",
    answer: "When they are equal. Halves are 2 parts of the same size.",
    lesson: {
      open: "Anybody can cut something up. Cutting it fairly is the hard part! Let's look at some pieces.",
      openAgain:
        "Here is another way. Put one piece on top of the other. Does something stick out? Then they are only pieces. If nothing sticks out at all, they get a special name. The name tells you how many pieces of that size make the whole thing.",
      steps: [
        {
          ask: tapPicture("Which bar has one half of it colored?", [
            ["*one half", { kind: "fractionBar", parts: 2, shaded: 1 }],
            ["one third", { kind: "fractionBar", parts: 3, shaded: 1 }],
            ["one fourth", { kind: "fractionBar", parts: 4, shaded: 1 }],
          ]),
          hint: "Is there just as much with color as there is with no color?",
          answer: "It's the bar with 2 equal parts, and 1 of them is colored.",
        },
        {
          ask: tapAsk(
            "A pizza is cut into one huge piece and one tiny piece. Are those halves?",
            [
              "Yes, there are 2 pieces.",
              "*No, they aren't equal.",
              "No, a pizza is round.",
            ]
          ),
          hint: "Would you be just as happy with either piece?",
          answer:
            "No, they aren't equal. There are 2 pieces, but halves have to be the same size.",
        },
        {
          ask: tapAsk(
            "A pie is cut into 3 equal pieces. What do we call one of them?",
            ["a half", "a fourth", "*a third"]
          ),
          hint: "It sounds a bit like the number of pieces.",
          answer: "A third. It takes 3 of them to make the whole pie.",
        },
      ],
    },
    prove: tapAsk(
      "A crab cuts a cookie into 4 parts. When can you call them fourths?",
      [
        "when they are round",
        "when there are 4 of them",
        "when they are tiny",
        "*when they are the same",
      ]
    ),
    checks: [
      tapAsk(
        "A ribbon is cut into 3 pieces, one long and two short. Are they thirds?",
        [
          "Yes, because there are 3.",
          "*No, they are not equal.",
          "Yes, all ribbons are.",
          "No, there are too many.",
        ]
      ),
      tapAsk(
        "A cake is cut into 4 equal pieces, and a mouse takes one. How much of the cake is that?",
        ["one half", "one third", "*one fourth", "one fifth"]
      ),
      tapAsk(
        "A log is cut into 2 equal pieces. How much of the log is each piece?",
        ["*one half", "one third", "one fourth", "one sixth"]
      ),
    ],
  },
  {
    id: "fractions-4-001",
    skill: "fractions",
    level: 4,
    say: "2 ants share a cracker fairly. 4 beetles share one that is just as big. Why does each ant get a bigger piece?",
    otherWay:
      "One cracker is cut into halves, and one just like it is cut into fourths. Why are the halves bigger?",
    expected: {
      kind: "open",
      accept: [
        "there are only 2 ants",
        "there's only 2 ants",
        "there are only 2",
        "there's only 2",
        "there are less ants",
        "there's less ants",
        "there are fewer ants",
        "there are more beetles",
        "there's more beetles",
        "there are 4 beetles",
        "there's 4 beetles",
        "4 is more than 2",
        "2 is less than 4",
        "only 2 have to share",
        "less bugs are sharing",
        "fewer pieces",
        "less pieces",
        "there are fewer pieces",
        "there are less pieces",
        "it's cut into fewer pieces",
        "it's cut into less pieces",
        "it's only cut into 2",
        "it's only cut into 2 pieces",
        "it's cut in half",
        "they get half",
        "they get a half",
        "the ants get half",
        "the ants get a half",
        "a half is bigger than a fourth",
        "half is bigger than a fourth",
        "a half is more than a fourth",
        "the beetles have to share with more",
        "the beetles have to cut it more",
        "it has less cuts",
        "it has fewer cuts",
      ],
      mustInclude:
        "Says that there are fewer ants, or more beetles, that it is cut into fewer pieces, or that a half is bigger than a fourth.",
      commonMistakes: [
        "ants are bigger",
        "ants are hungrier",
        "they have a bigger cracker",
        "the ants were first",
        "2 is more than 4",
      ],
    },
    hint: "Cut the crackers in your head. Which one do you have to cut more times?",
    answer:
      "The ants cut theirs into just 2 pieces, and the beetles need 4. When there are fewer pieces, each piece is bigger.",
    lesson: {
      open: "The crackers are the same, so it must have something to do with the cutting. Let's get a tiny knife.",
      openAgain:
        "Here is another way. Break a cookie with one friend. Now take a cookie just like it, and share it with your whole soccer team. The cookie didn't change. So what happened to your piece?",
      steps: [
        {
          ask: {
            say: "One cracker is shared by 2 ants, and it's fair. The colored part is for one ant. How much of the cracker is that?",
            picture: { kind: "fractionBar", parts: 2, shaded: 1 },
            expected: {
              kind: "phrase",
              accept: [
                "1/2",
                "one half",
                "a half",
                "half",
                "half of the cracker",
                "one half of the cracker",
              ],
              mustInclude: "Says a half.",
              commonMistakes: ["a fourth", "one third", "two halves"],
            },
          },
          hint: "They cut it right down the middle.",
          answer: "It is a half.",
        },
        {
          ask: {
            say: "This is the other cracker. How many beetles can have a piece of it?",
            picture: { kind: "fractionBar", parts: 4, shaded: 1 },
            expected: { kind: "number", value: 4 },
          },
          hint: "Count all the parts, with color and with no color.",
          answer: "4 beetles. So each beetle gets a fourth.",
        },
        {
          ask: tapAsk(
            "Now 10 bugs share a cracker like that. How big is each piece?",
            [
              "bigger than a half",
              "*smaller than a fourth",
              "just as big as a fourth",
            ]
          ),
          hint: "It's the same cracker, with lots more cuts.",
          answer:
            "Smaller than a fourth. The more bugs there are, the smaller the pieces get.",
        },
      ],
    },
    checks: [
      {
        say: "3 frogs share a pizza fairly. 2 snails share one that is just as big. Why does each snail get more?",
        expected: {
          kind: "open",
          accept: [
            "there are only 2 snails",
            "there's only 2 snails",
            "there are only 2",
            "there's only 2",
            "there are less snails",
            "there's less snails",
            "there are fewer snails",
            "there are more frogs",
            "there's more frogs",
            "there are 3 frogs",
            "there's 3 frogs",
            "3 is more than 2",
            "2 is less than 3",
            "only 2 have to share",
            "fewer pieces",
            "less pieces",
            "there are fewer pieces",
            "there are less pieces",
            "it's cut into fewer pieces",
            "it's cut into less pieces",
            "it's only cut into 2",
            "they get half",
            "they get a half",
            "the snails get half",
            "the snails get a half",
            "a half is bigger than a third",
            "half is bigger than a third",
            "a half is more than a third",
          ],
          mustInclude:
            "Says that there are fewer snails, or more frogs, that it is cut into fewer pieces, or that a half is bigger than a third.",
          commonMistakes: [
            "snails are bigger",
            "snails eat slowly",
            "it's a bigger pizza",
            "2 is more than 3",
          ],
        },
      },
      {
        say: "One rope is cut into thirds. Another rope, just as long, is cut into fourths. Why are the thirds longer?",
        expected: {
          kind: "open",
          accept: [
            "fewer pieces",
            "less pieces",
            "there are fewer pieces",
            "there are less pieces",
            "there's less pieces",
            "it's cut into fewer pieces",
            "it's cut into less pieces",
            "it's only cut into 3",
            "it's only cut into 3 pieces",
            "there are only 3",
            "there's only 3",
            "there are only 3 pieces",
            "3 is less than 4",
            "4 is more than 3",
            "it has fewer cuts",
            "it has less cuts",
            "it was cut less",
            "the other one has more pieces",
            "the other one is cut more",
            "there are more fourths",
            "fourths are smaller",
            "a fourth is smaller",
            "a fourth is smaller than a third",
          ],
          mustInclude:
            "Says there are only 3 pieces, or fewer pieces or cuts, or that fourths are more pieces and so smaller.",
          commonMistakes: [
            "it's a longer rope",
            "3 is more than 4",
            "thirds come first",
          ],
        },
      },
    ],
    samples: {
      right: [
        "there's only two ants",
        "cause there's more beetles so they get less",
        "a half is bigger than a fourth",
        "um you only cut it one time for the ants so so the pieces are bigger",
      ],
      wrong: [
        "ants are bigger",
        "because they were first",
        "beetles don't like crackers",
      ],
    },
  },
];

export const GRADE_2_MATH: Question[] = [...NUMBERS, ...GROUPS, ...MEASURES];

export const GRADE_2_MATH_PAGES: Record<string, Page> = {
  "add-subtract-3-001": {
    about: "38 and 7 more",
    page: "38 and 7 is 45. Stop at 40 on the way.",
    doodle: "crab",
  },
  "add-subtract-4-001": {
    about: "how to spot an answer that can't be right",
    page: "52 take away 18 has to be less than 42.",
    doodle: "robot",
  },
  "place-value-3-001": {
    about: "what a zero does in a big number",
    page: "The zero in 407 tells you there are no tens.",
    doodle: "blocks",
  },
  "place-value-4-001": {
    about: "why 402 is more than 398",
    page: "402 is more than 398, because it has more hundreds.",
    doodle: "blocks",
  },
  "multiply-divide-3-001": {
    about: "how many eyes 4 robots have",
    page: "4 robots with 3 eyes each have 12 eyes.",
    doodle: "robot",
  },
  "multiply-divide-4-001": {
    about: "what 5 and 5 and 5 can count",
    page: "5 and 5 and 5 is 3 groups of 5.",
    doodle: "rows",
  },
  "word-problems-3-001": {
    about: "finding out how a story started",
    page: "The birds that left and the birds that stayed make them all.",
    doodle: "boat",
  },
  "word-problems-4-001": {
    about: "how long two robot snakes are",
    page: "Find the missing number first, and then do the rest.",
    doodle: "robot",
  },
  "time-money-3-001": {
    about: "what you can trade for a quarter",
    page: "2 dimes and a nickel are worth as much as a quarter.",
    doodle: "star",
  },
  "time-money-3-002": {
    about: "how to add up coins",
    page: "A quarter, a dime and a penny make 36 cents.",
    doodle: "star",
  },
  "time-money-4-001": {
    about: "reading nine forty on a clock",
    page: "When the long hand is on the 8, it's 40 minutes.",
    doodle: "clock",
  },
  "fractions-3-001": {
    about: "when 2 parts are halves",
    page: "Halves are 2 parts of the same size.",
    doodle: "pie",
  },
  "fractions-4-001": {
    about: "why a half is bigger than a fourth",
    page: "The more pieces you cut, the smaller each piece is.",
    doodle: "ant",
  },
};

export const GRADE_2_MATH_MUDDLES: Muddle[] = [
  {
    questionId: "add-subtract-3-001",
    claim:
      "I had 29 shells, and I found 4 more. I counted 29, 30, 31, 32. So now I have 32 shells.",
    isRight: false,
    then: {
      say: "How many shells do I have?",
      expected: { kind: "number", value: 33 },
    },
    oh: "Oh! 33. I counted the 29 as one of the new ones.",
    look: "29 and 4 more is 33.",
  },
  {
    questionId: "add-subtract-4-001",
    claim:
      "I wanted to know 40 take away 19. 19 is nearly 20, and 40 take away 20 is 20. I took away one too many, so I put it back, and I got 21.",
    isRight: true,
    then: {
      say: "What is 40 take away 19?",
      expected: { kind: "number", value: 21 },
    },
    oh: "Oh, good! 21. We got the same.",
    look: "40 take away 19 is 21.",
  },
  {
    questionId: "place-value-3-001",
    claim:
      "I had to write the number two hundred and five. So I wrote a 2 and two zeros, and then I put a 5 on the end.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "too many zeros",
          "you wrote too many zeros",
          "there are too many zeros",
          "there's too many zeros",
          "you only need one zero",
          "it only has one zero",
          "it only needs one zero",
          "one zero",
          "just one zero",
          "it's 2 0 5",
          "it's two zero five",
          "it's two oh five",
          "that's two thousand and five",
          "that's two thousand five",
          "that's 2005",
          "it's too big",
          "that's too big",
          "it should be three numbers",
          "it should have 3 numbers",
          "it should have 3 digits",
          "the 5 goes in the ones place",
          "the 5 goes in the last place",
        ],
        mustInclude:
          "Says there is one zero too many, that he wrote two thousand and five, that it should have three digits, or how to write it.",
        commonMistakes: ["you need more zeros", "it's 25", "the 5 goes first"],
      },
    },
    oh: "Oh! One zero is enough. I wrote two thousand and five.",
    look: "Two hundred and five has three digits. 2, 0, 5.",
  },
  {
    questionId: "place-value-4-001",
    claim:
      "I looked at 350 and 530. They have the same digits, but 530 has 5 hundreds, and 350 has only 3. So I say 530 is more.",
    isRight: true,
    then: {
      say: "Which number is more?",
      expected: { kind: "number", value: 530 },
    },
    oh: "Oh, good! 530. We think the same.",
    look: "530 is more than 350, because it has more hundreds.",
  },
  {
    questionId: "multiply-divide-4-001",
    claim:
      "I have 4 bags, and there are 5 nuts in each bag. I did 4 and 4 and 4 and 4, so I have 16 nuts.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 20",
          "20",
          "twenty",
          "you have 20",
          "there are 20",
          "you should add 5s",
          "you should add fives",
          "you have to add fives",
          "you added fours",
          "you added 4s",
          "you added the bags",
          "you counted the bags",
          "it's 5 and 5 and 5 and 5",
          "it's 5 in each bag",
          "there's 5 in each bag",
          "there are 5 in each bag",
          "there are 5 nuts in each bag",
          "each bag has 5",
          "each bag has 5 nuts",
          "it's 4 fives",
        ],
        mustInclude:
          "Says he should add fives, that each bag has 5, or just that it is 20.",
        commonMistakes: ["it's 9", "it's 45", "you have too many bags"],
      },
    },
    oh: "Oh! It's 20. There are 5 nuts in a bag, so I should add fives.",
    look: "4 bags with 5 nuts each is 20 nuts.",
  },
  {
    questionId: "word-problems-3-001",
    claim:
      "Some bees were in a hive. 5 flew out, and 8 stayed in. They flew out, so I took away, and I got 3 bees at the start.",
    isRight: false,
    then: {
      say: "How many bees were there at the start?",
      expected: { kind: "number", value: 13 },
    },
    oh: "Oh! 13. I have to put the 5 back in.",
    look: "The 5 bees that left and the 8 that stayed make 13.",
  },
  {
    questionId: "time-money-3-001",
    claim:
      "A crab has 5 nickels, and a frog has 3 dimes. 5 is more than 3, so the crab has more money.",
    isRight: false,
    then: {
      say: "Who has more money?",
      expected: {
        kind: "phrase",
        accept: [
          "the frog",
          "frog",
          "a frog",
          "the frog does",
          "the frog has more",
          "the frog has more money",
          "it's the frog",
          "the one with the dimes",
          "the dimes",
          "3 dimes",
        ],
        mustInclude: "Says the frog, or the one with the dimes.",
        commonMistakes: ["the crab", "they have the same", "the nickels"],
      },
    },
    oh: "Oh! The frog. I counted the coins, and not the cents.",
    look: "3 dimes are 30 cents, and 5 nickels are only 25 cents.",
  },
  {
    questionId: "time-money-4-001",
    claim:
      "The short hand is almost at the 4, and the long hand is on the 11. So I say it's 4:55.",
    isRight: false,
    then: {
      say: "What time is it?",
      picture: { kind: "clock", hour: 3, minute: 55 },
      expected: {
        kind: "phrase",
        accept: [
          "3:55",
          "355",
          "three fifty five",
          "3 fifty five",
          "it's 3:55",
          "it's three fifty five",
          "5 minutes to 4",
          "five minutes to four",
          "55 minutes past 3",
        ],
        mustInclude: "Says 3:55, in any way, such as five to four.",
        commonMistakes: ["4:55", "4 o'clock", "3:11"],
      },
    },
    oh: "Oh! It's 3:55. The short hand isn't at the 4 yet.",
    look: "Just before 4 o'clock, the hour is still 3.",
  },
  {
    questionId: "fractions-3-001",
    claim:
      "I cut a square cake from corner to corner. I got 2 triangles, and they are the same size. So each triangle is half of the cake.",
    isRight: true,
    then: {
      say: "How much of the cake is one triangle?",
      expected: {
        kind: "phrase",
        accept: [
          "1/2",
          "a half",
          "one half",
          "half",
          "it's half",
          "it's a half",
          "half of it",
          "half of the cake",
          "half the cake",
        ],
        mustInclude: "Says a half.",
        commonMistakes: ["a third", "all of it", "a fourth"],
      },
    },
    oh: "Oh, good! A half. We think the same.",
    look: "2 parts of the same size are halves, whatever shape they are.",
  },
  {
    questionId: "fractions-4-001",
    claim:
      "I was very hungry. So I asked them to cut my pizza into 8 slices and not 4. Now I have more pizza!",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's the same pizza",
          "it's still the same pizza",
          "it's the same",
          "it's the same amount",
          "it's still the same",
          "it's still one pizza",
          "it's the same size",
          "the pizza is the same size",
          "the slices are smaller",
          "the pieces are smaller",
          "they're smaller",
          "they are smaller",
          "the slices are just smaller",
          "you just get smaller slices",
          "you just get smaller pieces",
          "it's not more pizza",
          "it's not more",
          "you don't have more",
          "it's just more slices",
          "it's just more pieces",
          "cutting it doesn't make more",
        ],
        mustInclude:
          "Says that it is still the same pizza or amount, or that the slices are smaller.",
        commonMistakes: [
          "4 slices is more",
          "you should cut it into 10",
          "you can't eat 8",
        ],
      },
    },
    oh: "Oh! It's the same pizza. I only made the slices smaller.",
    look: "Cutting a pizza into more slices doesn't make more pizza.",
  },
];
