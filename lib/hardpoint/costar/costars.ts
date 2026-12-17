/**
 * Juno and Cass (0.63.0): the one who is out there fighting for you. You
 * fly as her or as him, and the other one turns up now and then, after a
 * win, or after a bad run, and talks to you. Never in a battle, never with
 * advice: they are the reason, not a coach.
 *
 * A visit is what they say, two things you could say back, and what they
 * say to that. Your words are on buttons; theirs are spoken.
 */

/** How they look while they say it: a picture each. */
export type CostarMood = "soft" | "grin" | "smirk" | "wink" | "worried" | "shy";
export const COSTAR_MOODS: readonly CostarMood[] = [
  "soft",
  "grin",
  "smirk",
  "wink",
  "worried",
  "shy",
];

export type CostarId = "juno" | "cass";
export const COSTAR_IDS: readonly CostarId[] = ["juno", "cass"];

/** Who you fly as. */
export type PilotBody = "her" | "him";

export interface Reply {
  /** What you say: a button. */
  you: string;
  mood: CostarMood;
  say: string;
}

export interface Visit {
  mood: CostarMood;
  say: string;
  replies: readonly [Reply, Reply];
}

export interface Costar {
  id: CostarId;
  name: string;
  /** What they do out there, in a few words. */
  title: string;
  /** Their visits in order, the first time through. */
  story: readonly Visit[];
  /** Once the story is told: hellos, round and round. */
  later: readonly Visit[];
  /** After a bad run of losses. */
  comfort: readonly Visit[];
}

const v = (
  mood: CostarMood,
  say: string,
  a: [string, CostarMood, string],
  b: [string, CostarMood, string]
): Visit => ({
  mood,
  say,
  replies: [
    { you: a[0], mood: a[1], say: a[2] },
    { you: b[0], mood: b[1], say: b[2] },
  ],
});

