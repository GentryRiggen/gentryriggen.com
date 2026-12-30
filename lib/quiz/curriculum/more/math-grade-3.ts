import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const MORE_GRADE_3_MATH: Question[] = [
  {
    id: "add-subtract-5-002",
    skill: "add-subtract",
    level: 5,
    say: "Idris adds 398 and 204, and he gets 502. How can you tell that it can't be right, without working it all out?",
    otherWay:
      "A store sold 398 red balloons and 204 blue ones. Idris says that's 502 balloons. How can you tell that he is wrong?",
    expected: {
      kind: "open",
      accept: [
        "it should be about 600",
        "it should be around 600",
        "it has to be about 600",
        "it's about 600",
        "it should be close to 600",
        "it's close to 600",
        "400 and 200 is 600",
        "400 plus 200 is 600",
        "it's too small",
        "it's too low",
        "502 is too small",
        "502 is too low",
        "it's not enough",
        "it should be more",
        "it has to be more",
        "it should be bigger",
        "it's 602",
        "602",
        "six hundred and two",
        "it should be 602",
        "the answer is 602",
        "398 is almost 400",
        "398 is nearly 400",
        "398 is close to 400",
        "he forgot to carry",
        "he forgot to regroup",
        "he lost a hundred",
      ],
      mustInclude:
        "Says that it should be about 600, that 398 is nearly 400, that 502 is too small, that a hundred got lost, or that it is 602.",
      commonMistakes: [
        "it's too big",
        "it should be less",
        "it should be 500",
        "he should take away",
      ],
    },
    hint: "Each number is close to one that is much easier to add. Add the easy ones in your head. What do you get?",
    answer:
      "398 is nearly 400, and 204 is a bit more than 200. 400 and 200 is 600, so 502 is much too small. It's really 602.",
    lesson: {
      open: "You don't always need the exact answer. Sometimes close is good enough to catch a mistake.",
      openAgain:
        "Here is another way. Think of a long tape on the floor, with a big mark at every hundred. Stand near the first number. Then walk about as far as the other number says. You won't be right on the spot, but you can see if somebody is far off.",
      steps: [
        {
          ask: {
            say: "Let's find an easy number that is close to 398. Count on 2 more from 398. Where are you?",
            expected: { kind: "number", value: 400 },
          },
          hint: "First, say 399. What comes after that?",
          answer: "400. That's much easier to add than 398.",
        },
        {
          ask: {
            say: "Now find an easy number that is close to 204. Count back 4 from 204. Where are you?",
            expected: { kind: "number", value: 200 },
          },
          hint: "First say 203, and keep going back.",
          answer: "200. That's an easy number, too.",
        },
        {
          ask: {
            say: "So the real answer has to be close to 400 plus 200. How much is that?",
            expected: { kind: "number", value: 600 },
          },
          hint: "What are 4 hundreds and 2 hundreds?",
          answer: "600. So the answer can't be as small as 502.",
        },
      ],
    },
    checks: [
      {
        say: "Wren adds 699 and 198, and she gets 797. How can you tell that it can't be right, without working it all out?",
        expected: {
          kind: "open",
          accept: [
            "it should be about 900",
            "it should be around 900",
            "it has to be about 900",
            "it's about 900",
            "it should be close to 900",
            "700 and 200 is 900",
            "700 plus 200 is 900",
            "it's too small",
            "it's too low",
            "797 is too small",
            "797 is too low",
            "it's not enough",
            "it should be more",
            "it has to be more",
            "it should be bigger",
            "it's 897",
            "897",
            "it should be 897",
            "the answer is 897",
            "699 is almost 700",
            "699 is nearly 700",
            "she lost a hundred",
          ],
          mustInclude:
            "Says that it should be about 900, that 699 is nearly 700, that 797 is too small, that a hundred got lost, or that it is 897.",
          commonMistakes: [
            "it's too big",
            "it should be less",
            "it should be 800",
          ],
        },
      },
      {
        say: "Otis works out 801 take away 299, and he gets 602. How can you tell that it can't be right, without working it all out?",
        expected: {
          kind: "open",
          accept: [
            "it should be about 500",
            "it should be around 500",
            "it has to be about 500",
            "it's about 500",
            "it should be close to 500",
            "800 take away 300 is 500",
            "800 minus 300 is 500",
            "it's too big",
            "it's too high",
            "602 is too big",
            "it's too much",
            "it should be less",
            "it has to be less",
            "it should be smaller",
            "it's 502",
            "502",
            "it should be 502",
            "the answer is 502",
            "299 is almost 300",
            "299 is nearly 300",
          ],
          mustInclude:
            "Says that it should be about 500, that 299 is nearly 300, that 602 is too big, or that it is 502.",
          commonMistakes: [
            "it's too small",
            "it should be more",
            "it should be 1,100",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it should be about six hundred",
        "because 400 and 200 is 600",
        "it's too small it's really 602",
        "um 398 is like 400 so so and then 200 more is 600 so that's not right",
      ],
      wrong: ["it's too big", "because he is bad at math", "it should be 500"],
    },
  },
  {
    id: "add-subtract-6-001",
    skill: "add-subtract",
    level: 6,
    say: "I'm thinking of a number. When I add 150 to it, I get 400. What is my number?",
    otherWay: "Some number and 150 more makes 400. What is that number?",
    expected: { kind: "number", value: 250 },
    sum: "400-150",
    hint: "Play it backward. You have 400. What do you have to do with the 150, to get back to the start?",
    answer:
      "250. Take the 150 away from 400 again, and you are back at my number.",
    lesson: {
      open: "I love secret numbers! You can find them by going back the way you came. Let's warm up with a small one.",
      openAgain:
        "Here is another way. Draw a box for the secret number, and an arrow for what happened to it. Write down where it ended up. Then draw an arrow back to the box. If the first arrow says add, the arrow back says take away.",
      steps: [
        {
          ask: {
            say: "I'm thinking of a number. When I add 5 to it, I get 12. What is my number?",
            expected: { kind: "number", value: 7 },
          },
          hint: "Start at 12, and take the 5 off again.",
          answer: "7. 12 take away 5 is 7.",
        },
        {
          ask: {
            say: "This time I take 30 away from my number, and I get 100. What is my number?",
            expected: { kind: "number", value: 130 },
          },
          hint: "Taking away made it smaller. So was my number more than 100, or less?",
          answer: "130. You put the 30 back.",
        },
        {
          ask: {
            say: "Now the big one. Start at 400. First take away 100, and then take away 50. Where are you?",
            expected: { kind: "number", value: 250 },
          },
          hint: "After the first part, you are at 300.",
          answer: "250. That's the number I was thinking of.",
        },
      ],
    },
    checks: [
      {
        say: "I add 200 to a number, and I get 675. What is my number?",
        expected: { kind: "number", value: 475 },
      },
      {
        say: "I take 125 away from a number, and I get 300. What is my number?",
        expected: { kind: "number", value: 425 },
      },
    ],
    samples: {
      right: [
        "two hundred fifty",
        "250",
        "it's 250",
        "so um 400 take away 150 is is 250",
      ],
      wrong: ["550", "three hundred and fifty", "two hundred"],
    },
  },
  {
    id: "place-value-6-002",
    skill: "place-value",
    level: 6,
    say: "A factory packs pencils in boxes of 10. It has 340 pencils. How many boxes can it fill?",
    otherWay: "How many groups of 10 can you make from 340?",
    expected: { kind: "number", value: 34 },
    sum: "340/10",
    hint: "First think about just 100 pencils. How many boxes do they fill?",
    answer: "34 boxes. 300 pencils fill 30 boxes, and the other 40 fill 4.",
    lesson: {
      open: "There are tens hiding inside the hundreds, too. Let's get them out.",
      openAgain:
        "Here is another way. Put your thumb over the last digit. What you still see is the number of full tens. That works because the last digit only counts the ones that don't fill up a ten.",
      steps: [
        {
          ask: {
            say: "40 pencils go into boxes of 10. How many boxes is that?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Count by tens until you say 40.",
          answer: "4 boxes. 40 is 4 tens.",
        },
        {
          ask: {
            say: "Now 200 pencils go into boxes of 10. How many boxes is that?",
            expected: { kind: "number", value: 20 },
          },
          hint: "The first 100 pencils fill 10 boxes. What about the next 100?",
          answer: "20 boxes. Every hundred is 10 tens.",
        },
        {
          ask: {
            say: "And 300 pencils go into boxes of 10. How many boxes is that?",
            expected: { kind: "number", value: 30 },
          },
          hint: "It's 10 boxes for each hundred.",
          answer:
            "30 boxes. Then there are 4 more boxes for the other 40 pencils.",
        },
      ],
    },
    checks: [
      {
        say: "A hall has 260 seats, in rows of 10. How many rows is that?",
        expected: { kind: "number", value: 26 },
      },
      {
        say: "A baker puts 500 rolls in bags of 10. How many bags does he fill?",
        expected: { kind: "number", value: 50 },
      },
    ],
    samples: {
      right: [
        "thirty four",
        "34",
        "34 boxes",
        "okay three hundred is thirty boxes and forty is four so um thirty four",
      ],
      wrong: [
        "four",
        "three thousand four hundred",
        "three hundred and thirty",
      ],
    },
  },
  {
    id: "multiply-divide-6-001",
    skill: "multiply-divide",
    level: 6,
    say: "Zora knows that 6 times 7 is 42. How does that help her to work out 42 divided by 6?",
    otherWay:
      "You know that 6 rows of 7 seats is 42 seats. Now somebody asks you for 42 divided by 6. Why is that easy for you?",
    expected: {
      kind: "open",
      accept: [
        "it's 7 because 6 times 7 is 42",
        "the answer is 7",
        "it has to be 7",
        "it's 7",
        "42 divided by 6 is 7",
        "it's the same thing backwards",
        "it's the same but backwards",
        "it's just backwards",
        "you just do it backwards",
        "it's the opposite",
        "dividing is the opposite of multiplying",
        "dividing is multiplying backwards",
        "it's the same numbers",
        "it's 6 groups of 7",
        "42 in 6 groups is 7 in each",
        "there are 7 in each group",
        "you just turn it around",
        "it's a fact family",
        "they're a fact family",
      ],
      mustInclude:
        "Says that the answer is 7, or that dividing undoes multiplying, with the same numbers the other way around.",
      commonMistakes: [
        "it doesn't help",
        "it's 36",
        "it's 48",
        "you have to start over",
      ],
    },
    hint: "Dividing by 6 means sharing 42 out into 6 equal groups. What do you know about 6 groups that make 42?",
    answer:
      "6 groups of 7 make 42. So when you share 42 into 6 groups, there are 7 in each. It's the same fact, backward.",
    lesson: {
      open: "One fact can answer more than one question. Let's fill some bags, and then tip them out again.",
      openAgain:
        "Here is another way. Put out some buttons in neat rows. Count the rows, count how many are in a row, and count them all. You have three numbers now. If somebody hides one of them, the other two can tell you what it was.",
      steps: [
        {
          ask: {
            say: "3 bags have 5 nuts in each. How many nuts is that?",
            picture: { kind: "array", rows: 3, columns: 5 },
            expected: { kind: "number", value: 15 },
          },
          hint: "Count by fives, once for each bag.",
          answer: "15 nuts. 3 times 5 is 15.",
        },
        {
          ask: {
            say: "Tip out the 15 nuts, and share them back into the 3 bags, with the same number in each. How many go in each bag?",
            expected: { kind: "number", value: 5 },
          },
          hint: "They all go back to where they came from.",
          answer: "5 nuts. So 15 divided by 3 is 5. You knew that already!",
        },
        {
          ask: {
            say: "Now the big one. 6 times some number makes 42. What is that number?",
            expected: { kind: "number", value: 7 },
          },
          hint: "Count by sixes until you say 42, and put up a finger each time.",
          answer: "7. And so 42 divided by 6 is also 7.",
        },
      ],
    },
    checks: [
      {
        say: "You know that 8 times 5 is 40. How does that help you to work out 40 divided by 5?",
        expected: {
          kind: "open",
          accept: [
            "it's 8 because 8 times 5 is 40",
            "the answer is 8",
            "it has to be 8",
            "it's 8",
            "40 divided by 5 is 8",
            "it's the same thing backwards",
            "it's the same but backwards",
            "it's just backwards",
            "you just do it backwards",
            "it's the opposite",
            "it's the same numbers",
            "it's 8 groups of 5",
            "there are 8 fives in 40",
            "you just turn it around",
            "it's a fact family",
          ],
          mustInclude:
            "Says that the answer is 8, or that dividing undoes multiplying, with the same numbers the other way around.",
          commonMistakes: ["it doesn't help", "it's 35", "it's 45"],
        },
      },
      {
        say: "You know that 4 times 9 is 36. How does that help you to share 36 cards with 4 people, so that it's fair?",
        expected: {
          kind: "open",
          accept: [
            "they get 9",
            "they get 9 each",
            "they each get 9",
            "everybody gets 9",
            "each person gets 9",
            "it's 9",
            "it's 9 each",
            "9 each",
            "the answer is 9",
            "36 divided by 4 is 9",
            "it's 4 groups of 9",
            "it's the same thing backwards",
            "it's the same but backwards",
            "it's just backwards",
            "it's the opposite",
            "it's the same numbers",
          ],
          mustInclude:
            "Says that each person gets 9, or that sharing undoes multiplying, with the same numbers the other way around.",
          commonMistakes: ["it doesn't help", "they get 32", "they get 40"],
        },
      },
    ],
    samples: {
      right: [
        "it's seven because it's the same thing backwards",
        "you just flip it around",
        "cause six sevens is forty two so there's seven in each group",
        "um it's like the opposite so you already know it's seven",
      ],
      wrong: ["it's thirty six", "it doesn't help", "you have to count to 42"],
    },
  },
  {
    id: "word-problems-5-002",
    skill: "word-problems",
    level: 5,
    ...tapAsk(
      "A farmer has 24 eggs, and she puts 6 in each box. You want to know how many boxes she fills. What would you work out?",
      ["24 times 6", "*24 divided by 6", "24 take away 6", "6 divided by 24"]
    ),
    otherWay:
      "24 eggs go into boxes, with 6 in a box. How would you find out how many boxes that makes?",
    hint: "Is she putting things together, or is she splitting them up into equal groups?",
    answer:
      "24 divided by 6. She splits the eggs up into equal groups, and you want to know how many groups there are. It's 4 boxes.",
    lesson: {
      open: "Before you do any math, you need to know what is going on in the story. Let's watch what happens to the things.",
      openAgain:
        "Here is another way. Tell the story again with tiny numbers, like 6 and 2. Then you can see right away what you have to do. Now do the very same thing with the big numbers.",
      steps: [
        {
          ask: tapAsk(
            "5 vans go to the zoo, with 8 people in each van. You want to know how many people go. What would you work out?",
            ["*5 times 8", "5 and 8 more", "8 take away 5"]
          ),
          hint: "Every van brings the same number of people.",
          answer:
            "5 times 8. There are equal groups, and you want all of them together.",
        },
        {
          ask: tapAsk(
            "Kofi has 20 stamps, and Nell has 14. You want to know how many more Kofi has. What would you work out?",
            ["20 and 14 more", "20 divided by 14", "*20 take away 14"]
          ),
          hint: "You're looking for the gap between the two numbers.",
          answer:
            "20 take away 14. The word more is in the story, but you don't add.",
        },
        {
          ask: tapAsk(
            "18 players make 3 teams, and the teams are the same size. You want to know how many are on each team. What would you work out?",
            ["18 take away 3", "*18 divided by 3", "18 times 3"]
          ),
          hint: "A big group turns into some smaller groups.",
          answer: "18 divided by 3. You split a big group up into equal ones.",
        },
      ],
    },
    prove: tapAsk(
      "A library gets 7 boxes, with 9 books in each box. You want to know how many books that is. What would you work out?",
      ["9 take away 7", "7 and 9 more", "*7 times 9", "9 divided by 7"]
    ),
    checks: [
      tapAsk(
        "A rope is 30 feet long, and Hugo cuts off 5 feet. You want to know how long it is now. What would you work out?",
        ["30 divided by 5", "30 times 5", "30 and 5 more", "*30 take away 5"]
      ),
      tapAsk(
        "There are 30 chairs, and 5 go in each row. You want to know how many rows there are. What would you work out?",
        ["*30 divided by 5", "30 take away 5", "30 times 5", "30 and 5 more"]
      ),
      tapAsk(
        "A hall has 30 tables, and each table has 5 seats. You want to know how many seats there are. What would you work out?",
        ["30 and 5 more", "*30 times 5", "30 take away 5", "30 divided by 5"]
      ),
    ],
  },
  {
    id: "time-money-5-001",
    skill: "time-money",
    level: 5,
    say: "A ticket costs 3 dollars and 25 cents. Lena pays with 5 dollars. How much money does she get back?",
    otherWay:
      "You have 5 dollars, and you spend 3 dollars and 25 cents. How much money do you have left?",
    expected: {
      kind: "phrase",
      accept: [
        "1 dollar and 75 cents",
        "one dollar and seventy five cents",
        "a dollar and 75 cents",
        "a dollar and seventy five cents",
        "1 dollar 75",
        "one dollar seventy five",
        "a dollar 75",
        "a dollar seventy five",
        "$1.75",
        "175 cents",
      ],
      mustInclude:
        "Says 1 dollar and 75 cents, in any way, such as one seventy five.",
      commonMistakes: [
        "2 dollars and 25 cents",
        "1 dollar and 25 cents",
        "2 dollars and 75 cents",
        "2 dollars",
        "75 cents",
      ],
    },
    hint: "Count up from what it costs. How many cents is it to 4 dollars? And then how much is it to 5 dollars?",
    answer:
      "1 dollar and 75 cents. It takes 75 cents to get to 4 dollars, and 1 more dollar to get to 5.",
    lesson: {
      open: "You can count up from the price, the way a shopkeeper does it. Let's go step by step.",
      openAgain:
        "Here is another way. Take the dollars away first. Then you still have to pay the cents, so break a dollar up into 100 pennies, and take them from there. What is left is your change.",
      steps: [
        {
          ask: {
            say: "The ticket costs 3 dollars and 25 cents. How many more cents make it 4 dollars?",
            expected: { kind: "number", value: 75 },
          },
          hint: "What do you add to 25 to make 100?",
          answer: "75 cents. 25 and 75 is 100, and that's a dollar.",
        },
        {
          ask: {
            say: "Now we're at 4 dollars, and Lena paid with 5. How many more dollars is that?",
            expected: { kind: "number", value: 1 },
          },
          hint: "Count up from 4 until you say 5.",
          answer:
            "Just 1. So she gets back a dollar, and the 75 cents from before.",
        },
        {
          ask: {
            say: "Here is a new one. A drink costs 1 dollar and 40 cents, and you pay with 2 dollars. How many cents do you get back?",
            expected: { kind: "number", value: 60 },
          },
          hint: "What do you add to 40 to make 100?",
          answer: "60 cents. You only had to count up to the next dollar.",
        },
      ],
    },
    checks: [
      {
        say: "A notebook costs 2 dollars and 50 cents. Hugo pays with 10 dollars. How much money does he get back?",
        expected: {
          kind: "phrase",
          accept: [
            "7 dollars and 50 cents",
            "seven dollars and fifty cents",
            "7 dollars 50",
            "seven dollars fifty",
            "$7.50",
            "750 cents",
          ],
          mustInclude:
            "Says 7 dollars and 50 cents, in any way, such as seven fifty, or seven and a half dollars.",
          commonMistakes: [
            "8 dollars and 50 cents",
            "8 dollars",
            "7 dollars",
            "12 dollars and 50 cents",
          ],
        },
      },
      {
        say: "A sandwich costs 4 dollars and 75 cents. Anya pays with 5 dollars. How much money does she get back?",
        expected: {
          kind: "phrase",
          accept: [
            "25 cents",
            "twenty five cents",
            "25",
            "twenty five",
            "it's 25 cents",
            "$0.25",
          ],
          mustInclude: "Says 25 cents, or a quarter.",
          commonMistakes: [
            "1 dollar and 25 cents",
            "1 dollar and 75 cents",
            "75 cents",
            "35 cents",
          ],
        },
      },
    ],
    samples: {
      right: [
        "a dollar seventy five",
        "one dollar and 75 cents",
        "$1.75",
        "so seventy five cents is four dollars and then um one more dollar so a dollar seventy five",
      ],
      wrong: [
        "two dollars and twenty five cents",
        "two dollars",
        "seventy five cents",
      ],
    },
  },
  {
    id: "time-money-5-002",
    skill: "time-money",
    level: 5,
    say: "Kofi's bus comes at 8:05. It takes him 10 minutes to walk to the stop. What is the latest time he can leave home?",
    otherWay: "What time is it 10 minutes before 8:05?",
    expected: {
      kind: "phrase",
      accept: [
        "7:55",
        "755",
        "seven fifty five",
        "7 fifty five",
        "it's 7:55",
        "it's seven fifty five",
        "5 minutes to 8",
        "five minutes to eight",
        "5 minutes till 8",
        "55 minutes past 7",
      ],
      mustInclude: "Says 7:55, in any way, such as five to eight.",
      commonMistakes: ["8:15", "7:95", "8 o'clock", "7:50", "7:05", "8:55"],
    },
    hint: "Go back to 8 o'clock first. How much of the 10 minutes is still left?",
    answer:
      "7:55. Going back 5 minutes takes you to 8 o'clock, and 5 more minutes takes you to 7:55.",
    lesson: {
      open: "This time we have to run the clock backward. Let's do it in little jumps.",
      openAgain:
        "Here is another way. Look at a clock, or draw one. Put your finger where the long hand is at the end. Now move it backward, five minutes for each number. If you go back past the 12, you are in the hour before.",
      steps: [
        {
          ask: {
            say: "A movie starts at 3:30, and it takes 10 minutes to walk there. What is the latest time you can leave?",
            expected: {
              kind: "phrase",
              accept: [
                "3:20",
                "320",
                "three twenty",
                "3 twenty",
                "it's 3:20",
                "it's three twenty",
                "20 minutes past 3",
                "20 minutes after 3",
              ],
              mustInclude: "Says 3:20, in any way, such as twenty past three.",
              commonMistakes: ["3:40", "2:30", "3:25", "3:10"],
            },
          },
          hint: "The hour stays the same here. Only the minutes go down by 10.",
          answer: "3:20. Then you get there right on time.",
        },
        {
          ask: {
            say: "Now back to the bus. It's 8:05. How many minutes ago was it 8 o'clock?",
            expected: { kind: "number", value: 5 },
          },
          hint: "At 8 o'clock, the minutes start again from zero.",
          answer:
            "5 minutes ago. So when you go back to 8 o'clock, you have used up half of the 10 minutes.",
        },
        {
          ask: {
            say: "It's 8 o'clock, and you go back 5 more minutes. What time was it then?",
            expected: {
              kind: "phrase",
              accept: [
                "7:55",
                "755",
                "seven fifty five",
                "7 fifty five",
                "it's 7:55",
                "it's seven fifty five",
                "5 minutes to 8",
                "five minutes to eight",
                "55 minutes past 7",
              ],
              mustInclude: "Says 7:55, in any way, such as five to eight.",
              commonMistakes: ["8:55", "7:05", "7:95", "8:05"],
            },
          },
          hint: "It wasn't 8 o'clock yet. A whole hour is 60 minutes, so go back from there.",
          answer:
            "7:55. When you go back past the hour, the hour goes down, too.",
        },
      ],
    },
    checks: [
      {
        say: "Dinner has to be ready at 6:10, and it cooks for 30 minutes. What is the latest time it can go into the oven?",
        expected: {
          kind: "phrase",
          accept: [
            "5:40",
            "540",
            "five forty",
            "5 forty",
            "it's 5:40",
            "it's five forty",
            "20 minutes to 6",
            "twenty minutes to six",
            "40 minutes past 5",
          ],
          mustInclude: "Says 5:40, in any way, such as twenty to six.",
          commonMistakes: ["6:40", "5:80", "5:30", "5:50", "6:20"],
        },
      },
      {
        say: "School starts at 9 o'clock, and the trip takes 25 minutes. What is the latest time you can leave?",
        expected: {
          kind: "phrase",
          accept: [
            "8:35",
            "835",
            "eight thirty five",
            "8 thirty five",
            "it's 8:35",
            "it's eight thirty five",
            "25 minutes to 9",
            "twenty five minutes to nine",
            "35 minutes past 8",
          ],
          mustInclude: "Says 8:35, in any way, such as twenty five to nine.",
          commonMistakes: ["9:25", "8:25", "8:75", "8:45"],
        },
      },
    ],
    samples: {
      right: [
        "seven fifty five",
        "7:55",
        "five minutes to eight",
        "um go back five is eight and then five more is seven fifty five",
      ],
      wrong: ["eight fifteen", "seven ninety five", "eight o'clock"],
    },
  },
];

export const MORE_GRADE_3_MATH_PAGES: Record<string, Page> = {
  "add-subtract-5-002": {
    about: "spotting a wrong answer with easy numbers",
    page: "398 and 204 is close to 400 and 200, so about 600.",
    doodle: "star",
  },
  "add-subtract-6-001": {
    about: "finding a secret number",
    page: "To undo adding 150, you take 150 away.",
    doodle: "bang",
  },
  "place-value-6-002": {
    about: "how many tens are in 340",
    page: "340 is 34 tens, because every hundred is 10 tens.",
    doodle: "blocks",
  },
  "multiply-divide-6-001": {
    about: "how multiplying helps you divide",
    page: "6 times 7 is 42, so 42 divided by 6 is 7.",
    doodle: "rows",
  },
  "word-problems-5-002": {
    about: "choosing what to work out",
    page: "When you split things up into equal groups, you divide.",
    doodle: "egg",
  },
  "time-money-5-001": {
    about: "working out change from 5 dollars",
    page: "To find your change, count up from the price.",
    doodle: "star",
  },
  "time-money-5-002": {
    about: "what time to leave for the bus",
    page: "10 minutes before 8:05 is 7:55.",
    doodle: "bus",
  },
};

export const MORE_GRADE_3_MATH_MUDDLES: Muddle[] = [
  {
    questionId: "add-subtract-5-002",
    claim:
      "I added 305 and 296. They are both close to 300, so I knew that it had to be about 600. Then I worked it out, and I got 601.",
    isRight: true,
    then: {
      say: "What is 305 and 296?",
      expected: { kind: "number", value: 601 },
    },
    oh: "Oh, good! 601. We got the same.",
    look: "305 and 296 is 601, and that's close to 600.",
  },
  {
    questionId: "add-subtract-6-001",
    claim:
      "I was looking for a secret number. When you take 40 away from it, you get 200. So I did 200 take away 40, and I got 160.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 240",
          "240",
          "two hundred and forty",
          "the number is 240",
          "you should add",
          "you have to add",
          "you need to add",
          "you should add 40",
          "you have to add 40",
          "you should put the 40 back",
          "you have to put the 40 back",
          "you took it away again",
          "you took it away twice",
          "you took away 40 twice",
          "you have to go backwards",
          "you have to do the opposite",
          "you went the wrong way",
        ],
        mustInclude:
          "Says that he should add the 40, or put it back, that he took it away one more time, or that it is 240.",
        commonMistakes: ["it's 120", "you should take away more", "it's 200"],
      },
    },
    oh: "Oh! It's 240. I took the 40 away again, and I should have put it back.",
    look: "240 take away 40 is 200.",
  },
  {
    questionId: "place-value-6-002",
    claim:
      "I have 120 pennies, and I want to trade all of them for dimes. The 2 is in the tens place, so I get 2 dimes.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 12",
          "12",
          "twelve",
          "you get 12",
          "12 dimes",
          "you get 12 dimes",
          "it's 12 dimes",
          "you forgot the hundred",
          "you forgot the 100",
          "you forgot the 100 pennies",
          "you left out the hundred",
          "you didn't count the hundred",
          "the hundred has tens too",
          "100 is 10 dimes",
          "100 pennies is 10 dimes",
          "a hundred is 10 tens",
          "there are 10 tens in a hundred",
        ],
        mustInclude:
          "Says that he forgot the hundred, that a hundred is 10 tens or 10 dimes, or that it is 12.",
        commonMistakes: ["it's 1", "it's 120 dimes", "you get 20"],
      },
    },
    oh: "Oh! It's 12. I forgot the tens inside the hundred.",
    look: "120 is 12 tens, because 100 is 10 tens.",
  },
  {
    questionId: "multiply-divide-6-001",
    claim:
      "There are 24 stamps on a page, in 4 rows, with the same number in each row. I know that 4 times 6 is 24. So there are 6 stamps in each row.",
    isRight: true,
    then: {
      say: "How many stamps are in each row?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh, good! 6. We got the same.",
    look: "4 times 6 is 24, so 24 divided by 4 is 6.",
  },
  {
    questionId: "word-problems-5-002",
    claim:
      "6 kids have 3 pens each. The story says each, so I split them up. I did 6 divided by 3, and that's 2 pens altogether.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 18",
          "18",
          "eighteen",
          "there are 18",
          "there are 18 pens",
          "you should multiply",
          "you have to multiply",
          "you need to multiply",
          "you have to times it",
          "it's 6 times 3",
          "you should do 6 times 3",
          "every kid has 3",
          "each kid has 3",
          "you need to put them together",
          "you should put them together",
          "you can't have less",
        ],
        mustInclude:
          "Says that he should multiply, or put the pens together, that every kid has 3, or that it is 18.",
        commonMistakes: ["it's 9", "it's 3", "you should take away"],
      },
    },
    oh: "Oh! It's 18. The pens go together, and nobody is splitting them up.",
    look: "6 kids with 3 pens each have 18 pens.",
  },
  {
    questionId: "time-money-5-001",
    claim:
      "A toy costs 2 dollars and 80 cents, and I paid with 5 dollars. 5 take away 2 is 3, so I get back 3 dollars and 80 cents.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 2 dollars and 20 cents",
          "2 dollars and 20 cents",
          "two dollars and twenty cents",
          "2 dollars 20",
          "you get 2 dollars and 20 cents",
          "you get back 2 dollars and 20 cents",
          "$2.20",
          "you have to take the 80 cents away too",
          "you have to take away the 80 cents",
          "you have to pay the 80 cents too",
          "you forgot to take away the 80 cents",
          "you forgot to pay the 80 cents",
          "you didn't take away the 80 cents",
          "you still have to pay the 80 cents",
          "it's too much",
          "that's too much",
        ],
        mustInclude:
          "Says that he still has to take away or pay the 80 cents, that it is too much, or that he gets back 2 dollars and 20 cents.",
        commonMistakes: [
          "it's 3 dollars",
          "it's 7 dollars and 80 cents",
          "it's 3 dollars and 20 cents",
        ],
      },
    },
    oh: "Oh! I have to pay the 80 cents, too. I get back 2 dollars and 20 cents.",
    look: "2 dollars and 80 cents, and 2 dollars and 20 cents, make 5 dollars.",
  },
  {
    questionId: "time-money-5-002",
    claim:
      "I have to be at the pool at 3:10, and it takes me 20 minutes to get there. 20 minutes after 3:10 is 3:30, so I'll leave at 3:30.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's 2:50",
          "2:50",
          "two fifty",
          "leave at 2:50",
          "you have to leave at 2:50",
          "you should leave at 2:50",
          "you have to go back",
          "you should go back",
          "you have to go backwards",
          "you went the wrong way",
          "you went forward",
          "you have to leave before",
          "you have to leave before 3:10",
          "you'll be late",
          "you would be late",
          "that's after 3:10",
          "you're supposed to take away",
          "you should take away 20 minutes",
          "you added",
        ],
        mustInclude:
          "Says that he has to go back and not forward, that he would be late, or that he has to leave at 2:50.",
        commonMistakes: [
          "you should leave at 3:10",
          "it's 2:90",
          "you should leave at 3:40",
        ],
      },
    },
    oh: "Oh! I'd be late. I have to go back 20 minutes, to 2:50.",
    look: "20 minutes before 3:10 is 2:50.",
  },
];
