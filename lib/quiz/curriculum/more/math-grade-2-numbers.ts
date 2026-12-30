import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const GRADE_2_NUMBERS: Question[] = [
  {
    id: "add-subtract-3-002",
    skill: "add-subtract",
    level: 3,
    say: "A puzzle has 100 pieces, and Wren has put in 70 of them. How many pieces still have to go in?",
    otherWay: "70 and how many more make 100?",
    picture: { kind: "numberLine", from: 0, to: 100, marks: [70, 100] },
    expected: { kind: "number", value: 30 },
    sum: "100-70",
    hint: "100 is 10 tens, and 70 is 7 tens. How many tens are missing?",
    answer: "30 pieces. 7 tens and 3 more tens make 10 tens, and that's 100.",
    lesson: {
      open: "If you know what makes 10, then you know what makes 100, too. Watch!",
      openAgain:
        "Here is another way. Think of ten egg boxes in a row, and each one holds ten eggs. Some of the boxes are full. How many are empty? And is there a box that is only partly full?",
      steps: [
        {
          ask: {
            say: "6 and how many more make 10?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Hold up 6 fingers. How many are still down?",
          answer: "4. 6 and 4 make 10.",
        },
        {
          ask: {
            say: "6 tens are 60. So 60 and how many more make 100?",
            picture: { kind: "numberLine", from: 0, to: 100, marks: [60, 100] },
            expected: { kind: "number", value: 40 },
          },
          hint: "It's the same as before, but now you count in tens.",
          answer: "40. 6 tens and 4 tens make 10 tens.",
        },
        {
          ask: {
            say: "Now you have only 20. How many more do you need to make 100?",
            picture: { kind: "numberLine", from: 0, to: 100, marks: [20, 100] },
            expected: { kind: "number", value: 80 },
          },
          hint: "What goes with 2 to make 10? Then make it tens.",
          answer: "80. 2 tens and 8 tens make 10 tens.",
        },
      ],
    },
    checks: [
      {
        say: "A hall has 100 chairs, and people are sitting on 40 of them. How many chairs are empty?",
        expected: { kind: "number", value: 60 },
      },
      {
        say: "A book has 100 pages, and Idris has read 85 of them. How many pages are left?",
        picture: { kind: "numberLine", from: 0, to: 100, marks: [85, 100] },
        expected: { kind: "number", value: 15 },
      },
    ],
    samples: {
      right: [
        "thirty",
        "30",
        "30 pieces",
        "so seven tens and um three more tens is a hundred so thirty",
      ],
      wrong: ["three", "forty", "a hundred and seventy"],
    },
  },
  {
    id: "add-subtract-3-003",
    skill: "add-subtract",
    level: 3,
    say: "Pablo adds 36 and 20, and he gets 38. What did he get wrong?",
    otherWay:
      "Pablo has 36 cents, and he finds 20 more. He says that he has 38 cents now. What would you tell him?",
    expected: {
      kind: "open",
      accept: [
        "he only added 2",
        "he added 2",
        "he just added 2",
        "he added 2 and not 20",
        "he added 2 instead of 20",
        "it's 56",
        "56",
        "fifty six",
        "it should be 56",
        "the answer is 56",
        "he should add 20",
        "he didn't add 20",
        "20 is 2 tens",
        "it's 2 tens",
        "he added it to the ones",
        "he added to the ones",
        "he added it to the 6",
        "he should add it to the tens",
        "he has to add it to the tens",
        "he should add to the 3",
        "it's too small",
        "38 is too small",
        "it should be more",
        "it has to be more",
      ],
      mustInclude:
        "Says that he added 2 and not 20, that the 2 tens go with the tens, that 38 is too small, or that it is 56.",
      commonMistakes: [
        "it's too big",
        "it should be 58",
        "it's 46",
        "he should take away",
      ],
    },
    hint: "How much bigger is 38 than 36? Is that what he wanted to add?",
    answer:
      "He added 2, but 20 is 2 tens. 3 tens and 2 tens is 5 tens, so it's 56.",
    lesson: {
      open: "Tens and ones like to stay apart. Let's see what happens to each of them.",
      openAgain:
        "Here is another way. Use dimes and pennies. Every ten is a dime, and every one is a penny. When you add tens, only the pile of dimes gets bigger. Nobody touches the pennies.",
      steps: [
        {
          ask: {
            say: "How many tens are in 20?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Count by tens until you say 20.",
          answer: "2 tens. So adding 20 is the same as adding 2 tens.",
        },
        {
          ask: {
            say: "36 has 3 tens. Add 2 more tens. How many tens is that?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Put up 3 fingers for the tens you have. Then put up the new ones.",
          answer: "5 tens. The 6 ones don't change at all.",
        },
        {
          ask: {
            say: "So now you have 5 tens, and the 6 ones are still there. What number is that?",
            expected: { kind: "number", value: 56 },
          },
          hint: "Say the tens first. What are 5 tens?",
          answer: "56. That's 36 and 20.",
        },
      ],
    },
    checks: [
      {
        say: "Nell adds 45 and 30, and she gets 48. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "she only added 3",
            "she added 3",
            "she just added 3",
            "she added 3 and not 30",
            "she added 3 instead of 30",
            "it's 75",
            "75",
            "seventy five",
            "it should be 75",
            "the answer is 75",
            "she should add 30",
            "she didn't add 30",
            "30 is 3 tens",
            "it's 3 tens",
            "she added it to the ones",
            "she added to the ones",
            "she added it to the 5",
            "she should add it to the tens",
            "it's too small",
            "48 is too small",
            "it should be more",
            "it has to be more",
          ],
          mustInclude:
            "Says that she added 3 and not 30, that the 3 tens go with the tens, that 48 is too small, or that it is 75.",
          commonMistakes: [
            "it's too big",
            "it's 78",
            "it's 65",
            "she should take away",
          ],
        },
      },
      {
        say: "Nell takes 20 away from 67, and she gets 65. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "she only took away 2",
            "she took away 2",
            "she took 2 away",
            "she only took 2 away",
            "she took away 2 and not 20",
            "it's 47",
            "47",
            "forty seven",
            "it should be 47",
            "the answer is 47",
            "she should take away 20",
            "she didn't take away 20",
            "20 is 2 tens",
            "it's 2 tens",
            "she took it from the ones",
            "she should take it from the tens",
            "it's too big",
            "65 is too big",
            "it should be less",
            "it has to be less",
          ],
          mustInclude:
            "Says that she took away 2 and not 20, that the 2 tens come off the tens, that 65 is too big, or that it is 47.",
          commonMistakes: [
            "it's too small",
            "it's 87",
            "it's 57",
            "she should add",
          ],
        },
      },
    ],
    samples: {
      right: [
        "he only added two",
        "it's fifty six",
        "he put the two with the six and it's tens",
        "um twenty is two tens so so it has to go on the three",
      ],
      wrong: ["it's too big", "it should be 40", "he counted too fast"],
    },
  },
  {
    id: "add-subtract-3-004",
    skill: "add-subtract",
    level: 3,
    ...tapAsk("Which of these makes just as much as 9 and 6?", [
      "9 and 5",
      "10 and 6",
      "*10 and 5",
      "8 and 6",
    ]),
    otherWay:
      "9 red cars and 6 blue cars are in a lot. Which of these is the same number of cars?",
    hint: "Move 1 from the 6 over to the 9. What do you have then?",
    answer:
      "10 and 5. The 9 got 1 from the 6. Nobody added anything, so it's still 15.",
    lesson: {
      open: "You can move things from one pile to the other, and it's still just as many. That can make a hard sum easy.",
      openAgain:
        "Here is another way. Draw ten boxes, and fill in the big number with dots. Use some of the small number to fill up the empty boxes. What is left goes outside. Now you have a full ten, and some more.",
      steps: [
        {
          ask: tapAsk(
            "You have a pile of 4 shells and a pile of 2. You move 1 shell over. Do you have more shells now?",
            [
              "Yes, there are now 7.",
              "*No, there are still 6.",
              "No, there are only 5.",
            ]
          ),
          hint: "Did any shell come, or go away?",
          answer: "No, there are still 6. A shell only changed places.",
        },
        {
          ask: tapAsk(
            "Take 8 and 5. You want to make the 8 into a 10. How many do you move over from the 5?",
            ["3", "1", "*2"]
          ),
          hint: "Count up from 8 until you say 10.",
          answer: "2. That makes the 8 into a 10.",
        },
        {
          ask: tapAsk(
            "You moved 2 from the 5 to the 8. What do you have now?",
            ["10 and 5", "*10 and 3", "8 and 3"]
          ),
          hint: "The 8 got bigger. What about the 5?",
          answer: "10 and 3. That's 13, and it's much easier to add.",
        },
      ],
    },
    prove: tapAsk("Which of these makes just as much as 8 and 7?", [
      "*10 and 5",
      "10 and 7",
      "8 and 6",
      "9 and 7",
    ]),
    checks: [
      tapAsk("Which of these makes just as much as 7 and 6?", [
        "8 and 6",
        "7 and 5",
        "10 and 2",
        "*10 and 3",
      ]),
      tapAsk("Which of these makes just as much as 9 and 8?", [
        "10 and 8",
        "*10 and 7",
        "9 and 7",
        "8 and 8",
      ]),
      tapAsk("Which of these makes just as much as 6 and 5?", [
        "*10 and 1",
        "10 and 5",
        "6 and 6",
        "5 and 5",
      ]),
    ],
  },
  {
    id: "add-subtract-4-002",
    skill: "add-subtract",
    level: 4,
    say: "Tess wants to add 99 and 47. She does 100 plus 47 first, because that's easier. What does she still have to do at the end, and why?",
    otherWay:
      "100 plus 47 is 147. How can you use that to find 99 plus 47? And why does it work?",
    expected: {
      kind: "open",
      accept: [
        "take away 1",
        "take 1 away",
        "take away one",
        "take one away",
        "minus 1",
        "minus one",
        "subtract 1",
        "subtract one",
        "take 1 off",
        "take one off",
        "go down 1",
        "go back 1",
        "she has to take away 1",
        "she has to take 1 away",
        "she has to take one away",
        "take away 1 because she added 1 too many",
        "she added 1 too many",
        "she added one too many",
        "99 is 1 less than 100",
        "99 is one less than 100",
        "it's 146",
        "146",
      ],
      mustInclude:
        "Says to take 1 away, or that 99 is 1 less than 100, or that it is 146. A reason isn't needed.",
      commonMistakes: [
        "add 1",
        "add one more",
        "take away 47",
        "nothing",
        "take away 99",
      ],
    },
    hint: "Did she add too much, or too little? And by how much?",
    answer:
      "She has to take 1 away. 100 is 1 more than 99, so she added 1 too many. It's 146.",
    lesson: {
      open: "It's fine to make a hard number easier, as long as you fix it at the end. Let's see what needs fixing.",
      openAgain:
        "Here is another way. Think of a shop. You pay with a whole dollar for something that costs a bit less. You don't just walk away! You make it right at the end, because you gave a little too much.",
      steps: [
        {
          ask: {
            say: "How much bigger is 100 than 99?",
            expected: { kind: "number", value: 1 },
          },
          hint: "What do you say right after 99?",
          answer: "It's just 1 bigger.",
        },
        {
          ask: {
            say: "Now do the easy one. What is 100 plus 47?",
            expected: { kind: "number", value: 147 },
          },
          hint: "You have a hundred, and 47 goes on top of it.",
          answer: "147. But that's a bit too much.",
        },
        {
          ask: {
            say: "We added 1 too many. So what is 147 take away 1?",
            expected: { kind: "number", value: 146 },
          },
          hint: "What number comes just before 147?",
          answer: "146. And that's 99 and 47.",
        },
      ],
    },
    checks: [
      {
        say: "Omar wants to add 52 and 29. He does 52 and 30 first. What does he still have to do at the end, and why?",
        expected: {
          kind: "open",
          accept: [
            "take away 1",
            "take 1 away",
            "take away one",
            "take one away",
            "minus 1",
            "minus one",
            "subtract 1",
            "subtract one",
            "take 1 off",
            "take one off",
            "go down 1",
            "go back 1",
            "he has to take away 1",
            "he has to take 1 away",
            "take away 1 because he added 1 too many",
            "he added 1 too many",
            "he added one too many",
            "29 is 1 less than 30",
            "29 is one less than 30",
            "it's 81",
            "81",
          ],
          mustInclude:
            "Says to take 1 away, or that 29 is 1 less than 30, or that it is 81. A reason isn't needed.",
          commonMistakes: ["add 1", "add one more", "nothing", "take away 30"],
        },
      },
      {
        say: "Lena wants to do 80 take away 19. She does 80 take away 20 first. What does she still have to do at the end, and why?",
        expected: {
          kind: "open",
          accept: [
            "add 1",
            "add one",
            "add 1 back",
            "add one back",
            "put 1 back",
            "put one back",
            "plus 1",
            "plus one",
            "give 1 back",
            "go up 1",
            "she has to add 1",
            "she has to put 1 back",
            "she took away 1 too many",
            "she took away one too many",
            "19 is 1 less than 20",
            "19 is one less than 20",
            "it's 61",
            "61",
          ],
          mustInclude:
            "Says to add 1 or put 1 back, or that she took 1 too many, or that it is 61. A reason isn't needed.",
          commonMistakes: [
            "take away 1",
            "take 1 more away",
            "nothing",
            "it's 59",
          ],
        },
      },
    ],
    samples: {
      right: [
        "take one away cause she added one too many",
        "minus one",
        "it's a hundred and forty six",
        "um ninety nine is is one less so you have to go down one",
      ],
      wrong: ["add one", "nothing", "take away forty seven"],
    },
  },
  {
    id: "add-subtract-4-003",
    skill: "add-subtract",
    level: 4,
    say: "Three buses go to the beach. The first has 25 people on it, the next has 38, and the last has 25. How many people is that?",
    otherWay:
      "What is 25 and 38 and 25? You can add them in any order you like.",
    expected: { kind: "number", value: 88 },
    sum: "25+38+25",
    hint: "Look for two numbers that are easy to put together, and start with those.",
    answer: "88 people. 25 and 25 is 50, and 38 more makes 88.",
    lesson: {
      open: "Nobody says you have to go from left to right. Let's look for a friendly pair first.",
      openAgain:
        "Here is another way. Write each number on its own card. Slide the cards around until two of them look easy together. Add those two, and then add the last card. The order doesn't change how much there is.",
      steps: [
        {
          ask: {
            say: "Start with the first bus and the last bus. What is 25 and 25?",
            expected: { kind: "number", value: 50 },
          },
          hint: "Think of two quarters.",
          answer: "50. That's a nice round number.",
        },
        {
          ask: {
            say: "Now add the bus in the middle. What is 50 and 38?",
            expected: { kind: "number", value: 88 },
          },
          hint: "Add the 3 tens to the 5 tens. Then put the ones on.",
          answer: "88 people.",
        },
        {
          ask: {
            say: "Now try it with these. What is 17 and 40 and 3?",
            expected: { kind: "number", value: 60 },
          },
          hint: "Which two of them go together to make full tens?",
          answer: "60. 17 and 3 is 20, and 40 more is 60.",
        },
      ],
    },
    checks: [
      {
        say: "What is 30 and 14 and 70?",
        expected: { kind: "number", value: 114 },
      },
      {
        say: "Priya picks 16 plums. Then she picks 29 more, and then 4 more. How many plums is that?",
        expected: { kind: "number", value: 49 },
      },
    ],
    samples: {
      right: [
        "eighty eight",
        "88",
        "88 people",
        "so twenty five and twenty five is fifty and then um eighty eight",
      ],
      wrong: ["sixty three", "fifty", "seventy eight"],
    },
  },
  {
    id: "add-subtract-4-004",
    skill: "add-subtract",
    level: 4,
    ...tapAsk(
      "Hugo works out that 64 take away 27 is 37. Now he wants to check it by adding. What should he add?",
      ["64 and 27", "*37 and 27", "64 and 37", "27 and 27"]
    ),
    otherWay: "If 64 take away 27 really is 37, which of these has to make 64?",
    hint: "He took 27 away. Put it back with what is left, and see where you land.",
    answer:
      "37 and 27. Put back what you took away, and you should be at 64 again. And you are!",
    lesson: {
      open: "Adding can undo taking away, just as you can untie a shoe. That's a good way to catch a mistake.",
      openAgain:
        "Here is another way. Draw a bar, and cut it into two parts. The whole bar is the number you start with. One part is what you took away, and the other part is what is left. The two parts have to fill the bar again.",
      steps: [
        {
          ask: tapAsk(
            "You have 10 grapes on a plate. You take 4 off, and 6 are left. How do you get back to 10?",
            ["take 4 more off", "*put the 4 back", "put 10 more on"]
          ),
          hint: "Where do the grapes you took have to go?",
          answer: "Put the 4 back. 6 and 4 is 10 again.",
        },
        {
          ask: tapAsk(
            "Somebody says that 30 take away 12 is 18. What do you add, to check it?",
            ["30 and 12", "30 and 18", "*18 and 12"]
          ),
          hint: "Start with what is left, and put back what was taken.",
          answer: "18 and 12. That makes 30, so it's right.",
        },
        {
          ask: tapAsk(
            "A robot says that 50 take away 26 is 34. You check it, and 34 and 26 is 60. What does that tell you?",
            [
              "The robot is right.",
              "*The robot is wrong.",
              "You can't be sure.",
            ]
          ),
          hint: "When you put it all back, which number should you land on?",
          answer:
            "The robot is wrong. You should land on 50, and not on 60. It's really 24.",
        },
      ],
    },
    prove: tapAsk(
      "Anya works out that 83 take away 45 is 38. What does she add, to check it?",
      ["83 and 45", "45 and 45", "83 and 38", "*38 and 45"]
    ),
    checks: [
      tapAsk(
        "You work out that 72 take away 19 is 53. What do you add, to check it?",
        ["*53 and 19", "72 and 19", "72 and 53", "19 and 19"]
      ),
      tapAsk(
        "You work out that 91 take away 56 is 35. What do you add, to check it?",
        ["56 and 56", "91 and 35", "*35 and 56", "91 and 56"]
      ),
      tapAsk(
        "You work out that 40 take away 13 is 27. What do you add, to check it?",
        ["40 and 27", "*27 and 13", "13 and 13", "40 and 13"]
      ),
    ],
  },
  {
    id: "place-value-3-002",
    skill: "place-value",
    level: 3,
    say: "Rosa ties straws into bundles of 10, and she makes 10 bundles. How many straws is that?",
    otherWay: "What number do 10 tens make?",
    expected: { kind: "number", value: 100 },
    sum: "10*10",
    hint: "Count by tens, and put up a finger for each bundle. What do you say after 90?",
    answer: "100 straws. 10 tens make a hundred.",
    lesson: {
      open: "Let's tie some bundles, and count as we go.",
      openAgain:
        "Here is another way. Think of dimes. A dime is ten cents. How many dimes do you need for a dollar? And how many cents is a dollar?",
      steps: [
        {
          ask: {
            say: "She has 5 bundles of 10 straws. How many straws is that?",
            expected: { kind: "number", value: 50 },
          },
          hint: "Count by tens, and stop when you have counted 5 bundles.",
          answer: "50 straws.",
        },
        {
          ask: {
            say: "Now she has 9 bundles of 10 straws. How many straws is that?",
            expected: { kind: "number", value: 90 },
          },
          hint: "Go on counting by tens from 50, until you have counted all 9.",
          answer: "90 straws.",
        },
        {
          ask: {
            say: "She has 90 straws, and then she gets 10 more straws. How many straws is that?",
            expected: { kind: "number", value: 100 },
          },
          hint: "You already have 9 tens. What do you get when you add one more ten?",
          answer:
            "100 straws. When you have 10 tens, they get a new name. A hundred!",
        },
      ],
    },
    checks: [
      {
        say: "A box holds 10 pens. How many pens are in 7 boxes?",
        expected: { kind: "number", value: 70 },
      },
      {
        say: "Here is a big one. A box holds 10 pens. How many pens are in 20 boxes?",
        expected: { kind: "number", value: 200 },
      },
    ],
    samples: {
      right: [
        "one hundred",
        "100",
        "100 straws",
        "ten twenty thirty um eighty ninety one hundred",
      ],
      wrong: ["twenty", "ninety", "a thousand"],
    },
  },
  {
    id: "place-value-3-003",
    skill: "place-value",
    level: 3,
    ...tapAsk("Which of these numbers comes between 290 and 310?", [
      "209",
      "319",
      "*301",
      "289",
    ]),
    otherWay:
      "A house number is more than 290, but it's less than 310. Which one could it be?",
    hint: "Count up by tens from 290. What do you say next?",
    answer: "301. It's just past 300, and it's still less than 310.",
    lesson: {
      open: "Big numbers stand in a long line, like houses on a street. Let's walk along and see who lives where.",
      openAgain:
        "Here is another way. Draw a line, and put the two numbers at the ends. Now start at the small one, and keep counting. Every number you say before you get to the other end is between them.",
      steps: [
        {
          ask: tapAsk("Which number comes right after 299?", [
            "200",
            "*300",
            "310",
          ]),
          hint: "The ones are full, and the tens are full, too.",
          answer: "300. You start a new hundred.",
        },
        {
          ask: tapAsk(
            "You are at 300, and you count 1 more. Where are you now?",
            ["*301", "310", "400"]
          ),
          hint: "You count just 1, and not a ten.",
          answer: "301. Only the ones went up.",
        },
        {
          ask: tapAsk("Which of these numbers is less than 290?", [
            "291",
            "309",
            "*209",
          ]),
          hint: "Look at the hundreds first, and then at the tens.",
          answer: "209. It has 2 hundreds, just like 290, but it has no tens.",
        },
      ],
    },
    prove: tapAsk("Which of these numbers comes between 480 and 500?", [
      "408",
      "*495",
      "508",
      "475",
    ]),
    checks: [
      tapAsk("Which of these numbers comes between 190 and 210?", [
        "*206",
        "119",
        "219",
        "160",
      ]),
      tapAsk("Which of these numbers comes between 795 and 805?", [
        "750",
        "790",
        "850",
        "*800",
      ]),
      tapAsk("Which of these numbers comes between 630 and 650?", [
        "603",
        "*641",
        "664",
        "614",
      ]),
    ],
  },
  {
    id: "place-value-3-004",
    skill: "place-value",
    level: 3,
    say: "Priya has 2 bags of 10 shells, and 14 loose shells. Ravi has 3 bags of 10, and 4 loose ones. Who has more shells, or is it a tie? How do you know?",
    otherWay:
      "2 tens and 14 ones, or 3 tens and 4 ones. Is one of them more, or is it a tie? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "they have the same",
        "they're the same",
        "it's the same",
        "they have the same amount",
        "they have the same number",
        "they both have 34",
        "both have 34",
        "both are 34",
        "they both have 34 shells",
        "nobody",
        "nobody has more",
        "neither",
        "neither one",
        "neither of them",
        "they're equal",
        "14 is a ten and 4 ones",
        "14 is 10 and 4",
        "she can make another bag",
      ],
      mustInclude:
        "Says that it's a tie, that they have the same number, or 34 each. A reason isn't needed.",
      commonMistakes: [
        "Ravi has more",
        "Ravi",
        "Priya has more",
        "Priya",
        "3 is more than 2",
        "14 is more than 4",
      ],
    },
    hint: "Priya has a lot of loose shells. What could she do with them?",
    answer:
      "Nobody has more. Priya can fill a bag with 10 of her loose shells. Then she has 3 bags and 4 loose ones, just like Ravi. They both have 34.",
    lesson: {
      open: "When somebody has that many loose shells, it's time to get out another bag.",
      openAgain:
        "Here is another way. Turn everything into one long count. Count the full bags by tens. Then keep going by ones, until you have counted every loose thing. Do that for both of them, and see where you end up.",
      steps: [
        {
          ask: {
            say: "Priya has 14 loose shells, and she puts 10 of them in a new bag. How many are still loose?",
            expected: { kind: "number", value: 4 },
          },
          hint: "14 is a ten and some ones.",
          answer: "4 shells are still loose.",
        },
        {
          ask: {
            say: "She had 2 bags of shells, and now she has filled another one. How many bags does she have?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Count the new bag, too.",
          answer: "3 bags, and 4 loose shells. That's just what Ravi has.",
        },
        {
          ask: {
            say: "There are 3 bags of 10 shells, and 4 loose shells. How many shells is that?",
            expected: { kind: "number", value: 34 },
          },
          hint: "Count the bags by tens first. Then add on the loose ones.",
          answer: "34. So 2 tens and 14 ones is the same as 3 tens and 4 ones.",
        },
      ],
    },
    checks: [
      {
        say: "Otis has 4 bags of 10 nuts, and 3 loose nuts. Mina has 3 bags of 10, and 13 loose ones. Who has more nuts, or is it a tie? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "they have the same",
            "they're the same",
            "it's the same",
            "they have the same amount",
            "they have the same number",
            "they both have 43",
            "both have 43",
            "both are 43",
            "they both have 43 nuts",
            "nobody",
            "nobody has more",
            "neither",
            "neither one",
            "neither of them",
            "they're equal",
            "13 is a ten and 3 ones",
            "13 is 10 and 3",
            "she can make another bag",
          ],
          mustInclude:
            "Says that it's a tie, that they have the same number, or 43 each. A reason isn't needed.",
          commonMistakes: [
            "Otis has more",
            "Otis",
            "Mina has more",
            "Mina",
            "4 is more than 3",
            "13 is more than 3",
          ],
        },
      },
      {
        say: "Dev has 5 bags of 10 beads, and 2 loose beads. Anya has 4 bags of 10, and 15 loose ones. Who has more beads, or is it a tie? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "Anya has 55",
            "Anya because she has 55",
            "Anya has 55 and Dev has 52",
            "Dev has 52 and Anya has 55",
            "55 is more than 52",
            "she has 55",
            "Anya can make another bag",
            "Anya because she can make another bag",
            "Anya because 15 is another ten",
            "she has 3 more",
          ],
          mustInclude:
            "Says that it is Anya and why: she has 55 and he has 52, or her loose beads fill another bag and there are more left.",
          commonMistakes: [
            "Dev has more bags",
            "Dev",
            "they have the same",
            "5 is more than 4",
          ],
        },
      },
    ],
    samples: {
      right: [
        "they're the same",
        "they both have thirty four",
        "it's the same cause fourteen has a ten in it",
        "um she can make one more bag and then she has three and four too",
      ],
      wrong: [
        "Ravi because he has three bags",
        "Priya has the most",
        "she has fourteen",
      ],
    },
  },
  {
    id: "place-value-4-002",
    skill: "place-value",
    level: 4,
    say: "A library has 304 books about space, and 10 of them get borrowed. How many are still there?",
    otherWay: "What is 10 less than 304?",
    picture: { kind: "numberLine", from: 280, to: 310, marks: [304] },
    expected: { kind: "number", value: 294 },
    sum: "304-10",
    hint: "There is a 0 in the tens place of 304, so you have to break up a hundred. What is 10 less than 300?",
    answer: "294 books. 10 less than 300 is 290, and the 4 is still there.",
    lesson: {
      open: "Taking away 10 is easy, until there is a 0 in the tens place. Let's see what happens then.",
      openAgain:
        "Here is another way. Think of a number line with a big mark at every hundred. Go along it by ten, one little step at a time. Did you walk past a big mark? Then the hundreds change, too, and not just the tens.",
      steps: [
        {
          ask: {
            say: "Here is an easy one first. What is 10 less than 350?",
            expected: { kind: "number", value: 340 },
          },
          hint: "There are 5 tens. One of them goes away.",
          answer: "340. Only the tens went down.",
        },
        {
          ask: {
            say: "This time there is a 0 in the tens place. What is 10 less than 300?",
            expected: { kind: "number", value: 290 },
          },
          hint: "Count by tens. 270, 280, and what comes just before 300?",
          answer: "290. You had to break up a hundred.",
        },
        {
          ask: {
            say: "Now put the 4 back on. What is 290 and 4 more?",
            expected: { kind: "number", value: 294 },
          },
          hint: "Only the ones change.",
          answer: "294. So that's 10 less than 304.",
        },
      ],
    },
    checks: [
      {
        say: "A bridge is 497 feet long, and then the workers add 10 feet to it. How many feet long is it now?",
        picture: { kind: "numberLine", from: 490, to: 520, marks: [497] },
        expected: { kind: "number", value: 507 },
      },
      {
        say: "What is 10 less than 605?",
        expected: { kind: "number", value: 595 },
      },
    ],
    samples: {
      right: [
        "two hundred ninety four",
        "294",
        "294 books",
        "um ten less than three hundred is two ninety so it's 294",
      ],
      wrong: ["394", "three hundred and three", "204"],
    },
  },
  {
    id: "place-value-4-003",
    skill: "place-value",
    level: 4,
    say: "You have three cards with the digits 4, 7 and 2. What is the biggest number you can make, if you use every card once?",
    otherWay:
      "Put the digits 4, 7 and 2 in the order that makes the biggest number. What number is it?",
    expected: { kind: "number", value: 742 },
    sum: "7*100+4*10+2",
    hint: "The first place is worth the most. Which card do you want there?",
    answer:
      "742. The biggest digit goes in the hundreds place, where it's worth the most.",
    lesson: {
      open: "It's not only the cards that count. It matters where you put them. Let's start with just a pair.",
      openAgain:
        "Here is another way. Think of three chairs in a row. The first chair pays you hundreds, the next one pays tens, and the last one pays ones. Who should sit in the first chair, if you want a lot? And who should sit there, if you want only a little?",
      steps: [
        {
          ask: {
            say: "You have the cards 3 and 8. What is the biggest number you can make with both of them?",
            expected: { kind: "number", value: 83 },
          },
          hint: "Do you want the 8 to be tens, or ones?",
          answer:
            "83. With the 8 in front, you have 8 tens. The other way around, you have only 3.",
        },
        {
          ask: tapAsk(
            "Now you have a 5, a 1 and a 6. Which card goes in the hundreds place, to make the biggest number?",
            ["5", "*6", "1"]
          ),
          hint: "You want as many hundreds as you can get.",
          answer:
            "The 6. With 6 hundreds, you have more than with 5 or with 1.",
        },
        {
          ask: {
            say: "The 6 is in front, and you still have a 5 and a 1. What is the biggest number you can make with all three cards?",
            expected: { kind: "number", value: 651 },
          },
          hint: "Do the same thing again, for the tens place.",
          answer:
            "651. The biggest digit goes first, then the next one, and the smallest goes last.",
        },
      ],
    },
    checks: [
      {
        say: "You have the digits 9, 3 and 5. What is the biggest number you can make, if you use every digit once?",
        expected: { kind: "number", value: 953 },
      },
      {
        say: "Careful with this one. You have the digits 8, 2 and 4. What is the smallest number you can make, if you use every digit once?",
        expected: { kind: "number", value: 248 },
      },
    ],
    samples: {
      right: [
        "seven hundred forty two",
        "742",
        "it's 742",
        "um the seven goes first so seven hundred forty two",
      ],
      wrong: ["472", "seven hundred twenty four", "seven"],
    },
  },
  {
    id: "place-value-4-004",
    skill: "place-value",
    level: 4,
    say: "One store has 12 boxes of 10 pens. Another store has a crate of 100 pens, and 2 boxes of 10. Do they have the same number of pens? How do you know?",
    otherWay: "Is 12 tens the same as 1 hundred and 2 tens? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "they both have 120",
        "both have 120",
        "both are 120",
        "yes they both have 120",
        "yes because they both have 120",
        "12 tens is 120",
        "10 boxes make 100",
        "10 boxes is 100",
        "10 boxes is a hundred",
        "10 boxes is a crate",
        "10 boxes make a crate",
        "10 tens is 100",
        "10 tens make 100",
        "10 tens is a hundred",
        "10 tens make a hundred",
        "yes because 10 tens is 100",
        "yes because 10 tens is a hundred",
        "yes because 10 boxes is 100",
        "yes because 10 boxes is a hundred",
      ],
      mustInclude:
        "Says yes and why: 10 of the boxes, or 10 tens, make 100, or both have 120.",
      commonMistakes: [
        "no",
        "no because 12 is more than 2",
        "the first store has more",
        "the crate is bigger",
      ],
    },
    hint: "Take 10 of the 12 boxes, and tip all the pens into a crate. What do you have now?",
    answer:
      "Yes. 10 boxes of 10 is 100, and that's a crate. Then 2 boxes are left, so both stores have 120 pens.",
    lesson: {
      open: "It's all about how you pack them. Let's fill up a crate and see.",
      openAgain:
        "Here is another way. Count the boxes by tens, out loud. After a while you say the number that is on the crate. How many boxes did that take? Swap those boxes for a crate, and see what is left.",
      steps: [
        {
          ask: {
            say: "10 boxes have 10 pens in each. How many pens is that?",
            expected: { kind: "number", value: 100 },
          },
          hint: "Count by tens, once for each box.",
          answer: "100 pens. So 10 boxes fill up a crate.",
        },
        {
          ask: {
            say: "There are 12 boxes, and 10 of them go into a crate. How many boxes are left?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Count up from 10 until you say 12.",
          answer: "2 boxes. So 12 boxes is the same as a crate and 2 boxes.",
        },
        {
          ask: {
            say: "Now count them all. There is a crate of 100 pens, and 2 boxes of 10. How many pens is that?",
            expected: { kind: "number", value: 120 },
          },
          hint: "Start at 100, and count on by tens.",
          answer: "120 pens. Both stores have that many.",
        },
      ],
    },
    checks: [
      {
        say: "One store has 15 boxes of 10 cups. Another store has a crate of 100 cups, and 4 boxes of 10. Do they have the same number of cups? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "one has 150 and one has 140",
            "no one has 150 and one has 140",
            "the first one has 150 and the other one has 140",
            "150 is more than 140",
            "it's 150 and 140",
            "no it's 150 and 140",
            "no because 15 boxes is 150",
            "15 boxes is 150",
            "the first store has more",
            "the first one has more",
            "no the first store has more",
            "no the first one has more",
            "the first one has 1 more box",
            "the crate is only 10 boxes",
            "the other one is only 14 boxes",
            "that's only 14 boxes",
          ],
          mustInclude:
            "Says no and why: 150 isn't 140, or the crate and 4 boxes is only 14 boxes, or that the first store has more.",
          commonMistakes: [
            "yes",
            "the second store has more",
            "they both have 150",
            "the crate is bigger",
          ],
        },
      },
      {
        say: "One store has 20 boxes of 10 nails. Another store has 2 crates of 100 nails. Do they have the same number of nails? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "they both have 200",
            "both have 200",
            "both are 200",
            "yes they both have 200",
            "yes because they both have 200",
            "20 tens is 200",
            "20 boxes is 200",
            "20 boxes is 2 crates",
            "10 boxes make a crate",
            "10 boxes is a crate",
            "10 boxes is 100",
            "yes because 10 boxes is 100",
            "yes because 10 boxes make a crate",
            "10 tens is 100",
          ],
          mustInclude:
            "Says yes and why: both have 200, or 10 of the boxes make a crate.",
          commonMistakes: [
            "no",
            "no because 20 is more than 2",
            "the crates are bigger",
          ],
        },
      },
    ],
    samples: {
      right: [
        "yes cause ten boxes is a hundred",
        "they both have a hundred and twenty",
        "yeah it's the same ten boxes make one crate and then there's two more",
        "um twelve tens is a hundred and twenty so yes it's the same",
      ],
      wrong: ["no twelve is more", "the crate has more", "there are twelve"],
    },
  },
];

