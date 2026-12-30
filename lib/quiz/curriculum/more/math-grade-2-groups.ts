import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const GRADE_2_GROUPS: Question[] = [
  {
    id: "multiply-divide-3-002",
    skill: "multiply-divide",
    level: 3,
    say: "14 children want to dance in pairs. Can everybody have a partner, with nobody left over? How do you know?",
    otherWay:
      "Can you put 14 children into pairs, so that nobody is alone? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "14 is even",
        "yes because 14 is even",
        "it's even",
        "it's an even number",
        "yes it's even",
        "yes because it's even",
        "7 pairs",
        "there are 7 pairs",
        "it makes 7 pairs",
        "yes 7 pairs",
        "yes there are 7 pairs",
        "7 and 7 is 14",
        "7 and 7 make 14",
        "yes because 7 and 7 is 14",
        "2 4 6 8 10 12 14",
        "you can count by twos to 14",
        "yes you can count by twos to 14",
        "it ends in 4",
        "it ends in a 4",
      ],
      mustInclude:
        "Says yes and why: 14 is even, it makes 7 pairs, 7 and 7 is 14, or you land on 14 when you count by twos.",
      commonMistakes: [
        "no",
        "14 is odd",
        "somebody is left over",
        "yes because they like dancing",
      ],
    },
    hint: "Count the children two at a time. Do you land right on 14, or do you jump over it?",
    answer: "Yes. 14 is even. It makes 7 pairs, and nobody is left over.",
    lesson: {
      open: "Let's put some children in pairs, and see if anybody ends up alone.",
      openAgain:
        "Here is another way. Draw a dot for each thing. Then draw a ring around two dots at a time. When you're done, look for a dot with no partner. If you find a dot like that, we call the number odd. If you don't, we call it even.",
      steps: [
        {
          ask: {
            say: "6 children make pairs, with 2 in each pair. How many pairs is that?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Count by twos until you say 6, and put up a finger each time.",
          answer: "3 pairs, and nobody is left over. So 6 is even.",
        },
        {
          ask: {
            say: "7 children make as many pairs as they can. How many children are left over?",
            expected: { kind: "number", value: 1 },
          },
          hint: "6 of them can pair up.",
          answer: "1 is left over, all alone. So 7 is odd.",
        },
        {
          ask: {
            say: "10 children stand in 2 lines, with the same number in each line. How many is that in each line?",
            expected: { kind: "number", value: 5 },
          },
          hint: "What number goes with itself to make 10?",
          answer:
            "5 in each line. An even number always splits into 2 equal groups.",
        },
      ],
    },
    checks: [
      {
        say: "There are 15 socks in a drawer, and they all look the same. Can you put all of them in pairs, with nothing left over? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "15 is odd",
            "no because 15 is odd",
            "it's odd",
            "no it's odd",
            "no because it's odd",
            "it's an odd number",
            "there's 1 left over",
            "there's one left over",
            "no there's one left over",
            "no because there's one left over",
            "no there's 1 left over",
            "1 is left over",
            "one is left over",
            "one sock is left over",
            "there's one left",
            "one doesn't have a partner",
            "7 pairs and 1 left over",
            "it makes 7 pairs and 1 left over",
            "7 and 8 is 15",
          ],
          mustInclude:
            "Says no and why: 15 is odd, 1 sock is left over, or it only makes 7 pairs.",
          commonMistakes: [
            "yes",
            "15 is even",
            "it makes 8 pairs",
            "no because socks get lost",
          ],
        },
      },
      {
        say: "18 people want to play chess in pairs. Can everybody have a partner? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "18 is even",
            "yes because 18 is even",
            "it's even",
            "it's an even number",
            "yes it's even",
            "yes because it's even",
            "9 pairs",
            "there are 9 pairs",
            "it makes 9 pairs",
            "yes 9 pairs",
            "9 and 9 is 18",
            "yes because 9 and 9 is 18",
            "it ends in 8",
          ],
          mustInclude:
            "Says yes and why: 18 is even, it makes 9 pairs, 9 and 9 is 18, or you land on 18 when you count by twos.",
          commonMistakes: ["no", "18 is odd", "somebody is left over"],
        },
      },
    ],
    samples: {
      right: [
        "yes cause it's even",
        "seven and seven is fourteen",
        "yeah there's seven pairs",
        "um two four six eight ten twelve fourteen so yes",
      ],
      wrong: [
        "no you can't",
        "yes because they like to dance",
        "fourteen is odd",
      ],
    },
  },
  {
    id: "multiply-divide-3-003",
    skill: "multiply-divide",
    level: 3,
    say: "Omar has 15 oranges, and he puts 5 in each bag. How many bags does he fill?",
    otherWay: "How many groups of 5 can you make from 15?",
    expected: { kind: "number", value: 3 },
    sum: "15/5",
    hint: "Fill up a bag, and see how many oranges you still have. Then fill up the next bag.",
    answer: "3 bags. 5 and 5 and 5 is 15.",
    lesson: {
      open: "Let's get out the bags, and fill them until the oranges are gone.",
      openAgain:
        "Here is another way. Start at zero, and count up by the number that goes in each group. Put up a finger every time you say a number. Stop when you get to how many there are. Your fingers are the groups.",
      steps: [
        {
          ask: {
            say: "Omar has 15 oranges, and he puts 5 of them in the first bag. How many oranges does he still have?",
            expected: { kind: "number", value: 10 },
          },
          hint: "Count back from 15, and fold down a finger each time.",
          answer: "10 oranges. That's enough for more bags.",
        },
        {
          ask: {
            say: "He has 10 oranges now, and he fills another bag. How many oranges does he still have?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Take away as many as go in each bag.",
          answer: "5 oranges. That's just enough for the last bag.",
        },
        {
          ask: {
            say: "There was the first bag, then the next bag, and then the last bag. How many bags did he fill?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Say them again, and put up a finger for each bag.",
          answer: "3 bags. You took 5 away each time, until nothing was left.",
        },
      ],
    },
    checks: [
      {
        say: "There are 12 boots by the door, and each person has 2 of them. How many people is that?",
        expected: { kind: "number", value: 6 },
      },
      {
        say: "30 chairs go in rows, with 10 in each row. How many rows is that?",
        expected: { kind: "number", value: 3 },
      },
    ],
    samples: {
      right: ["three", "3", "3 bags", "five ten fifteen um so three"],
      wrong: ["ten", "five", "twenty"],
    },
  },
  {
    id: "multiply-divide-3-004",
    skill: "multiply-divide",
    level: 3,
    ...tapAsk(
      "Some chairs are in 2 rows of 5. Which of these is the same number of chairs?",
      ["5 rows of 5", "2 rows of 2", "*5 rows of 2", "2 rows of 6"],
      { picture: { kind: "array", rows: 2, columns: 5 } }
    ),
    otherWay: "Turn 2 rows of 5 on their side. What do you get?",
    hint: "Look at the picture from the side. How many rows do you see now, and how long are they?",
    answer:
      "5 rows of 2. You only turned it around, so there are still 10 chairs.",
    lesson: {
      open: "You can look at the same chairs from the front, or from the side. Let's walk around them.",
      openAgain:
        "Here is another way. Put some coins on a sheet of paper, in neat rows. Count them. Now turn the paper, so that the rows go up and down. They look different now, but nobody touched the coins.",
      steps: [
        {
          ask: tapAsk(
            "How many dots are there in this picture?",
            ["5", "*6", "3"],
            { picture: { kind: "array", rows: 2, columns: 3 } }
          ),
          hint: "Count the first row, and then count on.",
          answer: "6 dots. That's 2 rows of 3.",
        },
        {
          ask: tapAsk(
            "Now the picture is turned on its side. How many dots are there?",
            ["*6", "5", "9"],
            { picture: { kind: "array", rows: 3, columns: 2 } }
          ),
          hint: "Did anybody add a dot, or take a dot away?",
          answer: "6 again. 3 rows of 2 is just as many as 2 rows of 3.",
        },
        {
          ask: tapAsk(
            "You turn 4 rows of 6 on their side. What do you get?",
            ["4 rows of 4", "6 rows of 6", "*6 rows of 4"],
            { picture: { kind: "array", rows: 4, columns: 6 } }
          ),
          hint: "There were 6 in each row. Now each of those is the start of a new row.",
          answer: "6 rows of 4. It's just as many, turned around.",
        },
      ],
    },
    prove: tapAsk("Which of these is just as many as 3 rows of 4?", [
      "4 rows of 4",
      "*4 rows of 3",
      "3 rows of 3",
      "3 rows of 5",
    ]),
    checks: [
      tapAsk("Which of these is just as many as 6 rows of 2?", [
        "*2 rows of 6",
        "6 rows of 6",
        "2 rows of 2",
        "6 rows of 3",
      ]),
      tapAsk("Which of these is just as many as 5 rows of 3?", [
        "5 rows of 5",
        "3 rows of 3",
        "4 rows of 3",
        "*3 rows of 5",
      ]),
      tapAsk("Which of these is just as many as 4 rows of 2?", [
        "4 rows of 4",
        "*2 rows of 4",
        "2 rows of 2",
        "4 rows of 3",
      ]),
    ],
  },
  {
    id: "multiply-divide-4-002",
    skill: "multiply-divide",
    level: 4,
    say: "Make up a little story that goes with 4 groups of 5. What are your groups, and what is in them?",
    otherWay:
      "4 groups of 5. Think of something real that looks like that, and tell me about it.",
    expected: {
      kind: "open",
      accept: [
        "4 bags with 5 apples in each",
        "there are 4 bags with 5 apples in each bag",
        "4 cars with 5 people in each car",
        "4 dogs and each dog has 5 bones",
        "4 dogs have 5 bones each",
        "4 kids each have 5 cookies",
        "4 kids have 5 cookies each",
        "4 boxes with 5 pencils in each box",
        "4 hands with 5 fingers",
        "4 hands have 5 fingers each",
        "4 nests with 5 eggs in each nest",
        "there are 4 friends and they each have 5 marbles",
        "4 trees with 5 birds in each tree",
      ],
      mustInclude:
        "Has 4 of something, with 5 in, on or for each of them. The 20 is welcome but not needed. 5 groups of 4 is only close.",
      commonMistakes: [
        "4 dogs and 5 more dogs",
        "4 and 5 is 9",
        "20",
        "4 dogs and 5 cats",
      ],
    },
    hint: "What comes in groups where you live? Think of bags, cars, tables or hands.",
    answer:
      "Here is mine. 4 cars drive by, and each car has 5 people in it. That's 20 people.",
    lesson: {
      open: "You need some groups, and every group has to have the same number in it. Let's build a story bit by bit.",
      openAgain:
        "Here is another way. Draw the groups first, as big circles. Then put the same number of dots in each circle. Now decide what they are. The circles could be ponds, and the dots could be ducks.",
      steps: [
        {
          ask: {
            say: "2 tables are in a room, and each table has 5 chairs. How many chairs is that?",
            picture: { kind: "array", rows: 2, columns: 5 },
            expected: { kind: "number", value: 10 },
          },
          hint: "What is 5 and 5?",
          answer: "10 chairs. This story goes with 2 groups of 5.",
        },
        {
          ask: tapAsk("Which of these goes with 3 groups of 2?", [
            "3 cats and 2 dogs",
            "*3 cats with 2 toys each",
            "3 cats, and 2 more come",
          ]),
          hint: "There have to be 3 groups, and the same number in each of them.",
          answer: "3 cats with 2 toys each. Every cat is a group.",
        },
        {
          ask: tapAsk(
            "You want a story for 6 groups of 3, and you start with 6 boats. What comes next?",
            ["3 boats sail away", "*3 people in each boat", "3 more boats come"]
          ),
          hint: "Each boat is a group. So what goes in it?",
          answer: "3 people in each boat. That makes 6 groups of 3.",
        },
      ],
    },
    checks: [
      {
        say: "Make up a little story that goes with 3 groups of 10. What are your groups, and what is in them?",
        expected: {
          kind: "open",
          accept: [
            "3 bags with 10 apples in each",
            "there are 3 bags with 10 apples in each bag",
            "3 boxes with 10 pencils in each box",
            "3 kids each have 10 fingers",
            "3 people have 10 fingers each",
            "3 buses with 10 people in each bus",
            "3 friends and they each have 10 cards",
            "3 dogs have 10 bones each",
          ],
          mustInclude:
            "Has 3 of something, with 10 in, on or for each of them. The 30 is welcome but not needed. 10 groups of 3 is only close.",
          commonMistakes: ["3 dogs and 10 more dogs", "3 and 10 is 13", "30"],
        },
      },
      {
        say: "Make up a little story that goes with 6 groups of 2. What are your groups, and what is in them?",
        expected: {
          kind: "open",
          accept: [
            "6 bikes with 2 wheels",
            "6 bikes with 2 wheels each",
            "6 bikes have 2 wheels each",
            "6 people with 2 shoes each",
            "6 people each have 2 feet",
            "6 birds with 2 wings",
            "6 kids and they each have 2 cookies",
            "6 bags with 2 apples in each",
            "there are 6 bags with 2 apples in each bag",
          ],
          mustInclude:
            "Has 6 of something, with 2 in, on or for each of them. The 12 is welcome but not needed. 2 groups of 6 is only close.",
          commonMistakes: ["6 dogs and 2 more dogs", "6 and 2 is 8", "12"],
        },
      },
    ],
    samples: {
      right: [
        "four cars and there's five people in each car",
        "there's four dogs and they all have five bones",
        "um four bags and you put five apples in every one",
        "4 hands with 5 fingers on each hand",
      ],
      wrong: ["four dogs and five cats", "it's nine", "five dogs"],
    },
  },
  {
    id: "multiply-divide-4-003",
    skill: "multiply-divide",
    level: 4,
    say: "20 chairs are set out in 4 rows, and every row is the same. How many chairs are in each row?",
    otherWay:
      "You share 20 chairs out into 4 rows, with the same number in every row. How many go in each row?",
    expected: { kind: "number", value: 5 },
    sum: "20/4",
    hint: "Put a chair in each row, then another, and keep going until all 20 are used.",
    answer: "5 chairs. 4 rows of 5 is 20.",
    lesson: {
      open: "We know how many there are in all, but not how long a row is. So let's put the chairs out and see.",
      openAgain:
        "Here is another way. Guess how long a row is, and try it out. Count up by your guess, once for each row. Is it too many? Guess a smaller number. Is it not enough? Guess a bigger number.",
      steps: [
        {
          ask: {
            say: "There are 4 rows, and you put 2 chairs in each row. How many chairs have you used?",
            picture: { kind: "array", rows: 4, columns: 2 },
            expected: { kind: "number", value: 8 },
          },
          hint: "What is 2 and 2 and 2 and 2?",
          answer: "8 chairs. You have 20, so there are lots left.",
        },
        {
          ask: {
            say: "Now there are 4 chairs in each of the 4 rows. How many chairs have you used?",
            picture: { kind: "array", rows: 4, columns: 4 },
            expected: { kind: "number", value: 16 },
          },
          hint: "Before it was 8 chairs. Now it's 8 more than that.",
          answer: "16 chairs. There are still a few to put out.",
        },
        {
          ask: {
            say: "You have used 16 of the 20 chairs. How many are left to put out?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Count up from 16 until you say 20.",
          answer:
            "4 chairs. That's just one more for every row. So each row has 5.",
        },
      ],
    },
    checks: [
      {
        say: "18 players stand in 2 rows, and both rows have the same number. How many players are in each row?",
        expected: { kind: "number", value: 9 },
      },
      {
        say: "A wall has 30 tiles in 3 rows, and every row is the same. How many tiles are in each row?",
        expected: { kind: "number", value: 10 },
      },
    ],
    samples: {
      right: [
        "five",
        "5",
        "5 chairs",
        "um five ten fifteen twenty so it's five",
      ],
      wrong: ["sixteen", "twenty four", "four"],
    },
  },
  {
    id: "multiply-divide-4-004",
    skill: "multiply-divide",
    level: 4,
    say: "Ravi says that when you double a counting number, like 4 or 7, you always get an even number. Try some out. Do you think he is right? Why?",
    otherWay:
      "Take any counting number, like 4 or 7, and add it to itself. Do you always get an even number? How do you know?",
    expected: {
      kind: "open",
      accept: [
        "yes because 3 and 3 is 6",
        "yes 3 and 3 is 6",
        "yes because 5 and 5 is 10",
        "yes 5 and 5 is 10",
        "yes because 4 and 4 is 8",
        "yes because 2 and 2 is 4",
        "yes 3 and 3 is 6 and 4 and 4 is 8",
        "yes because there are 2 of the same",
        "yes because it's 2 of the same",
        "yes because it makes 2 equal groups",
        "yes because you can split it in 2",
        "you can always split it in 2",
        "it always makes pairs",
        "yes because it makes pairs",
        "yes because everybody has a partner",
        "yes they all have a partner",
      ],
      mustInclude:
        "Says yes and why: gives at least one example that works, such as 3 and 3 is 6, or says that there are 2 equal groups, or that everything gets a partner.",
      commonMistakes: [
        "no",
        "no because 5 is odd",
        "no 3 and 3 is 7",
        "only if the number is even",
      ],
    },
    hint: "Try 3, and then 5. They are both odd. What do you get when you double them?",
    answer:
      "Yes. When you double a counting number, you get 2 equal groups. So everything has a partner, and that's what even means.",
    lesson: {
      open: "Let's double some numbers, and see what we get. We'll try odd ones, too.",
      openAgain:
        "Here is another way. Stand in front of a mirror with some friends. Everybody has a twin in the mirror! Now count all of you, and all the twins, too. However many you are, nobody is without a partner.",
      steps: [
        {
          ask: {
            say: "What do you get when you double 3?",
            expected: { kind: "number", value: 6 },
          },
          hint: "That's 3 and 3.",
          answer: "6, and 6 is even. But 3 was odd!",
        },
        {
          ask: {
            say: "What do you get when you double 5?",
            expected: { kind: "number", value: 10 },
          },
          hint: "Count the fingers on both of your hands.",
          answer: "10. That's even, too.",
        },
        {
          ask: tapAsk(
            "You double 7, and you get 14. Why can you split 14 into 2 equal groups?",
            ["it's a big number", "it's more than 10", "*it's made of two 7s"]
          ),
          hint: "How did you make the 14?",
          answer:
            "It's made of two 7s. Put a 7 on each side, and they are equal.",
        },
      ],
    },
    checks: [
      {
        say: "Nell says that you can add 2 odd numbers and get an even number. Is she right? Give me an example.",
        expected: {
          kind: "open",
          accept: [
            "yes 3 and 5 is 8",
            "yes 1 and 1 is 2",
            "yes 1 and 3 is 4",
            "yes 3 and 3 is 6",
            "yes 5 and 5 is 10",
            "yes 7 and 7 is 14",
            "3 and 5 is 8",
            "5 and 3 is 8",
            "1 and 1 is 2",
            "1 and 3 is 4",
            "3 and 1 is 4",
            "3 and 3 is 6",
            "5 and 5 is 10",
            "7 and 3 is 10",
            "9 and 1 is 10",
            "7 and 7 is 14",
          ],
          mustInclude:
            "Gives two odd numbers, and they really make an even number, such as 3 and 5 is 8. Naming the two numbers is enough.",
          commonMistakes: ["no", "yes", "3 and 4 is 7", "2 and 2 is 4"],
        },
      },
      {
        say: "Hugo says that 9 is even, because he can make 3 groups of 3. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "9 is odd",
            "it's odd",
            "even means 2 groups",
            "it has to be 2 groups",
            "even means pairs",
            "it has to be pairs",
            "even is about pairs",
            "there's 1 left over",
            "there's one left over",
            "one is left over",
            "1 is left over",
            "you can't make pairs",
            "you can't split it in 2",
            "you can't split it into 2 groups",
            "4 and 5 is 9",
            "it makes 4 pairs and 1 left over",
          ],
          mustInclude:
            "Says that 9 is odd, that even is about pairs or 2 equal groups, or that 1 is left over when you make pairs.",
          commonMistakes: ["3 groups of 3 is 6", "he is right", "9 is too big"],
        },
      },
    ],
    samples: {
      right: [
        "yes cause three and three is six",
        "yeah they all get a partner",
        "yes because you have two of the same so you can split it",
        "um I did four and four is eight and five and five is ten so yes",
      ],
      wrong: ["no", "no because three is odd", "yes he is smart"],
    },
  },
  {
    id: "word-problems-3-002",
    skill: "word-problems",
    level: 3,
    ...tapAsk(
      "Omar has 15 stamps, and Lena has 9. You want to know how many more Omar has. What would you work out?",
      ["15 and 9 more", "*15 take away 9", "9 and 9 more", "15 and 15 more"]
    ),
    otherWay: "How would you find out how far apart 15 and 9 are?",
    hint: "Put his stamps next to hers. You want to know about the ones that stick out.",
    answer:
      "15 take away 9. You want to know how far apart the numbers are, and that's 6.",
    lesson: {
      open: "The word more can trick you. It doesn't always mean that you add! Let's look at what each story wants to know.",
      openAgain:
        "Here is another way. Act it out with blocks. If somebody gets new blocks, push them in. If nobody gets any, just put the two rows side by side, and look at the part that sticks out.",
      steps: [
        {
          ask: tapAsk(
            "Dev has 5 pens, and he gets 3 more. You want to know how many he has now. What would you work out?",
            ["5 take away 3", "*5 and 3 more", "3 and 3 more"]
          ),
          hint: "Does he end up with more pens than he had before, or fewer?",
          answer: "5 and 3 more. He got new pens, so you add.",
        },
        {
          ask: tapAsk(
            "Dev has 5 pens, and Zora has 3. You want to know how many more Dev has. What would you work out?",
            ["*5 take away 3", "5 and 3 more", "5 and 5 more"]
          ),
          hint: "Nobody gets any new pens in this story.",
          answer: "5 take away 3. You're looking for the gap, and it's 2.",
        },
        {
          ask: tapAsk(
            "A red rope is 12 feet long, and a blue one is 8 feet long. You want to know how much longer the red one is. What would you work out?",
            ["12 and 8 more", "8 and 8 more", "*12 take away 8"]
          ),
          hint: "Lay the ropes side by side. Which part do you want to know about?",
          answer: "12 take away 8. How much longer is about the gap, too.",
        },
      ],
    },
    prove: tapAsk(
      "16 children are in the pool, and then 7 more jump in. You want to know how many there are now. What would you work out?",
      ["16 take away 7", "7 and 7 more", "*16 and 7 more", "16 and 16 more"]
    ),
    checks: [
      tapAsk(
        "A tree is 13 feet tall, and a bush is 5 feet tall. You want to know how much taller the tree is. What would you work out?",
        ["13 and 5 more", "5 and 5 more", "13 and 13 more", "*13 take away 5"]
      ),
      tapAsk(
        "Rosa picks 14 plums, and then she picks 6 more. You want to know how many she has now. What would you work out?",
        ["14 take away 6", "*14 and 6 more", "6 and 6 more", "14 and 14 more"]
      ),
      tapAsk(
        "One team has 11 players, and the other has 8. You want to know how many more the first team has. What would you work out?",
        ["*11 take away 8", "11 and 8 more", "11 and 11 more", "8 and 8 more"]
      ),
    ],
  },
  {
    id: "word-problems-3-003",
    skill: "word-problems",
    level: 3,
    say: "A bus has 40 seats. 12 girls and 9 boys get on the empty bus. How many children are on the bus now?",
    otherWay:
      "An empty bus has room for 40 people. First 12 girls get on, and then 9 boys. How many children is that?",
    expected: { kind: "number", value: 21 },
    sum: "12+9",
    hint: "There are three numbers in this story. Which ones are about children?",
    answer:
      "21 children. 12 and 9 is 21. The 40 is about seats, so you don't need it.",
    lesson: {
      open: "Some stories tell you more than you need. Let's pick out what matters.",
      openAgain:
        "Here is another way. Say what you want to find out, and nothing else. Then go through the story again, and ask every number if it helps you. If it doesn't, leave it out.",
      steps: [
        {
          ask: tapAsk(
            "A cat is 4 years old. She finds 6 toys, and then 2 more. You want to know how many toys she finds. Which number do you leave out?",
            ["6", "2", "*4"]
          ),
          hint: "What is each number about? Look for the one that isn't about toys.",
          answer:
            "The 4. It tells you how old the cat is, and not how many toys she finds.",
        },
        {
          ask: {
            say: "Now back to the bus. Start with something easy. What is 12 and 8?",
            expected: { kind: "number", value: 20 },
          },
          hint: "The 2 and the 8 make a ten.",
          answer: "20. That's close to what we want.",
        },
        {
          ask: {
            say: "12 and 8 is 20. So what is 12 and 9?",
            expected: { kind: "number", value: 21 },
          },
          hint: "9 is just 1 more than 8.",
          answer: "21 children. The seats didn't matter at all.",
        },
      ],
    },
    checks: [
      {
        say: "Priya is 8 years old. She picks 14 apples, and she gives 3 of them away. How many apples does she have now?",
        expected: { kind: "number", value: 11 },
      },
      {
        say: "A store opens at 9 o'clock. It sells 13 hats in the morning, and 6 in the afternoon. How many hats does it sell that day?",
        expected: { kind: "number", value: 19 },
      },
    ],
    samples: {
      right: [
        "twenty one",
        "21",
        "21 kids",
        "um twelve and nine is twenty one you don't need the seats",
      ],
      wrong: ["sixty one", "forty", "nineteen"],
    },
  },
  {
    id: "word-problems-3-004",
    skill: "word-problems",
    level: 3,
    say: "Here is a story with no question in it. Zora had 12 pencils, and she gave 4 of them away. What math question could come next?",
    otherWay:
      "Zora had 12 pencils, and then she gave 4 of them to a friend. What could you ask about that, so that somebody has to do some math?",
    expected: {
      kind: "open",
      accept: [
        "how many does she have left",
        "how many are left",
        "how many pencils are left",
        "how many pencils does she have left",
        "how many pencils does she have now",
        "how many does she have now",
        "how many does she still have",
        "how many pencils does Zora have left",
        "how many pencils does Zora have now",
        "how many did she keep",
        "what is 12 take away 4",
        "what's 12 minus 4",
      ],
      mustInclude:
        "Asks how many pencils she has left or has now, or another question that you can work out from the numbers. How many she gave away, or had at first, is already in the story, so that is only close.",
      commonMistakes: [
        "8",
        "how old is Zora",
        "what color are the pencils",
        "how many did she give away",
      ],
    },
    hint: "What does the story tell you, and what doesn't it tell you? Ask about that.",
    answer:
      "You could ask, how many pencils does Zora have left? The story doesn't say it, but the numbers can tell you.",
    lesson: {
      open: "A good question asks for something you can work out. Let's try out a few.",
      openAgain:
        "Here is another way. Tell the story to a friend, and stop before the end. What would your friend want to know? Start your question with how many, or with how much.",
      steps: [
        {
          ask: tapAsk(
            "5 birds sit on a wall, and 3 fly off. Which question can you answer?",
            [
              "What are their names?",
              "*How many are left?",
              "Where did they go?",
            ]
          ),
          hint: "Look at what the story tells you. It's all about numbers.",
          answer:
            "How many are left? The numbers in the story can tell you that.",
        },
        {
          ask: tapAsk(
            "Kofi has 6 red hats and 4 blue hats. Which question can you answer?",
            [
              "Which hat is the oldest?",
              "How much did they cost?",
              "*How many hats are there?",
            ]
          ),
          hint: "Which one could you find out by adding?",
          answer:
            "How many hats are there? You can put the red ones and the blue ones together.",
        },
        {
          ask: {
            say: "And how many hats is that, 6 red ones and 4 blue ones?",
            expected: { kind: "number", value: 10 },
          },
          hint: "What is 6 and 4?",
          answer: "10 hats. A good question has an answer you can work out.",
        },
      ],
    },
    checks: [
      {
        say: "Dev has 7 red marbles and 6 blue ones. That's the whole story. What math question could come next?",
        expected: {
          kind: "open",
          accept: [
            "how many does he have",
            "how many marbles does he have",
            "how many does he have altogether",
            "how many marbles does he have altogether",
            "how many does he have in all",
            "how many marbles does he have in all",
            "how many marbles are there",
            "how many are there",
            "how many more red ones does he have",
            "how many more red marbles does he have",
            "what is 7 and 6",
            "what's 7 plus 6",
          ],
          mustInclude:
            "Asks how many marbles there are together, how many more are red, or another question that you can work out from the numbers. How many are red, or blue, is already in the story, so that is only close.",
          commonMistakes: [
            "13",
            "what color are they",
            "how old is Dev",
            "how many blue ones does he have",
          ],
        },
      },
      {
        say: "Rosa's plant was 10 inches tall. Now it's 15 inches tall. That's the whole story. What math question could come next?",
        expected: {
          kind: "open",
          accept: [
            "how much did it grow",
            "how much did the plant grow",
            "how many inches did it grow",
            "how many inches did the plant grow",
            "how much has it grown",
            "how much taller is it",
            "how much taller is it now",
            "how much taller did it get",
            "how many inches taller is it",
            "what is 15 take away 10",
            "what's 15 minus 10",
          ],
          mustInclude:
            "Asks how much the plant grew or how much taller it is, or another question that you can work out from the numbers. How tall it is now is already in the story, so that is only close.",
          commonMistakes: [
            "5",
            "what kind of plant is it",
            "how tall is it now",
            "who watered it",
          ],
        },
      },
    ],
    samples: {
      right: [
        "how many does she have left",
        "how many pencils are left",
        "what's twelve minus four",
        "um how many has she got now like after she gave them",
      ],
      wrong: ["eight", "who did she give them to", "what color are they"],
    },
  },
  {
    id: "word-problems-4-002",
    skill: "word-problems",
    level: 4,
    say: "Some people were on a train. At the first stop, 15 got off. Then 20 got on, and now there are 60. How many were on it at the start?",
    otherWay:
      "A train starts out with some people on it. 15 of them get off, and 20 new ones get on. That makes 60. How many people did it start with?",
    expected: { kind: "number", value: 55 },
    sum: "60-20+15",
    hint: "Run the story backward. Start with 60. First, let the last 20 get off again.",
    answer:
      "55 people. Before the 20 got on, there were 40. Before the 15 got off, there were 55.",
    lesson: {
      open: "When you don't know how a story starts, begin at the end. Let's run this train backward.",
      openAgain:
        "Here is another way. Draw three boxes in a row, with arrows between them. The last box is how many there are now. Go back along each arrow, and do the opposite. If it says add, take away. If it says take away, add.",
      steps: [
        {
          ask: {
            say: "Here is a small one first. Some people are on a bus, 3 more get on, and now there are 10. How many were on it before that?",
            expected: { kind: "number", value: 7 },
          },
          hint: "Let those 3 get off again.",
          answer:
            "7 people. When you go backward, you take away the ones who got on.",
        },
        {
          ask: {
            say: "Now the train. 20 people got on, and that made 60. How many people were there just before that?",
            expected: { kind: "number", value: 40 },
          },
          hint: "Take 2 tens away from 6 tens.",
          answer: "40 people.",
        },
        {
          ask: {
            say: "Before that, 15 people got off, and 40 stayed on. How many people were on the train at the start?",
            expected: { kind: "number", value: 55 },
          },
          hint: "Let the 15 people get back on.",
          answer:
            "55 people. When you go backward, the ones who left come back.",
        },
      ],
    },
    checks: [
      {
        say: "Some books are on a shelf. Mina takes 10 of them off, and then she puts 5 back. Now there are 30. How many books were there at the start?",
        expected: { kind: "number", value: 35 },
      },
      {
        say: "Some fish are in a pond. 8 more are put in, and then 4 are taken out. Now there are 20. How many fish were there at the start?",
        expected: { kind: "number", value: 16 },
      },
    ],
    samples: {
      right: [
        "fifty five",
        "55",
        "55 people",
        "so take away twenty is forty and then um add fifteen so fifty five",
      ],
      wrong: ["sixty five", "ninety five", "forty five"],
    },
  },
  {
    id: "word-problems-4-003",
    skill: "word-problems",
    level: 4,
    say: "Jonas has 28 cards, and his sister has 15 fewer than he does. He says that they have 43 cards together. What did he get wrong?",
    otherWay:
      "One box has 28 nails, and another has 15 fewer than that. Somebody says that it's 43 nails altogether. Why is that wrong?",
    expected: {
      kind: "open",
      accept: [
        "she doesn't have 15",
        "she has 13",
        "his sister has 13",
        "she only has 13",
        "15 isn't how many she has",
        "15 is not how many she has",
        "it's 41",
        "41",
        "forty one",
        "it should be 41",
        "they have 41",
        "the answer is 41",
        "he just added",
        "he just added them",
        "he added 28 and 15",
        "he only did one step",
        "he forgot to take away",
        "he has to take away first",
        "he should take away first",
        "he should take 15 away from 28",
        "28 take away 15 is 13",
      ],
      mustInclude:
        "Says that his sister doesn't have 15, or that she has 13, that he has to take away first, or that it is 41.",
      commonMistakes: [
        "it should be more",
        "it should be 44",
        "it's 13 altogether",
        "she has 43",
      ],
    },
    hint: "What does the 15 tell you? Is that all the cards his sister has?",
    answer:
      "The 15 isn't how many cards she has. It's how many fewer. 28 take away 15 is 13, so she has 13. And together they have 41.",
    lesson: {
      open: "There's a hidden number in this story, and Jonas walked right past it. Let's go and find it.",
      openAgain:
        "Here is another way. Draw a bar for the one we know about, and another bar for the other one. Should the new bar be longer, or shorter? Work out how long it is before you put the bars together.",
      steps: [
        {
          ask: tapAsk(
            "Jonas has 28 cards, and his sister has 15 fewer. What do you know about her?",
            [
              "She has 15 cards.",
              "*She has fewer cards.",
              "She has more cards.",
            ]
          ),
          hint: "Who has the big pile, Jonas or his sister?",
          answer:
            "She has fewer cards. The 15 is the gap between the two piles.",
        },
        {
          ask: {
            say: "Jonas has 28 cards, and his sister has 15 fewer. How many cards does she have?",
            expected: { kind: "number", value: 13 },
          },
          hint: "First take away the ten, and then the 5.",
          answer: "13 cards. That's the hidden number.",
        },
        {
          ask: {
            say: "Jonas has 28 cards, and his sister has 13. How many cards is that together?",
            expected: { kind: "number", value: 41 },
          },
          hint: "First, go from 28 to 30. Then add what is left of the 13.",
          answer: "41 cards. It takes two steps, and he skipped the first one.",
        },
      ],
    },
    checks: [
      {
        say: "A red rope is 30 feet long, and a blue rope is 10 feet longer. Tess says that they are 40 feet long together. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "the blue one is 40",
            "the blue rope is 40",
            "the blue rope is 40 feet",
            "it's 70",
            "70",
            "seventy",
            "it should be 70",
            "they are 70",
            "the answer is 70",
            "the blue one isn't 10",
            "the blue rope isn't 10 feet",
            "that's just the blue one",
            "that's only the blue one",
            "40 is just the blue one",
            "40 is only the blue one",
            "she only did one step",
            "30 and 40 is 70",
            "she forgot the red one",
            "she forgot to add the red one",
          ],
          mustInclude:
            "Says that the blue rope alone is 40 feet, that the blue rope isn't 10 feet, that the red one still has to be added, or that it is 70.",
          commonMistakes: [
            "it's 20",
            "it should be less",
            "it's 50",
            "she should take away",
          ],
        },
      },
      {
        say: "Omar had 50 stickers. He gave away 20, and then he gave away 10 more. He says that he has 40 left. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "he forgot the 20",
            "he forgot about the 20",
            "he forgot to take away 20",
            "he forgot to take away the 20",
            "he only took away 10",
            "he only took away the 10",
            "he just took away 10",
            "it's 20",
            "it should be 20",
            "the answer is 20",
            "he has 20 left",
            "he only has 20 left",
            "he gave away 30",
            "50 take away 30 is 20",
            "he only did one step",
          ],
          mustInclude:
            "Says that he forgot the 20 or only took away 10, that he gave away 30, or that 20 are left.",
          commonMistakes: [
            "it should be 60",
            "it's 30",
            "he should add",
            "it should be more",
          ],
        },
      },
    ],
    samples: {
      right: [
        "fifteen isn't how many she has",
        "she only has thirteen",
        "it's forty one",
        "um he just put them together but fifteen is like how many less",
      ],
      wrong: [
        "it should be more",
        "his sister has fifteen",
        "he should get more cards",
      ],
    },
  },
  {
    id: "word-problems-4-004",
    skill: "word-problems",
    level: 4,
    say: "Nell jumps 48 inches. That's 9 inches farther than Ravi jumps. How many inches does Ravi jump?",
    otherWay:
      "Ravi's jump is 9 inches shorter than Nell's, and Nell jumps 48 inches. How long is Ravi's jump?",
    expected: { kind: "number", value: 39 },
    sum: "48-9",
    hint: "Who has the longer jump? So should your answer be more than 48, or less?",
    answer:
      "39 inches. Nell jumped farther, so Ravi's jump is shorter. 48 take away 9 is 39.",
    lesson: {
      open: "This story talks about Nell, but it asks about Ravi. Let's turn it around.",
      openAgain:
        "Here is another way. Draw two lines, a long one and a short one. Write down who has the long one. Now put in the number you know. Then you can see which line you have to find.",
      steps: [
        {
          ask: tapAsk(
            "Nell jumps 48 inches, and she jumps farther than Ravi. Is his jump more than 48, less than 48, or just 48?",
            ["more than 48", "*less than 48", "just 48"]
          ),
          hint: "Picture the two of them side by side. Who is in front?",
          answer: "Less than 48. Nell is in front.",
        },
        {
          ask: {
            say: "It's 9 inches shorter, but first let's take away 10. What is 48 take away 10?",
            expected: { kind: "number", value: 38 },
          },
          hint: "One of the tens goes away, and the ones stay.",
          answer: "38. But now we took away a bit too much.",
        },
        {
          ask: {
            say: "We took away 10 inches, and it should be only 9. So give back 1 inch. What is 38 and 1 more?",
            expected: { kind: "number", value: 39 },
          },
          hint: "What do you say right after 38?",
          answer:
            "39 inches. She jumps 9 inches farther than he does, so he jumps 9 inches less than she does.",
        },
      ],
    },
    checks: [
      {
        say: "Mina has 25 shells. That's 5 more than Otis has. How many shells does Otis have?",
        expected: { kind: "number", value: 20 },
      },
      {
        say: "A tall tower has 60 blocks. That's 15 blocks more than a short tower has. How many blocks does the short tower have?",
        expected: { kind: "number", value: 45 },
      },
    ],
    samples: {
      right: [
        "thirty nine",
        "39",
        "39 inches",
        "um Nell went farther so Ravi is less so thirty nine",
      ],
      wrong: ["fifty seven", "nine", "forty eight"],
    },
  },
];

