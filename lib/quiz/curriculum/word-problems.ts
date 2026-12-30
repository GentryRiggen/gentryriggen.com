import type { Question } from "../types";

export const WORD_PROBLEMS: Question[] = [
  {
    id: "word-problems-1-001",
    skill: "word-problems",
    level: 1,
    say: "5 bugs are on a leaf. Some more bugs come. Now there are 8 bugs. How many bugs came?",
    otherWay:
      "5 bugs had a leaf all to themselves. Then some pals came to join them, and that made 8 bugs. How many pals came?",
    picture: { kind: "numberLine", from: 0, to: 10, marks: [5, 8] },
    expected: { kind: "number", value: 3 },
    sum: "8-5",
    hint: "Start at 5 and count up until you say 8. Put up a finger each time you count.",
    answer: "3 bugs came. 5 and 3 more makes 8.",
    lesson: {
      open: "This story has a missing part in the middle, and that makes it tricky. Let's try it with fewer bugs.",
      openAgain:
        "Here is another way. Draw a dot for every bug at the end of the story. Cross out the bugs that were there from the start. The dots that are left are the new bugs.",
      steps: [
        {
          ask: {
            say: "2 bugs are on a twig. Then they get some company. Now there are 3 bugs. How many bugs came?",
            expected: { kind: "number", value: 1 },
          },
          hint: "Hold up 2 fingers. How many more do you need to make 3?",
          answer: "Just 1 bug came. 2 and 1 more makes 3.",
        },
        {
          ask: {
            say: "4 bugs are on a rock. Some more bugs come. Now there are 6 bugs. How many bugs came?",
            picture: { kind: "numberLine", from: 0, to: 10, marks: [4, 6] },
            expected: { kind: "number", value: 2 },
          },
          hint: "Start at 4. Count up until you say 6. Put up a finger each time.",
          answer: "2 bugs came. You say 5, then 6, and that is 2 fingers.",
        },
        {
          ask: {
            say: "Now go back to 5 bugs on a leaf. You count up, 6, 7, 8. How many numbers did you count?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Say the numbers again, and put up a finger for each.",
          answer: "You counted 3 numbers. That is how many bugs came.",
        },
      ],
    },
    checks: [
      {
        say: "6 fish are in a tank. Some more fish go in. Now there are 10 fish. How many fish went in?",
        picture: { kind: "numberLine", from: 0, to: 10, marks: [6, 10] },
        expected: { kind: "number", value: 4 },
      },
      {
        say: "A plane has 7 people on it. Some more people get on. Now there are 9 people. How many people got on?",
        picture: { kind: "numberLine", from: 0, to: 10, marks: [7, 9] },
        expected: { kind: "number", value: 2 },
      },
    ],
    samples: {
      right: [
        "three",
        "3",
        "three bugs",
        "um there's five and then six seven eight so three came",
      ],
      wrong: ["eight", "thirteen", "five"],
    },
  },
  {
    id: "word-problems-5-001",
    skill: "word-problems",
    level: 5,
    say: "A space shop has 3 boxes of moon rocks, with 8 rocks in each box. Then it sells 5 rocks. How many rocks does it have left?",
    otherWay:
      "There are 3 boxes on a shelf, and each one holds 8 moon rocks. Somebody buys 5 of the rocks. How many rocks are still in the shop?",
    expected: { kind: "number", value: 19 },
    sum: "3*8-5",
    hint: "There are two steps here. First work out how many rocks there were before anybody bought one.",
    answer: "19 rocks are left. 3 boxes of 8 is 24, and 24 take away 5 is 19.",
    lesson: {
      open: "Two things happen in this story, so nobody has to do it all at once. We'll start with just the boxes.",
      openAgain:
        "Here is another way. Tell the story with no numbers in it. There are some boxes, all with the same amount. Then something changes. Now you have a plan. Work out all the boxes together first, and then make the change.",
      steps: [
        {
          ask: {
            say: "The shop opens with 2 boxes, and there are 8 rocks in each. How many rocks is that?",
            picture: { kind: "array", rows: 2, columns: 8 },
            expected: { kind: "number", value: 16 },
          },
          hint: "What is 8 and 8 more?",
          answer: "That is 16 rocks. 2 boxes of 8 is 16.",
        },
        {
          ask: {
            say: "Another box of 8 comes in, on top of the 16 rocks. How many rocks are there now?",
            picture: { kind: "array", rows: 3, columns: 8 },
            expected: { kind: "number", value: 24 },
          },
          hint: "First, go from 16 up to 20. Then add what is left of the 8.",
          answer: "Now there are 24 rocks. 3 boxes of 8 is 24.",
        },
        {
          ask: {
            say: "Now try the second kind of step. The shop has 24 rocks, and it sells 4. How many are left?",
            expected: { kind: "number", value: 20 },
          },
          hint: "24 is 2 tens and 4 ones. Take away the ones.",
          answer:
            "20 are left. First we put the boxes together, and then we took some away. That is the whole plan.",
        },
      ],
    },
    checks: [
      {
        say: "A bus has 4 rows, with 5 seats in each row. Then 7 people sit down. How many seats are still empty?",
        expected: { kind: "number", value: 13 },
      },
      {
        say: "A pet shop has 3 tanks, with 6 fish in each tank. Then 4 more fish come in. How many fish is that?",
        expected: { kind: "number", value: 22 },
      },
    ],
    samples: {
      right: [
        "nineteen",
        "19",
        "19 rocks",
        "okay three times eight is twenty four and then you take away five so um nineteen",
      ],
      wrong: ["twenty four", "sixteen", "six"],
    },
  },
];
