import type { Question } from "../../types";
import { tapAsk } from "../choices";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";

/** More passages to understand, and to read aloud, for grade 3. */
export const STORIES_GRADE_3: Question[] = [
  {
    id: "key-details-5-003",
    skill: "key-details",
    level: 5,
    ...tapAsk(
      "Making one of these circles is slow work. Which sentence proves it?",
      [
        "Divers near Japan found strange circles on the sea floor.",
        "The circles were as neat as flowers and as wide as a car.",
        "*He wriggled through the sand for a week to make just one.",
        "When a female likes his circle, she lays her eggs in it.",
      ],
      {
        passage:
          "Divers near Japan found strange circles on the sea floor. The circles were as neat as flowers and as wide as a car. For years, nobody could say who was making them. Then somebody filmed a small pufferfish hard at work. He wriggled through the sand for a week to make just one. When a female likes his circle, she lays her eggs in it.",
      }
    ),
    otherWay:
      "Somebody says that the fish can make a circle in five minutes. Which sentence would you read to them, to show that they're wrong?",
    hint: "All four sentences are true. Look for the one that has a length of time in it.",
    answer:
      "He wriggled through the sand for a week to make just one. The other sentences are true, but they don't say how long it took.",
    lesson: {
      open: "Plenty of things in here are true, but only one of them proves what we want to prove. Let's go down to the bottom of the sea and look.",
      openAgain:
        "Here is another way. Say what you want to prove. Then read a sentence and ask, so what? If the sentence answers you, it is proof. If it only tells you some other true thing, let it go by.",
      steps: [
        {
          ask: tapAsk(
            "Who was making the circles?",
            [
              "a crab with big claws",
              "*a fish that isn't big",
              "a diver with a stick",
            ],
            {
              passage: "Then somebody filmed a small pufferfish hard at work.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the last part of the animal's name.",
          answer: "It was a small pufferfish, all by himself.",
        },
        {
          ask: tapAsk(
            "We want to prove that a circle is slow work. What should our sentence tell us?",
            ["how pretty it is", "where the divers were", "*how long it takes"]
          ),
          hint: "Slow is about time.",
          answer:
            "It should tell us how long it takes. Pretty circles could be slow or fast to make.",
        },
        {
          ask: tapAsk(
            "How long did he work on one circle?",
            ["*for seven days", "for one hour", "for a whole year"],
            {
              passage:
                "He wriggled through the sand for a week to make just one.",
              hearFirst: true,
            }
          ),
          hint: "How many days are there from one Monday to the next?",
          answer:
            "He worked for a week, and that is seven days. So this sentence tells us about time, and it proves that the work is slow.",
        },
      ],
    },
    prove: tapAsk(
      "These goats are not afraid of heights. Which sentence proves it?",
      [
        "There is hardly any grass to eat in that dry land.",
        "The fruit on the tree looks a lot like a green olive.",
        "From far away, the goats look like big fluffy birds.",
        "*Some of them stand on branches 30 feet off the ground.",
      ],
      {
        passage:
          "In one part of Morocco, you may see a tree full of goats. They go up there for the fruit. There is hardly any grass to eat in that dry land. The fruit on the tree looks a lot like a green olive. Some of them stand on branches 30 feet off the ground. From far away, the goats look like big fluffy birds.",
      }
    ),
    checks: [
      tapAsk(
        "Nia was scared. Which sentence proves it?",
        [
          "*Her spoon shook so hard that it tapped on the door.",
          "Something in the school kitchen was humming a song.",
          "Nia walked in with a flashlight and a wooden spoon.",
          "The old fridge had learned a tune from the radio.",
        ],
        {
          passage:
            "Something in the school kitchen was humming a song. Nia walked in with a flashlight and a wooden spoon. Her spoon shook so hard that it tapped on the door. “Who is there?” she said. The humming stopped. It was only the fridge. The old fridge had learned a tune from the radio. “Please go on,” said Nia, and she sat down to listen.",
        }
      ),
      tapAsk(
        "The lyrebird is very good at copying other birds. Which sentence proves it?",
        [
          "He dances on a little hill that he builds himself.",
          "*Even the birds he copies are sometimes fooled by him.",
          "His long tail hangs over his head just like a veil.",
          "You can hear him from a long way off in the forest.",
        ],
        {
          passage:
            "The lyrebird lives in the forests of Australia. He dances on a little hill that he builds himself. His long tail hangs over his head just like a veil. While he dances, he sings the songs of many other birds, one after another. You can hear him from a long way off in the forest. Even the birds he copies are sometimes fooled by him.",
        }
      ),
      tapAsk(
        "The plan to keep the ice from melting worked. Which sentence proves it?",
        [
          "In 1833, a ship left Boston with a huge load of ice.",
          "The men had built thick walls around it to keep it cold.",
          "*When it got to India, more than half of it was left.",
          "The trip took four months, across some very warm seas.",
        ],
        {
          passage:
            "In 1833, a ship left Boston with a huge load of ice. There were no freezers yet, so the ice had been cut from frozen ponds. The men had built thick walls around it to keep it cold. The trip took four months, across some very warm seas. When it got to India, more than half of it was left. People there had cold drinks in the heat.",
        }
      ),
    ],
  },
  {
    id: "key-details-5-004",
    skill: "key-details",
    level: 5,
    ...tapAsk(
      "What did Captain Moss do before she started to dig?",
      [
        "She read the short note.",
        "*She gave a crab cookies.",
        "She opened a little box.",
        "She called for her parrot.",
      ],
      {
        passage:
          "Captain Moss looked down at the little iron box. It had taken her all morning to dig it up. Before that, she had paid a crab two cookies to get off the X. The lid was stuck, so her parrot picked the lock with his beak. Inside was a short note. It said, “Nice try. Love, the last pirate.”",
      }
    ),
    otherWay:
      "The digging took all morning. But something else came first. What was it?",
    hint: "This story doesn't tell things in order. Look for two words that send you back to an earlier time.",
    answer:
      "She gave a crab two cookies. The words before that tell us it came earlier, even though we read about the digging first.",
    lesson: {
      open: "This story starts in the middle, and then it jumps back. I'll read you some of it, and we'll put things in the right order.",
      openAgain:
        "Here is another way. Think of the story as a pile of photos that somebody dropped. The first one you pick up may not be the first one that was taken. Little words like before and after tell you where each photo goes.",
      steps: [
        {
          ask: tapAsk(
            "When the story begins, is the digging still going on?",
            [
              "Yes, she is digging now.",
              "No, she never starts it.",
              "*No, the digging is done.",
            ],
            {
              passage:
                "Captain Moss looked down at the little iron box. It had taken her all morning to dig it up.",
              hearFirst: true,
            }
          ),
          hint: "The box is right there in front of her. How did it get there?",
          answer: "The digging is done. The box is already out of the ground.",
        },
        {
          ask: tapAsk(
            "Which words take us back to an earlier time?",
            ["*before that", "two cookies", "off the X"],
            {
              passage:
                "Before that, she had paid a crab two cookies to get off the X.",
              hearFirst: true,
            }
          ),
          hint: "They are the first two words you heard.",
          answer:
            "The words before that. They mean that what comes next in the story happened earlier.",
        },
        {
          ask: tapAsk(
            "The crab had to move first. Why?",
            [
              "It had taken her best map.",
              "*It sat where she had to dig.",
              "It was holding the iron box.",
            ],
            {
              passage: "she had paid a crab two cookies to get off the X.",
              hearFirst: true,
            }
          ),
          hint: "On a treasure map, what does the X mean?",
          answer:
            "It sat right on the X, and that was where she had to dig. So the cookies came first, and the digging came after.",
        },
      ],
    },
    prove: tapAsk(
      "What did Frank do before the drink froze?",
      [
        "He pulled out a stick.",
        "He sold ice pops to people.",
        "He gave it a new name.",
        "*He left it on the porch.",
      ],
      {
        passage:
          "One cold morning in 1905, an 11 year old boy named Frank pulled on a stick, and out came the first ice pop. He hadn't planned it at all. The night before, he had stirred up a sweet drink and left it on the porch with the stick still in it. When he grew up, he began to sell ice pops, and his children found a name for them.",
      }
    ),
    checks: [
      tapAsk(
        "What happened right before the knight fell in the moat?",
        [
          "The queen lost her goose.",
          "The people all clapped.",
          "*He tripped over a goose.",
          "He took a very low bow.",
        ],
        {
          passage:
            "Everybody clapped when the knight walked in, dripping wet. He had just fallen in the moat. Right before that, he had tripped over a goose. It was the queen's own goose. She had lost it that morning, and he had gone out to look for it. Now the goose walked in behind him, quite dry, and took a very low bow.",
        }
      ),
      tapAsk(
        "What happened before the team looked inside the computer?",
        [
          "*The computer stopped working.",
          "They taped a moth in a book.",
          "Somebody wrote about a real bug.",
          "The book went to a museum.",
        ],
        {
          passage:
            "In a museum in Washington, there is an old notebook with a moth taped in it. A team put it there in 1947. Their giant computer had stopped working, so they had looked inside. The moth was stuck in one of the switches! Next to it, somebody wrote that they had found a real bug. People still say that a computer has a bug when it goes wrong.",
        }
      ),
      tapAsk(
        "What did Tam do just before the gull took his sandwich?",
        [
          "He got on a very full bus.",
          "He gave the gull a few crusts.",
          "He climbed up on a roof.",
          "*He bent down to tie a shoe.",
        ],
        {
          passage:
            "When the bus came, Tam had no sandwich. A gull had it, up on the roof of the shop, and was eating it with great care. Tam had only put it down on the bench for a second, because his shoe had come untied. When the gull was full, it dropped the crusts at his feet. “I don't like them either,” said Tam.",
        }
      ),
    ],
  },
  {
    id: "key-details-6-003",
    skill: "key-details",
    level: 6,
    ...tapAsk(
      "The man thought that somebody might be playing a trick on him. Which sentence proves it?",
      [
        "*He looked for stitches where the bill met the fur.",
        "In 1799, a man in England studied a new animal skin.",
        "It had thick fur, and the wide, flat bill of a duck.",
        "The man had already written big books about animals.",
      ],
      {
        passage:
          "In 1799, a man in England studied a new animal skin. It had come all the way from Australia. It had thick fur, and the wide, flat bill of a duck. The man had already written big books about animals. He looked for stitches where the bill met the fur. He didn't find any, because the platypus is a real animal. It even lays eggs.",
      }
    ),
    otherWay:
      "The man didn't trust what he saw. Which sentence shows what he did about it?",
    hint: "If somebody had made a pretend animal out of two real ones, how would the parts be joined?",
    answer:
      "He looked for stitches where the bill met the fur. He wondered if somebody had sewn a duck's bill onto another animal.",
    lesson: {
      open: "This animal is so odd that a clever man didn't believe in it. Nobody in the passage says so, but you can catch him at it. I'll read you some of it.",
      openAgain:
        "Here is another way. To prove what somebody is thinking, look for something they do. Then ask why anybody would do that. If your answer is the very thing you want to prove, you have found your sentence.",
      steps: [
        {
          ask: tapAsk(
            "What was so strange about this animal?",
            [
              "It had wings and a long tail.",
              "It had a shell and soft ears.",
              "*It had fur and a duck's bill.",
            ],
            {
              passage: "It had thick fur, and the wide, flat bill of a duck.",
              hearFirst: true,
            }
          ),
          hint: "Listen for two things that don't go together.",
          answer:
            "It had fur and a duck's bill. Nobody in England had seen that before.",
        },
        {
          ask: tapAsk("When do you find stitches in something?", [
            "when it was painted",
            "*when it was sewn up",
            "when it was frozen",
          ]),
          hint: "Look at the edge of your shirt.",
          answer:
            "You find stitches when something was sewn with a needle and thread.",
        },
        {
          ask: tapAsk(
            "So what did he think somebody might have done?",
            [
              "*sewn a bill onto a skin",
              "washed the skin with soap",
              "lost the rest of the duck",
            ],
            {
              passage: "He looked for stitches where the bill met the fur.",
              hearFirst: true,
            }
          ),
          hint: "He looked at the exact place where the two parts came together.",
          answer:
            "He thought that somebody might have sewn a bill onto a skin. You only look for stitches if you think it could be a trick.",
        },
      ],
    },
    prove: tapAsk(
      "The giant takes care not to hurt the town. Which sentence proves it?",
      [
        "He hangs his socks from the tower of the old castle.",
        "*He steps over our houses on tiptoe, one at a time.",
        "His snores sound like a train that is in a tunnel.",
        "The baker makes him a loaf that is as big as a bus.",
      ],
      {
        passage:
          "Last spring, a giant moved into the hills above our town. He hangs his socks from the tower of the old castle. His snores sound like a train that is in a tunnel. Every morning he walks down to the sea to wash his face. He steps over our houses on tiptoe, one at a time. The baker makes him a loaf that is as big as a bus.",
      }
    ),
    checks: [
      tapAsk(
        "The workers could tell which way Inky had gone. Which sentence proves it?",
        [
          "One night in 2016, an octopus named Inky left home.",
          "The lid of his tank had been left open just a little.",
          "An octopus has no bones, so it can squeeze into a pipe.",
          "*His wet tracks led across the floor to a small drain.",
        ],
        {
          passage:
            "One night in 2016, an octopus named Inky left home. He lived in an aquarium in New Zealand. The lid of his tank had been left open just a little. His wet tracks led across the floor to a small drain. An octopus has no bones, so it can squeeze into a pipe. This pipe went straight down to the sea, and nobody has seen Inky since.",
        }
      ),
      tapAsk(
        "Sir Bram was being kind to a dragon in secret. Which sentence proves it?",
        [
          "Sir Bram said that he was done with dragons for good.",
          "He hung up his shield and planted a long row of beans.",
          "*Each night he left a bowl of hot coals by the gate.",
          "His horse got fat, and slept on the porch all day long.",
        ],
        {
          passage:
            "Sir Bram said that he was done with dragons for good. He hung up his shield and planted a long row of beans. His horse got fat, and slept on the porch all day long. Each night he left a bowl of hot coals by the gate. In the morning the bowl was empty. “It must be the wind,” said Sir Bram.",
        }
      ),
      tapAsk(
        "Freezing does this frog no harm. Which sentence proves it?",
        [
          "The wood frog lives in cold forests as far as Alaska.",
          "*In spring it warms up and hops away to find a pond.",
          "Its skin is brown, with a dark mask around its eyes.",
          "In winter it hides under a thin layer of old leaves.",
        ],
        {
          passage:
            "The wood frog lives in cold forests as far as Alaska. Its skin is brown, with a dark mask around its eyes. In winter it hides under a thin layer of old leaves. The frog freezes until it is as hard as a rock, and even its heart stops beating. In spring it warms up and hops away to find a pond.",
        }
      ),
    ],
  },
  {
    id: "key-details-6-004",
    skill: "key-details",
    level: 6,
    ...tapAsk(
      "The beetle needs to see the sky to find its way. Which sentence proves it?",
      [
        "A dung beetle makes a ball out of animal droppings.",
        "It walks backward and pushes the ball with its back legs.",
        "Scientists put tiny hats on some beetles to hide the sky.",
        "*The beetles in hats rolled around and around in loops.",
      ],
      {
        passage:
          "A dung beetle makes a ball out of animal droppings. Then it rolls the ball away, to eat it in peace. It walks backward and pushes the ball with its back legs. On a clear night, it keeps to a straight line. Scientists put tiny hats on some beetles to hide the sky. The beetles in hats rolled around and around in loops.",
      }
    ),
    otherWay:
      "Somebody says that the stars are no help to a beetle at all. Which sentence shows that they're wrong?",
    hint: "One sentence tells you what the scientists did. Another one tells you what happened because of it. Which of those is the proof?",
    answer:
      "The beetles in hats rolled around and around in loops. When they couldn't see the sky, they got lost. The hats alone prove nothing until we see what happens.",
    lesson: {
      open: "Yes, there are hats in this one, and there is a good reason for them. Let's find out what the scientists learned.",
      openAgain:
        "Here is another way. When somebody tries something out, there are two parts. First there is what they did. Then there is what happened. Only the second part can prove anything, because until then nobody knows.",
      steps: [
        {
          ask: tapAsk(
            "What could a beetle in a hat not see?",
            [
              "*the stars above it",
              "the ball it rolled",
              "the ground below it",
            ],
            {
              passage:
                "Scientists put tiny hats on some beetles to hide the sky.",
              hearFirst: true,
            }
          ),
          hint: "What is up in the sky on a clear night?",
          answer: "It couldn't see the stars, because the hat was in the way.",
        },
        {
          ask: tapAsk(
            "How does a beetle with no hat roll its ball?",
            ["in one big circle", "*straight ahead", "in little jumps"],
            {
              passage: "On a clear night, it keeps to a straight line.",
              hearFirst: true,
            }
          ),
          hint: "Think of the edge of a ruler.",
          answer:
            "It goes straight ahead, and that gets it away from the others.",
        },
        {
          ask: tapAsk(
            "You want to know if the hats made any difference. What do you look at?",
            [
              "what the hats are made of",
              "who had the idea of the hats",
              "*how the beetles rolled after",
            ]
          ),
          hint: "Putting on the hats was only the start. When do you find something out?",
          answer:
            "You look at how the beetles rolled after they got their hats. They went in loops, so the hats made a big difference.",
        },
      ],
    },
    prove: tapAsk(
      "The cook's biscuits were as hard as wood. Which sentence proves it?",
      [
        "The ship's cook baked biscuits every Monday morning.",
        "He stirred them with an oar and sang to them loudly.",
        "*By Tuesday, the crew was using them to fix the deck.",
        "The captain asked for two of them, with extra butter.",
      ],
      {
        passage:
          "The ship's cook baked biscuits every Monday morning. He stirred them with an oar and sang to them loudly. The captain asked for two of them, with extra butter. By Tuesday, the crew was using them to fix the deck. “I'm glad that everybody finds them so useful,” said the cook. The next week, he baked enough to fix the mast.",
      }
    ),
    checks: [
      tapAsk(
        "Iron gets longer when it is warm. Which sentence proves it?",
        [
          "It opened in 1889, and it was only meant for 20 years.",
          "*It can be six inches taller in summer than in winter.",
          "People still paint the whole tower by hand, with brushes.",
          "Each night, thousands of little lights make it sparkle.",
        ],
        {
          passage:
            "The Eiffel Tower is in Paris, and it is made of iron. It opened in 1889, and it was only meant for 20 years. Luckily, people grew to love it. People still paint the whole tower by hand, with brushes. It can be six inches taller in summer than in winter. Each night, thousands of little lights make it sparkle.",
        }
      ),
      tapAsk(
        "The ghost in the lighthouse was really an animal. Which sentence proves it?",
        [
          "The crew said that a ghost lived in the old lighthouse.",
          "Each night, something banged up and down the stairs.",
          "One window was broken, and the wind howled through it.",
          "*In the morning, Ana found hoof prints on every step.",
        ],
        {
          passage:
            "The crew said that a ghost lived in the old lighthouse. Each night, something banged up and down the stairs. One window was broken, and the wind howled through it. Nobody would go near the place after dark. In the morning, Ana found hoof prints on every step. That night, she left out a carrot and a very small bell.",
        }
      ),
      tapAsk(
        "One new shell can help a lot of crabs at once. Which sentence proves it?",
        [
          "*When the first crab moves, all the others move up too.",
          "A hermit crab lives in an empty shell that it finds.",
          "When it grows, it has to look for a much bigger home.",
          "The empty shells come from snails that lived in the sea.",
        ],
        {
          passage:
            "A hermit crab lives in an empty shell that it finds. When it grows, it has to look for a much bigger home. The empty shells come from snails that lived in the sea. Sometimes a crowd of crabs waits next to one big shell. They line up by size. When the first crab moves, all the others move up too. Each one gets the shell of the crab in front.",
        }
      ),
    ],
  },
  {
    id: "key-details-6-005",
    skill: "key-details",
    level: 6,
    say: "It was a perfectly good sandwich. Why did it have to go back in a pocket?",
    otherWay:
      "Nobody was full, and nobody was angry. So why couldn't the astronauts finish their sandwich?",
    passage:
      "In 1965, two astronauts flew around the Earth in a tiny spacecraft. One of them had a secret in his pocket, and it was a beef sandwich. He gave it to his friend, who took a bite. Crumbs floated off in every direction. Crumbs like that can get inside the switches and stop them from working. So the sandwich went back in a pocket, and it stayed there.",
    expected: {
      kind: "open",
      accept: [
        "it made crumbs",
        "it was making crumbs",
        "because of the crumbs",
        "the crumbs",
        "crumbs were floating",
        "crumbs were floating everywhere",
        "the crumbs were floating around",
        "the crumbs floated",
        "crumbs went everywhere",
        "crumbs got everywhere",
        "the crumbs could get in the switches",
        "the crumbs could get in the machines",
        "crumbs could get in the switches",
        "crumbs could break the switches",
        "the crumbs could break the switches",
        "the crumbs could break something",
        "the crumbs could break the spaceship",
        "the crumbs could break the spacecraft",
        "it could break the spaceship",
        "it could break the switches",
        "it could mess up the switches",
        "it could mess up the spaceship",
        "it was falling apart",
        "it was too crumbly",
        "it was crumbly",
        "bits were floating around",
        "little pieces were floating around",
      ],
      mustInclude:
        "Says that crumbs or bits came off it or floated about, or that it could spoil the switches or the spacecraft. Only saying that it was dangerous, or that it was a secret, is close.",
      commonMistakes: [
        "it tasted bad",
        "they were full",
        "it was a secret",
        "they got in trouble",
        "he wanted to save it",
      ],
    },
    hint: "Find out what came off the sandwich. Then find out what that could do.",
    answer:
      "It made crumbs, and in space they don't fall down. They float about, and they could get inside the switches and stop them from working.",
    lesson: {
      open: "One small lunch caused a lot of trouble here. I'll read you what happened, a part at a time.",
      openAgain:
        "Here is another way. Think of a row of dominoes. One thing tips over the next one, and that tips over another. Start at the end of the row and walk back, and at each step ask what pushed this one over.",
      steps: [
        {
          ask: {
            say: "What came off the sandwich when he took a bite?",
            passage: "Crumbs floated off in every direction.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "crumbs",
                "the crumbs",
                "crumbs did",
                "crumbs came off",
                "lots of crumbs",
                "bread crumbs",
                "some crumbs",
                "it was crumbs",
                "bits of bread",
                "pieces of bread",
                "little pieces of bread",
                "little bits",
              ],
              mustInclude: "Says crumbs, or bits of the sandwich.",
              commonMistakes: ["the beef", "the lid", "a switch", "nothing"],
            },
          },
          hint: "You leave some on your plate when you eat toast.",
          answer: "Crumbs came off it, and off they went in every direction.",
        },
        {
          ask: {
            say: "At your table, crumbs fall on the floor. What do they do in space?",
            expected: {
              kind: "phrase",
              accept: [
                "they float",
                "float",
                "floating",
                "they float around",
                "float around",
                "they float away",
                "float away",
                "they float up",
                "they float everywhere",
                "they just float",
                "they fly around",
                "they fly away",
                "they go everywhere",
                "they go all over",
                "they stay in the air",
                "they don't fall",
              ],
              mustInclude:
                "Says they float or fly about, go everywhere, or don't fall.",
              commonMistakes: ["they fall down", "they melt", "they disappear"],
            },
          },
          hint: "Nothing in a spacecraft drops to the floor, not even a sock.",
          answer:
            "They float. You can't sweep them up, and they can drift into anything.",
        },
        {
          ask: {
            say: "What could happen if some of them got into the switches?",
            passage:
              "Crumbs like that can get inside the switches and stop them from working.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "the switches could stop working",
                "the switches would stop working",
                "the switches won't work",
                "the switches wouldn't work",
                "they could stop working",
                "they would stop working",
                "they stop working",
                "they won't work",
                "they wouldn't work",
                "it stops working",
                "it would stop working",
                "it could stop working",
                "it wouldn't work",
                "it won't work",
                "they could break",
                "they would break",
                "it could break",
                "it would break",
                "the switches could break",
                "the switches would break",
                "the spaceship could break",
                "the spaceship could crash",
                "they could crash",
                "it could crash",
                "they could get stuck",
              ],
              mustInclude:
                "Says that something could stop working, break, get stuck or crash.",
              commonMistakes: [
                "nothing",
                "they would get dirty",
                "somebody eats them",
              ],
            },
          },
          hint: "Listen to the end of that sentence again. Would you want it to happen while you were up there?",
          answer:
            "The switches could stop working. That is why one sandwich was such a big problem.",
        },
      ],
    },
    checks: [
      {
        say: "Why was the town clock running slow?",
        passage:
          "The town clock ran slow all week. The baker opened in the afternoon. The school bell rang at bedtime. On Sunday, a woman climbed the tower with her tools. A pair of owls had built a big nest on the long hand, and it was so heavy that the hand could hardly go up. She put her tools away, and hung out a sign. It said, “Back on time in June.”",
        expected: {
          kind: "open",
          accept: [
            "there was a nest on it",
            "there was a nest",
            "there was an owl nest on it",
            "there was a nest on the hand",
            "there was a nest on the long hand",
            "there was a big nest on the clock",
            "there was a nest on the clock",
            "because of the nest",
            "because of the owls",
            "the owls",
            "the nest",
            "a nest",
            "an owl's nest",
            "the nest was too heavy",
            "the nest was heavy",
            "owls made a nest on it",
            "owls built a nest on it",
            "the owls built a nest on it",
            "the owls made a nest on it",
            "the owls made a nest on the hand",
            "some owls were living on it",
            "the hand was too heavy",
            "the owls were sitting on it",
          ],
          mustInclude:
            "Says there was a nest or owls on it, or that the hand was too heavy to go up.",
          commonMistakes: [
            "it was old",
            "it needed new batteries",
            "it was sunday",
            "the woman broke it",
          ],
        },
      },
      {
        say: "Why was the first bubble gum pink?",
        passage:
          "In 1928, a man at a candy factory was trying out recipes for gum. After many tries, he made some that could blow big bubbles. There was just one problem. The gum was a dull gray color. He wanted it to look better, and the only color he could find in the factory was pink. In it went. The first batch sold out in one day, and most bubble gum has been pink ever since.",
        expected: {
          kind: "open",
          accept: [
            "it was the only color they had",
            "it was the only color he had",
            "it was the only color he could find",
            "that was the only color they had",
            "that was the only color he had",
            "that's the only color he had",
            "that was all they had",
            "that was all he had",
            "it was all they had",
            "it was all he had",
            "they only had pink",
            "he only had pink",
            "he only found pink",
            "he only could find pink",
            "he could only find pink",
            "there was only pink",
            "they didn't have any other colors",
            "he didn't have any other colors",
            "there were no other colors",
            "the only color in the factory was pink",
          ],
          mustInclude:
            "Says pink was the only color he had or could find. Only saying that gray looked bad, or that he wanted it to look better, is close.",
          commonMistakes: [
            "he liked pink",
            "pink tastes good",
            "kids like pink",
            "it had strawberries in it",
          ],
        },
      },
    ],
    samples: {
      right: [
        "it was making crumbs all over",
        "because the crumbs could break the spaceship",
        "the little pieces were floating and they could get in the buttons",
        "um cause when he took a bite it all went floating around and it could like go in the switches and then they can't work",
      ],
      wrong: [
        "he didn't like it",
        "they were saving it for dinner",
        "because the beef was cold",
      ],
    },
  },
  {
    id: "main-idea-5-004",
    skill: "main-idea",
    level: 5,
    ...tapAsk(
      "What is the lesson of this story?",
      [
        "The strongest one always wins in the end.",
        "It is best to do your work before you eat.",
        "*When nobody shares, everybody can lose.",
        "You can't trust anybody who is polite.",
      ],
      {
        passage:
          "Two beetles found the same ripe pear. One grabbed the top, and the other grabbed the bottom. “Mine,” said one. “Mine,” said the other. They pulled all day, and neither would let go. A line of ants came by and asked, very politely, if anybody was using the middle. By evening, one beetle had the stem, and the other had a bit of skin.",
      }
    ),
    otherWay:
      "The beetles went to bed hungry that night. What should they have learned?",
    hint: "There was plenty of pear for two. Look at what each beetle had by evening, and ask why.",
    answer:
      "When nobody shares, everybody can lose. There was enough pear for both of them, but they were so busy pulling that they got none.",
    lesson: {
      open: "A story like this one is called a fable. It is short, it has animals in it, and it wants to teach us something. Let's see what these two did wrong.",
      openAgain:
        "Here is another way. Pretend that the whole day starts over, and you can whisper one piece of advice in somebody's ear. The advice that would make things turn out better is the lesson.",
      steps: [
        {
          ask: tapAsk(
            "What did each beetle want?",
            ["*the whole pear", "some new friends", "a line of ants"],
            {
              passage:
                "“Mine,” said one. “Mine,” said the other. They pulled all day, and neither would let go.",
              hearFirst: true,
            }
          ),
          hint: "What does somebody mean when they shout mine?",
          answer:
            "Each beetle wanted the whole pear, and wouldn't let go of it.",
        },
        {
          ask: tapAsk(
            "How much of the good part did the beetles get?",
            ["all of it", "half of it", "*none of it"],
            {
              passage:
                "By evening, one beetle had the stem, and the other had a bit of skin.",
              hearFirst: true,
            }
          ),
          hint: "Would you call a stem the good part?",
          answer: "None of it. The ants had gone off with the middle.",
        },
        {
          ask: tapAsk(
            "What could the beetles have done that morning, so that both had a good dinner?",
            [
              "pulled a bit harder on it",
              "*split the pear in two",
              "asked for a second stem",
            ]
          ),
          hint: "One pear is a lot of food for a beetle.",
          answer:
            "They could have split the pear in two. Then each of them would have had plenty.",
        },
      ],
    },
    prove: tapAsk(
      "Here is a new fable. What is its lesson?",
      [
        "Being small is better than being tall.",
        "*Doing a thing is better than bragging.",
        "It is good to tell your friends the truth.",
        "You should eat before the sun goes down.",
      ],
      {
        passage:
          "Every day, Heron told the whole pond how well he could fish. He told the frogs. He told the ducks. He told them how many he could catch, and how big they were. When the sun went down, Heron still had no dinner. Next to him sat a small blue bird who hadn't said one word all day. She had caught nine.",
      }
    ),
    checks: [
      tapAsk(
        "What does this fable teach us?",
        [
          "*Slow, careful work is worth the time.",
          "A rabbit should never go near a river.",
          "It is no good to build things in spring.",
          "Old friends are better than new friends.",
        ],
        {
          passage:
            "Mole was building a bridge. He tapped every stone twice, and it took him a month. Rabbit built hers in one afternoon, and had time left for a nap. Then the spring rain came, and the river rose. On Sunday, Rabbit knocked on Mole's door. “May I use your bridge?” she asked. “Mine has gone to sea.”",
        }
      ),
      tapAsk(
        "What is the lesson of this one?",
        [
          "The long way is always the best way home.",
          "A small boat is much safer than a big one.",
          "It is not polite to talk to a busy whale.",
          "*It is smart to ask when you don't know.",
        ],
        {
          passage:
            "Captain Goose was lost in the fog, but she didn't want to say so. “We're taking the long way,” she told the crew. They took the long way for three days. At last, the smallest duck leaned over the side and spoke to a whale. The harbor was right behind them. “It was there all along,” said the whale. “Nobody asked me.”",
        }
      ),
      tapAsk(
        "What can we learn from this fable?",
        [
          "It is wise to buy the shiniest food.",
          "Goats know more than any other animal.",
          "*You can't judge a thing by its outside.",
          "Something that is free is never any good.",
        ],
        {
          passage:
            "Nobody at the market wanted the lumpy brown melon. It sat all week next to the shiny red apples, and people laughed at it. On Friday, a goat took it home for nothing. When she cut it open, it was gold inside, and as sweet as honey. The next week, everybody wanted a lumpy one.",
        }
      ),
    ],
  },
  {
    id: "main-idea-5-005",
    skill: "main-idea",
    level: 5,
    ...tapAsk(
      "What is the best title for this passage?",
      [
        "A Beak for Scraping Coral",
        "*The Fish Who Makes Beaches",
        "Fun Things to Do at the Beach",
        "All About Life in the Sea",
      ],
      {
        passage:
          "If you lie down on a white beach on a warm island, you may be lying on fish poop. Parrotfish have hard beaks, and they scrape their food off the coral. Bits of the coral go down too. The fish grind it all up, and what comes out at the other end is clean white sand. One big parrotfish can make hundreds of pounds of it in a year.",
      }
    ),
    otherWay:
      "You are putting this passage in a book, and it needs a name at the top. Which name fits all of it?",
    hint: "One title is only about a small part, and one is about much too much. Look for the one that has the fish and the sand in it.",
    answer:
      "The Fish Who Makes Beaches. The whole passage tells how sand comes out of a parrotfish. The beak is only one part of that.",
    lesson: {
      open: "Get ready, because this one is a bit gross, and it is all true. I'll read you some of it, and then we'll find its title.",
      openAgain:
        "Here is another way. A title is like a lid on a jar. If the lid is too small, some of the passage won't fit under it. If the lid is too big, it wobbles. Hold each title over the whole passage and see.",
      steps: [
        {
          ask: tapAsk(
            "What goes into a parrotfish along with its food?",
            ["pieces of shell", "drops of rain", "*bits of coral"],
            {
              passage:
                "Parrotfish have hard beaks, and they scrape their food off the coral. Bits of the coral go down too.",
              hearFirst: true,
            }
          ),
          hint: "What is its food growing on?",
          answer: "Bits of coral go in, because it scrapes so hard.",
        },
        {
          ask: tapAsk(
            "And what comes out at the other end?",
            ["*white sand", "green plants", "little fish"],
            {
              passage:
                "The fish grind it all up, and what comes out at the other end is clean white sand.",
              hearFirst: true,
            }
          ),
          hint: "You can build a castle with it.",
          answer: "White sand comes out. The fish is a kind of sand machine.",
        },
        {
          ask: tapAsk("So what does the whole passage explain?", [
            "how to build a sand castle",
            "*where some sand comes from",
            "why fish live near islands",
          ]),
          hint: "Think of the coral going in, and of what came out.",
          answer:
            "It explains where some sand comes from. A good title has to be about that.",
        },
      ],
    },
    prove: tapAsk(
      "What is the best title for this story?",
      [
        "What to Wear in the Wind",
        "A Day in the Life of a Horse",
        "Farmer Bell Rides a Train",
        "*The Hat That Went Traveling",
      ],
      {
        passage:
          "The wind took Farmer Bell's hat on Monday morning. It sat on a horse until lunch. It spent the night on top of a church, and then a week on a ferry, where the captain wore it. In June, Farmer Bell saw it from the window of a train. It was on a scarecrow, a long way from home. It looked so happy there that he only waved.",
      }
    ),
    checks: [
      tapAsk(
        "This passage needs a title. Which one is best?",
        [
          "How Tomatoes Grow in Ohio",
          "When You Should See a Doctor",
          "*When Tomatoes Were Medicine",
          "The Best Food for a Picnic",
        ],
        {
          passage:
            "In the 1830s, a doctor in Ohio had an odd idea. He told people that tomatoes could fix a bad stomach. Soon, shops were selling tomatoes as a medicine. There were even tomato pills. Sadly, they didn't make anybody better, and after some years people stopped buying them. The pills went away. The tomatoes, as you may have noticed, did not.",
        }
      ),
      tapAsk(
        "Which title goes best with this story?",
        [
          "*The Dragon Who Loved Books",
          "How a Knight Fights Dragons",
          "The Coldest Winter of All",
          "A Chair Next to the Window",
        ],
        {
          passage:
            "In March, a dragon joined the library. She was very careful. She turned the pages with a feather, and she held her breath near the paper. When winter came, everybody wanted the chair next to hers, because it was the warmest. By spring, she had read every book about knights. “They never ask our side of it,” she said.",
        }
      ),
      tapAsk(
        "What would be the best title for this true story?",
        [
          "The Streetcars of New York",
          "Why Snow Sticks to Glass",
          "How to Drive in a Snowstorm",
          "*A Good Idea on a Snowy Day",
        ],
        {
          passage:
            "On a snowy day in New York, more than 100 years ago, Mary Anderson was riding in a streetcar. The driver couldn't see through the snow on the glass, so he kept stopping to wipe it. Mary drew a plan for a rubber blade on a long arm. The driver could work it with a handle from inside. People told her that it would never sell. Now nearly every car has one.",
        }
      ),
    ],
  },
  {
    id: "main-idea-6-003",
    skill: "main-idea",
    level: 6,
    ...tapAsk(
      "Which sentence tells the main idea of this passage?",
      [
        "*Pacific sailors found their way by watching nature.",
        "Sailors could feel the waves even when it was dark.",
        "The Pacific is the biggest and deepest ocean of all.",
        "Some birds fly back to the land when the sun sets.",
      ],
      {
        passage:
          "Long ago, people sailed across the huge Pacific Ocean with no maps and no compass. They knew which stars came up over which islands. They could feel how the waves bumped the boat, even in the dark. At sunset they followed certain birds, because those birds sleep on land. That is how they found islands that were only specks in the sea.",
      }
    ),
    otherWay:
      "The stars, the waves and the birds are all in this passage. Which sentence has room for all three?",
    hint: "Two of the choices are only about one small thing each. Look for the one that covers the stars, the waves and the birds.",
    answer:
      "Pacific sailors found their way by watching nature. The stars, the waves and the birds are three ways they did it.",
    lesson: {
      open: "Imagine the biggest ocean in the world, and not one sign to tell you where to go. I'll read you how people did it.",
      openAgain:
        "Here is another way. Think of an umbrella with some people under it. The small facts are the people, and the main idea is the umbrella. It has to be wide enough to cover all of them, and not so wide that it covers the whole street.",
      steps: [
        {
          ask: tapAsk(
            "What did these sailors not have with them?",
            ["a boat or a sail", "*a map or a compass", "a friend or a crew"],
            {
              passage:
                "Long ago, people sailed across the huge Pacific Ocean with no maps and no compass.",
              hearFirst: true,
            }
          ),
          hint: "Listen for the two things that come after the word no.",
          answer:
            "They had no maps and no compass. So how did they know where to go?",
        },
        {
          ask: tapAsk(
            "How did the birds help?",
            [
              "They woke the sailors up.",
              "They gave them some food.",
              "*They showed them the way.",
            ],
            {
              passage:
                "At sunset they followed certain birds, because those birds sleep on land.",
              hearFirst: true,
            }
          ),
          hint: "Where were the birds going? And where did the sailors want to go?",
          answer:
            "They showed them the way to land, because they were going there to sleep.",
        },
        {
          ask: tapAsk(
            "Stars, waves and birds. What do all three do in this passage?",
            [
              "*They help the boats get there.",
              "They make the trip more fun.",
              "They tell people it is late.",
            ]
          ),
          hint: "Think of a map. What is it for?",
          answer:
            "They all help the boats get there. That is what the whole passage is about.",
        },
      ],
    },
    prove: tapAsk(
      "This passage is about sharks. Which sentence tells its main idea?",
      [
        "The dinosaurs came along after the first sharks.",
        "Sharks are the most dangerous animals in the sea.",
        "*Sharks have been around for a very long time.",
        "A Greenland shark can live for hundreds of years.",
      ],
      {
        passage:
          "There were sharks in the sea before there were any trees on the land. The dinosaurs came along later. Then the dinosaurs were gone, and the sharks were still there. They have swum through ice ages and hot times. Even a single shark can be old. A Greenland shark can live for hundreds of years, so one that is swimming today may be older than the United States.",
      }
    ),
    checks: [
      tapAsk(
        "Three young people are in this passage. Which sentence tells its main idea?",
        [
          "Earmuffs were first made with wire and some fur.",
          "Every great idea comes from somebody who is young.",
          "An old bicycle can be turned into a windmill.",
          "*You don't have to grow up to invent something.",
        ],
        {
          passage:
            "Chester Greenwood was 15, and his ears were cold. He bent some wire, his grandmother sewed fur on it, and he had earmuffs. George Nissen was 16 when he saw some acrobats bounce in a net, and he got the idea for the trampoline. A boy in Malawi was 14 when he made a windmill out of old bicycle parts. It lit up his house.",
        }
      ),
      tapAsk(
        "This one is about fish on a coral reef. Which sentence tells its main idea?",
        [
          "A coral reef is the best place for a fish to live.",
          "*Big fish and little fish can help each other out.",
          "Big fish sometimes have to wait for their turn.",
          "A small striped fish will swim into a big mouth.",
        ],
        {
          passage:
            "On a coral reef, big fish line up at a special spot, like cars at a car wash. A small striped fish swims out and gets to work. It eats the itchy bugs off their skin. It even swims into their mouths to clean their teeth. A big fish could swallow it in one gulp, but it doesn't. One fish leaves clean, and the other one gets dinner.",
        }
      ),
      tapAsk(
        "This one is about unicorn horns. Which sentence tells its main idea?",
        [
          "*The famous unicorn horns were really whale teeth.",
          "A narwhal is a small whale that lives in the Arctic.",
          "Unicorns lived in the far north, a long time ago.",
          "One queen had a horn worth as much as a castle.",
        ],
        {
          passage:
            "Long ago, kings and queens paid a fortune for unicorn horns. One queen had a horn worth as much as a castle. The horns were long and white, with a twist. But there were no unicorns. The horns came from narwhals, small whales in the Arctic that have one very long tooth. The people who sold them did not always mention that.",
        }
      ),
    ],
  },
  {
    id: "main-idea-6-004",
    skill: "main-idea",
    level: 6,
    say: "What lesson did the big wheels learn? Say it in your own words.",
    otherWay:
      "The big wheels won't make that mistake again. What do they know now, that they didn't know before?",
    passage:
      "The big wheels in the tower clock were very proud, and they laughed at the smallest pin. “We do all the work,” they said. “You only sit there.” So one night, the pin went out for a walk. The wheels began to wobble. The clock struck 31, coughed twice and stopped. When the pin came back, nobody laughed. “Good morning, sir,” said the biggest wheel.",
    expected: {
      kind: "open",
      accept: [
        "everybody is important",
        "everyone is important",
        "everybody matters",
        "everyone matters",
        "everybody has a job",
        "everybody helps",
        "everyone helps",
        "you need everybody",
        "you need everyone",
        "they need the pin",
        "they needed the pin",
        "the pin is important",
        "the pin was important",
        "the pin matters",
        "the little pin was important",
        "small things are important",
        "little things are important",
        "even small things are important",
        "even little things are important",
        "small things matter",
        "little things matter",
        "even small things matter",
        "even the smallest one is important",
        "small people are important too",
        "don't make fun of people",
        "don't make fun of small people",
        "don't laugh at people",
        "don't laugh at others",
        "don't be mean to people",
        "don't be mean",
        "be nice to everybody",
        "be nice to everyone",
        "don't brag",
        "don't think you're better than other people",
        "you're not better than anybody else",
        "you can't do it all by yourself",
      ],
      mustInclude:
        "Says that small ones, or everybody, matter or are needed, or that you shouldn't laugh at, look down on or be mean to others, or brag. Only telling what happened, such as the clock stopped, is close.",
      commonMistakes: [
        "clocks can break",
        "don't go for a walk at night",
        "the clock stopped",
        "you should fix your clock",
        "be on time",
      ],
    },
    hint: "First they said one thing about the pin, and later they called it sir. What did they find out in between?",
    answer:
      "Even the smallest one can matter a lot, so don't laugh at anybody. Without that tiny pin, the whole clock stopped.",
    lesson: {
      open: "Somebody in this story gets a surprise, and it serves them right. I'll read it to you, a bit at a time.",
      openAgain:
        "Here is another way. Find the one who is wrong at the start of the story. Then look at how the story shows them. What they know at the end, and didn't know at the start, is the lesson.",
      steps: [
        {
          ask: {
            say: "At the start, what did the big wheels think of the pin?",
            passage: "“We do all the work,” they said. “You only sit there.”",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "it does nothing",
                "it doesn't do anything",
                "it didn't do anything",
                "that it does nothing",
                "that it doesn't do anything",
                "that it didn't do anything",
                "he does nothing",
                "he doesn't do anything",
                "he didn't do anything",
                "it was useless",
                "it's useless",
                "he was useless",
                "that it was useless",
                "it was lazy",
                "he was lazy",
                "it's lazy",
                "that it was lazy",
                "it's not important",
                "it wasn't important",
                "he wasn't important",
                "it doesn't matter",
                "it didn't help",
                "it doesn't help",
                "he doesn't help",
                "it doesn't work",
                "it just sits there",
              ],
              mustInclude:
                "Says it does nothing, doesn't help or work, is lazy or useless, or doesn't matter.",
              commonMistakes: [
                "it was nice",
                "it was the best",
                "they were scared of it",
                "it was their friend",
              ],
            },
          },
          hint: "They said they do all the work. So how much work is left for the pin?",
          answer:
            "They thought that it did nothing at all, and that they didn't need it.",
        },
        {
          ask: {
            say: "What happened to the clock while the pin was out?",
            passage:
              "The wheels began to wobble. The clock struck 31, coughed twice and stopped.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "it stopped",
                "it stopped working",
                "the clock stopped",
                "the clock stopped working",
                "it broke",
                "the clock broke",
                "it got broken",
                "it went wrong",
                "it went crazy",
                "it got messed up",
                "it was messed up",
                "it fell apart",
                "it wobbled",
                "it started to wobble",
                "the wheels wobbled",
                "it didn't work",
                "it didn't work anymore",
                "it struck 31",
                "it coughed",
                "it coughed and stopped",
              ],
              mustInclude:
                "Says it went wrong in some way: it wobbled, struck 31, coughed, broke or stopped.",
              commonMistakes: [
                "nothing",
                "it was fine",
                "it worked better",
                "it went for a walk",
              ],
            },
          },
          hint: "Have you ever heard a clock strike 31?",
          answer:
            "It went wrong, and then it stopped. The pin had been holding something in place all along.",
        },
        {
          ask: {
            say: "Why was the biggest wheel so polite when the pin came home?",
            expected: {
              kind: "open",
              accept: [
                "it needed the pin",
                "he needed the pin",
                "they needed the pin",
                "they need the pin",
                "they needed it",
                "they needed him",
                "it needs the pin",
                "he needs the pin",
                "the clock doesn't work without it",
                "the clock didn't work without it",
                "the clock won't work without it",
                "they can't work without it",
                "they couldn't work without it",
                "it was sorry",
                "he was sorry",
                "they were sorry",
                "they felt bad",
                "he felt bad",
                "so it wouldn't leave again",
                "so it doesn't leave again",
                "so he won't leave again",
                "they found out it was important",
                "the pin was important",
                "it knew the pin was important",
              ],
              mustInclude:
                "Says they needed it, that the clock can't work without it, that it is important, that they were sorry, or that they didn't want it to leave again.",
              commonMistakes: [
                "it was morning",
                "the pin got bigger",
                "it was a king",
              ],
            },
          },
          hint: "Think about the night they'd just had, all on their own.",
          answer:
            "Now it knew how much they needed the pin. It is a tiny thing, and the whole clock hangs on it.",
        },
      ],
    },
    checks: [
      {
        say: "What does this fable teach us? Say it in your own words.",
        passage:
          "Chipmunk found a pile of nuts. He stuffed them into his cheeks until his face was as wide as a plate. Then it began to rain, and he ran for home. But his head would not go in at the door. He pushed, and he pulled, and he sat outside in the rain. At last he spat out half of the nuts and walked in. “Half is plenty,” he said.",
        expected: {
          kind: "open",
          accept: [
            "don't be greedy",
            "not to be greedy",
            "you shouldn't be greedy",
            "being greedy is bad",
            "it's bad to be greedy",
            "don't take too much",
            "don't take too many",
            "not to take too much",
            "you shouldn't take too much",
            "don't take more than you need",
            "only take what you need",
            "just take what you need",
            "take only what you need",
            "take what you need",
            "you don't need so much",
            "you don't need that much",
            "you don't need everything",
            "you don't need it all",
            "don't try to take everything",
            "don't try to carry too much",
            "too much is bad",
            "too much is not good",
            "having too much can be a problem",
            "a little is enough",
            "half is enough",
            "be happy with what you have",
          ],
          mustInclude:
            "Says not to be greedy or take too much, or that you only need some. Only telling what happened to Chipmunk, or only saying to come in out of the rain, is close.",
          commonMistakes: [
            "nuts are good",
            "don't go out in the rain",
            "get a bigger door",
            "chew your food",
          ],
        },
      },
      {
        say: "What is the lesson of this story? Say it in your own words.",
        passage:
          "Otter broke the captain's cup. “The wind did it,” he said. So the captain shut every window, and it got very hot. “I mean, it was a wave,” said Otter. So everybody had to put on raincoats. By dinner, the whole crew was sitting in the dark, dripping. “It was me,” said Otter. “Oh,” said the captain, and he opened a window. “Is that all?”",
        expected: {
          kind: "open",
          accept: [
            "tell the truth",
            "always tell the truth",
            "you should tell the truth",
            "you should always tell the truth",
            "just tell the truth",
            "it's better to tell the truth",
            "telling the truth is better",
            "tell the truth right away",
            "tell the truth the first time",
            "don't lie",
            "you shouldn't lie",
            "never lie",
            "not to lie",
            "lying is bad",
            "lying makes it worse",
            "lies make it worse",
            "lying makes things worse",
            "don't tell lies",
            "don't make up stories",
            "be honest",
            "you should be honest",
            "always be honest",
            "say it if you did it",
            "say when you did something",
            "say when it was you",
            "just say you did it",
            "don't blame other things",
            "don't blame somebody else",
            "admit it when you do something wrong",
          ],
          mustInclude:
            "Says to tell the truth or own up, or that lying or blaming something else makes things worse. Only telling what happened is close.",
          commonMistakes: [
            "don't break cups",
            "be careful with cups",
            "close the windows",
            "wear a raincoat",
          ],
        },
      },
    ],
    samples: {
      right: [
        "even little things are important",
        "don't make fun of somebody because they're small",
        "that they actually needed him the whole time",
        "um like if you think somebody doesn't do anything maybe they do and you just don't know it so be nice",
      ],
      wrong: [
        "clocks are really old",
        "you shouldn't go out at night",
        "that thirty one is a big number",
      ],
    },
  },
  {
    id: "main-idea-6-005",
    skill: "main-idea",
    level: 6,
    say: "What is the main idea of this passage? Say it in one sentence.",
    otherWay:
      "You get one sentence to tell a friend what this passage says about goldfish. What do you tell them?",
    passage:
      "People say that a goldfish forgets everything in three seconds. The goldfish would like a word about that. In one study, goldfish learned to push a lever for food, and to do it at the right time of day. In another, a goldfish learned to drive. Its tank was on wheels, and the wheels went whichever way it swam. It drove across the room to get a treat.",
    expected: {
      kind: "open",
      accept: [
        "goldfish are smart",
        "goldfish are really smart",
        "goldfish are very smart",
        "goldfish are actually smart",
        "goldfish are smarter than you think",
        "goldfish are smarter than people think",
        "goldfish are smarter than we think",
        "goldfish are smarter than people say",
        "goldfish are clever",
        "a goldfish is smart",
        "a goldfish is smarter than you think",
        "how smart goldfish are",
        "goldfish can learn",
        "goldfish can learn things",
        "goldfish can learn stuff",
        "goldfish can learn a lot",
        "goldfish can learn a lot of things",
        "goldfish can remember",
        "goldfish can remember things",
        "goldfish can remember stuff",
        "goldfish don't forget everything",
        "goldfish don't forget things",
        "goldfish have a good memory",
        "goldfish have good memories",
        "goldfish can learn and remember",
        "goldfish can learn and remember things",
        "goldfish remember more than you think",
        "it's not true that goldfish forget everything",
        "people are wrong about goldfish",
        "goldfish aren't dumb",
      ],
      mustInclude:
        "Says that goldfish are smart, can learn or remember, or that people are wrong about them. Only saying that one drove or pushed a lever is close, and so is only naming goldfish.",
      commonMistakes: [
        "goldfish",
        "goldfish forget everything",
        "a goldfish drove a car",
        "fish like treats",
        "how to take care of a goldfish",
      ],
    },
    hint: "The passage starts with something people say. Do the lever and the driving show that it is true, or that it isn't?",
    answer:
      "Goldfish are smarter than people think. The lever and the driving are two facts that show how well they can learn and remember.",
    lesson: {
      open: "A small orange animal is about to prove a lot of people wrong. I'll read you some of it.",
      openAgain:
        "Here is another way. Go through the facts one at a time, and after each one say, so what? If all the facts give you the same answer, then that answer is the main idea.",
      steps: [
        {
          ask: {
            say: "What do people say about a goldfish?",
            passage:
              "People say that a goldfish forgets everything in three seconds.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "it forgets everything",
                "it forgets everything in three seconds",
                "they forget everything",
                "they forget everything in three seconds",
                "that it forgets everything",
                "that they forget everything",
                "it forgets",
                "they forget",
                "it forgets stuff",
                "they forget stuff",
                "it forgets things",
                "they forget things",
                "it can't remember",
                "it can't remember anything",
                "they can't remember",
                "they can't remember anything",
                "they can't remember things",
                "it has a bad memory",
                "they have a bad memory",
                "they have bad memories",
                "it only remembers for three seconds",
                "they only remember for three seconds",
              ],
              mustInclude: "Says it forgets, or can't remember.",
              commonMistakes: [
                "it is orange",
                "it can drive",
                "it is hungry",
                "it lives in a bowl",
              ],
            },
          },
          hint: "It is about how good its memory is.",
          answer:
            "They say that it forgets everything in three seconds. Let's see if that is true.",
        },
        {
          ask: {
            say: "One goldfish had a tank on wheels. What did it learn to do?",
            passage:
              "Its tank was on wheels, and the wheels went whichever way it swam. It drove across the room to get a treat.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "drive",
                "to drive",
                "it learned to drive",
                "driving",
                "drive it",
                "drive the tank",
                "drive its tank",
                "to drive the tank",
                "it can drive",
                "it drove",
                "drive a car",
                "drive around",
                "drive across the room",
                "drive to get a treat",
                "steer",
                "to steer",
                "steer it",
                "move the tank",
                "get a treat",
                "go get a treat",
              ],
              mustInclude:
                "Says drive, steer or move the tank, or go and get a treat.",
              commonMistakes: ["swim", "forget", "sleep", "push a lever"],
            },
          },
          hint: "Grown-ups do it, and they sit behind a wheel.",
          answer: "It learned to drive, and it took itself to a treat.",
        },
        {
          ask: {
            say: "Pretend that it did forget everything in three seconds. How would its driving lessons go?",
            expected: {
              kind: "open",
              accept: [
                "it would forget how",
                "it would forget how to drive",
                "it would forget how to do it",
                "it would forget what it learned",
                "it would forget it all",
                "it would keep forgetting",
                "it would just forget",
                "it would never learn",
                "it would never learn to drive",
                "it wouldn't learn",
                "it wouldn't learn anything",
                "it couldn't learn",
                "it couldn't learn to drive",
                "it can't learn",
                "it wouldn't know how",
                "it wouldn't know how to drive",
                "it wouldn't remember how",
                "it wouldn't remember",
                "it would have to start over",
                "it would have to start again",
                "it would have to start over every time",
                "it would crash",
                "it wouldn't work",
                "bad",
                "really bad",
                "they would go badly",
              ],
              mustInclude:
                "Says it would keep forgetting, would have to start over, couldn't learn to drive, or that the lessons would go badly.",
              commonMistakes: ["good", "it would drive fast", "it would swim"],
            },
          },
          hint: "Think of learning to ride a bike, if every few seconds you had never heard of bikes.",
          answer:
            "No. To learn something, you have to remember it. So what people say about them can't be right.",
        },
      ],
    },
    checks: [
      {
        say: "This passage is about a desert and a rain forest. What is its main idea? Say it in one sentence.",
        passage:
          "Every year, the wind picks up dust from the Sahara, a huge dry desert in Africa. It carries the dust across a whole ocean, for thousands of miles. Some of it falls on the Amazon rain forest, on the other side. There is something in that dust that plants need to grow. So one of the greenest places on Earth gets help from one of the driest.",
        expected: {
          kind: "open",
          accept: [
            "the desert helps the rain forest",
            "the desert helps the rain forest grow",
            "a desert helps the rain forest",
            "a desert helps a rain forest",
            "the sahara helps the rain forest",
            "the sahara helps the amazon",
            "the sahara helps the amazon grow",
            "desert dust helps the rain forest",
            "desert dust helps the rain forest grow",
            "desert dust helps plants grow",
            "dust from the desert helps the rain forest",
            "dust from the desert helps the rain forest grow",
            "dust from the desert helps plants grow",
            "dust from the sahara helps the rain forest",
            "dust from the sahara helps the rain forest grow",
            "dust from the sahara helps the amazon",
            "dust from the sahara helps the amazon grow",
            "the dust helps the plants grow",
            "the dust helps the rain forest",
            "the dust helps the rain forest grow",
            "dust helps the rain forest grow",
            "dust helps plants grow",
            "how dust helps the rain forest",
            "how the desert helps the rain forest",
            "how the dust helps the rain forest",
          ],
          mustInclude:
            "Says that the desert or its dust helps the rain forest or its plants. Only saying that the wind carries dust a long way, or only naming the places, is close.",
          commonMistakes: [
            "deserts",
            "the desert is dry",
            "the wind is strong",
            "dust is bad for you",
            "it rains a lot in the forest",
          ],
        },
      },
      {
        say: "Some toys got lost in this one. What is the main idea? Say it in one sentence.",
        passage:
          "In 1992, a ship in a storm lost thousands of bath toys in the Pacific Ocean. Yellow ducks, blue turtles, green frogs and red beavers floated away. For years, people found them on beaches, some of them thousands of miles away. They wrote down where and when. Scientists used all those notes to learn how water moves around in the sea.",
        expected: {
          kind: "open",
          accept: [
            "lost toys helped scientists",
            "the lost toys helped scientists",
            "the toys helped scientists",
            "the toys helped the scientists",
            "toys helped scientists",
            "bath toys helped scientists",
            "the bath toys helped scientists",
            "the toys helped scientists learn",
            "toys helped scientists learn",
            "the toys helped scientists learn about the ocean",
            "the toys helped scientists learn about the sea",
            "the toys helped scientists learn how water moves",
            "toys helped scientists learn about the ocean",
            "toys helped scientists learn about the sea",
            "toys helped scientists learn how water moves",
            "bath toys helped scientists learn about the ocean",
            "bath toys helped scientists learn about the sea",
            "bath toys helped scientists learn how water moves",
            "scientists learned about the ocean from toys",
            "scientists learned about the ocean from bath toys",
            "scientists learned how water moves from toys",
            "scientists used toys to learn about the ocean",
            "scientists used toys to learn about the sea",
            "scientists used toys to learn how water moves",
            "how toys helped scientists",
            "the toys showed how water moves",
            "the toys showed how the sea moves",
          ],
          mustInclude:
            "Says that the toys helped scientists or people learn, or showed how water moves. Only saying that toys were lost, or were found on beaches, is close.",
          commonMistakes: [
            "toys",
            "ducks are yellow",
            "a ship was in a storm",
            "ships should be careful",
            "how to make bath toys",
          ],
        },
      },
    ],
    samples: {
      right: [
        "goldfish are way smarter than people think",
        "it's not true that they forget everything",
        "that goldfish can learn how to do stuff",
        "okay so everybody thinks they're dumb but um they can learn like driving and they remember it",
      ],
      wrong: [
        "goldfish forget everything",
        "it's about a tank with wheels",
        "how to feed your fish",
      ],
    },
  },
  {
    id: "vocabulary-5-003",
    skill: "vocabulary",
    level: 5,
    ...tapAsk("You know the word judge. So what does misjudge mean?", [
      "to judge it one more time",
      "to judge it before the rest",
      "to stop judging it at all",
      "*to judge it the wrong way",
    ]),
    otherWay:
      "The cat misjudged the jump, and landed in the fish tank. What does misjudge mean?",
    hint: "Think of a mistake. What does it have in common with this word, at the front?",
    answer:
      "To misjudge is to judge something the wrong way. The first three letters of the word mean that something went wrong.",
    lesson: {
      open: "Some words carry a little warning at the front. Once you know it, you can work out lots of new words.",
      openAgain:
        "Here is another way. Cover the first three letters with your finger, and look at the word that is left. Do you know that one? Now take your finger away. It's the same word, but this time somebody made a mess of it.",
      steps: [
        {
          ask: tapAsk("You misplaced your shoe. Where is it?", [
            "*somewhere it shouldn't be",
            "on your foot, as always",
            "on the shelf for shoes",
          ]),
          hint: "You are walking around the house in one sock.",
          answer:
            "It is somewhere it shouldn't be. You put it in the wrong place.",
        },
        {
          ask: tapAsk(
            "I misheard you. I thought you said goat, but you said boat. What did I do?",
            [
              "I heard you two times.",
              "*I heard you wrong.",
              "I heard you first.",
            ]
          ),
          hint: "Did I end up with the right word in my head?",
          answer: "I heard you wrong. I got a goat, and you meant a boat.",
        },
        {
          ask: tapAsk(
            "Misplace, mishear and mistake all start the same way. What does that start tell you?",
            [
              "that it happened again",
              "that it happened early",
              "*that it went badly",
            ]
          ),
          hint: "Think of the lost shoe, and of the goat.",
          answer:
            "It tells you that it went badly, or was done wrong. So now you can work out what it does to judge.",
        },
      ],
    },
    prove: tapAsk("Now a new word. What does mistreat mean?", [
      "to give somebody a treat",
      "*to treat somebody badly",
      "to treat somebody twice",
      "to treat somebody first",
    ]),
    checks: [
      tapAsk("What does misread mean?", [
        "*to read it incorrectly",
        "to read it one more time",
        "to read it out loud",
        "to read it in advance",
      ]),
      tapAsk("What does misuse mean?", [
        "to use all of it up",
        "to use it once more",
        "*to use it wrongly",
        "to use it too soon",
      ]),
      tapAsk("What does mislead mean?", [
        "to lead people back home again",
        "*to lead people the wrong way",
        "to lead people by the hand",
        "to lead people once more",
      ]),
    ],
  },
  {
    id: "vocabulary-5-004",
    skill: "vocabulary",
    level: 5,
    ...tapAsk("You know the word pay. So what does prepay mean?", [
      "to pay for it twice",
      "*to pay ahead of time",
      "to pay much too little",
      "to not pay for it at all",
    ]),
    otherWay:
      "You can prepay for the boat ride today, and then ride on Saturday. What does prepay mean?",
    hint: "Think of preschool. Does it come before the rest of school, or after it?",
    answer:
      "To prepay is to pay ahead of time. The first three letters of the word mean before.",
    lesson: {
      open: "A few letters at the front can turn a word around. Let's look at two kinds, and what each of them does.",
      openAgain:
        "Here is another way. Take the word apart like two blocks. The big block is a word you know. The small block at the front changes it. Say what the big block means, and then ask what the small one does to it.",
      steps: [
        {
          ask: tapAsk("You buy some precooked rice. When was it cooked?", [
            "*before you bought it",
            "while you were eating",
            "it was never cooked",
          ]),
          hint: "At home, you only have to warm it up.",
          answer:
            "It was cooked before you bought it. The start of the word, pre, means before.",
        },
        {
          ask: tapAsk(
            "Two friends disagree about a movie. Do they think the same thing?",
            [
              "Yes, just the same thing.",
              "Yes, but a little later.",
              "*No, they don't agree on it.",
            ]
          ),
          hint: "One says it was great, and the other one fell asleep.",
          answer:
            "No, they don't. The start of the word, dis, turns it around, a bit like not.",
        },
        {
          ask: tapAsk(
            "Which word means to look at something before it comes out?",
            ["review", "*preview", "interview"]
          ),
          hint: "Which start means before?",
          answer:
            "It is preview. You view it before other people do. In the same way, you can pay for something before you get it.",
        },
      ],
    },
    prove: tapAsk("Here is another word. What does distrust mean?", [
      "to trust somebody again",
      "to trust somebody first",
      "to trust somebody a lot",
      "*to not trust somebody",
    ]),
    checks: [
      tapAsk("What does it mean to preheat the oven?", [
        "to let the oven cool down",
        "to heat the oven up again",
        "*to heat it before you bake",
        "to heat it for much too long",
      ]),
      tapAsk("What does disconnect mean?", [
        "*to take two things apart",
        "to join two things again",
        "to join two things early",
        "to join two things badly",
      ]),
      tapAsk("What does disobey mean?", [
        "to do as you're told twice",
        "*to not do as you're told",
        "to do it before you're told",
        "to tell others what to do",
      ]),
    ],
  },
  {
    id: "vocabulary-5-005",
    skill: "vocabulary",
    level: 5,
    ...tapAsk(
      "The current pulled our little boat out to sea. What does current mean here?",
      [
        "*water that is moving",
        "happening right now",
        "power inside a wire",
        "a rope with a hook",
      ]
    ),
    otherWay:
      "The swimmers stayed near the beach, because the current was strong that day. What does current mean here?",
    hint: "This word has more than one meaning. Look at what it did to the boat. What could do that?",
    answer:
      "Here, a current is water that is moving. The word can also mean happening now, but that wouldn't pull a boat anywhere.",
    lesson: {
      open: "Some words have two jobs, or even three. You find out which job they're doing by looking at the other words around them.",
      openAgain:
        "Here is another way. Take each meaning, and put it into the sentence where the word was. Then listen to it. A wrong meaning makes the sentence sound silly, and the right one makes it work.",
      steps: [
        {
          ask: tapAsk(
            "Our little boat was pulled out to sea. Where was the thing that pulled it?",
            ["up in the sky", "*down in the sea", "back on the sand"]
          ),
          hint: "A boat isn't in the air, and it isn't on the beach.",
          answer: "It was down in the sea, all around the boat.",
        },
        {
          ask: tapAsk(
            "My current favorite food is soup. When is soup my favorite?",
            ["*these days", "long ago", "next year"]
          ),
          hint: "Ask me today, and what will I say?",
          answer:
            "These days. In that sentence, current means happening now. So it is the same word, with another job.",
        },
        {
          ask: tapAsk(
            "Try that meaning on the boat. The happening now pulled our boat out to sea. Does it work?",
            [
              "Yes, it sounds just right.",
              "Yes, but only for big boats.",
              "*No, it makes no sense there.",
            ]
          ),
          hint: "Say it out loud. Would anybody ever say that?",
          answer:
            "No, it makes no sense there. So the boat needs the other meaning, the one about the sea.",
        },
      ],
    },
    prove: tapAsk(
      "The wizard drew a key next to his map, to show what each little sign meant. What does key mean here?",
      [
        "a tool to open a lock",
        "a part of a piano",
        "*a list that explains",
        "a small sandy island",
      ]
    ),
    checks: [
      tapAsk(
        "The robot tried to scale the wall, but his wheels kept slipping back down. What does scale mean here?",
        [
          "find the weight of",
          "scrape the skin off",
          "make a small copy of",
          "*climb to the top of",
        ]
      ),
      tapAsk(
        "The inventor kept a log of everything that went wrong. By May, all the pages were full. What does log mean here?",
        [
          "a piece of a fallen tree",
          "*a book to write notes in",
          "a big fire to sit around",
          "a box with a strong lock",
        ]
      ),
      tapAsk(
        "We got to the river at sunset, and began to pitch our tent. What does pitch mean here?",
        [
          "to throw it to a friend",
          "to sing a very high note",
          "*to set it up on the ground",
          "to cover it with black tar",
        ]
      ),
    ],
  },
  {
    id: "vocabulary-6-003",
    skill: "vocabulary",
    level: 6,
    ...tapAsk(
      "Astronauts have to get used to weightlessness. What does weightlessness mean?",
      [
        "having too much weight",
        "losing just a bit of weight",
        "*having no weight at all",
        "putting on extra weight",
      ]
    ),
    otherWay:
      "In space, weightlessness lets you hang upside down from nothing. What does weightlessness mean?",
    hint: "The word has three parts, and you know the first one. For the middle part, think of a toothless smile. How many teeth are in it?",
    answer:
      "Weightlessness means having no weight at all. The middle part means without, and the last part makes it the name of a thing.",
    lesson: {
      open: "This is a very long word, but it comes apart like a train. Let's take off one piece at a time.",
      openAgain:
        "Here is another way. Start at the front, with the part you know. Then add the next part, and stop to say what you have so far. Then add the last one. You only ever have to do one small bit.",
      steps: [
        {
          ask: tapAsk(
            "The sky is cloudless today. How many clouds can you see?",
            ["a lot of them", "*not even one", "one or two"]
          ),
          hint: "It would be a good day for a picnic.",
          answer:
            "Not even one. When a word ends in less, it means without. It doesn't mean a bit less.",
        },
        {
          ask: tapAsk(
            "The cave is dark. What do we call it when a place is dark?",
            ["*darkness", "darkly", "darker"]
          ),
          hint: "One of these would fit after the word the. You could be afraid of it.",
          answer:
            "We call it darkness. That ending takes a word like dark, and makes it the name of a thing.",
        },
        {
          ask: tapAsk(
            "A fearless knight has no fear. So what is fearlessness?",
            [
              "being a little afraid",
              "being afraid of knights",
              "*not being afraid of things",
            ]
          ),
          hint: "Go one part at a time. Fear, then without, then the name of it.",
          answer:
            "It is not being afraid. It has the same two endings as our long word. So now you can take that one apart, too.",
        },
      ],
    },
    prove: tapAsk(
      "Too much noise at night can cause sleeplessness. What does sleeplessness mean?",
      [
        "sleeping for a long time",
        "sleeping a little less",
        "falling asleep in class",
        "*not being able to sleep",
      ]
    ),
    checks: [
      tapAsk("What does speechlessness mean?", [
        "*having no words to say",
        "making a very long speech",
        "speaking a bit less often",
        "speaking in a loud voice",
      ]),
      tapAsk("What does harmlessness mean?", [
        "hurting people a little",
        "getting hurt very often",
        "*not doing any damage",
        "wanting to hurt people",
      ]),
      tapAsk(
        "The queen looked for spotlessness in her kitchen. What does spotlessness mean?",
        [
          "being covered in spots",
          "*not having any marks",
          "having only a few spots",
          "having spots in a row",
        ]
      ),
    ],
  },
  {
    id: "vocabulary-6-004",
    skill: "vocabulary",
    level: 6,
    say: "The knight exaggerated. He said the frog was as big as a horse, with teeth like swords. What does exaggerate mean?",
    otherWay:
      "My uncle likes to exaggerate about his fish. At noon it was as long as a pencil, and by dinner it was as long as a bus. What does exaggerate mean?",
    expected: {
      kind: "phrase",
      accept: [
        "to make it sound bigger",
        "make it sound bigger",
        "making it sound bigger",
        "to make something sound bigger",
        "make something sound bigger",
        "you make it sound bigger",
        "you make something sound bigger",
        "to make it sound bigger than it is",
        "make it sound bigger than it is",
        "make something sound bigger than it is",
        "to make it bigger than it is",
        "make it bigger than it is",
        "to make it bigger than it really is",
        "make it bigger than it really is",
        "he made it bigger",
        "he made it sound bigger",
        "he made it sound scarier",
        "he said it was bigger",
        "he said it was bigger than it was",
        "he said it was bigger than it really was",
        "you say it's bigger than it is",
        "you say it's bigger than it really is",
        "to say it's more than it is",
        "say it's more than it is",
        "to make it sound worse",
        "make it sound worse",
        "make it sound better",
        "make it sound more than it is",
        "to stretch the truth",
        "stretch the truth",
        "stretching the truth",
        "make a big deal out of it",
        "to make a big deal",
      ],
      mustInclude:
        "Says to make something sound bigger, scarier, better or more than it really is, or to stretch the truth. Only saying to lie, or to make it up, is close.",
      commonMistakes: [
        "to lie",
        "to be scared",
        "to be big",
        "to fight",
        "to be brave",
        "to yell",
      ],
    },
    hint: "How big are frogs really? Now think about what the knight did to this one when he told the story.",
    answer:
      "To exaggerate is to make something sound bigger or more amazing than it really is. There was a frog, but it wasn't as big as a horse.",
    lesson: {
      open: "I'd love to see that frog, but I'm not sure I believe in it. Let's look at what the knight said, a bit at a time.",
      openAgain:
        "Here is another way. Put two pictures next to each other. One is what the person saw. The other is what the person told everybody. Look at how the second picture is different, and you have the word.",
      steps: [
        {
          ask: {
            say: "How big is a real frog? Tell me something that is about the same size.",
            expected: {
              kind: "open",
              accept: [
                "my hand",
                "your hand",
                "a hand",
                "as big as my hand",
                "my fist",
                "a fist",
                "a ball",
                "a baseball",
                "a tennis ball",
                "a small ball",
                "an apple",
                "an orange",
                "an egg",
                "a cookie",
                "a mouse",
                "a rock",
                "a cup",
                "a shoe",
                "my shoe",
                "a leaf",
                "a potato",
                "a lemon",
                "a phone",
                "small",
                "really small",
                "pretty small",
                "little",
              ],
              mustInclude:
                "Names anything about the size of a frog, from a coin up to a shoe or a small animal, or just says small.",
              commonMistakes: ["a horse", "a car", "a house", "a cow"],
            },
          },
          hint: "Could you hold one, or would you need a ladder?",
          answer:
            "A frog would fit in your hand. Some are bigger, but nobody ever rode on one.",
        },
        {
          ask: {
            say: "The knight said this one was like a horse. Why do you think he said that?",
            expected: {
              kind: "open",
              accept: [
                "to sound brave",
                "so he sounds brave",
                "to look brave",
                "so people think he's brave",
                "so they think he's brave",
                "so everyone thinks he's brave",
                "he wanted to sound brave",
                "he wanted to look brave",
                "he wants people to think he's brave",
                "to show off",
                "he was showing off",
                "he's showing off",
                "he wanted to show off",
                "to look cool",
                "to sound cool",
                "to be cool",
                "to brag",
                "he was bragging",
                "to make the story better",
                "to make a better story",
                "to make it more exciting",
                "to make it exciting",
                "to make it scary",
                "to make it sound scary",
                "to scare people",
                "he was scared",
                "he was scared of it",
                "because he was scared",
                "it felt that big",
                "to be funny",
              ],
              mustInclude:
                "Gives any reason that fits: to sound brave or show off, to make a better or scarier story, to be funny, or because he was scared.",
              commonMistakes: [
                "it was a horse",
                "it really was that big",
                "he likes horses",
              ],
            },
          },
          hint: "Which story would you rather tell at dinner, the one with a small frog or the one with a giant?",
          answer: "It makes a better story, and it makes him sound very brave.",
        },
        {
          ask: {
            say: "I waited for two minutes, and I tell everybody it was a hundred years. What did I do to the two minutes?",
            expected: {
              kind: "open",
              accept: [
                "you made it longer",
                "you made it sound longer",
                "you made them longer",
                "you made them sound longer",
                "made it longer",
                "made it sound longer",
                "you said it was longer",
                "you said it was longer than it was",
                "you made it a lot longer",
                "you made it bigger",
                "you made it sound bigger",
                "you made them bigger",
                "made it bigger",
                "you made it more",
                "you made it sound like more",
                "you made it too long",
                "you made it really long",
                "you stretched it",
                "you stretched them",
                "you made a big deal out of it",
                "you exaggerated",
                "you exaggerated it",
                "exaggerated",
              ],
              mustInclude:
                "Says I made it longer, bigger or more than it was, stretched it, or exaggerated. Only saying that I lied is close.",
              commonMistakes: [
                "you made it shorter",
                "you forgot it",
                "you lost it",
                "you lied",
              ],
            },
          },
          hint: "Which is more, two minutes or a hundred years?",
          answer:
            "I made it sound much longer than it was. The knight did the same thing to his frog.",
        },
      ],
    },
    checks: [
      {
        say: "The new submarine had transparent walls. The crew sat at breakfast and waved to the fish outside. What does transparent mean?",
        expected: {
          kind: "phrase",
          accept: [
            "see through",
            "it's see through",
            "it means see through",
            "you can see through it",
            "you can see through them",
            "you can see through",
            "you can see right through it",
            "that you can see through it",
            "it means you can see through it",
            "something you can see through",
            "when you can see through it",
            "when you can see through something",
            "clear",
            "it's clear",
            "it means clear",
            "clear like glass",
            "like glass",
            "it's like glass",
            "like a window",
            "it's like a window",
            "you can see outside",
            "you can see out",
            "you can see what's outside",
            "you can see what's on the other side",
          ],
          mustInclude:
            "Says you can see through it, or that it is clear or like glass or a window. Only saying invisible is close.",
          commonMistakes: [
            "strong",
            "thin",
            "under water",
            "invisible",
            "shiny",
            "wet",
          ],
        },
      },
      {
        say: "The troll had to clean his cave, but he procrastinated. He counted his toes. He made some soup. He said he would start tomorrow. What does procrastinate mean?",
        expected: {
          kind: "phrase",
          accept: [
            "to put it off",
            "put it off",
            "to put things off",
            "put things off",
            "to put something off",
            "put something off",
            "to keep putting it off",
            "keep putting it off",
            "putting it off",
            "putting things off",
            "you put it off",
            "when you put things off",
            "when you put something off",
            "do it later",
            "to do it later",
            "to do things later",
            "to do something later",
            "you do it later",
            "say you'll do it later",
            "to say you'll do it later",
            "you say you'll do it later",
            "to wait to do something",
            "to wait to do it",
            "you wait to do it",
            "to do other things first",
            "to do other stuff first",
            "do other stuff first",
            "to do other things instead",
            "do other things instead",
            "to not do it right away",
            "to not do what you're supposed to",
            "to waste time",
            "wasting time",
          ],
          mustInclude:
            "Says to put something off, leave it for later, do other things first, or waste time and not get started. Only saying lazy, or only that he didn't do it, is close.",
          commonMistakes: [
            "to clean",
            "to be lazy",
            "to be hungry",
            "to count",
            "to forget",
          ],
        },
      },
    ],
    samples: {
      right: [
        "when you make it sound bigger than it is",
        "he said it was way bigger than it really was",
        "like stretching the truth",
        "um it's when something is little but you tell everybody it's like super giant so it sounds cooler",
      ],
      wrong: ["it means he was scared", "to fight a frog", "to be really big"],
    },
  },
  {
    id: "inference-5-004",
    skill: "inference",
    level: 5,
    say: "There was nothing in that hole. Why did the squirrel really cover it up?",
    otherWay:
      "The squirrel put on a bit of a show with that empty hole. Who was it for, and why?",
    passage:
      "A gray squirrel has found a fat nut, and another squirrel is watching him. He digs a hole. He pushes his nose in, and then he covers the hole with dirt and pats it down. But the nut isn't in there. It is still in his mouth. He runs off behind a tree. The other squirrel walks over to the spot and starts to dig.",
    expected: {
      kind: "open",
      accept: [
        "to trick the other squirrel",
        "to trick the other one",
        "to trick him",
        "he was tricking the other squirrel",
        "he tricked the other squirrel",
        "he wanted to trick the other squirrel",
        "to fool the other squirrel",
        "to fool him",
        "he was fooling the other squirrel",
        "he was pretending",
        "he was pretending to bury it",
        "he was pretending to hide it",
        "he was faking",
        "so the other squirrel thinks it's in there",
        "so the other squirrel thinks the nut is there",
        "so the other squirrel would think it's there",
        "so he thinks the nut is in there",
        "so the other squirrel looks in the wrong place",
        "so the other squirrel digs there",
        "so the other squirrel would dig there",
        "so the other squirrel doesn't get his nut",
        "so the other squirrel won't get his nut",
        "so the other squirrel can't get it",
        "so the other squirrel doesn't steal it",
        "so the other squirrel won't steal it",
        "so nobody steals his nut",
        "so nobody takes his nut",
        "so he could keep the nut",
        "so he can keep his nut",
        "to keep his nut safe",
        "he didn't want to share",
        "it was a trick",
      ],
      mustInclude:
        "Says he was tricking the other squirrel or pretending, or keeping the nut safe from it. Only saying that he was hiding the nut there is wrong.",
      commonMistakes: [
        "to hide the nut",
        "to save it for winter",
        "he forgot the nut",
        "he dropped it",
        "to be neat",
      ],
    },
    hint: "Think about who is watching. What does the other one believe is in the ground?",
    answer:
      "He was tricking the other squirrel, so that it would dig in the wrong place. Real squirrels do this when they think somebody is after their food.",
    lesson: {
      open: "Something sneaky is going on in the park. I'll read you what happens, and we'll keep an eye on that nut.",
      openAgain:
        "Here is another way. Watch the story from up in the tree, where you can see everybody. You know something that one of them doesn't. Ask who doesn't know it, and who is glad about that.",
      steps: [
        {
          ask: {
            say: "Where is the nut while he pats down the dirt?",
            passage: "But the nut isn't in there. It is still in his mouth.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "in his mouth",
                "his mouth",
                "it's in his mouth",
                "it is in his mouth",
                "still in his mouth",
                "it's still in his mouth",
                "it is still in his mouth",
                "in the squirrel's mouth",
                "in its mouth",
                "in the mouth",
                "in his cheek",
                "in his cheeks",
                "he has it",
                "he still has it",
              ],
              mustInclude:
                "Says in his mouth or cheek, or that he still has it.",
              commonMistakes: [
                "in the hole",
                "behind the tree",
                "in the dirt",
                "the other squirrel has it",
              ],
            },
          },
          hint: "He isn't talking much just now.",
          answer: "It is in his mouth. The hole is empty.",
        },
        {
          ask: {
            say: "Another squirrel sees the whole thing. What do you think that one wants?",
            passage:
              "A gray squirrel has found a fat nut, and another squirrel is watching him.",
            hearFirst: true,
            expected: {
              kind: "phrase",
              accept: [
                "the nut",
                "his nut",
                "a nut",
                "nuts",
                "the fat nut",
                "it wants the nut",
                "he wants the nut",
                "she wants the nut",
                "he wants his nut",
                "it wants his nut",
                "to take the nut",
                "to take his nut",
                "to steal the nut",
                "to steal his nut",
                "to steal it",
                "to get the nut",
                "to eat the nut",
                "to eat it",
                "food",
                "it wants food",
                "to share the nut",
              ],
              mustInclude: "Says the nut, or food, or to take it.",
              commonMistakes: [
                "to play",
                "to sleep",
                "to say hi",
                "to help him dig",
              ],
            },
          },
          hint: "What would you stare at, if you were a hungry squirrel?",
          answer: "It wants the nut, and it is hoping to take it.",
        },
        {
          ask: {
            say: "The other squirrel starts to dig. What will it find in the hole?",
            expected: {
              kind: "phrase",
              accept: [
                "nothing",
                "nothing at all",
                "it will find nothing",
                "it finds nothing",
                "there's nothing there",
                "there is nothing there",
                "there's nothing in there",
                "nothing is in there",
                "just dirt",
                "only dirt",
                "dirt",
                "some dirt",
                "it's empty",
                "no nut",
                "there's no nut",
                "there is no nut",
                "it won't find anything",
                "it won't find the nut",
              ],
              mustInclude: "Says nothing, only dirt, or no nut.",
              commonMistakes: ["the nut", "a nut", "a worm", "lots of nuts"],
            },
          },
          hint: "Remember where the nut was all that time.",
          answer:
            "Nothing but dirt. And while it digs, the first squirrel gets away with his nut. That empty hole did its job.",
        },
      ],
    },
    checks: [
      {
        say: "Why did the queen really go to the kitchen?",
        passage:
          "At midnight, the queen told her guards that she was going to check the castle walls. She took a lamp and a large spoon. She was gone for a long time, and most of it was in the kitchen. In the morning, the cook asked who had left the jam pot open. “The walls are fine,” said the queen. There was something red and sticky on her crown.",
        expected: {
          kind: "open",
          accept: [
            "to eat jam",
            "to eat the jam",
            "to eat some jam",
            "she wanted jam",
            "she wanted some jam",
            "she wanted the jam",
            "she wanted to eat jam",
            "she wanted to eat the jam",
            "she was eating jam",
            "she was eating the jam",
            "she ate the jam",
            "she ate jam",
            "to get jam",
            "to get the jam",
            "to get some jam",
            "for the jam",
            "for jam",
            "for a snack",
            "to get a snack",
            "to eat a snack",
            "she was hungry",
            "she wanted a snack",
            "to sneak some jam",
            "she was sneaking jam",
          ],
          mustInclude:
            "Says she wanted or ate the jam, or was hungry or after a snack.",
          commonMistakes: [
            "to check the walls",
            "to cook",
            "to find the cook",
            "to clean her crown",
          ],
        },
      },
      {
        say: "Why did Max really stop running?",
        passage:
          "Max raced his little sister to the big tree, like every Sunday. She had never won, not once. This time Max was far ahead. He looked back at her. Then he stopped, and bent down to tie his shoe. His sister ran past him and slapped the tree. “I won!” she shouted. “Bad luck,” said Max, and he smiled. His shoes didn't have any laces.",
        expected: {
          kind: "open",
          accept: [
            "to let her win",
            "to let his sister win",
            "to let his little sister win",
            "so she could win",
            "so she can win",
            "so she would win",
            "so his sister could win",
            "so his sister can win",
            "so his sister would win",
            "so his little sister could win",
            "he let her win",
            "he let his sister win",
            "he was letting her win",
            "he wanted her to win",
            "he wanted his sister to win",
            "he wanted to let her win",
            "because he wanted her to win",
            "to be nice",
            "to be nice to her",
            "to be nice to his sister",
            "he was being nice",
            "to make her happy",
            "he wanted her to be happy",
            "he was pretending",
          ],
          mustInclude:
            "Says he let her win, wanted her to win or be happy, was being nice, or was pretending.",
          commonMistakes: [
            "to tie his shoe",
            "he was tired",
            "his shoe came off",
            "he hurt his foot",
          ],
        },
      },
    ],
    samples: {
      right: [
        "to trick the other squirrel",
        "so the other one goes digging there and he gets to keep it",
        "he was just pretending he put it in there",
        "cause um that other squirrel wants to steal it so he like fakes it and then runs away with the nut",
      ],
      wrong: [
        "he was saving it for winter",
        "he dropped his nut",
        "because he likes digging",
      ],
    },
  },
  {
    id: "inference-5-005",
    skill: "inference",
    level: 5,
    ...tapAsk(
      "Lou thinks her new neighbor is from another planet. Which sentence is the best clue?",
      [
        "He had a green hat and a very big suitcase.",
        "He liked to sit on the porch in the evening.",
        "He gave Lou a slice of his warm apple pie.",
        "*He asked Lou which button makes it rain.",
      ],
      {
        passage:
          "A new neighbor moved in next door to Lou. He had a green hat and a very big suitcase. He gave Lou a slice of his warm apple pie. He liked to sit on the porch in the evening. He asked Lou which button makes it rain. Lou thought about that for a while. “It's broken,” she said. “They're coming to fix it on Tuesday.”",
      }
    ),
    otherWay:
      "Three of these could be about anybody on your street. Which one could only be about somebody who is very new to Earth?",
    hint: "Try each one on somebody you know. Which thing would nobody from here ever do?",
    answer:
      "He asked Lou which button makes it rain. Everybody on Earth knows that rain has no button. Plenty of people have hats and pies.",
    lesson: {
      open: "A good detective doesn't pick the first odd thing. A good detective picks the clue that can only mean one thing. Let's look at a few.",
      openAgain:
        "Here is another way. Take each clue and say, that could be true of my own grandpa. If it could, it doesn't prove much. Keep going until you find the one that couldn't.",
      steps: [
        {
          ask: tapAsk(
            "Do only people from other planets have hats and suitcases?",
            [
              "Yes, nobody here has those.",
              "*No, lots of people have them.",
              "Yes, if the hat is a green one.",
            ],
            {
              passage: "He had a green hat and a very big suitcase.",
              hearFirst: true,
            }
          ),
          hint: "Have you ever been to an airport?",
          answer:
            "No, lots of people have them. So this sentence doesn't tell us where he is from.",
        },
        {
          ask: tapAsk("What does everybody here on Earth know about rain?", [
            "*It falls out of the clouds.",
            "It comes on Tuesdays only.",
            "It starts with a loud beep.",
          ]),
          hint: "Look up on a gray day.",
          answer: "It falls out of the clouds. Nobody turns it on.",
        },
        {
          ask: tapAsk(
            "So who might ask about a rain button?",
            [
              "somebody who sells umbrellas",
              "somebody who lives by the sea",
              "*somebody who never saw rain",
            ],
            {
              passage: "He asked Lou which button makes it rain.",
              hearFirst: true,
            }
          ),
          hint: "Would you ever have to ask that?",
          answer:
            "Somebody who never saw rain before. And where would you have to live, never to have seen it?",
        },
      ],
    },
    prove: tapAsk(
      "The top of this mountain was once at the bottom of the sea. Which sentence is the best clue?",
      [
        "*There are bits of old sea animals in the rock on top.",
        "Mount Everest is the highest mountain in the world.",
        "The wind up there can be as strong as in a hurricane.",
        "Most climbers have to carry air with them in bottles.",
      ],
      {
        passage:
          "Mount Everest is the highest mountain in the world. The wind up there can be as strong as in a hurricane. The air is so thin that it is hard to breathe. Most climbers have to carry air with them in bottles. There are bits of old sea animals in the rock on top. The mountain is still growing, too, by less than an inch a year.",
      }
    ),
    checks: [
      tapAsk(
        "Somebody was on the island not long ago. Which sentence is the best clue?",
        [
          "The island was not on any of the captain's maps.",
          "Tall trees leaned over a beach of clean white sand.",
          "*In a ring of stones, the ashes were still warm.",
          "The rocks around it were hidden under the waves.",
        ],
        {
          passage:
            "The island was not on any of the captain's maps. The rocks around it were hidden under the waves, so the crew rowed in slowly. Tall trees leaned over a beach of clean white sand. In a ring of stones, the ashes were still warm. “Hello?” called the captain. “Hello,” said a green parrot, and it looked at her hat.",
        }
      ),
      tapAsk(
        "These dinosaurs brought food to their babies. Which sentence is the best clue?",
        [
          "The nests were found in the hills of Montana in 1978.",
          "*The babies in the nest had teeth worn down by eating.",
          "Each nest was a wide bowl made out of mud and plants.",
          "A grown-up dinosaur of this kind was as long as a bus.",
        ],
        {
          passage:
            "The nests were found in the hills of Montana in 1978. Each nest was a wide bowl made out of mud and plants. A grown-up dinosaur of this kind was as long as a bus. The babies in the nest had teeth worn down by eating. But their legs were still too weak to walk far. Scientists named this dinosaur the good mother lizard.",
        }
      ),
      tapAsk(
        "Walter the parrot used to live with a dentist. Which sentence is the best clue?",
        [
          "He takes his seeds one at a time and never spills.",
          "He sleeps on one leg, with his head under a wing.",
          "He is mostly green, with a bit of yellow on his tail.",
          "*He tells everybody who sits down to open wide.",
        ],
        {
          passage:
            "Last week, Jo brought home an old parrot named Walter. He is mostly green, with a bit of yellow on his tail. He takes his seeds one at a time and never spills. He tells everybody who sits down to open wide. He sleeps on one leg, with his head under a wing. Jo has started to brush her teeth for much longer.",
        }
      ),
    ],
  },
  {
    id: "inference-6-004",
    skill: "inference",
    level: 6,
    say: "How did Captain Iris change by the end of the story?",
    otherWay:
      "Think about how the captain felt about the robot at first, and how she felt later. What was different?",
    passage:
      "At the start of the trip, Captain Iris wouldn't let the robot touch a thing. “It will only break my ship,” she said. Then came the storm. The robot held the wheel for nine hours, and it never let go. The next morning, the crew found the captain sitting on the deck with a piece of rope. She was showing the robot how to tie her best knot.",
    expected: {
      kind: "open",
      accept: [
        "she trusted the robot",
        "she trusts the robot",
        "she trusts the robot now",
        "she trusts it now",
        "she started to trust the robot",
        "she started trusting the robot",
        "she learned to trust the robot",
        "she didn't trust the robot and then she did",
        "she didn't trust it and then she did",
        "she liked the robot",
        "she likes the robot",
        "she likes the robot now",
        "she likes it now",
        "she started to like the robot",
        "she started liking the robot",
        "she didn't like the robot and then she did",
        "she didn't like it and then she did",
        "she became friends with the robot",
        "they became friends",
        "they're friends now",
        "they are friends now",
        "she was nice to the robot",
        "she got nicer",
        "she was nicer",
        "she's nicer to the robot",
        "she was mean and then she was nice",
        "she lets the robot help",
        "she let the robot help",
        "she lets the robot touch things now",
        "she thinks the robot is good now",
        "she knows the robot is good",
        "she changed her mind about the robot",
      ],
      mustInclude:
        "Says she came to trust, like, respect or be friendly to the robot, or lets it help now. Only saying what happened in the storm, or only that she tied a knot, is close.",
      commonMistakes: [
        "she learned to tie a knot",
        "she got tired",
        "she was scared of the storm",
        "she doesn't like the robot",
        "she didn't change",
      ],
    },
    hint: "Would you teach your best trick to somebody you couldn't stand? Look at the start again, and then at the last sentence.",
    answer:
      "She came to trust the robot, and to like it. At the start she wouldn't let it touch a thing, and at the end she was teaching it her best knot.",
    lesson: {
      open: "The story never says that the captain changed, but she did. We'll look at her at the start, and again at the end. I'll read you both.",
      openAgain:
        "Here is another way. Draw two faces in your mind, one for the start and one for the end. Give each of them a feeling. Then look in the middle of the story for the thing that turned the first face into the second.",
      steps: [
        {
          ask: {
            say: "What did the captain think of the robot at the start?",
            passage:
              "At the start of the trip, Captain Iris wouldn't let the robot touch a thing. “It will only break my ship,” she said.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "she didn't trust it",
                "she did not trust it",
                "she didn't trust the robot",
                "she doesn't trust it",
                "she didn't like it",
                "she did not like it",
                "she didn't like the robot",
                "she doesn't like it",
                "she thought it would break things",
                "she thought it would break the ship",
                "she thought it would break her ship",
                "she thinks it will break the ship",
                "that it would break the ship",
                "that it would break her ship",
                "that it would break things",
                "it would break the ship",
                "it would break things",
                "it breaks things",
                "it was bad",
                "that it was bad",
                "she thought it was bad",
                "it was clumsy",
                "she thought it was clumsy",
                "that it was clumsy",
                "it was no good",
                "she was worried about it",
              ],
              mustInclude:
                "Says she didn't trust or like it, or thought it would break something or was no good.",
              commonMistakes: [
                "she liked it",
                "it was her friend",
                "it was strong",
                "it was cute",
              ],
            },
          },
          hint: "Listen to what she says will happen to her ship.",
          answer:
            "She didn't trust it. She was sure that it would break something.",
        },
        {
          ask: {
            say: "What did the robot do that might surprise her?",
            passage:
              "The robot held the wheel for nine hours, and it never let go.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "it held the wheel",
                "he held the wheel",
                "it held on to the wheel",
                "it held the wheel for nine hours",
                "he held the wheel for nine hours",
                "it held the wheel the whole time",
                "held the wheel",
                "holding the wheel",
                "it held on",
                "it held on for nine hours",
                "it didn't let go",
                "it never let go",
                "he never let go",
                "it steered the ship",
                "he steered the ship",
                "it drove the ship",
                "he drove the ship",
                "it saved the ship",
                "he saved the ship",
                "it saved them",
                "it saved everybody",
                "it helped",
                "it helped them",
                "it didn't break anything",
                "it did a good job",
              ],
              mustInclude:
                "Says it held the wheel or didn't let go, steered or saved the ship, or did a good job.",
              commonMistakes: [
                "it broke the ship",
                "it fell in the sea",
                "it went to sleep",
                "it tied a knot",
              ],
            },
          },
          hint: "It was a long night, and something had to keep the ship going the right way.",
          answer:
            "It held the wheel for nine hours, and kept her ship safe in the storm.",
        },
        {
          ask: {
            say: "Now she is teaching it her best knot. What does that tell you about how she feels?",
            passage: "She was showing the robot how to tie her best knot.",
            hearFirst: true,
            expected: {
              kind: "open",
              accept: [
                "she likes it",
                "she likes the robot",
                "she likes the robot now",
                "she likes it now",
                "she trusts it",
                "she trusts it now",
                "she trusts the robot",
                "she trusts the robot now",
                "she thinks it's good",
                "she thinks the robot is good",
                "they're friends",
                "they are friends",
                "they're friends now",
                "she wants to be friends",
                "she wants to be its friend",
                "she's happy",
                "she is happy",
                "happy",
                "she feels happy",
                "good",
                "she feels good",
                "she's nice now",
                "she's thankful",
                "she is proud of it",
                "she's proud of it",
                "she wants it to help",
              ],
              mustInclude:
                "Says she likes or trusts it, is its friend, is happy with it, thankful or proud, or wants its help.",
              commonMistakes: [
                "she is mad",
                "she is bored",
                "she doesn't like it",
                "she is scared",
              ],
            },
          },
          hint: "Who do you show your best things to?",
          answer:
            "She likes it, and she trusts it with something special. That is a big change from the start.",
        },
      ],
    },
    checks: [
      {
        say: "How did Nell change during the camping trip?",
        passage:
          "On Monday, there was a beetle in the tent. Nell stood on a chair and shouted until her brother took it out. On Wednesday there was another one. Nell carried it outside in a cup, with her arm held out as far as it would go. On Friday, her brother saw a beetle on his pillow, and he yelled. “Shh,” said Nell. “You're scaring Gerald.”",
        expected: {
          kind: "open",
          accept: [
            "she likes bugs now",
            "she likes beetles now",
            "she liked bugs",
            "she liked beetles",
            "she likes bugs",
            "she likes beetles",
            "she started to like bugs",
            "she started to like beetles",
            "she started liking bugs",
            "she started liking beetles",
            "she learned to like bugs",
            "she learned to like beetles",
            "she liked the beetle",
            "she likes the beetle now",
            "she isn't scared of bugs anymore",
            "she isn't scared of beetles anymore",
            "she's not scared of bugs anymore",
            "she's not scared of beetles anymore",
            "she's not scared anymore",
            "she isn't scared anymore",
            "she wasn't scared anymore",
            "she was not scared anymore",
            "she wasn't afraid anymore",
            "she's not afraid anymore",
            "she stopped being scared",
            "she got brave",
            "she got braver",
            "she was scared and then she wasn't",
            "she was scared of bugs and then she liked them",
            "she became friends with a beetle",
            "she made friends with the beetle",
          ],
          mustInclude:
            "Says she stopped being scared of beetles or bugs, or came to like them, or got braver.",
          commonMistakes: [
            "she got scared",
            "she got mad at her brother",
            "she went home",
            "she still hates bugs",
          ],
        },
      },
      {
        say: "How did Old Grist change from summer to fall?",
        passage:
          "Old Grist had a sign on his gate. It said, “Keep out.” One summer day, a ball came over the gate, and then a small boy. “Read the sign!” said Old Grist. “I can't,” said the boy. So Old Grist taught him, one letter at a time, all summer long. In the fall there was a new sign on the gate. It said, “Come in. Mind the step.”",
        expected: {
          kind: "open",
          accept: [
            "he got nicer",
            "he got nice",
            "he became nice",
            "he became nicer",
            "he was nicer",
            "he's nicer now",
            "he's nice now",
            "he was mean and then he was nice",
            "he was grumpy and then he was nice",
            "he turned nice",
            "he got friendly",
            "he became friendly",
            "he was friendly",
            "he's friendly now",
            "he's not grumpy anymore",
            "he wasn't grumpy anymore",
            "he stopped being grumpy",
            "he stopped being mean",
            "he's not mean anymore",
            "he likes people now",
            "he likes visitors now",
            "he wants people to come",
            "he wants people to come in",
            "he wanted people to come in",
            "he lets people in now",
            "he lets people come in now",
            "he wants visitors",
            "he wants friends",
            "he made a friend",
            "he wanted company",
          ],
          mustInclude:
            "Says he became nicer or friendlier, stopped being grumpy or mean, or now wants or lets people in. Only saying that he changed the sign is close.",
          commonMistakes: [
            "he learned to read",
            "he got old",
            "he moved away",
            "he got mad",
            "he changed the sign",
          ],
        },
      },
    ],
    samples: {
      right: [
        "she trusts the robot now",
        "first she didn't like it and then they were friends",
        "she got nicer to the robot because it saved them",
        "so um in the beginning she's like don't touch my ship and then after the storm she knows it's a good robot",
      ],
      wrong: [
        "she got really tired",
        "she learned how to tie a knot",
        "she didn't want a robot on her ship",
      ],
    },
  },
  {
    id: "inference-6-005",
    skill: "inference",
    level: 6,
    ...tapAsk(
      "The writer never says it straight out. What does the writer want you to think of the city's plan?",
      [
        "It was a very mean thing to do.",
        "*It was a silly thing to try.",
        "It was the best plan of all.",
        "It was too scary for the cats.",
      ],
      {
        passage:
          "Long ago, a city had a plan. Cats can always find their way home, so why not have cats carry the mail? To try it out, 37 cats were taken out to the country and let go. The city sat back and waited. Every one of the cats came home, when it was ready. Strange to say, the plan went no further. Any cat owner could have told them why.",
      }
    ),
    otherWay:
      "The writer is smiling a little while telling us about the mail cats. What is the joke?",
    hint: "Think about how a cat does things. Then listen to the last sentence. Who knew all along how it would go?",
    answer:
      "It was a silly thing to try. A cat comes home when it feels like it, and that is no way to get your mail. The writer lets you work that out.",
    lesson: {
      open: "The writer of this story finds it very funny. But writers like to hide what they think. Let's find it.",
      openAgain:
        "Here is another way. Read the passage as if you were the writer, telling it to a friend. Where would you slow down? Where would you smile? Those places show what the writer thinks.",
      steps: [
        {
          ask: tapAsk(
            "When did the cats come home?",
            [
              "at the exact same time",
              "as soon as they were asked",
              "*whenever they felt like it",
            ],
            {
              passage: "Every one of the cats came home, when it was ready.",
              hearFirst: true,
            }
          ),
          hint: "Listen to the last four words. Who decided, the city or the cat?",
          answer:
            "They came home whenever they felt like it. That is fine for a cat, but not for a letter.",
        },
        {
          ask: tapAsk(
            "Why would a cat owner know that it wouldn't work?",
            [
              "*Cats don't do as they're told.",
              "Cats can't find their way back.",
              "Cats are afraid of the country.",
            ],
            {
              passage: "Any cat owner could have told them why.",
              hearFirst: true,
            }
          ),
          hint: "Have you ever called a cat? What did it do?",
          answer:
            "Cats don't do as they're told. Everybody who lives with one knows that.",
        },
        {
          ask: tapAsk("How does the writer sound when saying that?", [
            "very angry with the cats",
            "*a bit amused by the city",
            "sad about all the letters",
          ]),
          hint: "Strange to say, the plan went no further. Was it really strange?",
          answer:
            "The writer sounds a bit amused. It wasn't strange at all, and the writer knows it.",
        },
      ],
    },
    prove: tapAsk(
      "What does the writer of this want you to think?",
      [
        "The crown isn't real gold.",
        "Museums cost a lot of money.",
        "*The bowl is worth a visit.",
        "Old bowls are easy to make.",
      ],
      {
        passage:
          "There is always a long line for the room with the gold crown. Down the hall, all alone, is a plain brown bowl. Somebody made it by hand 8,000 years ago. You can still see the mark where her thumb pressed the wet clay. Put your own thumb up to the glass next to it. Nobody ever lines up for the bowl. They have no idea what they're missing.",
      }
    ),
    checks: [
      tapAsk(
        "How does the writer want you to feel about vultures?",
        [
          "We should keep well away.",
          "We should laugh at them.",
          "We should feed them more.",
          "*We should be glad of them.",
        ],
        {
          passage:
            "Nobody puts a vulture on a birthday card. Its head is bald, its shoulders droop, and it eats what other animals leave behind. But think about that last part. A vulture cleans up rotten meat before it can make anybody sick. It works all day, for no money, and it never leaves a mess. When did you last hear anybody say thank you?",
        }
      ),
      tapAsk(
        "What does the writer want you to think about the band?",
        [
          "*It isn't very good.",
          "It needs more dogs.",
          "It will be famous.",
          "It plays too softly.",
        ],
        {
          passage:
            "My brother has a band. There is one drum, one trumpet and a dog. They practice in the room next to mine. Last night they played the same song 40 times. After the second time, the dog asked to go outside. He is my favorite member of the band. I have asked for a new door for my birthday, a thick one.",
        }
      ),
      tapAsk(
        "What does the writer think that we should do?",
        [
          "stop going to the moon",
          "*explore more of the sea",
          "stay out of deep water",
          "make maps of our street",
        ],
        {
          passage:
            "We have good maps of the whole moon. We have good maps of Mars, and Mars is millions of miles away. But most of the sea floor has never been seen by anybody. There could be mountains down there without a name, and animals that nobody has ever drawn. All of it starts right at the end of the beach. So what are we waiting for?",
        }
      ),
    ],
  },
  {
    id: "read-aloud-5-002",
    skill: "read-aloud",
    level: 5,
    say: "You have just walked into a very strange hotel. Read the story out loud.",
    otherWay:
      "Pretend you are reading this at bedtime to somebody who loves the sea. Read it out loud.",
    passage:
      "“Welcome to the underwater hotel,” said the octopus at the desk. He answered the telephone with one arm, and with another he stamped a passport. “Your suitcase is already upstairs,” he said. “Breakfast is at seven. Please remember not to open any windows.” Behind him, a curious swordfish was polishing the elevator.",
    expected: { kind: "readAloud" },
    hint: "Look for smaller words inside the long ones. Many of these are two words stuck together.",
    answer:
      "It says, “Welcome to the underwater hotel,” said the octopus at the desk. He answered the telephone with one arm, and with another he stamped a passport. “Your suitcase is already upstairs,” he said. “Breakfast is at seven. Please remember not to open any windows.” Behind him, a curious swordfish was polishing the elevator.",
    lesson: {
      open: "This hotel is full of long words, and some of them are easy to take apart. I'll read you a piece, and then you read it back.",
      openAgain:
        "Here is another way. Go slowly up to a long word, and break it where it wants to break. Say the parts, then say the whole word, and then go back to the start of the line and read it like talking.",
      steps: [
        {
          ask: {
            say: "Somebody is talking to you as you come in. Listen, then read it back.",
            passage:
              "“Welcome to the underwater hotel,” said the octopus at the desk.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The fourth word is two words stuck together. Cover the second half, and then the first.",
          answer:
            "It says, “Welcome to the underwater hotel,” said the octopus at the desk.",
        },
        {
          ask: {
            say: "He has plenty of arms, so he does two jobs. Listen, then read it back.",
            passage:
              "He answered the telephone with one arm, and with another he stamped a passport.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "In the long word for something that rings, P and H together sound like F.",
          answer:
            "It says, he answered the telephone with one arm, and with another he stamped a passport.",
        },
        {
          ask: {
            say: "Somebody else works here, too. Listen, then read it back.",
            passage:
              "Behind him, a curious swordfish was polishing the elevator.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The last word has four beats. Clap them, and then say it all together.",
          answer:
            "It says, behind him, a curious swordfish was polishing the elevator.",
        },
      ],
    },
    checks: [
      {
        say: "Here is a new story, about a very big mouth. Read it out loud.",
        passage:
          "“Open wide,” said the nervous dentist. The dragon opened his gigantic mouth, and a warm wind blew the curtains sideways. “Excellent,” whispered the dentist. “But I recommend a little less garlic.”",
        expected: { kind: "readAloud" },
      },
      {
        say: "This new one is true, and it is about elephants. Read it out loud.",
        passage:
          "Elephants have surprisingly good manners. Two friends will often greet each other by touching trunks. If a baby is startled, the other elephants gather around and gently stroke its head.",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "Welcome to the underwater hotel, said the octopus at the desk. He answered the telephone with one arm, and with another he stamped a passport. Your suitcase is already upstairs, he said. Breakfast is at seven. Please remember not to open any windows. Behind him, a curious swordfish was polishing the elevator.",
        "welcome to the underwater hotel said the octopus at the desk he answered the phone with one arm and with another he stamped a passport your suitcase is already upstairs he said breakfast is at seven please remember not to open the windows behind him a curious swordfish was polishing the elevator",
        "welcome to the under underwater hotel said the octopus at the desk he answered the telephone with one arm and with another he stamped a pass passport your suitcase is already upstairs he said breakfast is at seven please remember not to open any windows behind him a curious sword swordfish was polishing the elevator",
        "welcome to the underwater hotel said the octopus at the desk he answered the telephone with one arm and with another he um stamped a passport your suitcase is already upstairs he says breakfast is at seven please remember to not open any windows behind him a serious swordfish was polishing the elevator",
      ],
      wrong: [
        "there's an octopus and he works in a hotel under the sea and there's a swordfish",
        "welcome to the water hot said the octopus with one he and the tell a pass your suit is up breakfast seven windows him a fish the elevator",
        "welcome to the underwater hotel said the octopus at the desk he answered the",
      ],
    },
  },
  {
    id: "read-aloud-6-003",
    skill: "read-aloud",
    level: 6,
    say: "This really happened, about 150 years ago. Read the story out loud.",
    otherWay:
      "Pretend you are on the radio, telling everybody about a famous day. Read them this story out loud.",
    passage:
      "The inventor leaned over his peculiar machine and shouted into it. “Come here,” he said. His assistant was waiting in another room, holding a second machine against his ear. He understood every word, and he came rushing in. It was the first telephone message in history, and it was extremely short.",
    expected: { kind: "readAloud" },
    hint: "Read a long word one beat at a time, and then all together. When the marks show that somebody is talking, let it sound like talking.",
    answer:
      "It says, the inventor leaned over his peculiar machine and shouted into it. “Come here,” he said. His assistant was waiting in another room, holding a second machine against his ear. He understood every word, and he came rushing in. It was the first telephone message in history, and it was extremely short.",
    lesson: {
      open: "A big moment needs some big words. We'll take three pieces. I'll read each one, and then you read it back.",
      openAgain:
        "Here is another way. Before you start, run your eyes over the story and find the three longest words. Say each of them slowly to yourself. Then begin, and when you get to one, you'll already know it.",
      steps: [
        {
          ask: {
            say: "This is how it begins. Listen, then read it back.",
            passage:
              "The inventor leaned over his peculiar machine and shouted into it.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The word that means strange has three beats, and the middle one sounds like the letter Q.",
          answer:
            "It says, the inventor leaned over his peculiar machine and shouted into it.",
        },
        {
          ask: {
            say: "Somebody else is listening. Listen, then read it back.",
            passage:
              "His assistant was waiting in another room, holding a second machine against his ear.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "In the word for a thing that does work, the letters C and H sound like sh.",
          answer:
            "It says, his assistant was waiting in another room, holding a second machine against his ear.",
        },
        {
          ask: {
            say: "And this is why we remember that day. Listen, then read it back.",
            passage:
              "It was the first telephone message in history, and it was extremely short.",
            hearFirst: true,
            expected: { kind: "readAloud" },
          },
          hint: "The word just before short has three beats, and it starts like the word extra.",
          answer:
            "It says, it was the first telephone message in history, and it was extremely short.",
        },
      ],
    },
    checks: [
      {
        say: "Now a new story, from a noisy concert. Read it out loud.",
        passage:
          "The orchestra was ready. Unfortunately, the trumpet player had forgotten her music. “Don't worry,” whispered her parrot. “I practiced, too.” The audience listened in amazement, and somebody threw him a cracker.",
        expected: { kind: "readAloud" },
      },
      {
        say: "This new story is deep under the sea. Read it out loud.",
        passage:
          "The submarine's lights discovered something enormous in the darkness. “That mountain doesn't appear on any of our maps,” the scientist announced. “We should probably give it a name.” The captain suggested Gerald.",
        expected: { kind: "readAloud" },
      },
    ],
    samples: {
      right: [
        "The inventor leaned over his peculiar machine and shouted into it. Come here, he said. His assistant was waiting in another room, holding a second machine against his ear. He understood every word, and he came rushing in. It was the first telephone message in history, and it was extremely short.",
        "the inventor leaned over his particular machine and shouted into it come here he said his assistant was waiting in another room holding a second machine against his ear he understood every word and he came rushing in it was the first telephone message in history and it was extremely short",
        "the in inventor leaned over his pec peculiar machine and shouted into it come here he said his assistant was waiting in another room holding a second machine against his ear he understood every word and he came rushing in it was the first telephone mess message in history and it was extremely short",
        "the inventor leaned over his peculiar machine and shouted into it come here he said his assistant was waiting in the other room holding the second machine against his ear he understood every word and he came running in it was the first telephone message in history and it was um extremely short",
      ],
      wrong: [
        "a man made a phone and he called his helper and the helper came",
        "the inventor learned his picture machine and shouted come he said his assist was waiting room second his ear he came in every word it was the first tell in history short",
        "the inventor leaned over his peculiar machine and shouted into it come here he said",
      ],
    },
  },
];

export const STORIES_GRADE_3_PAGES: Record<string, Page> = {
  "key-details-5-003": {
    about: "how to prove what the pufferfish did",
    page: "A pufferfish works for a week on one circle of sand.",
    doodle: "fish",
  },
  "key-details-5-004": {
    about: "what Captain Moss did first",
    page: "The words before that take a story back in time.",
    doodle: "crab",
  },
  "key-details-6-003": {
    about: "the man who didn't believe in the platypus",
    page: "Somebody once checked a platypus for stitches.",
    doodle: "paw",
  },
  "key-details-6-004": {
    about: "how a dung beetle finds its way",
    page: "A dung beetle looks at the sky to roll straight.",
    doodle: "bug",
  },
  "key-details-6-005": {
    about: "the sandwich that went to space",
    page: "Crumbs float in space, and they can stop a switch from working.",
    doodle: "star",
  },
  "main-idea-5-004": {
    about: "the lesson of the two beetles and the pear",
    page: "When nobody shares, everybody can lose.",
    doodle: "bug",
  },
  "main-idea-5-005": {
    about: "the best title for the parrotfish",
    page: "Some white sand comes out of a parrotfish.",
    doodle: "fish",
  },
  "main-idea-6-003": {
    about: "how sailors crossed the Pacific without a map",
    page: "Stars, waves and birds can show sailors the way.",
    doodle: "boat",
  },
  "main-idea-6-004": {
    about: "what the big wheels learned from the pin",
    page: "Even the smallest part can matter a lot.",
    doodle: "clock",
  },
  "main-idea-6-005": {
    about: "what goldfish can really do",
    page: "A goldfish can learn things, and remember them.",
    doodle: "fish",
  },
  "vocabulary-5-003": {
    about: "words that start like mistake",
    page: "To misjudge is to judge something the wrong way.",
    doodle: "blocks",
  },
  "vocabulary-5-004": {
    about: "how the start of a word can change it",
    page: "To prepay is to pay ahead of time.",
    doodle: "blocks",
  },
  "vocabulary-5-005": {
    about: "words with more than one meaning",
    page: "A current in the sea is water that is moving.",
    doodle: "boat",
  },
  "vocabulary-6-003": {
    about: "what weightlessness means",
    page: "Weightlessness means having no weight at all.",
    doodle: "star",
  },
  "vocabulary-6-004": {
    about: "what exaggerate means",
    page: "To exaggerate is to make something sound bigger than it is.",
    doodle: "book",
  },
  "inference-5-004": {
    about: "why the squirrel filled in an empty hole",
    page: "A squirrel may fake a hole to fool another squirrel.",
    doodle: "paw",
  },
  "inference-5-005": {
    about: "the clue about the new neighbor",
    page: "The best clue is one that can only mean one thing.",
    doodle: "house",
  },
  "inference-6-004": {
    about: "how Captain Iris changed her mind",
    page: "The captain learned to trust the robot.",
    doodle: "robot",
  },
  "inference-6-005": {
    about: "what the writer thought of the mail cats",
    page: "A cat comes home when it is ready, not before.",
    doodle: "letter",
  },
  "read-aloud-5-002": {
    about: "reading the story of the underwater hotel",
    page: "In an underwater hotel, never open a window.",
    doodle: "fish",
  },
  "read-aloud-6-003": {
    about: "reading the story of the first telephone call",
    page: "The first telephone call ever was very short.",
    doodle: "house",
  },
};

export const STORIES_GRADE_3_MUDDLES: Muddle[] = [
  {
    questionId: "key-details-5-003",
    claim:
      "I wanted to prove that my snail is fast. So I said, my snail has a brown shell. That is true, so I proved it.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "that doesn't prove it",
          "it doesn't prove it",
          "that doesn't prove anything",
          "that doesn't say it's fast",
          "it doesn't say it's fast",
          "that's not about being fast",
          "it's not about being fast",
          "that's about the color",
          "that's just the color",
          "that's just the shell",
          "brown doesn't mean fast",
          "being brown doesn't make it fast",
          "the color doesn't matter",
          "the shell doesn't matter",
          "you have to say how fast it is",
          "you have to say how fast it goes",
          "you should say how fast it goes",
          "you should race it",
          "you have to show that it's fast",
          "slow snails can be brown too",
          "snails are slow",
          "snails aren't fast",
        ],
        mustInclude:
          "Says that the shell or its color has nothing to do with being fast, that he has to show or say how fast it goes, or just that snails are slow.",
        commonMistakes: [
          "it isn't brown",
          "snails don't have shells",
          "you said it wrong",
        ],
      },
    },
    oh: "Oh! A brown shell doesn't make anybody fast. It's true, but it isn't proof.",
    look: "A true sentence only proves something if it is about that very thing.",
  },
  {
    questionId: "key-details-5-004",
    claim:
      "I read, before Bo ate his soup, he washed his hat. The soup comes first in the sentence. So Bo ate his soup first.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "he washed his hat first",
          "he washed the hat first",
          "the hat was first",
          "the hat came first",
          "the hat is first",
          "washing the hat was first",
          "he washed first",
          "the soup was second",
          "the soup came second",
          "the soup was after",
          "the soup came after",
          "he ate the soup after",
          "he ate his soup after",
          "he ate after",
          "it says before",
          "you forgot the word before",
          "you didn't look at before",
          "before means the other one is first",
          "before he ate means he didn't eat yet",
          "it's not in order",
          "it's the other way around",
          "it's backwards",
        ],
        mustInclude:
          "Says the hat came first or the soup came after, that the word before changes the order, or that it is the other way around.",
        commonMistakes: [
          "he didn't eat soup",
          "you can't wash a hat",
          "he did both at once",
        ],
      },
    },
    oh: "Oh! The hat came first. I forgot to look at the word before.",
    look: "Before Bo ate his soup, he washed his hat, so the hat came first.",
  },
  {
    questionId: "vocabulary-5-003",
    claim:
      "Misplace and mislead both start the same way, and they mean it went wrong. Misty starts like that, too. So a misty morning is a morning that went wrong.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "misty means foggy",
          "misty is foggy",
          "it means foggy",
          "it's foggy",
          "misty means there's mist",
          "misty means mist",
          "it means there's mist",
          "it's from mist",
          "it comes from mist",
          "the word is mist",
          "it's mist with a y",
          "it's about fog",
          "it's about mist",
          "it's like fog",
          "misty is a different word",
          "it's a different word",
          "it's just a word that starts like that",
          "it doesn't mean wrong in that word",
          "it doesn't always mean wrong",
          "not every word is like that",
          "ty isn't a word",
          "misty isn't made of two parts like that",
          "misty means wet",
          "misty means cloudy",
        ],
        mustInclude:
          "Says that misty is about mist or fog, that the start doesn't mean wrong in that word, or that what is left over isn't a word.",
        commonMistakes: [
          "it's a bad morning",
          "mornings are good",
          "misty is a name",
        ],
      },
    },
    oh: "Oh! It's only foggy. When I take off the front, there is no word left over.",
    look: "Misty comes from the word mist, so a misty morning is a foggy one.",
  },
  {
    questionId: "vocabulary-6-003",
    claim:
      "A penguin is a flightless bird. The word has less in it. So I think a penguin flies a little less than other birds do.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "penguins can't fly",
          "a penguin can't fly",
          "they can't fly",
          "it can't fly",
          "penguins can't fly at all",
          "they can't fly at all",
          "it can't fly at all",
          "penguins don't fly",
          "penguins don't fly at all",
          "they don't fly",
          "they don't fly at all",
          "they never fly",
          "less means without",
          "it means without",
          "flightless means without flying",
          "flightless means it can't fly",
          "flightless means they can't fly",
          "flightless means no flying",
          "it means no flying",
          "it means it can't fly",
          "it means they can't fly",
          "it means not at all",
          "it means none",
          "it doesn't mean a little less",
        ],
        mustInclude:
          "Says that penguins can't fly, or that less at the end means without, or none at all.",
        commonMistakes: [
          "penguins aren't birds",
          "penguins fly a lot",
          "they fly low",
        ],
      },
    },
    oh: "Oh! They don't fly at all. I took it for the other kind of less.",
    look: "At the end of a word, less means without, so a flightless bird can't fly.",
  },
  {
    questionId: "main-idea-5-005",
    claim:
      "I read about a whale, how it sleeps, how it eats and how it sings. It sings in one line of it. So I called the whole thing, How a Whale Sings.",
    isRight: false,
    then: {
      say: "Where did I go wrong?",
      expected: {
        kind: "open",
        accept: [
          "it's not all about singing",
          "it's not only about singing",
          "it's not just about singing",
          "it's about more than singing",
          "it's about other things too",
          "singing is only one part",
          "singing is just one part",
          "that's only one part",
          "that's just one part",
          "it's only one part",
          "it's just one part",
          "it's only one line",
          "that's only one line",
          "that's just a detail",
          "it's just a detail",
          "that's a detail",
          "you left out the sleeping",
          "you left out the eating",
          "you forgot the sleeping and eating",
          "you forgot the other parts",
          "you left out the rest",
          "it sleeps and eats too",
          "it's too small",
          "the title is too small",
          "the title has to be about all of it",
          "it should be about all of it",
          "it should be about whales",
          "it should be all about whales",
        ],
        mustInclude:
          "Says that singing is only one part, that the title leaves out the rest, that it should fit the whole thing, or gives a wider title about whales.",
        commonMistakes: [
          "whales don't sing",
          "whales don't sleep",
          "it needs a longer title",
        ],
      },
    },
    oh: "Oh! I left out the sleeping and the eating. My title was too small.",
    look: "A good title fits the whole passage, not just one line of it.",
  },
  {
    questionId: "inference-6-005",
    claim:
      "A writer said, my uncle built a boat, and I can't wait to watch it from the beach. She didn't say one bad word. But I think she doesn't trust that boat.",
    isRight: true,
    then: {
      say: "Why does she want to stay on the beach, do you think?",
      expected: {
        kind: "open",
        accept: [
          "the boat might sink",
          "it might sink",
          "it could sink",
          "it will sink",
          "she thinks it will sink",
          "she thinks it might sink",
          "she's scared it will sink",
          "she doesn't trust it",
          "she doesn't trust the boat",
          "she doesn't want to go on it",
          "she doesn't want to get wet",
          "it isn't safe",
          "it's not safe",
          "she's scared",
          "the boat is bad",
          "it's a bad boat",
          "it might break",
        ],
        mustInclude:
          "Says that the boat might sink or break, isn't safe, or that she doesn't trust it or want to be on it.",
        commonMistakes: [
          "she likes sand",
          "she wants to swim",
          "she wants to build a castle",
        ],
      },
    },
    oh: "Oh, good! We both heard what she didn't say.",
    look: "A writer can show you what she thinks without ever saying it.",
  },
];
