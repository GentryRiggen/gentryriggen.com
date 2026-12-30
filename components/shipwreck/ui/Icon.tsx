/** Simple line icons (24×24, currentColor) for the Shipwreck HUD. */

export type IconName =
  | "back"
  | "clock"
  | "iceberg"
  | "crushed"
  | "torpedo"
  | "storm"
  | "mine"
  | "rocks"
  | "collision"
  | "fire"
  | "sea-cocks"
  | "wind"
  | "leaky"
  | "sandbar"
  | "snag"
  | "icecream"
  | "umbrella"
  | "sun"
  | "dig"
  | "walls"
  | "chest"
  | "treasure-map"
  | "cannon"
  | "hose"
  | "kraken"
  | "tide"
  | "hatch"
  | "porthole"
  | "door"
  | "engine"
  | "play"
  | "pause"
  | "help"
  | "xray"
  | "pin"
  | "orbit"
  | "bridge"
  | "stern"
  | "lifeboat"
  | "underwater"
  | "cinematic"
  | "walk"
  | "fly"
  | "on-deck"
  | "door-in"
  | "door-out"
  | "jump"
  | "music"
  | "music-off"
  | "look-under"
  | "drag-look"
  | "rocket"
  | "boat"
  | "lights"
  | "break"
  | "sinks"
  | "afloat"
  | "capsize"
  | "close"
  | "check"
  | "replay"
  | "wreck"
  | "go"
  | "hull"
  | "camera"
  | "share"
  | "trash"
  | "sound"
  | "mute"
  | "brush"
  | "anchor"
  | "sparkle"
  | "sun-moon"
  | "bulb"
  | "wave"
  | "wave-big"
  | "wave-small"
  | "wave-ahead"
  | "film-strip"
  | "windows"
  | "vents"
  | "dome"
  | "double-door"
  | "staircase"
  | "bed"
  | "bunk"
  | "corridor"
  | "lift-up"
  | "lift-down"
  | "atrium-lift"
  | "stateroom"
  | "low-cabin"
  | "theatre"
  | "kids-club"
  | "places"
  | "bow"
  | "pool"
  | "lineup"
  | "stand-up"
  | "lie-down"
  | "see-all"
  | "plus"
  | "dive"
  | "sonar"
  | "up"
  | "down"
  | "surface"
  | "star"
  | "plane"
  | "memorial"
  | "wheel"
  | "pencil"
  | "funnel"
  | "letters"
  | "undo"
  | "tank"
  | "sticker"
  | "book"
  | "bath"
  | "duck"
  | "ice-cube"
  | "holes"
  | "plug"
  | "fast"
  | "raft"
  | "whistle";

