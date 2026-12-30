import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

export const GRADE_3_MEASURES: Question[] = [
  {
    id: "word-problems-5-003",
    skill: "word-problems",
    level: 5,
    say: "A puzzle book costs 6 dollars. Zora buys 3 of them, and she pays with 20 dollars. How many dollars does she get back?",
    otherWay:
      "3 books cost 6 dollars each. How much is left of 20 dollars when you have paid for them?",
    expected: { kind: "number", value: 2 },
    sum: "20-3*6",
    hint: "Find out what all the books cost first.",
    answer: "2 dollars. The books cost 18 dollars, and 20 take away 18 is 2.",
    lesson: {
      open: "First she buys, and then she gets some money back. Let's take them one at a time.",
      openAgain:
        "Here is another way. Draw a long bar for the 20 dollars. Mark off the price of each book. What isn't marked is what she gets back.",
      steps: [
        {
          ask: {
            say: "What do 3 books cost, at 6 dollars each?",
            expected: { kind: "number", value: 18 },
          },
          hint: "What is 6 and 6 and 6?",
          answer: "18 dollars. 3 times 6 is 18.",
        },
        {
          ask: {
            say: "What if she buys just 2 of the books, and pays with 20 dollars? How many dollars does she get back?",
            expected: { kind: "number", value: 8 },
          },
          hint: "2 books cost 12 dollars.",
          answer: "8 dollars. 20 take away 12 is 8.",
        },
        {
          ask: {
            say: "What if she wants 5 of the books? How many more dollars does she need, on top of her 20?",
            expected: { kind: "number", value: 10 },
          },
          hint: "5 books cost 30 dollars.",
          answer: "10 dollars. She has 20, and she needs 30.",
        },
      ],
    },
    checks: [
      {
        say: "A pen costs 3 dollars. Nell buys 4 of them, and she pays with 20 dollars. How many dollars does she get back?",
        expected: { kind: "number", value: 8 },
      },
      {
        say: "A kite costs 7 dollars. Rosa buys 2 of them, and she pays with 20 dollars. How many dollars does she get back?",
        expected: { kind: "number", value: 6 },
      },
    ],
    samples: {
      right: [
        "two",
        "2",
        "2 dollars",
        "three sixes is eighteen so um she gets two dollars",
      ],
      wrong: ["fourteen", "eighteen", "eleven"],
    },
  },
  {
    id: "word-problems-5-004",
    skill: "word-problems",
    level: 5,
    ...tapAsk(
      "Hugo packs 4 bags, with 6 apples in each. Then he gives 3 apples away. You want to know how many apples he has left. What do you work out first?",
      ["4 and 6", "*4 times 6", "6 and 3", "4 times 3"]
    ),
    otherWay:
      "4 bags have 6 apples in each, and then 3 of all those apples are gone. Where do you start, to find out how many are left?",
    hint: "How many apples did he have, before he gave any away?",
    answer: "4 times 6. That's all of his apples. Then you can take 3 away.",
    lesson: {
      open: "Some stories need two steps. Let's find the thing you have to know first.",
      openAgain:
        "Here is another way. Start at the end, and ask what you need. To know how many are left, you have to know how many there were. Does the story tell you that? If it doesn't, that's what you work out first.",
      steps: [
        {
          ask: tapAsk(
            "Think of Hugo's story again. He packs 4 bags, with 6 apples in each, and then he gives 3 apples away. Which of these does the story not tell you?",
            [
              "how many bags he packs",
              "*how many apples he has in all",
              "how many apples he gives away",
            ]
          ),
          hint: "Which one do you have to work out by yourself?",
          answer:
            "It doesn't say how many apples he has in all. So that comes first.",
        },
        {
          ask: tapAsk(
            "What do you work out, to find all the apples in 4 bags of 6?",
            ["4 and 6", "6 take away 4", "*4 times 6"]
          ),
          hint: "Every group has the same number in it.",
          answer: "4 times 6. They are equal groups.",
        },
        {
          ask: tapAsk(
            "4 times 6 is 24. Now you know how many apples he had. What do you work out next?",
            ["24 and 3", "*24 take away 3", "24 times 3"]
          ),
          hint: "What did he do with 3 of the apples?",
          answer: "24 take away 3. That's the last step, and it makes 21.",
        },
      ],
    },
    prove: tapAsk(
      "Anya has 30 beads. She gives 6 away, and she puts the others in 3 equal piles. You want to know how many are in a pile. What do you work out first?",
      ["30 divided by 6", "6 times 3", "*30 take away 6", "6 and 3"]
    ),
    checks: [
      tapAsk(
        "A room has 5 rows of 4 chairs, and 2 more chairs come in. You want to know how many there are now. What do you work out first?",
        ["*5 times 4", "4 and 2", "5 and 4", "5 times 2"]
      ),
      tapAsk(
        "Wren reads 12 pages today and 8 pages tomorrow. Her book has 50 pages. You want to know how many are left after that. What could you work out first?",
        ["12 take away 8", "50 and 12", "12 times 8", "*12 and 8"]
      ),
      tapAsk(
        "3 kids share 18 crackers evenly, and one of them is Omar. Then he eats 2 of his. You want to know how many he has left. What do you work out first?",
        ["18 take away 2", "18 times 3", "*18 divided by 3", "3 and 2"]
      ),
    ],
  },
  {
    id: "word-problems-6-002",
    skill: "word-problems",
    level: 6,
    say: "A store has 4 boxes, with 198 nails in each box. Idris says that's about 800 nails. Is that a good guess? How do you know?",
    otherWay:
      "Is about 800 a good guess for 4 times 198? How can you tell, without working it all out?",
    expected: {
      kind: "open",
      accept: [
        "198 is almost 200",
        "198 is about 200",
        "198 is close to 200",
        "because 198 is almost 200",
        "because 198 is close to 200",
        "yes because 198 is almost 200",
        "yes because 198 is close to 200",
        "it's almost 200",
        "4 times 200",
        "4 times 200 is 800",
        "because 4 times 200 is 800",
        "yes because 4 times 200 is 800",
        "it's almost 4 times 200",
        "200 and 200 and 200 and 200 is 800",
        "it's 792",
        "792",
        "it's only 8 less",
        "198 rounds to 200",
      ],
      mustInclude:
        "Says yes and why: 198 is almost 200, or 4 times 200 is 800. Working out 792 is fine too.",
      commonMistakes: [
        "no",
        "no it's about 400",
        "no it's too much",
        "yes because it's a big number",
      ],
    },
    hint: "Is there an easy number that is very close to 198?",
    answer:
      "Yes. 198 is almost 200, and 4 times 200 is 800. So it's just a little bit less than 800.",
    lesson: {
      open: "A good guess starts with a number that's easy to work with. Let's find one.",
      openAgain:
        "Here is another way. Think of a price like 1 dollar and 98 cents. You would just say it's about 2 dollars. You can do that with any number that is close to an easy one.",
      steps: [
        {
          ask: tapAsk("Which hundred is 198 closest to?", [
            "100",
            "*200",
            "300",
          ]),
          hint: "How far is it to the next hundred?",
          answer: "200. It's only 2 away.",
        },
        {
          ask: {
            say: "What is 3 times 200?",
            expected: { kind: "number", value: 600 },
          },
          hint: "Think of 3 times 2 hundreds.",
          answer: "600. That's 6 hundreds.",
        },
        {
          ask: tapAsk("So what do 3 boxes of 198 nails come to?", [
            "*a little less than 600",
            "a little more than 600",
            "a lot more than 600",
          ]),
          hint: "Is 198 more than 200, or less?",
          answer:
            "A little less than 600. We made each number a tiny bit too big.",
        },
      ],
    },
    checks: [
      {
        say: "3 boxes have 102 pens in each. Omar says that's about 600 pens. Is that a good guess? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "it's about 300",
            "it's 300",
            "no it's about 300",
            "no it's 300",
            "it should be 300",
            "it should be about 300",
            "102 is about 100",
            "102 is almost 100",
            "102 is close to 100",
            "because 102 is close to 100",
            "no because 102 is about 100",
            "3 times 100 is 300",
            "no because 3 times 100 is 300",
            "because 3 times 100 is 300",
            "100 and 100 and 100 is 300",
            "it's 306",
            "306",
            "that would be 6 boxes",
          ],
          mustInclude:
            "Says no and why: 102 is about 100, or it should be about 300. Working out 306 is fine too.",
          commonMistakes: [
            "yes",
            "yes it's a good guess",
            "no it's more",
            "no it's about 900",
          ],
        },
      },
      {
        say: "Lena had 605 beads, and she used 198 of them. She says that about 400 are left. Is that a good guess? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "600 take away 200 is 400",
            "600 minus 200 is 400",
            "because 600 take away 200 is 400",
            "yes because 600 take away 200 is 400",
            "605 is about 600",
            "605 is close to 600",
            "605 is almost 600",
            "198 is almost 200",
            "198 is about 200",
            "198 is close to 200",
            "yes because 198 is almost 200",
            "yes because 198 is close to 200",
            "she used almost 200",
            "she used about 200",
            "it's 407",
            "407",
          ],
          mustInclude:
            "Says yes and why: 605 is about 600 and 198 is about 200, and 600 take away 200 is 400. Working out 407 is fine too.",
          commonMistakes: ["no", "no it's about 800", "no it's about 500"],
        },
      },
    ],
    samples: {
      right: [
        "yes cause it's almost two hundred in each box",
        "four two hundreds is eight hundred",
        "yes um one ninety eight is nearly two hundred",
        "it's a good guess because four times two hundred is eight hundred",
      ],
      wrong: ["no that's too much", "it's about four hundred", "I like nails"],
    },
  },
  {
    id: "word-problems-6-003",
    skill: "word-problems",
    level: 6,
    say: "Priya picks 17 red apples and 13 green ones. She puts them all into 5 bags, with the same number in each bag. How many apples are in a bag?",
    otherWay:
      "17 apples and 13 apples go into 5 equal bags. How many go in each bag?",
    expected: { kind: "number", value: 6 },
    sum: "(17+13)/5",
    hint: "Before she can share them out, she has to know how many there are.",
    answer: "6 apples. 17 and 13 make 30, and 30 divided by 5 is 6.",
    lesson: {
      open: "This story has two parts. First things come together, and then they get split up.",
      openAgain:
        "Here is another way. Pour all the apples into one big basket in your head. How many are in there? Now deal them out, one for each bag, until the basket is empty.",
      steps: [
        {
          ask: {
            say: "How many apples does Priya pick, red and green together?",
            expected: { kind: "number", value: 30 },
          },
          hint: "7 and 3 make 10.",
          answer: "30. 17 and 13 make 30.",
        },
        {
          ask: {
            say: "What if she puts the 30 apples into 3 equal bags? How many are in a bag then?",
            expected: { kind: "number", value: 10 },
          },
          hint: "3 times what number is 30?",
          answer: "10. 3 times 10 is 30.",
        },
        {
          ask: {
            say: "What if she eats 2 of her 30 apples first, and then fills 4 equal bags? How many are in a bag then?",
            expected: { kind: "number", value: 7 },
          },
          hint: "Find out how many apples are left first.",
          answer: "7. 28 apples are left, and 4 times 7 is 28.",
        },
      ],
    },
    checks: [
      {
        say: "Idris has 25 shells from May and 11 shells from June. He puts them on 4 shelves, with the same number on each. How many shells are on a shelf?",
        expected: { kind: "number", value: 9 },
      },
      {
        say: "Anya bakes 26 rolls, and 5 of them burn. She puts the good ones into 3 equal bags. How many rolls are in a bag?",
        expected: { kind: "number", value: 7 },
      },
    ],
    samples: {
      right: ["six", "6", "6 apples", "thirty in five bags is um six in each"],
      wrong: ["thirty", "thirty five", "eight"],
    },
  },
  {
    id: "word-problems-6-004",
    skill: "word-problems",
    level: 6,
    say: "A grown-up pays 8 dollars for a boat ride, and a kid pays 5 dollars. Hugo says that 2 grown-ups and 3 kids pay 13 dollars. What did he get wrong?",
    otherWay:
      "Tickets are 8 dollars for a grown-up and 5 dollars for a kid. Why is 13 dollars not enough for 2 grown-ups and 3 kids?",
    expected: {
      kind: "open",
      accept: [
        "it's 31",
        "it's 31 dollars",
        "it should be 31",
        "it should be 31 dollars",
        "31",
        "31 dollars",
        "he only counted one grown-up",
        "he only counted one kid",
        "he only counted one of each",
        "he only paid for one of each",
        "he only paid for 2 people",
        "he only paid for two people",
        "that's only for one grown-up and one kid",
        "that's only for 1 grown-up and 1 kid",
        "that's just one grown-up and one kid",
        "that's only one of each",
        "that's just one of each",
        "he only added 8 and 5",
        "he just added 8 and 5",
        "he added 8 and 5",
        "there are 5 people",
        "there are more people",
        "he forgot the other people",
        "he has to do 2 times 8",
        "he has to do 2 times 8 and 3 times 5",
      ],
      mustInclude:
        "Says that he only paid for one grown-up and one kid, that he has to count every person, or that it is 31 dollars.",
      commonMistakes: ["it's 18", "he's right", "it's 26", "it's 65"],
    },
    hint: "Where does the 13 come from? How many people does that pay for?",
    answer:
      "13 dollars is for just one grown-up and one kid. 2 grown-ups pay 16 dollars, and 3 kids pay 15 dollars. That's 31 dollars.",
    lesson: {
      open: "Let's put everybody in line, and pay for them all.",
      openAgain:
        "Here is another way. Draw a little person for everybody who wants a ride. Write a price on each one. Now add up all the prices, and don't leave anybody out.",
      steps: [
        {
          ask: {
            say: "A grown-up pays 8 dollars. What do 2 grown-ups pay?",
            expected: { kind: "number", value: 16 },
          },
          hint: "What is 8 and 8?",
          answer: "16 dollars. That's just the grown-ups.",
        },
        {
          ask: {
            say: "A kid pays 5 dollars. What do 3 kids pay?",
            expected: { kind: "number", value: 15 },
          },
          hint: "Count by fives, once for each kid.",
          answer: "15 dollars. Now you have both parts.",
        },
        {
          ask: {
            say: "What do 1 grown-up and 2 kids pay together?",
            expected: { kind: "number", value: 18 },
          },
          hint: "The kids pay 10 dollars. Now add the grown-up.",
          answer: "18 dollars. 8 and 5 and 5 is 18.",
        },
      ],
    },
    checks: [
      {
        say: "A pen costs 2 dollars, and a book costs 6 dollars. Rosa says that 4 pens and 1 book cost 8 dollars. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 14",
            "it's 14 dollars",
            "it should be 14",
            "it should be 14 dollars",
            "14",
            "14 dollars",
            "she only counted one pen",
            "she only counted 1 pen",
            "she only paid for one pen",
            "she only paid for 1 pen",
            "that's only one pen",
            "that's just one pen",
            "that's only one pen and one book",
            "she only added 2 and 6",
            "she just added 2 and 6",
            "she added 2 and 6",
            "she forgot the other pens",
            "she forgot 3 pens",
            "the pens cost 8",
            "the pens are 8",
            "the pens are already 8",
            "she forgot the book",
            "that's just the pens",
            "that's only the pens",
          ],
          mustInclude:
            "Says that she left something out, such as 3 of the pens or the book, or that it is 14 dollars.",
          commonMistakes: ["it's 12", "she's right", "it's 32", "it's 26"],
        },
      },
      {
        say: "A chair has 4 legs, and a stool has 3 legs. Dev says that 5 chairs and 2 stools have 7 legs. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 26",
            "it's 26 legs",
            "it should be 26",
            "26",
            "26 legs",
            "he only counted one chair",
            "he only counted one of each",
            "he only counted one chair and one stool",
            "that's only one chair and one stool",
            "that's just one of each",
            "that's only one of each",
            "he only added 4 and 3",
            "he just added 4 and 3",
            "he added 4 and 3",
            "he added 5 and 2",
            "he only added 5 and 2",
            "he counted the chairs and stools",
            "he counted the chairs and not the legs",
            "there are more chairs",
            "he forgot the other chairs",
            "the chairs have 20 legs",
            "the chairs have 20",
          ],
          mustInclude:
            "Says that he only counted one chair and one stool, that he counted chairs and stools and not legs, or that it is 26 legs.",
          commonMistakes: ["it's 20", "he's right", "it's 14", "it's 49"],
        },
      },
    ],
    samples: {
      right: [
        "he just paid for one grown-up and one kid",
        "it's thirty one dollars",
        "there's five people um he only did two",
        "he has to do eight two times and five three times",
      ],
      wrong: ["he's right", "it should be eighteen", "boats are fun"],
    },
  },
  {
    id: "time-money-5-003",
    skill: "time-money",
    level: 5,
    say: "Zora gets on the bus at 4:50, and she gets off at 5:15. How many minutes is she on the bus?",
    otherWay: "How many minutes is it from 4:50 to 5:15?",
    expected: { kind: "number", value: 25 },
    sum: "10+15",
    hint: "Stop for a rest at 5 o'clock.",
    answer: "25 minutes. It's 10 minutes to 5 o'clock, and then 15 more.",
    lesson: {
      open: "This bus ride goes past the hour. So let's cut it in two at the hour.",
      openAgain:
        "Here is another way. Draw a line, and put the two times at the ends. Make one jump to the next full hour. Then make another jump to the end. Then add up your jumps.",
      steps: [
        {
          ask: {
            say: "How many minutes is it from 4:50 to 5 o'clock?",
            expected: { kind: "number", value: 10 },
          },
          hint: "An hour has 60 minutes, and 50 are gone.",
          answer: "10 minutes. That's the first jump.",
        },
        {
          ask: {
            say: "Now it's 5 o'clock, and the long hand is at the 12. How many minutes is it until it gets to the 3?",
            expected: { kind: "number", value: 15 },
          },
          hint: "Count by fives, once for each number.",
          answer: "15 minutes, and then it's 5:15. That's the last jump.",
        },
        {
          ask: {
            say: "Here is a new one. How many minutes is it from 7:55 to 8:10?",
            expected: { kind: "number", value: 15 },
          },
          hint: "First jump to 8 o'clock.",
          answer: "15 minutes. 5 minutes, and then 10 more.",
        },
      ],
    },
    checks: [
      {
        say: "Omar starts to read at 2:45, and he stops at 3:20. How many minutes does he read?",
        expected: { kind: "number", value: 35 },
      },
      {
        say: "How many minutes is it from 8:50 to 9:20?",
        expected: { kind: "number", value: 30 },
      },
    ],
    samples: {
      right: [
        "twenty five",
        "25",
        "25 minutes",
        "ten and then fifteen so um twenty five",
      ],
      wrong: ["thirty five", "sixty five", "fifteen"],
    },
  },
  {
    id: "time-money-5-004",
    skill: "time-money",
    level: 5,
    ...tapAsk(
      "A movie starts at 6:15, and it's 1 hour and 30 minutes long. What time is it over?",
      ["7:15", "7:30", "*7:45", "8:15"]
    ),
    otherWay: "What time is it 1 hour and 30 minutes after 6:15?",
    hint: "Go on by the hour first. Then add the minutes.",
    answer: "7:45. An hour after 6:15 it's 7:15, and 30 minutes more is 7:45.",
    lesson: {
      open: "Hours are easy, because the minutes don't change. So let's do the hour first.",
      openAgain:
        "Here is another way. Draw a line, and write the start time at one end. Make a big jump for the hour, and write down where you land. Then make a small jump for the minutes.",
      steps: [
        {
          ask: tapAsk("It's 6:15. What time will it be in just 1 hour?", [
            "6:16",
            "*7:15",
            "8:15",
          ]),
          hint: "The hour goes up, and the minutes stay the same.",
          answer: "7:15. Only the hour changes.",
        },
        {
          ask: tapAsk("It's 9:10. What time will it be in 30 minutes?", [
            "9:30",
            "10:10",
            "*9:40",
          ]),
          hint: "Add the 30 to the minutes.",
          answer: "9:40. 10 minutes and 30 minutes is 40 minutes.",
        },
        {
          ask: tapAsk(
            "It's 1:05. What time will it be in 1 hour and 30 minutes?",
            ["*2:35", "2:05", "1:35"]
          ),
          hint: "Do the hour first. Then add the 30 minutes.",
          answer: "2:35. First it's 2:05, and then it's 30 minutes more.",
        },
      ],
    },
    prove: tapAsk(
      "A game starts at 2:10, and it's 1 hour and 20 minutes long. What time is it over?",
      ["2:30", "*3:30", "3:10", "3:20"]
    ),
    checks: [
      tapAsk(
        "A train leaves at 9:05, and the ride is 2 hours and 10 minutes long. What time does it get there?",
        ["*11:15", "11:05", "9:15", "10:15"]
      ),
      tapAsk(
        "A cake goes in the oven at 3:40, and it takes 1 hour and 5 minutes. What time is it done?",
        ["4:40", "3:45", "5:45", "*4:45"]
      ),
      tapAsk(
        "A walk starts at 10:15, and it's 1 hour and 15 minutes long. What time is it over?",
        ["11:15", "10:30", "*11:30", "12:15"]
      ),
    ],
  },
  {
    id: "time-money-6-002",
    skill: "time-money",
    level: 6,
    say: "A juice costs 1 dollar and 50 cents. Idris buys 4 of them. How many dollars does he pay?",
    otherWay:
      "What do 4 juices cost, at 1 dollar and 50 cents each? Tell me how many dollars.",
    expected: { kind: "number", value: 6 },
    sum: "4*150/100",
    hint: "What do 2 juices cost? 50 cents and 50 cents make a full dollar.",
    answer: "6 dollars. 2 juices cost 3 dollars, so 4 juices cost 6 dollars.",
    lesson: {
      open: "50 cents is half of a dollar, so two of them fit together. Let's use that.",
      openAgain:
        "Here is another way. Pull each price apart, into dollars and cents. Add up all the dollars. Then add up all the cents, and trade them for dollars. Put the two together.",
      steps: [
        {
          ask: {
            say: "What do 2 juices cost, at 1 dollar and 50 cents each? Tell me how many dollars.",
            expected: { kind: "number", value: 3 },
          },
          hint: "The two halves of a dollar go together.",
          answer:
            "3 dollars. 1 and 1 is 2, and the 50 cents and 50 cents make 1 more.",
        },
        {
          ask: {
            say: "How many dollars is 4 times 50 cents?",
            expected: { kind: "number", value: 2 },
          },
          hint: "50 cents and 50 cents make 1 dollar. Now do that again for the rest.",
          answer:
            "2 dollars. 50 cents and 50 cents is 1 dollar, and you have that two times.",
        },
        {
          ask: {
            say: "A pen costs 2 dollars and 50 cents. How many dollars do 2 pens cost?",
            expected: { kind: "number", value: 5 },
          },
          hint: "Add the full dollars. Then put the two halves together.",
          answer: "5 dollars. 2 and 2 is 4, and the two halves make 1 more.",
        },
      ],
    },
    checks: [
      {
        say: "A ride costs 50 cents. Omar goes on 6 rides. How many dollars does he pay?",
        expected: { kind: "number", value: 3 },
      },
      {
        say: "A hat costs 4 dollars and 50 cents. Hugo buys 2 of them. How many dollars does he pay?",
        expected: { kind: "number", value: 9 },
      },
    ],
    samples: {
      right: [
        "six",
        "6",
        "6 dollars",
        "two of them is three dollars um so four is six",
      ],
      wrong: ["four", "five", "eight"],
    },
  },
  {
    id: "time-money-6-003",
    skill: "time-money",
    level: 6,
    say: "Ines has a swim class from 9:45 to 10:10. She says that's 35 minutes, because 45 take away 10 is 35. What did she get wrong?",
    otherWay:
      "Somebody says that it's 35 minutes from 9:45 to 10:10. How do you know that it isn't?",
    expected: {
      kind: "open",
      accept: [
        "it's 25",
        "it's 25 minutes",
        "it should be 25",
        "it should be 25 minutes",
        "25",
        "25 minutes",
        "it's 15 and 10",
        "it's 15 minutes and 10 minutes",
        "it's 15 minutes and then 10 more",
        "it's 15 minutes to 10 o'clock and then 10 more",
        "it's 15 to 10 o'clock and then 10 more",
        "you have to go to 10 o'clock first",
        "she has to go to 10 o'clock first",
        "you have to stop at 10 o'clock",
        "you have to count up",
        "she has to count up",
        "she should count up",
        "it's a new hour",
        "the hour changed",
        "it's not the same hour",
        "they're not in the same hour",
        "you can't take them away",
        "you can't take away like that",
      ],
      mustInclude:
        "Says that it is 25 minutes, that you have to go up to 10 o'clock first and then on, or that the two times aren't in the same hour.",
      commonMistakes: ["it's 55", "she's right", "it's 45", "it's 1 hour"],
    },
    hint: "How long is it until 10 o'clock? And how long is it after that?",
    answer:
      "It's 25 minutes. It's 15 minutes from 9:45 to 10 o'clock, and then 10 more. You can't just take the minutes away, because a new hour starts.",
    lesson: {
      open: "Taking away works fine inside of one hour. Let's see what happens when a new hour starts.",
      openAgain:
        "Here is another way. Put your finger on a clock, where the long hand starts. Go around by fives until you get to the end time. You have to go past the 12, right at the top.",
      steps: [
        {
          ask: {
            say: "How many minutes is it from 9:10 to 9:45?",
            expected: { kind: "number", value: 35 },
          },
          hint: "Both times are in the same hour, so you can take away.",
          answer: "35 minutes. That works, because it's the same hour.",
        },
        {
          ask: {
            say: "How many minutes is it from 9:45 to 10 o'clock?",
            expected: { kind: "number", value: 15 },
          },
          hint: "Start at 45, and count up until you have 60.",
          answer:
            "15 minutes. Then a new hour starts, and the minutes go back to zero.",
        },
        {
          ask: {
            say: "The long hand is at the 12. How many minutes is it until it gets to the 2?",
            expected: { kind: "number", value: 10 },
          },
          hint: "Count by fives, once for each number.",
          answer:
            "10 minutes, and then it's 10:10. So there are two parts, and you can add them.",
        },
      ],
    },
    checks: [
      {
        say: "Omar waits from 2:55 to 3:05. He says that's 50 minutes, because 55 take away 5 is 50. What did he get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 10",
            "it's 10 minutes",
            "it's only 10 minutes",
            "it should be 10",
            "it should be 10 minutes",
            "10",
            "10 minutes",
            "it's 5 and 5",
            "it's 5 minutes and 5 minutes",
            "it's 5 minutes and then 5 more",
            "it's 5 minutes to 3 o'clock and then 5 more",
            "you have to go to 3 o'clock first",
            "he has to go to 3 o'clock first",
            "you have to count up",
            "he has to count up",
            "he should count up",
            "it's a new hour",
            "the hour changed",
            "it's not the same hour",
            "they're not in the same hour",
            "you can't take them away",
            "you can't take away like that",
          ],
          mustInclude:
            "Says that it is 10 minutes, that you have to go up to 3 o'clock first and then on, or that the two times aren't in the same hour.",
          commonMistakes: ["it's 60", "he's right", "it's 5", "it's 1 hour"],
        },
      },
      {
        say: "A show starts at 5:30, and it's 45 minutes long. Nell adds 30 and 45, and she says it's over at 5:75. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "it's 6:15",
            "it's over at 6:15",
            "it should be 6:15",
            "6:15",
            "six fifteen",
            "there are only 60 minutes in an hour",
            "an hour only has 60 minutes",
            "an hour has 60 minutes",
            "there's only 60 minutes in an hour",
            "it only goes to 60",
            "it only goes up to 60",
            "clocks only go to 60",
            "it only goes to 59",
            "it only goes up to 59",
            "clocks only go to 59",
            "there is no 5:75",
            "there's no 5:75",
            "75 is more than 60",
            "75 is more than an hour",
            "75 minutes is more than an hour",
            "it's past 6 o'clock",
            "it's after 6 o'clock",
            "it's a new hour",
          ],
          mustInclude:
            "Says that it is 6:15, or that an hour has only 60 minutes, so a new hour starts.",
          commonMistakes: [
            "it's 5:15",
            "she's right",
            "it's 6:75",
            "it's 6 o'clock",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it's twenty five minutes",
        "she has to go up to ten o'clock and then ten more",
        "it's fifteen and then um ten so twenty five",
        "it's a new hour so you can't do that",
      ],
      wrong: ["she's right", "it's fifty five", "swimming is fun"],
    },
  },
  {
    id: "time-money-6-004",
    skill: "time-money",
    level: 6,
    say: "One store sells 3 pens for 1 dollar. The other store sells 5 of the same pens for 2 dollars. Which store gives you more for your money? How do you know?",
    otherWay:
      "Would you buy 3 pens for 1 dollar, or 5 pens for 2 dollars? The pens are all the same. Tell me why.",
    expected: {
      kind: "open",
      accept: [
        "you get 6 for 2 dollars",
        "you get 6 pens for 2 dollars",
        "6 pens for 2 dollars",
        "you can get 6 for 2 dollars",
        "you can get 6 pens for 2 dollars",
        "because you get 6 for 2 dollars",
        "the first one because you get 6 for 2 dollars",
        "the first store because you get 6 for 2 dollars",
        "the first store because you get 6 pens for 2 dollars",
        "the first store because 6 is more than 5",
        "6 is more than 5",
        "because 6 is more than 5",
        "3 and 3 is 6",
        "with 2 dollars you get 6",
        "for 2 dollars you get 6",
        "the other one should have 6",
        "you only get 5",
        "because you only get 5 there",
      ],
      mustInclude:
        "Says the store with 3 pens for 1 dollar and why: for 2 dollars you would get 6 pens there, and that is more than 5.",
      commonMistakes: [
        "5 pens because it's more",
        "the other store because 5 is more than 3",
        "they're the same",
        "1 dollar is less than 2 dollars",
      ],
    },
    hint: "Take 2 dollars to both stores. How many pens do you get in each?",
    answer:
      "The store with 3 pens for 1 dollar. With 2 dollars you get 6 pens there, and only 5 at the other store.",
    lesson: {
      open: "It's hard to compare when you pay different amounts. So let's bring the same money to both stores.",
      openAgain:
        "Here is another way. Put two bills on the table, and draw what each one buys at the first store. Then draw what both of them buy together at the other store. Now count.",
      steps: [
        {
          ask: {
            say: "You get 3 pens for 1 dollar. How many pens do you get for 2 dollars?",
            expected: { kind: "number", value: 6 },
          },
          hint: "Do it one dollar at a time.",
          answer: "6 pens. 3 for each dollar.",
        },
        {
          ask: {
            say: "You get 4 stickers for 1 dollar. How many dollars do you need for 12 stickers?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Count by fours until you get to 12.",
          answer: "3 dollars. 4, 8, 12.",
        },
        {
          ask: tapAsk(
            "You can have 10 balloons for 3 dollars, or 10 balloons just like them for 4 dollars. Which one would you buy?",
            ["*10 for 3 dollars", "10 for 4 dollars", "they are the same"]
          ),
          hint: "You get just as many. So look at what you pay.",
          answer: "10 for 3 dollars. You get the same, and you pay less.",
        },
      ],
    },
    checks: [
      {
        say: "A big box has 12 crayons for 3 dollars. A small box has 5 of the same crayons for 1 dollar. Which one gives you more for your money? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "you get 15 for 3 dollars",
            "you get 15 crayons for 3 dollars",
            "15 crayons for 3 dollars",
            "3 small boxes is 15",
            "3 small boxes are 15",
            "3 small boxes have 15",
            "the small box because you get 15 for 3 dollars",
            "the small box because 3 of them is 15",
            "the small one because 3 of them is 15",
            "15 is more than 12",
            "because 15 is more than 12",
            "5 and 5 and 5 is 15",
            "3 times 5 is 15",
            "the big box is only 4 for 1 dollar",
            "the big box is only 4 for a dollar",
          ],
          mustInclude:
            "Says the small box and why: 3 small boxes cost 3 dollars and have 15 crayons, or the big box is only 4 crayons for each dollar.",
          commonMistakes: [
            "the big box because it has more",
            "12 is more than 5",
            "they're the same",
          ],
        },
      },
      {
        say: "You need 4 balls. You can buy 2 balls for 5 dollars, and do that two times. Or you can buy 4 of the same balls for 9 dollars. Which way costs less? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "it would be 10 dollars",
            "that would be 10 dollars",
            "the other one is 10 dollars",
            "the other one would be 10 dollars",
            "5 and 5 is 10",
            "because 5 and 5 is 10",
            "9 is less than 10",
            "because 9 is less than 10",
            "10 is more than 9",
            "because 10 is more than 9",
            "4 for 9 because 5 and 5 is 10",
            "4 for 9 because 9 is less than 10",
            "the second way because 9 is less than 10",
            "the second way because 5 and 5 is 10",
            "you have to pay 5 two times",
            "you save a dollar",
            "you save 1 dollar",
          ],
          mustInclude:
            "Says the second way, 4 balls for 9 dollars, and why: 2 times 5 dollars is 10 dollars, and 9 is less than that.",
          commonMistakes: [
            "5 dollars is less",
            "the first way because 5 is less than 9",
            "they're the same",
          ],
        },
      },
    ],
    samples: {
      right: [
        "the first one cause two dollars is six pens",
        "you'd get six for two dollars",
        "three for a dollar because um then you can get six and that's more than five",
        "six is more than five",
      ],
      wrong: [
        "five pens because it's more",
        "they're the same",
        "I have a pen",
      ],
    },
  },
  {
    id: "fractions-5-003",
    skill: "fractions",
    level: 5,
    say: "A line goes from 0 to 1. It's split up into 4 equal jumps. A frog starts at 0, and makes 3 jumps. What fraction is the frog at?",
    otherWay:
      "4 equal jumps take you all the way from 0 to 1. What fraction are you at after 3 of them?",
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
      ],
      mustInclude: "Says three fourths, in any way, such as 3 out of 4.",
      commonMistakes: ["one fourth", "three thirds", "four thirds", "a half"],
    },
    hint: "How many jumps go into the whole line? That gives you the bottom number.",
    answer:
      "Three fourths. The whole line is 4 jumps, and the frog has done 3 of them.",
    lesson: {
      open: "Fractions aren't just pieces of pizza. They are places between numbers, too. Let's jump along.",
      openAgain:
        "Here is another way. Get a strip of paper, and write 0 at one end and 1 at the other end. Fold it in half, and then in half again. Open it up. Every fold is a fraction, and now you can name them.",
      steps: [
        {
          ask: {
            say: "A line from 0 to 1 is split up into 3 equal jumps. What fraction are you at after the first jump?",
            expected: {
              kind: "phrase",
              accept: [
                "1/3",
                "one third",
                "1 third",
                "a third",
                "1 out of 3",
                "one out of three",
              ],
              mustInclude: "Says one third, in any way, such as 1 out of 3.",
              commonMistakes: ["a half", "a fourth", "three", "two thirds"],
            },
          },
          hint: "Each jump is 1 of 3 equal parts.",
          answer: "One third. After 3 jumps like that, you are at 1.",
        },
        {
          ask: tapAsk(
            "Now the line has 4 equal jumps, and you make 2 of them. Where are you?",
            ["one fourth", "*one half", "four fourths"]
          ),
          hint: "You have done 2 jumps, and there are 2 more to go.",
          answer: "One half. 2 fourths is right in the middle.",
        },
        {
          ask: {
            say: "How many jumps of one fifth does it take to get from 0 to 1?",
            expected: { kind: "number", value: 5 },
          },
          hint: "The word fifth tells you how many equal parts there are.",
          answer: "5 jumps. That's the whole way.",
        },
      ],
    },
    checks: [
      {
        say: "A line from 0 to 1 is split up into 8 equal jumps. You start at 0, and make 5 of them. What fraction are you at?",
        expected: {
          kind: "phrase",
          accept: [
            "5/8",
            "five eighths",
            "5 eighths",
            "5 out of 8",
            "five out of eight",
          ],
          mustInclude: "Says five eighths, in any way, such as 5 out of 8.",
          commonMistakes: [
            "three eighths",
            "eight fifths",
            "one eighth",
            "a half",
          ],
        },
      },
      {
        say: "A line from 0 to 1 is split up into 3 equal jumps. You start at 0, and make 2 of them. What fraction are you at?",
        expected: {
          kind: "phrase",
          accept: [
            "2/3",
            "two thirds",
            "2 thirds",
            "2 out of 3",
            "two out of three",
          ],
          mustInclude: "Says two thirds, in any way, such as 2 out of 3.",
          commonMistakes: [
            "one third",
            "three halves",
            "a half",
            "two fourths",
          ],
        },
      },
    ],
    samples: {
      right: [
        "three fourths",
        "3/4",
        "three quarters",
        "it's um three out of four",
      ],
      wrong: ["three", "one fourth", "four thirds"],
    },
  },
  {
    id: "fractions-5-004",
    skill: "fractions",
    level: 5,
    say: "One friend eats 3 eighths of a pizza, and another friend eats 5 eighths of the same pizza. Who eats more? How do you know?",
    otherWay:
      "Which is more, 3 eighths or 5 eighths of a pizza? How can you tell?",
    expected: {
      kind: "open",
      accept: [
        "5 is more than 3",
        "because 5 is more than 3",
        "5 is bigger than 3",
        "because 5 is bigger than 3",
        "5 pieces is more than 3 pieces",
        "5 pieces are more than 3 pieces",
        "because it's 5 pieces",
        "the one with 5 because 5 is more than 3",
        "5 eighths because 5 is more than 3",
        "5 eighths because 5 is bigger than 3",
        "5 eighths because it's more pieces",
        "it's more pieces",
        "there are more pieces",
        "you get more pieces",
        "because you get more pieces",
        "they get 5 pieces",
        "the second one because 5 is more than 3",
        "the other one because 5 is more than 3",
        "the pieces are the same size and 5 is more than 3",
        "it's 2 more pieces",
        "3 is less than 5",
      ],
      mustInclude:
        "Says 5 eighths and why: the pieces are the same size, and 5 of them is more than 3.",
      commonMistakes: [
        "3 eighths",
        "they're the same",
        "they're the same because they're both eighths",
      ],
    },
    hint: "Every piece is an eighth. So how many pieces does each friend get?",
    answer:
      "The one who eats 5 eighths. All the pieces are the same size, and 5 of them is more than 3.",
    lesson: {
      open: "The bottom number tells you how big a piece is. The top number tells you how many you get. Let's use that.",
      openAgain:
        "Here is another way. Say it with apples. 3 apples or 5 apples, which is more? Now say eighths, where you said apples. An eighth is just a thing you can count.",
      steps: [
        {
          ask: {
            say: "A pizza is cut into eighths. How many slices are in the whole pizza?",
            expected: { kind: "number", value: 8 },
          },
          hint: "The word eighth tells you.",
          answer: "8 slices, and they are all the same size.",
        },
        {
          ask: tapAsk(
            "You eat 1 of the 8 slices, and then you eat 1 more. How much of the pizza did you eat?",
            ["one eighth", "*two eighths", "two halves"]
          ),
          hint: "Count the slices, and say eighths after the number.",
          answer:
            "Two eighths. You count eighths like you count anything else.",
        },
        {
          ask: tapAsk("Which of these is the most pizza?", [
            "two eighths",
            "four eighths",
            "*seven eighths",
          ]),
          hint: "The pieces are all the same size. Which one has the most of them?",
          answer: "Seven eighths. It has the most pieces.",
        },
      ],
    },
    checks: [
      {
        say: "Zora walked 2 sixths of a path, and Idris walked 4 sixths of the same path. Who walked farther? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "4 is more than 2",
            "because 4 is more than 2",
            "4 is bigger than 2",
            "because 4 is bigger than 2",
            "Idris because 4 is more than 2",
            "Idris because 4 is bigger than 2",
            "Idris because he walked 4",
            "he walked 4 parts",
            "he walked more parts",
            "he went more parts",
            "he did more parts",
            "it's more parts",
            "there are more parts",
            "it's more sixths",
            "he walked more sixths",
            "2 is less than 4",
            "she only walked 2",
            "she only did 2",
          ],
          mustInclude:
            "Says Idris and why: the parts are the same size, and 4 of them is more than 2. Saying that 2 sixths is a third and 4 sixths is two thirds is fine too.",
          commonMistakes: [
            "Zora",
            "they walked the same",
            "the same because they're both sixths",
          ],
        },
      },
      {
        say: "2 jars are the same size. One is 3 fifths full, and the other one is 1 fifth full. Which one has less in it? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "1 is less than 3",
            "because 1 is less than 3",
            "one is less than three",
            "1 is smaller than 3",
            "because 1 is smaller than 3",
            "3 is more than 1",
            "because 3 is more than 1",
            "it's only 1 part",
            "it only has 1 part",
            "it only has one part",
            "it has less parts",
            "it has fewer parts",
            "1 fifth because 1 is less than 3",
            "1 fifth because it's only 1 part",
            "the other one because 1 is less than 3",
            "the second one because 1 is less than 3",
            "the other one because it only has 1",
            "the other one only has 1",
          ],
          mustInclude:
            "Says the jar that is 1 fifth full and why: the parts are the same size, and 1 is less than 3.",
          commonMistakes: ["3 fifths", "the first one", "they're the same"],
        },
      },
    ],
    samples: {
      right: [
        "the one with five cause it's more pieces",
        "five eighths because five is bigger",
        "the second friend um they got five slices and the other got three",
        "five is more than three",
      ],
      wrong: [
        "the one with three eighths",
        "they're the same because it's eighths",
        "I like pizza",
      ],
    },
  },
  {
    id: "fractions-6-002",
    skill: "fractions",
    level: 6,
    say: "Hugo says that 3 fourths of a pizza and 3 eighths of the same pizza are just as much, because they both have a 3. What did he get wrong?",
    otherWay:
      "Somebody says that 3 fourths is the same as 3 eighths, because it's 3 pieces both times. What is wrong with that?",
    expected: {
      kind: "open",
      accept: [
        "fourths are bigger",
        "a fourth is bigger",
        "fourths are bigger than eighths",
        "a fourth is bigger than an eighth",
        "eighths are smaller",
        "an eighth is smaller",
        "eighths are smaller than fourths",
        "an eighth is smaller than a fourth",
        "the pieces aren't the same size",
        "the pieces are not the same size",
        "the pieces are different sizes",
        "they're not the same size",
        "the pieces are bigger",
        "the pieces are smaller",
        "the fourths are bigger pieces",
        "the eighths are smaller pieces",
        "the bottom number is different so the pieces are different",
        "he didn't look at the bottom number",
        "he has to look at the bottom number",
        "3 fourths is more",
        "3 fourths is bigger",
        "3 big pieces is more than 3 small pieces",
        "3 fourths is 6 eighths",
      ],
      mustInclude:
        "Says that the pieces aren't the same size: fourths are bigger than eighths, so 3 fourths is more.",
      commonMistakes: [
        "3 eighths is more",
        "3 eighths is more because 8 is bigger",
        "he's right",
        "he has to add them",
      ],
    },
    hint: "He gets 3 pieces both times. But how big are the pieces?",
    answer:
      "The pieces aren't the same size. A fourth is bigger than an eighth, so 3 fourths is more than 3 eighths.",
    lesson: {
      open: "3 pieces can be a lot, or just a little. It depends on the pieces. Let's cut some.",
      openAgain:
        "Here is another way. Draw two bars that are just as long. Cut one into 4 equal parts, and the other one into 8. Color 3 parts on each. Look at how far the color goes.",
      steps: [
        {
          ask: tapAsk("Which piece of the same pizza is the biggest?", [
            "one eighth",
            "one sixth",
            "*one fourth",
          ]),
          hint: "Which pizza gets cut into the fewest pieces?",
          answer:
            "One fourth. When there are fewer parts, each part is bigger.",
        },
        {
          ask: {
            say: "A pizza is cut into fourths. Now you cut each piece in half. How many pieces are there now?",
            expected: { kind: "number", value: 8 },
          },
          hint: "There were 4 pieces, and each one turns into 2.",
          answer: "8. So 2 eighths fit into one fourth.",
        },
        {
          ask: {
            say: "2 eighths are as big as one fourth. How many eighths are as big as 3 fourths?",
            expected: { kind: "number", value: 6 },
          },
          hint: "Put 2 eighths on each of the 3 fourths.",
          answer: "6 eighths. So 3 eighths is only half as much as 3 fourths.",
        },
      ],
    },
    checks: [
      {
        say: "Lena says that 2 sixths of a cake is more than 2 thirds of the same cake, because 6 is more than 3. What did she get wrong?",
        expected: {
          kind: "open",
          accept: [
            "thirds are bigger",
            "a third is bigger",
            "thirds are bigger than sixths",
            "a third is bigger than a sixth",
            "sixths are smaller",
            "a sixth is smaller",
            "sixths are smaller than thirds",
            "a sixth is smaller than a third",
            "2 thirds is more",
            "2 thirds is bigger",
            "the pieces get smaller",
            "more pieces means smaller pieces",
            "a bigger number means smaller pieces",
            "when the bottom number is bigger the pieces are smaller",
            "2 thirds is 4 sixths",
            "2 sixths is only 1 third",
            "2 sixths is only one third",
          ],
          mustInclude:
            "Says that sixths are smaller than thirds, so 2 thirds is more.",
          commonMistakes: [
            "she's right",
            "they're the same",
            "they're the same because they both have a 2",
          ],
        },
      },
      {
        say: "Which is more, 4 fifths or 4 tenths of the same rope? How do you know?",
        expected: {
          kind: "open",
          accept: [
            "fifths are bigger",
            "a fifth is bigger",
            "fifths are bigger than tenths",
            "a fifth is bigger than a tenth",
            "tenths are smaller",
            "a tenth is smaller",
            "tenths are smaller than fifths",
            "a tenth is smaller than a fifth",
            "4 fifths because fifths are bigger",
            "4 fifths because the pieces are bigger",
            "the pieces are bigger",
            "the parts are bigger",
            "4 fifths because the parts are bigger",
            "4 fifths because tenths are smaller",
            "4 fifths is 8 tenths",
            "4 tenths is less than half",
            "4 fifths is almost all of it",
          ],
          mustInclude:
            "Says 4 fifths and why: a fifth is bigger than a tenth, or 4 fifths is more than half and 4 tenths is less.",
          commonMistakes: [
            "4 tenths",
            "4 tenths because 10 is bigger",
            "they're the same",
            "they're the same because they both have a 4",
          ],
        },
      },
    ],
    samples: {
      right: [
        "the fourths are bigger",
        "eighths are little pieces",
        "they're not the same size um fourths are bigger so it's more",
        "he only looked at the three and not the bottom",
      ],
      wrong: [
        "he's right",
        "three eighths is more because eight is bigger",
        "pizza is good",
      ],
    },
  },
  {
    id: "fractions-6-003",
    skill: "fractions",
    level: 6,
    ...tapAsk(
      "The pizzas are all the same size. Which of these is more than one whole pizza?",
      ["three fourths", "*five fourths", "four fourths", "one fourth"]
    ),
    otherWay:
      "You need to cut up two pizzas to get this much. Which one is it?",
    hint: "How many fourths are in one whole pizza?",
    answer:
      "Five fourths. 4 fourths make one whole pizza, and then there is one fourth more.",
    lesson: {
      open: "A fraction doesn't have to be small. Let's see what happens when you just keep counting pieces.",
      openAgain:
        "Here is another way. Think of quarters. It takes 4 of them to make a dollar, so they are fourths. Put them down one by one, and count the fourths. When do you have a whole dollar? What happens if you go on?",
      steps: [
        {
          ask: tapAsk("How many fourths make one whole pizza?", [
            "3",
            "*4",
            "5",
          ]),
          hint: "The word fourth tells you.",
          answer: "4. Four fourths is the whole pizza.",
        },
        {
          ask: tapAsk(
            "You have four fourths of a pizza, and a friend gives you one fourth more. How much do you have now?",
            ["*five fourths", "five eighths", "four fifths"]
          ),
          hint: "The pieces are still fourths. How many do you have?",
          answer:
            "Five fourths. That's one whole pizza, and one fourth of another one.",
        },
        {
          ask: tapAsk("How much pizza is six sixths?", [
            "more than one pizza",
            "less than one pizza",
            "*just one pizza",
          ]),
          hint: "How many sixths are in a whole pizza?",
          answer:
            "Just one pizza. When the top and the bottom are the same, it's one whole.",
        },
      ],
    },
    prove: tapAsk("Which of these is more than one whole cake?", [
      "*seven sixths",
      "five sixths",
      "six sixths",
      "two sixths",
    ]),
    checks: [
      tapAsk("Which of these is less than one half of a cake?", [
        "three fourths",
        "*one fourth",
        "two fourths",
        "four fourths",
      ]),
      tapAsk("Which of these is more than one whole sandwich?", [
        "two thirds",
        "three thirds",
        "one third",
        "*four thirds",
      ]),
      tapAsk("Which of these is just one whole pie?", [
        "one eighth",
        "nine eighths",
        "*eight eighths",
        "seven eighths",
      ]),
    ],
  },
  {
    id: "fractions-6-004",
    skill: "fractions",
    level: 6,
    say: "A pizza has 6 slices, and Priya eats 2 thirds of it. How many slices does she eat?",
    otherWay: "What is 2 thirds of 6?",
    expected: { kind: "number", value: 4 },
    sum: "6/3*2",
    hint: "Split the 6 slices up into 3 equal groups. How many groups does she eat?",
    answer: "4 slices. A third of 6 is 2, so 2 thirds is 4.",
    lesson: {
      open: "Let's find just one third first. After that, it's easy.",
      openAgain:
        "Here is another way. Draw a dot for each thing. The bottom number says how many equal groups to make, so draw a ring around each group. The top number says how many of them you get.",
      steps: [
        {
          ask: {
            say: "What is one third of 6?",
            expected: { kind: "number", value: 2 },
          },
          hint: "Split 6 up into 3 equal groups.",
          answer: "2. 2 and 2 and 2 is 6.",
        },
        {
          ask: {
            say: "What is one fourth of 12?",
            expected: { kind: "number", value: 3 },
          },
          hint: "Split 12 up into 4 equal groups.",
          answer: "3. 4 times 3 is 12.",
        },
        {
          ask: {
            say: "One fourth of 12 is 3. So what is 3 fourths of 12?",
            expected: { kind: "number", value: 9 },
          },
          hint: "Take 3 of those groups.",
          answer: "9. 3 and 3 and 3 is 9.",
        },
      ],
    },
    checks: [
      {
        say: "8 ducks are on a pond, and 3 fourths of them are asleep. How many ducks are asleep?",
        expected: { kind: "number", value: 6 },
      },
      {
        say: "Omar has 20 cards, and he gives 2 fifths of them away. How many cards does he give away?",
        expected: { kind: "number", value: 8 },
      },
    ],
    samples: {
      right: ["four", "4", "4 slices", "two in each third so um four slices"],
      wrong: ["two", "three", "six"],
    },
  },
];

