/**
 * What the narrator says about what just happened. She likes the driver a
 * lot, is surprised by everything, and has a long quarrel with the gnomes.
 * Every line is recorded (`node scripts/quiz/run.mjs tides-out-voice`), so no
 * numbers or names are put in. Never mean, never "you lost", never a hint.
 */
export const REMARKS = {
  /** A gnome is knocked over. */
  gnome: [
    "Not the gnomes!",
    "That gnome had a family! Of gnomes!",
    "He was just standing there!",
    "Sorry, little guy!",
    "The gnomes are writing this down.",
    "One gnome down. A million to go.",
    "His hat! Somebody get his hat!",
    "Oh, he'll be fine. He's made of garden.",
    "The gnomes are having a meeting about you.",
    "Boing! Bye, gnome!",
    "He says he meant to do that.",
    "I think that one was the boss.",
  ],
  cow: [
    "Moo-ve over!",
    "Why is there a cow at the bottom of the sea?",
    "Flying cow! That's a flying cow!",
    "The cow says, wheee!",
    "Holy cow!",
    "Don't have a cow. Too late!",
  ],
  toilet: [
    "Did you just hit a toilet?",
    "Oops! Somebody was using that!",
    "Nobody look. Nobody look.",
    "And that's why you always flush.",
  ],
  piano: [
    "That was my favorite song!",
    "Plink, plonk, crash!",
    "You play the piano beautifully. Badly, but beautifully.",
  ],
  jelly: ["Wobble wobble wobble!", "Jelly! It didn't feel a thing."],
  pizza: ["Pizza delivery!", "Who ordered the flat one?"],
  sofa: [
    "Excuse me, somebody was sitting there!",
    "That's one way to move a couch.",
  ],
  duck: [
    "Quack! I mean, ouch!",
    "The ducks saw that. The ducks see everything.",
  ],
  fridge: ["You broke the refrigerator! Is there cake in it?", "Cool!"],
  flamingo: [
    "Flamingo down!",
    "He was standing on one leg. That was his first mistake.",
  ],
  dino: ["That thing's been extinct for years, and you still hit it."],
  /** Straight into something hard. */
  bump: [
    "Bonk!",
    "That rock came out of nowhere!",
    "The rock wins.",
    "Did you see that rock hit us?",
    "Ow! My everything!",
    "The brakes work! Oh wait, that was a wall.",
    "Beep beep! Rocks can't hear you.",
    "Good news. The rock is okay.",
    "I meant to close my eyes. Oh, I did.",
    "And that's how you park.",
  ],
  /** Landed on her head. */
  botch: [
    "Wrong way up!",
    "The wheels go on the bottom!",
    "That was almost a landing!",
    "Upside down is still a direction.",
    "Ta da! Oh. Ow.",
    "My lunch is where my hat was.",
    "Again! But with more wheels!",
    "Who put the ground there?",
  ],
  /** A very long time in the air. */
  bigair: [
    "I can see my house from here!",
    "We're a plane now!",
    "Wheeeee!",
    "Is it supposed to go this high?",
    "Hello, birds!",
    "I forgot what the ground looks like!",
    "Please keep your arms inside the car!",
    "Tell my mom I can fly!",
  ],
  /** Three tricks or more, linked. */
  combo: [
    "You're a pancake master! Flip, flip, flip!",
    "Stop it! No, don't stop it!",
    "How are you even doing that?",
    "I'm so dizzy, and I love it!",
    "Again, again, again!",
    "Somebody film this!",
    "That's not driving. That's dancing!",
    "The gnomes are taking notes!",
  ],
  hole: [
    "You went down the drain!",
    "Glug, glug, glug!",
    "So that's where all the socks go.",
    "Hello down there!",
    "You're a bath toy now!",
  ],
  spat: [
    "And it spat you out!",
    "It says you taste like tires.",
    "Burp! Excuse me.",
    "Too crunchy, I guess!",
  ],
  boing: [
    "Boing, boing, boing!",
    "Don't touch the clouds, they're wet!",
    "Higher! Higher!",
    "I left my tummy up there!",
    "You're a kangaroo with wheels!",
  ],
  cannon: [
    "Three, two, one, why?",
    "This is a terrible idea. Go!",
    "Next stop, over there somewhere!",
    "Did anybody check where this one points?",
    "Goodbye, everybody!",
  ],
  loop: [
    "Upside down! Right side up! Upside down!",
    "Hold on to your eyebrows!",
    "Whoooa!",
    "My hat! I don't even have a hat!",
  ],
  hoops: [
    "You're a circus dog!",
    "Right through the middle!",
    "The crowd goes wild! The crowd is one crab.",
  ],
  honk: [
    "Honk! What's that? Honk!",
    "They heard you. Everybody heard you.",
    "Is that your real voice?",
    "Beep yourself!",
    "Yes, yes, we know, you have a horn!",
    "Honk if you love honking!",
  ],
  /** Nothing pressed for a while. */
  idle: [
    "Hello? Is this thing on?",
    "Are we parked?",
    "I spy, with my little eye, a car that isn't moving.",
    "The snails are passing us.",
    "I'll just count the sand. One. Two. Three.",
    "Psst! The big orange button. Just saying.",
    "Are you eating a sandwich? Can I have some?",
    "A gnome just asked me if you're a statue.",
    "La la la. Waiting. La la la.",
    "It's so quiet, I can hear a crab thinking.",
  ],
  /** Bumped another driver. */
  bonk: [
    "Beep beep! Coming through!",
    "Sorry! Not sorry! No, sorry!",
    "They started it!",
    "Bumper cars!",
    "Say hello to your new friend!",
    "That's called a car hug.",
  ],
  strike: [
    "Strike! Even the ones that were hiding!",
    "You could do this for a job!",
  ],
  goal: ["Goal! Goal! Goal! Goal!", "And the goalkeeper is a crab!"],
  dominoes: ["So satisfying!", "Now who's going to put those back?"],
  pile: ["I love a mess!", "Clean up that room! Just kidding."],
  /** Tracks round and round on one spot. */
  spin: [
    "Round and round we go!",
    "I'm going to be sick. Do it more!",
    "Are you drawing a donut?",
  ],
  /** Up a very high place, stood on it. */
  high: ["Don't look down. I looked down.", "King of the sand castle!"],
  /** Now and then, for no reason at all. */
  random: [
    "Fun fact. A shrimp's heart is in its head.",
    "Fun fact. An octopus has three hearts, and it still forgot my birthday.",
    "Fun fact. Otters hold hands when they sleep.",
    "Fun fact. Sea stars don't have brains. Neither does that rock.",
    "Fun fact. A blue whale's tongue weighs as much as an elephant.",
    "Fun fact. Crabs walk sideways because nobody told them about the front.",
    "Did you hear that? Me neither.",
    "What's a pirate's favorite letter? You'd think it's R, but it's the C!",
    "Why did the crab never share? Because he's shellfish!",
    "What do you call a fish with no eyes? Fsh!",
    "Why don't oysters share their pearls? They're shellfish too!",
    "How does the sea say hello? It waves! Well, it used to.",
    "What did the ocean say to the sand? Nothing. It just left.",
    "I'm pretty sure that crab is following us.",
    "Somebody left the plug out. Oh right. That was you.",
    "If you see my sunglasses, they're the big ones.",
    "I used to be a submarine. True story.",
    "Do you smell that? It smells like Tuesday.",
    "Left! Right! Up! I'm just saying words.",
    "Whatever you do, don't press the... never mind. You pressed it.",
  ],
} as const;
export type Topic = keyof typeof REMARKS;
export const TOPICS = Object.keys(REMARKS) as Topic[];