const PATHS: Record<IconName, string> = {
  // Bath time (1.70): a tub with its tap and suds, the rubber duck, an ice
  // cube, a hull with holes in it, a plug on its chain, fast forward.
  bath: "M2 12h20v2a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5zM6 19l-1 2M18 19l1 2M5 12V6a2.5 2.5 0 0 1 5 0M12 8.5v.01M15.5 6v.01M17.5 9v.01",
  duck: "M10.5 11.5a4 4 0 1 1 5.6-.6c3 .8 4.4 2.6 4.4 4.6 0 3-2.5 4.5-6 4.5H9c-4 0-6.5-2.2-7-7.5 2 1.5 4 2 6.5 1.5 1.2-.3 2-1 2-2.5zM9.3 7.5L6 8.8l3.5 1.2M13 7.5v.01",
  "ice-cube":
    "M12 2.500l8 4.500v10l-8 4.500L4 17V7zM4 7l8 4.500L20 7M12 11.500v10M7 11.500v3",
  holes:
    "M2 8h20l-3 10H6zM7 8V4h9v4M8.5 11.500a1 1 0 1 0 0 .01M13 14a1 1 0 1 0 0 .01M17 11.500a1 1 0 1 0 0 .01",
  plug: "M7 14h10l-1 5H8zM12 14v-2.500M12 9.500v-1.500M12 6V4.500M5 21.500h14",
  fast: "M4 6l7 6-7 6zM12 6l7 6-7 6z",
  // Somebody sitting on a plank on the waves; a whistle, blowing (1.79).
  raft: "M12 3.5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM11.500 9.500v4.500h4l1.500 2M2.500 16h19M2 20.500c2 1.400 4 1.400 6 0s4-1.400 6 0 4 1.400 6 0",
  whistle:
    "M9 9h12v4h-5.200A5.500 5.500 0 1 1 9 9.100zM9.500 12.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 5.500V3M16 5.500l1.200-2M8 5.500L6.800 3.500",
  // A sticker with its corner peeling up (the sticker book, 1.60).
  sticker: "M5 4h14v9l-6 7H5zM19 13h-4.5a1.5 1.5 0 0 0-1.5 1.5V20",
  // An open book.
  book: "M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13",
  // Make her yours: a pencil.
  pencil: "M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5M4 20l4.5-1",
  // A funnel: raked, its top and a band.
  funnel: "M8 21l1.5-17h7L18 21M9.2 8h7.6M8.6 13h8.6",
  // Letters: a capital A beside a small a.
  letters:
    "M3 19l5-14h1l5 14M5 14h7M20 19v-6a2.5 2.5 0 0 0-5 0M20 16h-3a2 2 0 1 0 0 3h3",
  // Back to how she was: a curling arrow.
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  back: "M15 5l-7 7 7 7",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2",
  iceberg:
    "M2 15h20M5 15l4-9 3 4 2-3 5 8M4 18c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 4 0",
  // A little ship's hull squeezed between two slabs of pack ice, cracks
  // pushing in at her sides: the ice crushing her (the Endurance).
  crushed:
    "M8 13h8l-1.5 4h-5zM12 13V6l3 3M2 18l4-1 2-4-2-5-4 1zM22 18l-4-1-2-4 2-5 4 1zM7 11l1.2.8M17 11l-1.2.8",
  torpedo:
    "M5 9.5h10l3 2.5-3 2.5H5a2.5 2.5 0 0 1 0-5zM18 12h3M20 9.5v5M2 18c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0",
  storm:
    "M7 14a4 4 0 1 1 1.3-7.8A5 5 0 0 1 17.5 8a3 3 0 1 1 .5 6zM2 19c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M12 14l-1.5 3h3L12 20",
  // A round sea mine with its horns, under the waves, a burst over it.
  mine: "M12 9a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 9V6.5M8.2 10.4l-1.8-1.8M15.8 10.4l1.8-1.8M7.5 13.5H5M16.5 13.5H19M12 2.5v1.5M9 3.5l.8 1.2M15 3.5l-.8 1.2M2 21c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0",
  // A ship's side with a jagged rock tearing into it, under the waves.
  rocks:
    "M3 8h14l3-3v8L17 16H3zM17 16l-3 3 3 2.5-4.5 0L9 19l2-3M5 8v-2.5M10 8v-2.5M2 21.5c1.5 1 3 1 4.5 0",
  // A small ship (HMS Hawke) nosing into a bigger one's side, a bump
  // burst over where they meet, on the waves: a collision, no damage drawn.
  // A ship's steering wheel: its rim, hub and eight spokes with handles
  // (the American Heritage's "Steering works", R9).
  wheel:
    "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 2v8M12 14v8M2 12h8M14 12h8M4.9 4.9l5.7 5.7M13.4 13.4l5.7 5.7M19.1 4.9l-5.7 5.7M10.6 13.4l-5.7 5.7",
  // A ship's hull cut across, her two side tanks with water in the right
  // one (the Andrea Doria's "Tanks filled with sea water", R9).
  tank: "M3 5h18l-1.5 9.5a4.5 4.5 0 0 1-4.4 3.5H8.9a4.5 4.5 0 0 1-4.4-3.5zM9 5v13M15 5v13M15.5 11h4.5M16 14h3.5",
  collision:
    "M11 11h11v3l-2 2.5h-9zM15 11V8h3v3M2 12.5h5.5L11 14l-3.5 1.5H2zM4 12.5V10h2.5v2.5M10 9l-1-2.5M12.5 8.5l1-2.5M7.5 9.5L5.5 8M2 20c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0",
  // Wind streaming across, over a wave: blown out to sea.
  // A flame over the water: the fire at her pier.
  fire: "M12 2.5c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3-1-3-.5-5.5.5-8zM12 17.5a2 2 0 0 0 2-2c0-1.5-1-2.2-2-3.5-1 1.3-2 2-2 3.5a2 2 0 0 0 2 2zM2 21c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0",
  // A valve's wheel on its pipe, the river coming in under it.
  "sea-cocks":
    "M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v8M8 7h8M12 11v5M9 16h6M2 20c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0",
  wind: "M3 8h9a3 3 0 1 0-3-3M3 12.5h14a3 3 0 1 1-3 3M3 17h6M2 21c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0",
  // Leaky: a big drip falling, a little one beside it, into a puddle.
  leaky:
    "M11 3c3 4.2 4.5 6.6 4.5 9a4.5 4.5 0 0 1-9 0c0-2.4 1.5-4.8 4.5-9zM19 8.5c1 1.4 1.5 2.2 1.5 3a1.5 1.5 0 0 1-3 0c0-.8.5-1.6 1.5-3zM3 20.5c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0",
  // A little sailing ship nose-up on a mound of sand.
  sandbar:
    "M4 13l14-3-2.500 5.500H7zM10.500 11.500V3l5 6M2 20c4 0 5-2.500 9-2.500S17 20 22 20",
  // An arm curling up out of the sea, its suckers down the inside.
  kraken:
    "M9 19.500c-1.500-4-1.500-8 .5-11.500C11.300 4.900 15 3 17.500 4.600c2.200 1.400 1.800 4.600-.4 5.100-1.700.4-2.700-1.400-1.700-2.600M13.500 19.500c-.8-3-.8-5.500.4-7.700M12.300 9.500h.01M11.300 12.600h.01M11 16h.01M2 20.500c2 1.500 4 1.500 6 0s4-1.500 6 0 4 1.500 6 0",
  // A broken tree leaning up out of the river.
  snag: "M4 18L17 5l3 3L9 18M12.500 9.500L10 4M15 12l5 2M17 5l1-2M2 20.500c2 1.500 4 1.500 6 0s4-1.500 6 0 4 1.500 6 0",
  // A cone with a scoop on it, and one drip.
  icecream:
    "M6.500 11l5.500 11 5.500-11M5 11h14M6.500 11a5.500 5.500 0 1 1 11 0M9 16l5-5M15 16l-5-5M12 5.500V3",
  umbrella: "M12 3v1M3 13a9 9 0 0 1 18 0zM12 13v6a2 2 0 0 1-4 0",
  sun: "M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  // A spade in the earth.
  dig: "M14 3l7 7M17.500 6.500L10 14M7 11l6 6-2 2c-2 2-6 2.500-8 2 -.500-2 0-6 2-8z",
  // Two strong walls across a hull, water kept in front of one.
  walls: "M2 9h20l-2.500 9h-15zM9 9v9M15 9v9M17 13c1-.800 2-.800 3.500 0",
  // A cannon on its carriage, a puff at its mouth.
  cannon:
    "M3 11l12-4 1.500 4.500-12 3.500zM5 14.500l-1 3h9l1-6M6.500 21a1.800 1.800 0 1 0 0-3.500 1.800 1.800 0 0 0 0 3.500zM19 6l2-1.500M19.500 9H22M18.500 11.500l2 1.500",
  // A fire hose's nozzle, its jet arching away into drops.
  hose: "M3 20l5.5-5.5M2 15.500l6.500 6.500M8 12.500l3.500 3.500 2-2-3.500-3.500zM13 11.500c2-3.500 4.500-5 8-5M15 14c1.500-2 3.200-3 6-3M20.500 15h.01M18.500 18h.01M21 19h.01",
  // A treasure chest, its curved lid and its lock.
  chest:
    "M3 11.500V9a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2.500zM3 11.500h18V20H3zM10 10h4v4.500h-4z",
  // A folded map with a trail to an X.
  "treasure-map":
    "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14M5.500 14l1-1M11.200 12.500l1.200-.8M17 9l2.500 2.500M19.500 9L17 11.500",
  // High water: an arrow up over the waves.
  tide: "M12 13V3M8 7l4-4 4 4M2 17c2 1.500 4 1.500 6 0s4-1.500 6 0 4 1.500 6 0M2 21c2 1.500 4 1.500 6 0s4-1.500 6 0 4 1.500 6 0",
  hatch:
    "M3 11h18v4H3zM6 11V8h12v3M7 15v2M17 15v2M2 20c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0",
  // A watertight door: a frame in a wall, the door half down in it.
  door: "M3 21V3h18v18M6 21V6h12v15M6 13h12M9 9.5h6M12 13v8",
  // An engine: a big gear wheel on its shaft, steam puffing over it.
  engine:
    "M12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 7v2.5M12 16.5V19M7.5 13H5M19 13h-2.5M8.8 9.8L7 8M15.2 9.8L17 8M8.8 16.2L7 18M15.2 16.2L17 18M2 13h3M19 13h3M9 4c0-1 1-1.5 2-1.5s1.5.8 2.5.8S15 2.5 16 2.5",
  porthole:
    "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20",
  play: "M8 5v14l11-7z",
  pause: "M8 5v14M16 5v14",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01",
  xray: "M3 14l2 4h14l2-4zM6 14V9h12v5M9 9V6h6v3M8 16.5h8",
  pin: "M12 21s-6-5.7-6-11a6 6 0 0 1 12 0c0 5.3-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  orbit:
    "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 12c0-2.5 4-4.5 9-4.5s9 2 9 4.5-4 4.5-9 4.5c-2 0-3.8-.3-5.3-.8M7 18l-1.5-1.8L7.5 15",
  bridge: "M4 19h16M6 19v-6h12v6M8 13V9h8v4M10 9V6h4v3",
  stern: "M3 16h13l5-4V9H8L3 16zM8 9V6M12 9V6",
  lifeboat: "M3 13h18l-3 5H6zM12 13V5M12 5l5 5",
  underwater:
    "M3 7c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M7 14a1.5 1.5 0 1 0 0 .1M13 17a1 1 0 1 0 0 .1M17 12a2 2 0 1 0 0 .1",
  cinematic: "M3 7h12v10H3zM15 10.5l6-3.5v10l-6-3.5",
  walk: "M13 4.5a1.5 1.5 0 1 0 0 .1M9 21l2-6-2-2 1-5 3 2 3 1M11 15l3 2 1 4M10 8l-3 2",
  // A gull in the air over a swoosh rising up and away: fly.
  fly: "M3 7c2.5-2 5-2 9 2 4-4 6.5-4 9-2M3 21c6 0 11-3 14-8M13.5 12.5H17.5V16.5",
  // A figure leaping up over a line (the deck), an arrow overhead.
  // Two notes under a beam; and struck out.
  music:
    "M9 18V5.5l11-2.500V15.500M9 9l11-2.500M6.500 15.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM17.500 13a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z",
  "music-off":
    "M9 18V9.500M9 5.500l11-2.500V13M6.500 15.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM3 3l18 18",
  jump: "M12 2.5l3 3M12 2.5l-3 3M12 2.5V8M13 10.5a1.5 1.5 0 1 0 0 .1M8 21l3-5-1-3 2-1 3 2 2 1M11 16l3 1 1 4M2 21h5M17 21h5",
  // A ship with an up arrow over her: back on her deck.
  "on-deck": "M3 15h18l-3 5H6zM7 15v-2.5h4V15M12 11V2.5M8.5 6L12 2.5 15.5 6",
  // A door with an arrow going in through it.
  "door-in": "M14 3h6v18h-6M3 12h10M9 8l4 4-4 4",
  // A door with an arrow coming out of it.
  "door-out": "M10 3H4v18h6M21 12H11M17 8l4 4-4 4",
  // An eye over a wave line, an arrow going down under it.
  "look-under":
    "M3 7c2.2-3 5.4-4.5 9-4.5S18.8 4 21 7c-2.2 3-5.4 4.5-9 4.5S5.2 10 3 7zM12 5.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM2 15c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0M12 17.5v4.5M9.5 19.5L12 22l2.5-2.5",
  // A finger on the screen with arrows either side: drag to look.
  "drag-look":
    "M10 16.5V9a1.5 1.5 0 0 1 3 0v4h3.5a2 2 0 0 1 2 2v2.5a4 4 0 0 1-4 4H12a4 4 0 0 1-3-1.4l-2.8-3.3a1.4 1.4 0 0 1 2-2L10 16.5M2.5 4.5h5M4.5 2.5l-2 2 2 2M16.5 4.5h5M19.5 2.5l2 2-2 2",
  // Two arrows down the slope.
  rocket: "M12 21v-7M12 3l2.5 5h-5zM6 9l2 2M18 9l-2 2M5 14h2M17 14h2",
  boat: "M3 14h18l-3 5H6zM8 14v-3M16 14v-3M7 11h10",
  lights: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z",
  break: "M3 15h7l2-3-2-3M21 15h-7l2-4-1-3M10 9V6M15 8V5",
  sinks: "M2 8h20M12 11v9M8 16l4 4 4-4",
  afloat:
    "M3 16c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M5 13h14l-2-4H7zM10 9V6h4v3",
  // Her hull keel up on the waves (the afloat picture turned over).
  capsize:
    "M3 8c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M5 11h14l-2 4H7zM10 15v3h4v-3",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  replay: "M4 12a8 8 0 1 0 2.3-5.7M4 4v5h5",
  wreck: "M2 20h20M4 20l3-5h9l4 5M8 15v-3M13 15v-4",
  go: "M5 12h14M13 6l6 6-6 6",
  hull: "M2 10h20l-3 7H5zM6 10V7h12v3",
  sound: "M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11",
  mute: "M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  // Share a photo: an arrow up out of a tray (the share sheet's own).
  share: "M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1",
  // Delete a photo: a bin with its lid.
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  // A paint brush: the handle, its band, the bristles with a drip of paint.
  brush:
    "M20.5 3.5l-8 8M15 9l1.8 1.8M11.4 12.6c-2.4-.6-4.6.9-4.7 3.4-.1 1.6-1.3 2.6-3.2 3 2.7 1.4 6.4 1.1 8-.7 1.3-1.4 1.3-3.6-.1-5.7z",
  // Real paint: an anchor.
  anchor:
    "M12 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 7.5V21M8 11h8M4.5 14.5c.5 3.8 3.6 6.5 7.5 6.5s7-2.7 7.5-6.5",
  // Fun paint: a sparkle and a small one.
  sparkle:
    "M10 3l1.6 4.9L16.5 9.5l-4.9 1.6L10 16l-1.6-4.9L3.5 9.5l4.9-1.6zM18 14l.8 2.2 2.2.8-2.2.8L18 20l-.8-2.2-2.2-.8 2.2-.8z",
  // The time of day: a sun with its rays, a crescent moon tucked behind.
  "sun-moon":
    "M9 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM9 3v2M9 19v2M3 12h2M3.8 6.8l1.4 1.4M3.8 17.2l1.4-1.4M14.2 6.8l-1.4 1.4M17 4.5a5.5 5.5 0 1 1 3.5 10.6A6.5 6.5 0 0 0 17 4.5z",
  // The water light: a light bulb over a wave.
  bulb: "M12 3a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9zM10 17h4M3 20.5c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0",
  // A giant wave curling over: the What-if button of a wave ship.
  wave: "M2 20c3.5 0 5-1.5 7-5s3.5-9 9-9c2.5 0 4 1.5 4 3.5s-2.5 3-4 1.5M2 20h20M5 17.5c1.5-.3 2.5-1 3.5-2.5M9 11l2-.5",
  // The wave chip's pictures: the giant wave, a small one, one from the front.
  "wave-big":
    "M2 20c3.5 0 5-1.5 7-5s3.5-9 9-9c2.5 0 4 1.5 4 3.5s-2.5 3-4 1.5M2 20h20",
  "wave-small": "M2 14c3-4 5-4 8 0s5 4 8 0M2 20h20M5 17c2-1.5 4-1.5 6 0",
  "wave-ahead":
    "M2 18h13l4-3.5H9L7 18M12 14.5v-3h4v3M22 6h-6M19 3l-3 3 3 3M3 21c2 1 4 1 6 0s4-1 6 0",
  // A film strip: the made-up ship's mark.
  "film-strip":
    "M4 4h16v16H4zM8 4v16M16 4v16M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4",
  // A wave spot's pictures: rows of windows, air-vent louvres, a glass dome,
  // a pair of glass doors.
  windows: "M3 5h18v14H3zM3 12h18M9 5v14M15 5v14",
  vents: "M4 5h16v14H4zM7 9h10M7 12h10M7 15h10",
  dome: "M2 19h20M4.5 19a7.5 7.5 0 0 1 15 0M12 11.5V19M8 13.5l1 5.5M16 13.5l-1 5.5M12 4v2",
  "double-door": "M4 21V4h16v17M12 4v17M9.5 11v2.5M14.5 11v2.5M2 21h20",
  // Start inside (1.16): a grand staircase (steps up to the right under a
  // banister on its newel post), a bed with its pillow, two bunks one over
  // the other, a long corridor running away.
  staircase: "M3 21h4v-4h4v-4h4V9h4V5h2M3 21v-9l15-9M7 17V9.5M11 13V7",
  bed: "M3 6v14M21 12v8M3 16h18M3 12h18M6 12v-1.5A1.5 1.5 0 0 1 7.5 9h3A1.5 1.5 0 0 1 12 10.5V12",
  bunk: "M4 3v18M20 3v18M4 10h16M4 19h16M7 10V8h4v2M7 19v-2h4v2",
  corridor:
    "M3 3h18v18H3zM3 3l6.5 6.5M21 3l-6.5 6.5M3 21l6.5-6.5M21 21l-6.5-6.5M9.5 9.5h5v5h-5z",
  // Her glass lift: the car on its cable, a big arrow up or down in it.
  "lift-up": "M5 6h14v15H5zM12 2v4M12 18V9.5M8 13l4-4 4 4",
  "lift-down": "M5 6h14v15H5zM12 2v4M12 9.5V18M8 14l4 4 4-4",
  // The Concordia's rooms (1.18): a glass lift car with its up and down
  // arrows beside a hall's three floors, a bed by a balcony's glass door,
  // a low cabin with the sea at its window, a stage between its
  // curtains, a little pirate ship with its flag.
  "atrium-lift":
    "M2 3h20M2 21h20M2 9h7M2 15h7M13 5h7v16h-7zM16.5 8l-2 2.5h4zM16.5 18l-2-2.5h4z",
  stateroom:
    "M2 20v-8M2 16.5h10V20M2 13h10v3.5M4 13v-1a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 9 12v1M15 20V4h7v16M18.5 4v16M15 14h7",
  "low-cabin":
    "M3 3h18v18H3zM8 7h8v5H8zM3 17c2 1.3 3.3 1.3 5 0s3.3-1.3 5 0 3.3 1.3 5 0 2-.8 3 0",
  theatre:
    "M2 3h20M4 3v17M20 3v17M4 3c1.5 4 3 6.5 5 7.5M20 3c-1.5 4-3 6.5-5 7.5M2 20h20M8 16h8",
  "kids-club": "M3 15h18l-3 5H6zM12 15V3M12 3.5l6 3-6 3M7 15l2-4h3",
  // Four tiles: a choice of places (the walk's Places button).
  places: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  // A hull's pointed front, a rail on it, the sea under.
  bow: "M2 14h12c3 0 6-2 8-5H2zM5 9V5h6v4M2 19c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0",
  // A pool ladder over the water.
  pool: "M8 4v11M16 4v11M8 7h8M8 11h8M3 19c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0",
  // The line-up: three hulls in a row, small to big, on one waterline.
  lineup: "M2 17h20M2 17l1-2h4l1 2M9 17l1-3h4l1 3M16 17l1-5h4l1 5",
  // A hull turning up on its stern, the arrow showing which way; and back.
  "stand-up":
    "M3 20h18M13 20V7l3-3 3 3v13M5 16c0-4 2-7 5-8M10 8l-1.5-1.5M10 8l-2 .5",
  "lie-down":
    "M3 20h18M3 17h13l3-3-3-3H3zM18 4c-3 0-5.5 2-6.5 5M11.5 9l-.5-2M11.5 9l1.8-1",
  // Four corners: show all of it.
  plus: "M12 5v14M5 12h14",
  "see-all": "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  // The dive: a little round sub with its window and propeller, going
  // down (an arrow under it).
  dive: "M4 9a6 4 0 0 0 12 0a6 4 0 0 0-12 0zM10 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM16 9h3M19 7v4M10 15v6M7.5 18.5L10 21l2.5-2.5",
  // The sonar: a dot sending out rings.
  sonar:
    "M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13",
  // Up and down: a big plain arrow.
  up: "M12 20V5M5 11l7-7 7 7",
  down: "M12 4v15M5 13l7 7 7-7",
  // Back up to the surface: an arrow up to the waves.
  surface: "M12 21V9M7 13l5-5 5 5M2 5c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0",
  // A five-pointed star (found things).
  star: "M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.8z",
  // A propeller plane seen from below: its body, wings and tail, the
  // propeller at its nose, and a bomb falling under it (the air raid).
  plane: "M12 4v11M3 9.5l9 1.5 9-1.5M8.5 15h7M10 3.5h4M12 18v1.5M10.5 21h3",
  // The memorial: a white span over the water, sagging in the middle and
  // rising at each end, her hull's outline under it.
  memorial:
    "M2 9l4 2.5c3 1.5 9 1.5 12 0L22 9M4 10v4M20 10v4M12 12.5v1.5M2 17c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0M5 20.5h14",
};

const FILLED: ReadonlySet<IconName> = new Set(["play"]);

interface IconProps {
  name: IconName;
  className?: string;
}

export default function Icon({ name, className = "size-7" }: IconProps) {
  const filled = FILLED.has(name);
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
