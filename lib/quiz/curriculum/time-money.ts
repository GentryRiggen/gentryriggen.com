import type { Question } from "../types";
import { tapAsk, tapPicture } from "./choices";

export const TIME_MONEY: Question[] = [
  {
    id: "time-money-2-001",
    skill: "time-money",
    level: 2,
    say: "The ship sails at the time on this clock. What time is that?",
    otherWay: "Look at both hands on the clock. What time do they show?",
    picture: { kind: "clock", hour: 7, minute: 30 },
    expected: {
      kind: "phrase",
      accept: [
        "7:30",
        "730",
        "seven thirty",
        "7 thirty",
        "it's 7:30",
        "it's seven thirty",
        "half past seven",
        "half past 7",
        "half after seven",
        "30 minutes past 7",
        "thirty minutes past seven",
        "thirty minutes after seven",
      ],
      mustInclude:
        "Says 7:30, in any way. The hour must be 7 and the minutes 30.",
      commonMistakes: ["8:30", "7 o'clock", "seven six", "6:35", "7:06"],
    },
    hint: "The short hand tells the hour it has already passed. The long hand has gone halfway around.",
    answer:
      "It is seven thirty. The short hand has passed the 7, and the long hand is halfway around.",
    lesson: {
      open: "Clocks take a while to learn, because two hands are talking at once. Let's listen to them one at a time.",
      openAgain:
        "Here is another way. Think of the clock as a round pie. When the long hand points straight down, half of the pie is gone, so we say thirty. The short hand is in a gap between two numbers. Go back to the number it just left. That is the hour, and you say it first.",
      steps: [
        {
          ask: {
            say: "The long hand starts each hour at the top. Now it points straight down. How far around the clock has it gone?",
            picture: { kind: "clock", hour: 7, minute: 30 },
            expected: {
              kind: "phrase",
              accept: [
                "half",
                "halfway",
                "half way",
                "half of it",
                "half of the way",
                "half the way",
                "halfway around",
                "half way around",
                "half the clock",
                "half a circle",
                "thirty minutes",
                "30 minutes",
                "to the 6",
                "to the six",
              ],
              mustInclude:
                "Says half, thirty minutes, down to the 6, or to the bottom.",
              commonMistakes: ["all the way", "a little bit", "to the 7"],
            },
          },
          hint: "Think of cutting a round pie from top to bottom. How much is on each side?",
          answer: "It has gone halfway around.",
        },
        {
          ask: {
            say: "Each big number is 5 minutes for the long hand. Count by fives from the 1 down to the 6. How many minutes?",
            picture: { kind: "clock", hour: 7, minute: 30 },
            expected: { kind: "number", value: 30 },
          },
          hint: "Touch the numbers as you go. 5, 10, 15. Keep going until you touch the 6.",
          answer: "It is 30 minutes. That is half of an hour.",
        },
        {
          ask: {
            say: "Now the short hand. It sits between two numbers. Which number did it already go past?",
            picture: { kind: "clock", hour: 7, minute: 30 },
            expected: { kind: "number", value: 7 },
          },
          hint: "Clock hands go the way the numbers count up. Which of the two did it reach first?",
          answer:
            "It went past the 7. It hasn't reached the 8, so the hour is 7.",
        },
      ],
    },
    checks: [
      {
        say: "The space bugs eat lunch at the time on this clock. What time is that?",
        picture: { kind: "clock", hour: 10, minute: 30 },
        expected: {
          kind: "phrase",
          accept: [
            "10:30",
            "1030",
            "ten thirty",
            "10 thirty",
            "it's 10:30",
            "it's ten thirty",
            "half past ten",
            "half past 10",
            "half after ten",
          ],
          mustInclude: "Says 10:30, in any way.",
          commonMistakes: ["11:30", "10 o'clock", "ten six", "6:50"],
        },
      },
      {
        say: "The plane lands at the time on this clock. What time is that?",
        picture: { kind: "clock", hour: 1, minute: 30 },
        expected: {
          kind: "phrase",
          accept: [
            "1:30",
            "130",
            "one thirty",
            "1 thirty",
            "it's 1:30",
            "it's one thirty",
            "half past one",
            "half past 1",
            "half after one",
          ],
          mustInclude: "Says 1:30, in any way.",
          commonMistakes: ["2:30", "1 o'clock", "one six", "6:05"],
        },
      },
    ],
    samples: {
      right: [
        "seven thirty",
        "7:30",
        "half past seven",
        "the little one is on um after the seven and the big one's on the six so it's seven thirty",
      ],
      wrong: ["eight thirty", "seven o'clock", "seven six"],
    },
  },
  {
    id: "time-money-1-001",
    skill: "time-money",
    level: 1,
    ...tapPicture("The ship sails at 3 o'clock. Which clock shows that?", [
      ["9:00", { kind: "clock", hour: 9, minute: 0 }],
      ["12:15", { kind: "clock", hour: 12, minute: 15 }],
      ["4:00", { kind: "clock", hour: 4, minute: 0 }],
      ["*3:00", { kind: "clock", hour: 3, minute: 0 }],
    ]),
    otherWay: "One of these clocks says 3 o'clock. Can you find it?",
    hint: "The short hand tells the hour. At every o'clock time, the long hand points straight up.",
    answer:
      "At 3 o'clock, the short hand points to the 3 and the long hand points straight up.",
    lesson: {
      open: "A clock has two hands, and it's easy to mix them up. Let's look at one hand at a time.",
      openAgain:
        "Here is another way. The short hand is slow, but it has the big job. It tells the hour, so find it first and read its number. Then make sure the long hand is all the way at the top.",
      steps: [
        {
          ask: tapAsk(
            "This clock says 5 o'clock. Which number is the long hand pointing to?",
            ["5", "6", "*12"],
            { picture: { kind: "clock", hour: 5, minute: 0 } }
          ),
          hint: "Find the hand that reaches almost to the edge. Follow it to its number.",
          answer:
            "The long hand points to the 12, right at the top. It does that at every o'clock time.",
        },
        {
          ask: tapAsk(
            "Here is a new clock. Which number is the short hand pointing to?",
            ["*8", "12", "4"],
            { picture: { kind: "clock", hour: 8, minute: 0 } }
          ),
          hint: "Find the hand that is not as long. Follow it to its number.",
          answer: "The short hand points to the 8, so the hour is 8.",
        },
        {
          ask: tapAsk(
            "Now read both hands on this clock. What time is it?",
            ["12 o'clock", "*2 o'clock", "10 o'clock"],
            { picture: { kind: "clock", hour: 2, minute: 0 } }
          ),
          hint: "The short hand is the one that tells the hour.",
          answer:
            "It is 2 o'clock. The short hand tells the hour, and it points to the 2.",
        },
      ],
    },
    prove: tapPicture(
      "The pet shop opens at 7 o'clock. Which clock shows that?",
      [
        ["*7:00", { kind: "clock", hour: 7, minute: 0 }],
        ["5:00", { kind: "clock", hour: 5, minute: 0 }],
        ["7:30", { kind: "clock", hour: 7, minute: 30 }],
        ["12:35", { kind: "clock", hour: 12, minute: 35 }],
      ]
    ),
    checks: [
      tapPicture("The plane lands at 10 o'clock. Which clock shows that?", [
        ["12:50", { kind: "clock", hour: 12, minute: 50 }],
        ["*10:00", { kind: "clock", hour: 10, minute: 0 }],
        ["2:00", { kind: "clock", hour: 2, minute: 0 }],
        ["11:00", { kind: "clock", hour: 11, minute: 0 }],
      ]),
      tapPicture(
        "The bugs have a snack at 4 o'clock. Which clock shows that?",
        [
          ["8:00", { kind: "clock", hour: 8, minute: 0 }],
          ["12:20", { kind: "clock", hour: 12, minute: 20 }],
          ["4:30", { kind: "clock", hour: 4, minute: 30 }],
          ["*4:00", { kind: "clock", hour: 4, minute: 0 }],
        ]
      ),
      tapPicture("The rocket takes off at 1 o'clock. Which clock shows that?", [
        ["11:00", { kind: "clock", hour: 11, minute: 0 }],
        ["2:00", { kind: "clock", hour: 2, minute: 0 }],
        ["*1:00", { kind: "clock", hour: 1, minute: 0 }],
        ["12:05", { kind: "clock", hour: 12, minute: 5 }],
      ]),
    ],
  },
];
