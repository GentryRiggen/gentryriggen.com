import type { Question } from "../../types";
import { tapAsk, tapPicture } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const GRADE_1_MEASURES: Question[] = [
  {
    id: "word-problems-1-002",
    skill: "word-problems",
    level: 1,
    say: "Some kids are in a pool. 2 more kids jump in, and now there are 6 kids. How many kids were there at the start?",
    otherWay:
      "2 kids came late, and now there are 6 kids in all. How many were there before that?",
    expected: { kind: "number", value: 4 },
    sum: "6-2",
    hint: "Go back in time. The 2 new kids climb out again.",
    answer: "4 kids. 4 and 2 more make 6.",
    lesson: {
      open: "The start of this story is missing. So let's begin at the end, and go back.",
      openAgain:
        "Here is another way. Draw a dot for each kid at the end of the story. Cross out the ones that came late. Now count the dots with no X.",
      steps: [
        {
          ask: {
            say: "4 kids are in the sand, and the last one to come was Omar. How many kids were there before he came?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Hold up 4 fingers, and fold down 1.",
          answer: "3. Then Omar came, and that made 4.",
        },
        {
          ask: {
            say: "Some birds are on a roof. 2 more birds come, and now there are 5. How many birds were there at the start?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Send the 2 new birds away again.",
          answer: "3. 3 and 2 more make 5.",
        },
        {
          ask: {
            say: "Some cats are in a yard. 1 more cat comes, and now there are 7. How many cats were there at the start?",
            expected: { kind: "number", value: 6 },
          },
          hint: "Send the new cat away again.",
          answer: "6. 6 and 1 more make 7.",
        },
      ],
    },
    checks: [
      {
        say: "Lena has some shells. She finds 3 more, and now she has 8. How many shells did she have at the start?",
        expected: { kind: "number", value: 5 },
      },
      {
        say: "Some people are on a train. 4 more get on, and now there are 10. How many people were on the train at the start?",
        expected: { kind: "number", value: 6 },
      },
    ],
    samples: {
      right: ["four", "4", "4 kids", "um there were four kids at the start"],
      wrong: ["eight", "six", "two"],
    },
  },
  {
    id: "word-problems-1-003",
    skill: "word-problems",
    level: 1,
    ...tapAsk(
      "Omar has 5 pears, and he gives 2 of them away. You want to know how many he has left. What would you work out?",
      ["5 and 2 more", "*5 take away 2", "5 and 5 more", "5 take away 5"]
    ),
    otherWay:
      "Omar has 5 pears, and he gives 2 of them to a friend. How would you find out how many he has left?",
    hint: "Will he have more pears, or fewer?",
    answer: "5 take away 2. When you give things away, you have fewer of them.",
    lesson: {
      open: "Before you count, think about what happens in the story. Does it get more, or does it get less?",
      openAgain:
        "Here is another way. Act it out with blocks. Did you push some more in, or did you take some out? That tells you what to do with the numbers.",
      steps: [
        {
          ask: tapAsk(
            "Omar gives some of his pears away. What does that do to his pears?",
            ["He has more.", "*He has fewer.", "He has just as many."]
          ),
          hint: "Do the pears come to him, or do they go?",
          answer: "He has fewer. Some of them are gone.",
        },
        {
          ask: tapAsk(
            "3 bees are on a flower, and 2 more land on it. How would you find out how many there are now?",
            ["3 take away 2", "*3 and 2 more", "3 take away 3"]
          ),
          hint: "Are there more bees now, or fewer?",
          answer: "3 and 2 more. New bees came, so you add them.",
        },
        {
          ask: tapAsk(
            "8 bees are on a flower, and 4 of them fly off. How would you find out how many are left?",
            ["8 and 4 more", "4 and 4 more", "*8 take away 4"]
          ),
          hint: "Are there more bees now, or fewer?",
          answer: "8 take away 4. Some bees are gone, so you take them away.",
        },
      ],
    },
    prove: tapAsk(
      "Tess has 6 toy cars, and she gets 3 more. You want to know how many she has now. What would you work out?",
      ["6 take away 3", "3 and 3 more", "*6 and 3 more", "6 take away 6"]
    ),
    checks: [
      tapAsk(
        "Hugo has 9 crackers, and he eats 4 of them. You want to know how many are left. What would you work out?",
        ["*9 take away 4", "9 and 4 more", "4 and 4 more", "9 take away 9"]
      ),
      tapAsk(
        "7 cars are in a parking lot, and 2 more drive in. You want to know how many there are now. What would you work out?",
        ["7 take away 2", "2 and 2 more", "7 take away 7", "*7 and 2 more"]
      ),
      tapAsk(
        "10 lights are on, and 3 of them go out. You want to know how many are still on. What would you work out?",
        ["10 and 3 more", "*10 take away 3", "3 and 3 more", "10 take away 10"]
      ),
    ],
  },
  {
    id: "word-problems-1-004",
    skill: "word-problems",
    level: 1,
    say: "Nell picks up 3 red leaves, 4 yellow leaves and 3 brown leaves. How many leaves does she have?",
    otherWay: "What is 3 and 4 and 3?",
    expected: { kind: "number", value: 10 },
    sum: "3+4+3",
    hint: "Put two of the numbers together first, and then add the last one.",
    answer: "10 leaves. 3 and 3 is 6, and 4 more is 10.",
    lesson: {
      open: "You can add three numbers, too. Just take them two at a time.",
      openAgain:
        "Here is another way. Draw a dot for each thing. Make a little group for each number. Then count every dot. It doesn't matter which group you count first.",
      steps: [
        {
          ask: {
            say: "Nell starts with the red leaves and the brown leaves. What is 3 and 3?",
            expected: { kind: "number", value: 6 },
          },
          hint: "Hold up 3 fingers on each hand.",
          answer: "6. That's two of the numbers done.",
        },
        {
          ask: {
            say: "Now what is 2 and 2 and 1?",
            expected: { kind: "number", value: 5 },
          },
          hint: "First, do 2 and 2.",
          answer: "5. 2 and 2 is 4, and 1 more is 5.",
        },
        {
          ask: {
            say: "What is 5 and 2 and 5?",
            expected: { kind: "number", value: 12 },
          },
          hint: "First, do 5 and 5.",
          answer:
            "12. 5 and 5 is 10, and 2 more is 12. You can start with any two of them.",
        },
      ],
    },
    checks: [
      {
        say: "Kofi has 4 toy cars, 1 toy truck and 4 toy bikes. How many toys is that?",
        expected: { kind: "number", value: 9 },
      },
      {
        say: "Anya sees 6 ducks, 2 frogs and 4 crabs. How many animals is that?",
        expected: { kind: "number", value: 12 },
      },
    ],
    samples: {
      right: [
        "ten",
        "10",
        "10 leaves",
        "three and three is six and um four more is ten",
      ],
      wrong: ["seven", "nine", "three"],
    },
  },
  {
    id: "word-problems-2-003",
    skill: "word-problems",
    level: 2,
    say: "Kofi has 9 pens. Rosa has 3 fewer pens than Kofi. How many pens does Rosa have?",
    otherWay:
      "Kofi has 9 pens, and that's 3 more than Rosa has. How many pens does Rosa have?",
    expected: { kind: "number", value: 6 },
    sum: "9-3",
    hint: "Who has more pens? So should your number be bigger than 9, or smaller?",
    answer: "6 pens. Rosa has fewer than Kofi, so you go down 3 from 9.",
    lesson: {
      open: "Let's find out who has more first. After that, it's just a little bit of counting.",
      openAgain:
        "Here is another way. Draw a dot for each pen that Kofi has. Now draw a row for Rosa right under it, but stop 3 dots sooner. Then count Rosa's dots.",
      steps: [
        {
          ask: {
            say: "Kofi has 9 pens, and Rosa has 1 fewer. How many pens does Rosa have?",
            expected: { kind: "number", value: 8 },
          },
          hint: "Go down 1 from 9.",
          answer: "8. That's 1 fewer than 9.",
        },
        {
          ask: {
            say: "Kofi has 9 pens, and Omar has 2 more than that. How many pens does Omar have?",
            expected: { kind: "number", value: 11 },
          },
          hint: "This time, you go up.",
          answer: "11. Omar has more than Kofi, so you go up 2 from 9.",
        },
        {
          ask: {
            say: "Hugo has 5 plums, and Tess has 3 fewer. How many plums does Tess have?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Does Tess have more plums, or fewer?",
          answer: "2. Tess has fewer than Hugo, so you go down 3 from 5.",
        },
      ],
    },
    checks: [
      {
        say: "Hugo has 12 cards. Lena has 4 fewer cards than Hugo. How many cards does she have?",
        expected: { kind: "number", value: 8 },
      },
      {
        say: "Dev is 7 years old. His sister is 4 years older than he is. How old is his sister?",
        expected: { kind: "number", value: 11 },
      },
    ],
    samples: {
      right: ["six", "6", "6 pens", "she has six pens"],
      wrong: ["twelve", "three", "nine"],
    },
  },
  {
    id: "word-problems-2-004",
    skill: "word-problems",
    level: 2,
    say: "12 ducks are on a pond, and 5 of them swim away. Omar says that 17 ducks are left. How can you tell that he is wrong, without working it out?",
    otherWay:
      "There were 12 ducks, and some of them swam away. Why can't there be 17 left?",
    expected: {
      kind: "open",
      accept: [
        "17 is more than 12",
        "17 is bigger than 12",
        "it's more than 12",
        "it's too many",
        "that's too many",
        "that's more ducks",
        "there should be less",
        "there should be fewer",
        "it should be less",
        "it should be fewer",
        "it has to be less than 12",
        "it should be less than 12",
        "there were only 12",
        "there are only 12",
        "some ducks left",
        "they went away",
        "it can't get more",
        "he added",
        "it's 7",
        "there are 7",
      ],
      mustInclude:
        "Says why it can't be right: 17 is more than 12, there should be fewer ducks when some leave, or Omar added. Working it out and saying 7 is fine too.",
      commonMistakes: ["he's right", "it should be more", "it's 18"],
    },
    hint: "Think about the ducks on the pond. Did more come, or did some go?",
    answer:
      "Some ducks left, so there have to be fewer than 12. 17 is more than there were at the start.",
    lesson: {
      open: "You can catch a wrong answer just by thinking about the story. Let's try it.",
      openAgain:
        "Here is another way. Close your eyes, and see the story like a movie. Are there more things at the end, or fewer? Now look at the number. Does it go with your movie?",
      steps: [
        {
          ask: tapAsk(
            "6 cats sit on a wall, and 2 of them jump off. What do you know about the cats on the wall now?",
            [
              "There are more than 6.",
              "*There are fewer than 6.",
              "There are still 6 of them.",
            ]
          ),
          hint: "Did cats come, or did they go?",
          answer: "There are fewer than 6, because some of them went away.",
        },
        {
          ask: tapAsk(
            "6 cats were on the wall, and some of them jumped off. Which of these could be how many are left?",
            ["8", "6", "*4"]
          ),
          hint: "There were 6 cats. Now there have to be fewer.",
          answer: "4. The other numbers aren't less than 6.",
        },
        {
          ask: tapAsk(
            "7 bugs are on a leaf, and 3 more come. Which of these could be how many there are now?",
            ["*10", "4", "7"]
          ),
          hint: "This time, more bugs come.",
          answer: "10. It's the only one that is more than 7.",
        },
      ],
    },
    checks: [
      {
        say: "Dev has 9 beads, and he gets 4 more. He says that now he has 5 beads. How can you tell that he is wrong, without working it out?",
        expected: {
          kind: "open",
          accept: [
            "5 is less than 9",
            "it's less than 9",
            "it should be more",
            "it has to be more",
            "it should be more than 9",
            "it has to be more than 9",
            "he should have more",
            "he has more now",
            "he had 9 already",
            "he already had 9",
            "he got more",
            "he got more so it can't be less",
            "he took away",
            "it's 13",
            "13",
            "it can't get less",
          ],
          mustInclude:
            "Says why it can't be right: 5 is less than 9, he got more so it has to be more than 9, or he took away. Working it out and saying 13 is fine too.",
          commonMistakes: ["he's right", "it should be less", "it's 14"],
        },
      },
      {
        say: "15 grapes are in a bowl, and Hugo eats 6 of them. He says that 21 grapes are left. How can you tell that he is wrong, without working it out?",
        expected: {
          kind: "open",
          accept: [
            "21 is more than 15",
            "21 is bigger than 15",
            "it's more than 15",
            "it's too many",
            "that's too many",
            "there should be less",
            "there should be fewer",
            "it should be less",
            "it should be fewer",
            "it has to be less than 15",
            "it should be less than 15",
            "there were only 15",
            "he ate some",
            "it can't get more",
            "he added",
            "it's 9",
            "there are 9",
          ],
          mustInclude:
            "Says why it can't be right: 21 is more than 15, there should be fewer grapes when some are gone, or Hugo added. Working it out and saying 9 is fine too.",
          commonMistakes: ["he's right", "it should be more", "it's 10"],
        },
      },
    ],
    samples: {
      right: [
        "seventeen is more than twelve",
        "there can't be more ducks cause some went away",
        "there's only twelve ducks",
        "he did plus um and it should be less",
      ],
      wrong: ["he's right", "it should be more", "ducks can fly"],
    },
  },
  {
    id: "time-money-1-002",
    skill: "time-money",
    level: 1,
    say: "Dev starts to paint at 4 o'clock, and he paints for 1 hour. What time is he done?",
    otherWay: "It's 4 o'clock. What time will it be in 1 hour?",
    expected: {
      kind: "phrase",
      accept: ["5 o'clock", "five o'clock", "it's 5 o'clock", "5:00"],
      mustInclude: "Says 5 o'clock. Just 5 is fine.",
      commonMistakes: ["4:30", "3 o'clock", "4:01", "6 o'clock"],
    },
    hint: "What number comes after the 4 on a clock?",
    answer:
      "5 o'clock. In an hour, the short hand goes from one number to the next.",
    lesson: {
      open: "Let's see how far the short hand goes in an hour. It's slow, but it always gets there.",
      openAgain:
        "Here is another way. Draw a clock with all of its numbers. Put your finger on the hour. Every hour is one hop to the next number.",
      steps: [
        {
          ask: {
            say: "The short hand points to the 1. An hour later, it points to the next number. What number is that?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Count up from 1.",
          answer: "2. It goes one number in an hour.",
        },
        {
          ask: {
            say: "It's 7 o'clock. What time will it be in 1 hour?",
            expected: {
              kind: "phrase",
              accept: ["8 o'clock", "eight o'clock", "it's 8 o'clock", "8:00"],
              mustInclude: "Says 8 o'clock. Just 8 is fine.",
              commonMistakes: ["7:30", "6 o'clock", "7:01"],
            },
          },
          hint: "Go one number on.",
          answer: "8 o'clock. That's one number on from 7.",
        },
        {
          ask: {
            say: "It's 9 o'clock. What time was it 1 hour ago?",
            expected: {
              kind: "phrase",
              accept: ["8 o'clock", "eight o'clock", "it's 8 o'clock", "8:00"],
              mustInclude: "Says 8 o'clock. Just 8 is fine.",
              commonMistakes: ["10 o'clock", "9:30", "9 o'clock"],
            },
          },
          hint: "This time, you go back.",
          answer: "8 o'clock. An hour ago means one number back.",
        },
      ],
    },
    checks: [
      {
        say: "Priya gets to the beach at 2 o'clock, and she stays for 1 hour. What time does she leave?",
        expected: {
          kind: "phrase",
          accept: ["3 o'clock", "three o'clock", "it's 3 o'clock", "3:00"],
          mustInclude: "Says 3 o'clock. Just 3 is fine.",
          commonMistakes: ["1 o'clock", "2:30", "2:01", "4 o'clock"],
        },
      },
      {
        say: "It's 11 o'clock. What time will it be in 1 hour?",
        expected: {
          kind: "phrase",
          accept: ["12 o'clock", "twelve o'clock", "it's 12 o'clock", "12:00"],
          mustInclude: "Says 12 o'clock. Just 12 is fine. So is noon.",
          commonMistakes: ["1 o'clock", "10 o'clock", "11:30"],
        },
      },
    ],
    samples: {
      right: [
        "five o'clock",
        "5",
        "at five",
        "um it's going to be five o'clock",
      ],
      wrong: ["four thirty", "three o'clock", "six"],
    },
  },
  {
    id: "time-money-1-003",
    skill: "time-money",
    level: 1,
    ...tapPicture("The show starts at half past 2. Which clock shows that?", [
      ["2 o'clock", { kind: "clock", hour: 2, minute: 0 }],
      ["half past 6", { kind: "clock", hour: 6, minute: 30 }],
      ["*half past 2", { kind: "clock", hour: 2, minute: 30 }],
      ["half past 3", { kind: "clock", hour: 3, minute: 30 }],
    ]),
    otherWay:
      "Half past 2 is half an hour after 2 o'clock. Which clock shows that?",
    hint: "Find the long hand first. After half an hour, it points straight down.",
    answer:
      "It's the one with the long hand on the 6, and the short hand between the 2 and the 3.",
    lesson: {
      open: "Half past means that half of the hour is gone. Let's see what the hands do.",
      openAgain:
        "Here is another way. Put a pencil on a clock, from the 12 to the 6. That cuts the clock in half. The long hand starts at the top, and when it gets to the bottom, half of the hour is gone.",
      steps: [
        {
          ask: tapAsk(
            "This clock says half past 5. Which number is the long hand pointing to?",
            ["5", "*6", "12"],
            { picture: { kind: "clock", hour: 5, minute: 30 } }
          ),
          hint: "The long hand is the one that almost gets to the edge.",
          answer: "6. At half past, the long hand points straight down.",
        },
        {
          ask: tapAsk(
            "It's half past 5. Which two numbers is the short hand between?",
            ["4 and 5", "*5 and 6", "6 and 7"],
            { picture: { kind: "clock", hour: 5, minute: 30 } }
          ),
          hint: "It has gone past the 5. What comes next?",
          answer: "5 and 6. The short hand is halfway to the next hour.",
        },
        {
          ask: tapPicture("Now find half past 8. Which clock shows that?", [
            ["8 o'clock", { kind: "clock", hour: 8, minute: 0 }],
            ["half past 7", { kind: "clock", hour: 7, minute: 30 }],
            ["*half past 8", { kind: "clock", hour: 8, minute: 30 }],
          ]),
          hint: "The long hand points straight down. The short hand has gone past the 8, but it isn't at the 9 yet.",
          answer: "It's the one with the short hand between the 8 and the 9.",
        },
      ],
    },
    prove: tapPicture("Lunch is at half past 11. Which clock shows that?", [
      ["half past 10", { kind: "clock", hour: 10, minute: 30 }],
      ["*half past 11", { kind: "clock", hour: 11, minute: 30 }],
      ["11 o'clock", { kind: "clock", hour: 11, minute: 0 }],
      ["half past 12", { kind: "clock", hour: 12, minute: 30 }],
    ]),
    checks: [
      tapPicture("The bus comes at half past 4. Which clock shows that?", [
        ["*half past 4", { kind: "clock", hour: 4, minute: 30 }],
        ["half past 5", { kind: "clock", hour: 5, minute: 30 }],
        ["4 o'clock", { kind: "clock", hour: 4, minute: 0 }],
        ["half past 6", { kind: "clock", hour: 6, minute: 30 }],
      ]),
      tapPicture("The store opens at half past 9. Which clock shows that?", [
        ["9 o'clock", { kind: "clock", hour: 9, minute: 0 }],
        ["half past 10", { kind: "clock", hour: 10, minute: 30 }],
        ["half past 8", { kind: "clock", hour: 8, minute: 30 }],
        ["*half past 9", { kind: "clock", hour: 9, minute: 30 }],
      ]),
      tapPicture("The game is over at half past 1. Which clock shows that?", [
        ["half past 12", { kind: "clock", hour: 12, minute: 30 }],
        ["1 o'clock", { kind: "clock", hour: 1, minute: 0 }],
        ["*half past 1", { kind: "clock", hour: 1, minute: 30 }],
        ["half past 2", { kind: "clock", hour: 2, minute: 30 }],
      ]),
    ],
  },
  {
    id: "time-money-1-004",
    skill: "time-money",
    level: 1,
    say: "Lena has 2 dimes and 3 pennies. How many cents is that?",
    otherWay:
      "A dime is worth 10 cents, and a penny is worth 1 cent. How much are 2 dimes and 3 pennies?",
    picture: {
      kind: "coins",
      coins: ["dime", "dime", "penny", "penny", "penny"],
    },
    expected: { kind: "number", value: 23 },
    sum: "2*10+3",
    hint: "Count the dimes by tens first. Then count on by ones for the pennies.",
    answer: "23 cents. 10, 20, and then 21, 22, 23.",
    lesson: {
      open: "Start with the coins that are worth the most, and it gets a lot easier.",
      openAgain:
        "Here is another way. Draw 10 dots for every dime, and 1 dot for every penny. Then count every dot. The dimes make the full tens.",
      steps: [
        {
          ask: {
            say: "Lena puts down 2 dimes. How many cents is that?",
            picture: { kind: "coins", coins: ["dime", "dime"] },
            expected: { kind: "number", value: 20 },
          },
          hint: "Count by tens.",
          answer: "20. 10 and 10 make 20.",
        },
        {
          ask: {
            say: "Now there is 1 dime and 4 pennies. How many cents is that?",
            picture: {
              kind: "coins",
              coins: ["dime", "penny", "penny", "penny", "penny"],
            },
            expected: { kind: "number", value: 14 },
          },
          hint: "Start at 10, and count on by ones.",
          answer: "14. 10, and then 11, 12, 13, 14.",
        },
        {
          ask: {
            say: "Now there are 3 dimes and 1 penny. How many cents is that?",
            picture: {
              kind: "coins",
              coins: ["dime", "dime", "dime", "penny"],
            },
            expected: { kind: "number", value: 31 },
          },
          hint: "Count the dimes by tens first.",
          answer: "31. 10, 20, 30, and then 31.",
        },
      ],
    },
    checks: [
      {
        say: "Hugo has 4 dimes and 2 pennies. How many cents is that?",
        picture: {
          kind: "coins",
          coins: ["dime", "dime", "dime", "dime", "penny", "penny"],
        },
        expected: { kind: "number", value: 42 },
      },
      {
        say: "Nell has 1 dime and 6 pennies. How many cents is that?",
        picture: {
          kind: "coins",
          coins: ["dime", "penny", "penny", "penny", "penny", "penny", "penny"],
        },
        expected: { kind: "number", value: 16 },
      },
    ],
    samples: {
      right: [
        "twenty three",
        "23",
        "23 cents",
        "ten twenty um twenty one twenty two twenty three",
      ],
      wrong: ["five", "thirty two", "fifty"],
    },
  },
  {
    id: "time-money-2-003",
    skill: "time-money",
    level: 2,
    say: "It's half past 3. Nell says the clock is broken, because the short hand isn't on the 3. Is she right? How do you know?",
    otherWay:
      "At half past 3, the short hand isn't on the 3. Is that right, or is the clock broken? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "it's between 3 and 4",
        "the short hand is between 3 and 4",
        "it's in between 3 and 4",
        "it's halfway to 4",
        "the short hand is halfway to 4",
        "it's half way to 4",
        "it's going to 4",
        "it's on its way to 4",
        "it moves too",
        "the short hand moves too",
        "the little hand moves too",
        "both hands move",
        "half the hour is gone",
        "half an hour went by",
        "it's only on the 3 at 3 o'clock",
        "it's on the 3 at 3 o'clock",
        "it's not 3 o'clock",
        "it's not 3 o'clock anymore",
        "it's after 3 o'clock",
      ],
      mustInclude:
        "Says why the clock is fine: the short hand moves too, it is between 3 and 4, half of the hour is gone, or it is only right on the 3 at 3 o'clock.",
      commonMistakes: [
        "it should be on the 3",
        "she's right",
        "yes because it has to be on the 3",
        "it should be on the 6",
      ],
    },
    hint: "What does the short hand do while the long hand goes around?",
    answer:
      "She isn't right. The short hand moves a little all the time. At half past 3, it's halfway between the 3 and the 4.",
    lesson: {
      open: "Both hands are always moving, but one of them is slow. Let's watch the slow one.",
      openAgain:
        "Here is another way. Think of a snail that takes an hour to walk from one number to the next. When half of the hour is gone, where is the snail?",
      steps: [
        {
          ask: {
            say: "It's right on the hour here. Which number is the short hand pointing to?",
            picture: { kind: "clock", hour: 3, minute: 0 },
            expected: { kind: "number", value: 3 },
          },
          hint: "The short hand is the little one.",
          answer: "3. So it's 3 o'clock.",
        },
        {
          ask: {
            say: "The short hand is on the 3. An hour goes by, and it gets to the next number. What number is that?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Go one number on.",
          answer: "4. So it has a whole hour to get from the 3 to the 4.",
        },
        {
          ask: tapAsk(
            "Go back to 3 o'clock. This time, only half an hour goes by. Where is the short hand now?",
            ["still on the 3", "on the 4 already", "*halfway from 3 to 4"]
          ),
          hint: "Think of a snail that takes an hour to walk from the 3 to the 4. How far does it get in half an hour?",
          answer:
            "It's halfway from 3 to 4. That's why it isn't on a number at half past.",
        },
      ],
    },
    checks: [
      {
        say: "It's half past 8. Where does the short hand point? Tell me how you know.",
        expected: {
          kind: "open",
          accept: [
            "between 8 and 9",
            "it's between 8 and 9",
            "in between 8 and 9",
            "between the 8 and the 9",
            "halfway between 8 and 9",
            "halfway to 9",
            "it's halfway to 9",
            "half way to 9",
            "in the middle of 8 and 9",
            "in the middle between 8 and 9",
          ],
          mustInclude:
            "Says that it is between 8 and 9. A reason isn't needed.",
          commonMistakes: [
            "on the 8",
            "on the 9",
            "on the 6",
            "between 7 and 8",
          ],
        },
      },
      {
        say: "Hugo sees the short hand halfway between the 1 and the 2. He says it's 2 o'clock. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 1:30",
            "it's half past 1",
            "it's one thirty",
            "1:30",
            "half past 1",
            "one thirty",
            "it's not 2 yet",
            "it isn't 2 yet",
            "it's not there yet",
            "it isn't on the 2",
            "it's not on the 2",
            "it has to be on the 2",
            "it should be on the 2",
            "it's only halfway to 2",
            "it's only halfway there",
          ],
          mustInclude:
            "Says that it is half past 1, or that it isn't 2 yet because the short hand isn't on the 2.",
          commonMistakes: [
            "it's 3 o'clock",
            "it's half past 2",
            "it's 1 o'clock",
            "he's right",
          ],
        },
      },
    ],
    samples: {
      right: [
        "the little hand moves too",
        "it's in the middle of three and four cause it's half",
        "no it's half way to the four",
        "because it's only on the three when it's three o'clock um and now it's later",
      ],
      wrong: [
        "yes it has to be on the three",
        "it should be on the six",
        "I don't have a clock",
      ],
    },
  },
  {
    id: "time-money-2-004",
    skill: "time-money",
    level: 2,
    ...tapAsk("Which of these takes about 1 minute?", [
      "watching a whole movie",
      "sleeping all night",
      "*putting on your shoes",
      "growing a sunflower",
    ]),
    otherWay:
      "Something takes about as long as counting slowly to 60. Which of these is it?",
    hint: "A minute is short. You could sing a little song in a minute.",
    answer:
      "Putting on your shoes. The others take hours, or even longer than a day.",
    lesson: {
      open: "Some things are over in a blink, and some take all day. Let's put a few in order.",
      openAgain:
        "Here is another way. Look at a clock, and close your eyes. Open them when you think a minute is over. Were you close? Now think about what you could do in that time.",
      steps: [
        {
          ask: tapAsk("Which of these takes the longest?", [
            "clapping your hands",
            "eating your lunch",
            "*sleeping all night",
          ]),
          hint: "See each one in your head, from start to end.",
          answer: "Sleeping all night. That takes many hours.",
        },
        {
          ask: tapAsk("Which of these is the fastest?", [
            "*clapping your hands",
            "eating your lunch",
            "reading a long book",
          ]),
          hint: "See each one in your head, from start to end.",
          answer: "Clapping your hands. That takes about a second.",
        },
        {
          ask: tapAsk("Which of these is the longest time?", [
            "1 minute",
            "*1 hour",
            "1 second",
          ]),
          hint: "In 1 second you can clap once. In 1 minute you can wash your hands. What about the other one?",
          answer: "1 hour. An hour is 60 minutes, and a minute is 60 seconds.",
        },
      ],
    },
    prove: tapAsk("Which of these takes about 1 hour?", [
      "zipping up a jacket",
      "*playing a soccer game",
      "jumping up one time",
      "learning to walk",
    ]),
    checks: [
      tapAsk("Which of these takes about 1 second?", [
        "eating a bowl of soup",
        "flying to the moon",
        "walking to school",
        "*blinking your eyes",
      ]),
      tapAsk("Which of these takes many days?", [
        "*growing a tomato",
        "cooking an egg",
        "washing a car",
        "taking a bath",
      ]),
      tapAsk("Which of these takes a few hours?", [
        "pouring a glass of milk",
        "saying your name",
        "*driving to a far city",
        "closing a window",
      ]),
    ],
  },
  {
    id: "fractions-1-002",
    skill: "fractions",
    level: 1,
    say: "You have 1 cookie, and you want to share it with a friend. How can you cut it, so that it's fair?",
    otherWay:
      "Two people want the same cookie. How should they cut it, so that nobody gets more?",
    expected: {
      kind: "open",
      accept: [
        "in half",
        "cut it in half",
        "break it in half",
        "in halves",
        "into halves",
        "down the middle",
        "cut it down the middle",
        "in the middle",
        "cut it in the middle",
        "right down the middle",
        "right in the middle",
        "in two equal parts",
        "in 2 equal parts",
        "into 2 equal parts",
        "in 2 equal pieces",
        "into 2 equal pieces",
        "2 equal pieces",
        "2 pieces that are the same",
        "two pieces that are the same",
        "two pieces the same size",
        "2 pieces the same size",
        "make both the same size",
        "make them the same size",
        "both the same size",
      ],
      mustInclude:
        "Says to cut it in half, down the middle, or so that both parts are the same size. Any other way where they both get the same amount is fine too.",
      commonMistakes: [
        "one big piece and one small piece",
        "in 3 pieces",
        "give my friend a little bit",
        "give my friend a small piece",
      ],
    },
    hint: "How many pieces do you need? And how big should they be?",
    answer: "Cut it in half. You get two parts, and they are the same size.",
    lesson: {
      open: "Cutting is easy. Cutting it so that nobody grumbles is harder. Let's try it.",
      openAgain:
        "Here is another way. Fold a piece of paper, so that the edges meet. Now open it up. The fold is right where you would cut.",
      steps: [
        {
          ask: {
            say: "You and a friend each want a piece of 1 cookie. How many pieces do you need?",
            expected: { kind: "number", value: 2 },
          },
          hint: "You get a piece, a friend gets a piece, and that's all.",
          answer: "2. That's a piece for you, and a piece for your friend.",
        },
        {
          ask: tapAsk("How big should the pieces be, so that it's fair?", [
            "one big and one tiny",
            "*both the same size",
            "it doesn't matter",
          ]),
          hint: "Nobody should get more.",
          answer: "Both the same size. Then nobody gets more.",
        },
        {
          ask: tapPicture(
            "Here are 3 long sandwiches. Which one is cut into 2 equal parts?",
            [
              ["one third", { kind: "fractionBar", parts: 3, shaded: 1 }],
              ["*one half", { kind: "fractionBar", parts: 2, shaded: 1 }],
              ["one fourth", { kind: "fractionBar", parts: 4, shaded: 1 }],
            ]
          ),
          hint: "Count all the parts first, colored or not.",
          answer: "It's the one with just 2 parts. Each part is a half.",
        },
      ],
    },
    checks: [
      {
        say: "4 kids want to share 1 sandwich. How can they cut it, so that it's fair?",
        expected: {
          kind: "open",
          accept: [
            "in 4 equal pieces",
            "into 4 equal pieces",
            "in 4 equal parts",
            "into 4 equal parts",
            "4 equal pieces",
            "4 equal parts",
            "in fourths",
            "into fourths",
            "in quarters",
            "into quarters",
            "4 pieces that are the same",
            "four pieces that are the same",
            "4 pieces the same size",
            "four pieces the same size",
            "in half and in half again",
            "in half and then in half again",
            "cut it in half and then cut the halves in half",
          ],
          mustInclude:
            "Says to cut it into 4 parts of the same size, or in half and then in half again. Any other way where all 4 get the same amount is fine too.",
          commonMistakes: [
            "in half",
            "in 2 pieces",
            "in 3 pieces",
            "one big piece and 3 small pieces",
          ],
        },
      },
      {
        say: "Tess breaks a cracker, and she gives Omar the small piece. Omar says that isn't fair. What should she do with the next cracker?",
        expected: {
          kind: "open",
          accept: [
            "break it in half",
            "break it in the middle",
            "break it down the middle",
            "in half",
            "in the middle",
            "down the middle",
            "cut it in half",
            "make 2 equal pieces",
            "make two equal pieces",
            "make both the same size",
            "make them the same size",
            "make them the same",
            "make the pieces the same",
            "make the pieces the same size",
            "both the same size",
            "give him half",
            "give him a half",
            "give him the big piece",
            "give Omar the big piece",
          ],
          mustInclude:
            "Says to break it in half, or to make both pieces the same size. Giving Omar the big piece this time is fine too.",
          commonMistakes: [
            "eat it",
            "give him a small piece again",
            "break it in 3",
          ],
        },
      },
    ],
    samples: {
      right: [
        "cut it right in the middle",
        "in half",
        "two pieces and um they have to be the same",
        "you make them the same size",
      ],
      wrong: [
        "give my friend a little bit",
        "in three pieces",
        "one big one and one small one",
      ],
    },
  },
  {
    id: "fractions-1-003",
    skill: "fractions",
    level: 1,
    say: "A long sandwich is cut into 4 equal pieces, and you eat the colored piece. What do we call that much of a sandwich?",
    otherWay:
      "You cut something into 4 equal parts. What do we call 1 of them?",
    picture: { kind: "fractionBar", parts: 4, shaded: 1 },
    expected: {
      kind: "phrase",
      accept: [
        "1/4",
        "one fourth",
        "1 fourth",
        "a fourth",
        "one quarter",
        "1 quarter",
        "a quarter",
        "1 out of 4",
        "one out of four",
      ],
      mustInclude:
        "Says one fourth, in any way, such as a quarter or 1 out of 4.",
      commonMistakes: ["a half", "a third", "one fifth", "three fourths"],
    },
    hint: "It sounds a bit like the number of parts.",
    answer: "One fourth. You can say a quarter, too.",
    lesson: {
      open: "Every kind of piece has its own name. Let's start with a sandwich in just 2 parts.",
      openAgain:
        "Here is another way. Fold a strip of paper down the middle, and then fold it again. Open it up, and count the parts. The name of a part comes from how many there are.",
      steps: [
        {
          ask: {
            say: "This sandwich is cut into 2 equal pieces. What do we call the colored piece?",
            picture: { kind: "fractionBar", parts: 2, shaded: 1 },
            expected: {
              kind: "phrase",
              accept: [
                "1/2",
                "one half",
                "1 half",
                "a half",
                "half",
                "1 out of 2",
                "one out of two",
              ],
              mustInclude: "Says one half, in any way, such as 1 out of 2.",
              commonMistakes: ["a fourth", "a third", "all of it"],
            },
          },
          hint: "Two friends could share it, and that would be fair.",
          answer: "One half. It takes 2 halves to make the whole sandwich.",
        },
        {
          ask: {
            say: "Now each half is cut into 2 equal pieces. How many pieces are there now?",
            picture: { kind: "fractionBar", parts: 4, shaded: 0 },
            expected: { kind: "number", value: 4 },
          },
          hint: "Count all the parts.",
          answer: "4. They are smaller now, so they need a new name.",
        },
        {
          ask: tapAsk(
            "4 equal pieces make a whole sandwich. How many of them are in half of it?",
            ["*2", "1", "3"],
            { picture: { kind: "fractionBar", parts: 4, shaded: 2 } }
          ),
          hint: "The colored part is half of the sandwich.",
          answer:
            "2. So one piece is less than a half, and it has its own name.",
        },
      ],
    },
    checks: [
      {
        say: "A wall has 4 equal parts, and the colored part is painted. How much of the wall is painted?",
        picture: { kind: "fractionBar", parts: 4, shaded: 1 },
        expected: {
          kind: "phrase",
          accept: [
            "1/4",
            "one fourth",
            "1 fourth",
            "a fourth",
            "one quarter",
            "1 quarter",
            "a quarter",
            "1 out of 4",
            "one out of four",
          ],
          mustInclude:
            "Says one fourth, in any way, such as a quarter or 1 out of 4.",
          commonMistakes: ["a half", "a third", "three fourths"],
        },
      },
      {
        say: "A garden has 2 equal parts, and the colored part has flowers. How much of the garden has flowers?",
        picture: { kind: "fractionBar", parts: 2, shaded: 1 },
        expected: {
          kind: "phrase",
          accept: [
            "1/2",
            "one half",
            "1 half",
            "a half",
            "half",
            "1 out of 2",
            "one out of two",
          ],
          mustInclude: "Says one half, in any way, such as 1 out of 2.",
          commonMistakes: ["a fourth", "a third", "all of it"],
        },
      },
    ],
    samples: {
      right: [
        "one fourth",
        "a quarter",
        "a fourth",
        "um it's one fourth of it",
      ],
      wrong: ["a half", "a third", "all of it"],
    },
  },
  {
    id: "fractions-1-004",
    skill: "fractions",
    level: 1,
    ...tapAsk(
      "The cups are all the same size. Which of these is the most juice?",
      ["half a cup", "an empty cup", "a fourth of a cup", "*a full cup"]
    ),
    otherWay:
      "You are very thirsty, and all the cups are the same size. Which of these has the most to drink?",
    hint: "Think about where the juice comes up to in each cup.",
    answer:
      "A full cup. Half a cup is less than that, and a fourth of a cup is even less.",
    lesson: {
      open: "Let's pour some juice, and see how high it comes.",
      openAgain:
        "Here is another way. Draw 3 tall cups. Leave one empty, fill one all the way up, and fill one up to the middle. Now put them in order, from the least juice to the most. Where would a cup that is a fourth full go?",
      steps: [
        {
          ask: tapAsk(
            "A cup is half full. You pour in just as much again. How full is it now?",
            ["still half full", "*full to the top", "a fourth full"]
          ),
          hint: "How many halves make a whole?",
          answer: "Full to the top. 2 halves make a whole cup.",
        },
        {
          ask: tapAsk(
            "Now you share a full cup with a friend, and you both get the same. How much do you get?",
            ["a full cup", "*half a cup", "an empty cup"]
          ),
          hint: "Two of you share it, and it has to be fair.",
          answer: "Half a cup. That's less than a full cup.",
        },
        {
          ask: tapAsk(
            "Now you share your half with another friend. How much do you get?",
            ["half a cup", "*a fourth of a cup", "a full cup"]
          ),
          hint: "You have to split the half in two. So is it more than a half, or less?",
          answer: "A fourth of a cup. Every time you share, it gets less.",
        },
      ],
    },
    prove: tapAsk(
      "The bowls are all the same size. Which of these has the least soup, but still has some?",
      ["*a fourth of a bowl", "a full bowl", "half a bowl", "an empty bowl"]
    ),
    checks: [
      tapAsk(
        "The boxes are all the same size. Which of these is more than half a box of sand?",
        ["a fourth of a box", "an empty box", "*a full box", "half a box"]
      ),
      tapAsk(
        "The jars are all the same size. Which of these is less than a fourth of a jar?",
        ["half a jar", "*an empty jar", "a full jar", "a fourth of a jar"]
      ),
      tapAsk(
        "The pails are all the same size. Which of these is less than a full pail, but more than a fourth of a pail?",
        ["a fourth of a pail", "a full pail", "an empty pail", "*half a pail"]
      ),
    ],
  },
  {
    id: "fractions-2-003",
    skill: "fractions",
    level: 2,
    say: "Anya has 8 grapes, and she gives half of them to Ravi. How many grapes does Ravi get?",
    otherWay: "What is half of 8?",
    expected: { kind: "number", value: 4 },
    sum: "8/2",
    hint: "Deal them out. One for Anya, one for Ravi, until they are all gone.",
    answer: "4 grapes. 4 and 4 make 8, so 4 is half of 8.",
    lesson: {
      open: "You can take half of a pile, just like half of a pie. Let's start with a little pile.",
      openAgain:
        "Here is another way. Put your blocks in a row. Take one from each end, and put them in two piles. Keep going, until the row is gone. Each pile is half.",
      steps: [
        {
          ask: {
            say: "Anya has 4 grapes, and she gives half of them to Ravi. How many does Ravi get?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Deal them out, until they are all gone.",
          answer: "2. 2 and 2 make 4.",
        },
        {
          ask: {
            say: "What number and the same number again make 6?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Hold up the same number of fingers on each hand, until you have 6.",
          answer: "3. 3 and 3 make 6, so 3 is half of 6.",
        },
        {
          ask: {
            say: "5 is half of a number. What is the number?",
            expected: { kind: "number", value: 10 },
          },
          hint: "The 5 is one half. Put the other half with it.",
          answer: "10. 5 and 5 make 10.",
        },
      ],
    },
    checks: [
      {
        say: "Omar has 10 cards, and he gives half of them to a friend. How many cards does the friend get?",
        expected: { kind: "number", value: 5 },
      },
      {
        say: "There are 12 eggs in a box, and half of them are brown. How many eggs are brown?",
        expected: { kind: "number", value: 6 },
      },
    ],
    samples: {
      right: [
        "four",
        "4",
        "4 grapes",
        "one for her one for him um they both get four",
      ],
      wrong: ["two", "eight", "six"],
    },
  },
  {
    id: "fractions-2-004",
    skill: "fractions",
    level: 2,
    say: "A pizza is cut into fourths. 4 friends each take one of the pieces. Is any pizza left? How do you know?",
    otherWay:
      "4 friends each take one fourth of a pizza. What do they leave behind, and how can you tell?",
    expected: {
      kind: "open",
      accept: [
        "4 fourths is the whole pizza",
        "4 fourths is a whole pizza",
        "4 fourths is the whole thing",
        "4 fourths make a whole",
        "4 fourths makes a whole",
        "4 fourths is all of it",
        "there are only 4 pieces",
        "there were only 4 pieces",
        "there's only 4 pieces",
        "no because there are only 4 pieces",
        "no because there were only 4 pieces",
        "no because there are 4 pieces",
        "no because there's 4 pieces",
        "there are 4 pieces and 4 friends",
        "no because they took all 4",
        "no because they took all of them",
        "they took all 4 pieces",
        "4 take away 4 is 0",
      ],
      mustInclude:
        "Says no and why: fourths means 4 pieces and they took all 4, or 4 fourths make the whole pizza.",
      commonMistakes: [
        "yes",
        "yes one piece",
        "yes a fourth is left",
        "a half is left",
      ],
    },
    hint: "How many pieces do you get when you cut a pizza into fourths?",
    answer:
      "Nothing is left. Fourths means that there are 4 pieces, and all 4 of them are gone.",
    lesson: {
      open: "Let's take the pizza apart, and see how many pieces make all of it.",
      openAgain:
        "Here is another way. Draw a square, and draw a big plus sign in it. Now it has 4 equal parts. Color a part for each friend. Is there any white left?",
      steps: [
        {
          ask: {
            say: "A long sandwich is cut into fourths. How many pieces is that?",
            picture: { kind: "fractionBar", parts: 4, shaded: 0 },
            expected: { kind: "number", value: 4 },
          },
          hint: "Count all the parts.",
          answer: "4. The word fourth tells you.",
        },
        {
          ask: {
            say: "3 friends each take a fourth of the sandwich. How many fourths are left?",
            picture: { kind: "fractionBar", parts: 4, shaded: 3 },
            expected: { kind: "number", value: 1 },
          },
          hint: "Count the parts with no color.",
          answer: "1. There is still a piece for one more friend.",
        },
        {
          ask: tapAsk(
            "Here is a new sandwich, cut into halves. 2 friends each take a half. How much of it is left?",
            ["*none of it", "one half", "one fourth"]
          ),
          hint: "How many halves make a whole?",
          answer: "None of it. 2 halves make a whole, and they are both gone.",
        },
      ],
    },
    checks: [
      {
        say: "A cake is cut into halves. Rosa takes one half, and Kofi takes the other half. Is any cake left? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "2 halves is the whole cake",
            "2 halves is a whole cake",
            "two halves is the whole cake",
            "2 halves make a whole",
            "2 halves makes a whole",
            "two halves make a whole",
            "half and half is all of it",
            "half and half is the whole cake",
            "half and half is a whole",
            "there are only 2 pieces",
            "there were only 2 pieces",
            "there's only 2 pieces",
            "no because there are only 2 pieces",
            "no because there were only 2 pieces",
            "no because they took both",
            "no because they took both halves",
            "they took both",
            "they took both pieces",
            "they took both halves",
          ],
          mustInclude:
            "Says no and why: halves means 2 pieces and they took both, or 2 halves make the whole cake.",
          commonMistakes: ["yes", "yes a half", "a fourth is left"],
        },
      },
      {
        say: "A pie is cut into fourths, and 3 friends each take one of the pieces. Is any pie left? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "one piece is left",
            "1 piece is left",
            "yes one piece",
            "yes 1 piece",
            "yes because one piece is left",
            "yes because there are 4 pieces",
            "there are 4 pieces",
            "there were 4 pieces",
            "yes because there were 4 pieces",
            "one fourth is left",
            "a fourth is left",
            "yes a fourth",
            "yes one fourth",
            "a quarter is left",
            "yes a quarter",
            "4 take away 3 is 1",
            "only 3 pieces are gone",
            "yes because they only took 3",
            "they only took 3",
          ],
          mustInclude:
            "Says yes and why: there are 4 pieces and only 3 are gone, or 1 piece, a fourth, is left.",
          commonMistakes: ["no", "no they ate it all", "a half is left"],
        },
      },
    ],
    samples: {
      right: [
        "no cause there's just four pieces",
        "no because everybody took one and um there's four",
        "they took all four pieces",
        "four fourths is a whole pizza",
      ],
      wrong: ["yes one piece", "a half is left", "I like pizza"],
    },
  },
];

