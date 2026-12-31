/** Everything said at the Big Match. Whole sentences, each recorded. */
export const LAND_LINE =
  "Welcome to the Big Match! Everybody has come to see you. No pressure.";

export const KICK = {
  line: "You're the ball. There's the goal. In you go!",
  save: "Saved! Oh look, he's doing his little dance.",
  up: "Er, is the goal meant to have legs?",
  faint: "The goalkeeper needs a lie down.",
  back: "Aw. It missed you. It's coming back!",
  won: [
    "Goal! Although the goal did most of the running.",
    "They moved the goalposts! You still scored.",
    "Back of the net! And the front. And the legs.",
  ],
} as const;
export const HURDLE = {
  line: "Hurdles! Hold turbo for a great big jump.",
  bonk: "That counts. Nobody saw. Well, everybody saw.",
  house: "Who put a house on the track?",
  run: "Now the hurdles are running! That's cheating! Probably.",
  trip: "They fell over a hurdle!",
  won: [
    "Hurdles, it turns out, are terrible at hurdles.",
    "Gold for the car! The hurdles would like another go.",
  ],
} as const;
export const BOWL = {
  line: "You're the bowling ball. The flag is on the front pin. Easy!",
  part: "They moved! Are pins allowed to move?",
  back: "Here's your ball back!",
  hop: "They jumped over you! All of them!",
  giggle: "Oh dear. They're laughing too much to look.",
  won: [
    "Strike! Who's laughing now? Oh. They still are.",
    "Every single one! That will teach them to giggle.",
  ],
} as const;
export const GOLF = {
  line: "Just pop yourself in the hole. It isn't going anywhere.",
  whack: "Ooh! Right on the bumper.",
  move: "Did that hole just move?",
  mole: "There's a mole! It's carrying the hole!",
  won: [
    "Plop! A hole in one. One of you, one hole.",
    "The mole says you can keep it. It has plenty of holes.",
  ],
} as const;
export const DIVE = {
  line: "It's only a little dive. Off you go, all the way up.",
  top: "Goodness. That is a very small pool.",
  walk: "Excuse me! Where are you taking that pool?",
  won: [
    "Splash! The judges are very, very wet.",
    "Lovely dive! Now somebody has to fill it up again.",
    "The pool caught you! What a good pool.",
  ],
} as const;
export const SUMO = {
  line: "Push the duck off the mat. Politely, if you can.",
  bump: "He didn't even notice. He might notice a horn.",
  quack: "He quacked at you! And now he's bigger! How rude!",
  grow: "Oh! You got bigger! Say that again!",
  huge: "Now that's what I call a horn.",
  more: "Oh. He was only getting started.",
  won: [
    "He was mostly air, you know. So were you.",
    "Off he goes! He'll be sulking about this for weeks.",
  ],
} as const;
export const PLACE = {
  goal: "Goal! The crowd goes wild! The crowd is mostly ducks.",
  snail: "That snail has been running this race since last summer.",
  snailGo: "It heard you! Look at it go! Well, it's going.",
  snailWon: "It won! It actually won! Somebody hug that snail!",
  pool: "No bombing in the pool! Oh, go on then.",
} as const;

export const saidIn = (words: object): string[] =>
  Object.entries(words)
    .filter(([k]) => k !== "line" && k !== "won")
    .map(([, v]) => v as string);
