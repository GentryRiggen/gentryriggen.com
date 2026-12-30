import type { Question } from "../types";
import { tapAsk } from "./choices";

export const PLACE_VALUE: Question[] = [
  {
    id: "place-value-2-001",
    skill: "place-value",
    level: 2,
    ...tapAsk(
      "A toy plane holds 10 bugs. 3 planes are full, and 4 more bugs are waiting. How many bugs is that?",
      ["43", "*34", "7", "304"]
    ),
    otherWay:
      "There are 3 full planes with 10 bugs in each one, and 4 more bugs on the ground. How many bugs are there in all?",
    hint: "Count the full planes by tens first. Then count on for the bugs that are waiting.",
    answer: "There are 34 bugs. 3 tens make 30, and 4 more makes 34.",
    lesson: {
      open: "Counting lots of bugs one by one takes forever. Tens make it easier. Let's start with just the planes.",
      openAgain:
        "Here is another way. Think of dimes and pennies. A dime is worth ten, and a penny is worth one. In the number 25, the 2 counts the dimes and the 5 counts the pennies. The tens always go first.",
      steps: [
        {
          ask: tapAsk(
            "There are 3 full planes, with 10 bugs in each. Count by tens. How many bugs are on the planes?",
            ["13", "3", "*30"]
          ),
          hint: "Hold up a finger for each plane. Say ten, then twenty, then the one after that.",
          answer: "There are 30 bugs on the planes. Ten, twenty, thirty.",
        },
        {
          ask: tapAsk(
            "30 bugs are on the planes, and 4 more are waiting. How many bugs is that?",
            ["*34", "33", "70"]
          ),
          hint: "Start at thirty. Say one more number for each bug that is waiting.",
          answer:
            "That is 34. Thirty one, thirty two, thirty three, thirty four.",
        },
        {
          ask: tapAsk("Now look at the number 52. How many tens are in it?", [
            "2",
            "*5",
            "7",
          ]),
          hint: "When we write a number like this one, the tens go first.",
          answer:
            "It has 5 tens. The 5 comes first and counts the tens. The 2 counts the ones.",
        },
      ],
    },
    prove: tapAsk(
      "6 shells are loose on the sand, and 2 boxes are full. Each full box holds 10 shells. How many shells is that in all?",
      ["*26", "62", "8", "206"]
    ),
    checks: [
      tapAsk("Which number has 1 one and 4 tens?", ["14", "5", "401", "*41"]),
      tapAsk(
        "A space bus has 10 seats. 5 buses are full, and 8 more robots are waiting. How many robots is that?",
        ["85", "13", "*58", "508"]
      ),
      tapAsk(
        "Here is one last number to find. It has 6 ones and 7 tens. Which is it?",
        ["*76", "67", "13", "706"]
      ),
    ],
  },
  {
    id: "place-value-6-001",
    skill: "place-value",
    level: 6,
    ...tapAsk(
      "A pilot has flown 367 miles. To the nearest hundred, about how many miles is that?",
      ["300", "370", "360", "*400"]
    ),
    otherWay: "Round 367 to the nearest hundred. What do you get?",
    hint: "Work out which two hundreds it sits between. Then see which one is closer.",
    answer:
      "It is about 400. Halfway between 300 and 400 is 350, and 367 is past that, so 400 is closer.",
    lesson: {
      open: "Rounding just means finding the closest easy number. Let's work out where this number lives, and who its neighbors are.",
      openAgain:
        "Here is another way. Picture a hill. Two hundreds that are next to each other sit at the bottom, one on each side, and halfway between them is the top. A number that hasn't reached the top rolls back. A number at the top or past it rolls on to the next hundred.",
      steps: [
        {
          ask: tapAsk("Which two hundreds does 367 sit between?", [
            "360 and 370",
            "*300 and 400",
            "200 and 300",
          ]),
          hint: "Count by hundreds. Stop when you go past 367.",
          answer:
            "It sits between 300 and 400. It has passed 300, and it hasn't reached 400.",
        },
        {
          ask: tapAsk(
            "What number is exactly halfway between 300 and 400?",
            ["*350", "305", "340"],
            {
              picture: {
                kind: "numberLine",
                from: 300,
                to: 400,
                marks: [300, 400],
              },
            }
          ),
          hint: "It is a hundred steps from one end to the other. How many steps is half of that?",
          answer: "Halfway is 350. It is 50 steps from each end.",
        },
        {
          ask: tapAsk(
            "367 is 67 away from 300. How far is it from 400?",
            ["43", "67", "*33"],
            {
              picture: { kind: "numberLine", from: 300, to: 400, marks: [367] },
            }
          ),
          hint: "Count up. First go from 367 to 370. Then go on to 400.",
          answer:
            "It is 33 away. That is less than 67, so 400 is the closer one.",
        },
      ],
    },
    prove: tapAsk(
      "A ship carries 823 boxes of toys. To the nearest hundred, about how many boxes is that?",
      ["820", "*800", "900", "830"]
    ),
    checks: [
      tapAsk(
        "An old ship was 452 feet long. To the nearest hundred, about how many feet is that?",
        ["400", "450", "*500", "600"]
      ),
      tapAsk(
        "An ant hill has 149 ants out for a walk. To the nearest hundred, about how many ants is that?",
        ["*100", "150", "200", "140"]
      ),
      tapAsk(
        "A space probe took 678 photos. To the nearest hundred, about how many photos is that?",
        ["600", "680", "670", "*700"]
      ),
    ],
  },
  {
    id: "place-value-1-001",
    skill: "place-value",
    level: 1,
    ...tapAsk(
      "Each number tells how many bugs are in a jar. Which is the most bugs?",
      ["29", "*41", "38", "14"]
    ),
    otherWay: "Which of these numbers is the biggest?",
    hint: "The front number counts the tens. Look at that one first.",
    answer:
      "41 is the most. It has 4 tens, and none of the others has that many.",
    lesson: {
      open: "Big numbers can fool you, because a 9 looks so big. It matters where the 9 is. Let's find out why.",
      openAgain:
        "Here is another way. Think of tens as full boxes of bugs, and ones as a few bugs left over. An extra box always beats a few left over bugs. So look at the boxes first.",
      steps: [
        {
          ask: tapAsk(
            "You can have 2 boxes with 10 bugs in each, or 9 bugs with no box. How do you get the most bugs?",
            ["Take the 9 bugs.", "They are the same.", "*Take the 2 boxes."]
          ),
          hint: "Count the bugs in the boxes by tens.",
          answer: "Take the 2 boxes. They hold 20 bugs, and 20 is more than 9.",
        },
        {
          ask: tapAsk("Look at the number 38. How many tens does it have?", [
            "*3",
            "8",
            "11",
          ]),
          hint: "The tens come first when we write a number.",
          answer: "It has 3 tens. The 8 counts the ones.",
        },
        {
          ask: tapAsk("Look at 25, 49 and 52. Which one is the most?", [
            "25",
            "*52",
            "49",
          ]),
          hint: "Look at the front number of each one. That counts the tens.",
          answer:
            "52 is the most. It has 5 tens. The 9 in 49 looks big, but it only counts ones.",
        },
      ],
    },
    prove: tapAsk(
      "Each number tells how many steps a robot took. Which is the most steps?",
      ["*60", "59", "47", "16"]
    ),
    checks: [
      tapAsk("Which of these numbers is the smallest?", [
        "30",
        "71",
        "*18",
        "26",
      ]),
      tapAsk(
        "Each number tells how many shells are in a bag. Which is the most shells?",
        ["35", "49", "28", "*53"]
      ),
      tapAsk(
        "Each number tells how many miles a plane flew. Which is the shortest trip?",
        ["*29", "40", "33", "92"]
      ),
    ],
  },
  {
    id: "place-value-5-001",
    skill: "place-value",
    level: 5,
    ...tapAsk("Look at the 8 in the number 582. How much is it worth?", [
      "8",
      "*80",
      "800",
      "82",
    ]),
    otherWay: "In the number 582, how much does the 8 stand for?",
    hint: "Say the whole number out loud, slowly. Which part of it comes from the 8?",
    answer: "It is worth 80. The 8 is in the tens place, and 8 tens make 80.",
    lesson: {
      open: "A digit is a bit like an actor. The same one can play a big part or a small part. It all depends on where it stands.",
      openAgain:
        "Here is another way. You can pull a number apart. Take 346. It is 300 and 40 and 6. Put them back together, and nothing got lost. Each digit brings its own piece.",
      steps: [
        {
          ask: tapAsk(
            "The number 582 is 5 hundreds, then some tens, then 2 ones. How many tens is it?",
            ["5", "2", "*8"]
          ),
          hint: "It is the digit in the middle.",
          answer: "It has 8 tens.",
        },
        {
          ask: tapAsk("What do 3 tens make?", ["*30", "13", "300"]),
          hint: "Count by tens. Stop when you have said 3 of them.",
          answer: "3 tens make 30. Ten, twenty, thirty.",
        },
        {
          ask: tapAsk("Look at the 4 in the number 47. How much is it worth?", [
            "400",
            "*40",
            "4",
          ]),
          hint: "How many tens are in 47? What do they make?",
          answer: "It is worth 40, because 4 tens make 40.",
        },
      ],
    },
    prove: tapAsk("Look at the 3 in the number 369. How much is it worth?", [
      "3",
      "30",
      "*300",
      "369",
    ]),
    checks: [
      tapAsk("Look at the 5 in the number 754. How much is it worth?", [
        "5",
        "500",
        "54",
        "*50",
      ]),
      tapAsk("Look at the 9 in the number 918. How much is it worth?", [
        "*900",
        "9",
        "90",
        "918",
      ]),
      tapAsk(
        "Look at the last digit in the number 274. How much is it worth?",
        ["40", "400", "*4", "74"]
      ),
    ],
  },
];