export const GRADE_2_GROUPS_PAGES: Record<string, Page> = {
  "multiply-divide-3-002": {
    about: "how to tell that 14 is even",
    page: "14 is even, because it makes 7 pairs.",
    doodle: "rows",
  },
  "multiply-divide-3-003": {
    about: "how many bags of 5 you can fill",
    page: "15 oranges fill 3 bags of 5.",
    doodle: "rows",
  },
  "multiply-divide-3-004": {
    about: "turning rows on their side",
    page: "2 rows of 5 is the same as 5 rows of 2.",
    doodle: "rows",
  },
  "multiply-divide-4-002": {
    about: "making up a story for 4 groups of 5",
    page: "4 cars with 5 people each is 4 groups of 5.",
    doodle: "bus",
  },
  "multiply-divide-4-003": {
    about: "how many chairs are in each row",
    page: "20 chairs in 4 rows is 5 in each row.",
    doodle: "rows",
  },
  "multiply-divide-4-004": {
    about: "what happens when you double a number",
    page: "Double any counting number, and you always get an even number.",
    doodle: "rows",
  },
  "word-problems-3-002": {
    about: "when the word more doesn't mean add",
    page: "How many more can ask how far apart two numbers are.",
    doodle: "letter",
  },
  "word-problems-3-003": {
    about: "a story with a number you don't need",
    page: "Some numbers in a story don't help you. Leave them out.",
    doodle: "bus",
  },
  "word-problems-3-004": {
    about: "asking a good math question",
    page: "A math question asks something the numbers can tell you.",
    doodle: "letter",
  },
  "word-problems-4-002": {
    about: "how many people a train started with",
    page: "To find the start, go back and undo each thing.",
    doodle: "bus",
  },
  "word-problems-4-003": {
    about: "a story with a hidden number",
    page: "15 fewer tells you the gap, and not how many.",
    doodle: "blocks",
  },
  "word-problems-4-004": {
    about: "how far the shorter jump was",
    page: "If Nell jumps 9 inches farther, Ravi jumps 9 inches less.",
    doodle: "star",
  },
};

