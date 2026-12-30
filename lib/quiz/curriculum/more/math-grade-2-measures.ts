import type { Question } from "../../types";
import { tapAsk, tapPicture } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const GRADE_2_MEASURES: Question[] = [
  {
    id: "time-money-3-003",
    skill: "time-money",
    level: 3,
    say: "The band starts to play at the time on this clock. What time is that?",
    otherWay:
      "Look at where the two hands are on this clock. What time does it show?",
    picture: { kind: "clock", hour: 4, minute: 15 },
    expected: {
      kind: "phrase",
      accept: [
        "4:15",
        "415",
        "four fifteen",
        "4 fifteen",
        "it's 4:15",
        "it's four fifteen",
        "quarter past 4",
        "quarter past four",
        "a quarter past four",
        "quarter after four",
        "a quarter after four",
        "15 minutes past 4",
        "fifteen minutes past four",
        "fifteen minutes after four",
      ],
      mustInclude: "Says 4:15, in any way, such as quarter past four.",
      commonMistakes: ["4:03", "3:20", "four three", "quarter to four", "5:15"],
    },
    hint: "The short hand has just gone past the hour. For the long hand, start at the 1, and count by fives until you get there.",
    answer:
      "It is four fifteen, or quarter past four. The short hand is just past the 4. The long hand is on the 3, and that's 15 minutes.",
    lesson: {
      open: "A clock has two hands, and each one has its own job. The short one is for the hours, and the long one is for the minutes.",
      openAgain:
        "Here is another way. Say the hour first. It's the last number that the short hand went past. Then put your finger on the 12, and jump from number to number until you meet the long hand. Every jump is five minutes.",
      steps: [
        {
          ask: {
            say: "Look at the short hand. Which number did it just go past?",
            picture: { kind: "clock", hour: 4, minute: 15 },
            expected: { kind: "number", value: 4 },
          },
          hint: "The hands go around the way the numbers count up. Which number is just behind the short hand?",
          answer: "The 4. So it's 4 o'clock and a bit more.",
        },
        {
          ask: {
            say: "The long hand points to the 3. Start at the 1, and count by fives. How many minutes is that?",
            picture: { kind: "clock", hour: 4, minute: 15 },
            expected: { kind: "number", value: 15 },
          },
          hint: "Touch the 1 and say 5. Touch the 2 and say 10.",
          answer:
            "15 minutes. That's a quarter of the way around, so we can also say a quarter past.",
        },
        {
          ask: {
            say: "Here is another clock. What time is it now?",
            picture: { kind: "clock", hour: 8, minute: 15 },
            expected: {
              kind: "phrase",
              accept: [
                "8:15",
                "815",
                "eight fifteen",
                "8 fifteen",
                "it's 8:15",
                "it's eight fifteen",
                "quarter past 8",
                "quarter past eight",
                "a quarter past eight",
                "quarter after eight",
                "15 minutes past 8",
              ],
              mustInclude: "Says 8:15, in any way, such as quarter past eight.",
              commonMistakes: ["8:03", "3:40", "9:15", "quarter to eight"],
            },
          },
          hint: "The long hand is in the same place as before. Only the hour is new.",
          answer: "It is eight fifteen, or quarter past eight.",
        },
      ],
    },
    checks: [
      {
        say: "The ferry leaves at the time on this clock. What time is that?",
        picture: { kind: "clock", hour: 1, minute: 15 },
        expected: {
          kind: "phrase",
          accept: [
            "1:15",
            "115",
            "one fifteen",
            "1 fifteen",
            "it's 1:15",
            "it's one fifteen",
            "quarter past 1",
            "quarter past one",
            "a quarter past one",
            "quarter after one",
            "15 minutes past 1",
          ],
          mustInclude: "Says 1:15, in any way, such as quarter past one.",
          commonMistakes: ["1:03", "3:05", "2:15", "quarter to one"],
        },
      },
      {
        say: "The bakery closes at the time on this clock. What time is that?",
        picture: { kind: "clock", hour: 6, minute: 45 },
        expected: {
          kind: "phrase",
          accept: [
            "6:45",
            "645",
            "six forty five",
            "6 forty five",
            "it's 6:45",
            "it's six forty five",
            "quarter to 7",
            "quarter to seven",
            "a quarter to seven",
            "15 minutes to 7",
            "fifteen minutes to seven",
            "45 minutes past 6",
          ],
          mustInclude: "Says 6:45, in any way, such as quarter to seven.",
          commonMistakes: ["7:45", "6:09", "6:15", "quarter to six"],
        },
      },
    ],
    samples: {
      right: [
        "four fifteen",
        "4:15",
        "quarter past four",
        "um the little one's past the four and the big one is on the three so five ten fifteen it's four fifteen",
      ],
      wrong: ["four three", "three twenty", "five fifteen"],
    },
  },
  {
    id: "time-money-3-004",
    skill: "time-money",
    level: 3,
    say: "Tess says, let's meet at the front gate tomorrow at 8 o'clock. You still have to ask her something about the time. What is it, and why?",
    otherWay:
      "Your cousin will call you tomorrow at 8 o'clock. Why can't you be sure yet when that is?",
    expected: {
      kind: "open",
      accept: [
        "morning or night",
        "in the morning or at night",
        "is it morning or night",
        "is it in the morning or at night",
        "in the morning or in the evening",
        "morning or evening",
        "8 in the morning or 8 at night",
        "a.m. or p.m.",
        "am or pm",
        "is it a.m. or p.m.",
        "is it am or pm",
        "there are two 8 o'clocks",
        "there's two 8 o'clocks",
        "8 o'clock comes twice a day",
        "it comes twice a day",
        "because 8 o'clock comes twice",
        "it could be morning or night",
        "it could be in the morning or at night",
      ],
      mustInclude:
        "Asks if it's in the morning or at night, or a.m. or p.m., or says that 8 o'clock comes twice a day.",
      commonMistakes: [
        "who is coming",
        "8 o'clock is late",
        "what is it about",
        "is it 9 o'clock",
      ],
    },
    hint: "Think about what the clock shows when you eat breakfast. When does it show that again?",
    answer:
      "You have to ask if she means in the morning or at night. 8 o'clock comes twice every day.",
    lesson: {
      open: "The hands of a clock go all the way around, and then they do it again. Let's follow them for a whole day.",
      openAgain:
        "Here is another way. Draw the sun and the moon. Now tell the story of your day, hour by hour, and point at the one that goes with it. You'll say some of the hours with the sun, and then you'll say them again with the moon.",
      steps: [
        {
          ask: {
            say: "Start in the middle of the night, and follow the clock for a whole day. How many times is it 8 o'clock?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Think of when you get up, and of when you go to bed.",
          answer:
            "2 times. It comes in the morning, and it comes again at night.",
        },
        {
          ask: tapAsk("It's 8 a.m. What is it time for?", [
            "going to bed",
            "*having breakfast",
            "having lunch",
          ]),
          hint: "The letters a.m. are for the hours before noon.",
          answer: "Having breakfast. 8 a.m. is in the morning.",
        },
        {
          ask: tapAsk("You want to say 8 o'clock at night. What do you say?", [
            "It's 8 a.m.",
            "*It's 8 p.m.",
            "It's 8 noon.",
          ]),
          hint: "Noon is in the middle of the day. Is it before noon, or after noon?",
          answer:
            "It's 8 p.m. All the hours after noon are p.m., right up to midnight.",
        },
      ],
    },
    checks: [
      {
        say: "It's 3 o'clock, and it's dark outside. Omar says that school must be nearly over for the day. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's night",
            "it's nighttime",
            "it's still night",
            "it's the middle of the night",
            "it's 3 in the morning",
            "it's 3 at night",
            "it's 3 a.m.",
            "it's not the afternoon",
            "it's not daytime",
            "it would be light",
            "it would be light outside",
            "if it was the afternoon it would be light",
            "there's no school at night",
            "school didn't start yet",
          ],
          mustInclude:
            "Says that it's the 3 o'clock in the night, or that it would be light in the afternoon.",
          commonMistakes: [
            "school ends at 4",
            "he has no school today",
            "he is right",
          ],
        },
      },
      {
        say: "Anya has to be at the dentist at 10 a.m. She wants to go there after dinner. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "10 a.m. is in the morning",
            "it's in the morning",
            "a.m. is in the morning",
            "a.m. is morning",
            "a.m. means morning",
            "a.m. means in the morning",
            "it's before dinner",
            "she has to go in the morning",
            "she should go in the morning",
            "that's 10 p.m.",
            "that would be p.m.",
            "after dinner is p.m.",
            "that's too late",
            "she'll be too late",
            "she has to go before lunch",
          ],
          mustInclude:
            "Says that 10 a.m. is in the morning, that after dinner is p.m., or that she would be too late.",
          commonMistakes: [
            "she should eat faster",
            "10 a.m. is at night",
            "she doesn't like the dentist",
          ],
        },
      },
    ],
    samples: {
      right: [
        "in the morning or at night",
        "am or pm",
        "cause there's two eight o'clocks",
        "um you don't know if it's like breakfast eight or bedtime eight",
      ],
      wrong: ["where are we going", "eight o'clock is late", "nothing"],
    },
  },
  {
    id: "time-money-4-002",
    skill: "time-money",
    level: 4,
    say: "A pen costs 65 cents, and you pay with a dollar. How many cents do you get back?",
    otherWay:
      "You have a dollar, and you spend 65 cents. How many cents do you have left?",
    expected: { kind: "number", value: 35 },
    sum: "100-65",
    hint: "A dollar is 100 cents. First count up from 65 to 70, and then go on to 100.",
    answer: "35 cents. It's 5 from 65 to 70, and then 30 more to 100.",
    lesson: {
      open: "First we need to know how many cents are in a dollar. After that, we can count up.",
      openAgain:
        "Here is another way. Turn the dollar into dimes. Give the shop as many dimes as you need. If you gave a bit too much, the shop gives you a nickel back. Now count what you have in your hand.",
      steps: [
        {
          ask: {
            say: "How many cents are the same as a dollar?",
            expected: { kind: "number", value: 100 },
          },
          hint: "It's just as much as 10 dimes. Count by tens.",
          answer: "100 cents.",
        },
        {
          ask: {
            say: "The pen costs 65 cents. How many more cents make 70?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Count up from 65 until you say 70.",
          answer: "5 cents.",
        },
        {
          ask: {
            say: "You're at 70 cents now. How many more cents make a dollar?",
            expected: { kind: "number", value: 30 },
          },
          hint: "How many dimes is that? And how much are they worth?",
          answer: "30 cents. The 5 from before and these 30 make 35.",
        },
      ],
    },
    checks: [
      {
        say: "An apple costs 80 cents, and you pay with a dollar. How many cents do you get back?",
        expected: { kind: "number", value: 20 },
      },
      {
        say: "A sticker costs 45 cents, and you pay with a dollar. How many cents do you get back?",
        expected: { kind: "number", value: 55 },
      },
    ],
    samples: {
      right: [
        "thirty five",
        "35",
        "35 cents",
        "so five is seventy and then thirty more um thirty five",
      ],
      wrong: ["forty five", "sixty five", "a hundred and sixty five"],
    },
  },
  {
    id: "time-money-4-003",
    skill: "time-money",
    level: 4,
    say: "Zora has 6 coins, and Otis has only 2. Zora says that more coins always means more money. Is she right? Give me an example.",
    otherWay:
      "Can 2 coins be worth more than 6 coins? Tell me which coins you would pick.",
    expected: {
      kind: "open",
      accept: [
        "he could have 2 quarters and she has 6 pennies",
        "he could have 2 quarters and she could have 6 pennies",
        "he could have 2 quarters",
        "Otis could have 2 quarters",
        "2 quarters is more than 6 pennies",
        "2 quarters is more than 6 nickels",
        "2 dimes is more than 6 pennies",
        "2 quarters and 6 pennies",
        "yes 2 quarters and 6 pennies",
        "he could have quarters and she could have pennies",
        "if he has quarters and she has pennies",
        "no because he could have quarters",
        "no if she has pennies",
        "she could have 6 pennies",
        "she could have pennies",
        "maybe she only has pennies",
        "it depends on the coins",
        "it depends what coins they are",
      ],
      mustInclude:
        "Says that it depends on which coins they are, or names 2 coins that are worth more than 6 others, such as 2 quarters and 6 pennies.",
      commonMistakes: [
        "yes because 6 is more than 2",
        "she has more coins",
        "2 pennies is more than 6 quarters",
      ],
    },
    hint: "Coins aren't all worth the same. Which coin is worth very little, and which one is worth a lot?",
    answer:
      "Not always. If she has 6 pennies, that's 6 cents. If he has 2 quarters, that's 50 cents. It depends on which coins they are.",
    lesson: {
      open: "A big pile of coins can be worth very little. Let's see what is in the pile.",
      openAgain:
        "Here is another way. Don't count the coins. Count the cents. Say how much each coin is worth, and add them up as you go. Then it doesn't matter if the pile is big or small.",
      steps: [
        {
          ask: {
            say: "These are the coins in Zora's hand. How many cents are they worth?",
            picture: {
              kind: "coins",
              coins: ["penny", "penny", "penny", "penny", "penny", "penny"],
            },
            expected: { kind: "number", value: 6 },
          },
          hint: "They're all pennies, and a penny is 1 cent.",
          answer: "6 cents. That's a lot of coins, and not much money.",
        },
        {
          ask: {
            say: "And these are the coins in Otis's hand. How many cents are they worth?",
            picture: { kind: "coins", coins: ["quarter", "quarter"] },
            expected: { kind: "number", value: 50 },
          },
          hint: "Each of them is worth 25 cents.",
          answer: "50 cents. That's only 2 coins, and a lot more money.",
        },
        {
          ask: tapAsk("What do you need to know, to see who has more money?", [
            "how big the coins are",
            "how many coins there are",
            "*what each coin is worth",
          ]),
          hint: "A dime is small, but it's worth more than a nickel.",
          answer: "What each coin is worth. Then you can add up the cents.",
        },
      ],
    },
    checks: [
      {
        say: "Can 1 coin be worth just as much as 5 coins? Tell me which coins you would pick.",
        expected: {
          kind: "open",
          accept: [
            "a nickel and 5 pennies",
            "yes a nickel and 5 pennies",
            "1 nickel and 5 pennies",
            "a nickel is 5 pennies",
            "a nickel is the same as 5 pennies",
            "5 pennies is a nickel",
            "5 pennies and a nickel",
            "a quarter and 5 nickels",
            "yes a quarter and 5 nickels",
            "1 quarter and 5 nickels",
            "a quarter is 5 nickels",
            "a quarter is the same as 5 nickels",
            "5 nickels is a quarter",
            "5 nickels and a quarter",
          ],
          mustInclude:
            "Names 1 coin and 5 coins that are worth the same, such as a nickel and 5 pennies, or a quarter and 5 nickels.",
          commonMistakes: [
            "no",
            "a dime and 5 pennies",
            "a quarter and 5 dimes",
            "yes",
          ],
        },
      },
      {
        say: "Mina has just 3 coins, but they are worth more than 4 dimes. Which coins could she have? Give me an example.",
        expected: {
          kind: "open",
          accept: [
            "3 quarters",
            "quarters",
            "she could have 3 quarters",
            "2 quarters and a dime",
            "2 quarters and a nickel",
            "2 quarters and a penny",
            "a quarter and 2 dimes",
            "1 quarter and 2 dimes",
            "2 dimes and a quarter",
          ],
          mustInclude:
            "Names 3 coins that are worth more than 40 cents, such as 3 quarters. Just saying quarters is enough.",
          commonMistakes: ["3 dimes", "3 nickels", "3 pennies", "5 dimes"],
        },
      },
    ],
    samples: {
      right: [
        "no he could have two quarters and she has six pennies",
        "it depends what coins they are",
        "if they're pennies then it's only six cents",
        "um Otis could have quarters and and that's fifty cents",
      ],
      wrong: [
        "yes six is more than two",
        "yes she's right",
        "she has six coins",
      ],
    },
  },
  {
    id: "time-money-4-004",
    skill: "time-money",
    level: 4,
    say: "Dev starts to read at 5:10, and he stops at 5:30. How many minutes does he read?",
    otherWay: "How many minutes is it from 5:10 to 5:30?",
    expected: { kind: "number", value: 20 },
    sum: "30-10",
    hint: "Picture the long hand. It starts on the 2, and it stops on the 6. From one number to the next is 5 minutes.",
    answer:
      "20 minutes. The long hand goes from the 2 to the 6. That's 4 jumps, and each jump is 5 minutes.",
    lesson: {
      open: "The hour stays the same here, so only the long hand matters. Let's watch it go.",
      openAgain:
        "Here is another way. Draw a line, and put the two times at the ends. Jump from the first time to the other one, ten minutes or five minutes at a time. Then add up your jumps.",
      steps: [
        {
          ask: {
            say: "The long hand moves from one number to the next. How many minutes is that?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Think of the little marks on a clock. How do you count when you touch the numbers?",
          answer: "5 minutes. That's why we count by fives on a clock.",
        },
        {
          ask: {
            say: "Now the long hand moves from the 12 all the way down to the 6. How many minutes is that?",
            expected: { kind: "number", value: 30 },
          },
          hint: "Count by fives, and stop at the 6.",
          answer: "30 minutes. That's half an hour.",
        },
        {
          ask: {
            say: "Dev starts when the long hand is on the 2, and he stops when it's on the 6. How many jumps does it make from number to number?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Don't count the 2 itself. Put up a finger each time the hand moves on.",
          answer: "4 jumps, and each one is 5 minutes. 5, 10, 15, 20.",
        },
      ],
    },
    checks: [
      {
        say: "A bus leaves at 8:05, and it gets to the beach at 8:20. How many minutes does the trip take?",
        expected: { kind: "number", value: 15 },
      },
      {
        say: "The soup goes on the stove at 1:20, and it's done at 1:45. How many minutes does it cook?",
        expected: { kind: "number", value: 25 },
      },
    ],
    samples: {
      right: [
        "twenty",
        "20",
        "20 minutes",
        "fifteen twenty twenty five thirty so um twenty minutes",
      ],
      wrong: ["forty", "four minutes", "thirty"],
    },
  },
  {
    id: "fractions-3-002",
    skill: "fractions",
    level: 3,
    say: "2 pizzas are the same size, and both of them are cut into fourths. How many pieces is that altogether?",
    otherWay:
      "You cut a pizza into fourths, and then you cut another one into fourths, too. How many pieces do you have?",
    expected: { kind: "number", value: 8 },
    sum: "2*4",
    hint: "Start with just the first pizza. How many pieces are there, when it's cut into fourths?",
    answer: "8 pieces. Each pizza has 4 fourths, and 4 and 4 is 8.",
    lesson: {
      open: "The name of a piece tells you how many it takes to make a whole. Let's cut and count.",
      openAgain:
        "Here is another way. Draw a circle for each thing that gets cut. Then draw the lines in the first circle, and count the parts. Do the same in every other circle, and keep on counting.",
      steps: [
        {
          ask: {
            say: "You cut a pizza into halves. How many pieces do you get?",
            expected: { kind: "number", value: 2 },
          },
          hint: "You cut it right down the middle.",
          answer: "2 pieces. 2 halves make a whole.",
        },
        {
          ask: {
            say: "You cut a pizza into thirds. How many pieces do you get?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Halves are 2 pieces, and thirds are one more than that.",
          answer: "3 pieces. 3 thirds make a whole.",
        },
        {
          ask: {
            say: "A pizza is cut into fourths, and so is another one. That's 4 pieces, and 4 more. How many is that?",
            expected: { kind: "number", value: 8 },
          },
          hint: "Start at 4, and count on.",
          answer: "8 pieces. There are 4 fourths for each pizza.",
        },
      ],
    },
    checks: [
      {
        say: "3 oranges are cut into halves. How many pieces is that altogether?",
        expected: { kind: "number", value: 6 },
      },
      {
        say: "3 cakes are cut into thirds. How many pieces is that altogether?",
        expected: { kind: "number", value: 9 },
      },
    ],
    samples: {
      right: ["eight", "8", "8 pieces", "four and four more so um eight"],
      wrong: ["four", "six", "two"],
    },
  },
  {
    id: "fractions-3-003",
    skill: "fractions",
    level: 3,
    say: "Two square crackers match. Omar cuts his into 2 equal rectangles, and Lena cuts hers into 2 equal triangles. He says that his halves are bigger. What did he get wrong?",
    otherWay:
      "You can cut a square into 2 equal rectangles, or into 2 equal triangles. Is one kind of half bigger than the other? How do you know?",
    expected: {
      kind: "open",
      accept: [
        "they're the same",
        "it's the same",
        "they're the same size",
        "it's the same amount",
        "they get the same",
        "they get the same amount",
        "they're both half",
        "they are both half",
        "they're both halves",
        "both are half",
        "a half is a half",
        "half is half",
        "a half is always a half",
        "it's still half",
        "no they're the same",
        "no they're both half",
        "it's just a different shape",
        "it's only a different shape",
        "the shape doesn't matter",
        "they only look different",
        "both crackers are cut into 2",
      ],
      mustInclude:
        "Says that the halves are the same amount, that both crackers are cut into 2 equal parts, or that the shape doesn't matter.",
      commonMistakes: [
        "triangles are bigger",
        "the triangle is smaller",
        "rectangles are bigger",
        "he should cut it again",
      ],
    },
    hint: "How many equal parts does each cracker have? And were the crackers the same size?",
    answer:
      "The halves are just as big. The crackers match, and both were cut into 2 equal parts. A half can have any shape.",
    lesson: {
      open: "Pieces can look very different, and still be just as big. Let's cut some paper squares.",
      openAgain:
        "Here is another way. Cut a sheet of paper into halves. Now take a pair of scissors to one of them, and move the bits around until they cover the other half. They fit just right. The paper never got bigger or smaller.",
      steps: [
        {
          ask: tapAsk(
            "A paper square is cut into 2 equal triangles. How much of the square is 1 triangle?",
            ["one third", "*one half", "one fourth"]
          ),
          hint: "There are 2 of them, and they match.",
          answer:
            "One half. 2 equal parts are halves, even when they are triangles.",
        },
        {
          ask: tapAsk(
            "A square just like it is cut into 2 equal rectangles. How much of the square is 1 rectangle?",
            ["*one half", "one fourth", "one third"]
          ),
          hint: "Count the parts. Are they equal?",
          answer:
            "One half again. The squares were the same size, so the halves are just as big, too.",
        },
        {
          ask: tapAsk(
            "You snip a paper triangle into bits, and you build a rectangle with all of them. Do you have more paper now?",
            [
              "Yes, it's longer now.",
              "No, there's less now.",
              "*No, it's just as much.",
            ]
          ),
          hint: "Did you add any paper, or throw any out?",
          answer: "No, it's just as much. Only the shape is new.",
        },
      ],
    },
    checks: [
      {
        say: "Two cakes match. One is cut into 4 equal strips, and one is cut into 4 equal squares. Mina says that a strip is more cake than a square. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "they're the same",
            "it's the same",
            "it's the same amount",
            "they're the same size",
            "they're both a fourth",
            "they're both fourths",
            "both are a fourth",
            "both are fourths",
            "a fourth is a fourth",
            "it's still a fourth",
            "they're both one out of 4",
            "it's just a different shape",
            "it's only a different shape",
            "the shape doesn't matter",
            "both cakes are cut into 4",
            "they're equal",
          ],
          mustInclude:
            "Says that a strip and a square are the same amount, that both are a fourth, or that the shape doesn't matter.",
          commonMistakes: [
            "squares are bigger",
            "strips are longer",
            "she should cut it again",
          ],
        },
      },
      {
        say: "Two towels match. Dev folds one in half the long way, and the other one in half the short way. Is one of the halves bigger? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "they're the same",
            "no they're the same",
            "it's the same",
            "no it's the same",
            "they're the same size",
            "they're both half",
            "they are both half",
            "no they're both half",
            "both are half",
            "a half is a half",
            "half is half",
            "it's just a different shape",
            "the shape doesn't matter",
            "neither one",
          ],
          mustInclude:
            "Says no, or that they are the same, because both are a half, or because the towels match, or because only the shape is different.",
          commonMistakes: [
            "yes",
            "the long one is bigger",
            "the short one is bigger",
          ],
        },
      },
    ],
    samples: {
      right: [
        "they're the same cause they're both half",
        "half is half",
        "it's just a different shape",
        "um both of them got cut into two the same so so it's not bigger",
      ],
      wrong: [
        "triangles are bigger",
        "the rectangle is bigger",
        "he cut it wrong",
      ],
    },
  },
  {
    id: "fractions-3-004",
    skill: "fractions",
    level: 3,
    ...tapAsk("Which of these is a whole pizza, with nothing missing?", [
      "three fourths",
      "*three thirds",
      "one half",
      "two thirds",
    ]),
    otherWay:
      "Somebody ate a pizza, piece by piece, until it was all gone. Which of these says how much they ate?",
    hint: "How many pieces does it take to make a whole? The name of the piece tells you.",
    answer:
      "Three thirds. It takes 3 thirds to make a whole, and you have all 3 of them.",
    lesson: {
      open: "For every kind of piece, there is a number that makes a whole. Let's find some of them.",
      openAgain:
        "Here is another way. Think of the pieces, and put them back together. Is there a gap? Then it isn't a whole yet. If there is no gap at all, you have every piece.",
      steps: [
        {
          ask: tapPicture("Which bar has all of its parts colored?", [
            ["two thirds", { kind: "fractionBar", parts: 3, shaded: 2 }],
            ["*two halves", { kind: "fractionBar", parts: 2, shaded: 2 }],
            ["three fourths", { kind: "fractionBar", parts: 4, shaded: 3 }],
          ]),
          hint: "Look for the bar with no empty part.",
          answer:
            "The bar that is cut into 2 parts. It has two halves, and that's the whole bar.",
        },
        {
          ask: tapAsk(
            "A pie is cut into fourths. How many of them make the whole pie?",
            ["3", "2", "*4"]
          ),
          hint: "Cut the pie into halves, and then cut each half in half.",
          answer: "4 of them. So four fourths is a whole pie.",
        },
        {
          ask: tapAsk(
            "You have two thirds of a pie. How much more do you need, to make it whole?",
            ["*one third", "one half", "two thirds"]
          ),
          hint: "It takes 3 thirds to make a whole. You have 2 already.",
          answer:
            "One third. Then you have three thirds, and nothing is missing.",
        },
      ],
    },
    prove: tapAsk("Which of these is a whole sandwich, with nothing missing?", [
      "one fourth",
      "one half",
      "three fourths",
      "*four fourths",
    ]),
    checks: [
      tapAsk(
        "A jug is full, right to the top. Which of these says how much of it is full?",
        ["*two halves", "one half", "two thirds", "one fourth"]
      ),
      tapAsk(
        "A path is swept from the start to the end. Which of these says how much of it is swept?",
        ["two fourths", "one third", "three fourths", "*four fourths"]
      ),
      tapAsk(
        "A board is painted all over. Which of these says how much of it is painted?",
        ["one third", "*three thirds", "one half", "two thirds"]
      ),
    ],
  },
  {
    id: "fractions-4-002",
    skill: "fractions",
    level: 4,
    say: "Nell eats half of a small pizza, and Hugo eats half of a huge one. Nell says that they ate the same amount. What did she get wrong?",
    otherWay:
      "Think of half of a small pizza, and half of a huge pizza. Why aren't they the same amount?",
    expected: {
      kind: "open",
      accept: [
        "Hugo ate more",
        "he ate more",
        "Hugo had more",
        "Hugo's pizza is bigger",
        "his pizza is bigger",
        "his pizza was bigger",
        "his is bigger",
        "his half is bigger",
        "Hugo's half is bigger",
        "her pizza is smaller",
        "Nell's pizza is smaller",
        "she ate less",
        "the pizzas aren't the same size",
        "the pizzas are not the same size",
        "the pizzas are different sizes",
        "they're different sizes",
        "they aren't the same size",
        "they're not the same size",
        "one pizza is bigger",
        "one is bigger",
        "the big one is bigger",
        "half of a big pizza is more",
        "half of a big one is more",
        "half of a big pizza is bigger",
      ],
      mustInclude:
        "Says that the pizzas aren't the same size, that Hugo ate more, or that half of a big one is more.",
      commonMistakes: [
        "half is always half",
        "she ate more",
        "they did eat the same",
        "she should eat more",
      ],
    },
    hint: "Put the two halves next to each other in your head. Do they match?",
    answer:
      "Hugo ate more, because his pizza was bigger. Halves only match when they come from things of the same size.",
    lesson: {
      open: "A half of what? That's what you always have to ask. Let's try it with some things you can count.",
      openAgain:
        "Here is another way. Draw a mouse and an elephant. Now color in a half of each. You did the same thing to both of them. But which one took more paint?",
      steps: [
        {
          ask: {
            say: "There are 4 nuts in a little bag, and you take half of them. How many nuts is that?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Share them with a friend, so that it's fair.",
          answer: "2 nuts.",
        },
        {
          ask: {
            say: "There are 10 nuts in a big bag, and you take half of them. How many nuts is that?",
            expected: { kind: "number", value: 5 },
          },
          hint: "What number goes with itself to make 10?",
          answer:
            "5 nuts. You took half of a bag both times, but this half is more.",
        },
        {
          ask: tapAsk(
            "You're very thirsty. Which one should you pick, to get the most water?",
            [
              "half of a tiny cup",
              "*half of a big jug",
              "a fourth of a tiny cup",
            ]
          ),
          hint: "Don't just listen for the half. Listen for what it's a half of.",
          answer:
            "Half of a big jug. When the whole thing is bigger, its half is bigger, too.",
        },
      ],
    },
    checks: [
      {
        say: "Anya reads half of a short book, and Dev reads half of a very long one. Dev says that they read the same number of pages. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "he read more",
            "Dev read more",
            "she read less",
            "Anya read less",
            "his book is longer",
            "Dev's book is longer",
            "his book has more pages",
            "his book is bigger",
            "her book is shorter",
            "the books aren't the same",
            "the books aren't the same size",
            "the books are different",
            "the books are different sizes",
            "one book is longer",
            "half of a long book is more",
            "half of a long book is more pages",
            "half of a short book is less",
          ],
          mustInclude:
            "Says that the books aren't the same length, that Dev read more, or that half of a long book is more.",
          commonMistakes: [
            "Anya read more",
            "half is always half",
            "they did read the same",
          ],
        },
      },
      {
        say: "Can a fourth of one cake be more than a half of another cake? How could that be?",
        expected: {
          kind: "open",
          accept: [
            "if it's a bigger cake",
            "if the cake is bigger",
            "yes if the cake is bigger",
            "if the first cake is bigger",
            "if the first cake is huge",
            "if one cake is bigger",
            "if one cake is really big",
            "yes if one cake is bigger",
            "yes if it's a big cake",
            "if the other cake is tiny",
            "if the other cake is small",
            "yes if one is bigger",
            "one cake is huge and one is tiny",
            "one cake is big and one is small",
          ],
          mustInclude:
            "Says that it can, if the first cake is much bigger, or the other one much smaller.",
          commonMistakes: [
            "no",
            "a fourth is always smaller",
            "no a half is more",
          ],
        },
      },
    ],
    samples: {
      right: [
        "Hugo's pizza was bigger",
        "he ate more",
        "they aren't the same size pizzas",
        "um half of a big one is is more than half of a little one",
      ],
      wrong: ["half is half", "Nell ate more", "they're the same"],
    },
  },
  {
    id: "fractions-4-003",
    skill: "fractions",
    level: 4,
    say: "A garden has 4 equal parts, and the colored parts have flowers. How much of the garden has flowers?",
    otherWay: "What fraction of this bar is colored?",
    picture: { kind: "fractionBar", parts: 4, shaded: 3 },
    expected: {
      kind: "phrase",
      accept: [
        "3/4",
        "three fourths",
        "3 fourths",
        "three quarters",
        "3 quarters",
        "3 out of 4",
        "three out of four",
        "three fourths of the garden",
      ],
      mustInclude:
        "Says three fourths, in any way, such as three quarters or 3 out of 4.",
      commonMistakes: ["one fourth", "three thirds", "4/3", "a half", "3"],
    },
    hint: "First count all the parts. That tells you what to call them. Then count the parts with color.",
    answer:
      "Three fourths. There are 4 equal parts, so each one is a fourth, and 3 of them have flowers.",
    lesson: {
      open: "A fraction needs two counts. How many parts are there, and how many of them do you want? Let's take turns.",
      openAgain:
        "Here is another way. Say it in two words. For the first word, count the parts you want to talk about. For the last word, count every part there is, and use the name for that, like halves or thirds.",
      steps: [
        {
          ask: {
            say: "Look at this garden. How many equal parts does it have?",
            picture: { kind: "fractionBar", parts: 4, shaded: 3 },
            expected: { kind: "number", value: 4 },
          },
          hint: "Count all of them, with color and with no color.",
          answer: "4 parts. So each part is a fourth.",
        },
        {
          ask: {
            say: "And how many of the parts have color?",
            picture: { kind: "fractionBar", parts: 4, shaded: 3 },
            expected: { kind: "number", value: 3 },
          },
          hint: "Now leave out the empty part.",
          answer: "3 parts. So that's 3 fourths.",
        },
        {
          ask: {
            say: "Here is another garden. How much of this one has color?",
            picture: { kind: "fractionBar", parts: 3, shaded: 1 },
            expected: {
              kind: "phrase",
              accept: [
                "1/3",
                "one third",
                "a third",
                "1 third",
                "1 out of 3",
                "one out of three",
              ],
              mustInclude: "Says one third, in any way, such as 1 out of 3.",
              commonMistakes: ["one half", "1/4", "two thirds", "1"],
            },
          },
          hint: "How many parts are there this time? That gives each part its name.",
          answer:
            "One third. There are 3 equal parts, and 1 of them has color.",
        },
      ],
    },
    checks: [
      {
        say: "A wall has 3 equal parts, and the colored parts are painted. How much of the wall is painted?",
        picture: { kind: "fractionBar", parts: 3, shaded: 2 },
        expected: {
          kind: "phrase",
          accept: [
            "2/3",
            "two thirds",
            "2 thirds",
            "2 out of 3",
            "two out of three",
            "two thirds of the wall",
          ],
          mustInclude: "Says two thirds, in any way, such as 2 out of 3.",
          commonMistakes: ["one third", "a half", "3/2", "2"],
        },
      },
      {
        say: "A shelf has 4 equal parts, and the colored part is full. How much of the shelf is full?",
        picture: { kind: "fractionBar", parts: 4, shaded: 1 },
        expected: {
          kind: "phrase",
          accept: [
            "1/4",
            "one fourth",
            "a fourth",
            "1 fourth",
            "one quarter",
            "a quarter",
            "1 out of 4",
            "one out of four",
          ],
          mustInclude:
            "Says one fourth, in any way, such as a quarter or 1 out of 4.",
          commonMistakes: ["three fourths", "one third", "4/1", "1"],
        },
      },
    ],
    samples: {
      right: [
        "three fourths",
        "3/4",
        "three quarters",
        "um there's four and three of them have flowers so three out of four",
      ],
      wrong: ["three", "one fourth", "four thirds"],
    },
  },
  {
    id: "fractions-4-004",
    skill: "fractions",
    level: 4,
    say: "You have a round pizza and a knife. How can you cut the pizza into fourths, so that it's fair? Tell me what to do.",
    otherWay:
      "4 people want to share a round pizza, and everybody should get the same amount. How would you cut it?",
    expected: {
      kind: "open",
      accept: [
        "cut it in half and then cut it in half again",
        "cut it in half and then in half again",
        "cut it in half two times",
        "cut it in half twice",
        "cut it down the middle and then across",
        "cut it down the middle and then the other way",
        "cut it down the middle two times",
        "cut it down the middle twice",
        "cut it in half and then cut each half in half",
        "cut each half in half",
        "cut the halves in half",
        "make a plus",
        "make a plus sign",
        "make a cross",
        "cut it like a plus",
        "cut it like a cross",
        "cut a cross",
        "make an x",
        "cut an x",
        "cut it like an x",
      ],
      mustInclude:
        "Explains cutting it in half and then cutting the halves in half, or two cuts through the middle that cross, like a plus or an X. Only saying to cut it into 4 pieces is close.",
      commonMistakes: [
        "cut it 4 times",
        "cut it into 4 pieces",
        "cut it in half",
        "cut it into little pieces",
      ],
    },
    hint: "Start with one cut right down the middle. What do you have now? And what can you do with that?",
    answer:
      "Cut it in half. Then cut straight across the middle, so that each half is cut in half, too. That's 2 cuts, and 4 equal pieces.",
    lesson: {
      open: "You don't need a lot of cuts. You just need good ones. Let's pick up the knife.",
      openAgain:
        "Here is another way. Take a round piece of paper, and fold it so that the edges match. Now do that again with what you have. Open it up, and look at the lines. That's where the knife goes.",
      steps: [
        {
          ask: {
            say: "You cut the pizza right down the middle. How many pieces are there now?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Look at each side of the cut.",
          answer: "2 pieces, and they are halves.",
        },
        {
          ask: {
            say: "Now you cut each half down the middle, too. How many pieces are there now?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Each half turns into 2 pieces.",
          answer: "4 pieces. Half of a half is a fourth.",
        },
        {
          ask: tapAsk(
            "What if you cut only one of the halves in half, and not the other one? Are those thirds?",
            [
              "Yes, there are 3 of them.",
              "*No, one is much bigger.",
              "No, there are 4 of them.",
            ]
          ),
          hint: "Look at the half that nobody cut.",
          answer:
            "No, one is much bigger. The pieces have to be the same size.",
        },
      ],
    },
    checks: [
      {
        say: "You have a long ribbon, and nothing to measure with. How can you find the places to cut, to get equal fourths?",
        expected: {
          kind: "open",
          accept: [
            "fold it in half twice",
            "fold it in half two times",
            "fold it in half and then in half again",
            "fold it in half and then fold it in half again",
            "cut it in half and then in half again",
            "cut it in half and then cut each half in half",
            "cut each half in half",
            "fold it twice",
            "fold it 2 times",
            "find the middle and then the middle of each half",
            "find the middle and then find the middle of each side",
          ],
          mustInclude:
            "Explains folding or cutting it in half and then in half again, or finding the middle and then the middle of each half.",
          commonMistakes: [
            "fold it 4 times",
            "cut it 4 times",
            "just guess",
            "fold it in half",
          ],
        },
      },
      {
        say: "Zora has half of a sandwich. She cuts it into 2 equal pieces, and she eats 1 of them. How much of the whole sandwich did she eat? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "a fourth",
            "one fourth",
            "1/4",
            "a quarter",
            "one quarter",
            "a fourth because half of a half is a fourth",
            "a fourth because it's half of a half",
            "half of a half",
            "half of a half is a fourth",
            "it takes 4 to make the whole sandwich",
            "4 of them make the whole sandwich",
          ],
          mustInclude:
            "Says a fourth, a quarter, or half of a half. A reason isn't needed.",
          commonMistakes: ["a half", "one third", "1 piece", "all of it"],
        },
      },
    ],
    samples: {
      right: [
        "cut it in half and then cut it in half again the other way",
        "make a plus sign",
        "you cut down the middle and then across the middle",
        "um first you do halves and then you cut the halves in half too",
      ],
      wrong: ["cut it four times", "cut it in half", "eat it"],
    },
  },
];