export const GRADE_2_NUMBERS_PAGES: Record<string, Page> = {
  "add-subtract-3-002": {
    about: "what goes with 70 to make 100",
    page: "7 and 3 make 10, so 70 and 30 make 100.",
    doodle: "blocks",
  },
  "add-subtract-3-003": {
    about: "what 36 and 20 is",
    page: "20 is 2 tens, so 36 and 20 is 56.",
    doodle: "blocks",
  },
  "add-subtract-3-004": {
    about: "making a ten to add 9 and 6",
    page: "9 and 6 is the same as 10 and 5.",
    doodle: "frame",
  },
  "add-subtract-4-002": {
    about: "an easy way to add 99",
    page: "To add 99, add 100 and take 1 away.",
    doodle: "star",
  },
  "add-subtract-4-003": {
    about: "adding three numbers the easy way",
    page: "You can add in any order, so start with an easy pair.",
    doodle: "bus",
  },
  "add-subtract-4-004": {
    about: "checking a take away by adding",
    page: "37 and 27 is 64, so 64 take away 27 is 37.",
    doodle: "blocks",
  },
  "place-value-3-002": {
    about: "what 10 tens make",
    page: "10 tens make 1 hundred.",
    doodle: "blocks",
  },
  "place-value-3-003": {
    about: "which numbers come between 290 and 310",
    page: "301 is more than 290, and less than 310.",
    doodle: "house",
  },
  "place-value-3-004": {
    about: "trading 10 ones for a ten",
    page: "2 tens and 14 ones is the same as 34.",
    doodle: "blocks",
  },
  "place-value-4-002": {
    about: "what is 10 less than 304",
    page: "10 less than 304 is 294.",
    doodle: "book",
  },
  "place-value-4-003": {
    about: "making the biggest number you can",
    page: "Put the biggest digit first, where it's worth the most.",
    doodle: "blocks",
  },
  "place-value-4-004": {
    about: "why 12 tens is 120",
    page: "12 tens is the same as 1 hundred and 2 tens.",
    doodle: "blocks",
  },
};