export const GRADE_2_GROUPS_MUDDLES: Muddle[] = [
  {
    questionId: "multiply-divide-3-002",
    claim:
      "I have 11 mittens. I looked at the 11, and I saw a 1 and another 1. They match! So 11 is even, and every mitten has a partner.",
    isRight: false,
    then: {
      say: "How many of my mittens have no partner?",
      expected: { kind: "number", value: 1 },
    },
    oh: "Oh! 1. I looked at the digits, and not at the mittens.",
    look: "11 is odd. It makes 5 pairs, and 1 is left over.",
  },
  {
    questionId: "multiply-divide-3-003",
    claim:
      "I put 20 rolls in bags, with 5 in each bag. I counted 5, 10, 15, 20. That's 4 numbers, so I filled 4 bags.",
    isRight: true,
    then: {
      say: "How many bags did I fill?",
      expected: { kind: "number", value: 4 },
    },
    oh: "Oh, good! 4. We got the same.",
    look: "20 rolls fill 4 bags of 5.",
  },
  {
    questionId: "multiply-divide-3-004",
    claim:
      "I had 4 rows of 5 stamps. I turned the page on its side, and now I have 5 rows. 5 is more than 4, so now I have more stamps.",
    isRight: false,
    then: {
      say: "How many stamps do I have?",
      expected: { kind: "number", value: 20 },
    },
    oh: "Oh! 20, the same as before. I only turned the page.",
    look: "5 rows of 4 is the same as 4 rows of 5.",
  },
  {
    questionId: "multiply-divide-4-002",
    claim:
      "I made up a story for 3 groups of 4. 3 birds sat on a wall, and then 4 more birds came. That's my story.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "you added",
          "you added them",
          "that's adding",
          "that's 3 and 4",
          "that's 3 plus 4",
          "that's 7",
          "that's only 7",
          "it's not groups",
          "that's not groups",
          "there are no groups",
          "you need groups",
          "you need 3 groups",
          "you didn't make groups",
          "it should be 4 in each group",
          "there should be 4 in each group",
          "each group needs 4",
          "each bird needs 4",
          "it should be 12",
        ],
        mustInclude:
          "Says that he added, that there aren't 3 groups with 4 in each, or gives a story that fits.",
        commonMistakes: [
          "you need more birds",
          "you should take away",
          "it should be 5 birds",
        ],
      },
    },
    oh: "Oh! That's 3 and 4 more. I need 3 groups, with 4 in each.",
    look: "3 nests with 4 birds each is a story for 3 groups of 4.",
  },
  {
    questionId: "multiply-divide-4-003",
    claim:
      "12 plants are in 3 rows, and every row has the same number. I did 12 take away 3, so there are 9 plants in each row.",
    isRight: false,
    then: {
      say: "How many plants are in each row?",
      expected: { kind: "number", value: 4 },
    },
    oh: "Oh! 4. With 9 in every row, I'd have 27 plants.",
    look: "12 plants in 3 rows is 4 in each row.",
  },
  {
    questionId: "multiply-divide-4-004",
    claim:
      "I have 5 socks, so one of them has no partner. My friend has 5 socks, too. We put them all together, and the two that were alone made a pair. So we have an even number of socks.",
    isRight: true,
    then: {
      say: "5 and 5 make 10. Is 10 odd, or even?",
      expected: {
        kind: "phrase",
        accept: [
          "even",
          "it's even",
          "5 and 5 is even",
          "10 is even",
          "even because it's 10",
        ],
        mustInclude: "Says that it is even.",
        commonMistakes: ["odd", "both"],
      },
    },
    oh: "Oh, good! Even. We think the same.",
    look: "5 and 5 is 10, and 10 is even.",
  },
  {
    questionId: "word-problems-3-002",
    claim:
      "A red kite is 12 feet up, and a blue kite is 7 feet up. I wanted to know how many more feet the red one is up. I heard the word more, so I added, and I got 19.",
    isRight: false,
    then: {
      say: "How many feet higher is the red kite?",
      expected: { kind: "number", value: 5 },
    },
    oh: "Oh! 5. The word more was about the gap.",
    look: "12 take away 7 is 5, so the red kite is 5 feet higher.",
  },
  {
    questionId: "word-problems-3-003",
    claim:
      "A shelf is 5 feet long. It has 10 red books on it, and 4 blue ones. I put all the numbers together, so there are 19 books on it.",
    isRight: false,
    then: {
      say: "How many books are on the shelf?",
      expected: { kind: "number", value: 14 },
    },
    oh: "Oh! 14. The 5 was about the shelf, and not about books.",
    look: "10 red books and 4 blue books is 14 books.",
  },
  {
    questionId: "word-problems-3-004",
    claim:
      "In my story I had 6 apples, and I ate 2 of them. Then I asked, what color were the apples? The numbers in my story can tell you that.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "the story doesn't say",
          "it doesn't say",
          "it doesn't say the color",
          "you don't know the color",
          "numbers don't tell you the color",
          "the numbers can't tell you",
          "the numbers don't tell you",
          "numbers aren't colors",
          "it's not about numbers",
          "it's not a math question",
          "that's not math",
          "you should ask how many are left",
          "how many are left",
          "you should ask how many",
          "ask how many you have left",
          "you can't work it out",
        ],
        mustInclude:
          "Says that the story or its numbers can't tell you the color, that it isn't a math question, or gives a better one, such as how many are left.",
        commonMistakes: ["they were red", "you should eat more", "you ate 2"],
      },
    },
    oh: "Oh! Numbers can't tell me a color. I could ask how many apples are left.",
    look: "I had 6 apples and I ate 2, so 4 are left.",
  },
  {
    questionId: "word-problems-4-002",
    claim:
      "I had some shells. I found 10 more, and then I lost 5. Now I have 25. So I went backward. 25 and 5 is 30, and 30 take away 10 is 20. I started with 20.",
    isRight: true,
    then: {
      say: "How many shells did I start with?",
      expected: { kind: "number", value: 20 },
    },
    oh: "Oh, good! 20. We got the same.",
    look: "20 and 10 more is 30, and 5 less is 25.",
  },
  {
    questionId: "word-problems-4-003",
    claim:
      "A long train has 30 cars, and a short train has 20 fewer than that. So the short one has 10. 30 and 10 is 40, and that's 40 cars altogether.",
    isRight: true,
    then: {
      say: "How many cars do the two trains have altogether?",
      expected: { kind: "number", value: 40 },
    },
    oh: "Oh, good! 40. We got the same.",
    look: "30 cars and 10 cars is 40 cars.",
  },
  {
    questionId: "word-problems-4-004",
    claim:
      "My plant is 18 inches tall. That's 6 inches taller than the crab's plant. Taller means more, so I added. The crab's plant is 24 inches tall.",
    isRight: false,
    then: {
      say: "How many inches tall is the crab's plant?",
      expected: { kind: "number", value: 12 },
    },
    oh: "Oh! 12. Mine is the tall one, so the crab's plant has to be shorter.",
    look: "18 is 6 more than 12.",
  },
];