export const GRADE_2_MEASURES_PAGES: Record<string, Page> = {
  "time-money-3-003": {
    about: "reading quarter past four",
    page: "When the long hand is on the 3, it's 15 minutes.",
    doodle: "clock",
  },
  "time-money-3-004": {
    about: "why you say morning or night",
    page: "8 o'clock comes twice a day, morning and night.",
    doodle: "moon",
  },
  "time-money-4-002": {
    about: "getting change from a dollar",
    page: "A dollar is 100 cents, so 65 and 35 make a dollar.",
    doodle: "star",
  },
  "time-money-4-003": {
    about: "why more coins can be less money",
    page: "2 quarters are worth more than 6 pennies.",
    doodle: "star",
  },
  "time-money-4-004": {
    about: "how long it is from 5:10 to 5:30",
    page: "From 5:10 to 5:30 is 20 minutes.",
    doodle: "clock",
  },
  "fractions-3-002": {
    about: "how many fourths are in 2 pizzas",
    page: "A whole pizza is 4 fourths, so 2 pizzas are 8.",
    doodle: "pie",
  },
  "fractions-3-003": {
    about: "halves with different shapes",
    page: "Halves of the same square are equal, whatever their shape.",
    doodle: "pie",
  },
  "fractions-3-004": {
    about: "how many pieces make a whole",
    page: "3 thirds make a whole, and so do 4 fourths.",
    doodle: "pie",
  },
  "fractions-4-002": {
    about: "why two halves can be different",
    page: "Half of a big pizza is more than half a small one.",
    doodle: "pie",
  },
  "fractions-4-003": {
    about: "naming three fourths",
    page: "3 out of 4 equal parts is three fourths.",
    doodle: "pie",
  },
  "fractions-4-004": {
    about: "how to cut a pizza into fourths",
    page: "To make fourths, cut it in half, then in half again.",
    doodle: "pie",
  },
};