/** Driving into a place she has been before. */
export const BACK_AGAIN: Readonly<Record<string, readonly string[]>> = {
  coral: [
    "Back in Coral Bay! The whale says hi.",
    "Home sweet home! Mind the plug hole.",
  ],
  wrecks: [
    "The Ship Graveyard! Shh, they're sleeping.",
    "All these ships, and nobody can find the keys.",
  ],
  smokers: ["Smoker Ridge! Hot, hot, hot!", "Don't pet the volcano!"],
  ice: ["Brrr! The Frozen Sea!", "Did you bring a scarf for the car?"],
  trench: [
    "It's so dark! Who turned off the sea?",
    "Midnight Trench! Everything that glows is friendly. I think.",
  ],
  stunt: [
    "The Stunt Park! Your seat belt is crying.",
    "Stunt Park! What could go wrong? Everything! Yay!",
  ],
};

/** The end of a job, by how it went. The numbers are on the card. */
export const JOB_END = {
  perfect: [
    "Three stars! You're amazing!",
    "Perfect! I'm telling everybody!",
    "Three stars! Even the gnomes are clapping!",
  ],
  good: [
    "Nice driving!",
    "You did it! I only closed my eyes twice!",
    "Yes! That was so good!",
  ],
  lost: [
    "So close! One more go?",
    "Oops! That was fun anyway!",
    "Almost! The sea says, ha ha!",
  ],
} as const;