const JUNO: Costar = {
  id: "juno",
  name: "Juno",
  title: "Flies rescue",
  story: [
    v(
      "smirk",
      "So you're the one who keeps not needing me. I'm Juno. I fly rescue. I catch pilots who fall out of Walkers, and you've been terrible for business.",
      [
        "Sorry to disappoint.",
        "grin",
        "Don't be. It's the nicest anyone's ever let me down.",
      ],
      [
        "I could fall out for you.",
        "wink",
        "Bold. Do it near a soft bit. I charge extra for cliffs.",
      ]
    ),
    v(
      "grin",
      "You waved. Middle of a battle, and you waved at my ship. That's either very brave or very stupid. I've been up all night deciding.",
      ["Which is it?", "smirk", "Both. It's working for you."],
      ["I was swatting a fly.", "wink", "Then tell the fly I said hi back."]
    ),
    v(
      "shy",
      "I brought you soup. I made it myself, so there are some things you should know before you try it.",
      ["Is it safe?", "smirk", "It's warm. Let's not get greedy."],
      ["I'm starving.", "grin", "And fearless. I knew I liked you."]
    ),
    v(
      "soft",
      "They gave me your file. Do you know what it says under emergency contact? Nothing. It's blank.",
      [
        "Never needed one.",
        "smirk",
        "Well, I've written myself in. In pen. So that's that.",
      ],
      [
        "Know anyone good?",
        "wink",
        "One. She's late, she's loud, and she's already on her way.",
      ]
    ),
    v(
      "grin",
      "My ship's called the Maybe. People climb in and ask, will we make it? And I just tell them the name.",
      [
        "Can I have a ride?",
        "wink",
        "There's one seat in the back. It's sticky. You'll love it.",
      ],
      [
        "That's a terrible name.",
        "smirk",
        "It's got a very good record. The rest walk home cross.",
      ]
    ),
    v(
      "shy",
      "You've got oil. Just there. No, other side. No. Oh, hold still.",
      [
        "Did you get it?",
        "grin",
        "No, I made it much worse. You look wonderful.",
      ],
      ["Was there ever any oil?", "shy", "There is now."]
    ),
    v(
      "smirk",
      "I heard your whole battle on the radio. I may have shouted at a few people.",
      [
        "On my side?",
        "soft",
        "Always on your side. It's where I keep my things.",
      ],
      [
        "Anyone important?",
        "grin",
        "Two generals and a weather report. I stand by all of it.",
      ]
    ),
    v(
      "worried",
      "I can't sleep. Every time I close my eyes I hear your Walker's bad knee.",
      [
        "It's got character.",
        "smirk",
        "So has the pilot. I don't lie awake over... never mind.",
      ],
      [
        "Help me fix it?",
        "shy",
        "At midnight, with snacks, badly? I've had worse dates. Not that it's a date.",
      ]
    ),
    v(
      "shy",
      "About the other night, with the knee. I've thought it over properly. It was a date.",
      [
        "I thought so too.",
        "grin",
        "Good. Then you owe me a second one. And a wrench.",
      ],
      [
        "We held a torch.",
        "smirk",
        "We held a torch together. Read a poem some time.",
      ]
    ),
    v(
      "worried",
      "I caught eleven today. Big fight up north. I kept checking the faces, in case one of them was yours.",
      [
        "I'm right here.",
        "soft",
        "I know. Let me just look at you for a second. There. All right.",
      ],
      [
        "You'd find me.",
        "soft",
        "I would. I'd find you if I had to take the whole sky apart.",
      ]
    ),
    v(
      "grin",
      "I learned to dance off a training film. It's mostly about carrying the wounded, but there's a bit in the middle.",
      [
        "Show me the middle.",
        "shy",
        "Left hand here. Right hand there. Nobody's bleeding. We're naturals.",
      ],
      [
        "I've got two left feet.",
        "wink",
        "Then you'll go round and round with me. I can live with that.",
      ]
    ),
    v(
      "soft",
      "If you ever do eject, look for my light. It's the pink one. Everyone else's is sensible.",
      [
        "I'll look for it.",
        "shy",
        "I leave it on, you know. Even off shift. Just in case.",
      ],
      [
        "I don't plan to fall.",
        "soft",
        "Nobody plans to fall. I certainly didn't.",
      ]
    ),
    v(
      "worried",
      "They offered me a posting down south. Warm. Quiet. Hardly anyone falls out of anything.",
      [
        "You should take it.",
        "soft",
        "I should. I told them I've got soup on. I'm staying.",
      ],
      [
        "Don't go.",
        "shy",
        "Say it again. No, don't, I'll cry on your jacket. I'm staying, you idiot.",
      ]
    ),
    v(
      "shy",
      "I've written you something. I'm not reading it out. It's one line, and it took me four days.",
      [
        "What does it say?",
        "soft",
        "It says, come back. There's a heart. The heart took three of the days.",
      ],
      ["I'll keep it with me.", "shy", "Left pocket. Over the important bit."]
    ),
    v(
      "smirk",
      "All right, hotshot. I'm going to kiss you on the cheek, and then we're both going to be very normal about it.",
      [
        "Extremely normal.",
        "grin",
        "You've gone pink. Good. It matches my light.",
      ],
      [
        "Only the cheek?",
        "wink",
        "Win the next one. Then we'll talk about geography.",
      ]
    ),
    v(
      "soft",
      "When this is all over, I want a garden. And a door that isn't a hatch. And you, being terrible at gardening.",
      [
        "I'd be so bad at it.",
        "grin",
        "The worst. Things would wilt as you walked past. I can't wait.",
      ],
      [
        "What would we grow?",
        "smirk",
        "Potatoes. For the soup. You did this to yourself.",
      ]
    ),
  ],
  later: [
    v(
      "grin",
      "I was just passing. With a flask. And two cups. Completely by chance.",
      [
        "What a coincidence.",
        "wink",
        "I've been passing for an hour. Drink up.",
      ],
      ["Is it soup?", "smirk", "It's tea. I love you, I'm not a monster."]
    ),
    v(
      "smirk",
      "Somebody's painted a heart on your Walker's foot. Disgraceful. Do you like it?",
      [
        "It's lovely.",
        "shy",
        "It's nail polish. I've none left and no regrets.",
      ],
      [
        "Who could it be?",
        "wink",
        "Some awful romantic. I'd marry them, if I were you. Well. You know.",
      ]
    ),
    v(
      "grin",
      "Do the face. The one you do right before you win.",
      [
        "What face?",
        "shy",
        "That one! Oh, that's it. I'm useless for the rest of the day.",
      ],
      [
        "There's no face.",
        "smirk",
        "There's a face. I've drawn it inside my helmet.",
      ]
    ),
    v(
      "wink",
      "My crew have a bet on when you'll ask me to dinner. I've got money on today.",
      ["Dinner, then?", "grin", "Yes! Pay up, lads! I mean. Yes. I'd love to."],
      [
        "What are the odds?",
        "soft",
        "Terrible. I bet on you anyway. I always do.",
      ]
    ),
  ],
  comfort: [
    v(
      "soft",
      "Budge up. I'm not here to talk about it. I brought biscuits, and I'm going to sit here.",
      ["Thanks, Juno.", "soft", "Shh. Biscuit."],
      [
        "I was awful.",
        "worried",
        "You got back up. I only ever see the ones who don't. Have a biscuit.",
      ]
    ),
    v(
      "smirk",
      "Three in a row. Do you know what I call a pilot who falls down three times and climbs back in?",
      [
        "Stubborn?",
        "grin",
        "Mine. I was going to say mine. But yes, also that.",
      ],
      ["Slow to learn?", "soft", "My favourite. Now up you get."]
    ),
    v(
      "soft",
      "I've pulled champions out of ditches. Every one of them said, I nearly had it. What do you say?",
      [
        "I nearly had it.",
        "grin",
        "That's the spirit. That's word for word the spirit.",
      ],
      [
        "I was nowhere near.",
        "wink",
        "Honest and good-looking. I may have to keep you.",
      ]
    ),
    v(
      "shy",
      "Come outside. No Walkers, no maps. The sky's doing something ridiculous.",
      [
        "Just for a minute.",
        "soft",
        "That's what I said, an hour ago. Come on. Hold my hand, it's dark.",
      ],
      [
        "I should keep at it.",
        "worried",
        "You should breathe. The war will still be awful in ten minutes. Come on.",
      ]
    ),
  ],
};

