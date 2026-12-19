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
      "soft",
      "So you're the one who climbed down the hole. I grew up two fields over. I'm Juno. I fly rescue, and I'm not here for you. Mostly.",
      [
        "Then why land here?",
        "smirk",
        "My passenger asked for this field by name. She's holding a rubbing of your core plate, and she won't say why.",
      ],
      [
        "Mostly?",
        "shy",
        "Pickup first. The woman in my back seat asked for this field by name. She's holding a rubbing of your core plate.",
      ]
    ),
    v(
      "soft",
      "Here's the rubbing my passenger gave me. See that nick in the seven? There's one just like it on your core plate.",
      [
        "She's been in here?",
        "worried",
        "She swears she's never seen yours. She took the rubbing off a Legion machine.",
      ],
      [
        "You checked mine?",
        "smirk",
        "Through the glass. I do have boundaries. Hers came off a Legion core.",
      ]
    ),
    v(
      "grin",
      "A Rattler in the back of the Maybe saw my rubbing of the Legion plate and accused me of pinching it off his machine.",
      [
        "Did he show you his?",
        "wink",
        "Asked him very nicely. Two plates, different numbers. Same nick in every seven.",
      ],
      [
        "What's the Maybe?",
        "smirk",
        "My ship. Named for the left engine. Anyway, his plate has that same crooked seven.",
      ]
    ),
    v(
      "worried",
      "There's no file on you. I had to start one before they'd let me put in an emergency contact. That line's still blank.",
      [
        "Put yourself down.",
        "shy",
        "In pen, then. And there's a call waiting for us from the woman who cut those plates.",
      ],
      [
        "Leave it blank.",
        "soft",
        "All right. You can still call me. The woman who cut those plates just did.",
      ]
    ),
    v(
      "smirk",
      "The engraver still has the bill for both sets of plates. Twenty years overdue. She'd like to know who to send it to.",
      [
        "Who signed it?",
        "soft",
        "Meridian Works. The address is a relay station up on the ridge. I know the way.",
      ],
      [
        "You're collecting debts now?",
        "grin",
        "Only on my way home. Meridian Works had an office up at the relay. Fancy a flight?",
      ]
    ),
    v(
      "soft",
      "At the relay I found a man on the roof. He'd climbed up to put the wires back. His hands were shaking too hard.",
      [
        "Did you help him?",
        "soft",
        "Held the ladder. He'd pulled them out himself, the night of the Stall.",
      ],
      [
        "What was he afraid of?",
        "worried",
        "Finishing. He pulled those wires by hand the night the Walkers stopped.",
      ]
    ),
    v(
      "worried",
      "The night of the Stall, the relay keeper saw every rescue light come on at once. Halfway up the mast, he saw the sky go pink.",
      [
        "All those pilots calling?",
        "soft",
        "That's what I thought. Then he gave me the call sheet. Not one name on it.",
      ],
      [
        "What time was it?",
        "soft",
        "Fourteen past two. I've got the call sheet here. It's blank.",
      ]
    ),
    v(
      "shy",
      "I held that blank page from the relay up to the lamp. You know what came through? A thumbprint, and the address of a dance hall.",
      [
        "Take me dancing.",
        "grin",
        "I was hoping you'd read it that way. The hall's a records office now. Terrible floor.",
      ],
      [
        "Someone wrote on top of it?",
        "smirk",
        "Heavy hand. It's a records office now. I know the woman with the keys.",
      ]
    ),
    v(
      "grin",
      "Found the file under unpaid accounts. Two seals in the wax, one from each army. I nearly put my thumb in the soft bit.",
      [
        "Still soft?",
        "worried",
        "Somebody opened it just before I did. There's a photograph missing from the sleeve.",
      ],
      [
        "Whose account?",
        "soft",
        "Meridian's. One bill for both armies. Somebody's just taken the photograph out.",
      ]
    ),
    v(
      "worried",
      "Eleven catches today. I kept checking the faces in case one was yours. The last one handed me the missing print.",
      [
        "I'm right here.",
        "soft",
        "I know. Let me just look at you for a second. There. Now look at the back of this print.",
      ],
      [
        "You'd find me.",
        "soft",
        "I'd find you if I had to take the whole sky apart. Turn the picture over.",
      ]
    ),
    v(
      "soft",
      "A Walker on its knees in the wheat. Someone wrote “Before” on the back. I keep thinking there ought to be another picture.",
      [
        "Before the Stall?",
        "worried",
        "Maybe. The photographer's on my old crew list. She gave up flying last winter.",
      ],
      [
        "Can we ask who took it?",
        "grin",
        "We can. I recognise the writing. She taught me to land on water.",
      ]
    ),
    v(
      "smirk",
      "My old instructor made us practise water landings till we could do them in the dark. Today I found out where she learnt.",
      [
        "Where?",
        "soft",
        "On the river by that field. She went back this winter with her camera.",
      ],
      [
        "How's her flying now?",
        "grin",
        "She's taken to boats. Went back to that field this winter for a second photograph.",
      ]
    ),
    v(
      "worried",
      "Same Walker, twenty winters later. Water up to its chest. There's ice halfway across the plain. A perfect circle of open water round it.",
      [
        "A spring underneath?",
        "soft",
        "That's what I put on the form. Then Overwatch asked for the original.",
      ],
      [
        "Who else has seen this?",
        "worried",
        "Overwatch knows there's a second print. They want my flight records.",
      ]
    ),
    v(
      "soft",
      "Overwatch wanted my log. I gave them what the Compact allows. Eleven pilots aboard, eleven safely home. They took my landing slot on the ridge.",
      [
        "What will you do?",
        "smirk",
        "Fly the long way. It takes me over your roof twice a day. About that pink light…",
      ],
      [
        "I'm sorry.",
        "soft",
        "My call. And the long way round takes me over your roof. You'll see my light tonight.",
      ]
    ),
    v(
      "shy",
      "I leave the pink light on even when I'm off shift. Tonight I was hoping you'd come out and meet me under it.",
      [
        "I'd like that.",
        "grin",
        "Good. Bring a coat. There's a stretch of open water I'd like to see at first light.",
      ],
      [
        "Just the two of us?",
        "soft",
        "Just us. I've got the Maybe till dawn. We could go and look at that circle in the ice.",
      ]
    ),
    v(
      "soft",
      "We came down inside that ring so gently the ducks stayed asleep. Then the ice rang under us. I felt it through your hand.",
      [
        "I felt it twice.",
        "worried",
        "So did I. Next thaw, let's come back. No engines this time.",
      ],
      [
        "Stay a little longer.",
        "shy",
        "I was hoping you'd ask. The ice has gone quiet. I can feel it in the glass now.",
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
        "I've been passing for an hour. The lake's clear tonight.",
      ],
      [
        "What are we drinking?",
        "smirk",
        "Tea. The good stuff stays on the Maybe. You'll have to come aboard.",
      ]
    ),
    v(
      "soft",
      "The crew can tell when I'm flying over the farm. Apparently I let the ship drift a little.",
      [
        "How far?",
        "grin",
        "About the length of a conversation. You're free tonight, aren't you?",
      ],
      ["Do they mind?", "smirk", "They've started leaving us the channel."]
    ),
    v(
      "smirk",
      "Someone's put a pink bulb in the hangar window. Nearly landed in the wheat coming home.",
      [
        "Does it look familiar?",
        "shy",
        "It looks like someone's waiting up for me. I could get used to that.",
      ],
      [
        "Too bright?",
        "grin",
        "Just right. I can see it all the way from the ice.",
      ]
    ),
    v(
      "shy",
      "The Maybe's empty. I've got an hour before the next call and a very good view from the roof.",
      [
        "Make room.",
        "grin",
        "There's always room. Mind the aerial. It's picking up something odd tonight.",
      ],
      [
        "How good a view?",
        "wink",
        "Come up and judge for yourself. The ridge lights are coming on in pairs.",
      ]
    ),
  ],
  comfort: [
    v(
      "soft",
      "Juno, rescue. I'm off duty. Would you like company, or would you like me to keep people out?",
      [
        "Company.",
        "soft",
        "Budge up, then. We can sit here till the lights go out.",
      ],
      [
        "Keep them out.",
        "soft",
        "I'll be by the door. Nobody gets past me tonight.",
      ]
    ),
    v(
      "worried",
      "That harness leaves a mark. Sometimes you can still feel it when you're trying to sleep.",
      [
        "I can feel it now.",
        "soft",
        "Here. Cold cloth. I've got a clean one in my bag.",
      ],
      [
        "It's the noise I remember.",
        "soft",
        "I know. I'll shut the hangar doors. It helps a bit.",
      ]
    ),
    v(
      "soft",
      "I've got your helmet. The crew wanted to hear what happened. I told them they'd have to wait.",
      [
        "I don't want to talk.",
        "soft",
        "Then they can wait. I'll leave this here.",
      ],
      [
        "Can I tell you?",
        "soft",
        "Of course. Let me turn this thing off. There. Just us.",
      ]
    ),
    v(
      "soft",
      "The cloud's lifted off the ridge. You can see the sea from the end of the strip tonight.",
      [
        "Walk with me?",
        "soft",
        "All the way to the water if you like. My watch is over.",
      ],
      [
        "I'd rather stay here.",
        "soft",
        "All right. I'll open this side a little. There. You can smell it.",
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
      "soft",
      "Cass. I ride out ahead. The summer I ran from the Legion, she put me to work mowing this field. She never let me near the vent.",
      [
        "You knew her?",
        "worried",
        "Well enough to know she'd want you to have this. Found it in her mailbox. Here, turn it over.",
      ],
      [
        "Why are you really here?",
        "smirk",
        "Scouting. Mostly. This was in her mailbox with my name on it. Here, turn it over.",
      ]
    ),
    v(
      "soft",
      "That's river clay, baked hard. Someone pressed a Legion core plate into it. See the little nick in the seven?",
      [
        "Same as mine.",
        "worried",
        "Down to the width of the cut. There's a Rattler yard a mile upstream. I'll go on up.",
      ],
      [
        "You brought me a rock.",
        "grin",
        "It's the nicest one for forty miles. I checked. Tomorrow I'll try the Rattler yard upstream.",
      ]
    ),
    v(
      "smirk",
      "The Rattlers let me see their core plate. Cost me a tyre and a lift into town for a dog. Worth it. Another crooked seven.",
      [
        "Same number?",
        "soft",
        "Different number. Same punch. I found the woman who made it.",
      ],
      [
        "Did the dog enjoy the ride?",
        "grin",
        "Very dignified in the turns. Took me straight to the woman who cut those plates.",
      ]
    ),
    v(
      "shy",
      "I stopped at the engraver's on my way back. I'm meant to report straight to command. I come here first.",
      [
        "What did she say?",
        "soft",
        "She knew my Legion salute. I left at sixteen. My hand still does it. She's kept the pay slips.",
      ],
      [
        "You missed me?",
        "grin",
        "Quite badly. And the engraver recognised my salute. She's still got her last pay slip.",
      ]
    ),
    v(
      "soft",
      "The engraver showed me her last pay slip. Meridian Works. My father used to get those envelopes. I thought they were his pension.",
      [
        "Where did he work?",
        "worried",
        "The relay up on the ridge. There's a road to it on his map. It isn't on mine.",
      ],
      [
        "Are you going up there?",
        "shy",
        "In the morning. I'll take his map. Mine ends a mile short of the relay.",
      ]
    ),
    v(
      "worried",
      "I climbed the mast. The cables were out, coiled and tied. My father used to tie that knot with his eyes shut.",
      [
        "Was he there that night?",
        "soft",
        "He always said he was home. There's a watch book in the hut. I brought it down.",
      ],
      [
        "Show me the knot.",
        "shy",
        "Give me your hand. Round twice, like that. Same knot round the watch book I found.",
      ]
    ),
    v(
      "soft",
      "The watch book stops at fourteen past two, the night of the Stall. Someone tore out the page below my father's initials.",
      [
        "Was he on watch?",
        "worried",
        "Yes. I can make out one more line if I hold the page sideways. An address.",
      ],
      [
        "What can you read?",
        "soft",
        "The address of a dance hall. In my father's hand. I know that long stroke on the H.",
      ]
    ),
    v(
      "shy",
      "I found the dance hall in the relay book. It's a records office now, except on Fridays. On Fridays it's still a dance hall.",
      [
        "Are you asking me?",
        "grin",
        "I'm building up to it. The clerk said she'd bring the relay file on Friday.",
      ],
      [
        "Did you find the file?",
        "smirk",
        "Friday, she says. Two tickets. I was rather hoping you'd take the other one.",
      ]
    ),
    v(
      "grin",
      "I owe you a dance. We spent all evening over that one contract. Meridian Works at the top, both armies' seals at the foot.",
      [
        "Your foot kept time.",
        "shy",
        "I wanted to ask. Then I saw the empty photograph sleeve. Someone got there before us.",
      ],
      [
        "Did you get a copy?",
        "soft",
        "A tracing. There's a number on the empty sleeve. I'll ask around downriver.",
      ]
    ),
    v(
      "worried",
      "A woman at the ferry knew the number on the empty sleeve. She fetched a print from the cabin. I had to sit down on the ramp for a bit.",
      [
        "Come here.",
        "soft",
        "I'm all right now. Give me a minute, though. Then have a look at the back.",
      ],
      [
        "What scared you?",
        "soft",
        "I know the field in the photograph. I've ridden across it a hundred times.",
      ]
    ),
    v(
      "soft",
      "A Walker kneeling in the wheat. “Before” on the back. I always thought the ones that stopped were standing up.",
      [
        "Before what?",
        "worried",
        "The woman wouldn't say. She runs the early ferry. I'll try again when it's quiet.",
      ],
      [
        "Was there a second print?",
        "smirk",
        "She asked me that too. Then she wrote the time of the first ferry on my wrist.",
      ]
    ),
    v(
      "smirk",
      "First ferry leaves at five. I was there at four. She was early too. We both pretended that was quite ordinary.",
      [
        "And the picture?",
        "soft",
        "She took it from a boat, the year the river took the fields. Same view, twenty winters on.",
      ],
      [
        "Did she trust you?",
        "shy",
        "Enough to lend me the second print. I promised I'd take it back before the ice goes.",
      ]
    ),
    v(
      "worried",
      "The whole flooded plain is frozen in this one. Except for a ring of open water round the kneeling Walker. I measured it twice.",
      [
        "How wide?",
        "soft",
        "Thirty feet. Someone at Overwatch drew the same circle on a survey before the flood.",
      ],
      [
        "Is it on your map?",
        "worried",
        "On an old survey. Same circle, drawn years before the water came up.",
      ]
    ),
    v(
      "soft",
      "I've drawn you a map. Every place I've ever been. That cross is where I stopped wanting to leave.",
      [
        "That's this hangar.",
        "shy",
        "About where you're standing, actually. You're on the cross. The copy I filed is blank here.",
      ],
      [
        "Who else has a copy?",
        "soft",
        "Command. Theirs is missing a few things. This place. The ferry. The circle in the ice.",
      ]
    ),
    v(
      "shy",
      "I brought the bike round. Two helmets this time. I'd like to show you that ring in the ice.",
      [
        "How far?",
        "grin",
        "Forty miles to the water. Sixty if we take the coast road. I vote sixty.",
      ],
      [
        "Will we be back by dark?",
        "smirk",
        "If we have to. I was hoping to see what happens at the lake when the sun goes down.",
      ]
    ),
    v(
      "soft",
      "When the ice rang, you took my hand. I spent the whole ride back trying to remember which of us let go first.",
      [
        "I didn't want to.",
        "shy",
        "Neither did I. Next thaw we could go back. There's a second circle further out.",
      ],
      [
        "What made that sound?",
        "worried",
        "I don't know. I felt it again just now, leaning against your Walker.",
      ]
    ),
  ],
  later: [
    v(
      "grin",
      "The coast road's open. I've got a full tank and two hours till the tide turns.",
      [
        "How far can we get?",
        "smirk",
        "Far enough to be late back. I've packed for that.",
      ],
      [
        "Room for two?",
        "shy",
        "I've started keeping the spare helmet on the bike.",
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
      "smirk",
      "Another stone for the window. This one's got a line of white right through the middle.",
      [
        "Salt?",
        "soft",
        "Could be. I found it miles from the workings. I'll show you where.",
      ],
      [
        "We're running out of room.",
        "grin",
        "We are. I measured the other window on my way in.",
      ]
    ),
    v(
      "shy",
      "There's a band on the ferry tonight. I checked. They know the tune from the hall.",
      [
        "You owe me a dance.",
        "grin",
        "I do. I've been practising on the boat. It moves about as much as I do.",
      ],
      [
        "Can we just listen?",
        "soft",
        "I'd like that. You can see the lights under the ice from the bow.",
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
      [
        "I lost.",
        "soft",
        "I know. I wanted you to have someone here when you got back.",
      ]
    ),
    v(
      "soft",
      "They've left the lights on in the bay. I can turn them out if you're done for the night.",
      [
        "Leave them on.",
        "soft",
        "All right. I'll be just outside if you need a hand.",
      ],
      [
        "Please do.",
        "soft",
        "There. Takes a minute for your eyes to catch up. I'm here.",
      ]
    ),
    v(
      "soft",
      "I've got the late watch. Nobody else is coming up here for a while.",
      [
        "Can I sit with you?",
        "soft",
        "Of course. That side's out of the wind.",
      ],
      [
        "I need to be alone.",
        "soft",
        "I'll take the far end. There's a blanket on the rail.",
      ]
    ),
    v(
      "worried",
      "I saw the seat come clear from the ridge. It's a long few seconds before the chute opens.",
      [
        "It felt longer.",
        "soft",
        "I know. I'm still holding my breath a little.",
      ],
      [
        "I don't remember it.",
        "soft",
        "That's all right. I saw you land. That's the bit I wanted to see.",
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
