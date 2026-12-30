import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const GRADE_1_NUMBERS: Question[] = [
  {
    id: "add-subtract-1-003",
    skill: "add-subtract",
    level: 1,
    ...tapAsk("Which of these makes just as much as 3 and 3?", [
      "5 and 3",
      "3 and 2",
      "*4 and 2",
      "4 and 4",
    ]),
    otherWay:
      "Nell has 3 red beads and 3 blue beads. Which of these is the same number of beads?",
    hint: "First, work out 3 and 3. Then try the others, one at a time.",
    answer: "4 and 2. 3 and 3 make 6, and 4 and 2 make 6, too.",
    lesson: {
      open: "Different numbers can make the same amount. Let's find some of them.",
      openAgain:
        "Here is another way. Get some blocks. Make a tower for each side. Are they the same height? Then it's the same amount, even when the numbers are different.",
      steps: [
        {
          ask: tapAsk("How much is 2 and 2?", ["3", "*4", "5"]),
          hint: "Hold up 2 fingers. Then put up 2 more.",
          answer: "4. 2 and 2 make 4.",
        },
        {
          ask: tapAsk("Which of these makes 4, too?", [
            "2 and 1",
            "3 and 2",
            "*3 and 1",
          ]),
          hint: "Hold up fingers for both numbers, and count them all.",
          answer: "3 and 1. So 3 and 1 is the same as 2 and 2.",
        },
        {
          ask: tapAsk(
            "You have a pile of 5 shells and a pile of 2. You move 1 shell over from the 5. What do you have now?",
            ["*4 and 3", "5 and 3", "4 and 2"]
          ),
          hint: "The 5 got smaller. What about the 2?",
          answer: "4 and 3. A shell only changed places.",
        },
      ],
    },
    prove: tapAsk("Which of these makes just as much as 4 and 4?", [
      "*5 and 3",
      "4 and 3",
      "5 and 4",
      "3 and 3",
    ]),
    checks: [
      tapAsk("Which of these makes just as much as 5 and 2?", [
        "5 and 1",
        "3 and 3",
        "6 and 2",
        "*4 and 3",
      ]),
      tapAsk("Which of these makes just as much as 1 and 4?", [
        "4 and 2",
        "*3 and 2",
        "2 and 2",
        "1 and 3",
      ]),
      tapAsk("Which of these makes just as much as 5 and 5?", [
        "5 and 4",
        "6 and 5",
        "*6 and 4",
        "4 and 4",
      ]),
    ],
  },
  {
    id: "add-subtract-1-004",
    skill: "add-subtract",
    level: 1,
    say: "Lena has 5 beans. Some are in one hand, and the rest are in the other hand. How many could be in each hand? Tell me one way.",
    otherWay:
      "5 beans go into two hands. How many could be in each hand? You can pick any way that works.",
    expected: {
      kind: "open",
      accept: [
        "0 and 5",
        "1 and 4",
        "2 and 3",
        "3 and 2",
        "4 and 1",
        "5 and 0",
        "1 in one and 4 in the other",
        "2 in one and 3 in the other",
        "3 in one and 2 in the other",
        "4 in one and 1 in the other",
      ],
      mustInclude:
        "Names two numbers that make 5, such as 3 and 2. 5 and none is fine too.",
      commonMistakes: ["5 and 5", "3 and 3", "4 and 2", "2"],
    },
    hint: "Put up 5 fingers, and then fold some of them down. How many are up, and how many are down?",
    answer:
      "It could be 3 and 2. It could be 4 and 1, too. Both hands have to make 5 together.",
    lesson: {
      open: "You can take a number apart in more than one way. Let's try out a few.",
      openAgain:
        "Here is another way. Put the beans in a row on the table, and lay a pencil down somewhere between them. Count each side. Then move the pencil, and count each side again.",
      steps: [
        {
          ask: {
            say: "Lena has 4 beans, and 1 of them is in her left hand. How many are in her right hand?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Hold up 4 fingers, and fold down 1.",
          answer: "3. 1 and 3 make 4.",
        },
        {
          ask: {
            say: "Now she has 6 beans, and 4 of them are in one hand. How many are in the other hand?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Start at 4, and count up until you say 6.",
          answer: "2. 4 and 2 make 6.",
        },
        {
          ask: {
            say: "She still has 6 beans, but now only 1 of them is in one hand. How many are in the other hand?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Hold up 6 fingers, and fold down 1.",
          answer: "5. 1 and 5 make 6, too. So there is more than one way.",
        },
      ],
    },
    checks: [
      {
        say: "Kofi has 7 shells in two piles. How many could be in each pile? Tell me one way.",
        expected: {
          kind: "open",
          accept: [
            "0 and 7",
            "1 and 6",
            "2 and 5",
            "3 and 4",
            "4 and 3",
            "5 and 2",
            "6 and 1",
            "7 and 0",
            "1 in one and 6 in the other",
            "2 in one and 5 in the other",
            "3 in one and 4 in the other",
            "4 in one and 3 in the other",
            "5 in one and 2 in the other",
            "6 in one and 1 in the other",
          ],
          mustInclude:
            "Names two numbers that make 7, such as 5 and 2. 7 and none is fine too.",
          commonMistakes: ["7 and 7", "4 and 4", "5 and 3", "7"],
        },
      },
      {
        say: "10 birds sit on two walls. How many could be on each wall? Tell me one way.",
        expected: {
          kind: "open",
          accept: [
            "0 and 10",
            "1 and 9",
            "2 and 8",
            "3 and 7",
            "4 and 6",
            "5 and 5",
            "6 and 4",
            "7 and 3",
            "8 and 2",
            "9 and 1",
            "10 and 0",
            "1 in one and 9 in the other",
            "2 in one and 8 in the other",
            "3 in one and 7 in the other",
            "4 in one and 6 in the other",
            "5 in one and 5 in the other",
            "6 in one and 4 in the other",
            "7 in one and 3 in the other",
            "8 in one and 2 in the other",
            "9 in one and 1 in the other",
          ],
          mustInclude:
            "Names two numbers that make 10, such as 8 and 2. 10 and none is fine too.",
          commonMistakes: ["10 and 10", "6 and 6", "7 and 2", "10"],
        },
      },
    ],
    samples: {
      right: [
        "three and two",
        "4 and 1",
        "um two in this hand and three in the other one",
        "five and none",
      ],
      wrong: ["five and five", "just two", "three and three"],
    },
  },
  {
    id: "add-subtract-2-002",
    skill: "add-subtract",
    level: 2,
    say: "6 and 6 is 12. How does that help you find out what 6 and 7 is?",
    otherWay:
      "You know that 6 and 6 is 12. How can you find 6 and 7, without counting it all?",
    expected: {
      kind: "open",
      accept: [
        "it's 1 more",
        "it's one more",
        "1 more",
        "one more",
        "just add 1",
        "just add one",
        "add 1 more",
        "add one more",
        "you add 1",
        "you add one",
        "go up 1",
        "go up one",
        "it's 13",
        "13",
        "7 is 1 more than 6",
        "7 is one more than 6",
        "because 7 is 1 more than 6",
        "because 7 is one more than 6",
        "it's 12 and 1 more",
        "it's the next number",
      ],
      mustInclude:
        "Says that it is 1 more, that 7 is 1 more than 6, or that it is 13. A reason isn't needed.",
      commonMistakes: [
        "it's 14",
        "it's 11",
        "it doesn't help",
        "it's one less",
      ],
    },
    hint: "How much bigger is the 7 than the 6?",
    answer:
      "7 is just 1 more than 6. So 6 and 7 is 1 more than 12, and that's 13.",
    lesson: {
      open: "When you know a sum, you know its neighbors, too. Let's find out why.",
      openAgain:
        "Here is another way. Build two towers that are just as tall. You know how many blocks that is. Now put a new block on top of the first tower, or take a block off. What does that do to the number?",
      steps: [
        {
          ask: {
            say: "What is 4 and 4?",
            expected: { kind: "number", value: 8 },
          },
          hint: "Hold up 4 fingers on each hand.",
          answer: "8. 4 and 4 make 8.",
        },
        {
          ask: {
            say: "4 and 4 is 8. So what is 4 and 5?",
            expected: { kind: "number", value: 9 },
          },
          hint: "One of the fours is a 5 now. What does that do to the 8?",
          answer: "9. It's just 1 more than 8.",
        },
        {
          ask: {
            say: "Here is a big one. 7 and 7 is 14. What is 7 and 8?",
            expected: { kind: "number", value: 15 },
          },
          hint: "Look at how much bigger the 8 is than the 7.",
          answer: "15. 8 is 1 more than 7, so you go up 1 from 14.",
        },
      ],
    },
    checks: [
      {
        say: "8 and 8 is 16. How does that help you find out what 8 and 9 is?",
        expected: {
          kind: "open",
          accept: [
            "it's 1 more",
            "it's one more",
            "1 more",
            "one more",
            "just add 1",
            "just add one",
            "add 1 more",
            "add one more",
            "you add 1",
            "you add one",
            "go up 1",
            "go up one",
            "it's 17",
            "17",
            "9 is 1 more than 8",
            "9 is one more than 8",
            "because 9 is 1 more than 8",
            "because 9 is one more than 8",
            "it's 16 and 1 more",
            "it's the next number",
          ],
          mustInclude:
            "Says that it is 1 more, that 9 is 1 more than 8, or that it is 17. A reason isn't needed.",
          commonMistakes: [
            "it's 18",
            "it's 15",
            "it doesn't help",
            "it's one less",
          ],
        },
      },
      {
        say: "5 and 5 is 10. How does that help you find out what 5 and 4 is?",
        expected: {
          kind: "open",
          accept: [
            "it's 1 less",
            "it's one less",
            "1 less",
            "one less",
            "take away 1",
            "take away one",
            "take 1 away",
            "take one away",
            "go down 1",
            "go down one",
            "go back 1",
            "go back one",
            "it's 9",
            "9",
            "4 is 1 less than 5",
            "4 is one less than 5",
            "because 4 is 1 less than 5",
            "because 4 is one less than 5",
          ],
          mustInclude:
            "Says that it is 1 less, that 4 is 1 less than 5, or that it is 9. A reason isn't needed.",
          commonMistakes: [
            "it's 11",
            "it's one more",
            "it doesn't help",
            "it's 8",
          ],
        },
      },
    ],
    samples: {
      right: [
        "you just add one",
        "it's thirteen",
        "cause seven is one more than six",
        "um it's twelve and then one more so thirteen",
      ],
      wrong: ["it's fourteen", "it doesn't help", "it's twelve too"],
    },
  },
  {
    id: "add-subtract-2-003",
    skill: "add-subtract",
    level: 2,
    say: "Kofi has 14 grapes, and he eats 6 of them. How many grapes does he have left?",
    otherWay: "What is 14 take away 6?",
    expected: { kind: "number", value: 8 },
    sum: "14-6",
    hint: "First take away 4, and stop for a rest. Then take away the others.",
    answer:
      "8 grapes. Take away 4, and you are at 10. Take away 2 more, and you are at 8.",
    lesson: {
      open: "Taking away is easier when you stop for a rest on the way. Let's do it in little jumps.",
      openAgain:
        "Here is another way. Draw a dot for each thing. Put the first ten dots in a box, and put the others outside. Cross out the dots outside first, and then go on in the box. Now count the dots with no X.",
      steps: [
        {
          ask: {
            say: "Kofi has 14 grapes, and he eats 4 of them. How many are left?",
            expected: { kind: "number", value: 10 },
          },
          hint: "Take away the ones.",
          answer: "10. That's a good place to stop.",
        },
        {
          ask: {
            say: "He wants to eat 6 grapes, and he has had 4 of them. How many more does he eat?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Start at 4, and count up until you say 6.",
          answer: "2. 4 and 2 make 6.",
        },
        {
          ask: {
            say: "There are 10 grapes left, and he eats 2 more. How many are left?",
            expected: { kind: "number", value: 8 },
          },
          hint: "Hold up 10 fingers, and fold down 2.",
          answer: "8 grapes. First he ate 4, and then 2. That's all 6 of them.",
        },
      ],
    },
    checks: [
      {
        say: "13 birds are on a roof, and 4 of them fly off. How many are left?",
        expected: { kind: "number", value: 9 },
      },
      {
        say: "Anya has 15 stickers, and she gives 8 of them away. How many does she have left?",
        expected: { kind: "number", value: 7 },
      },
    ],
    samples: {
      right: [
        "eight",
        "8",
        "8 grapes",
        "so take away four is ten and then um eight",
      ],
      wrong: ["twenty", "nine", "ten"],
    },
  },
  {
    id: "add-subtract-2-004",
    skill: "add-subtract",
    level: 2,
    say: "Omar says that 8 is the same as 5 and 3. Hugo says that's wrong, because the 8 can't come first. Who is right? How do you know?",
    otherWay:
      "Can you say that 8 is the same as 5 and 3, or does the 8 have to come at the end? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "5 and 3 is 8",
        "5 and 3 makes 8",
        "5 and 3 make 8",
        "Omar because 5 and 3 is 8",
        "Omar because 5 and 3 makes 8",
        "because 5 and 3 is 8",
        "Omar because it's the same",
        "it's the same both ways",
        "it's the same either way",
        "it doesn't matter which comes first",
        "it doesn't matter what comes first",
        "they're both 8",
        "both are 8",
        "both sides are 8",
        "Omar because they're both 8",
      ],
      mustInclude:
        "Says that Omar is right and why: 5 and 3 make 8, both sides are the same amount, or it doesn't matter which one comes first.",
      commonMistakes: ["Hugo", "Hugo because the 8 goes last", "5 and 3 is 7"],
    },
    hint: "Count 5 and 3 on your fingers. Is that just as much as the other side?",
    answer:
      "Omar. 5 and 3 make 8, so both sides are the same amount. It doesn't matter which side you say first.",
    lesson: {
      open: "The same as is like a seesaw that doesn't tip. Both sides just have to be the same amount. Let's try it.",
      openAgain:
        "Here is another way. Put some blocks in one hand, and just as many in the other hand. Now cross your arms, so that they change places. Did you get any more blocks, or any fewer?",
      steps: [
        {
          ask: {
            say: "6 is the same as 4 and how many more?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Start at 4, and count up until you say 6.",
          answer: "2. 4 and 2 make 6.",
        },
        {
          ask: tapAsk("Which of these is true?", [
            "7 is the same as 5 and 3",
            "*7 is the same as 5 and 2",
            "7 is the same as 5 and 1",
          ]),
          hint: "Put up 5 fingers, and count on until you say 7.",
          answer:
            "7 is the same as 5 and 2. The 7 may come first, and that's fine.",
        },
        {
          ask: {
            say: "4 and 3 is the same as 6 and how many more?",
            expected: { kind: "number", value: 1 },
          },
          hint: "First, work out 4 and 3. Then make the other side just as much.",
          answer: "1. Now both sides are 7.",
        },
      ],
    },
    checks: [
      {
        say: "Rosa says that 9 is the same as 6 and 3. Is she right? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "6 and 3 is 9",
            "yes because 6 and 3 is 9",
            "yes 6 and 3 is 9",
            "6 and 3 makes 9",
            "6 and 3 make 9",
            "yes because 6 and 3 makes 9",
            "because 6 and 3 is 9",
            "they're both 9",
            "both are 9",
            "both sides are 9",
            "it's the same amount",
          ],
          mustInclude:
            "Says yes and why: 6 and 3 make 9, or both sides are the same amount.",
          commonMistakes: ["no", "no because the 9 goes last", "6 and 3 is 8"],
        },
      },
      {
        say: "Dev says that 4 and 2 is the same as 5 and 2. Is he right? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "4 and 2 is 6",
            "5 and 2 is 7",
            "no 4 and 2 is 6",
            "no because 4 and 2 is 6",
            "no because 5 and 2 is 7",
            "4 and 2 is 6 and 5 and 2 is 7",
            "no because 4 and 2 is 6 and 5 and 2 is 7",
            "5 is more than 4",
            "no because 5 is more than 4",
            "it's 6 and 7",
            "no it's 6 and 7",
            "one is 6 and one is 7",
            "the other one is 1 more",
            "the other one is more",
          ],
          mustInclude:
            "Says no and why: 4 and 2 is 6 and 5 and 2 is 7, or 5 is more than 4.",
          commonMistakes: [
            "yes",
            "yes because they both have a 2",
            "they're the same",
          ],
        },
      },
    ],
    samples: {
      right: [
        "Omar cause five and three is eight",
        "it's the same both ways",
        "Omar because they're both eight",
        "um it's right because five and three makes eight so it doesn't matter",
      ],
      wrong: [
        "Hugo because the eight goes last",
        "they're both wrong",
        "I don't like eight",
      ],
    },
  },
  {
    id: "place-value-1-002",
    skill: "place-value",
    level: 1,
    say: "Lena is counting. She says 107, 108, 109. What number does she say next?",
    otherWay: "Which number comes right after 109?",
    expected: { kind: "number", value: 110 },
    sum: "109+1",
    hint: "The ones are full. So what happens to the tens?",
    answer: "110. After 9 ones, you start a new ten.",
    lesson: {
      open: "Something new happens every time you get to a 9. Let's look at a few.",
      openAgain:
        "Here is another way. Draw three little houses in a row. The hundreds live in the first one, then the tens, and then the ones. The ones go up to 9, and then they go back to zero. When that happens, the house next door goes up by one.",
      steps: [
        {
          ask: {
            say: "You count 27, 28, 29. What do you say next?",
            expected: { kind: "number", value: 30 },
          },
          hint: "The ones are full. So what happens to the tens?",
          answer: "30. You had 2 tens, and now you have 3.",
        },
        {
          ask: {
            say: "You count 97, 98, 99. What do you say next?",
            expected: { kind: "number", value: 100 },
          },
          hint: "The ones are full, and the tens are full, too.",
          answer: "100. You start a new hundred.",
        },
        {
          ask: {
            say: "You are at 100, and you count 2 more. Where are you now?",
            expected: { kind: "number", value: 102 },
          },
          hint: "Only the ones change.",
          answer: "102. You say 101, and then 102.",
        },
      ],
    },
    checks: [
      {
        say: "You count 117, 118, 119. What do you say next?",
        expected: { kind: "number", value: 120 },
      },
      {
        say: "You count 87, 88, 89. What do you say next?",
        expected: { kind: "number", value: 90 },
      },
    ],
    samples: {
      right: [
        "one hundred ten",
        "110",
        "it's 110",
        "um one hundred nine and then one hundred ten",
      ],
      wrong: ["two hundred", "one hundred and eight", "ten"],
    },
  },
  {
    id: "place-value-1-003",
    skill: "place-value",
    level: 1,
    ...tapAsk("Which number is 1 ten and 7 ones?", ["71", "8", "*17", "107"]),
    otherWay:
      "You have 1 full box of 10 eggs, and 7 loose eggs. Which number is that?",
    hint: "Start at 10, and count on 7 more.",
    answer: "17. The 1 is the ten, and the 7 is the ones.",
    lesson: {
      open: "Some numbers have a full ten hiding in them. Let's get them out.",
      openAgain:
        "Here is another way. Count on your fingers, and when they are full, go on with your toes. The fingers are the ten, and the toes are the ones. The tens always go first.",
      steps: [
        {
          ask: tapAsk("Which number is 1 ten and no ones?", [
            "1",
            "*10",
            "100",
          ]),
          hint: "Hold up all of your fingers.",
          answer: "10. It's a full ten, and nothing else.",
        },
        {
          ask: tapAsk(
            "You have 10, and you put 3 more with it. Which number is that?",
            ["103", "31", "*13"]
          ),
          hint: "Start at 10, and count on.",
          answer: "13. That's 1 ten and 3 ones.",
        },
        {
          ask: tapAsk("Look at the number 15. How many ones does it have?", [
            "*5",
            "1",
            "6",
          ]),
          hint: "The tens always go first. So where are the ones?",
          answer: "5. The 1 counts the ten, and the 5 counts the ones.",
        },
      ],
    },
    prove: tapAsk("Which number is 1 ten and 2 ones?", [
      "*12",
      "21",
      "3",
      "102",
    ]),
    checks: [
      tapAsk("Which number is 1 ten and 9 ones?", ["91", "10", "109", "*19"]),
      tapAsk("Which number is 4 ones and 1 ten?", ["41", "*14", "5", "104"]),
      tapAsk("Which number is 2 tens and no ones?", ["2", "12", "*20", "22"]),
    ],
  },
  {
    id: "place-value-1-004",
    skill: "place-value",
    level: 1,
    say: "Rosa has 3 full boxes, with 10 eggs in each box. Kofi has 3 eggs, and no box. They both say, I have 3! Who has more eggs, and why?",
    otherWay:
      "3 full boxes of 10 eggs, or just 3 eggs. Which one is more? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "Rosa because she has boxes",
        "Rosa because she has 3 boxes",
        "she has boxes",
        "she has 3 boxes",
        "she has 30",
        "Rosa has 30",
        "Rosa because she has 30",
        "Rosa because she has 30 eggs",
        "30 is more than 3",
        "there are 10 in each box",
        "there are 10 in a box",
        "because there are 10 in each box",
        "3 tens is more than 3",
        "she has 3 tens",
        "because she has 3 tens",
        "her boxes are full",
      ],
      mustInclude:
        "Says Rosa and why: she has whole boxes, a box holds 10 eggs, she has 30, or 3 tens is more than 3.",
      commonMistakes: ["they have the same", "Kofi", "nobody"],
    },
    hint: "Open up Rosa's boxes, and look inside.",
    answer:
      "Rosa. She has 3 boxes, and that's 3 tens, or 30 eggs. Kofi has only 3.",
    lesson: {
      open: "3 of what? That's what you always have to ask. Let's look into the boxes.",
      openAgain:
        "Here is another way. Use dimes and pennies. Every ten is a dime, and every one is a penny. Count the cents, and not the coins.",
      steps: [
        {
          ask: {
            say: "Rosa opens 2 of her boxes, and there are 10 eggs in each. How many eggs is that?",
            expected: { kind: "number", value: 20 },
          },
          hint: "What is 10 and 10?",
          answer: "20. 2 tens make 20.",
        },
        {
          ask: {
            say: "Now she opens the last box, too. What is 20 and 10 more?",
            expected: { kind: "number", value: 30 },
          },
          hint: "Count by tens.",
          answer: "30. 3 tens make 30.",
        },
        {
          ask: {
            say: "Kofi has 3 eggs, and he finds 1 more. How many eggs does he have now?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Start at 3, and count on.",
          answer:
            "4. He counts ones, and Rosa counts tens. So she still has a lot more.",
        },
      ],
    },
    checks: [
      {
        say: "Tess has 4 pennies, and Dev has 4 dimes. Who has more money, and why?",
        expected: {
          kind: "open",
          accept: [
            "dimes are worth more",
            "Dev because dimes are worth more",
            "a dime is worth more",
            "a dime is 10 cents",
            "a dime is 10",
            "dimes are 10 cents",
            "he has 40 cents",
            "he has 40",
            "Dev has 40 cents",
            "Dev because he has 40 cents",
            "40 is more than 4",
            "a dime is more than a penny",
            "a penny is only 1 cent",
            "pennies are only 1 cent",
          ],
          mustInclude:
            "Says Dev and why: a dime is worth more than a penny, a dime is 10 cents, or he has 40 cents.",
          commonMistakes: [
            "they have the same",
            "Tess",
            "Tess because pennies are bigger",
          ],
        },
      },
      {
        say: "Anya has 2 bags, with 10 nuts in each bag. Otis has 9 nuts, and no bag. Who has more nuts, and why?",
        expected: {
          kind: "open",
          accept: [
            "she has 20",
            "Anya has 20",
            "Anya because she has 20",
            "20 is more than 9",
            "there are 10 in each bag",
            "because there are 10 in each bag",
            "1 bag is more than 9",
            "one bag is more than 9",
            "10 is more than 9",
            "2 tens is 20",
            "2 tens is more than 9",
            "she has 2 tens",
          ],
          mustInclude:
            "Says Anya and why: she has 20 or 2 tens, or even one bag of 10 is more than 9.",
          commonMistakes: [
            "Otis",
            "Otis because 9 is more than 2",
            "they have the same",
          ],
        },
      },
    ],
    samples: {
      right: [
        "Rosa cause she has boxes of ten",
        "Rosa has thirty",
        "she has three tens and he just has three",
        "um her boxes have lots of eggs in them so Rosa",
      ],
      wrong: ["they have the same", "Kofi has more", "three"],
    },
  },
  {
    id: "place-value-2-003",
    skill: "place-value",
    level: 2,
    say: "A store has 10 full boxes, with 10 pens in each box. It has 5 loose pens, too. How many pens is that?",
    otherWay: "What number is 10 tens and 5 ones?",
    expected: { kind: "number", value: 105 },
    sum: "10*10+5",
    hint: "How much do 10 tens make? Then put the loose pens on.",
    answer: "105. 10 tens make a hundred, and then there are 5 ones.",
    lesson: {
      open: "That's a lot of pens. Let's count the boxes first.",
      openAgain:
        "Here is another way. Think of dimes and pennies. When you have ten dimes, you can trade them for a dollar, and that's 100 cents. So start at 100, and count on 1 for each penny.",
      steps: [
        {
          ask: {
            say: "9 boxes are full, with 10 pens in each box. How many pens is that?",
            expected: { kind: "number", value: 90 },
          },
          hint: "Count by tens, once for each box.",
          answer: "90. 9 tens make 90.",
        },
        {
          ask: {
            say: "Now there is one more full box. What is 90 and 10 more?",
            expected: { kind: "number", value: 100 },
          },
          hint: "You already have 9 tens. What do you get when you add one more ten?",
          answer: "100. 10 tens make a hundred.",
        },
        {
          ask: {
            say: "There are 100 pens in the boxes, and 2 loose pens. How many pens is that?",
            expected: { kind: "number", value: 102 },
          },
          hint: "Only the ones change.",
          answer: "102. The new ones go in the ones place.",
        },
      ],
    },
    checks: [
      {
        say: "Wren has 10 bags of 10 beads, and 8 loose beads. How many beads is that?",
        expected: { kind: "number", value: 108 },
      },
      {
        say: "A train has 11 cars, with 10 people in each car. How many people is that?",
        expected: { kind: "number", value: 110 },
      },
    ],
    samples: {
      right: [
        "one hundred five",
        "105",
        "105 pens",
        "so ten tens is a hundred and um one hundred five",
      ],
      wrong: ["fifteen", "one thousand and five", "ninety five"],
    },
  },
  {
    id: "place-value-2-004",
    skill: "place-value",
    level: 2,
    say: "Hugo counts on by tens. He says 75, 85, 95, 100. What did he get wrong?",
    otherWay:
      "Somebody counts by tens, and says 75, 85, 95, 100. Where is the mistake, and why?",
    expected: {
      kind: "open",
      accept: [
        "it's 105",
        "it should be 105",
        "105",
        "he should say 105",
        "100 isn't 10 more than 95",
        "100 is not 10 more than 95",
        "100 is only 5 more",
        "that's only 5 more",
        "he only went up 5",
        "he only went up by 5",
        "he only added 5",
        "he should go up 10",
        "that's not 10 more",
        "it should end in 5",
        "it has to end in 5",
        "it should end in a 5",
        "it has to end in a 5",
        "he forgot the 5",
        "the 5 has to stay",
      ],
      mustInclude:
        "Says that it should be 105, that 100 is only 5 more than 95, or that the 5 ones have to stay.",
      commonMistakes: [
        "it should be 96",
        "it should be 110",
        "he forgot 90",
        "he counted too fast",
      ],
    },
    hint: "Look at the ones each time. What do they do when you count by tens?",
    answer: "It should be 105. 10 more than 95 is 105. 100 is only 5 more.",
    lesson: {
      open: "When you count by tens, the ones never change. Let's see if that works with big numbers, too.",
      openAgain:
        "Here is another way. Count on one at a time, and put up a finger each time. When all your fingers are up, you have gone up by ten. Write down where you started, and where you are now. Is the last digit still the same?",
      steps: [
        {
          ask: {
            say: "What is 10 more than 35?",
            expected: { kind: "number", value: 45 },
          },
          hint: "Only the tens go up.",
          answer: "45. The ones stay just as they are.",
        },
        {
          ask: {
            say: "What is 10 more than 90?",
            expected: { kind: "number", value: 100 },
          },
          hint: "You already have 9 tens. What do you get when you add one more ten?",
          answer: "100. 10 tens make a hundred.",
        },
        {
          ask: {
            say: "10 more than 90 is 100. So what is 10 more than 95?",
            expected: { kind: "number", value: 105 },
          },
          hint: "The ones never change.",
          answer: "105. That's 10 tens and 5 ones.",
        },
      ],
    },
    checks: [
      {
        say: "Nell counts on by tens. She says 72, 82, 92, 100. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 102",
            "it should be 102",
            "102",
            "she should say 102",
            "100 isn't 10 more than 92",
            "100 is not 10 more than 92",
            "100 is only 8 more",
            "that's only 8 more",
            "she only went up 8",
            "she only went up by 8",
            "she only added 8",
            "she should go up 10",
            "that's not 10 more",
            "it should end in 2",
            "it has to end in 2",
            "she forgot the 2",
            "the 2 has to stay",
          ],
          mustInclude:
            "Says that it should be 102, that 100 is only 8 more than 92, or that the 2 ones have to stay.",
          commonMistakes: [
            "it should be 93",
            "it should be 110",
            "she forgot 90",
          ],
        },
      },
      {
        say: "Dev counts back by tens. He says 47, 37, 27, 20. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 17",
            "it should be 17",
            "17",
            "he should say 17",
            "20 is only 7 less",
            "that's only 7 less",
            "he only went back 7",
            "he only went down 7",
            "he only took away 7",
            "he should go back 10",
            "he should go down 10",
            "that's not 10 less",
            "it should end in 7",
            "it has to end in 7",
            "he forgot the 7",
            "the 7 has to stay",
          ],
          mustInclude:
            "Says that it should be 17, that 20 is only 7 less than 27, or that the 7 ones have to stay.",
          commonMistakes: [
            "it should be 26",
            "it should be 10",
            "he forgot 30",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it should be one hundred five",
        "he only went up five",
        "a hundred isn't ten more",
        "um they all have a five at the end so it has to be 105",
      ],
      wrong: ["it should be ninety six", "he's right", "he forgot eighty"],
    },
  },
  {
    id: "multiply-divide-1-002",
    skill: "multiply-divide",
    level: 1,
    say: "5 birds sit on a wall, and each bird has 2 wings. How many wings is that?",
    otherWay:
      "Each bird has 2 wings, and there are 5 birds. How many wings are there in all?",
    picture: { kind: "array", rows: 5, columns: 2 },
    expected: { kind: "number", value: 10 },
    sum: "5*2",
    hint: "Count by twos, once for each bird.",
    answer: "10. 2, 4, 6, 8, 10.",
    lesson: {
      open: "Wings come in twos, so we can count by twos. Let's start with just 2 birds.",
      openAgain:
        "Here is another way. Walk around, and count your steps. Whisper a number, and then say the next one out loud. Whisper, and then loud. The loud numbers are the ones you say when you count by twos.",
      steps: [
        {
          ask: {
            say: "2 birds have 2 wings each. How many wings is that?",
            picture: { kind: "array", rows: 2, columns: 2 },
            expected: { kind: "number", value: 4 },
          },
          hint: "What is 2 and 2?",
          answer: "4. 2 and 2 make 4.",
        },
        {
          ask: {
            say: "Another bird comes, with 2 wings. What is 4 and 2 more?",
            picture: { kind: "array", rows: 3, columns: 2 },
            expected: { kind: "number", value: 6 },
          },
          hint: "Start at 4, and count on 2 more.",
          answer: "6. That's 3 birds, with 2 wings each.",
        },
        {
          ask: {
            say: "And another bird comes, with 2 wings. What is 6 and 2 more?",
            picture: { kind: "array", rows: 4, columns: 2 },
            expected: { kind: "number", value: 8 },
          },
          hint: "Start at 6, and count on 2 more.",
          answer: "8. Every bird brings 2 wings.",
        },
      ],
    },
    checks: [
      {
        say: "6 bikes are in a row, and each bike has 2 wheels. How many wheels is that?",
        picture: { kind: "array", rows: 6, columns: 2 },
        expected: { kind: "number", value: 12 },
      },
      {
        say: "2 cars are in a parking lot, and each car has 4 wheels. How many wheels is that?",
        picture: { kind: "array", rows: 2, columns: 4 },
        expected: { kind: "number", value: 8 },
      },
    ],
    samples: {
      right: ["ten", "10", "10 wings", "um two four six eight ten so ten"],
      wrong: ["seven", "five", "twelve"],
    },
  },
  {
    id: "multiply-divide-1-003",
    skill: "multiply-divide",
    level: 1,
    ...tapAsk("2 friends share 6 cookies. Which of these is fair?", [
      "4 and 2",
      "5 and 1",
      "*3 and 3",
      "6 and 0",
    ]),
    otherWay:
      "6 cookies go on 2 plates, with the same number on each plate. Which of these is it?",
    hint: "Give each friend a cookie. Do that again, until they are all gone.",
    answer:
      "3 and 3. They both get the same number, and all 6 cookies are gone.",
    lesson: {
      open: "Sharing is fair when everybody ends up with the same number. Let's try it.",
      openAgain:
        "Here is another way. Draw a bowl for each person. Put a dot in every bowl, and then go around again. When you're done, look at the bowls. Do they all have the same number?",
      steps: [
        {
          ask: tapAsk("2 friends share 4 cookies. Which of these is fair?", [
            "3 and 1",
            "*2 and 2",
            "4 and 0",
          ]),
          hint: "Do they both get the same number?",
          answer: "2 and 2. They both get the same number.",
        },
        {
          ask: tapAsk("2 friends share 8 cookies. Which of these is fair?", [
            "*4 and 4",
            "5 and 3",
            "6 and 2",
          ]),
          hint: "Do they both get the same number?",
          answer: "4 and 4. They both get the same number.",
        },
        {
          ask: tapAsk(
            "Now 3 friends share 6 cookies. Which of these is fair?",
            ["3 and 2 and 1", "4 and 1 and 1", "*2 and 2 and 2"]
          ),
          hint: "In equal groups, you say the same number every time.",
          answer: "2 and 2 and 2. Everybody gets the same number.",
        },
      ],
    },
    prove: tapAsk("2 dogs share 10 bones. Which of these is fair?", [
      "6 and 4",
      "*5 and 5",
      "7 and 3",
      "8 and 2",
    ]),
    checks: [
      tapAsk("2 kids share 12 grapes. Which of these is fair?", [
        "7 and 5",
        "8 and 4",
        "10 and 2",
        "*6 and 6",
      ]),
      tapAsk("3 birds share 9 seeds. Which of these is fair?", [
        "4 and 3 and 2",
        "*3 and 3 and 3",
        "5 and 2 and 2",
        "4 and 4 and 1",
      ]),
      tapAsk("3 kids share 12 cards. Which of these is fair?", [
        "*4 and 4 and 4",
        "5 and 5 and 2",
        "6 and 3 and 3",
        "5 and 4 and 3",
      ]),
    ],
  },
  {
    id: "multiply-divide-1-004",
    skill: "multiply-divide",
    level: 1,
    say: "Rosa has 6 plums, and Omar has 4. They want to have the same number. What should they do?",
    otherWay:
      "There are 6 plums on Rosa's plate, and 4 plums on Omar's plate. How can they make it fair?",
    expected: {
      kind: "open",
      accept: [
        "Rosa gives Omar 1",
        "Rosa gives him 1",
        "she gives him 1",
        "she should give him 1",
        "Rosa should give Omar 1",
        "give him 1",
        "move 1 over",
        "Rosa gives Omar one",
        "Rosa gives him one",
        "she gives him one",
        "she should give him one",
        "Rosa should give Omar one",
        "give him one",
        "move one over",
        "5 each",
        "they get 5 each",
        "they each get 5",
        "they each have 5",
        "5 and 5",
      ],
      mustInclude:
        "Says that Rosa gives Omar 1, or that they get 5 each. Any other way that ends with the same number each is fine too.",
      commonMistakes: [
        "she gives him 2",
        "Omar gives her 1",
        "they both get more plums",
      ],
    },
    hint: "When a plum goes from Rosa to Omar, she has fewer, and he has more.",
    answer: "Rosa gives Omar 1 plum. Then they both have 5.",
    lesson: {
      open: "It isn't fair yet. Let's move a plum over, and see what happens.",
      openAgain:
        "Here is another way. Build a tall tower and a short tower. Take a block off the tall one, and put it on the short one. Do that until they are just as tall.",
      steps: [
        {
          ask: {
            say: "Rosa has 6 plums, and she gives 1 away. How many does she have left?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Hold up 6 fingers, and fold down 1.",
          answer: "5. 1 and 5 make 6.",
        },
        {
          ask: {
            say: "Omar has 4 plums, and he gets 1 more. How many does he have now?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Start at 4, and count on.",
          answer: "5. Now they both have the same number.",
        },
        {
          ask: {
            say: "What if Rosa gives him 2 of her 6 plums? How many does she have left then?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Hold up 6 fingers, and fold down 2.",
          answer: "4. But then Omar has 6, so it isn't fair.",
        },
      ],
    },
    checks: [
      {
        say: "Tess has 7 shells, and Dev has 5. They want to have the same number. What should they do?",
        expected: {
          kind: "open",
          accept: [
            "Tess gives Dev 1",
            "Tess gives him 1",
            "she gives him 1",
            "she should give him 1",
            "Tess should give Dev 1",
            "give him 1",
            "move 1 over",
            "Tess gives Dev one",
            "Tess gives him one",
            "she gives him one",
            "she should give him one",
            "Tess should give Dev one",
            "give him one",
            "move one over",
            "6 each",
            "they get 6 each",
            "they each get 6",
            "they each have 6",
            "6 and 6",
          ],
          mustInclude:
            "Says that Tess gives Dev 1, or that they get 6 each. Any other way that ends with the same number each is fine too.",
          commonMistakes: [
            "she gives him 2",
            "Dev gives her 1",
            "they both get more shells",
          ],
        },
      },
      {
        say: "Lena has 8 cards, and Kofi has 4. They want to have the same number. What should they do?",
        expected: {
          kind: "open",
          accept: [
            "Lena gives Kofi 2",
            "Lena gives him 2",
            "she gives him 2",
            "she should give him 2",
            "Lena should give Kofi 2",
            "give him 2",
            "move 2 over",
            "Lena gives Kofi two",
            "Lena gives him two",
            "she gives him two",
            "she should give him two",
            "Lena should give Kofi two",
            "give him two",
            "move two over",
            "6 each",
            "they get 6 each",
            "they each get 6",
            "they each have 6",
            "6 and 6",
          ],
          mustInclude:
            "Says that Lena gives Kofi 2, or that they get 6 each. Any other way that ends with the same number each is fine too.",
          commonMistakes: [
            "she gives him 4",
            "Kofi gives her 2",
            "they both get more cards",
          ],
        },
      },
    ],
    samples: {
      right: [
        "she gives him one",
        "Rosa should give one to Omar",
        "they each get five",
        "um move one plum over so it's five and five",
      ],
      wrong: [
        "she gives him two",
        "Omar should give her one",
        "they both get more plums",
      ],
    },
  },
  {
    id: "multiply-divide-2-003",
    skill: "multiply-divide",
    level: 2,
    say: "4 gloves hang on a line, and each glove has 5 fingers. How many fingers is that?",
    otherWay:
      "There are 5 fingers on each glove, and there are 4 gloves. How many fingers are there in all?",
    picture: { kind: "array", rows: 4, columns: 5 },
    expected: { kind: "number", value: 20 },
    sum: "4*5",
    hint: "Count by fives, once for each glove.",
    answer: "20. 5, 10, 15, 20.",
    lesson: {
      open: "Counting by fives is a fast way to count fingers. Let's do it one glove at a time.",
      openAgain:
        "Here is another way. Think of nickels. A nickel is worth 5 cents. Put down a nickel for each group, and count the cents.",
      steps: [
        {
          ask: {
            say: "2 gloves have 5 fingers each. How many fingers is that?",
            picture: { kind: "array", rows: 2, columns: 5 },
            expected: { kind: "number", value: 10 },
          },
          hint: "What is 5 and 5?",
          answer: "10. 5 and 5 make 10.",
        },
        {
          ask: {
            say: "Now there is one more glove. What is 10 and 5 more?",
            picture: { kind: "array", rows: 3, columns: 5 },
            expected: { kind: "number", value: 15 },
          },
          hint: "Start at 10, and count on.",
          answer: "15. That's 3 gloves, with 5 fingers each.",
        },
        {
          ask: {
            say: "You count by fives. You say 5, 10, 15, 20. What do you say next?",
            expected: { kind: "number", value: 25 },
          },
          hint: "Go up by five from 20.",
          answer: "25. That would be 5 gloves.",
        },
      ],
    },
    checks: [
      {
        say: "3 stars have 5 points each. How many points is that?",
        picture: { kind: "array", rows: 3, columns: 5 },
        expected: { kind: "number", value: 15 },
      },
      {
        say: "6 nickels are in a jar, and each one is worth 5 cents. How many cents is that?",
        expected: { kind: "number", value: 30 },
      },
    ],
    samples: {
      right: ["twenty", "20", "20 fingers", "five ten fifteen um twenty"],
      wrong: ["nine", "fifteen", "four"],
    },
  },
  {
    id: "multiply-divide-2-004",
    skill: "multiply-divide",
    level: 2,
    say: "You can have 3 bags with 2 shells in each, or 2 bags with 5 shells in each. Which way gives you more shells? How do you know?",
    otherWay:
      "3 groups of 2, or 2 groups of 5. Which one is more? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "10 is more than 6",
        "it's 10 and 6",
        "2 bags is 10",
        "3 bags is only 6",
        "3 bags is 6",
        "3 bags of 2 is only 6",
        "2 bags of 5 is 10",
        "5 and 5 is 10",
        "because 5 and 5 is 10",
        "the bags with 5 because it's 10",
        "the 2 bags because it's 10",
      ],
      mustInclude:
        "Says the 2 bags with 5 in each and why: that's 10, or the other is only 6. One of the two is enough. Only saying that there are more in each bag is not enough.",
      commonMistakes: [
        "3 bags because 3 is more than 2",
        "3 bags",
        "they're the same",
      ],
    },
    hint: "Don't count the bags. Count the shells.",
    answer:
      "2 bags with 5 in each. 5 and 5 make 10, and 2 and 2 and 2 is only 6.",
    lesson: {
      open: "More bags doesn't always mean more shells. So let's look inside.",
      openAgain:
        "Here is another way. Draw the groups first, as big circles. Then put the same number of dots in each circle. Now count only the dots, and not the circles.",
      steps: [
        {
          ask: {
            say: "3 bags have 2 shells in each. How many shells is that?",
            picture: { kind: "array", rows: 3, columns: 2 },
            expected: { kind: "number", value: 6 },
          },
          hint: "What is 2 and 2 and 2?",
          answer: "6. 2 and 2 and 2 is 6.",
        },
        {
          ask: {
            say: "2 bags have 5 shells in each. How many shells is that?",
            picture: { kind: "array", rows: 2, columns: 5 },
            expected: { kind: "number", value: 10 },
          },
          hint: "What is 5 and 5?",
          answer: "10. There are fewer bags, but there are more shells.",
        },
        {
          ask: {
            say: "2 bags have 4 shells in each, and 5 more bags are empty. How many shells is that?",
            expected: { kind: "number", value: 8 },
          },
          hint: "What do the empty bags bring?",
          answer: "8. 4 and 4 make 8. The empty bags don't help at all.",
        },
      ],
    },
    checks: [
      {
        say: "You can have 4 cups with 2 beans in each, or 2 cups with 3 beans in each. Which way gives you more beans? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "8 is more than 6",
            "it's 8 and 6",
            "4 cups is 8",
            "2 cups is only 6",
            "2 cups is 6",
            "4 cups of 2 is 8",
            "2 cups of 3 is only 6",
            "2 cups of 3 is 6",
            "the 4 cups because it's 8",
            "3 and 3 is only 6",
            "3 and 3 is 6",
            "2 and 2 and 2 and 2 is 8",
          ],
          mustInclude:
            "Says the 4 cups and why: that's 8 beans, or the other is only 6. One of the two is enough.",
          commonMistakes: [
            "2 cups because 3 is more than 2",
            "2 cups",
            "they're the same",
          ],
        },
      },
      {
        say: "You can have 3 boxes with 3 pens in each, or 1 box with 10 pens in it. Which way gives you more pens? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "10 is more than 9",
            "it's 9 and 10",
            "it's 10 and 9",
            "3 boxes is only 9",
            "3 boxes is 9",
            "3 boxes of 3 is only 9",
            "3 boxes of 3 is 9",
            "3 and 3 and 3 is 9",
            "3 and 3 and 3 is only 9",
            "the 1 box because the other one is 9",
            "the other one is only 9",
            "9 is less than 10",
          ],
          mustInclude:
            "Says the 1 box and why: 3 boxes of 3 is only 9, or 10 is more than 9. One of the two is enough.",
          commonMistakes: [
            "3 boxes because 3 is more than 1",
            "3 boxes",
            "they're the same",
          ],
        },
      },
    ],
    samples: {
      right: [
        "two bags cause that's ten",
        "the five ones because five and five is ten",
        "ten is more than six",
        "um the two bags because five and five is ten and the other one is six",
      ],
      wrong: [
        "three bags because three is more",
        "they're the same",
        "I like shells",
      ],
    },
  },
];