const CASS: Costar = {
  id: "cass",
  name: "Cass",
  title: "Rides out ahead",
  story: [
    v(
      "shy",
      "You're her, aren't you? The one they turn the radio up for. I'm Cass. I ride out ahead and count what's waiting for you.",
      [
        "How many this time?",
        "grin",
        "I lost count. You walked past, and I lost count.",
      ],
      [
        "Count better, then.",
        "smirk",
        "I'll practise. I'll need to see you a lot more, for the practice.",
      ]
    ),
    v(
      "smirk",
      "I had a whole speech for this. I practised it on my bike for sixty miles.",
      [
        "Let's hear it.",
        "shy",
        "Hello. There was more, but that's the part I can stand behind.",
      ],
      ["And?", "grin", "And then you looked at me. So that's the speech gone."]
    ),
    v(
      "soft",
      "I brought you something from out past the line. It's a rock. I want to be honest with you about that.",
      [
        "It's a nice rock.",
        "grin",
        "It's the nicest one for forty miles. I checked.",
      ],
      [
        "You brought me a rock.",
        "smirk",
        "I carried it in my top pocket, where the map goes. I got very lost.",
      ]
    ),
    v(
      "soft",
      "It's quiet out there at night. Just me, the stars, and your battles on the radio.",
      [
        "Doesn't it get lonely?",
        "shy",
        "It used to. Then you started winning at bedtime.",
      ],
      [
        "Which stars?",
        "smirk",
        "I've named one after you. It's the one that won't sit still.",
      ]
    ),
    v(
      "shy",
      "The quartermaster says you've worn through three pairs of gloves. So I made you these. The thumbs are thumbs, mostly.",
      [
        "They're perfect.",
        "grin",
        "One of them has six fingers. But thank you.",
      ],
      [
        "You knit?",
        "smirk",
        "Long nights. Steady hands. You'd be amazed what I can do with bad wool.",
      ]
    ),
    v(
      "smirk",
      "Can I tell you a secret? I'm meant to report straight to command. I come here first.",
      [
        "Why?",
        "soft",
        "They want to know about the enemy. I want to know if you've eaten.",
      ],
      ["You'll get in trouble.", "wink", "I'm fairly sure I'm in it already."]
    ),
    v(
      "grin",
      "You've got something in your hair. It's a bolt. Does that happen a lot?",
      [
        "Constantly.",
        "wink",
        "I'm keeping it. Don't look at me like that, you've got thousands.",
      ],
      [
        "Get it out, then.",
        "shy",
        "Hold still. There. That took far longer than it needed to. I'm not sorry.",
      ]
    ),
    v(
      "shy",
      "I watched you fight today, from the ridge. I was meant to be counting their guns.",
      [
        "How many were there?",
        "grin",
        "No idea. You did the thing with your shoulder before you fired, and I was gone.",
      ],
      [
        "Were you watching me?",
        "smirk",
        "Purely professionally. My mouth was open the whole time.",
      ]
    ),
    v(
      "worried",
      "I'm told there's a dance in the canteen on Friday. I'm told people go to these in pairs.",
      [
        "Are you asking me?",
        "shy",
        "I'm building up to it. I'm at the foot of it. It's a big hill.",
      ],
      [
        "Pairs of what?",
        "grin",
        "I'd hoped people. You and me, say. There. I've said it.",
      ]
    ),
    v(
      "worried",
      "They nearly had me today. I was lying in a ditch, and all I could think was, I never finished your gloves.",
      [
        "Come here.",
        "soft",
        "I'm all right. I'm all right now. Give me a minute, though.",
      ],
      [
        "Don't do that to me.",
        "soft",
        "No. I'll stay out of ditches. I've got somewhere to be now.",
      ]
    ),
    v(
      "grin",
      "You dance the way you fight. I've got bruises. I've never been happier.",
      [
        "You stepped on me too.",
        "wink",
        "I was hoping we'd call that the romantic part.",
      ],
      [
        "Again on Friday?",
        "smirk",
        "Every Friday. I've told command there's a build-up in the canteen.",
      ]
    ),
    v(
      "soft",
      "If the radio ever goes dead out there, look up. I'll send a flare. Green means I'm on my way home.",
      [
        "And red?",
        "smirk",
        "There's no red. I threw the red ones away. I'm always on my way home.",
      ],
      ["Home is here?", "shy", "Home's about your height. Bolts in its hair."]
    ),
    v(
      "worried",
      "I've been offered a desk. Dry socks. A window. Nobody shoots at a desk.",
      [
        "Take it. Be safe.",
        "soft",
        "I looked out of the window. You weren't in it. I gave the desk back.",
      ],
      [
        "You'd hate a desk.",
        "grin",
        "I'd count paperclips and think about you. I said no before they'd finished.",
      ]
    ),
    v(
      "shy",
      "I've drawn you a map. Every place I've ever been. That cross is where I stopped wanting to leave.",
      [
        "That's this hangar.",
        "soft",
        "About where you're standing, actually. You're on the cross.",
      ],
      [
        "It's beautiful.",
        "shy",
        "I had a clever line for that. It's gone. You're beautiful. That's all I've got.",
      ]
    ),
    v(
      "smirk",
      "I'd like to kiss your hand. I know it's old-fashioned. I've thought it through, and it's that or faint.",
      [
        "Go on, then.",
        "shy",
        "There. Don't wash it. No, do, there's oil everywhere. But think of me.",
      ],
      [
        "I'd like to see you faint.",
        "grin",
        "I'd do it beautifully. You'd have to catch me. You see the flaw.",
      ]
    ),
    v(
      "soft",
      "When this is done, I want one chair by one window, and nothing to count. Two chairs. I meant two.",
      [
        "Is one of them mine?",
        "shy",
        "They're both yours. I'll sit on the rock.",
      ],
      [
        "With cushions?",
        "grin",
        "I'll knit them. They'll be terrible. We'll be so happy.",
      ]
    ),
  ],
  later: [
    v(
      "worried",
      "I came in the back way. Didn't want to make a fuss. I've knocked over something enormous.",
      [
        "I heard.",
        "shy",
        "Everyone heard. I love you. Please don't look behind me.",
      ],
      [
        "Was it important?",
        "grin",
        "It was a Walker's foot. It's more of a door now.",
      ]
    ),
    v(
      "smirk",
      "Somebody left flowers in your cockpit. Weeds, really. Handsome fellow, I expect.",
      ["Very handsome.", "shy", "I'll pass that on. He'll be unbearable."],
      [
        "They made me sneeze.",
        "grin",
        "That'll be the love. Or the hay fever. I'm no botanist.",
      ]
    ),
    v(
      "soft",
      "I've counted the days since I met you. I count everything, it's a curse. It isn't enough of them.",
      [
        "We'll get more.",
        "soft",
        "Then I'll need a bigger notebook. And better pencils. And you.",
      ],
      ["How many is it?", "smirk", "All the good ones."]
    ),
    v(
      "grin",
      "Dinner. You, me, a tin of something. I've got a candle. It's a flare, so we'll have to be quick.",
      [
        "I'll bring the opener.",
        "wink",
        "This is why you're the brains. And the looks. I bring the flare.",
      ],
      [
        "How romantic.",
        "smirk",
        "Eleven minutes of the best light you've ever been seen in.",
      ]
    ),
  ],
  comfort: [
    v(
      "worried",
      "I'm not going to say anything clever. I heard it on the radio, and I turned the bike round.",
      [
        "You came all that way?",
        "soft",
        "It wasn't far. It was quite far. It doesn't matter. I'm here.",
      ],
      ["I lost.", "soft", "I know. You're still the best thing on that radio."]
    ),
    v(
      "smirk",
      "I've put the kettle on, and I'm sitting on your helmet, so nobody can ask you to do anything for ten minutes.",
      [
        "Thank you.",
        "soft",
        "Take your time. I've nowhere to be, and I've got your helmet.",
      ],
      [
        "I want it back.",
        "grin",
        "I know you do. That's why they'll never beat you. Tea first.",
      ]
    ),
    v(
      "soft",
      "Do you know what I see from the ridge when you lose? You, getting up. Every time. I've got it in the notebook.",
      ["How many times?", "shy", "Every one. I underline them."],
      [
        "Not today.",
        "worried",
        "Today too. You're standing, aren't you? I'll get my pencil.",
      ]
    ),
    v(
      "shy",
      "Look up a second. No, higher. That's your star. It falls over all the time, and it's always back by morning.",
      [
        "Is that true?",
        "soft",
        "It's a very reliable star. I'd know. I check on it most nights.",
      ],
      [
        "Stars don't fall over.",
        "grin",
        "This one's clumsy. It's part of the charm.",
      ]
    ),
  ],
};

export const COSTARS: Readonly<Record<CostarId, Costar>> = {
  juno: JUNO,
  cass: CASS,
};

/** Who turns up for you: the other one. */
export function costarFor(body: PilotBody): Costar {
  return body === "her" ? CASS : JUNO;
}

/** Everything they say, for the recording. */
export function costarLines(id: CostarId): string[] {
  const { story, later, comfort } = COSTARS[id];
  return [...story, ...later, ...comfort].flatMap((visit) => [
    visit.say,
    ...visit.replies.map((r) => r.say),
  ]);
}
