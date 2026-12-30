import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const GRADE_3_NUMBERS: Question[] = [
  {
    id: "add-subtract-5-003",
    skill: "add-subtract",
    level: 5,
    ...tapAsk(
      "One school has 412 kids, and another school has 289. About how many kids is that together?",
      ["500", "600", "*700", "800"]
    ),
    otherWay: "You add 412 and 289. Which of these numbers comes the closest?",
    hint: "Take the closest hundred for each number, and add those.",
    answer: "About 700. 412 is close to 400, and 289 is close to 300.",
    lesson: {
      open: "About means you don't need every last one. You just want to be close, and that's a lot faster.",
      openAgain:
        "Here is another way. Draw a line with all the hundreds on it. Put a dot where each number goes, and slide it to the closest hundred. Now you have easy numbers to work with.",
      steps: [
        {
          ask: tapAsk("Which hundred is 412 closest to?", [
            "300",
            "*400",
            "500",
          ]),
          hint: "It's just a little bit past one of them.",
          answer: "400. It's only 12 away.",
        },
        {
          ask: tapAsk("Which hundred is 289 closest to?", [
            "*300",
            "200",
            "100",
          ]),
          hint: "How far is it to the next hundred? And how far is it back to the last one?",
          answer: "300. It's only 11 away, and 200 is 89 away.",
        },
        {
          ask: tapAsk("Now you have easy numbers. How much is 400 and 300?", [
            "500",
            "600",
            "*700",
          ]),
          hint: "Add the hundreds. 4 hundreds and 3 hundreds.",
          answer: "700. The two schools have about that many kids.",
        },
      ],
    },
    prove: tapAsk(
      "A truck brings 598 red bricks and 203 brown ones. About how many bricks is that?",
      ["600", "700", "*800", "900"]
    ),
    checks: [
      tapAsk("About how much is 791 take away 302?", [
        "300",
        "400",
        "*500",
        "600",
      ]),
      tapAsk("About how much is 188 and 211?", ["300", "*400", "500", "600"]),
      tapAsk("About how much is 905 take away 598?", [
        "100",
        "200",
        "*300",
        "400",
      ]),
    ],
  },
  {
    id: "add-subtract-5-004",
    skill: "add-subtract",
    level: 5,
    say: "A garden is 8 feet long and 5 feet wide. Zora walks all the way around the edge, one time. How many feet does she walk?",
    otherWay:
      "You want to put a fence around a garden. It's 8 feet long and 5 feet wide. How many feet of fence do you need?",
    expected: { kind: "number", value: 26 },
    sum: "8+5+8+5",
    hint: "How many sides does a garden like that have? You need all of them.",
    answer: "26 feet. She walks 8, then 5, then 8 again, and then 5 again.",
    lesson: {
      open: "Let's walk around a few gardens, one side at a time.",
      openAgain:
        "Here is another way. Draw the garden, and write a number on every side. Sides across from each other are just as long. Put your finger on a corner, and add each side as you go past it, until you are back at that corner.",
      steps: [
        {
          ask: {
            say: "A tiny garden is 3 feet long and 2 feet wide. Zora walks along one long side and one short side. How many feet is that?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Add the two sides.",
          answer: "5 feet. Now she is halfway around.",
        },
        {
          ask: {
            say: "She goes on around the same tiny garden, until she is back where she started. How many feet is it all the way around?",
            expected: { kind: "number", value: 10 },
          },
          hint: "She still has another long side and another short side to go.",
          answer: "10 feet. 3 and 2 and 3 and 2.",
        },
        {
          ask: {
            say: "A square garden has 4 sides, and each side is 6 feet long. How many feet is it all the way around?",
            expected: { kind: "number", value: 24 },
          },
          hint: "Add the same number for every side.",
          answer: "24 feet. 6 and 6 and 6 and 6.",
        },
      ],
    },
    checks: [
      {
        say: "A rug is 10 feet long and 6 feet wide. How many feet is it all the way around the edge?",
        expected: { kind: "number", value: 32 },
      },
      {
        say: "A sail has 3 sides. They are 7 feet, 7 feet and 4 feet long. How many feet is it all the way around the edge?",
        expected: { kind: "number", value: 18 },
      },
    ],
    samples: {
      right: [
        "twenty six",
        "26",
        "26 feet",
        "eight and five is thirteen and um another thirteen so twenty six",
      ],
      wrong: ["thirteen", "forty", "twenty one"],
    },
  },
  {
    id: "add-subtract-6-002",
    skill: "add-subtract",
    level: 6,
    say: "Zora has to work out 500 take away 198. She does 502 take away 200, and she gets the right answer. Why does that work?",
    otherWay: "Why is 500 take away 198 the same as 502 take away 200?",
    expected: {
      kind: "open",
      accept: [
        "she added 2 to both",
        "she added 2 to both numbers",
        "she adds 2 to both",
        "she put 2 on both",
        "you add 2 to both",
        "you add the same to both",
        "you add the same thing to both",
        "she added the same to both",
        "she added the same thing to both",
        "both went up 2",
        "both go up 2",
        "both went up by 2",
        "both go up by 2",
        "they both went up 2",
        "they both go up 2",
        "both are 2 more",
        "they're both 2 more",
        "they're the same distance apart",
        "they are the same distance apart",
        "they're just as far apart",
        "they're still just as far apart",
        "the gap is the same",
        "the gap stays the same",
        "the difference is the same",
        "the difference stays the same",
      ],
      mustInclude:
        "Says that both numbers went up by the same amount, by 2, or that they are still just as far apart.",
      commonMistakes: [
        "200 is easier",
        "200 is close to 198",
        "she got lucky",
        "she added 2",
        "it doesn't work",
      ],
    },
    hint: "How did 198 turn into 200? And how did 500 turn into 502?",
    answer:
      "Both numbers went up by 2. So they are still just as far apart, and the answer is the same.",
    lesson: {
      open: "Taking away can mean finding out how far apart two numbers are. Let's slide them along, and see what happens.",
      openAgain:
        "Here is another way. Two kids stand on a stairway. They both climb the same number of steps. Are there more steps between them now, or fewer, or just as many? Think about it with numbers.",
      steps: [
        {
          ask: {
            say: "How far apart are 4 and 10?",
            expected: { kind: "number", value: 6 },
          },
          hint: "Start at 4, and count up to 10.",
          answer: "6. 10 take away 4 is 6.",
        },
        {
          ask: tapAsk(
            "Both of those numbers go up by 1. Now they are 5 and 11. How far apart are they now?",
            ["5", "7", "*6"]
          ),
          hint: "Start at 5, and count up to 11.",
          answer: "Still 6. They moved, but they moved together.",
        },
        {
          ask: {
            say: "What is 502 take away 200?",
            expected: { kind: "number", value: 302 },
          },
          hint: "Only the hundreds change.",
          answer: "302. 200 is an easy number to take away.",
        },
      ],
    },
    checks: [
      {
        say: "Idris has to work out 81 take away 29. He does 82 take away 30, and he gets the right answer. Why does that work?",
        expected: {
          kind: "open",
          accept: [
            "he added 1 to both",
            "he added 1 to both numbers",
            "he added one to both",
            "he adds 1 to both",
            "he put 1 on both",
            "you add 1 to both",
            "you add the same to both",
            "he added the same to both",
            "he added the same thing to both",
            "both went up 1",
            "both go up 1",
            "both went up by 1",
            "both go up by 1",
            "they both went up 1",
            "they both go up 1",
            "both are 1 more",
            "they're both 1 more",
            "they're the same distance apart",
            "they're just as far apart",
            "they're still just as far apart",
            "the gap is the same",
            "the gap stays the same",
            "the difference is the same",
          ],
          mustInclude:
            "Says that both numbers went up by the same amount, by 1, or that they are still just as far apart.",
          commonMistakes: [
            "30 is easier",
            "30 is close to 29",
            "he got lucky",
            "he added 1",
          ],
        },
      },
      {
        say: "Hugo has to work out 63 take away 28. He does 63 take away 30, and he says it's 33. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "he took away 2 too many",
            "he took away 2 too much",
            "he took 2 too many",
            "he took 2 too much",
            "he took away too much",
            "he took away too many",
            "he has to add 2",
            "he has to add 2 back",
            "he should add 2",
            "he has to put 2 back",
            "he didn't add 2 to both",
            "he only changed one number",
            "he only changed the 28",
            "he didn't change the 63",
            "he forgot to change the 63",
            "he should do 65 take away 30",
            "it's 35",
            "it should be 35",
            "35",
            "it has to be 35",
          ],
          mustInclude:
            "Says that he took away 2 too many, that he only changed one of the numbers, or that it should be 35.",
          commonMistakes: [
            "it's 31",
            "he should take away 2 more",
            "he's right",
            "he can't use 30",
          ],
        },
      },
    ],
    samples: {
      right: [
        "cause she made both of them two bigger",
        "they're still the same far apart",
        "she put two on both numbers",
        "um you add two to each one so nothing changes",
      ],
      wrong: [
        "because two hundred is easier",
        "she got lucky",
        "it's three hundred",
      ],
    },
  },
  {
    id: "add-subtract-6-003",
    skill: "add-subtract",
    level: 6,
    say: "260 pounds and 140 pounds are on one end of a seesaw. 300 pounds are on the other end. How many more pounds does that end need, so that both ends are the same?",
    otherWay:
      "260 and 140 is the same as 300 and some other number. What is the other number?",
    expected: { kind: "number", value: 100 },
    sum: "260+140-300",
    hint: "Work out the full side first. Then look at how far the other side has to go.",
    answer: "100 pounds. 260 and 140 make 400, and 300 and 100 also make 400.",
    lesson: {
      open: "Both ends have to weigh the same. Let's start with a very small seesaw.",
      openAgain:
        "Here is another way. Draw two bars that are just as long. Cut the first one into the two parts you know. Cut the other one into the part you know, and the part you don't. How long does that last part have to be?",
      steps: [
        {
          ask: {
            say: "A tiny seesaw has 7 and 5 on one end, and 10 on the other end. How much more does the 10 need?",
            expected: { kind: "number", value: 2 },
          },
          hint: "First, work out 7 and 5.",
          answer: "2. 7 and 5 make 12, and so do 10 and 2.",
        },
        {
          ask: {
            say: "Now the big one. What is 260 and 140?",
            expected: { kind: "number", value: 400 },
          },
          hint: "60 and 40 make a full hundred.",
          answer: "400. 200 and 100 is 300, and 60 and 40 is one more hundred.",
        },
        {
          ask: {
            say: "150 and 150 is on one end, and 280 is on the other end. How much more does the 280 need?",
            expected: { kind: "number", value: 20 },
          },
          hint: "First, work out 150 and 150.",
          answer: "20. 150 and 150 make 300, and so do 280 and 20.",
        },
      ],
    },
    checks: [
      {
        say: "350 and some other number is the same as 200 and 200. What is the other number?",
        expected: { kind: "number", value: 50 },
      },
      {
        say: "700 take away some number is the same as 250 and 250. What is the number?",
        expected: { kind: "number", value: 200 },
      },
    ],
    samples: {
      right: [
        "one hundred",
        "100",
        "100 pounds",
        "so it's four hundred on that side um so one hundred more",
      ],
      wrong: ["four hundred", "seven hundred", "one hundred twenty"],
    },
  },
  {
    id: "add-subtract-6-004",
    skill: "add-subtract",
    level: 6,
    say: "Two numbers make 500 together. One of them is more than 100 and less than 200. What could the two numbers be? Give me an example.",
    otherWay:
      "You split 500 beads into two piles. The small pile has more than 100 beads, but less than 200. How many could be in each pile?",
    expected: {
      kind: "open",
      accept: [
        "150 and 350",
        "350 and 150",
        "120 and 380",
        "380 and 120",
        "125 and 375",
        "375 and 125",
        "110 and 390",
        "390 and 110",
        "130 and 370",
        "370 and 130",
        "140 and 360",
        "360 and 140",
        "160 and 340",
        "340 and 160",
        "170 and 330",
        "330 and 170",
        "175 and 325",
        "325 and 175",
        "180 and 320",
        "320 and 180",
        "190 and 310",
        "310 and 190",
        "101 and 399",
        "399 and 101",
        "199 and 301",
        "301 and 199",
      ],
      mustInclude:
        "Names two numbers that make 500, with one of them between 100 and 200, such as 120 and 380.",
      commonMistakes: [
        "200 and 300",
        "100 and 400",
        "250 and 250",
        "150 and 250",
      ],
    },
    hint: "Pick the small number first. Then find out how much is missing.",
    answer:
      "It could be 150 and 350. It could also be 120 and 380. As long as they make 500, you can pick.",
    lesson: {
      open: "There are lots of right answers here. Let's pick one number, and let it tell us the other one.",
      openAgain:
        "Here is another way. Draw a long bar for the 500. Cut off a piece at one end, and write a number on it that fits the rule. The rest of the bar is your other number.",
      steps: [
        {
          ask: {
            say: "Two numbers make 500 together, and one of them is 100. What is the other one?",
            expected: { kind: "number", value: 400 },
          },
          hint: "Take 1 hundred away from 5 hundreds.",
          answer:
            "400. But the small number has to be more than 100, so let's go on.",
        },
        {
          ask: {
            say: "Now one of them is 200. What is the other one?",
            expected: { kind: "number", value: 300 },
          },
          hint: "Take 2 hundreds away from 5 hundreds.",
          answer:
            "300. The small number has to be less than 200, so it's somewhere between 100 and 200.",
        },
        {
          ask: tapAsk(
            "If one number is between 100 and 200, where does the other one have to be?",
            [
              "between 100 and 200",
              "between 200 and 300",
              "*between 300 and 400",
            ]
          ),
          hint: "Look at the other numbers you just got.",
          answer:
            "Between 300 and 400. When one goes up, the other one goes down.",
        },
      ],
    },
    checks: [
      {
        say: "Two numbers make 100 together. One of them is more than 20 and less than 30. What could the two numbers be?",
        expected: {
          kind: "open",
          accept: [
            "25 and 75",
            "75 and 25",
            "21 and 79",
            "79 and 21",
            "22 and 78",
            "78 and 22",
            "23 and 77",
            "77 and 23",
            "24 and 76",
            "76 and 24",
            "26 and 74",
            "74 and 26",
            "27 and 73",
            "73 and 27",
            "28 and 72",
            "72 and 28",
            "29 and 71",
            "71 and 29",
          ],
          mustInclude:
            "Names two numbers that make 100, with one of them between 20 and 30, such as 24 and 76.",
          commonMistakes: ["20 and 80", "30 and 70", "50 and 50", "25 and 65"],
        },
      },
      {
        say: "Two numbers make 1,000 together. One of them is more than 600 and less than 700. What could the two numbers be?",
        expected: {
          kind: "open",
          accept: [
            "650 and 350",
            "350 and 650",
            "610 and 390",
            "390 and 610",
            "620 and 380",
            "380 and 620",
            "630 and 370",
            "370 and 630",
            "640 and 360",
            "360 and 640",
            "660 and 340",
            "340 and 660",
            "670 and 330",
            "330 and 670",
            "680 and 320",
            "320 and 680",
            "690 and 310",
            "310 and 690",
            "625 and 375",
            "375 and 625",
            "675 and 325",
            "325 and 675",
          ],
          mustInclude:
            "Names two numbers that make 1000, with one of them between 600 and 700, such as 620 and 380.",
          commonMistakes: [
            "600 and 400",
            "700 and 300",
            "500 and 500",
            "650 and 250",
          ],
        },
      },
    ],
    samples: {
      right: [
        "one fifty and three fifty",
        "120 and 380",
        "um one hundred ninety nine and three hundred one",
        "110 and then 390",
      ],
      wrong: ["200 and 300", "just 150", "250 and 250"],
    },
  },
  {
    id: "place-value-5-002",
    skill: "place-value",
    level: 5,
    ...tapAsk(
      "You round each of these numbers to the nearest ten. Which one turns into 70?",
      ["62", "78", "*68", "76"]
    ),
    otherWay: "Which of these numbers is closer to 70 than to any other ten?",
    hint: "For each number, ask how far it is up to the next ten, and how far it is back down.",
    answer: "68. It's only 2 away from 70.",
    lesson: {
      open: "To round to the nearest ten, a number has to know its neighbors. Let's find them.",
      openAgain:
        "Here is another way. Think of a road with a bus stop at every ten. A number stands somewhere on the road, and it walks to the closest stop. If it's right in the middle, it walks up.",
      steps: [
        {
          ask: tapAsk("Which two tens does 68 come between?", [
            "50 and 60",
            "*60 and 70",
            "70 and 80",
          ]),
          hint: "Count by tens, and stop when you have gone past 68.",
          answer: "60 and 70. Those are the two it can round to.",
        },
        {
          ask: tapAsk("How far is it from 68 up to 70?", ["*2", "8", "12"]),
          hint: "Start at 68, and count up until you say 70.",
          answer: "2. And it's 8 back to 60, so 70 is closer.",
        },
        {
          ask: tapAsk("What do you get when you round 83 to the nearest ten?", [
            "90",
            "70",
            "*80",
          ]),
          hint: "Is it closer to the ten below it, or to the ten above it?",
          answer: "80. It's 3 away from 80, and 7 away from 90.",
        },
      ],
    },
    prove: tapAsk(
      "You round each of these numbers to the nearest ten. Which one turns into 40?",
      ["34", "*43", "46", "49"]
    ),
    checks: [
      tapAsk(
        "You round each of these numbers to the nearest hundred. Which one turns into 300?",
        ["*320", "240", "380", "365"]
      ),
      tapAsk(
        "You round each of these numbers to the nearest ten. Which one turns into 90?",
        ["84", "97", "96", "*88"]
      ),
      tapAsk(
        "You round each of these numbers to the nearest hundred. Which one turns into 600?",
        ["690", "540", "*580", "670"]
      ),
    ],
  },
  {
    id: "place-value-5-003",
    skill: "place-value",
    level: 5,
    say: "A store gets 4 boxes of chalk, with 30 sticks in each box. How many sticks of chalk is that?",
    otherWay: "What is 4 times 30?",
    expected: { kind: "number", value: 120 },
    sum: "4*30",
    hint: "30 is 3 tens. So how many tens do you have in all?",
    answer: "120. 4 times 3 tens is 12 tens, and that's 120.",
    lesson: {
      open: "Tens are easy to count, just like apples. Let's count tens.",
      openAgain:
        "Here is another way. Think of dimes. 30 cents is 3 dimes. Put down 3 dimes for every box, and count the dimes first. Then ask what all of them are worth.",
      steps: [
        {
          ask: {
            say: "2 boxes have 30 sticks in each. How many sticks is that?",
            expected: { kind: "number", value: 60 },
          },
          hint: "What is 30 and 30?",
          answer: "60. 3 tens and 3 tens is 6 tens.",
        },
        {
          ask: {
            say: "How many tens are there in 4 times 3 tens?",
            expected: { kind: "number", value: 12 },
          },
          hint: "Think of 4 times 3 apples. Now they are tens.",
          answer: "12 tens. It works just like 4 times 3.",
        },
        {
          ask: {
            say: "What number is 11 tens?",
            expected: { kind: "number", value: 110 },
          },
          hint: "10 tens make a hundred. Then there is one more ten.",
          answer: "110. So 12 tens is just one more ten than that.",
        },
      ],
    },
    checks: [
      {
        say: "3 buses have 50 seats each. How many seats is that?",
        expected: { kind: "number", value: 150 },
      },
      { say: "What is 5 times 40?", expected: { kind: "number", value: 200 } },
    ],
    samples: {
      right: [
        "one hundred twenty",
        "120",
        "120 sticks",
        "four times three is twelve so um it's one hundred twenty",
      ],
      wrong: ["twelve", "thirty four", "seventy"],
    },
  },
  {
    id: "place-value-5-004",
    skill: "place-value",
    level: 5,
    say: "Idris rounds 598 to the nearest hundred, and he gets 500. He says that's because it starts with a 5. What did he get wrong?",
    otherWay:
      "Somebody says that the closest hundred to 598 is 500. How do you know that it isn't?",
    expected: {
      kind: "open",
      accept: [
        "it's closer to 600",
        "it's 600",
        "it should be 600",
        "600",
        "it's almost 600",
        "it's really close to 600",
        "it's only 2 away from 600",
        "it's 2 away from 600",
        "it's 2 less than 600",
        "600 is closer",
        "598 is closer to 600",
        "598 is almost 600",
        "it's 98 away from 500",
        "he has to look at the next number",
        "he has to look at the 9",
        "he has to look at the tens",
        "he didn't look at the tens",
        "he didn't look at the 9",
        "he should round up",
        "he has to round up",
        "98 is almost 100",
        "98 is almost a hundred",
      ],
      mustInclude:
        "Says that it is closer to 600, that it should be 600, or that he has to look at the tens, too.",
      commonMistakes: [
        "it's 590",
        "he's right",
        "it's closer to 500",
        "it should be 400",
      ],
    },
    hint: "Which two hundreds does it come between? How far is it from each of them?",
    answer:
      "598 is closest to 600. It's only 2 away from 600, and it's 98 away from 500.",
    lesson: {
      open: "The first digit doesn't tell you everything. Let's look at how far it is.",
      openAgain:
        "Here is another way. Think of a hill between two hundreds, with the top right in the middle. Is your number past the top? Then it rolls down on the other side.",
      steps: [
        {
          ask: {
            say: "You are at 598, and you count up. How many more is it until you get to the next hundred?",
            expected: { kind: "number", value: 2 },
          },
          hint: "What comes after 598? Keep going.",
          answer: "2. 599, and then you are there.",
        },
        {
          ask: {
            say: "Now you go from 598 back down to 500. How far is that?",
            expected: { kind: "number", value: 98 },
          },
          hint: "How much bigger is 598 than 500?",
          answer: "98. That's a very long way back.",
        },
        {
          ask: tapAsk(
            "Which number is right in the middle between 500 and 600?",
            ["505", "*550", "595"]
          ),
          hint: "It has to be just as far from both of them.",
          answer: "550. 598 is far past the middle.",
        },
      ],
    },
    checks: [
      {
        say: "Rosa rounds 96 to the nearest ten, and she gets 90. She says that's because it has 9 tens. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's closer to 100",
            "it's 100",
            "it should be 100",
            "100",
            "it's almost 100",
            "it's only 4 away from 100",
            "it's 4 away from 100",
            "100 is closer",
            "96 is closer to 100",
            "it's 6 away from 90",
            "she has to look at the ones",
            "she didn't look at the ones",
            "she has to look at the 6",
            "she didn't look at the 6",
            "she should round up",
            "she has to round up",
            "6 is more than 5",
          ],
          mustInclude:
            "Says that it is closer to 100, that it should be 100, or that she has to look at the ones, too.",
          commonMistakes: [
            "it's 95",
            "she's right",
            "it's closer to 90",
            "it should be 80",
          ],
        },
      },
      {
        say: "Hugo rounds 207 to the nearest hundred, and he gets 300. He says that's because it's past 200. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's closer to 200",
            "it should be 200",
            "it's almost 200",
            "it's only 7 away from 200",
            "it's 7 away from 200",
            "it's only 7 more than 200",
            "200 is closer",
            "207 is closer to 200",
            "it's 93 away from 300",
            "it's really far from 300",
            "it's far away from 300",
            "300 is too far",
            "he should round down",
            "he has to round down",
            "it's not in the middle yet",
            "it's not past the middle",
            "it's not past 250",
          ],
          mustInclude:
            "Says that it is closer to 200, that it should be 200, or that 300 is much farther away.",
          commonMistakes: [
            "it's 210",
            "he's right",
            "it's closer to 300",
            "it should be 400",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it's really close to six hundred",
        "six hundred is closer",
        "he forgot to look at the tens um it's nearly six hundred",
        "because it's just two more to six hundred",
      ],
      wrong: [
        "he's right it starts with five",
        "it should be five ninety",
        "it's four hundred",
      ],
    },
  },
  {
    id: "place-value-6-003",
    skill: "place-value",
    level: 6,
    ...tapAsk("Which number is the same as 2 hundreds, 13 tens and 5 ones?", [
      "2,135",
      "235",
      "*335",
      "353",
    ]),
    otherWay:
      "You have 2 boxes of 100 pens, 13 boxes of 10 pens, and 5 loose pens. How many pens is that?",
    hint: "You have more than 10 tens. What can you trade them for?",
    answer:
      "335. 10 of the tens make another hundred. So it's 3 hundreds, 3 tens and 5 ones.",
    lesson: {
      open: "13 tens don't fit in the tens place, so we have to trade some of them.",
      openAgain:
        "Here is another way. Think of money. A hundred is a 100 dollar bill, and a ten is a 10 dollar bill. How much are all your tens worth? Put that with the hundreds, and then add the ones.",
      steps: [
        {
          ask: tapAsk(
            "You have 10 tens, and you trade them in. What do you get for them?",
            ["*1 hundred", "10 hundreds", "1 ten"]
          ),
          hint: "Count by tens, 10 times.",
          answer: "1 hundred. 10 tens are worth 100.",
        },
        {
          ask: tapAsk("What number is 13 tens?", ["13", "*130", "103"]),
          hint: "10 of them make a hundred. How many tens are left over?",
          answer: "130. That's 1 hundred and 3 tens.",
        },
        {
          ask: tapAsk("How much is 200 and 130?", ["*330", "230", "213"]),
          hint: "Add the hundreds first. The tens stay just as they are.",
          answer: "330. Now only the ones are missing.",
        },
      ],
    },
    prove: tapAsk(
      "Which number is the same as 4 hundreds, 11 tens and 2 ones?",
      ["*512", "412", "4,112", "521"]
    ),
    checks: [
      tapAsk("Which number is the same as 1 hundred, 15 tens and 3 ones?", [
        "153",
        "1,153",
        "235",
        "*253",
      ]),
      tapAsk("Which number is the same as 3 hundreds, 12 tens and no ones?", [
        "312",
        "*420",
        "320",
        "3,120",
      ]),
      tapAsk("Which number is the same as 5 hundreds, 2 tens and 14 ones?", [
        "524",
        "5,214",
        "*534",
        "543",
      ]),
    ],
  },
  {
    id: "place-value-6-004",
    skill: "place-value",
    level: 6,
    say: "I'm thinking of a number between 400 and 500. When you round it to the nearest hundred, you get 500. What could my number be?",
    otherWay:
      "Tell me a number that is less than 500, but turns into 500 when you round it to the nearest hundred.",
    expected: {
      kind: "open",
      accept: [
        "450",
        "451",
        "455",
        "460",
        "465",
        "470",
        "475",
        "480",
        "485",
        "489",
        "490",
        "495",
        "498",
        "499",
        "it's 450",
        "it's 460",
        "it's 475",
        "it's 480",
        "it's 490",
        "it's 499",
      ],
      mustInclude: "Names a number from 450 to 499.",
      commonMistakes: ["410", "425", "430", "440", "449", "501"],
    },
    hint: "Which numbers are closer to 500 than to 400?",
    answer:
      "It could be 480. Every number from 450 to 499 works. The numbers below 450 are closer to 400.",
    lesson: {
      open: "Let's find out where the numbers stop going down, and start going up.",
      openAgain:
        "Here is another way. Draw a line, and write 400 at one end and 500 at the other end. Put a mark right in the middle. The numbers on one side go to 400, and the numbers on the other side go to 500.",
      steps: [
        {
          ask: tapAsk(
            "You round 420 to the nearest hundred. What do you get?",
            ["*400", "500", "300"]
          ),
          hint: "Is it closer to the hundred below it, or to the hundred above it?",
          answer: "400. It's 20 away from 400, and 80 away from 500.",
        },
        {
          ask: {
            say: "Which number is right in the middle between 400 and 500?",
            expected: { kind: "number", value: 450 },
          },
          hint: "Half of a hundred is 50.",
          answer:
            "450. It's 50 away from both of them. When a number is right in the middle, we round up.",
        },
        {
          ask: tapAsk("Which of these numbers is past the middle?", [
            "408",
            "*461",
            "444",
          ]),
          hint: "The middle is 450.",
          answer: "461. So it goes up when you round it.",
        },
      ],
    },
    checks: [
      {
        say: "I'm thinking of a number between 70 and 80. When you round it to the nearest ten, you get 70. What could my number be?",
        expected: {
          kind: "open",
          accept: [
            "71",
            "72",
            "73",
            "74",
            "it's 71",
            "it's 72",
            "it's 73",
            "it's 74",
            "71 or 72",
            "73 or 74",
          ],
          mustInclude: "Names a number from 71 to 74.",
          commonMistakes: ["75", "76", "78", "79", "69"],
        },
      },
      {
        say: "I'm thinking of a number between 200 and 300. When you round it to the nearest hundred, you get 200. What could my number be?",
        expected: {
          kind: "open",
          accept: [
            "201",
            "205",
            "210",
            "215",
            "220",
            "225",
            "230",
            "240",
            "245",
            "249",
            "it's 210",
            "it's 220",
            "it's 230",
            "it's 240",
          ],
          mustInclude: "Names a number from 201 to 249.",
          commonMistakes: ["250", "260", "275", "290", "299", "199"],
        },
      },
    ],
    samples: {
      right: [
        "four eighty",
        "499",
        "um four hundred seventy",
        "it could be four hundred ninety five",
      ],
      wrong: ["four ten", "five oh one", "four forty"],
    },
  },
  {
    id: "multiply-divide-5-003",
    skill: "multiply-divide",
    level: 5,
    say: "A floor is 8 feet long and 5 feet wide. Every tile is 1 foot long and 1 foot wide. How many tiles do you need to cover the floor?",
    otherWay:
      "Square tiles go on a floor in 5 rows, with 8 tiles in each row. How many tiles is that?",
    picture: { kind: "array", rows: 5, columns: 8 },
    expected: { kind: "number", value: 40 },
    sum: "5*8",
    hint: "How many tiles fit in one row? And how many rows are there?",
    answer: "40 tiles. There are 5 rows, with 8 tiles in each row.",
    lesson: {
      open: "To cover a floor, you don't have to count every tile. Let's lay one row, and see.",
      openAgain:
        "Here is another way. Draw the floor on paper with little squares on it. Color one row, and count it. Every other row has just as many squares.",
      steps: [
        {
          ask: {
            say: "A tiny floor is 4 feet long and 2 feet wide. How many tiles of 1 foot by 1 foot cover it?",
            picture: { kind: "array", rows: 2, columns: 4 },
            expected: { kind: "number", value: 8 },
          },
          hint: "There are 2 rows, and each row has 4 tiles.",
          answer: "8. 2 rows of 4.",
        },
        {
          ask: {
            say: "Another floor is 6 feet long and 3 feet wide. How many tiles cover that one?",
            picture: { kind: "array", rows: 3, columns: 6 },
            expected: { kind: "number", value: 18 },
          },
          hint: "There are 3 rows, and each row has 6 tiles.",
          answer: "18. 3 times 6 is 18.",
        },
        {
          ask: {
            say: "A floor needs 20 tiles, and there are 5 tiles in each row. How many rows is that?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Count by fives until you get to 20.",
          answer: "4 rows. 4 times 5 is 20.",
        },
      ],
    },
    checks: [
      {
        say: "A wall is 7 feet long and 3 feet high. How many tiles of 1 foot by 1 foot cover it?",
        picture: { kind: "array", rows: 3, columns: 7 },
        expected: { kind: "number", value: 21 },
      },
      {
        say: "A square rug is 4 feet long and 4 feet wide. How many squares of 1 foot by 1 foot is that?",
        picture: { kind: "array", rows: 4, columns: 4 },
        expected: { kind: "number", value: 16 },
      },
    ],
    samples: {
      right: ["forty", "40", "40 tiles", "five times eight is um forty"],
      wrong: ["thirteen", "twenty six", "forty five"],
    },
  },
  {
    id: "multiply-divide-5-004",
    skill: "multiply-divide",
    level: 5,
    say: "Which is more, 7 times 6 or 7 times 9? How can you tell, without working them out?",
    otherWay:
      "7 bags with 6 nuts in each, or 7 bags with 9 nuts in each. Which one is more? How do you know, without counting them?",
    expected: {
      kind: "open",
      accept: [
        "9 is more than 6",
        "9 is bigger than 6",
        "because 9 is more than 6",
        "because 9 is bigger than 6",
        "7 times 9 because 9 is more than 6",
        "7 times 9 because 9 is bigger",
        "the 9 is bigger",
        "9 is bigger",
        "because 9 is bigger",
        "there are more in each bag",
        "there's more in each bag",
        "there are more in each group",
        "there's more in each group",
        "because there are more in each group",
        "they both have a 7 and 9 is more than 6",
        "it's 7 groups both times and 9 is more",
        "the groups are bigger",
      ],
      mustInclude:
        "Says 7 times 9 and why: 9 is more than 6, or it is just as many groups with more in each. Working them out, 42 and 63, is fine too.",
      commonMistakes: [
        "7 times 6",
        "they're the same",
        "they're the same because they both have a 7",
      ],
    },
    hint: "The 7 is there both times. So what is different?",
    answer:
      "7 times 9. It's 7 groups both times, but the groups of 9 have more in them.",
    lesson: {
      open: "You can often see which one is more before you work anything out. Let's look at the groups.",
      openAgain:
        "Here is another way. Draw 7 circles, and put 6 dots in each. That's the first one. Now make it into the other one. Do you have to draw more dots, or rub some out?",
      steps: [
        {
          ask: tapAsk("One of these is the most. Which one is it?", [
            "3 times 4",
            "*3 times 8",
            "3 times 5",
          ]),
          hint: "It's 3 groups every time. Which groups are the biggest?",
          answer: "3 times 8. The groups are the biggest there.",
        },
        {
          ask: tapAsk("Now look at the groups again. Which one is the most?", [
            "2 times 9",
            "4 times 9",
            "*5 times 9",
          ]),
          hint: "The groups are all the same size. Which one has the most groups?",
          answer:
            "5 times 9. That's more groups, and they are all just as big.",
        },
        {
          ask: {
            say: "How many more groups are there in 5 times 9 than in 3 times 9?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Look at how many groups each one has.",
          answer:
            "2. 5 groups is 2 more than 3 groups, and there are 9 in each.",
        },
      ],
    },
    checks: [
      {
        say: "Which is more, 6 times 8 or 5 times 8? How can you tell, without working them out?",
        expected: {
          kind: "open",
          accept: [
            "6 is more than 5",
            "6 is bigger than 5",
            "because 6 is more than 5",
            "because 6 is bigger than 5",
            "6 times 8 because 6 is more than 5",
            "6 times 8 because 6 is bigger",
            "there's one more group",
            "there is one more group",
            "it's one more group",
            "it has one more group",
            "it's one more 8",
            "there's one more 8",
            "it has one more 8",
            "it's 8 more",
            "there are more groups",
            "it has more groups",
          ],
          mustInclude:
            "Says 6 times 8 and why: 6 is more than 5, or there is one more group of 8. Working them out, 48 and 40, is fine too.",
          commonMistakes: [
            "5 times 8",
            "they're the same",
            "they're the same because they both have an 8",
          ],
        },
      },
      {
        say: "Which is more, 20 divided by 2 or 20 divided by 5? How can you tell, without working them out?",
        expected: {
          kind: "open",
          accept: [
            "you share with less people",
            "you share with fewer people",
            "there are less people",
            "there are fewer people",
            "less people share",
            "fewer people share",
            "only 2 people share",
            "only 2 people share it",
            "because only 2 people share",
            "2 groups are bigger",
            "the groups are bigger when you divide by 2",
            "there are fewer groups",
            "there are less groups",
            "there's fewer groups",
            "there's less groups",
            "you get more when only 2 share",
            "everybody gets more when only 2 share",
            "20 divided by 2 because 2 is less than 5",
            "20 divided by 2 because 2 is smaller than 5",
          ],
          mustInclude:
            "Says 20 divided by 2 and why: when fewer people share, or there are fewer groups, each one gets more. Working them out, 10 and 4, is fine too.",
          commonMistakes: [
            "20 divided by 5",
            "20 divided by 5 because 5 is more than 2",
            "they're the same",
          ],
        },
      },
    ],
    samples: {
      right: [
        "seven times nine cause nine is bigger",
        "the nines have more in them",
        "it's seven bags both times but there's more in each one",
        "um nine is more than six so that one",
      ],
      wrong: [
        "seven times six",
        "they're the same because both have a seven",
        "I don't like nines",
      ],
    },
  },
  {
    id: "multiply-divide-6-002",
    skill: "multiply-divide",
    level: 6,
    say: "You know that 5 times 8 is 40. Now use that. What is 7 times 8?",
    otherWay: "5 rows of 8 is 40. What is 7 rows of 8?",
    expected: { kind: "number", value: 56 },
    sum: "7*8",
    hint: "How many more rows of 8 do you need?",
    answer: "56. 5 times 8 is 40, and 2 times 8 is 16. 40 and 16 make 56.",
    lesson: {
      open: "You can cut a hard one up into easy ones. Let's try it.",
      openAgain:
        "Here is another way. Draw 7 rows of 8 dots. Now draw a line under the first 5 rows. You know how many dots are above the line, so count only the dots below it. Then put the two parts together.",
      steps: [
        {
          ask: {
            say: "You have 5 rows, and you want 7 rows. How many more rows do you need?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Start at 5, and count up to 7.",
          answer: "2. So the 7 rows are 5 rows and 2 rows.",
        },
        {
          ask: {
            say: "What is 2 times 8?",
            picture: { kind: "array", rows: 2, columns: 8 },
            expected: { kind: "number", value: 16 },
          },
          hint: "What is 8 and 8?",
          answer: "16. That's what the 2 new rows bring.",
        },
        {
          ask: {
            say: "Here is a new one. 5 times 7 is 35. What is 6 times 7?",
            expected: { kind: "number", value: 42 },
          },
          hint: "You need just one more row of 7.",
          answer: "42. 35 and 7 more is 42.",
        },
      ],
    },
    checks: [
      {
        say: "You know that 5 times 6 is 30. What is 8 times 6?",
        expected: { kind: "number", value: 48 },
      },
      {
        say: "You know that 10 times 7 is 70. What is 9 times 7?",
        expected: { kind: "number", value: 63 },
      },
    ],
    samples: {
      right: [
        "fifty six",
        "56",
        "it's 56",
        "forty and sixteen is um fifty six",
      ],
      wrong: ["forty two", "forty eight", "fifty four"],
    },
  },
  {
    id: "multiply-divide-6-003",
    skill: "multiply-divide",
    level: 6,
    ...tapAsk("Which story goes with 12 divided by 3?", [
      "12 kids each have 3 balloons.",
      "*3 kids share 12 balloons evenly.",
      "12 balloons fly, and 3 more join them.",
      "12 balloons fly, and 3 of them pop.",
    ]),
    otherWay: "Somebody works out 12 divided by 3. What could that be about?",
    hint: "Divided by means that you split something up into equal groups.",
    answer:
      "3 kids share 12 balloons evenly. You split the 12 into 3 equal groups, and that's 4 for each kid.",
    lesson: {
      open: "Let's look at what happens in each story, and not just at the numbers.",
      openAgain:
        "Here is another way. Use blocks to act out each story. Do you split a pile up into equal groups? Do you put equal groups together? Or do some blocks just come, or go away?",
      steps: [
        {
          ask: tapAsk(
            "10 pens are split up into 2 equal piles. How would you work out how many are in a pile?",
            ["10 times 2", "10 take away 2", "*10 divided by 2"]
          ),
          hint: "Is something put together, or is it split up?",
          answer: "10 divided by 2. One pile gets split up into equal parts.",
        },
        {
          ask: tapAsk(
            "10 bags have 2 pens in each. How would you work out how many pens there are?",
            ["*10 times 2", "10 take away 2", "10 divided by 2"]
          ),
          hint: "Are the pens all together already, or do you put the bags together?",
          answer: "10 times 2. You put equal groups together.",
        },
        {
          ask: tapAsk(
            "10 pens are in a cup, and 2 of them fall out. How would you work out how many are still in there?",
            ["10 times 2", "*10 take away 2", "10 divided by 2"]
          ),
          hint: "Some pens are gone. Are there any equal groups?",
          answer: "10 take away 2. There are no equal groups in this one.",
        },
      ],
    },
    prove: tapAsk("Which story goes with 5 times 6?", [
      "*5 vans have 6 people in each.",
      "5 people ride, and 6 more get in.",
      "6 people ride, and 5 of them get out.",
      "30 people are split up into 5 vans.",
    ]),
    checks: [
      tapAsk("Which story goes with 20 divided by 4?", [
        "20 plates have 4 plums on each.",
        "20 plums are there, and 4 get eaten.",
        "*20 plums are put on 4 plates evenly.",
        "20 plums are there, and 4 more come.",
      ]),
      tapAsk("Which story goes with 9 times 2?", [
        "9 frogs sit, and 2 more jump in.",
        "*9 logs have 2 frogs on each.",
        "9 frogs sit, and 2 of them hop off.",
        "18 frogs are split up on 2 logs.",
      ]),
      tapAsk("Which story goes with 15 take away 5?", [
        "15 trees have 5 birds in each.",
        "5 trees have 15 birds in each.",
        "15 birds sit, and 5 more land.",
        "*15 birds sit, and 5 fly away.",
      ]),
    ],
  },
  {
    id: "multiply-divide-6-004",
    skill: "multiply-divide",
    level: 6,
    say: "Idris says that 6 times 0 is 6, because 0 doesn't change a number. What did he get wrong?",
    otherWay:
      "6 bags are empty. Somebody says that's 6 nuts, because 6 times 0 is 6. What is wrong with that?",
    expected: {
      kind: "open",
      accept: [
        "there are no nuts",
        "there's no nuts",
        "there aren't any nuts",
        "there's nothing in the bags",
        "there's nothing in them",
        "there is nothing in them",
        "it's nothing",
        "6 groups of nothing",
        "6 groups of nothing is nothing",
        "it's 6 groups of nothing",
        "nothing 6 times is nothing",
        "times 0 is always 0",
        "times zero is always zero",
        "he added",
        "he added them",
        "he did plus",
        "that's plus",
        "that's 6 plus 0",
        "he was adding",
        "that's only when you add",
        "that only works when you add",
      ],
      mustInclude:
        "Says that it is 0, because 6 groups of nothing is nothing, or that he added when he should have multiplied. Just zero is fine.",
      commonMistakes: ["it's 60", "he's right", "it's 1", "it's 12"],
    },
    hint: "Think of 6 bags. How much is in each bag?",
    answer:
      "6 times 0 is 0. If you have 6 bags with nothing in them, you have nothing. When you add 0, a number stays the same, but this isn't adding.",
    lesson: {
      open: "0 is a funny number to multiply by. Let's look into some bags.",
      openAgain:
        "Here is another way. Draw 6 big circles. Each one is a group. Now put 0 dots in each circle, and count the dots.",
      steps: [
        {
          ask: {
            say: "6 bags have 2 nuts in each. How many nuts is that?",
            picture: { kind: "array", rows: 6, columns: 2 },
            expected: { kind: "number", value: 12 },
          },
          hint: "Count by twos, once for each bag.",
          answer: "12. 6 times 2 is 12.",
        },
        {
          ask: {
            say: "Now there is only 1 nut in every bag. How many nuts is that?",
            picture: { kind: "array", rows: 6, columns: 1 },
            expected: { kind: "number", value: 6 },
          },
          hint: "Count the nuts, one bag at a time.",
          answer: "6. So 6 times 1 is 6.",
        },
        {
          ask: tapAsk(
            "Now somebody takes the last nut out of every bag. How many nuts are in the 6 bags?",
            ["1", "6", "*0"]
          ),
          hint: "Look into each bag, and add up what you see.",
          answer: "0. There are still 6 bags, but there are no nuts.",
        },
      ],
    },
    checks: [
      {
        say: "Rosa says that 8 times 1 is 9. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 8",
            "it should be 8",
            "the answer is 8",
            "she added",
            "she added them",
            "she did plus",
            "that's 8 plus 1",
            "that's 8 and 1",
            "8 and 1 is 9",
            "8 plus 1 is 9",
            "she added 1",
            "times 1 stays the same",
            "times 1 is always the same number",
            "it's just one 8",
            "it's 8 groups of 1",
            "she should multiply",
          ],
          mustInclude:
            "Says that it is 8, or that she added when she should have multiplied.",
          commonMistakes: ["it's 81", "she's right", "it's 1", "it's 10"],
        },
      },
      {
        say: "Hugo says that 5 times 10 is 15. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 50",
            "it should be 50",
            "the answer is 50",
            "50",
            "he added",
            "he added them",
            "he did plus",
            "that's 5 plus 10",
            "that's 5 and 10",
            "5 and 10 is 15",
            "5 plus 10 is 15",
            "it's 5 tens",
            "it's 5 groups of 10",
            "it's 5 tens and that's 50",
            "he should multiply",
            "he should count by tens",
          ],
          mustInclude:
            "Says that it is 50, or that he added when he should have multiplied.",
          commonMistakes: ["it's 510", "he's right", "it's 5", "it's 20"],
        },
      },
    ],
    samples: {
      right: [
        "it's zero",
        "six bags of nothing is nothing",
        "he did plus and not times",
        "um if there's none in the bags then there's zero",
      ],
      wrong: ["he's right it stays six", "it's sixty", "it's one"],
    },
  },
];

