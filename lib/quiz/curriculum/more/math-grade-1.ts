import type { Question } from "../../types";
import { tapAsk, tapPicture } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const MORE_GRADE_1_MATH: Question[] = [
  {
    id: "multiply-divide-1-001",
    skill: "multiply-divide",
    level: 1,
    say: "Mina has 3 plates, and she puts 2 pancakes on each plate. How many pancakes is that?",
    otherWay:
      "There are 2 pancakes on a plate, and there are 3 plates just like that. How many pancakes are there in all?",
    picture: { kind: "array", rows: 3, columns: 2 },
    expected: { kind: "number", value: 6 },
    sum: "2+2+2",
    hint: "Each row in the picture is a plate. Count the dots, one row at a time.",
    answer: "6 pancakes. 2 and 2 and 2 is 6.",
    lesson: {
      open: "Every plate gets the same, so we can go plate by plate.",
      openAgain:
        "Here is another way. Draw a ring for each plate. Put the same number of dots in every ring. Now touch each dot, and count them all.",
      steps: [
        {
          ask: {
            say: "Mina puts 2 pancakes on the first plate, and 2 on the next plate. How many is that so far?",
            picture: { kind: "array", rows: 2, columns: 2 },
            expected: { kind: "number", value: 4 },
          },
          hint: "What is 2 and 2?",
          answer: "4 pancakes. That's 2 full plates.",
        },
        {
          ask: {
            say: "Now there are 4 pancakes on 2 plates. She puts 2 on the third plate, too. How many are there now?",
            picture: { kind: "array", rows: 3, columns: 2 },
            expected: { kind: "number", value: 6 },
          },
          hint: "Start at 4, and count on 2 more.",
          answer: "6 pancakes. You counted 5, and then 6.",
        },
        {
          ask: {
            say: "One more plate comes, with 2 pancakes on it. What is 6 and 2 more?",
            picture: { kind: "array", rows: 4, columns: 2 },
            expected: { kind: "number", value: 8 },
          },
          hint: "Start at 6, and put up a finger for each new pancake.",
          answer: "8 pancakes. Every plate brings 2 more.",
        },
      ],
    },
    checks: [
      {
        say: "2 nests are in a tree, and there are 5 eggs in each nest. How many eggs is that?",
        picture: { kind: "array", rows: 2, columns: 5 },
        expected: { kind: "number", value: 10 },
      },
      {
        say: "4 coats hang on the wall, and each coat has 3 buttons. How many buttons is that?",
        picture: { kind: "array", rows: 4, columns: 3 },
        expected: { kind: "number", value: 12 },
      },
    ],
    samples: {
      right: ["six", "6", "6 pancakes", "um two four six so so it's six"],
      wrong: ["five", "three", "two"],
    },
  },
  {
    id: "multiply-divide-2-001",
    skill: "multiply-divide",
    level: 2,
    say: "Ravi and his sister share 8 grapes, and they both get the same number. How many grapes does Ravi get?",
    otherWay:
      "Put 8 grapes into 2 bowls, with the same number in each bowl. How many grapes are in each bowl?",
    expected: { kind: "number", value: 4 },
    sum: "8/2",
    hint: "Give them out like cards. A grape for him, then a grape for her, until they are all gone.",
    answer: "4 grapes. 4 and 4 is 8, so it's fair.",
    lesson: {
      open: "Sharing is fair when everybody ends up with the same number. Let's start with just a few grapes.",
      openAgain:
        "Here is another way. Draw a bowl for each person. Put a dot in every bowl, and then go around again. When there are no more dots to give out, count the dots in just one bowl.",
      steps: [
        {
          ask: {
            say: "Ravi and his sister share 4 grapes fairly. How many does each of them get?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Give a grape to Ravi and a grape to his sister. Do that until the grapes are gone.",
          answer: "2 each. 2 and 2 is 4.",
        },
        {
          ask: {
            say: "This time there are 6 grapes, and they both get the same number. How many does each of them get?",
            expected: { kind: "number", value: 3 },
          },
          hint: "What number goes with itself to make 6?",
          answer: "3 each. 3 and 3 is 6.",
        },
        {
          ask: {
            say: "Now there are 8 grapes. They have 3 each, and 2 grapes are left. They take one more each. How many does each of them have now?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Ravi has 3 grapes, and then he takes another.",
          answer:
            "4 each, and nothing is left over. That's 8 grapes shared fairly.",
        },
      ],
    },
    checks: [
      {
        say: "2 cooks share 10 eggs, and they both get the same number. How many eggs does each cook get?",
        expected: { kind: "number", value: 5 },
      },
      {
        say: "3 dogs share 6 bones, and they all get the same number. How many bones does each dog get?",
        expected: { kind: "number", value: 2 },
      },
    ],
    samples: {
      right: [
        "four",
        "4",
        "he gets 4",
        "um one for him one for her so they get four each",
      ],
      wrong: ["eight", "six", "sixteen"],
    },
  },
  {
    id: "multiply-divide-2-002",
    skill: "multiply-divide",
    level: 2,
    say: "Omar has 3 bags of marbles. There are 5 in the first bag, 5 in the next, and 2 in the last. He says they are equal groups. Is he right? How do you know?",
    otherWay:
      "One bag has 5 marbles, one has 5, and one has 2. Are those equal groups? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "one only has 2",
        "one bag only has 2",
        "no because one only has 2",
        "no because one has 2",
        "the last bag only has 2",
        "the last one only has 2",
        "the last one has 2",
        "no because the last one only has 2",
        "there's only 2 in the last one",
        "the last bag has less",
        "one bag has less",
        "one has less",
        "they don't all have 5",
        "not all of them have 5",
        "they're not the same",
        "they're not all the same",
        "no they're not the same",
        "no they aren't the same",
        "no they're not equal",
        "2 isn't the same as 5",
        "2 is less than 5",
        "the last one needs 3 more",
      ],
      mustInclude:
        "Says no and why: the bags don't all have the same number, or the last bag has only 2, or fewer than the others.",
      commonMistakes: [
        "yes",
        "yes because there are 3 bags",
        "there are 12 marbles",
        "no because marbles roll",
      ],
    },
    hint: "Equal means the same. Look into each bag, and see if anything is different.",
    answer:
      "No. The first bags have 5 each, and the last bag has just 2. Equal groups all have the same number in them.",
    lesson: {
      open: "Bags can fool you when they are closed. So let's look inside.",
      openAgain:
        "Here is another way. Build a tower for each group, with a block for each thing in it. Now stand the towers side by side. Are they all just as tall?",
      steps: [
        {
          ask: tapAsk("Which of these are equal groups?", [
            "*4 and 4 and 4",
            "4 and 4 and 1",
            "1 and 2 and 3",
          ]),
          hint: "In equal groups, you say the same number every time.",
          answer: "4 and 4 and 4. Every group has the same number in it.",
        },
        {
          ask: {
            say: "A bag has 5 marbles, and another bag has just 2. How many more does the small group need, to be equal?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Start at 2, and count up until you say 5.",
          answer: "3 more. Then both bags have 5, and the groups are equal.",
        },
        {
          ask: tapAsk(
            "6 shells are in 2 cups. There are 4 in the first cup, and 2 in the other. How can you make the groups equal?",
            ["get 2 more cups", "*move 1 shell over", "count them again"]
          ),
          hint: "Which cup has too many? And which cup needs some?",
          answer: "Move 1 shell over. Then both cups have 3.",
        },
      ],
    },
    checks: [
      {
        say: "Rosa puts 8 buttons in 2 cups. There are 4 in the first cup, and 4 in the other. Are those equal groups? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "they both have 4",
            "both have 4",
            "both cups have 4",
            "yes because they both have 4",
            "yes they both have 4",
            "each cup has 4",
            "they have the same",
            "they have the same number",
            "they're the same",
            "yes they're the same",
            "it's the same number",
            "yes it's the same number",
            "4 and 4 are the same",
          ],
          mustInclude:
            "Says yes and why: both cups have the same number, or 4 each.",
          commonMistakes: [
            "no",
            "no because there are only 2 cups",
            "there are 8 buttons",
          ],
        },
      },
      {
        say: "3 dogs get some bones. The first dog gets 2, the next gets 3, and the last gets 2. Are those equal groups? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "one dog got 3",
            "one got 3",
            "the middle one got 3",
            "no because one got 3",
            "one dog has more",
            "one has more",
            "one got more",
            "no because one has more",
            "no because one got more",
            "they don't all have 2",
            "they're not the same",
            "no they're not the same",
            "3 is more than 2",
            "2 isn't the same as 3",
          ],
          mustInclude:
            "Says no and why: the dogs don't all have the same number, or one dog has 3, or more than the others.",
          commonMistakes: [
            "yes",
            "yes because there are 3 dogs",
            "there are 7 bones",
          ],
        },
      },
    ],
    samples: {
      right: [
        "no cause one only has two",
        "they're not the same",
        "no the last bag has less than the other ones",
        "um he's wrong because it goes five five and then just two",
      ],
      wrong: [
        "yes he's right",
        "yes because there's three bags",
        "there are twelve",
      ],
    },
  },
  {
    id: "fractions-1-001",
    skill: "fractions",
    level: 1,
    ...tapAsk(
      "Two friends share a pizza, and they both get the same amount. How much of the pizza does each friend get?",
      ["all of it", "*one half", "one fourth", "none of it"]
    ),
    otherWay:
      "A pizza is cut into 2 equal parts, and you eat just 1 of them. How much of the pizza did you eat?",
    hint: "Cut it right down the middle. What do we call a piece like that?",
    answer:
      "One half. When 2 people share a pizza fairly, each of them gets a half.",
    lesson: {
      open: "Here comes a pizza, and we have to be fair with it. Let's find out what the pieces are called.",
      openAgain:
        "Here is another way. Put your hands together, so that they match. Now pull them apart. Parts that match get a special name, and the name depends on how many parts there are.",
      steps: [
        {
          ask: tapAsk(
            "You cut an apple right down the middle. How many parts are there?",
            ["4", "1", "*2"]
          ),
          hint: "Look at this side of the knife, and then at the other side.",
          answer: "2 parts, and they are the same size.",
        },
        {
          ask: tapPicture(
            "Look for the bar that is half colored. Which bar is it?",
            [
              ["one third", { kind: "fractionBar", parts: 3, shaded: 1 }],
              ["one fourth", { kind: "fractionBar", parts: 4, shaded: 1 }],
              ["*one half", { kind: "fractionBar", parts: 2, shaded: 1 }],
            ]
          ),
          hint: "Is there just as much with color as there is with no color?",
          answer: "It's the bar with 2 equal parts, and 1 of them is colored.",
        },
        {
          ask: tapAsk(
            "Now an apple is cut into 4 equal parts. What do we call 1 of them?",
            ["a half", "*a fourth", "a third"]
          ),
          hint: "It sounds a bit like the number of parts.",
          answer:
            "A fourth. Some people say a quarter. It takes 4 of them to make the whole apple.",
        },
      ],
    },
    prove: tapAsk(
      "Priya folds a towel into 2 equal parts. How much of the towel is each part?",
      ["*one half", "none of it", "all of it", "one fourth"]
    ),
    checks: [
      tapAsk("A dog eats half of his food. How much of it is left?", [
        "none of it",
        "all of it",
        "one fourth",
        "*one half",
      ]),
      tapAsk(
        "4 friends share a pie, and they all get the same amount. How much of the pie does each friend get?",
        ["one half", "*one fourth", "all of it", "none of it"]
      ),
      tapAsk(
        "You eat one half of a sandwich, and then you eat the other half. How much of the sandwich did you eat?",
        ["one half", "one fourth", "*all of it", "none of it"]
      ),
    ],
  },
  {
    id: "fractions-2-001",
    skill: "fractions",
    level: 2,
    say: "You can have half of a pizza, or a fourth of the same pizza. You are very hungry! Which one do you pick, and why?",
    otherWay:
      "Two pizzas are just the same. One is cut into halves, and one is cut into fourths. Which one has the bigger pieces, and why?",
    expected: {
      kind: "open",
      accept: [
        "half because it's bigger",
        "the half because it's bigger",
        "a half because it's bigger",
        "half because it's more",
        "the half because it's more",
        "half because you get more",
        "the half because you get more",
        "half is bigger",
        "a half is bigger",
        "the half is bigger",
        "half is more",
        "a half is more",
        "the half is more",
        "halves are bigger",
        "the halves are bigger",
        "fourths are smaller",
        "a fourth is smaller",
        "because there are only 2 pieces",
        "it's only cut into 2",
      ],
      mustInclude:
        "Picks the half and says why: it is bigger, or more, or that pizza is cut into fewer pieces. Saying that fourths are smaller is fine too.",
      commonMistakes: [
        "a fourth because 4 is more than 2",
        "the fourth is bigger",
        "they're the same",
      ],
    },
    hint: "Think of cutting it. For fourths, you have to cut the pizza more times. What does that do to the pieces?",
    answer:
      "The half! Halves are only 2 pieces, so they are big. Fourths are 4 pieces, so each one is smaller.",
    lesson: {
      open: "Let's cut up some pizza, and see how big the pieces get.",
      openAgain:
        "Here is another way. Break a cracker with a friend. Now take a cracker just like it, and break it for lots of friends. It was the same cracker. What happened to your piece?",
      steps: [
        {
          ask: {
            say: "A pizza is cut into halves. How many pieces is that?",
            expected: { kind: "number", value: 2 },
          },
          hint: "You get a piece, a friend gets a piece, and that's all.",
          answer: "2 pieces, and they are big ones.",
        },
        {
          ask: {
            say: "A pizza just like it is cut into fourths. How many pieces is that?",
            expected: { kind: "number", value: 4 },
          },
          hint: "Cut it into halves first. Then cut each half into 2 pieces.",
          answer:
            "4 pieces. It's the same pizza, so the pieces have to be smaller.",
        },
        {
          ask: tapPicture(
            "These bars are all the same size. Which one has the biggest part colored?",
            [
              ["one third", { kind: "fractionBar", parts: 3, shaded: 1 }],
              ["*one half", { kind: "fractionBar", parts: 2, shaded: 1 }],
              ["one fourth", { kind: "fractionBar", parts: 4, shaded: 1 }],
            ]
          ),
          hint: "Look at how far the color goes.",
          answer:
            "The bar that is cut into halves. When there are fewer parts, each part is bigger.",
        },
      ],
    },
    checks: [
      {
        say: "You have to sweep half of a path, or a fourth of the same path. Which one is less work, and why?",
        expected: {
          kind: "open",
          accept: [
            "a fourth because it's smaller",
            "the fourth because it's smaller",
            "a fourth because it's shorter",
            "the fourth because it's shorter",
            "a fourth because it's less",
            "the fourth because it's less",
            "a fourth is smaller",
            "the fourth is smaller",
            "a fourth is less",
            "the fourth is less",
            "a fourth is shorter",
            "the half is longer",
            "a half is more",
            "half is more",
            "a half is bigger",
            "half is bigger",
          ],
          mustInclude:
            "Picks the fourth and says why: it is smaller, shorter or less, or a half is more.",
          commonMistakes: ["the half", "they're the same", "a fourth is more"],
        },
      },
      {
        say: "One cake is cut into 2 equal pieces. A cake just like it is cut into 4 equal pieces. Which cake has the bigger pieces, and why?",
        expected: {
          kind: "open",
          accept: [
            "the one with 2 because there are less pieces",
            "the first one because there are less pieces",
            "the first one because it has less pieces",
            "it has less pieces",
            "it has fewer pieces",
            "there are less pieces",
            "there are fewer pieces",
            "halves are bigger",
            "a half is bigger",
            "a half is bigger than a fourth",
            "halves are bigger than fourths",
            "it's only cut into 2",
            "because it's only cut into 2",
            "there are only 2",
            "because there are only 2 pieces",
          ],
          mustInclude:
            "Says the cake with 2 pieces and why: there are fewer pieces, or halves are bigger than fourths.",
          commonMistakes: [
            "the one with 4 pieces",
            "4 is more than 2",
            "they're the same",
          ],
        },
      },
    ],
    samples: {
      right: [
        "half cause it's bigger",
        "the half because you get more",
        "I want half because a fourth is just a little piece",
        "um the half one it's it's bigger than the other one",
      ],
      wrong: [
        "a fourth because four is bigger",
        "they are just the same",
        "the fourth",
      ],
    },
  },
  {
    id: "fractions-2-002",
    skill: "fractions",
    level: 2,
    say: "A long sandwich is cut into fourths, and Dev eats the colored piece. How many fourths are left?",
    otherWay:
      "There are 4 equal pieces of a sandwich, and Dev takes just one. How many pieces are still there?",
    picture: { kind: "fractionBar", parts: 4, shaded: 1 },
    expected: { kind: "number", value: 3 },
    sum: "4-1",
    hint: "First think how many fourths a whole sandwich has. Then take away the piece he ate.",
    answer:
      "3 fourths are left. A whole sandwich is 4 fourths, and he ate one of them.",
    lesson: {
      open: "Let's look at how many pieces make a whole sandwich, and then take some away.",
      openAgain:
        "Here is another way. Draw a long bar, and cut it into equal pieces. Put an X on each piece that is gone. Now count the pieces with no X.",
      steps: [
        {
          ask: {
            say: "This sandwich is cut into fourths, and nobody has had any yet. How many fourths are there?",
            picture: { kind: "fractionBar", parts: 4, shaded: 0 },
            expected: { kind: "number", value: 4 },
          },
          hint: "Count all the parts.",
          answer: "4 fourths. That's the whole sandwich.",
        },
        {
          ask: {
            say: "Dev and his mom each eat a fourth of the sandwich. How many fourths are left?",
            picture: { kind: "fractionBar", parts: 4, shaded: 2 },
            expected: { kind: "number", value: 2 },
          },
          hint: "Count the parts with no color.",
          answer: "2 fourths are left. That's half of the sandwich.",
        },
        {
          ask: {
            say: "This sandwich is cut into halves, and somebody ate the colored half. How many halves are left?",
            picture: { kind: "fractionBar", parts: 2, shaded: 1 },
            expected: { kind: "number", value: 1 },
          },
          hint: "Count the parts with no color.",
          answer:
            "1 half is left. The part that is gone and the part that is left make the whole sandwich.",
        },
      ],
    },
    checks: [
      {
        say: "A garden has 4 equal parts, and 3 of them have flowers. How many fourths have no flowers?",
        picture: { kind: "fractionBar", parts: 4, shaded: 3 },
        expected: { kind: "number", value: 1 },
      },
      {
        say: "A wall has 3 equal parts, and the colored part is painted. How many thirds still need paint?",
        picture: { kind: "fractionBar", parts: 3, shaded: 1 },
        expected: { kind: "number", value: 2 },
      },
    ],
    samples: {
      right: [
        "three",
        "3",
        "three fourths",
        "um there's four and he ate one so so three are left",
      ],
      wrong: ["four", "one", "two"],
    },
  },
  {
    id: "word-problems-2-002",
    skill: "word-problems",
    level: 2,
    say: "Make up a little story that goes with 5 and 2 more. Tell me what happens, and how many there are at the end.",
    otherWay:
      "I know the numbers of a story, but I don't have the story. The numbers are 5 and 2 more. Can you make one up?",
    expected: {
      kind: "open",
      accept: [
        "there were 5 dogs and 2 more came",
        "there were 5 dogs and 2 more came and now there are 7",
        "5 birds were in a tree and 2 more came",
        "i had 5 cookies and my mom gave me 2 more",
        "i had 5 cars and i got 2 more",
        "i have 5 apples and i get 2 more and now i have 7",
        "5 kids were playing and 2 more came",
        "there are 5 cats and 2 more come and that makes 7",
        "5 frogs and 2 more frogs is 7 frogs",
      ],
      mustInclude:
        "Tells a story, however short, with 5 of something and then 2 more of it. The 7 is welcome but not needed.",
      commonMistakes: [
        "7",
        "5 and 2 more is 7",
        "5 dogs and 2 ran away",
        "there were 5 dogs",
      ],
    },
    hint: "Pick something you like, maybe dogs or cars. Start with 5 of them. Then what could happen?",
    answer:
      "Here is mine. 5 dogs are in a park, and 2 more dogs come. Now there are 7 dogs.",
    lesson: {
      open: "A number story needs some things, and then something has to happen to them. Let's look at a few.",
      openAgain:
        "Here is another way. Put some blocks on a table, and move them around. Say what you see, as if the blocks were animals or people. That's your story!",
      steps: [
        {
          ask: {
            say: "Here is a story. 3 ducks are on a pond, and 2 more ducks land. How many ducks are there now?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Start at 3, and count on 2 more.",
          answer: "5 ducks. So this story goes with 3 and 2 more.",
        },
        {
          ask: tapAsk(
            "I want a story for 4 and 1 more. 4 cars are in a row. What could happen next?",
            ["1 car drives off", "*1 more car parks", "all the cars stop"]
          ),
          hint: "Does the number have to go up, or down?",
          answer: "1 more car parks. Then there are more cars than before.",
        },
        {
          ask: tapAsk(
            "Now a story for 6 take away 2. 6 birds are on a roof. What could happen next?",
            ["2 more birds land", "2 birds sing a song", "*2 birds fly away"]
          ),
          hint: "Taking away means that there are fewer at the end.",
          answer: "2 birds fly away. Then there are fewer birds on the roof.",
        },
      ],
    },
    checks: [
      {
        say: "Make up a little story that goes with 8 take away 3. What happens?",
        expected: {
          kind: "open",
          accept: [
            "there were 8 dogs and 3 ran away",
            "i had 8 cookies and i ate 3",
            "i had 8 cookies and i ate 3 and now i have 5",
            "8 birds were in a tree and 3 flew away",
            "8 kids were playing and 3 went home",
            "i have 8 cars and i lost 3",
            "8 frogs and 3 hopped away",
          ],
          mustInclude:
            "Tells a story with 8 of something, and then 3 of them go, get eaten, get lost or are given away. The 5 is welcome but not needed.",
          commonMistakes: ["5", "8 dogs and 3 more came", "8 minus 3 is 5"],
        },
      },
      {
        say: "Make up a little story that goes with 4 and 4 more. What happens?",
        expected: {
          kind: "open",
          accept: [
            "there were 4 dogs and 4 more came",
            "i had 4 cookies and i got 4 more",
            "i had 4 cars and my dad gave me 4 more and now i have 8",
            "4 birds were in a tree and 4 more came",
            "4 kids were playing and 4 more came",
            "4 cats and 4 more cats is 8 cats",
          ],
          mustInclude:
            "Tells a story with 4 of something and then 4 more of it. The 8 is welcome but not needed.",
          commonMistakes: ["8", "4 dogs and 4 ran away", "4 and 4 is 8"],
        },
      },
    ],
    samples: {
      right: [
        "there were five dogs and two more dogs came",
        "I had 5 cookies and my grandma gave me 2 more and now I have 7",
        "five cars are in the street and two more come so seven",
        "um five frogs were sitting and and then two more frogs hopped over",
      ],
      wrong: ["seven", "there were five dogs and two ran away", "I like dogs"],
    },
  },
];