export const GRADE_1_MEASURES_PAGES: Record<string, Page> = {
  "word-problems-1-002": {
    about: "how a story started",
    page: "4 kids and 2 more kids is 6 kids.",
    doodle: "sun",
  },
  "word-problems-1-003": {
    about: "picking what to work out",
    page: "Giving 2 away means take away 2.",
    doodle: "bat",
  },
  "word-problems-1-004": {
    about: "adding three numbers",
    page: "3 and 4 and 3 is 10.",
    doodle: "frame",
  },
  "word-problems-2-003": {
    about: "what 3 fewer means",
    page: "3 fewer than 9 is 6.",
    doodle: "frame",
  },
  "word-problems-2-004": {
    about: "how to catch a wrong answer",
    page: "When some ducks leave, there are fewer ducks.",
    doodle: "egg",
  },
  "time-money-1-002": {
    about: "what time it is in an hour",
    page: "1 hour after 4 o'clock is 5 o'clock.",
    doodle: "clock",
  },
  "time-money-1-003": {
    about: "half past on a clock",
    page: "At half past, the long hand points down.",
    doodle: "clock",
  },
  "time-money-1-004": {
    about: "counting dimes and pennies",
    page: "2 dimes and 3 pennies are worth 23 cents.",
    doodle: "rows",
  },
  "time-money-2-003": {
    about: "where the short hand is at half past",
    page: "At half past 3, it's between 3 and 4.",
    doodle: "clock",
  },
  "time-money-2-004": {
    about: "how long a minute is",
    page: "Putting on your shoes takes about a minute.",
    doodle: "clock",
  },
  "fractions-1-002": {
    about: "cutting a cookie so it's fair",
    page: "Half and half is fair for 2 friends.",
    doodle: "pie",
  },
  "fractions-1-003": {
    about: "what 1 of 4 equal pieces is called",
    page: "1 of 4 equal parts is one fourth.",
    doodle: "rows",
  },
  "fractions-1-004": {
    about: "full, half full and a fourth full",
    page: "A half is more than a fourth.",
    doodle: "boat",
  },
  "fractions-2-003": {
    about: "half of a pile of grapes",
    page: "Half of 8 is 4.",
    doodle: "egg",
  },
  "fractions-2-004": {
    about: "what 4 fourths make",
    page: "4 fourths make a whole pizza.",
    doodle: "pie",
  },
};