export const GRADE_1_NUMBERS_PAGES: Record<string, Page> = {
  "add-subtract-1-003": {
    about: "different numbers that make the same",
    page: "3 and 3 is the same as 4 and 2.",
    doodle: "blocks",
  },
  "add-subtract-1-004": {
    about: "taking 5 apart",
    page: "5 can be 3 and 2, or 4 and 1.",
    doodle: "blocks",
  },
  "add-subtract-2-002": {
    about: "using 6 and 6 to find 6 and 7",
    page: "6 and 7 is 1 more than 6 and 6.",
    doodle: "blocks",
  },
  "add-subtract-2-003": {
    about: "stopping at 10 to take away",
    page: "14 take away 6 is 8.",
    doodle: "frame",
  },
  "add-subtract-2-004": {
    about: "what the same as means",
    page: "8 is the same as 5 and 3.",
    doodle: "boat",
  },
  "place-value-1-002": {
    about: "what comes after 109",
    page: "After 109 comes 110.",
    doodle: "house",
  },
  "place-value-1-003": {
    about: "what is inside 17",
    page: "17 is 1 ten and 7 ones.",
    doodle: "blocks",
  },
  "place-value-1-004": {
    about: "why 3 boxes is more than 3 eggs",
    page: "3 tens is a lot more than 3 ones.",
    doodle: "egg",
  },
  "place-value-2-003": {
    about: "what 10 full boxes and 5 more make",
    page: "10 tens and 5 ones make 105.",
    doodle: "blocks",
  },
  "place-value-2-004": {
    about: "counting by tens past 95",
    page: "10 more than 95 is 105.",
    doodle: "house",
  },
  "multiply-divide-1-002": {
    about: "how many wings 5 birds have",
    page: "5 birds with 2 wings each have 10 wings.",
    doodle: "rows",
  },
  "multiply-divide-1-003": {
    about: "sharing 6 cookies fairly",
    page: "6 cookies shared by 2 friends is 3 each.",
    doodle: "rows",
  },
  "multiply-divide-1-004": {
    about: "making 6 and 4 fair",
    page: "Move 1 over, and 6 and 4 turns into 5 and 5.",
    doodle: "rows",
  },
  "multiply-divide-2-003": {
    about: "counting fingers by fives",
    page: "4 gloves with 5 fingers each have 20 fingers.",
    doodle: "rows",
  },
  "multiply-divide-2-004": {
    about: "if more bags means more shells",
    page: "2 bags of 5 is more than 3 bags of 2.",
    doodle: "rows",
  },
};

