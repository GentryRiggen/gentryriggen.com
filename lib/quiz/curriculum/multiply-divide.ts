import type { Question } from "../types";

export const MULTIPLY_DIVIDE: Question[] = [
  {
    id: "multiply-divide-5-001",
    skill: "multiply-divide",
    level: 5,
    say: "A spaceship has 4 rows of windows, with 6 windows in each row. How many windows does it have?",
    otherWay:
      "Picture 6 windows in a row on a spaceship, and 4 rows just like that. How many windows are there altogether?",
    picture: { kind: "array", rows: 4, columns: 6 },
    expected: { kind: "number", value: 24 },
    sum: "4*6",
    hint: "Count by sixes, and stop when you have counted every row.",
    answer: "There are 24 windows, because 4 rows of 6 is 24.",
    lesson: {
      open: "No problem. A big ship is easier to build a piece at a time, so let's add its rows as we go.",
      openAgain:
        "Here is another way. Turn the rows into jumps on a number line. Start at zero. Every row is a jump, and every jump is the same size. Count where you land after the last jump.",
      steps: [
        {
          ask: {
            say: "The builders start with 2 rows, and each row has 6 windows. How many windows so far?",
            picture: { kind: "array", rows: 2, columns: 6 },
            expected: { kind: "number", value: 12 },
          },
          hint: "Add the first row and the second row together.",
          answer: "That makes 12 windows. 6 and 6 is 12.",
        },
        {
          ask: {
            say: "They had 12 windows. They add a row of 6 more. How many windows now?",
            picture: { kind: "array", rows: 3, columns: 6 },
            expected: { kind: "number", value: 18 },
          },
          hint: "Start at 12 and count on by the new row.",
          answer: "Now there are 18 windows. 3 rows of 6 is 18.",
        },
        {
          ask: {
            say: "They add the last row. What is 18 and 6 more?",
            picture: { kind: "array", rows: 4, columns: 6 },
            expected: { kind: "number", value: 24 },
          },
          hint: "First, go from 18 up to 20. Then add what is left of the 6.",
          answer:
            "It is 24. Each row added the same amount, and that is what multiplying does.",
        },
      ],
    },
    checks: [
      {
        say: "A small plane has 3 rows of seats, with 7 seats in each row. How many seats does it have?",
        picture: { kind: "array", rows: 3, columns: 7 },
        expected: { kind: "number", value: 21 },
      },
      {
        say: "A spider has 8 legs. How many legs do 4 spiders have altogether?",
        expected: { kind: "number", value: 32 },
      },
    ],
    samples: {
      right: [
        "twenty four",
        "24",
        "24 windows",
        "okay six twelve eighteen um twenty four it's twenty four",
      ],
      wrong: ["ten", "eighteen", "4 rows"],
    },
  },
];
