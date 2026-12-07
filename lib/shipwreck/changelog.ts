/**
 * What changed in each Shipwreck release, newest first. Shown on the Versions
 * page.
 *
 * Every bump of SHIPWRECK_VERSION needs a new entry at the top (a test
 * enforces it), in plain words a young player or their parent would follow.
 * 0.1.0 was a coming-soon page so the game could be pinned to a home screen;
 * 1.0.0 is the first playable release: until it ships, keep editing its entry.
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
    version: "1.36.0",
    date: "2026-12-07",
    title: "The Normandie and the fire at Pier 88",
    highlights: [
      "The SS Normandie is here! She was the fastest, fanciest French ship of her day, and her wreck is a fire at her pier in New York in February 1942",
      "Sparks from a worker's tool light a pile of life jackets. Fireboats and firefighters pour in water from their hoses, and the water piles up high inside her",
      "The water makes her top-heavy until, in the night, she rolls onto her side in the shallow river. She did not sink out of sight: she lay in the mud beside the pier",
      "What if? Choose a little water, the real amount or a lot, and see if she stays upright. You can also open her sea cocks, the valves her designer wanted, to sit her down upright on the river bottom",
      "Her paint tray has her French Line colours and the navy grey she wore as the USS Lafayette",
      "Dive to her! Her slip beside the pier is dark and murky, and you can find her name, her anchor, her propeller and her windows",
      "Walk her open decks: the boat deck, the sun deck, the front and the back",
      "She can bump into other ships and be bumped, and every other ship can play the fire at her pier",
      "She joins the line-up with the other ships",
    ],
  },
  {
    version: "1.35.1",
    date: "2026-12-06",
    title: "The Icon of the Seas, big and wide",
    highlights: [
      "The Icon of the Seas looks like the real ship now: wide and huge, not tall and thin. Her top decks stick out past her sides, just like the real ones",
      "Her glass dome is wide and low and sits on top of the bridge at the front, with a long open deck in front of it",
      "She has two white funnels side by side, a brighter water park with pink, green and blue slides, and a big white arch across her back",
      "Her name is painted in giant letters along both sides, just like on the real ship, and her crown and anchor sign is on her sides and her back",
      "Her Sailing today badge is bigger and easier to read",
      "In Surprise! she is so big that most crashes only scratch her, and now the game tells you so",
      "In other ships' stories the camera stands further back, so all of her fits on the screen",
      "On the Titanic's night the iceberg scrapes along her right side (the words used to say starboard)",
    ],
  },
  {
    version: "1.35.0",
    date: "2026-12-06",
    title: "The Icon of the Seas",
    highlights: [
      "The Icon of the Seas is here! She is one of the biggest ships in the world, and she is sailing today",
      "She has never sunk, so she plays the other ships' wrecks: the Titanic's iceberg, the giant wave and all the rest. Her button says Sailing today, and every wreck she plays is pretend",
      "She starts on the Titanic's iceberg. Tap the wreck button to choose another wreck, then Like the ship in the story or Surprise!",
      "Look for her glass dome near the front, her water slides at the back and her pools on the top deck",
      "Tap Line them up to see how big she is. She is the biggest ship in the game, longer than the Titanic by almost 100 metres",
      "Tap Ship crash! to let her bump into another ship, or another ship bump into her",
    ],
  },
  {
    version: "1.34.1",
    date: "2026-12-06",
    title: "Ship crash is easy to find",
    highlights: [
      "Tap the wreck button and there's a big new Ship crash! card. Tap it, then pick which ship bumps into yours",
      "The HMS Hawke card is just the Olympic's real story again",
    ],
  },
  {
    version: "1.34.0",
    date: "2026-12-06",
    title: "Who bumps into her?",
    highlights: [
      "Pick any ship to bump into any other ship. Tap the wreck button, choose the HMS Hawke story, then pick who bumps into her. The Fitzgerald can bump into the Titanic!",
      "Each ship comes in at her real speed and weighs what she really weighed, and that decides how big the hole is. A big, fast liner makes a much bigger hole than a small, slow ship",
      "The ship that bumps gets a crumpled front too, and water can come into her as well",
      "In What if?, choose where her bow hits, the left side or the right side, and whether the ship is moving or stopped",
      "The end card says which ship sank: one of them, both or neither. It was an accident, and nobody was hurt",
      "If a ship sinks, tap Dive to her and visit her wreck on the bottom off Cowes",
      "HMS Hawke is still the first choice, and the Olympic's real afternoon plays just like before",
    ],
  },
  {
    version: "1.33.0",
    date: "2026-12-06",
    title: "Dive to her",
    highlights: [
      "When a ship ends up on the bottom, tap Dive to her on the end card. A little sub with a searchlight takes you down to her wreck, right where your story left her",
      "Drive the sub with the stick, drag to look around, and use the up and down buttons. There's no clock and nothing can go wrong. Bump into her and the sub just nudges off",
      "Deep down it is dark, and your searchlight shows the way. The Titanic is almost 4 kilometres down, where no sunlight reaches. The Lusitania lies in green, murky water, and the Concordia in bright, shallow blue",
      "The wrecks look their age: rust, rusticles hanging off the Titanic's bow, mud, broken pieces between her two halves, and only the sea life really seen at each wreck",
      "Find real things on each wreck, like the Titanic's telemotor, the Lusitania's last propeller and the Fitzgerald's bell. Each one glows and tells you one true fact. The game remembers what you found",
      "Tap the sonar to see which way the next find is. Tap the star to see what you found and to jump to her bow, her stern or the broken pieces",
      "You can dive any ship in any wreck's story, like the Olympic sunk where the Lusitania sank. Ships that stay afloat have no wreck to dive",
    ],
  },
  {
    version: "1.32.0",
    date: "2026-12-05",
    title: "The Olympic, the Titanic's big sister",
    highlights: [
      "Meet the Olympic, the Titanic's older sister. Her button is right next to the Titanic's",
      "Watch her real afternoon in 1911, when the navy ship HMS Hawke bumped into her near the town of Cowes. Water came into two rooms at her back end, but her walls held. Nobody was hurt",
      "She is the first ship in the game that stays afloat. She settles a little at the back, then drops her anchor off Cowes, safe",
      "Try What if? and choose where HMS Hawke's bow hits her",
      "Two real paints: her White Star colours from 1911, and the brown, blue and white zigzags she wore in 1918",
      "Walk her decks and her Grand Staircase. She was built almost the same as the Titanic",
      "Put any other ship in the HMS Hawke crash from the wreck button and see if she stays afloat too",
      "She's in Line them up as well, right beside the Titanic. When they stand up, every ship's name shows now, even when two are the same height",
    ],
  },
  {
    version: "1.31.0",
    date: "2026-12-05",
    title: "Paint the ships in the line-up",
    highlights: [
      "In Line them up, tap a ship and pick a new colour from her card. She changes colour in the row right away",
      "Her real paints have the anchor, and the fun paints have the sparkle, just like the paint brush in the game",
      "The paint you pick is her paint in the game too, and the line-up starts each ship in the paint you gave her before",
    ],
  },
  {
    version: "1.30.0",
    date: "2026-12-05",
    title: "Line them up",
    highlights: [
      "See every ship side by side at her real size. Tap Line up at the top of the title screen",
      "The Empire State Building, a football field, a school bus and a blue whale are there too, at their real sizes, so you can see how big the ships really are",
      'Tap a ship to see how long she is, like "almost as long as 3 football fields"',
      "Press Stand them up and every ship stands on her end next to the Empire State Building. Even the longest ship doesn't reach its roof",
      "Drag to slide along the row, pinch to look closer, and tap the corners button to see them all again",
    ],
  },
  {
    version: "1.29.0",
    date: "2026-12-01",
    title: "Sink just like the real wreck",
    highlights: [
      "Put any ship in another ship's wreck and choose how she goes down. Tap the wreck button and pick one of the two big buttons",
      "Like the Titanic: she sinks at the same pace the real ship did, and breaks in two if that ship broke, rolls over if it rolled, or turns upside down like the Poseidon",
      "Surprise!: the game's physics decides, like before. She might float, sink or break",
      "Her own wreck always goes the way it really happened",
    ],
  },
  {
    version: "1.28.2",
    date: "2026-12-01",
    title: "A tidy Grand Staircase on the Lusitania",
    highlights: [
      "No more holes in the ceiling by the Lusitania's lifts. You can't see the funnel and the sky through it any more",
      "The grey bar across her glass dome is gone, and the ceiling round the dome is smooth, with no odd steps",
    ],
  },
  {
    version: "1.28.1",
    date: "2026-11-29",
    title: "Steadier rooms on the Edmund Fitzgerald",
    highlights: [
      "The Edmund Fitzgerald's crew cabins have proper walls again. The stairs up to the pilothouse now run between two walls, not past open bunks",
      "No more flickering railings beside those stairs",
      "The cabin wardrobes face the right way, so their doors no longer shimmer in the wall",
    ],
  },
  {
    version: "1.28.0",
    date: "2026-11-29",
    title: "The upside-down ballroom",
    highlights: [
      "Walk on the ceiling! When the giant wave turns the Poseidon upside down, you can stand inside her glass ballroom with the floor above your head",
      "The dance floor, the tables and the chairs all hang over you, and the glass dome is under your feet",
      "Watch the sea creep up inside the room. When it reaches your waist you swim out",
      "Air stays trapped in the ballroom, so you have a few minutes to walk there: press Walk, or the Places button, once she is upside down",
    ],
  },
  {
    version: "1.27.0",
    date: "2026-11-29",
    title: "Walk the Poseidon",
    highlights: [
      "Walk the Poseidon! Stroll round her big open deck, past the round glass ballroom, to the bow where the radar spins",
      "Climb the steps up to the sun deck. Walk round the two pools and the tall funnel, all the way to the stern",
      "Go inside the ballroom under its glass dome. Tables stand round the edge and a dance floor shines in the middle, with a door at the front, the back and each side",
      "Visit the atrium, a big hall with a gallery round an open middle, and the cabin corridor with its six cabins",
      "The Places button has the ballroom, the dome deck, the pool, the bow and the stern. The camera picker can start you in the atrium or a cabin",
      "When the giant wave rolls her over, the rooms close and you slide off into the sea",
    ],
  },
  {
    version: "1.26.0",
    date: "2026-11-29",
    title: "Working ships and third class",
    highlights: [
      "The Edmund Fitzgerald's pilothouse has real windows now: a row across the front and some down each side",
      "She has a proper ship's wheel on a stand, instead of a post",
      "Her rooms now look like a real working ship: plain painted walls, plain floors and plain tables with no flowers",
      "Go down to third class on the Carpathia. Use the door at the back of the front deck, take the stairs and find a dining room with long tables and benches, plus little bunk cabins",
      "Third class is on the Places list too, so you can jump right in",
    ],
  },
  {
    version: "1.25.0",
    date: "2026-11-29",
    title: "A cleaner start screen",
    highlights: [
      "The start screen is tidier, so you can see the ship circling behind it on a phone or an iPad",
      "The ships are one row of small pictures at the bottom. Slide it sideways to find yours",
      "Tap the round picture button beside What if? to choose what happens to her: an iceberg, a torpedo, a storm and more. The star still marks her real wreck",
      "The words for grown-ups are shorter at the top. Tap them to read them all",
    ],
  },
  {
    version: "1.24.0",
    date: "2026-11-29",
    title: "Walk the Edmund Fitzgerald",
    highlights: [
      "Walk the Edmund Fitzgerald! Stroll along her long cargo deck, past all 21 hatches, from the bow all the way to the stern",
      "Climb the ladders up to the front deck and the back deck. The hatches are too tall to climb, so cross the deck in the gaps between them",
      "Go inside the front house through the doors in its sides. Find the two crew cabins, then climb the steep stairs up to the pilothouse where the ship was steered",
      "Visit the crew's mess at the back, where the sailors ate at four tables, and the galley behind it where the cook worked",
      "The Places button has the bow, the hatch deck, the lifeboats and the stern. The camera picker can start you in the pilothouse, the mess or a cabin",
    ],
  },
  {
    version: "1.23.1",
    date: "2026-11-29",
    title: "A walking stick that never gets stuck",
    highlights: [
      "Fixed the walking stick sometimes getting stuck pointing one way, so you kept walking and could not turn until you stopped walking and started again. Now a new touch always steers, and lifting your finger anywhere stops you",
    ],
  },
  {
    version: "1.23.0",
    date: "2026-11-29",
    title: "Inside the Carpathia",
    highlights: [
      "Go inside the Carpathia, the ship that rescued the Titanic's survivors! Go in through the doors in the sides of the little deck house on the boat deck, or start inside from the camera picker or Places",
      "Walk down the main staircase from the top deck to the deck below. The steps further down are roped off",
      "Visit the dining saloon, where the rescued people were given blankets and hot drinks. Find the tables and chairs, and the doors from the covered walkway outside",
      "Peek into the little cabins along the corridor. Each has a bunk, a washstand and a porthole",
      "The Places button now has the bow, the lifeboats and the stern on her deck",
    ],
  },
  {
    version: "1.22.1",
    date: "2026-11-29",
    title: "A tidier grand staircase",
    highlights: [
      "Fixed the strange tall white blocks that floated in the grand staircase on the Lusitania. They were bits of wall in the wrong place and are gone now",
      "The glass dome over the Lusitania's grand staircase now shows its panes and iron frame. Before, a flat grey ceiling hid most of it",
      "Fixed thin blue lines and dashes on the ceiling around the domes on the Lusitania, the Titanic and the Britannic",
    ],
  },
  {
    version: "1.22.0",
    date: "2026-11-29",
    title: "Inside the Lusitania",
    highlights: [
      "Walk inside the Lusitania! Go in through the doors in the sides of the deck house on the boat deck, or start inside from the camera picker or Places",
      "Find the grand staircase. Its steps wind round two lifts. Look for the oak lift doors, and the pretend ones painted shut on the decks where the lifts do not stop",
      "Visit the dining saloon: a white and gold room on two floors with a big round dome over an open middle. Walk the gallery above, go down the stairs and look for the tables and chairs",
      "Peek into the first class cabins along the corridor. Each has a big bed, a washstand, a wardrobe and a sofa",
      "Watch the sea come in. It reaches the starboard side of the dining saloon first, where the torpedo hit, and the Lusitania sinks in only about eighteen minutes",
    ],
  },
  {
    version: "1.21.0",
    date: "2026-11-29",
    title: "The Britannic's hospital",
    highlights: [
      "Visit the big new ward on E deck, in the middle of the ship. It has about twenty beds in two long rows and the same open round portholes",
      "Step into the new operating theatre across the passage: white walls, an operating table under one big round lamp, glass cabinets for the instruments and a washbasin",
      "Watch the sea come in through the big ward's portholes. It takes a little longer than the first ward, but it still fills long before the staircase gets wet. The theatre fills up too",
      "Look for red crosses on white squares on the walls of the wards and the theatre, just like on real hospital ships",
      "Open Places to start right inside the operating theatre",
    ],
  },
  {
    version: "1.20.0",
    date: "2026-11-28",
    title: "Go inside the Britannic",
    highlights: [
      "Walk into the hospital ship Britannic. Her big staircase, the lift and the long working passage on E deck are all there, like her sister the Titanic's",
      "Peek into the nurses' cabins on B deck, each with two little beds, a washstand and a wardrobe",
      "Find the hospital ward down on E deck: two rows of white hospital beds, with round portholes the nurses had opened to let in fresh air",
      "Watch what those open portholes do. The sea comes in through them and the ward fills with water long before the staircase gets wet",
      "Open Places to start in the staircase, a nurses' cabin or the ward, or to stand at her bow, by her lifeboats or at her stern",
    ],
  },
  {
    version: "1.19.0",
    date: "2026-11-28",
    title: "Pick where you walk",
    highlights: [
      "Tap the new Places button while you walk and choose where to go: a room inside her, or a spot on deck like the bow, the lifeboats, the stern or the pool",
      "Tap a picture and the screen goes dark for a moment, then you are standing there",
      "A place only shows while you can really stand in it. Rooms that are flooded or closed, and decks under the water, are left out",
    ],
  },
  {
    version: "1.18.0",
    date: "2026-11-28",
    title: "Go inside the Costa Concordia",
    highlights: [
      "Ride her glass lifts and watch the floors go by. From the big three-floor hall you can see the lit-up lifts glide up and down behind the glass",
      "Watch the sea creep into the low cabins on deck 1, a little at a time, and spread across the floor as she leans",
      "When the lights go out, the green emergency lights flicker and your torch comes on by itself",
      "Walk through a glowing door from her boat deck into the big hall, or open the cameras and tap a picture next to Walk the deck to start in a room",
      "Visit a cabin with its own balcony and step out to look down at the sea, and the kids' club with a pirate ship",
      "Walk down the theatre's aisles and up onto the stage",
      "When she leans too far her rooms close and you are back out on deck, so make for a lifeboat",
    ],
  },
  {
    version: "1.17.1",
    date: "2026-11-27",
    title: "No more door arrow",
    highlights: [
      "No more big yellow arrow while you walk. The doors still glow, and the room buttons still take you straight inside",
    ],
  },
  {
    version: "1.17.0",
    date: "2026-11-27",
    title: "Walk the Costa Concordia",
    highlights: [
      "Press Walk on the Costa Concordia and step out on her top decks: around the pools, past the yellow water slide and up on the sports deck",
      "Start in the pool hall under the big glass roof, right beside the pool",
      "Walk the boat deck, stand beside a lifeboat and climb in before it swings down to the sea",
      "Feel her lean: walking uphill gets slower and slower, and the deck slides you downhill, so hold on to the rail and keep going",
      "Listen to her creak and groan as she tips further and further over",
      "When she leans too far to stand, the deck lets go and you slide into the sea, so get to a boat first",
      "Take the stairs and glass doors between the pool decks, the boat decks and the sports deck",
    ],
  },
  {
    version: "1.16.0",
    date: "2026-11-27",
    title: "Finding the way inside",
    highlights: [
      "Open the cameras and tap a picture next to Walk the deck to start inside the Titanic: the Grand Staircase, a first class suite, a third class cabin or Scotland Road",
      "Rooms that are already too full of water, or closed after she breaks, are not shown",
      "On deck a big orange arrow bobs over the nearest door in, so you can always see where to go",
      "When you start walking on the Titanic you stand a few steps from the Grand Staircase door, facing it: walk straight ahead to go in",
      "The Walk button keeps glowing until you have gone for a walk once",
      "On a phone the Fly button sits under the sound button, no longer hidden by the clock",
    ],
  },
  {
    version: "1.15.0",
    date: "2026-11-27",
    title: "Go inside the Titanic",
    highlights: [
      "Walk up to a glowing door on the Titanic's deck and step inside",
      "Walk down the Grand Staircase under its glass dome, from the top deck down to B deck",
      "Visit first class rooms with big beds and wooden walls, and a third class cabin with bunk beds",
      "Ride the lift down to Scotland Road, the long hallway the crew used",
      "Watch the sea come down the hallway and up the stairs as she sinks. When the lights go out, a torch comes on",
      "Tap the door button to go back out on deck",
    ],
  },
  {
    version: "1.14.0",
    date: "2026-11-27",
    title: "Any ship in any wreck",
    highlights: [
      "Pick a ship, then pick what happens to her from the new row of picture cards: the iceberg, a torpedo, the snow storm on Lake Superior, three torpedoes, a mine, the rocks or the giant wave",
      "The star shows each ship's real wreck. Try the Titanic hit by the Carpathia's torpedoes, or the Edmund Fitzgerald meeting the iceberg",
      "The ship keeps her own size, rooms and walls, so she may sink faster, slower or not at all. The Britannic was built after the Titanic to survive more flooding: give her the Titanic's iceberg and see",
      "What if? works with every pair too",
    ],
  },
  {
    version: "1.13.1",
    date: "2026-11-26",
    title: "Fits on a phone",
    highlights: [
      "On a phone the ship cards are now one row you swipe sideways, so you can see the ship and reach the play buttons without scrolling",
      "The title and words are smaller on a phone, and the ship you picked last time is already in view",
    ],
  },
  {
    version: "1.13.0",
    date: "2026-11-24",
    title: "Jump!",
    highlights: [
      "You can jump while you walk her decks. Tap the round jump button next to the stick, or press Space",
      "Run at the railing and jump to leap over the side! You fall all the way down to the sea with a big splash, then float and watch her go",
      "Just walking into the railing still keeps you safe on board, so you only go over when you jump",
    ],
  },
  {
    version: "1.12.0",
    date: "2026-11-24",
    title: "Ride a lifeboat",
    highlights: [
      "Get in a lifeboat! While you walk her deck, stand next to a lifeboat and tap the yellow boat button. Your boat swings out, goes down the side and rows away, and you can look back and watch her sink from safely out on the water",
      "Not walking? Tap the boat button at the top to jump straight into the next boat to leave",
      "Your boat goes down as soon as you get in, even if the real one left later. The other boats still leave at their real times",
      "Drag to look around from the boat. Tap Back on deck to climb aboard her again",
    ],
  },
  {
    version: "1.11.0",
    date: "2026-11-24",
    title: "The Poseidon",
    highlights: [
      "A seventh ship joins the game, and she is a made-up one: the Poseidon, a long white cruise ship with rows of balconies, orange lifeboats, a tall swept-back funnel and a ballroom under a big glass dome",
      "On New Year's Eve, in the middle of the Atlantic, a giant wave hits her side and rolls her right over, upside down. Watch her float on the air caught inside her, with her propellers up in the sky, until the water wins and she sinks, still upside down",
      "Try What if: there are seven spots where the water can get in, and a wave chip. Shut the spots and she may keep floating upside down. Pick the smaller wave and she can stand back up. Send it from straight ahead and she rides right over it",
      "Her paint box works too: her made-up colours, or fun ones",
      "She starts on a starry night, and the time button shows her by day. She has no sounds yet, and you can't walk her decks yet",
    ],
  },
  {
    version: "1.10.0",
    date: "2026-11-23",
    title: "Any time of day",
    highlights: [
      "A new sun-and-moon button at the top changes the time of day on every ship, even while she sinks: early morning, a sunny afternoon, sunset or a starry night. The anchor shows the time she really sank, and a new ship always starts at her real time",
      "The Edmund Fitzgerald keeps her storm, and can now be watched by daylight too",
      "Under the water is easier to see: the same button has lighter and brightest water to follow a ship down. Real water is still the start",
      "The torpedo's white trail now ends in a soft, frothy point instead of a square edge",
    ],
  },
  {
    version: "1.9.0",
    date: "2026-11-23",
    title: "The Costa Concordia",
    highlights: [
      "A sixth ship joins the game: the Costa Concordia, a giant modern cruise ship. She is white with rows of balconies, orange lifeboats and a big yellow funnel with a blue C",
      "One January night in 2012 she sailed close past the island of Giglio in Italy and scraped rocks that tore a long hole in her side. Watch her lights go out, see her drift back to the island, lean over and come to rest on her side on the rocks right beside the harbour, half out of the water",
      "Her night: the island's hills, the little harbour town and the village on the hill with their lights, the moon rising, and her lifeboats motoring in to the harbour",
      "Try What if: tear fewer rooms and see her float, or let the wind blow her out to sea instead of back to the island",
      "Pick paint for her in the paint box too: her real colours, or fun cruise ship colours for her hull, funnel and lifeboats",
    ],
  },
  {
    version: "1.8.2",
    date: "2026-11-23",
    title: "The Carpathia shows again",
    highlights: [
      "Fixed the Carpathia's screen going black on many computers and iPads: a puff of smoke from a far-off convoy ship was breaking the picture",
    ],
  },
  {
    version: "1.8.1",
    date: "2026-11-23",
    title: "A lighter sea",
    highlights: [
      "The Carpathia's morning is a little easier on iPads: the far-off sea and the ships in her convoy take less work to draw",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-11-22",
    title: "Walk the Carpathia",
    highlights: [
      "Walk the Carpathia's decks! Stroll her bow, her boat deck, the covered walkway down each side and the open deck at her stern, and climb the ladders between them",
      "Her own sounds: the open sea far from land, two torpedo hits seconds apart, the third one later, and the groan as she goes down",
      "Six ships of her convoy steam along with her on the horizon, then turn and race away after the torpedoes hit",
      "Clouds in her sky and little white waves on her sea, like the one photo of her sinking",
      "Her lifeboats are their real size now, bigger than before",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-11-22",
    title: "A paint box for every ship",
    highlights: [
      "The paint brush now opens a paint box: tap a little ship to repaint her, even while she sinks. The box stays open so you can try one after another",
      "The top row (the anchor) is paint she really wore. The bottom row (the sparkles) is just for fun: colours other real ships of her day wore, like Cunard's red funnels, Blue Funnel's blue, a lavender hull or a royal yacht's white",
      "Every ship has a paint box now, the Titanic and the Edmund Fitzgerald too. The Fitzgerald tries other lake freighters' colours: black, grey, blue or green hulls",
    ],
  },
  {
    version: "1.6.1",
    date: "2026-11-22",
    title: "Carpathia fixes",
    highlights: [
      "The Carpathia's distress rockets look right in daylight now: a smoke trail and a puff of smoke, not night-time stars",
      "Every What if? on the Carpathia now comes to an end. If she stays afloat, you see it once she stops sinking, not hours later",
      "The words at the top now match the moment you jump to on the timeline",
      "The Go button in What if? fits on the screen again on iPads held sideways",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-11-22",
    title: "Walk the Britannic",
    highlights: [
      "Walk the Britannic's decks! Tap the walk button and stroll past her giant crane-like davits, her lifeboats and her funnels",
      "She has her own sounds now: a calm morning sea with gulls, the boom of the mine, her engines slowing as she stops, and two long blasts on her whistle at 9:00",
      "Her lifeboats now sit on the water near her, so you can see the boats that got everyone away",
      "On the sea floor her front mast lies bent beside her, just like on the real wreck",
      "The island of Kea is now drawn at its true height",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-11-22",
    title: "The Carpathia and a paint brush",
    highlights: [
      'A new ship! The Carpathia is the ship that rescued the Titanic\'s survivors in 1912. Six years later, in the First World War, she wore black, white and grey "dazzle" stripes to confuse submarines',
      "Watch her real morning, 17 July 1918, off Ireland: two torpedoes hit her side at 9:15, her boats row away, and a third torpedo comes at 10:50. She goes down bow first and lands upright on the sea floor, 150 m down",
      "What if? Tap where torpedoes hit her, one or more, and choose whether the last torpedo comes",
      "New paint brush button! Tap it while a ship sinks to switch her paint and back: the Carpathia's 1912 Cunard colours from the Titanic rescue, the Lusitania's red Cunard funnels from 1907, and the Britannic's black-hulled White Star colours, the ones she was built for but never wore",
      "Fly to her Wireless Room, where the Titanic's call for help was heard in 1912",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-11-22",
    title: "The Britannic",
    highlights: [
      "A new ship! The Britannic was the Titanic's little sister. In the First World War she was a hospital ship, painted white with a green stripe and big red crosses, with giant crane-like davits for her lifeboats",
      "Watch her real morning, 21 November 1916: a mine goes off at her bow near the Greek island of Kea, her captain turns for the shore, and water pours in through open portholes. Her bow hits the bottom while her back end is still in the air, then she rolls onto her side. She sank in 55 minutes",
      "What if? Shut her portholes, close her watertight doors, or don't run for Kea, and see if she stays afloat",
      "X-ray shows her holds and boiler rooms filling, and you can fly down to her wreck lying on its side",
    ],
  },
  {
    version: "1.3.2",
    date: "2026-11-22",
    title: "Faster walking, no sliding",
    highlights: [
      "Walking is much faster now, so you can run all over her deck",
      "No more sliding off: however much she tilts, the railings hold you on, so you can stay on her right to the end",
      "You only end up in the water when the sea comes up around you, and you paddle faster too",
    ],
  },
  {
    version: "1.3.1",
    date: "2026-11-22",
    title: "A shorter storm",
    highlights: [
      "The Edmund Fitzgerald's timeline now starts at 6:50 PM, about 20 minutes before she sinks, so you can scrub straight to the big waves and the end instead of hours of storm",
      "She takes a few seconds to get ready before it starts playing",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-11-22",
    title: "The Edmund Fitzgerald",
    highlights: [
      "A third ship! Pick the Edmund Fitzgerald on the title screen. She was a long ore carrier on Lake Superior, and on 10 November 1975 she sailed into a huge storm",
      "Watch the real storm, from her 3:30 PM report into the night: grey skies turning black, snow, spray and big waves washing over her deck. Just after 7:10 PM three giant waves come. The lake is not as deep as she was long, so her bow hits the bottom while her stern is still at the surface, and she breaks in two",
      "The big waves play at ×1 on the movie camera and her fall to the lake floor in slow motion, so you can see what happens",
      "Her storm has its own sounds: the wind rising, the swell, a hatch cover giving way and the big seas crashing over her",
      "What if? Choose which hatch covers leak, whether her vents are broken and whether she scrapes the shoal, then pick the real storm, a calmer one or a worse one. Keep her safe and she can make it to Whitefish Bay",
      "What if? now lets you pick more than one thing on every ship. The Lusitania can take several torpedoes, each with its own trail, a few seconds apart",
      "X-ray shows her long cargo holds full of iron ore pellets and her ballast tanks. New places to visit: the Pilothouse, the Ship's Bell, Cargo Hold 1, a Ballast Tank, the Engine Room and the Hatch Crane",
      "Walking the decks stays on the Titanic and the Lusitania",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-11-22",
    title: "Walk the decks",
    highlights: [
      "Walk on the deck of the Titanic or the Lusitania! Tap the walking button, then push the stick to walk and drag anywhere else to look around",
      "As she sinks, her deck tilts. A little tilt pushes you downhill, and when it gets too steep you slide, with arrows showing which way",
      "If the sea comes over the deck, or you slide off, you end up floating in the water. Paddle with the stick, or tap the ship button to get back on while you still can",
      "Look under: tap the eye button while floating to put your head under the water and watch her go down. Going into the water slows the time down (to ×1 if she is about to go under) so you can watch; speed it up again whenever you like",
      "Tap the bird button to fly the free camera again",
      "Splashes and the scrape of the deck under your feet, and no words needed: every walk button is a big picture",
    ],
  },
  {
    version: "1.1.1",
    date: "2026-11-21",
    title: "Tidier ship buttons",
    highlights: [
      "The ship you pick on the title screen no longer has the top of its button cut off",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-11-21",
    title: "The Lusitania",
    highlights: [
      "A second ship! Pick the Lusitania on the title screen. On a sunny May afternoon in 1915, off the coast of Ireland, a torpedo hit her",
      "Watch her real afternoon: the torpedo's trail streaks in, it hits, a second explosion follows, and she leans fast to one side. Her bow hits the sea floor, only 93 m down, while her stern is still up in the air. She is gone in about 18 minutes and ends up lying on her side",
      "Her afternoon has its own look: a bright sky, a blue sea and the green Irish coast on the horizon, plus its own sounds",
      "X-ray shows her side coal bunkers, the long rooms along her sides that filled with water and made her lean",
      "What if? Choose where the torpedo hits, and whether her portholes (the round windows) are open or shut. Shut them at the real spot and see what happens",
      "New places to visit on her: the Bridge, the Dining Saloon, Boiler Room 1, a Coal Bunker and the Turbine Room",
      "Titanic fixes: the name on her stern reads properly again, and the free camera can no longer slip inside the ship or under the sea floor",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-11-21",
    title: "The Titanic's last night",
    highlights: [
      "Watch the real night, from the iceberg at 11:40 PM to the end. Real physics works out every minute: the water pours in room by room, the bow goes down, the lights go out and the ship breaks in two, then sinks 3,800 m to the sea floor",
      "Try What if? Tap the parts of the hull to make holes and see whether she floats. Open just the front four and she stays afloat",
      "Fly around her: drag to look, pinch to zoom, double-tap the ship to fly close, or pick a camera (the bridge, the stern, a lifeboat, under the water or the movie camera)",
      "X-ray makes the hull see-through, so you can watch the water filling up inside each room",
      "Places to visit: pins fly you to the Bridge, the Grand Staircase, Boiler Room 6 and the Engine Room",
      "Play, pause and speed up the night (×1 to ×100). Drag the timeline or tap its icons to jump to the rockets, the first lifeboat, the break and the end",
      "A water panel shows how much sea is aboard and how far she tips; tap anything to learn what it means",
      "Sound: the calm sea, the engines' hum, roaring steam, rockets and the creaking hull. The sound button turns it all off at once",
      "Works offline once you have opened it",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-11-21",
    title: "Coming soon",
    highlights: [
      "Shipwreck has a home! Add it to your home screen now; the game itself is being built",
      "The first ship will be the Titanic, sinking the way a real ship sinks as the water comes in",
      "When the game is ready, a button will pop up here to load it",
    ],
  },
];