export const GRADE_1_NUMBERS_MUDDLES: Muddle[] = [
  {
    questionId: "add-subtract-1-003",
    claim:
      "I wanted something that makes just as much as 5 and 3. I took 5 and 2, because they both start with a 5.",
    isRight: false,
    then: {
      say: "How much is 5 and 3?",
      expected: { kind: "number", value: 8 },
    },
    oh: "Oh! 8. And 5 and 2 is only 7.",
    look: "5 and 3 is the same as 4 and 4.",
  },
  {
    questionId: "add-subtract-1-004",
    claim:
      "I put 8 crackers on two plates. 5 are on the first plate, and 3 are on the other one. 5 and 3 make 8, so all of them are there.",
    isRight: true,
    then: {
      say: "How much is 5 and 3?",
      expected: { kind: "number", value: 8 },
    },
    oh: "Oh, good! 8. We got the same.",
    look: "5 and 3 make 8.",
  },
  {
    questionId: "add-subtract-2-002",
    claim: "7 and 7 is 14. I wanted 7 and 6. So I went up 1, and I got 15.",
    isRight: false,
    then: { say: "What is 7 and 6?", expected: { kind: "number", value: 13 } },
    oh: "Oh! 13. 6 is less than 7, so I have to go down.",
    look: "7 and 6 is 1 less than 7 and 7.",
  },
  {
    questionId: "add-subtract-2-003",
    claim:
      "I had 12 crackers, and I ate 5. I took away 2 to get to 10. Then I took away 5 more, and I had 5 left.",
    isRight: false,
    then: {
      say: "What is 12 take away 5?",
      expected: { kind: "number", value: 7 },
    },
    oh: "Oh! 7. I took away the 2, and then I took away all 5 again.",
    look: "12 take away 5 is 7.",
  },
  {
    questionId: "add-subtract-2-004",
    claim:
      "5 and 2 is the same as some number and 1 more. 5 and 2 is 7, so the number is 7.",
    isRight: false,
    then: {
      say: "What number and 1 more is the same as 5 and 2?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh! 6. 7 and 1 more is 8, and that's too much.",
    look: "5 and 2 is the same as 6 and 1.",
  },
  {
    questionId: "place-value-1-002",
    claim: "I was counting up. I said 112, 113, 114. So 115 comes next.",
    isRight: true,
    then: {
      say: "Which number comes right after 114?",
      expected: { kind: "number", value: 115 },
    },
    oh: "Oh, good! 115. We got the same.",
    look: "After 114 comes 115.",
  },
  {
    questionId: "place-value-1-003",
    claim:
      "13 has a 1 and a 3 in it. 1 and 3 is 4, so 13 beans is the same as 4 beans.",
    isRight: false,
    then: {
      say: "How much is the 1 in 13 worth?",
      expected: { kind: "number", value: 10 },
    },
    oh: "Oh! 10. The 1 is a whole ten.",
    look: "13 is 1 ten and 3 ones.",
  },
  {
    questionId: "place-value-1-004",
    claim:
      "My friend has 5 beans, and I have 1 bag of 10 beans. 5 is more than 1, so my friend has more.",
    isRight: false,
    then: {
      say: "Who has more beans?",
      expected: {
        kind: "phrase",
        accept: [
          "you",
          "you do",
          "you have more",
          "you have 10",
          "it's you",
          "Dunno",
          "Dunno does",
          "Dunno has more",
        ],
        mustInclude: "Says Dunno, or you.",
        commonMistakes: ["your friend", "you have the same"],
      },
    },
    oh: "Oh! I do. There are 10 beans in my bag.",
    look: "1 ten is more than 5 ones.",
  },
  {
    questionId: "place-value-2-003",
    claim:
      "I have 10 bags of 10 shells, and 1 loose shell. 10 tens make a hundred. So I have 101 shells.",
    isRight: true,
    then: {
      say: "How many shells do I have?",
      expected: { kind: "number", value: 101 },
    },
    oh: "Oh, good! 101. We got the same.",
    look: "10 tens and 1 one make 101.",
  },
  {
    questionId: "place-value-2-004",
    claim:
      "I counted on by tens. I started at 93, and I said 103. Then I said 104.",
    isRight: false,
    then: {
      say: "What is 10 more than 103?",
      expected: { kind: "number", value: 113 },
    },
    oh: "Oh! 113. I went up by one, and not by ten.",
    look: "10 more than 103 is 113.",
  },
  {
    questionId: "multiply-divide-1-002",
    claim:
      "I saw 4 ducks, and each duck had 2 feet. I counted 1, 2, 3, 4. So I saw 4 feet.",
    isRight: false,
    then: {
      say: "How many feet did I see?",
      expected: { kind: "number", value: 8 },
    },
    oh: "Oh! 8. I counted the ducks, and not their feet.",
    look: "4 ducks with 2 feet each have 8 feet.",
  },
  {
    questionId: "multiply-divide-1-003",
    claim:
      "My friend and I had 8 plums. I took 5, and my friend took 3. We both got some, so it was fair.",
    isRight: false,
    then: {
      say: "How many should each of us get, so that it's fair?",
      expected: { kind: "number", value: 4 },
    },
    oh: "Oh! 4. We both have to get the same number.",
    look: "8 plums shared by 2 friends is 4 each.",
  },
  {
    questionId: "multiply-divide-1-004",
    claim:
      "I had 10 nuts, and the crab had 2. 10 is 8 more than 2, so I gave the crab 8. Now we have the same number.",
    isRight: false,
    then: {
      say: "How many nuts should I have given the crab?",
      expected: { kind: "number", value: 4 },
    },
    oh: "Oh! 4. When I give nuts away, I have fewer of them, too.",
    look: "10 take away 4 is 6, and 2 and 4 more is 6, too.",
  },
  {
    questionId: "multiply-divide-2-003",
    claim:
      "I have 7 nickels. I counted by fives, once for each nickel. 5, 10, 15, 20, 25, 30, 35. So I have 35 cents.",
    isRight: true,
    then: {
      say: "How many cents do I have?",
      expected: { kind: "number", value: 35 },
    },
    oh: "Oh, good! 35. We got the same.",
    look: "7 nickels are worth 35 cents.",
  },
  {
    questionId: "multiply-divide-2-004",
    claim:
      "I can have 4 small boxes with 1 crayon in each, or a big box with 6 crayons. 4 boxes is more than 1 box, so I get more crayons with the small boxes.",
    isRight: false,
    then: {
      say: "How many more crayons are in the big box?",
      expected: { kind: "number", value: 2 },
    },
    oh: "Oh! 2. The small boxes have only 4 crayons in them altogether.",
    look: "A box of 6 crayons is more than 4 boxes with 1 crayon each.",
  },
];