export const GRADE_2_NUMBERS_MUDDLES: Muddle[] = [
  {
    questionId: "add-subtract-3-002",
    claim:
      "There are 100 seats, and 45 of them are taken. 40 and 60 make 100, and 5 and 5 make 10. So 65 seats are empty.",
    isRight: false,
    then: {
      say: "How many seats are empty?",
      expected: { kind: "number", value: 55 },
    },
    oh: "Oh! 55. 45 and 65 is 110, and that's 10 too many.",
    look: "45 and 55 make 100.",
  },
  {
    questionId: "add-subtract-3-003",
    claim:
      "I added 52 and 30. That's 5 tens and 3 more tens, so it's 8 tens. The 2 ones stay the same. I got 82.",
    isRight: true,
    then: {
      say: "What is 52 and 30?",
      expected: { kind: "number", value: 82 },
    },
    oh: "Oh, good! 82. We got the same.",
    look: "52 and 30 is 82.",
  },
  {
    questionId: "add-subtract-3-004",
    claim:
      "I wanted to add 8 and 4. I moved 2 over to the 8, so I had 10. Then I added the 4, and I got 14.",
    isRight: false,
    then: { say: "What is 8 and 4?", expected: { kind: "number", value: 12 } },
    oh: "Oh! 12. I moved 2, so there are only 2 left to add.",
    look: "8 and 4 is the same as 10 and 2, and that's 12.",
  },
  {
    questionId: "add-subtract-4-002",
    claim:
      "I wanted 60 take away 29, so I did 60 take away 30. That's 30. Then I took 1 more away, and I got 29.",
    isRight: false,
    then: {
      say: "What is 60 take away 29?",
      expected: { kind: "number", value: 31 },
    },
    oh: "Oh! 31. I took away 1 too many, so I have to put it back.",
    look: "60 take away 29 is 31.",
  },
  {
    questionId: "add-subtract-4-003",
    claim:
      "I had to add 15 and 28 and 15. I put the fifteens together first, and that's 30. Then 28 more makes 58.",
    isRight: true,
    then: {
      say: "What is 15 and 28 and 15?",
      expected: { kind: "number", value: 58 },
    },
    oh: "Oh, good! 58. We got the same.",
    look: "15 and 15 is 30, and 28 more is 58.",
  },
  {
    questionId: "add-subtract-4-004",
    claim:
      "I said that 50 take away 23 is 37. Then I checked it, and 37 and 23 is 60. That's close to 50, so I say it's right.",
    isRight: false,
    then: {
      say: "What is 50 take away 23?",
      expected: { kind: "number", value: 27 },
    },
    oh: "Oh! 27. Close isn't good enough here. I should land right on 50.",
    look: "27 and 23 is 50, so 50 take away 23 is 27.",
  },
  {
    questionId: "place-value-3-002",
    claim:
      "I have 12 bags, with 10 beans in each bag. 10 bags is 100 beans. Then there are 2 more, so I have 102 beans.",
    isRight: false,
    then: {
      say: "How many beans do I have?",
      expected: { kind: "number", value: 120 },
    },
    oh: "Oh! 120. The last 2 were bags, and each bag has 10 beans in it.",
    look: "12 tens make 120.",
  },
  {
    questionId: "place-value-3-003",
    claim:
      "I was counting up. I said 107, 108, 109, and then I said 200. So 200 comes right after 109.",
    isRight: false,
    then: {
      say: "Which number comes right after 109?",
      expected: { kind: "number", value: 110 },
    },
    oh: "Oh! 110. I jumped over a lot of numbers.",
    look: "After 109 comes 110.",
  },
  {
    questionId: "place-value-3-004",
    claim:
      "I have 1 bag of 10 nuts, and 15 loose nuts. The crab has 2 bags of 10, and 3 loose ones. 2 bags is more than 1 bag, so the crab has more nuts.",
    isRight: false,
    then: {
      say: "Who has more nuts?",
      expected: {
        kind: "phrase",
        accept: [
          "you",
          "you do",
          "you have more",
          "you have 25",
          "it's you",
          "Dunno",
          "Dunno does",
          "Dunno has more",
        ],
        mustInclude: "Says Dunno, or you.",
        commonMistakes: ["the crab", "they have the same"],
      },
    },
    oh: "Oh! I do. I have 25, and the crab has 23. I forgot about my loose nuts.",
    look: "1 ten and 15 ones is 25.",
  },
  {
    questionId: "place-value-4-002",
    claim:
      "I wanted 10 more than 295. The 9 goes up to 10. So I wrote a 2, then a 10, and then a 5. That's 2,105.",
    isRight: false,
    then: {
      say: "What is 10 more than 295?",
      expected: { kind: "number", value: 305 },
    },
    oh: "Oh! 305. When I have 10 tens, I get a new hundred.",
    look: "10 more than 295 is 305.",
  },
  {
    questionId: "place-value-4-003",
    claim:
      "I have a 5, a 9 and a 3, and I want the smallest number. The 3 is small, so I put it first. Then I put the 9 and the 5, and I got 395.",
    isRight: false,
    then: {
      say: "What is the smallest number I can make?",
      expected: { kind: "number", value: 359 },
    },
    oh: "Oh! 359. The 5 has to come before the 9.",
    look: "359 is less than 395.",
  },
  {
    questionId: "place-value-4-004",
    claim:
      "I have 23 bags of 10 beans. 20 of the bags make 200 beans, and the other 3 make 30. So I have 230 beans.",
    isRight: true,
    then: {
      say: "How many beans do I have?",
      expected: { kind: "number", value: 230 },
    },
    oh: "Oh, good! 230. We got the same.",
    look: "23 tens make 230.",
  },
];
