import type { Question } from "../types";

export const ADD_SUBTRACT: Question[] = [
  {
    id: "add-subtract-1-001",
    skill: "add-subtract",
    level: 1,
    say: "A tiny plane has 10 seats. 7 bugs get on and sit down. How many seats are still empty?",
    otherWay:
      "There are 10 seats on a plane for bugs. 7 of them have a bug. How many more bugs can sit down?",
    picture: { kind: "tenFrame", filled: 7 },
    expected: { kind: "number", value: 3 },
    sum: "10-7",
    hint: "Each dot is a bug in a seat. Count the boxes with no dot.",
    answer: "3 seats are empty, because 7 and 3 make 10.",
    lesson: {
      open: "That's fine. We have a whole plane of bugs to help us. Each dot in the picture is a bug in a seat.",
      openAgain:
        "Here is another way. Hold up 10 fingers. Each finger is a seat. Fold a finger down for each bug that sits. The fingers still up are the empty seats.",
      steps: [
        {
          ask: {
            say: "The plane has 10 seats, and 9 bugs are on it. How many seats are empty?",
            picture: { kind: "tenFrame", filled: 9 },
            expected: { kind: "number", value: 1 },
          },
          hint: "Look for a box with no dot in it.",
          answer: "Just 1 seat is empty. 9 and 1 make 10.",
        },
        {
          ask: {
            say: "A bug gets off, so now there are 8 bugs. How many of the 10 seats are empty now?",
            picture: { kind: "tenFrame", filled: 8 },
            expected: { kind: "number", value: 2 },
          },
          hint: "Point at each box with no dot, and count.",
          answer: "2 seats are empty. 8 and 2 make 10.",
        },
        {
          ask: {
            say: "Most of the bugs get off, and only 2 are left. How many of the 10 seats are empty now?",
            picture: { kind: "tenFrame", filled: 2 },
            expected: { kind: "number", value: 8 },
          },
          hint: "Point at each box with no dot, and count.",
          answer:
            "8 seats are empty. 2 and 8 make 10. The full seats and the empty seats always make 10.",
        },
      ],
    },
    checks: [
      {
        say: "A little boat has 10 seats. 6 frogs hop in and sit down. How many seats are empty?",
        picture: { kind: "tenFrame", filled: 6 },
        expected: { kind: "number", value: 4 },
      },
      {
        say: "A box can hold 10 shells. It has 4 shells in it. How many more shells will fit?",
        picture: { kind: "tenFrame", filled: 4 },
        expected: { kind: "number", value: 6 },
      },
    ],
    samples: {
      right: [
        "three",
        "3",
        "three seats",
        "um there's ten and seven bugs are sitting so so there's three left",
      ],
      wrong: ["seven", "seventeen", "four"],
    },
  },
];