export const MORE_GRADE_1_MATH_PAGES: Record<string, Page> = {
  "multiply-divide-1-001": {
    about: "3 plates with 2 pancakes each",
    page: "3 plates with 2 pancakes each is 6 pancakes.",
    doodle: "rows",
  },
  "multiply-divide-2-001": {
    about: "sharing 8 grapes fairly",
    page: "8 grapes shared by 2 people is 4 each.",
    doodle: "rows",
  },
  "multiply-divide-2-002": {
    about: "when groups are equal",
    page: "Equal groups have the same number in every group.",
    doodle: "rows",
  },
  "fractions-1-001": {
    about: "what you get when 2 friends share a pizza",
    page: "Cut a pizza into 2 equal parts, and each is one half.",
    doodle: "pie",
  },
  "fractions-2-001": {
    about: "why a half is more than a fourth",
    page: "A half is bigger than a fourth of the same pizza.",
    doodle: "pie",
  },
  "fractions-2-002": {
    about: "what is left when a fourth is gone",
    page: "A whole sandwich is 4 fourths. Eat one, and 3 are left.",
    doodle: "pie",
  },
  "word-problems-2-002": {
    about: "making up a number story",
    page: "A story for 5 and 2 more ends with 7.",
    doodle: "book",
  },
};

export const MORE_GRADE_1_MATH_MUDDLES: Muddle[] = [
  {
    questionId: "multiply-divide-1-001",
    claim:
      "I have 2 boxes, and there are 4 crayons in each box. I put 2 and 4 together, so I have 6 crayons.",
    isRight: false,
    then: {
      say: "How many crayons do I have?",
      expected: { kind: "number", value: 8 },
    },
    oh: "Oh! 8. I added the boxes, and boxes aren't crayons.",
    look: "2 boxes with 4 crayons each is 8 crayons.",
  },
  {
    questionId: "multiply-divide-2-001",
    claim:
      "My friend and I shared 12 stickers. We took one each, again and again, until they were gone. We got 6 each.",
    isRight: true,
    then: {
      say: "How many stickers did each of us get?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh, good! 6. We got the same.",
    look: "12 stickers shared by 2 friends is 6 each.",
  },
  {
    questionId: "multiply-divide-2-002",
    claim:
      "I have a cup with 5 beans, and a cup with 3 beans. I want equal groups. So I put 1 more bean in the small group, and now they are equal.",
    isRight: false,
    then: {
      say: "How many beans should I have put in the small group?",
      expected: { kind: "number", value: 2 },
    },
    oh: "Oh! 2. With 1 more, I have just 4 in that cup.",
    look: "3 and 2 more is 5, and then both cups have 5.",
  },
  {
    questionId: "fractions-1-001",
    claim:
      "I ate half of my sandwich, and then I ate the other half. I said half two times, so there is still a half left.",
    isRight: false,
    then: {
      say: "How much of my sandwich is left?",
      expected: {
        kind: "phrase",
        accept: [
          "nothing",
          "none",
          "none of it",
          "nothing is left",
          "there's nothing left",
          "there's none left",
          "zero",
          "0",
          "it's all gone",
          "you ate it all",
          "you ate all of it",
        ],
        mustInclude: "Says that nothing is left.",
        commonMistakes: ["a half", "all of it", "a fourth"],
      },
    },
    oh: "Oh! Nothing. That's why I can't find it.",
    look: "2 halves make a whole sandwich.",
  },
  {
    questionId: "fractions-2-001",
    claim:
      "My friend ate half of a pie, and I ate a fourth of a pie just as big. 4 is more than 2, so I ate more pie.",
    isRight: false,
    then: {
      say: "Who ate more pie?",
      expected: {
        kind: "phrase",
        accept: [
          "your friend",
          "the friend",
          "your friend did",
          "your friend ate more",
          "the one who ate half",
          "the one with the half",
          "the half",
        ],
        mustInclude: "Says the friend, or the one who had the half.",
        commonMistakes: ["you", "you did", "it's the same"],
      },
    },
    oh: "Oh! My friend did. I only listened to the number.",
    look: "A half is more than a fourth of the same pie.",
  },
  {
    questionId: "fractions-2-002",
    claim:
      "I cut a cake into 4 equal pieces, and I ate 3 of them. So a fourth of the cake is left.",
    isRight: true,
    then: {
      say: "How much of the cake is left?",
      expected: {
        kind: "phrase",
        accept: [
          "1/4",
          "a fourth",
          "one fourth",
          "a quarter",
          "one quarter",
          "one piece",
          "1 piece",
        ],
        mustInclude: "Says a fourth, a quarter or 1 piece.",
        commonMistakes: ["three fourths", "a half", "none of it"],
      },
    },
    oh: "Oh, good! A fourth. We got the same.",
    look: "When 3 fourths are gone, 1 fourth is left.",
  },
  {
    questionId: "word-problems-2-002",
    claim:
      "I made up a story for 7 take away 2. I had 7 shells, and then a crab gave me 2 more. That's my story.",
    isRight: false,
    then: {
      say: "What should the crab do in my story?",
      expected: {
        kind: "open",
        accept: [
          "take 2",
          "take them",
          "take them away",
          "take 2 away",
          "take 2 shells",
          "take away 2",
          "take away 2 shells",
          "he should take 2",
          "he should take them",
          "he should take 2 shells",
          "take some shells",
          "steal 2",
          "steal 2 shells",
        ],
        mustInclude:
          "Says that the crab should take shells away. How many isn't needed.",
        commonMistakes: ["give you 2 more", "count them", "say thank you"],
      },
    },
    oh: "Oh! The crab should take 2. My story went up, and not down.",
    look: "7 take away 2 needs a story where 2 things go away.",
  },
];