export const GRADE_3_NUMBERS_PAGES: Record<string, Page> = {
  "add-subtract-5-003": {
    about: "about how much 412 and 289 is",
    page: "412 and 289 is about 700.",
    doodle: "house",
  },
  "add-subtract-5-004": {
    about: "walking all the way around a garden",
    page: "8 and 5 and 8 and 5 is 26.",
    doodle: "frame",
  },
  "add-subtract-6-002": {
    about: "making a big take away easy",
    page: "When both numbers go up by 2, the answer stays the same.",
    doodle: "house",
  },
  "add-subtract-6-003": {
    about: "making both sides the same",
    page: "260 and 140 is the same as 300 and 100.",
    doodle: "boat",
  },
  "add-subtract-6-004": {
    about: "two numbers that make 500",
    page: "150 and 350 make 500.",
    doodle: "blocks",
  },
  "place-value-5-002": {
    about: "numbers that round to 70",
    page: "68 is closer to 70 than to 60.",
    doodle: "house",
  },
  "place-value-5-003": {
    about: "what 4 times 30 is",
    page: "4 times 3 tens is 12 tens.",
    doodle: "blocks",
  },
  "place-value-5-004": {
    about: "rounding 598 to the nearest hundred",
    page: "598 is only 2 away from 600.",
    doodle: "house",
  },
  "place-value-6-003": {
    about: "a number with 13 tens in it",
    page: "13 tens is 1 hundred and 3 tens.",
    doodle: "blocks",
  },
  "place-value-6-004": {
    about: "numbers that round up to 500",
    page: "480 is closer to 500 than to 400.",
    doodle: "house",
  },
  "multiply-divide-5-003": {
    about: "covering a floor with tiles",
    page: "5 rows of 8 tiles is 40 tiles.",
    doodle: "rows",
  },
  "multiply-divide-5-004": {
    about: "which times is more",
    page: "7 groups of 9 is more than 7 groups of 6.",
    doodle: "rows",
  },
  "multiply-divide-6-002": {
    about: "cutting 7 times 8 into easy parts",
    page: "5 rows of 8 and 2 rows of 8 is 56.",
    doodle: "rows",
  },
  "multiply-divide-6-003": {
    about: "a story for 12 divided by 3",
    page: "12 shared by 3 kids is 4 each.",
    doodle: "rows",
  },
  "multiply-divide-6-004": {
    about: "what 6 times 0 is",
    page: "6 bags with nothing in them is nothing.",
    doodle: "egg",
  },
};