export const GRADE_3_MEASURES_PAGES: Record<string, Page> = {
  "word-problems-5-003": {
    about: "buying 3 books with 20 dollars",
    page: "3 books at 6 dollars each cost 18 dollars.",
    doodle: "book",
  },
  "word-problems-5-004": {
    about: "what to work out first",
    page: "First find all the apples, and then take 3 away.",
    doodle: "blocks",
  },
  "word-problems-6-002": {
    about: "whether 800 is a good guess",
    page: "4 times 198 is almost 4 times 200.",
    doodle: "blocks",
  },
  "word-problems-6-003": {
    about: "sharing out red and green apples",
    page: "30 apples in 5 equal bags is 6 in each bag.",
    doodle: "sun",
  },
  "word-problems-6-004": {
    about: "paying for 2 grown-ups and 3 kids",
    page: "2 times 8 and 3 times 5 is 31.",
    doodle: "boat",
  },
  "time-money-5-003": {
    about: "how long a bus ride is",
    page: "From 4:50 to 5:15 is 25 minutes.",
    doodle: "bus",
  },
  "time-money-5-004": {
    about: "what time a movie is over",
    page: "1 hour and 30 minutes after 6:15 is 7:45.",
    doodle: "clock",
  },
  "time-money-6-002": {
    about: "what 4 juices cost",
    page: "4 juices at 1 dollar 50 cost 6 dollars.",
    doodle: "fish",
  },
  "time-money-6-003": {
    about: "counting minutes past the hour",
    page: "From 9:45 to 10:10 is 25 minutes.",
    doodle: "clock",
  },
  "time-money-6-004": {
    about: "finding the better buy",
    page: "3 pens for 1 dollar means 6 pens for 2 dollars.",
    doodle: "house",
  },
  "fractions-5-003": {
    about: "fractions on a line from 0 to 1",
    page: "3 of 4 equal jumps gets you to three fourths.",
    doodle: "rows",
  },
  "fractions-5-004": {
    about: "comparing eighths",
    page: "5 eighths is more than 3 eighths.",
    doodle: "pie",
  },
  "fractions-6-002": {
    about: "comparing 3 fourths and 3 eighths",
    page: "A fourth is bigger than an eighth.",
    doodle: "pie",
  },
  "fractions-6-003": {
    about: "fractions that are more than 1",
    page: "Five fourths is more than one whole pizza.",
    doodle: "pie",
  },
  "fractions-6-004": {
    about: "2 thirds of a pizza",
    page: "2 thirds of 6 slices is 4 slices.",
    doodle: "pie",
  },
};

