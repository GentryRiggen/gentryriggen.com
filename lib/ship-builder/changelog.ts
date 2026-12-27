/**
 * What changed in each Ship Builder release, newest first. Shown on the
 * Versions page.
 *
 * Every bump of SHIP_BUILDER_VERSION needs a new entry at the top (a test
 * enforces it). Write the notes from the release's commits
 * (`git log <previous release>..HEAD -- lib/ship-builder components/ship-builder`),
 * in plain words a young builder or their parent would follow.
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
    version: "2.44.0",
    date: "2026-12-26",
    title: "The blueprint menu",
    highlights: [
      "The button with three lines at the top right opens the menu, drawn like a ship's plan: sound, voices, dark mode, signing in, what's new and all the other games",
      "The bar at the top has more room for your ship's name",
    ],
  },
  {
    version: "2.43.0",
    date: "2026-12-18",
    title: "Your ships on any device",
    highlights: [
      "Tap the person button at the top to sign in. Your ships in My Ships, the ship you're building and your challenge stars are then kept safe, and they're there on your other iPad or computer too",
      "Signing in is free and optional, with a grown-up's email. Your ships go only to your own private save; nobody else can see them",
      "Built on two devices? Every ship from both ends up in My Ships, and anything replaced is kept as a copy you can get back on your account page",
    ],
  },
  {
    version: "2.42.1",
    date: "2026-12-18",
    title: "Only your game's updates",
    highlights: [
      "You only see the update card when this game really has something new, not every time another game on the site changes",
    ],
  },
  {
    version: "2.42.0",
    date: "2026-12-18",
    title: "Update now",
    highlights: [
      "When there's a new version, a big card pops up at the bottom with an Update now button you can't miss. Tap it to update; your progress is saved first. Or tap Later to finish what you're doing",
    ],
  },
  {
    version: "2.41.1",
    date: "2026-11-16",
    title: "Works on older iPads",
    highlights: [
      "Works on older iPads: a few things that needed a very new iPad or iPhone now work on older ones too",
    ],
  },
  {
    version: "2.41.0",
    date: "2026-11-13",
    title: "Boom!",
    highlights: [
      "New: Boom! Tap Boom!, pick Bombs, then tap anywhere on your ship to drop a bomb. No waiting and no questions first",
      "Keep tapping! Every bomb blows parts off where it lands, and bombs in the same spot dig deeper",
      "Each bomb opens its own hole, so she sinks slowly after one and faster the more you drop. A ship with good walls can take a few",
      "The action slows down for a moment at every bang, so you can see the pieces fly",
      "When she's gone you see how long she lasted after the first bomb. Watch it all again, or keep bombing the wreck",
      "The Iceberg and the Shipwreck storm now live in the Boom! menu too. The Waves trial lives on as the Shipshape challenge",
      "Time of day, lifeboats and how she breaks wait behind the gear, if you want them",
    ],
  },
  {
    version: "2.40.0",
    date: "2026-11-12",
    title: "Sea mines and islands",
    highlights: [
      "Two new things to dodge when you set sail: sea mines and islands",
      "Hit a mine and it goes off with a big bang: fire, smoke, a tower of water, and parts of your ship blown into the sea",
      "Run onto an island and she crunches to a stop on the rocks, tipped up, and fills with water slowly. Strong walls might keep her there instead of sinking",
      "Where you hit matters: a mine at the bow blows off the front of your ship, a mine at the stern blows off the back, and an island lifts whichever end ran onto it",
      "Every choice in the Set sail picker now has a picture, so you can pick without reading",
      "Nothing waits right at your bow when you set sail any more, even on the longest ships",
    ],
  },
  {
    version: "2.39.2",
    date: "2026-11-07",
    title: "Keep building after a delete",
    highlights: [
      "Press and hold a part to delete it while you are building, and the part you picked stays picked, so you can carry on placing",
    ],
  },
  {
    version: "2.39.1",
    date: "2026-11-02",
    title: "A steadier sea trial bar",
    highlights: [
      "During the iceberg and the storm, the Stop button no longer slides around as the story clock changes",
    ],
  },
  {
    version: "2.39.0",
    date: "2026-11-01",
    title: "Escape the sinking ship",
    highlights: [
      "When your ship is sinking, walk up to a lifeboat and tap Board. Ride it down the side and row away to safety",
      "Life rafts too: tap Jump in and leap into the orange raft",
      "Miss the boats and you'll end up in the water! Swim with the stick, kick with the jump button, and climb into a lifeboat before you get too cold",
      "Get too cold and a fishing boat scoops you up",
      "A voice cheers you on. Turn it off with the new Voice switch next to Music and Effects",
    ],
  },
  {
    version: "2.38.2",
    date: "2026-11-01",
    title: "Update right away",
    highlights: [
      "When a new version is ready, a button lets you update right away. Your progress is saved first",
    ],
  },
  {
    version: "2.38.1",
    date: "2026-10-31",
    title: "Every trial starts at normal speed",
    highlights: [
      "Fast-forward no longer sticks. Each new sea trial, Try again and replay starts at 1x, so you never miss the start of a sinking",
    ],
  },
  {
    version: "2.38.0",
    date: "2026-10-31",
    title: "Life rafts that really work",
    highlights: [
      "Life raft canisters now save people. When your ship sinks, each one is thrown over the side, pops open into an orange raft, and people jump down into it one after another before it drifts away",
      "Life raft seats now count toward enough lifeboats on the result card, and Fill every seat fills the rafts too",
    ],
  },
  {
    version: "2.37.0",
    date: "2026-10-31",
    title: "Leaderboard seasons",
    highlights: [
      "Leaderboards now have seasons! When a new season starts, everyone begins at zero on the board. Your ships and stars stay yours, and the season picker lets you look back at old seasons",
      "You will see a New season! note when a fresh season begins",
      "The board counts the stars you earned this season",
    ],
  },
  {
    version: "2.36.1",
    date: "2026-10-30",
    title: "Steady pictures for our checks",
    highlights: [
      "Behind the scenes: our automatic picture checks of a ship rolling over in a storm work again, so we spot it if the scene ever looks wrong. Nothing changes when you play",
    ],
  },
  {
    version: "2.36.0",
    date: "2026-10-30",
    title: "Shipwreck storm and trial setup",
    highlights: [
      "New sea trial, Shipwreck storm: a wild sea throws huge waves over your ship until she sinks, every time. Can everyone get off in time?",
      "Choose the sea and the time of day when you start a trial. The iceberg trial is no longer stuck at night",
      "Fast-forward any trial, and its replay, at 1x, 2x, 3x, 5x, 10x or 20x. The ship does exactly the same thing at every speed",
      "New Fill every seat switch puts people in every seat of every lifeboat. The result card now shows how many lifeboats were used",
    ],
  },
  {
    version: "2.35.0",
    date: "2026-10-30",
    title: "Smooth sailing and fairer stars",
    highlights: [
      "New challenge, Smooth sailing: steer your ship as far as you can without bumping a rock, an iceberg or another ship. Reach 100, 200 and 350 for the stars",
      "Shipshape stars now really depend on how steady your ship is, so tall, narrow ships have to work harder for all 3",
      "In Everyone off safely the iceberg's long tear now shows along the whole hull, even when the ship breaks in two",
      "Your leaderboard stars catch up properly after you play offline or the internet blips",
    ],
  },
  {
    version: "2.34.0",
    date: "2026-10-30",
    title: "Photo mode and sharing",
    highlights: [
      "A new camera button opens photo mode: pick an angle, choose the time of day and the sea, and snap a picture of your ship with its name on it",
      "Share the picture and a link to your ship with friends and family straight from your tablet or phone",
      "When a friend opens your ship link they get a hello and can keep a copy, and if they had a ship of their own it is kept safe in My Ships first",
    ],
  },
  {
    version: "2.33.0",
    date: "2026-10-30",
    title: "Sounds and music",
    highlights: [
      "Your ship now has sounds: clicks as you build, a sea shanty while you work, engine and waves when you sail, a horn (press H), and creaks and rushing water if she sinks",
      "Each challenge ends with its own little tune that gets happier the more stars you earn",
      "Music and sound effects each have their own switch, in the new Sound button at the top",
    ],
  },
  {
    version: "2.32.1",
    date: "2026-10-30",
    title: "Helping us make the game better",
    highlights: [
      "The game now counts a few things anonymously, like which challenges are tricky and which ships are popular, so we can make Ship Builder more fun. It never records names, ship names or anything about you",
    ],
  },
  {
    version: "2.32.0",
    date: "2026-10-30",
    title: "Big ships run much smoother",
    highlights: [
      "Ship Builder runs much smoother on big ships like the Titanic and the cruise liner, because the game now draws all the plain walls, windows and balconies together instead of one at a time",
      "Building still feels instant: a new part shows up straight away and joins the rest of the ship a moment after you stop",
    ],
  },
  {
    version: "2.31.0",
    date: "2026-10-30",
    title: "Challenges: earn stars and climb the leaderboard",
    highlights: [
      "There is a new Challenges button at the top. Pick a challenge, watch your ship try it, and earn up to 3 stars. Your best stars are saved for each ship you build",
      "Outlast the Titanic: an iceberg hits your ship, and the longer she stays afloat, the more stars you earn. Stay up for 2 hours 40 minutes (like the real Titanic) for 2 stars, or never sink for 3",
      "Everyone off safely: the ship sinks, and you earn stars for every person who gets into a lifeboat. Add lifeboats along both sides to save more people",
      "Shipshape: ride out a stormy sea. A ship that stays upright earns stars, and one that barely rolls earns all 3",
      "After each challenge a card shows your stars and tells you what to change to earn the next one",
      "The Leaderboard shows the top 20 captains by total stars and where you rank. Everyone gets a random animal name like Happy Otter 7, so no real names are ever shown",
    ],
  },
  {
    version: "2.30.0",
    date: "2026-10-29",
    title: "Icebergs, rocks, buoys and passing ships look real now",
    highlights: [
      "Icebergs look like the real North Atlantic ones: a pale, jagged peak above the water and a bluer, see-through bulk below. When you sail there are two different bergs to meet",
      "Rocks are sea stacks and skerries with stripy layers of stone and a dark, wet band where the waves wash them, in three different shapes",
      "Buoys are proper red channel buoys with a white band, a steel cage and a glowing lamp on top",
      "The ship that passes you is now a little coaster with a red-bottomed hull, a wheelhouse, a funnel and hatches",
    ],
  },
  {
    version: "2.29.0",
    date: "2026-10-29",
    title: "Real portholes, window frames and wheelhouse windscreens",
    highlights: [
      "Cabins and bridges now have real portholes, window frames and wheelhouse windscreens: each window has a chamfered frame, a sloped sill and a centre bar, and the bridge front has a raked windscreen with a sun visor",
      "The hull's portholes have riveted brass rims with a little hinge lug",
      "Bridges have proper wing cabs with a rail and a kick plate. Lit windows still glow at night, and the game stays just as smooth",
    ],
  },
  {
    version: "2.28.0",
    date: "2026-10-28",
    title: "Cargo, navy, pirate and fun props",
    highlights: [
      "Containers, crates, barrels, treasure chests and parrots look like the real thing, with corrugated sides, planks, hoops, straps and a macaw",
      "Gun turrets, helicopters, deck cranes and helipads are properly detailed, and the turrets, rotor and crane still move",
      "The climbing wall and water slide on cruise ships have knobby holds and a flared coiling tube",
    ],
  },
  {
    version: "2.27.0",
    date: "2026-10-28",
    title: "A properly dressed deck and real masts",
    highlights: [
      "The deck is dressed properly now: cowl ventilators, Titanic-style deck chairs, slatted benches, lamp posts, floodlights, searchlights, stairs and anchors all look much more like the real thing",
      "Masts now have a yard and bands, the crow's nest is a proper barrel, and the radar mast, aerial, flag pole and nav lights have real fittings",
    ],
  },
  {
    version: "2.26.0",
    date: "2026-10-28",
    title: "Real lifeboats, davits and liferafts",
    highlights: [
      "Wooden lifeboats now have planked sides and a canvas cover, and hang from real curved davits",
      "The orange enclosed lifeboat has a rounded roof with windows, and the freefall boat slides down its ramp",
      "The rescue boat is a rubber RIB with fat grey tubes and a little steering console",
      "Liferaft canisters sit on cradles with orange straps",
    ],
  },
  {
    version: "2.25.0",
    date: "2026-10-28",
    title: "Real propellers, rudders and a sleek funnel",
    highlights: [
      "Propellers, rudders and azipods now look like the real thing: curved bronze blades, a smooth shaped rudder and a streamlined pod",
      "The modern cruise funnel has a new sleek swept fin, a louvre panel and exhaust pipes",
      "The new parts work offline too, once you have played online",
    ],
  },
  {
    version: "2.24.0",
    date: "2026-10-28",
    title: "Soft shadows",
    highlights: [
      "Parts now have soft shadows in their corners and seams, so they look more solid",
      "Funnels show their plates, rim and guy ring better from far away",
      "The ship models update right away when you are online, and the game starts from saved copies if your connection is slow",
    ],
  },
  {
    version: "2.23.0",
    date: "2026-10-28",
    title: "Funnel makeover",
    highlights: [
      "The classic funnels got a makeover: riveted plates, a rolled rim you can see into, a guy ring and a proper steam whistle",
      "Painted letters and logos still sit neatly on the side",
      "Funnels that break off in a sinking look the same as the ones on deck",
      "The new funnels work offline too, once you have played online",
    ],
  },
  {
    version: "2.22.0",
    date: "2026-10-25",
    title: "Abandon ship!",
    highlights: [
      "When your ship is sinking, people hurry to the lifeboats and climb in",
      "The lifeboats lower down the side and row away to safety, just like on the Titanic",
      "Anyone left aboard rides her down and then floats on the water",
      "You can watch it all from outside the ship during a sea trial, not just while walking",
    ],
  },
  {
    version: "2.21.0",
    date: "2026-10-25",
    title: "People on deck",
    highlights: [
      "When you walk your ship, people now stroll around the decks with you",
      "Some of them sit down on deck chairs and benches for a rest",
      "The more cabins your ship has, the more people come aboard, and crew wear matching uniforms",
      "The RMS Titanic and Ocean Breeze now come with deck chairs and benches to sit on",
    ],
  },
  {
    version: "2.20.0",
    date: "2026-10-25",
    title: "Funnels break off",
    highlights: [
      "When a ship with funnels sinks, a funnel snaps off and crashes into the sea, just like on the Titanic",
      "Big ships with three or more funnels lose a second one too",
      "The broken funnels sink and land on the sea floor beside the wreck",
    ],
  },
  {
    version: "2.19.1",
    date: "2026-10-25",
    title: "Small fixes",
    highlights: [
      "You can now build a deck above a side davit",
      "Clearing a funnel's letters no longer closes the letters box",
      "The Style panel only opens when you tap Style",
      "Pressing Escape or Undo with the Style panel open no longer drops your selected funnel",
      "The Walk button goes away once a ship starts tipping over or sinking in a storm",
    ],
  },
  {
    version: "2.19.0",
    date: "2026-10-25",
    title: "All the way down",
    highlights: [
      "When your ship sinks, the camera now always follows her down to the sea floor, no button needed",
      "Ships that tip over in a storm sink to the bottom too",
      "Once she settles on the sand, rust slowly creeps over her, just like a real shipwreck",
    ],
  },
  {
    version: "2.18.0",
    date: "2026-10-25",
    title: "Side davits",
    highlights: [
      "New Side davit: hang a lifeboat right against the side of your ship, like on today's cruise ships",
      "It fits under the decks above, so boats tuck in neatly instead of sticking out",
      "Two side davits next to each other can hold a big lifeboat",
      "Wonder of the Seas and Ocean Breeze now keep their lifeboats tucked along their sides",
    ],
  },
  {
    version: "2.17.0",
    date: "2026-10-25",
    title: "Funnel colours, letters and logos",
    highlights: [
      "Tap a funnel and press Style to paint its body, bands and top",
      "Every funnel on your ship wears the same colours, just like real ships",
      "Put one or two letters, or a logo like a star or an anchor, on each funnel",
      "Titanic and her sisters now have their buff and black funnels, and Lusitania and Carpathia have Cunard red",
    ],
  },
  {
    version: "2.16.0",
    date: "2026-10-07",
    title: "Pick where to start walking",
    highlights: [
      "When you tap Walk you can now pick where to start: at the front (the bow), in the middle by the bridge, or at the back (the stern)",
      "Each choice has a little picture of a ship with a glowing spot showing where you will start",
      "Start at the front and you face back along the ship, so you are not staring at the rail",
    ],
  },
  {
    version: "2.15.0",
    date: "2026-10-07",
    title: "Stay aboard to the end",
    highlights: [
      "When you walk on a sinking ship, you stay on board the whole way now",
      "If she breaks in two, you ride whichever half you are standing on. The torn edge is like a rail, so you cannot cross to the other half",
      "If she sinks, you go all the way down to the sea floor with her and can keep exploring the wreck",
      "When it is over, a note tells you how she did. Tap Stop walking to see the full result",
    ],
  },
  {
    version: "2.14.0",
    date: "2026-10-06",
    title: "Pirate ships!",
    highlights: [
      "Start a new pirate ship and build with wooden masts, sails, a captain's cabin, a ship's wheel, a figurehead and even a parrot",
      "Cannons line the deck on both sides. Tap one to make it fire. Rowboats hang from davits, and a plank sticks out over the water",
      "Sails make the speed: more sail means a faster ship. The drive lever is called Sails on a pirate ship",
      "Try the four ready-made ships: a small sloop, the Whydah Gally, Queen Anne's Revenge and a ghostly black-sailed galleon",
      "The New ship picker has five cards now, and the help tips mention pirates",
    ],
  },
  {
    version: "2.13.0",
    date: "2026-10-06",
    title: "Walk the sinking ship",
    highlights: [
      "Now you can walk around your ship while she sinks. The deck tilts and the sea rises around you",
      "While you walk there is a new Hit with an iceberg button. Tap it and an iceberg strikes her while you stay on deck. A well-built ship may survive it",
      "Start a sea trial first and tap Walk to climb aboard while she is already going down",
      "If she breaks in two, the walk ends and you watch the rest, since walking on a broken ship is still to come",
    ],
  },
  {
    version: "2.12.0",
    date: "2026-10-05",
    title: "Jump and climb all over",
    highlights: [
      "You can jump now while you walk. Press Space, or tap the new round jump button next to the stick",
      "Jump over deck chairs and benches, or land on top of them. Jump up onto a cabin, deck or bridge roof right beside you, a whole level up, with no stairs needed",
      "Jump off the edge of a roof to drop down to the deck below. You still cannot jump off the ship into the sea",
      "Bridge roofs and the tops of containers are walkable now, and stairs can climb up to a bridge",
    ],
  },
  {
    version: "2.11.0",
    date: "2026-10-05",
    title: "See which way it turns",
    highlights: [
      "When you rotate a part, a white arrow on the see-through preview shows which way it will face before you place it",
      "On a touch screen, tapping Rotate now shows the preview right away on the first spot the part fits, so you can see the turn without hovering",
      "Placing a part now has a Done button next to Rotate, so you can stop placing without going back to the parts drawer",
    ],
  },
  {
    version: "2.10.0",
    date: "2026-10-05",
    title: "Walk the decks",
    highlights: [
      "You can walk around your ship now, in first person. Tap Walk (the ship needs a deck to stand on) and look around from the deck",
      "Drag on the screen to look around and use the stick to walk. On a keyboard use W, A, S and D to walk and the arrow keys to turn. Esc stops",
      "Walk the decks and climb stairs up onto roofs. Stairs only go up onto the deck or cabin block they face, and you can walk back down the same way",
      "Cabins, pools, funnels, masts, deck chairs and other things are in the way, so you walk around them. You cannot walk off the edge of a roof",
      "The view sways gently with the ship on the waves, and it stays calm so it is easy on your eyes",
      "Building is paused while you walk. Stop walking and your ship is just as you left it",
      "The buttons along the bottom no longer bump into Undo and Redo on smaller screens",
      "After a walk or a drive the ship comes back framed the way it was before, instead of closer up",
    ],
  },
  {
    version: "2.9.0",
    date: "2026-10-05",
    title: "Take the wheel",
    highlights: [
      "You can drive your ship now. Tap Drive (a ship needs an engine), choose what is out there, and set sail",
      "Pick icebergs, rocks, buoys and other ships to steer around, and how many of them. Pick nothing for wide open water",
      "Three views: behind the ship, from above, and from the bridge. Switch whenever you like",
      "The wheel and the throttle match your kind of ship, so a liner, a cruise ship, a warship and a cargo ship each feel different",
      "Bump a buoy and you just slow down. Hit an iceberg, a rock or another ship hard and she sinks, the same way as in a sea trial",
      "Arrow keys or W, A, S and D steer and change the throttle. Space stops, and Esc ends the drive",
    ],
  },
  {
    version: "2.8.2",
    date: "2026-10-05",
    title: "A Done button for parts",
    highlights: [
      "When you pick a part on your ship, the bar at the bottom now has a Done button. Tap it to let go of the part without hunting for it in the parts drawer",
    ],
  },
  {
    version: "2.8.1",
    date: "2026-10-05",
    title: "A clear view of the sinking",
    highlights: [
      "When a sea trial starts, the menus and buttons tuck away so you can see the whole ship, even on a small tablet",
      "The Below deck picture is a small corner thumbnail now. Tap it to make it bigger for a moment",
      "After a trial, a slim bar at the bottom lets you scrub back through it and watch again without covering the ship",
      "Tap Details on that bar when you want to read what happened and get tips",
    ],
  },
  {
    version: "2.8.0",
    date: "2026-10-05",
    title: "The long way down",
    highlights: [
      "Iceberg trials happen at night now, and the ship's lights flicker and then go out as she floods",
      "A long ship like the Titanic can crack in two as her stern lifts out of the water, in slow motion. The stern falls back, stands straight up, then slides under",
      "Pick Real, Break her or Hold together before you aim, to choose whether she can break",
      "When she sinks, tap Follow her down to ride with her all the way to the sea floor, and look around the wreck",
      "Watch again replays the whole thing, and the slider on the result card lets you jump to any moment, like the break or the lights going out",
      "Turn on the speaker button to hear the creaks, the crack and the bubbles (it starts muted)",
    ],
  },
  {
    version: "2.7.0",
    date: "2026-10-05",
    title: "Shipshape",
    highlights: [
      "Ships look like a really nice toy now: soft shadows in the corners and a gentle shine on paint, glass and metal",
      "Decks and cabins that touch join into one smooth wall with rounded corners, and windows only show on the outside",
      "The hull curves at the bottom, rises at the bow and stern, and has brass-rimmed portholes and a stripe along the side",
      "Funnels have rims, black tops and stripes, masts have rings and a lookout basket, and lifeboats are shaped like real boats",
      "Railings are round and follow the curve of the bow and stern",
      "On slower tablets the soft shadows switch off by themselves so building stays smooth",
    ],
  },
  {
    version: "2.6.0",
    date: "2026-10-04",
    title: "Iceberg!",
    highlights: [
      "New Below deck section in the Hull panel: tap between the hull's sections to add watertight walls, and tap again to make them taller",
      "The Sea trial button now has two choices: Waves, or Iceberg. Pick Iceberg, then tap the hull where you want it to hit",
      "Watch the water fill each room below deck and spill over walls that are too low, just like on the Titanic",
      "She either stays afloat, or the card tells you how long she lasted and which walls to make taller",
      "Titanic, Olympic and the other ready-made ships come with their walls. Try the Titanic, then try Britannic, who got taller walls afterwards",
    ],
  },
  {
    version: "2.5.0",
    date: "2026-10-04",
    title: "Sea trials",
    highlights: [
      "Take your ship on a sea trial: she sails into the waves and rides them out, has a close call, or capsizes",
      "A top-heavy ship might be fine on a calm day but tip over in a storm, so try every sea",
      "After each trial you get tips on how to make her steadier",
      "Ships now lean if one side is heavier than the other, and the checklist tells you when she doesn't sit level",
    ],
  },
  {
    version: "2.4.1",
    date: "2026-10-04",
    title: "Sturdier shipyard",
    highlights: [
      "If a saved ship has parts that no longer fit after an update, it still opens with those parts removed, instead of not opening at all",
      "Behind the scenes: new checks make sure saved ships, shared links and the 3D scene keep working as the game grows",
    ],
  },
  {
    version: "2.4.0",
    date: "2026-10-04",
    title: "Day and night",
    highlights: [
      "Sail by day, at sunset or at night, with stars and a moon after dark",
      "Choppy seas bring some clouds, and stormy seas turn the sky grey and gloomy",
      "Cabin windows light up at night: gold for first class, white for second, dimmer for third, and a cool blue for the crew",
      "Bridges, portholes, deck lamps and searchlights glow too",
      "New Lights parts: string lights between masts, red and green navigation lights, floodlights and underwater lights",
    ],
  },
  {
    version: "2.3.0",
    date: "2026-10-04",
    title: "A tidier shipyard",
    highlights: [
      'A "Ready to sail?" checklist shows what your ship still needs, and cheers when she\'s done',
      "See how your ship measures up against the real one with side-by-side bars",
      "Parts are big pictures now, in the order you build a ship, with buttons to jump to each group",
      "Parts that can't go on yet are dimmed and tell you what they need, like a davit for a lifeboat",
      "Paint has its own tab in the Parts panel, and the hull's length and width live with the bow and stern",
      "Camera and sea buttons sit on the ocean, Delete shows up when you pick a part, and Rotate shows up while you place one",
      "Save, Share and My Ships moved to the top, so the ship gets more room",
      "Tap ? for tips on building, deleting and moving the camera",
    ],
  },
  {
    version: "2.2.0",
    date: "2026-10-04",
    title: "Famous ships",
    highlights: [
      "Start from a famous ship: Titanic, Olympic, Britannic, Carpathia or Lusitania",
      "Or a modern one: Wonder of the Seas, Ocean Breeze, an Arleigh Burke destroyer, a Coast Guard cutter, the Ever Given or Little Hopper",
      "Every template is an ordinary ship you can change, paint and save",
      "Modern ships have stronger engines, so giant cruise and cargo ships reach about 22 knots like the real ones",
    ],
  },
  {
    version: "2.1.1",
    date: "2026-10-04",
    title: "What's new",
    highlights: ["Tap the version number to see what changed in every release"],
  },
  {
    version: "2.1.0",
    date: "2026-10-04",
    title: "Decorations",
    highlights: [
      "Deck chairs, benches and lamps for every ship, plus Titanic-style ventilators on liners",
      "Stairs that climb up the side of a block to the deck above",
      "The Grand Staircase glass dome for ocean liners",
      "Searchlights on the bridge and masts, a crow's nest, and a stern flag that waves",
      "Wireless aerial wires strung between two masts",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-10-04",
    title: "Ship types",
    highlights: [
      "Pick a ship type when you start: ocean liner, cruise ship, navy ship or cargo ship",
      "Cruise ships: balcony cabins, pools, a waterslide, a climbing wall, enclosed lifeboats, life rafts and azipods",
      "Navy ships: turning gun turrets, a radar mast, a helipad with a helicopter, and RIB boats",
      "Cargo ships: stackable containers, hatch covers, a turning crane, a free-fall lifeboat and a bridge at the back",
      "Each type compares your ship with a real one, like Wonder of the Seas or the Ever Given",
      "A Show all parts switch lets you mix parts from every type",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-10-04",
    title: "Search, crew beds and waves",
    highlights: [
      "Search the parts list, even with typos",
      "The panel headers stay put while you scroll",
      "Crew quarters, with a warning when the crew don't have enough beds",
      "Calm, choppy or stormy seas: rough water rocks the ship, and top-heavy ships rock the most",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-10-04",
    title: "Paint",
    highlights: [
      "A paint brush with 12 colours for every part and the hull",
      "The version number is shown next to the title",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-10-03",
    title: "Bows, sterns and rudders",
    highlights: [
      "Choose the bow (straight, clipper, bulbous or icebreaker) and the stern (counter, cruiser, transom or canoe)",
      "A rudder, and a warning when a ship with propellers has none",
      "Portholes, deck railings and an anchor on the hull",
      "Cabins have windows, funnels have bands, lifeboats are rounded and davits are curved",
    ],
  },
  {
    version: "1.2.2",
    date: "2026-10-03",
    title: "Masts and animations",
    highlights: [
      "One mast part that goes on the bow, the stern or any deck block",
      "Bigger close buttons on the side panels",
      "Spinning propellers, funnel smoke, a gently rocking ship, parts that pop in, and bubbles underwater",
    ],
  },
  {
    version: "1.2.1",
    date: "2026-10-03",
    title: "Easier davits and bridges",
    highlights: [
      "Press and hold to delete works on the iPad",
      "Davits go on a single block; no need to stack two",
      "Bridges from 3 to 7 wide",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-10-03",
    title: "Bigger ships and propellers",
    highlights: [
      "Ships up to 20 segments long",
      "Large funnels on a 2×2 of deck blocks, and large lifeboats between two davits",
      "A Below view under the water, and propellers that set the top speed",
      "Pictures for every part, button, stat and warning",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-10-03",
    title: "Made for the iPad",
    highlights: [
      "Make the ship wider or narrower",
      "Blocks can hang off the side and build out past the hull",
      "Press and hold to delete, and two-finger pan",
      "Install it on the home screen and play offline",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-10-03",
    title: "First voyage",
    highlights: [
      "Build a Titanic-style liner from deck blocks, cabins, a bridge, funnels, masts and lifeboats",
      "Live stats: passengers, crew, lifeboat seats, tonnage, top speed and stability",
      "Undo and redo, save to My Ships, and share a link to your ship",
    ],
  },
];