export const GRADE_3_NUMBERS_MUDDLES: Muddle[] = [
  {
    questionId: "add-subtract-5-003",
    claim:
      "I had 612 stickers, and I gave 195 away. That's about 600 and about 100. So I have about 500 left.",
    isRight: false,
    then: {
      say: "Which hundred is 195 closest to?",
      expected: { kind: "number", value: 200 },
    },
    oh: "Oh! 200. So I have about 400 left.",
    look: "612 take away 195 is about 400.",
  },
  {
    questionId: "add-subtract-5-004",
    claim:
      "My room is 7 feet long and 4 feet wide. I added 7 and 4. So it's 11 feet all the way around.",
    isRight: false,
    then: {
      say: "How many feet is it all the way around my room?",
      expected: { kind: "number", value: 22 },
    },
    oh: "Oh! 22. I only went along 2 of the sides.",
    look: "7 and 4 and 7 and 4 is 22.",
  },
  {
    questionId: "add-subtract-6-002",
    claim:
      "I need 300 take away 99. I do 301 take away 100, because both numbers went up by 1.",
    isRight: true,
    then: {
      say: "What is 301 take away 100?",
      expected: { kind: "number", value: 201 },
    },
    oh: "Oh, good! 201. So my way works.",
    look: "300 take away 99 is 201.",
  },
  {
    questionId: "add-subtract-6-003",
    claim:
      "250 and 50 is the same as 100 and some other number. 250 and 50 is 300. So the other number is 300.",
    isRight: false,
    then: {
      say: "What number goes with 100, so that it makes 300?",
      expected: { kind: "number", value: 200 },
    },
    oh: "Oh! 200. I forgot that the 100 is there already.",
    look: "250 and 50 is the same as 100 and 200.",
  },
  {
    questionId: "add-subtract-6-004",
    claim:
      "Two numbers make 300 together, and one of them is 180. I say the other one is 220. 100 and 200 is 300, so that works.",
    isRight: false,
    then: {
      say: "What number and 180 make 300?",
      expected: { kind: "number", value: 120 },
    },
    oh: "Oh! 120. I forgot that 80 and 20 make one more hundred.",
    look: "180 and 120 make 300.",
  },
  {
    questionId: "place-value-5-002",
    claim: "I rounded 47 to the nearest ten. It starts with a 4, so I got 40.",
    isRight: false,
    then: {
      say: "What do you get when you round 47 to the nearest ten?",
      expected: { kind: "number", value: 50 },
    },
    oh: "Oh! 50. It's only 3 away from 50, and it's 7 away from 40.",
    look: "47 is closer to 50 than to 40.",
  },
  {
    questionId: "place-value-5-003",
    claim:
      "I need 6 times 20. 6 times 2 is 12. 20 isn't much more than 2, so I say it's 12.",
    isRight: false,
    then: {
      say: "What is 6 times 20?",
      expected: { kind: "number", value: 120 },
    },
    oh: "Oh! 120. The 2 is 2 tens, so I get 12 tens.",
    look: "6 times 2 tens is 12 tens.",
  },
  {
    questionId: "place-value-5-004",
    claim:
      "I rounded 709 to the nearest hundred. The 9 is a big digit, so I went up to 800.",
    isRight: false,
    then: {
      say: "What do you get when you round 709 to the nearest hundred?",
      expected: { kind: "number", value: 700 },
    },
    oh: "Oh! 700. The 9 is only 9 ones, so it's still close to 700.",
    look: "709 is only 9 away from 700.",
  },
  {
    questionId: "place-value-6-003",
    claim:
      "3 hundreds and 10 tens is the same as 4 hundreds. I traded the 10 tens for another hundred.",
    isRight: true,
    then: {
      say: "How much is 3 hundreds and 10 tens?",
      expected: { kind: "number", value: 400 },
    },
    oh: "Oh, good! 400. We got the same.",
    look: "10 tens make 1 hundred.",
  },
  {
    questionId: "place-value-6-004",
    claim:
      "350 is right in the middle between two hundreds. When a number is in the middle, I leave it. So I round it to 350.",
    isRight: false,
    then: {
      say: "Which hundred do you get when you round 350 to the nearest hundred?",
      expected: { kind: "number", value: 400 },
    },
    oh: "Oh! 400. In the middle, we round up.",
    look: "350 rounds up to 400.",
  },
  {
    questionId: "multiply-divide-5-003",
    claim:
      "A table is 7 feet long and 2 feet wide. 7 and 2 is 9. So 9 tiles of 1 foot by 1 foot will cover it.",
    isRight: false,
    then: {
      say: "How many tiles do I need to cover the table?",
      expected: { kind: "number", value: 14 },
    },
    oh: "Oh! 14. It's 2 rows of 7, and not 7 and 2.",
    look: "2 rows of 7 tiles is 14 tiles.",
  },
  {
    questionId: "multiply-divide-5-004",
    claim:
      "I can share 24 nuts with 3 crabs, or with 6 crabs. I want each crab to get a lot. 6 is more than 3, so I pick 6 crabs.",
    isRight: false,
    then: {
      say: "What is 24 divided by 3?",
      expected: { kind: "number", value: 8 },
    },
    oh: "Oh! 8. And with 6 crabs, each one only gets 4.",
    look: "When fewer crabs share, each crab gets more.",
  },
  {
    questionId: "multiply-divide-6-002",
    claim:
      "I know that 5 times 9 is 45. I want 6 times 9. That's 1 more, so I say it's 46.",
    isRight: false,
    then: {
      say: "What is 6 times 9?",
      expected: { kind: "number", value: 54 },
    },
    oh: "Oh! 54. I need one more group of 9, and not just 1 more.",
    look: "6 times 9 is 45 and 9 more.",
  },
  {
    questionId: "multiply-divide-6-003",
    claim:
      "I need a story for 8 divided by 2. 8 crabs are on the sand, and 2 of them walk off.",
    isRight: false,
    then: {
      say: "What is 8 divided by 2?",
      expected: { kind: "number", value: 4 },
    },
    oh: "Oh! 4. And in my story, 6 crabs are left. So my story is 8 take away 2.",
    look: "8 divided by 2 is 8 split into 2 equal groups.",
  },
  {
    questionId: "multiply-divide-6-004",
    claim:
      "7 times 1 is 7. That's 7 bags with 1 nut in each. And 7 and 0 is also 7, because nothing new comes in.",
    isRight: true,
    then: { say: "What is 7 times 1?", expected: { kind: "number", value: 7 } },
    oh: "Oh, good! 7. We got the same.",
    look: "7 bags with 1 nut in each is 7 nuts.",
  },
];