export const GRADE_3_MEASURES_MUDDLES: Muddle[] = [
  {
    questionId: "word-problems-5-003",
    claim:
      "I bought 4 hats for 5 dollars each, and I had 30 dollars. 30 take away 5 is 25. So I had 25 dollars left.",
    isRight: false,
    then: {
      say: "How many dollars did I have left?",
      expected: { kind: "number", value: 10 },
    },
    oh: "Oh! 10. I only paid for one of the hats.",
    look: "4 hats at 5 dollars each cost 20 dollars.",
  },
  {
    questionId: "word-problems-5-004",
    claim:
      "I have 2 boxes of 9 shells, and 5 more shells in my hand. I want to know how many that is. First I work out 2 times 9, and then I add 5.",
    isRight: true,
    then: {
      say: "How many shells do I have?",
      expected: { kind: "number", value: 23 },
    },
    oh: "Oh, good! 23. So my way works.",
    look: "2 times 9 is 18, and 5 more is 23.",
  },
  {
    questionId: "word-problems-6-002",
    claim:
      "5 bags have 99 nuts in each. 99 is almost 100. So that's about 100 nuts.",
    isRight: false,
    then: {
      say: "What is 5 times 100?",
      expected: { kind: "number", value: 500 },
    },
    oh: "Oh! 500. I forgot that there are 5 bags.",
    look: "5 times 99 is almost 500.",
  },
  {
    questionId: "word-problems-6-003",
    claim:
      "I have 14 nuts and 10 more nuts, and I want 4 equal piles. I split the 10 up, but it doesn't work. So I can't do it.",
    isRight: false,
    then: {
      say: "Put all the nuts together first. How many go in each of the 4 piles?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh! 6. I have to add all the nuts before I split them up.",
    look: "14 and 10 is 24, and 24 divided by 4 is 6.",
  },
  {
    questionId: "word-problems-6-004",
    claim:
      "A big box holds 10 cups, and a small box holds 4 cups. I have 2 big boxes and 1 small box. I added 10 and 4, so I can pack 14 cups.",
    isRight: false,
    then: {
      say: "How many cups can I pack?",
      expected: { kind: "number", value: 24 },
    },
    oh: "Oh! 24. I forgot my other big box.",
    look: "2 boxes of 10 and 1 box of 4 is 24.",
  },
  {
    questionId: "time-money-5-003",
    claim:
      "I sang from 1:40 until 2:05. It's 20 minutes until 2 o'clock, and then 5 more. So I sang for 25 minutes.",
    isRight: true,
    then: {
      say: "How many minutes is it from 1:40 to 2:05?",
      expected: { kind: "number", value: 25 },
    },
    oh: "Oh, good! 25. We got the same.",
    look: "20 minutes and 5 minutes is 25 minutes.",
  },
  {
    questionId: "time-money-5-004",
    claim:
      "I started to dig at 3:20, and I dug for 1 hour and 10 minutes. I added 10 minutes, so I was done at 3:30.",
    isRight: false,
    then: {
      say: "What time was I done?",
      expected: {
        kind: "phrase",
        accept: [
          "4:30",
          "430",
          "four thirty",
          "4 thirty",
          "it's 4:30",
          "it's four thirty",
          "30 minutes past 4",
          "half past 4",
          "half past four",
          "it's half past 4",
        ],
        mustInclude: "Says 4:30, in any way, such as half past 4.",
        commonMistakes: ["3:30", "4:20", "5:30"],
      },
    },
    oh: "Oh! 4:30. I forgot to add the hour.",
    look: "1 hour and 10 minutes after 3:20 is 4:30.",
  },
  {
    questionId: "time-money-6-002",
    claim:
      "A muffin costs 2 dollars and 50 cents, and I bought 4. 4 times 2 dollars is 8 dollars. So I paid 8 dollars.",
    isRight: false,
    then: {
      say: "How many dollars did I pay for the 4 muffins?",
      expected: { kind: "number", value: 10 },
    },
    oh: "Oh! 10. I forgot about the 50 cents.",
    look: "4 times 50 cents is 2 more dollars.",
  },
  {
    questionId: "time-money-6-003",
    claim:
      "I read from 2:50 until 3:15. 50 take away 15 is 35. So I read for 35 minutes.",
    isRight: false,
    then: {
      say: "How many minutes is it from 2:50 to 3:15?",
      expected: { kind: "number", value: 25 },
    },
    oh: "Oh! 25. It's 10 minutes until 3 o'clock, and then 15 more.",
    look: "When a new hour starts, stop at the hour, and then go on.",
  },
  {
    questionId: "time-money-6-004",
    claim:
      "I can get 2 apples for 1 dollar, or 7 apples for 3 dollars. At the first price, I only get 6 apples for 3 dollars. So 7 for 3 dollars is the better buy.",
    isRight: true,
    then: {
      say: "How many apples would I get for 3 dollars, at 2 apples for 1 dollar?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh, good! 6. We got the same.",
    look: "Use the same money for both, and then compare.",
  },
  {
    questionId: "fractions-5-003",
    claim:
      "A line from 0 to 1 is split up into 6 equal jumps. A frog starts at 0, and makes 3 jumps. So it lands on 3.",
    isRight: false,
    then: {
      say: "What fraction is the frog at?",
      expected: {
        kind: "phrase",
        accept: [
          "1/2",
          "one half",
          "a half",
          "half",
          "halfway",
          "3/6",
          "three sixths",
          "3 sixths",
          "three out of six",
          "3 out of 6",
        ],
        mustInclude: "Says one half or three sixths, in any way.",
        commonMistakes: ["three", "one sixth", "one third", "two sixths"],
      },
    },
    oh: "Oh! One half. 3 isn't even on this line.",
    look: "3 sixths is the same as one half.",
  },
  {
    questionId: "fractions-5-004",
    claim:
      "One rope is 2 sevenths red, and a rope just as long is 6 sevenths red. Both of them are sevenths, so they have just as much red.",
    isRight: false,
    then: {
      say: "How many more sevenths are red on the second rope?",
      expected: { kind: "number", value: 4 },
    },
    oh: "Oh! 4. So the second rope has a lot more red on it.",
    look: "6 sevenths is more than 2 sevenths.",
  },
  {
    questionId: "fractions-6-002",
    claim:
      "I want 5 sixths of a pie, and not 5 eighths. A sixth is bigger than an eighth, and I get 5 pieces both times. So I get more pie.",
    isRight: true,
    then: {
      say: "How many sixths make a whole pie?",
      expected: { kind: "number", value: 6 },
    },
    oh: "Oh, good! 6. We think the same.",
    look: "5 sixths is more than 5 eighths.",
  },
  {
    questionId: "fractions-6-003",
    claim:
      "I ate three halves of a sandwich. Halves are parts of one sandwich, so I ate less than one sandwich.",
    isRight: false,
    then: {
      say: "How many halves are in one whole sandwich?",
      expected: { kind: "number", value: 2 },
    },
    oh: "Oh! 2. So I ate one whole sandwich, and then half of another one.",
    look: "Three halves is more than one whole.",
  },
  {
    questionId: "fractions-6-004",
    claim:
      "I had 10 nuts, and I ate one fifth of them. So I ate 5 nuts, because it says fifth.",
    isRight: false,
    then: {
      say: "What is one fifth of 10?",
      expected: { kind: "number", value: 2 },
    },
    oh: "Oh! 2. One fifth means 1 of 5 equal groups.",
    look: "10 split up into 5 equal groups is 2 in each.",
  },
];
