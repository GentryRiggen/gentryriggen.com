/**
 * What changed in each Floodgate release, newest first. Shown on the
 * Versions page. Every bump of FLOODGATE_VERSION needs an entry at the top
 * (a test enforces it), in plain words a young player or their parent would
 * follow.
 */
export interface Release {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG: readonly Release[] = [
  {
    version: "2.1.0",
    date: "2027-01-01",
    title: "Who wants the river?",
    highlights: [
      "You can move the bridge now. Drag it anywhere, as often as you like: it turns itself across the river and steps over to the middle",
      "Dig as deep and as wide as you want under the bridge. It stands on stone legs and stays up. It only needs some water to run under it",
      "There's no bridge to look after unless you choose one",
      "Whoever moves in changes what you have to do. A mill wants running water. A fountain, a castle's moat, a field and some palm trees want the flood brought to them. Draw a ditch from the river, and near enough is right",
      "A bakery, a school or a big wheel only wants dry feet, but they build right where the last flood ran. So last year's ditches and walls hardly ever do for this year",
      "Everybody who gets their water makes the town better known: three more people move in for each of them, every year",
      "The second drop is for all of them now, and the third for half of your earth left over",
      "A town you've already begun goes on where it was",
    ],
  },
  {
    version: "2.0.0",
    date: "2027-01-01",
    title: "Flood years",
    highlights: [
      "A new game to begin with: a town of three houses, a river, and a flood that is coming. Build whatever you like, for as long as you like. Then pull the lever, and watch",
      "Somebody got wet? Rewind puts it all back to just before the flood, in one tap, as often as you want. The same flood comes again, so you can see what your idea changed",
      "You can rewind while it's still coming down, or press Faster to get to the end",
      "Every year has three drops: everybody dry, one thing the town asks for (fill the pond, save the bridge, keep a picnic dry), and a third of your earth left over",
      "Then somebody new wants to move in, and you choose where. Up the hill is safe. By the river is where more people want to live. Each place brings the town something useful too",
      "The next flood is bigger. Some come as one wave, some last, and some come twice. What you built last year is still there",
      "Six years, then the town is yours to keep, and there's a new valley: green ones, snowy ones, deserts, moors and valleys in autumn. There are ten",
      "Stuck? After three wet tries you can mop up and go on anyway",
      "The four old valleys are under Just dig, with their towns, finds and wishes as you left them. The dares haven't changed",
      "Hold it! has gone. This is what it wanted to be",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-12-31",
    title: "The town comes back",
    highlights: [
      "People live in the valleys now. Wake a place and they come walking in, and something new goes up: the mill runs, so there's a bakery",
      "Watch it grow from nobody at all to a hamlet, a village, a town and a grand town. The line under the valley's name shows how far it is to the next one",
      "The town has wishes, one at a time. A hill for kites, a moat for the windmill, a piano. Use the tools you already have",
      "Floods do no harm. Everybody has a rubber ring, and when it's dry again they put the town back up",
      "Tap somebody. They'll have something to say",
      "Dares, Hold it! and buried things all count: each of them brings more people to live there",
      "Digging does what you meant. Carry on a ditch in short swipes and it stays one ditch. Stop just short of the river and it joins up. Walls reach the bank by themselves, and a shaky finger still draws a calm line",
      "Put a stone wall in the wrong place? Dig it out again",
      "Easier to hold: a new open hand moves the valley with one finger, and a second press shows all of it. On a phone every tool is out, one tap away. Tap the gate's handle to open or shut it, or tap the word you want",
      "Moving about with a boom or a toy in hand no longer sets it off, and the view stays still while you dig near the edge",
      "The valley's page shows what made the town grow, and what it's wishing for. What you did before today counts too",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-12-31",
    title: "A closer look",
    highlights: [
      "Come in close and your hand gets finer. Pinch in to cut a thread of a ditch, then go back out for the big digging",
      "It works for all of it: thin walls of earth, neat rows of stone, and a boom small enough for one rock",
      "A new button shows the valley in layers. Dark is deep, pale is high, and the water goes bluer the deeper it is. You can dig with it on",
      "The ring stays level over a hole, so you can see exactly what you're about to do",
      "Putting a second finger down to move the valley no longer undoes your last swipe, or counts as one in a dare",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-12-31",
    title: "Open the gate",
    highlights: [
      "A real river, in a valley you dig with your finger. Lead it, hold it back, or let it go",
      "The gate has three stops: shut, river and FLOOD. Shut it and the river piles up behind. Wait longer, get more",
      "Earth digs. Sand runs back in. Rock doesn't care, so go round it, or go boom",
      "Dig, pile up earth, lay stone, blast, or drop a piano in and see where it ends up. Undo takes back a swipe",
      "Four valleys: Dry Creek, Red Canyon, Hot Rock Island with its lava, and Castle Beach, where the sea wants its sand back",
      "Five thirsty places in each. Get water to them and the grass, the animals and the light come back",
      "Dares: six small puzzles in every valley. Any number of swipes will do it. Fewer earns more drops",
      "Hold it! Build a dam and keep the little town dry. After every flood the town sends help, and you pick one",
      "Three things are buried in every valley. Something on top gives each of them away",
      "Your valley is as you left it when you come back, and it all works with no internet",
    ],
  },
];
