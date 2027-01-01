/** What folk say when they are tapped: written, never recorded. */

/** What is going on round them. */
export type FolkMood = "day" | "afloat" | "wet" | "party" | "dry";

const LINES: Readonly<Record<FolkMood, readonly string[]>> = {
  day: [
    "Morning. Or is it? We've no clock.",
    "You've got a very big finger.",
    "Came for the water. Stayed for the pie.",
    "That hill wasn't there yesterday.",
    "I'm not lost. I live here.",
    "My cat is in charge. I just help.",
    "Did you dig that? By hand?",
    "I'm late. I don't know for what.",
    "Nice river. Is it yours?",
    "Somebody said there'd be a big wheel.",
    "Lost a sheep. It's behind me, isn't it?",
    "We vote on things here. Mostly soup.",
    "Mind the flowers. They're new.",
    "I was told there would be ducks.",
  ],
  afloat: [
    "Lovely day for it.",
    "Same time tomorrow?",
    "I was going this way anyway.",
    "It's quicker than the bus.",
    "Could you steer me left a bit?",
    "My sandwich is fine. Thanks for asking.",
    "I can see my house. It's floating too.",
    "Don't mind me. Just passing.",
    "Wheee. I mean, good afternoon.",
    "Best seat in the valley.",
    "Is this the slow lane?",
    "I packed the ring. Everybody laughed.",
  ],
  wet: [
    "My socks.",
    "These shoes were dry. Once.",
    "Is it meant to be in the kitchen?",
    "I've just mopped.",
    "It's only water. Lots of it.",
    "I'll get the ring.",
    "Somebody left the river on.",
    "There's a fish in my boot.",
    "Uphill, everybody. No running.",
    "The ducks look smug about this.",
    "Well, the plants are happy.",
    "I can feel my toes swimming.",
  ],
  party: [
    "Hooray. What are we cheering?",
    "We've got a sign and everything.",
    "Three cheers. I can only do two.",
    "There's cake. There was cake.",
    "I'd like to thank the river.",
    "Look how many of us there are.",
    "I'm dancing. This is how it looks.",
    "Put it on a postcard.",
    "Was that fireworks, or the baker?",
    "My hat! Never mind. Hooray!",
    "We should do this every flood.",
    "I've told everybody it was me.",
  ],
  dry: [
    "Is that a river? I've read about those.",
    "I'd offer you tea. No water.",
    "It rained once. Grandma saw it.",
    "My fishing rod is very bored.",
    "The pond? It's the dusty bit.",
    "We do have a boat. Don't laugh.",
    "I'm so thirsty I tried a cactus.",
    "Pull the handle. Go on. I can't reach.",
    "Nice and quiet. Too quiet.",
    "Even the mud has dried up.",
    "I keep ducks. Well, I kept ducks.",
    "Swimming lessons are off today.",
  ],
};

/** `n`: any whole number, one more each time. */
export const folkLine = (mood: FolkMood, n: number): string =>
  LINES[mood][n % LINES[mood].length];