export const GRADE_2_MEASURES_MUDDLES: Muddle[] = [
  {
    questionId: "time-money-3-003",
    claim:
      "The short hand is between the 2 and the 3, and the long hand is on the 5. So I say it's 2:05.",
    isRight: false,
    then: {
      say: "What time is it?",
      picture: { kind: "clock", hour: 2, minute: 25 },
      expected: {
        kind: "phrase",
        accept: [
          "2:25",
          "225",
          "two twenty five",
          "2 twenty five",
          "it's 2:25",
          "it's two twenty five",
          "25 minutes past 2",
          "twenty five minutes past two",
        ],
        mustInclude: "Says 2:25, in any way.",
        commonMistakes: ["2:05", "2:50", "5:10", "3:25"],
      },
    },
    oh: "Oh! It's 2:25. I forgot to count by fives.",
    look: "When the long hand is on the 5, it's 25 minutes.",
  },
  {
    questionId: "time-money-3-004",
    claim:
      "The party is at 2 p.m. So I'll get up at 2 o'clock in the middle of the night, when it's very dark. Then I'll be right on time.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "p.m. is in the afternoon",
          "2 p.m. is in the afternoon",
          "it's in the afternoon",
          "that's 2 a.m.",
          "that's a.m.",
          "p.m. isn't in the middle of the night",
          "it's in the day",
          "it's during the day",
          "it's in the daytime",
          "it's after lunch",
          "you're too early",
          "you'll be too early",
          "that's too early",
        ],
        mustInclude:
          "Says that 2 p.m. is in the afternoon, that the middle of the night is 2 a.m., or that he'll be too early.",
        commonMistakes: [
          "you're late",
          "it should be 3",
          "parties are at night",
        ],
      },
    },
    oh: "Oh! That's 2 a.m. The party is in the afternoon.",
    look: "2 p.m. is 2 o'clock in the afternoon.",
  },
  {
    questionId: "time-money-4-002",
    claim:
      "A roll costs 75 cents. A quarter is 25 cents, 2 quarters are 50, and 3 quarters are 75. So I paid with 3 quarters, and that was just right.",
    isRight: true,
    then: {
      say: "How many cents are 3 quarters worth?",
      expected: { kind: "number", value: 75 },
    },
    oh: "Oh, good! 75. We got the same.",
    look: "3 quarters are worth 75 cents.",
  },
  {
    questionId: "time-money-4-003",
    claim:
      "I have 1 dime, and the crab has 8 pennies. 8 coins is more than 1 coin, so the crab has more money.",
    isRight: false,
    then: {
      say: "Who has more money?",
      expected: {
        kind: "phrase",
        accept: [
          "you",
          "you do",
          "you have more",
          "you have more money",
          "it's you",
          "Dunno",
          "Dunno does",
          "Dunno has more",
          "the one with the dime",
          "the dime",
        ],
        mustInclude: "Says Dunno, or you, or the one with the dime.",
        commonMistakes: ["the crab", "they have the same", "the pennies"],
      },
    },
    oh: "Oh! I do. A dime is 10 cents, and 8 pennies are only 8 cents.",
    look: "1 dime is worth more than 8 pennies.",
  },
  {
    questionId: "time-money-4-004",
    claim:
      "I brushed my dog. The long hand was on the 3 when I started, and on the 5 when I stopped. From 3 to 5 is 2, so it took me 2 minutes.",
    isRight: false,
    then: {
      say: "How many minutes did it take me?",
      expected: { kind: "number", value: 10 },
    },
    oh: "Oh! 10. From one number to the next is 5 minutes, and not 1.",
    look: "When the long hand goes from the 3 to the 5, it's 10 minutes.",
  },
  {
    questionId: "fractions-3-002",
    claim:
      "I cut 2 pies into thirds. When something is cut into thirds, there are 3 pieces. So I have 3 pieces of pie.",
    isRight: false,
    then: {
      say: "How many pieces of pie do I have?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh! 6. I have 2 pies, and each of them makes 3 pieces.",
    look: "2 pies cut into thirds make 6 pieces.",
  },
  {
    questionId: "fractions-3-003",
    claim:
      "The crab and I have the same kind of toast. I cut mine into 4 equal triangles, and the crab cut his into 4 equal squares. Triangles are pointy, so I get less toast in each piece.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "they're the same",
          "it's the same",
          "it's the same amount",
          "they're the same size",
          "they're all fourths",
          "they're both fourths",
          "they're both a fourth",
          "a fourth is a fourth",
          "it's just a different shape",
          "the shape doesn't matter",
          "you get the same",
          "you both cut it into 4",
          "they're equal",
        ],
        mustInclude:
          "Says that the pieces are the same amount, that they are all fourths, or that the shape doesn't matter.",
        commonMistakes: [
          "squares are bigger",
          "you should cut squares",
          "triangles are bigger",
        ],
      },
    },
    oh: "Oh! They're all fourths. A pointy piece can be just as big.",
    look: "A fourth of the same toast is the same amount, whatever its shape.",
  },
  {
    questionId: "fractions-3-004",
    claim:
      "My pizza was cut into fourths, and I ate 3 of them. 3 pieces is a lot, so I ate the whole pizza.",
    isRight: false,
    then: {
      say: "How many fourths are left?",
      expected: { kind: "number", value: 1 },
    },
    oh: "Oh! 1. A whole pizza is 4 fourths, and I had only 3.",
    look: "When you eat three fourths of a pizza, one fourth is left.",
  },
  {
    questionId: "fractions-4-002",
    claim:
      "I walked half of the way to the gate, and the crab walked half of the way to the sea. The sea is much farther away than the gate. But a half is a half, so we walked just as far.",
    isRight: false,
    then: {
      say: "Who walked farther?",
      expected: {
        kind: "phrase",
        accept: [
          "the crab",
          "crab",
          "the crab did",
          "the crab walked farther",
          "it was the crab",
          "the one who went to the sea",
        ],
        mustInclude: "Says the crab.",
        commonMistakes: ["you", "you did", "nobody", "it's the same"],
      },
    },
    oh: "Oh! The crab. The way to the sea is longer, so half of it is longer, too.",
    look: "Half of a long way is farther than half of a short way.",
  },
  {
    questionId: "fractions-4-003",
    claim:
      "One wide red stripe is half of my flag, and 2 thin white stripes are the other half. That's 3 stripes, and 1 of them is red. So one third of my flag is red.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "the stripes aren't equal",
          "the stripes are not equal",
          "they aren't equal",
          "they're not equal",
          "the parts aren't equal",
          "the stripes aren't the same size",
          "they're not the same size",
          "the red one is bigger",
          "the red stripe is bigger",
          "it's half",
          "it's a half",
          "half of it is red",
          "half of the flag is red",
          "one half",
          "the parts have to be equal",
          "thirds have to be equal",
        ],
        mustInclude:
          "Says that the stripes aren't equal, that the red one is bigger, or that a half is red.",
        commonMistakes: [
          "it's two thirds",
          "you need more stripes",
          "it's three thirds",
        ],
      },
    },
    oh: "Oh! Half of it is red. My stripes aren't equal, so they aren't thirds.",
    look: "Thirds are 3 parts of the same size.",
  },
  {
    questionId: "fractions-4-004",
    claim:
      "I wanted to share a long sandwich, in 4 equal pieces. So I made 4 cuts across it, one after the other. 4 cuts make 4 pieces.",
    isRight: false,
    then: {
      say: "How many pieces did I get?",
      expected: { kind: "number", value: 5 },
    },
    oh: "Oh! 5. For 4 pieces, I need only 3 cuts.",
    look: "4 cuts across a long sandwich make 5 pieces.",
  },
];