export const GRADE_1_MEASURES_MUDDLES: Muddle[] = [
  {
    questionId: "word-problems-1-002",
    claim:
      "I had some pens. I got 3 more, and now I have 9. I added 9 and 3, so I had 12 at the start.",
    isRight: false,
    then: {
      say: "How many pens did I have at the start?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh! 6. I got more pens, so I had fewer at the start.",
    look: "6 pens and 3 more is 9 pens.",
  },
  {
    questionId: "word-problems-1-003",
    claim:
      "I had 7 plums, and I ate 3. I ate them, so there are fewer now. I worked out 7 take away 3.",
    isRight: true,
    then: {
      say: "What is 7 take away 3?",
      expected: { kind: "number", value: 4 },
    },
    oh: "Oh, good! 4. We got the same.",
    look: "7 take away 3 is 4.",
  },
  {
    questionId: "word-problems-1-004",
    claim:
      "I saw 2 cats, 5 dogs and 2 birds. 2 and 5 is 7. So I saw 7 animals.",
    isRight: false,
    then: {
      say: "How many animals did I see?",
      expected: { kind: "number", value: 9 },
    },
    oh: "Oh! 9. I forgot the birds.",
    look: "2 and 5 and 2 is 9.",
  },
  {
    questionId: "word-problems-2-003",
    claim:
      "My friend has 8 beads, and that's 2 more than I have. I heard the word more, so I added. I have 10 beads.",
    isRight: false,
    then: {
      say: "How many beads do I have?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh! 6. My friend is the one who has more.",
    look: "8 is 2 more than 6.",
  },
  {
    questionId: "word-problems-2-004",
    claim:
      "I had 8 shells, and I found 5 more. So I should have more than 8 now. I got 3, so I think that's right.",
    isRight: false,
    then: {
      say: "How many shells do I have now?",
      expected: { kind: "number", value: 13 },
    },
    oh: "Oh! 13. 3 isn't more than 8.",
    look: "8 and 5 more is 13.",
  },
  {
    questionId: "time-money-1-002",
    claim:
      "It's 6 o'clock, and we eat in 1 hour. I went back a number, so we eat at 5 o'clock.",
    isRight: false,
    then: {
      say: "What time do we eat?",
      expected: {
        kind: "phrase",
        accept: ["7 o'clock", "seven o'clock", "it's 7 o'clock", "7:00"],
        mustInclude: "Says 7 o'clock. Just 7 is fine.",
        commonMistakes: ["5 o'clock", "6:30", "6 o'clock"],
      },
    },
    oh: "Oh! 7 o'clock. Time goes on, and not back.",
    look: "1 hour after 6 o'clock is 7 o'clock.",
  },
  {
    questionId: "time-money-1-003",
    claim:
      "It's half past 7. The long hand points straight down. And the short hand is between the 7 and the 8.",
    isRight: true,
    then: {
      say: "It's half past 7. How many minutes is it until 8 o'clock?",
      expected: { kind: "number", value: 30 },
    },
    oh: "Oh, good! 30. We think the same.",
    look: "At half past 7, half an hour is left until 8 o'clock.",
  },
  {
    questionId: "time-money-1-004",
    claim:
      "I have 3 dimes and 2 pennies. I counted 1, 2, 3, 4, 5. So I have 5 cents.",
    isRight: false,
    then: {
      say: "How many cents do I have?",
      expected: { kind: "number", value: 32 },
    },
    oh: "Oh! 32. Every dime is worth 10, and not 1.",
    look: "3 dimes and 2 pennies are worth 32 cents.",
  },
  {
    questionId: "time-money-2-003",
    claim:
      "The short hand is between the 10 and the 11, and the long hand is on the 6. It's closer to 11 every minute, so I say it's half past 11.",
    isRight: false,
    then: {
      say: "What time is it?",
      expected: {
        kind: "phrase",
        accept: [
          "10:30",
          "1030",
          "ten thirty",
          "10 thirty",
          "it's 10:30",
          "it's ten thirty",
          "30 minutes past 10",
          "half past 10",
          "half past ten",
          "it's half past 10",
        ],
        mustInclude: "Says 10:30, in any way, such as half past 10.",
        commonMistakes: ["half past 11", "11 o'clock", "10 o'clock"],
      },
    },
    oh: "Oh! Half past 10. It has gone past the 10, and it isn't at the 11 yet.",
    look: "When the short hand is between the 10 and the 11, it isn't 11 o'clock yet.",
  },
  {
    questionId: "time-money-2-004",
    claim:
      "A minute is longer than a second. And an hour is longer than a minute. So a minute is in the middle.",
    isRight: true,
    then: {
      say: "How many minutes are there in 1 hour?",
      expected: { kind: "number", value: 60 },
    },
    oh: "Oh, good! 60. We think the same.",
    look: "1 hour is 60 minutes.",
  },
  {
    questionId: "fractions-1-002",
    claim:
      "I cut a cake for me and a friend. I made 2 pieces, so I made halves. My piece is just a lot bigger.",
    isRight: false,
    then: {
      say: "Halves are 2 parts of a cake. What do you know about how big they are?",
      expected: {
        kind: "phrase",
        accept: [
          "they're the same",
          "they are the same",
          "the same",
          "the same size",
          "they're the same size",
          "they are the same size",
          "they're equal",
          "equal",
          "they're just as big",
          "both the same",
          "they have to be the same",
          "they have to be the same size",
        ],
        mustInclude: "Says that they are the same size, or equal.",
        commonMistakes: ["one is bigger", "they're small", "they're big"],
      },
    },
    oh: "Oh! The same size. So I didn't make halves at all.",
    look: "The 2 halves of a cake are always the same size.",
  },
  {
    questionId: "fractions-1-003",
    claim:
      "I cut a pie into 4 pieces. 1 of the pieces is a half, because half of a pie is a piece of pie.",
    isRight: false,
    then: {
      say: "The 4 pieces are the same size. How many of them make half of the pie?",
      expected: { kind: "number", value: 2 },
    },
    oh: "Oh! 2. So 1 piece can't be a half.",
    look: "2 fourths make a half.",
  },
  {
    questionId: "fractions-1-004",
    claim:
      "One cup is half full, and one cup is a fourth full. Four is a big number, so the one with a fourth has more juice.",
    isRight: false,
    then: {
      say: "How many fourths of a cup do you have to pour in, to get half a cup?",
      expected: { kind: "number", value: 2 },
    },
    oh: "Oh! 2. So a fourth is less than a half.",
    look: "Half a cup is more than a fourth of a cup.",
  },
  {
    questionId: "fractions-2-003",
    claim:
      "I had 6 shells, and I gave half of them away. A half is made with a 2, so I gave 2 away.",
    isRight: false,
    then: { say: "What is half of 6?", expected: { kind: "number", value: 3 } },
    oh: "Oh! 3. Half means 2 piles that are the same, and not 2 shells.",
    look: "3 and 3 make 6, so half of 6 is 3.",
  },
  {
    questionId: "fractions-2-004",
    claim:
      "A pie is cut into 4 equal pieces. I ate 2 of them, and 2 are left. So half of the pie is left.",
    isRight: true,
    then: {
      say: "How many fourths are the same as one half?",
      expected: { kind: "number", value: 2 },
    },
    oh: "Oh, good! 2. We got the same.",
    look: "2 fourths are the same as one half.",
  },
];
