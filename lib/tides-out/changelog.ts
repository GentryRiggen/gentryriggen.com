/**
 * What changed in each Tide's Out release, newest first. Shown on the
 * Versions page. Every bump of TIDES_OUT_VERSION needs an entry at the top
 * (a test enforces it), in plain words a young driver or their parent would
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
    version: "4.0.0",
    date: "2026-12-31",
    title: "A whole universe",
    highlights: [
      "There's a universe down the plughole! Look for the planets floating over the middle of the sea bed, drive in, and you come out in the Middle of Everywhere",
      "It's an island in space with a planet on every side. Drive off the edge at one and you fly there",
      "Four new worlds: the Big Match, the Funfair, Goat Mountain and Inside the Arcade, next to the Moon and the Giant's Kitchen",
      "Six silly levels in every world, thirty-six altogether. Be a bowling ball, a snowball or the prize in a claw machine. Every one has a surprise",
      "Every world is a place to drive about in too, and each one is hiding a secret",
      "Some planets are still asleep. Win flags anywhere, and they wake up",
      "Be quick for a silver or gold crown, and start any level again with one tap",
      "Win every flag in a world and you get its car: the Moonstomper, the Winner's Cup, the Toastbird, Thunderbump, Billy GT or the Glitch",
      "To make room, the jobs, stars and pearls are gone. The sea bed is just for driving now. You keep every car you've earned",
    ],
  },
  {
    version: "3.0.0",
    date: "2026-12-31",
    title: "A much, much bigger sea bed",
    highlights: [
      "Drive out past the old edge! The sea bed is more than twice as big, with five new places all the way round it",
      "Drive through a jumbo jet at the Lost Airfield, under a giant sea king in the Sunken City, and through a T. rex's legs in Dinosaur Valley",
      "Go in at the gate of the biggest sandcastle ever at Sandcastle Shore, and right through a gold mine in Red Canyon",
      "Five really cool cars to earn, one in each new place. They're in five pieces! Look for the coloured lights, find all five and the car is yours for good",
      "They are Bonecrusher, the Sea King's Chariot, the Jump Jet, the Golden Nugget and King Crab. All the other cars are still free",
      "The road goes all the way out there, and the map shows how many pieces you've found",
      "Going up a big ramp, the car stays on it now instead of wandering off the side",
    ],
  },
  {
    version: "2.11.0",
    date: "2026-12-31",
    title: "Sixteen new cars",
    highlights: [
      "Sixteen more cars in the garage, every one of them free. That makes forty-nine!",
      "Real ones: a dragster, a go-kart, a night racer, a camper van, a taxi, a very long limo, a tractor and a cement mixer",
      "Silly ones: a steam train, a shopping trolley, a peeled banana, a burger, a giant roller skate, a dragon, a crocodile and an electric guitar",
      "The wheel arches of the real cars are properly dark inside",
    ],
  },
  {
    version: "2.10.1",
    date: "2026-12-31",
    title: "Shhh and Brrr",
    highlights: [
      "The storyteller was spelling her noises! Now she really says Shhh at the sleeping giant, and Brrr in the Frozen Sea",
      "She says Arrr, Sluuuurp, Whoooa and Looooong better too, and the fish with no eyes gets its joke back",
    ],
  },
  {
    version: "2.10.0",
    date: "2026-12-31",
    title: "Room to drive",
    highlights: [
      "The sea bed was too full! Now there's lots of open sand, so you can spot something far away, point your car at it and go",
      "There's just one of each silly pile to knock over: one stack of melons, one row of toilets, one gang of gnomes. Can you find them all?",
      "Rocks, coral and crates grow in patches now. Drive round them, or straight through the middle",
      "Fewer ramps, hoops and mystery boxes, so each one is worth the trip",
      "Things happen by surprise less often, there's less traffic, and the storyteller lets you drive in peace a bit longer",
    ],
  },
  {
    version: "2.9.0",
    date: "2026-12-31",
    title: "The open road",
    highlights: [
      "There's a road! It goes all the way round the bay and off to all six places, with nothing in the way",
      "Follow the pearls. There are ramps and boost pads along it, and arrows where it splits",
      "It changes as you go: swept snow in the Frozen Sea, ash at Smoker Ridge, glowing pebbles in Midnight Trench",
      "The other drivers use it too, mostly",
      "It's on the map, so you can always find your way somewhere",
    ],
  },
  {
    version: "2.8.1",
    date: "2026-12-30",
    title: "Out of the way!",
    highlights: [
      "The words are small now, and up in the sky on a phone, so you can see your car. Tap them and they go away",
      "Don't want them at all? There's a Captions switch in the menu",
      "Loops are filmed from the side, so you can watch yourself go all the way round",
      "No more giant coins right in front of your nose",
    ],
  },
  {
    version: "2.8.0",
    date: "2026-12-30",
    title: "Smash!",
    highlights: [
      "Drive straight through things! Rocks, crates, barrels, coral and ice all burst into bits now, and you keep going. Smash lots in a row",
      "Crates and barrels have coins in them",
      "Things too big to smash don't stop you dead any more. You slide along them, and little ramps you hit from behind you hop right over",
      "Your car helps with the steering: round what's in the way, and onto the ramp you were nearly lined up with. There's a switch for it in the menu",
      "Slide round a bend and sparks fly off your tyres. Blue, then gold, then pink. Straighten up and off you shoot",
      "Stuck? Hold on a second and your car jumps out by itself",
      "No more hiding behind signposts. Whatever gets between you and your car goes see-through",
    ],
  },
  {
    version: "2.7.1",
    date: "2026-12-30",
    title: "Screwed on properly",
    highlights: [
      "The diffuser fits snugly under the back of the low, fast cars. It used to dangle behind them",
    ],
  },
  {
    version: "2.7.0",
    date: "2026-12-30",
    title: "Shiny",
    highlights: [
      "The whole sea bed looks new: a real sun with real shadows, big clouds, rippled sand, and rock in layers",
      "Cars shine. Chrome is proper chrome now, paint has a gloss on it, and headlights are glass",
      "Tide pools you can see into, and a sea that glitters when it comes back",
      "Turbo fire burns blue, then orange, and your tyres leave real tracks",
      "Steering is easier: put your thumb down anywhere on the left. A little push turns a little, a big push turns a lot",
      "The turbo button has a ring that shows how much is left. In the air it says FLIP!",
      "A little round map in the corner shows where you are. Tap it for the big one",
      "The camera sits lower and looks round the bend with you",
      "Got a game controller? Plug it in and drive",
    ],
  },
  {
    version: "2.6.0",
    date: "2026-12-30",
    title: "The Giant's Kitchen",
    highlights: [
      "The door on the Moon opens now! Three Moon flags and you're through",
      "It goes to a giant's breakfast table, and you're the size of a pea. Shhh, he's having a nap",
      "Six new flags: a pea, an egg, some toast, a lot of knives, a bowl of cereal and some lovely soft hills",
      "Six more golden gnomes to find, and a toaster you can jump into",
      "Another door. It's shut. They're hammering again",
    ],
  },
  {
    version: "2.5.0",
    date: "2026-12-30",
    title: "The Custom Shop",
    highlights: [
      "Twelve new cars that look like the real thing: supercars, a muscle car, a rally car, a drift car, a lowrider, a police car, two off-roaders, a roadster, a quad and a great big truck",
      "Proper engine sounds to go with them, and brake lights",
      "The garage is a custom shop now. Twelve rims, six kinds of tyre, slammed to the floor or up on stilts",
      "Body kits, big wings, blowers and pipes that spit flames. Let go of TURBO and hear it pop",
      "Lights underneath in any colour, tinted windows, racing stripes, your own number and a number plate",
      "Hydraulics! Fit them, then honk",
      "Save up to four looks for every car in My builds",
      "Mix! makes something you might really see on the road. Crazy! doesn't",
    ],
  },
  {
    version: "2.4.0",
    date: "2026-12-30",
    title: "A Door in the Sand",
    highlights: [
      "There's a door standing in the sand near the start, with a gnome beside it. Drive through",
      "It goes to the Moon! Everything weighs next to nothing there, and there's a museum. Please don't touch the museum",
      "Six flags to get on the Moon, and not one of them is where a flag should be",
      "Every flag has a golden gnome hiding nearby, somewhere new each time",
      "The map has a Lands page, so you can go back to any of it whenever you like",
      "There's another door on the Moon. Three flags open it, and somebody is still hammering behind it",
    ],
  },
  {
    version: "2.3.0",
    date: "2026-12-30",
    title: "Mend the Titanic",
    highlights: [
      "There's a shipyard on the sea bed now, with a crane, a lot of gnomes in hard hats, and half a ship",
      "Twelve big parts of the Titanic are lost out there: funnels, the anchor, the grand staircase. Honk, and if one is near it answers! Hook it up, tow it home and watch the crane put it on",
      "The map shows about where to look, and Lost things shows what you still need",
      "Find all twelve and see what the gnomes have done to her. Then drive her",
      "A new car in the garage: Little Titanic",
      "When she's finished you can start again: the parts hide somewhere new every time",
    ],
  },
  {
    version: "2.2.0",
    date: "2026-12-30",
    title: "What Is Your Car?",
    highlights: [
      "Purple boxes! Drive into one and your car isn't a car any more. It might have legs. It might be a snail. It might be carried off by gnomes",
      "Ten wonky cars: Leg day, S-car-go, Car-ry on, Sticky, Car-rot, Have a ball, Looooong, Car-pet, Hiccups and Boing. TURBO does something different in every one",
      "Like one? There's a Silly tab in the garage, and there it stays on for as long as you want",
      "Things just happen now. A cow stops the traffic. A sofa goes for a drive. Somebody small may have his eye on your wheels",
    ],
  },
  {
    version: "2.1.0",
    date: "2026-12-30",
    title: "Who Said That?",
    highlights: [
      "Somebody is riding along with you! She has a real voice now, and something to say about everything. Try hitting a cow. Or a toilet. Or nothing at all for a while",
      "She worries about the gnomes. You'll see",
      "Steering is calmer: the car darts about less and holds on better",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-12-30",
    title: "The Whole Sea Bed",
    highlights: [
      "Pull the plug and drive anywhere! All the seas are one giant world now, with no gates and nothing locked",
      "New place: the Stunt Park, with loops, corkscrews, cannons that shoot you across the map, and the biggest ramps on the sea bed",
      "Twenty cars, from a monster truck to a T. rex, a hot dog, a flying saucer and a toilet. All of them are yours from the start",
      "A new garage: 24 paints, flames and zebra stripes, chrome and rainbow, donut wheels, drills, jets, eight drivers, and any size from tiny to giant. Tap Mix! for a surprise",
      "Things to smash: bowling, dominoes, football, towers of crates, and a lot of gnomes",
      "Mystery boxes. Drive into one and see. It might rain cows",
      "Trampolines, hoops in the sky, a slide down a volcano, and other drivers out for a spin. Honk at them!",
      "A map: tap a place and you're there",
      "The thirty jobs are all still here, on the boards and in the map. Your stars, pearls and lost things are safe",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-12-30",
    title: "Pull the Plug",
    highlights: [
      "The ocean has a plug. Pull it, watch the whole sea go down the hole, and drive your beach buggy across the bottom",
      "Five seas to drive: Coral Bay, the Ship Graveyard, Smoker Ridge, the Frozen Sea and the Midnight Trench. Win stars to open the next one",
      "Thirty jobs: race a crab, save stranded fish, chase a thief, dig up treasure, and get home before the sea comes back",
      "Hold TURBO in the air to flip. Link your tricks for more points",
      "Collect pearls and spend them in the garage: a bigger engine, fatter tyres, bouncier springs, more turbo and a pearl magnet",
      "Twenty secrets are hidden on the sea bed. Each one has a clue, and each one can ride on your roof",
    ],
  },
];
