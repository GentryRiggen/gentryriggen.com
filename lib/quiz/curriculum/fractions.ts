import type { Question } from "../types";
import { tapAsk, tapPicture } from "./choices";

export const FRACTIONS: Question[] = [
  {
    id: "fractions-6-001",
    skill: "fractions",
    level: 6,
    say: "A ship's water tank has 8 equal parts. 3 of the parts are full. What fraction of the tank is empty?",
    otherWay:
      "This tank is split into 8 equal parts, and there is water in 3 of them. What fraction has no water?",
    picture: { kind: "fractionBar", parts: 8, shaded: 3 },
    expected: {
      kind: "phrase",
      accept: [
        "5/8",
        "five eighths",
        "5 eighths",
        "five eights",
        "5 eights",
        "five eighth",
        "five eighths of the tank",
        "five eighths is empty",
        "five out of eight",
        "5 out of 8",
        "five over eight",
      ],
      mustInclude:
        "Says five eighths, in any way, such as five out of eight. Eights for eighths is the transcriber.",
      commonMistakes: ["3/8", "three eighths", "5", "five thirds", "3/5"],
    },
    hint: "The question is about the empty parts, not the full ones. Count those, then say how many parts there are in all.",
    answer:
      "It is five eighths. 5 of the 8 equal parts are empty, so we say 5 eighths.",
    lesson: {
      open: "Fractions are easier once you know what each number is for. The picture is the tank, and the colored parts have water in them.",
      openAgain:
        "Here is another way. A fraction is like a name in two parts. The last part tells you what size the pieces are, like halves or tenths. The first part tells you how many of those pieces you mean. So work out the size first, then count only the pieces you were asked about.",
      steps: [
        {
          ask: {
            say: "Look at the whole tank, full parts and empty parts. How many equal parts is it split into?",
            picture: { kind: "fractionBar", parts: 8, shaded: 3 },
            expected: { kind: "number", value: 8 },
          },
          hint: "Count every part, colored or not.",
          answer: "There are 8 equal parts, so each part is called an eighth.",
        },
        {
          ask: {
            say: "How many of those parts are empty?",
            picture: { kind: "fractionBar", parts: 8, shaded: 3 },
            expected: { kind: "number", value: 5 },
          },
          hint: "Count only the parts with no color.",
          answer: "5 parts are empty.",
        },
        {
          ask: {
            say: "Here is a smaller tank, with 4 equal parts. 1 part is full, so it is one fourth full. What fraction is empty?",
            picture: { kind: "fractionBar", parts: 4, shaded: 1 },
            expected: {
              kind: "phrase",
              accept: [
                "3/4",
                "three fourths",
                "3 fourths",
                "three fourth",
                "three quarters",
                "3 quarters",
                "three out of four",
                "3 out of 4",
                "three over four",
              ],
              mustInclude: "Says three fourths or three quarters, in any way.",
              commonMistakes: ["1/4", "one fourth", "3", "one third"],
            },
          },
          hint: "Count the empty parts. Then say that number, and the word fourths after it.",
          answer:
            "It is three fourths. 3 parts are empty, and each part is a fourth.",
        },
      ],
    },
    checks: [
      {
        say: "A bridge has 6 equal parts. The crew has painted 1 part. What fraction of the bridge still needs paint?",
        picture: { kind: "fractionBar", parts: 6, shaded: 1 },
        expected: {
          kind: "phrase",
          accept: [
            "5/6",
            "five sixths",
            "5 sixths",
            "five sixth",
            "five out of six",
            "5 out of 6",
            "five over six",
          ],
          mustInclude: "Says five sixths, in any way.",
          commonMistakes: ["1/6", "one sixth", "5", "1/5"],
        },
      },
      {
        say: "A flag has 3 equal stripes. 1 stripe is red. What fraction of the flag is not red?",
        picture: { kind: "fractionBar", parts: 3, shaded: 1 },
        expected: {
          kind: "phrase",
          accept: [
            "2/3",
            "two thirds",
            "2 thirds",
            "two third",
            "two out of three",
            "2 out of 3",
            "two over three",
          ],
          mustInclude: "Says two thirds, in any way.",
          commonMistakes: ["1/3", "one third", "2", "one half"],
        },
      },
    ],
    samples: {
      right: [
        "five eighths",
        "5/8",
        "five out of eight",
        "three are full so um that's one two three four five empty so five eighths",
      ],
      wrong: ["three eighths", "five", "five thirds"],
    },
  },
  {
    id: "fractions-5-001",
    skill: "fractions",
    level: 5,
    ...tapAsk(
      "Four pizzas are the same size. You can have one eighth of the first, one third of the next, one fourth of the next or one sixth of the last. Which is the most pizza?",
      ["one eighth", "*one third", "one fourth", "one sixth"]
    ),
    otherWay:
      "The pizzas are all the same size. Which slice is the biggest, one eighth, one third, one fourth or one sixth?",
    hint: "Picture cutting each pizza. Do more cuts make bigger slices or smaller ones?",
    answer:
      "One third is the most. That pizza was cut into the fewest equal slices, so each slice is bigger.",
    lesson: {
      open: "Fractions play a trick on lots of people, because a big number on the bottom sounds like a big piece. Let's look at some pieces and see.",
      openAgain:
        "Here is another way. Think of sharing one sandwich. Share it with one friend and you get a big piece. Share it with nine friends and you get a tiny one. The bottom number says how many pieces were cut. The top number says how many of them you get.",
      steps: [
        {
          ask: tapPicture(
            "Each bar has some parts colored. Which bar shows one fourth?",
            [
              ["one fifth", { kind: "fractionBar", parts: 5, shaded: 1 }],
              ["*one fourth", { kind: "fractionBar", parts: 4, shaded: 1 }],
              ["three fourths", { kind: "fractionBar", parts: 4, shaded: 3 }],
            ]
          ),
          hint: "Count all the parts first, colored or not. The word fourth tells you how many there should be.",
          answer: "One fourth means 1 part out of 4 equal parts.",
        },
        {
          ask: tapAsk(
            "You cut one pizza into 3 equal slices, and the same size pizza into 8. Which pizza has the bigger slices?",
            [
              "the one with 8 slices",
              "they are the same",
              "*the one with 3 slices",
            ]
          ),
          hint: "Think of sharing with 2 friends, and then with 7 friends.",
          answer:
            "The one with 3 slices. When fewer people share, everyone gets more.",
        },
        {
          ask: tapAsk(
            "Now you cut a pizza into more and more equal slices. What happens to each slice?",
            ["*It gets smaller.", "It gets bigger.", "It stays the same."]
          ),
          hint: "The whole pizza never grows. Think about what is left for each slice.",
          answer: "It gets smaller, because the same pizza is split more ways.",
        },
      ],
    },
    prove: tapAsk(
      "Four ropes are the same length. A sailor cuts off one half of the first, one third of the next, one sixth of the next and one fourth of the last. Which cut-off piece is the shortest?",
      ["one half", "one third", "*one sixth", "one fourth"]
    ),
    checks: [
      tapAsk(
        "Some chocolate bars are all the same size. Which would give you the most chocolate, one fifth of a bar, one eighth, one tenth or one fourth?",
        ["one fifth", "one eighth", "one tenth", "*one fourth"]
      ),
      tapAsk(
        "Four bugs walk along the same branch. Which is the shortest walk, three fourths of the branch, three sixths, three eighths or three fifths?",
        ["three fourths", "three sixths", "*three eighths", "three fifths"]
      ),
      tapAsk(
        "Four rockets have fuel tanks of the same size. Which has the most fuel, one that is two thirds full, two fifths full, two sixths full or two eighths full?",
        ["*two thirds", "two fifths", "two sixths", "two eighths"]
      ),
    ],
  },
];
