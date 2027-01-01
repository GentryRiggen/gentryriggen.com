import { krakenShipOf } from "./kraken/ships";
import { KRAKEN_TRUTH } from "./kraken/words";
import { interiorFor } from "./interior";
import { PLACES_BY_SHIP } from "./places";
import { ramSeaOf } from "./ram/ramSpec";
import { titanic } from "./ships/titanic";
import { carPaintOf } from "./ships/carPaints";
import {
  liveryOfSpec,
  resolveLivery,
  storyIdOf,
  type ShipSpec,
} from "./ships/types";
import type { SimFrame } from "./sim/track";
import type { WaveVariant } from "./sim/wave";
import { isToyStorm } from "./toys/words";
import {
  STORY_SURVIVED,
  isDoriaStory,
  isRiverCrash,
  isShipRammerStory,
  leanFromUpright,
  rammerName,
} from "./story";
import { walkMapFor } from "./walk";

/** The controls card's walk line (a ship you can walk on only). */
function walkLines(ship: ShipSpec): string[] {
  return walkMapFor(ship.id)
    ? [
        "The walking button puts you on her deck: the stick walks, drag to look. If she sinks under you, you float; the eye button looks under the water, and the bird button goes back to flying." +
          (interiorFor(ship.id)
            ? " Beside a door, the door button takes you inside; inside, the door button takes you back out on deck."
            : "") +
          (ship.id === "concordia"
            ? " On the Concordia the deck tips as she leans: uphill is slower and you slide downhill. Stand beside a lifeboat and tap the glowing boat button to climb in before it goes. You can walk her top decks and go inside some of her rooms: in a glass lift, the up and down buttons take you to the next floor."
            : ship.id === "normandie"
              ? " On the Normandie the deck tips as she leans: uphill is slower and you slide downhill. You can walk her boat deck, her sun deck and her front and back decks."
              : ""),
      ]
    : [];
}

/** The controls card's paint line (a ship with more than one livery). */
function liveryLines(ship: ShipSpec): string[] {
  if (resolveLivery(ship, null) === null) return [];
  // A ship in the Olympic's story stays afloat, a fire ship rolls over at
  // her pier and the American Heritage lies down at her wharf: no sinking.
  const story = storyIdOf(ship);
  // Adrift (the Carnival Triumph's story): nothing opens her hull.
  // The Queen Mary's wave (a wave story that survived): she rolls back.
  return (ship.cause === "collision" && STORY_SURVIVED.includes(story)) ||
    (ship.cause === "wave" && STORY_SURVIVED.includes(story)) ||
    (ship.cause === "collision" && isRiverCrash(ship)) ||
    ship.cause === "fire" ||
    ship.cause === "adrift"
    ? [
        "The paint brush opens her paints, any time. The Real row is paint she really wore; the Fun row is just for fun.",
      ]
    : [
        "The paint brush opens her paints, even while she sinks. The anchor row is paint she really wore; the sparkle row is just for fun.",
      ];
}

/** The controls card's time line (every ship: 1.9). */
const TIME_LINE =
  "The sun-and-moon button (top) changes the time of day, even while she sinks. The anchor is the time she really sank; the sparkle row is just for fun. The water row makes the water under the sea clearer and lighter.";

/** What each livery was, in a young player's words. */
const LIVERY_WORDS: Readonly<Record<string, string>> = {
  waffle:
    "Crispy waffle cone with pink strawberry icing. She's made up, so nobody can say she's the wrong flavour.",
  "tokio-1997":
    "Her real colours: a black hull with a red bottom, a white house, and a bright orange funnel and mast. A photograph from 1988 shows her like this.",
  "steamboat-1856":
    "White paint, two tall black chimneys and big red paddle wheels, as river steamboats had then. Nobody took a photograph of the Arabia, so her trim is our best guess.",
  "pirate-1718":
    "Dark oiled wood with a little gold, as ships had then. Nobody painted a picture of her, so these colours are our best guess.",
  "white-star-1912":
    "Her real White Star colours: a black hull with a thin gold line, white decks and buff funnels with black tops.",
  "white-star-1911":
    "Her real White Star colours, the same as her sister the Titanic's: a black hull with a thin gold line, white decks and buff funnels with black tops.",
  "columbia-1975":
    "Her real colours: a dark red hull, white cabins and a dark red stack with a buff band, a red star and a black top.",
  "war-1915":
    "In 1915 there was a war. She sailed with her funnels painted dark, so she was harder to see. Her name stayed on her bow in gold letters.",
  "cunard-1907":
    "When she was new in 1907 she wore Cunard's colours: red funnels with black tops and black bands, a black hull and white decks.",
  "dazzle-1918":
    "In the war, ships were painted in wild stripes called dazzle. The stripes made it hard to tell which way a ship was going.",
  "cunard-1912":
    "In 1912, when she rescued the Titanic's survivors, she wore Cunard's colours: a red funnel with a black top, a black hull and white decks.",
  hospital:
    "In 1916 she was a hospital ship, painted white with a green stripe and big red crosses, so every ship could see what she was.",
  liner:
    "She was built to carry passengers in White Star's colours, like her sisters: a black hull, white decks and buff funnels with black tops. She never sailed in them.",
  "costa-2012":
    "Her real Costa colours: all white, with a thin blue line at the water and a big yellow funnel with a blue C on it.",
  poseidon:
    "Her own colours: all white, with a sea-blue band and a white funnel with a blue top. She is a made-up ship.",
  icon: "Her real colours: all white, with a navy blue line at the water that sweeps up into a big blue wave at her bow, and a white funnel with a navy top.",
  legend:
    "Her real colours, the same as her sister the Icon of the Seas: all white, with a navy blue line at the water that sweeps up into a big blue wave at her bow, and a white funnel with a navy top.",
  wonder:
    "Her real colours: all white, with a navy blue line at the water, a big blue wave sweeping up her side at the bow, and two white funnels with navy tops.",
  "acl-2026":
    "Her real American Cruise Lines colours in 2026: a low black hull, white decks with red and navy stripes along their edges, a red paddlewheel and two black stacks.",
  "asphalt-2017":
    "Her real colours: a green hull with a red bottom, a white house at the back with her bridge on top, and a dark funnel with a light band. Her company's sign is left off.",
  "french-line-1935":
    "Her real French Line colours from 1935: a black hull, white decks and red funnels with black tops.",
  "cunard-1946":
    "Her real Cunard colours: a black hull, white decks and Cunard red funnels with black tops and two thin black stripes.",
  "grey-1942":
    "In the Second World War she carried troops, painted grey all over so she was harder to see at sea. Sailors called her the Grey Ghost. She was grey on the day of the giant wave.",
  "cunard-1936":
    "Her real Cunard colours: a black hull, white decks and Cunard red funnels with black tops and two thin black stripes.",
  "seawise-1972":
    "Her new owner painted her white for her new life as the Seawise University. She was white on the day of the fire. Her yellow funnels are our best guess.",
  "lafayette-1942":
    "In 1942 the US Navy took her over to carry troops, named her USS Lafayette and painted her grey for the war. She was grey on the night of the fire.",
  "dark-grey-1941":
    "In 1941 the US Navy painted its battleships dark grey, with lighter grey up high, so they were harder to see at sea. She wore it at Pearl Harbor.",
  "light-grey-1916":
    "When she was new in 1916 she wore the navy's light grey all over.",
  "canadian-pacific-1914":
    "Her real Canadian Pacific colours: a black hull, white decks and buff funnels with black tops.",
  "carnival-2013":
    "Her real Carnival colours in 2013: all white, with a thin red stripe over a thin navy one, and a red funnel shaped like a whale's tail.",
  "sunrise-2019":
    "In 2019 she was fixed up and got a new name, Carnival Sunrise, and new colours: still all white, with a blue and red funnel.",
  "collier-1914":
    "A coal ship's colours: a black hull with a red bottom, a white bridge house and a black funnel. Nobody wrote down her real colours.",
  "endurance-1915":
    "Her colours in the ice, as we read the black-and-white photos taken on the trip: a black wooden hull with a white line at the rail, buff deckhouses and masts, and a pale funnel with a black top.",
  "italia-1956":
    "Her real Italian Line colours in 1956: a black hull with a thin white line, white decks and a white funnel with a thin black top and a wide red band, with thin white and green lines under the red, like Italy's flag.",
  "italia-white":
    "Ten years after she sank, her company painted its ships' hulls white. This is how she might have looked: a white hull and the same red, white and green funnel. She never wore it.",
  "swedish-american-1956":
    "Her real Swedish American Line colours in 1956: all white, with a yellow funnel.",
  "polaris-1912":
    "When she was built in Norway in 1912 her name was Polaris, and she was painted white with gold trim. Shackleton bought her in 1914 and named her Endurance.",
  "colours-1628":
    "Her colours when she was new, as the museum's experts worked them out from tiny bits of paint left on her carvings: oak, red, and about 500 carved sculptures painted in bright colours, some with gold.",
  "navy-blue-1942":
    "In 1942 the navy painted her dark navy blue all over, with a dark blue flight deck, so planes flying high above could hardly spot her on the sea. No paper says for sure what she wore in the Coral Sea, but every photo of that day shows her dark all over.",
  "measure-one-1941":
    "In 1941 the navy painted her dark grey, with a pretend white wave at her bow to make her look faster than she was.",
  "light-grey-1938":
    "In peacetime she wore the navy's light grey all over, with a wooden flight deck the colour of honey.",
  "mol-2005":
    "Her real colours: a tall cream-coloured box on top of a blue hull, a green line at the water, and a little funnel with a red top.",
  "white-scuffs-2023":
    "How she looked the day she went in the lake: white all over, with scuffs along her sides and her name, Winter Haven, across her back.",
  "museum-today":
    "How she looks in the Vasa Museum today: her paint has gone, and her oak turned dark brown in her 333 years under the water.",
};

/**
 * The Lexington's fun paints, each in a young player's words (paints
 * navy ships really wore in other years, never hers: `carrierFun`).
 */
const CARRIER_FUN_WORDS: Readonly<Record<string, string>> = {
  "fun-white-fleet":
    "Just for fun: white with buff funnels, like the navy's Great White Fleet that sailed around the world in 1907, before there were any aircraft carriers. She never wore it.",
  "fun-two-greys":
    "Just for fun: dark grey low down and light grey up high, a navy paint from 1944, two years after she sank. She never wore it.",
  "fun-dazzle":
    "Just for fun: zigzag stripes called dazzle, like ships wore in 1918, to make it hard to tell which way a ship was going. She never wore them.",
  "fun-haze-grey":
    "Just for fun: the light haze grey navy ships have worn since about 1950. She never wore it.",
  "fun-ocean-grey":
    "Just for fun: a blue-grey called ocean grey, which some aircraft carriers wore in 1942 to blend in with the sea. She never wore it: in the Coral Sea she was dark navy blue.",
};

/** What the paint brush says of any other ship's fun paint. */
const FUN_WORDS =
  "Just for fun: real ships of her day wore colours like these, but she never did.";
/** The $1 Yacht's fun paints, in one line (a joke, never a claim). */
const YACHT_FUN_WORDS =
  "Just for fun: the real boat was plain white, and a bit scuffed. A fancy paint job would have cost a lot more than one dollar.";

/** The Ice Cream Ship's: they are flavours. */
const FLAVOUR_WORDS =
  "Just for fun: the same ship in another flavour. This one melts too.";

/** The car colours', on any ship. */
const CAR_WORDS =
  "Just for fun: painted like the cars in Tide's Out. No real ship like her wore these.";

/** What the paint brush says when tapped: the livery she is in now. */
export function liveryHelp(ship: ShipSpec, id: string | null): Help | null {
  const now = resolveLivery(ship, id);
  const livery = liveryOfSpec(ship, now);
  if (!livery) return null;
  if (carPaintOf(livery.id)) return { title: livery.label, lines: [CAR_WORDS] };
  return {
    title: livery.label,
    lines: [
      livery.fun
        ? ((ship.id === "lexington" ? CARRIER_FUN_WORDS[livery.id] : null) ??
          (ship.id === "winterhaven"
            ? YACHT_FUN_WORDS
            : ship.id === "icecream"
              ? FLAVOUR_WORDS
              : FUN_WORDS))
        : (LIVERY_WORDS[livery.id] ??
          `${ship.name} as she was in ${livery.year}.`),
      "Tap another paint to compare.",
    ],
  };
}

/** What a help card says. Short words: the players are young. */
export interface Help {
  title: string;
  /** One line on how things are right now (optional). */
  now?: string;
  lines: string[];
}

export type HelpTopic = "controls" | "water" | "bow" | "lean" | "power";

/** A ship this light (t) fills by the tonne, not by the hundred. */
const LIGHT_SHIP_T = 500;

/** "12,400 t of water"; for a small boat (the $1 Yacht), "3.4 t of water". */
export function waterText(
  f: Pick<SimFrame, "waterAboardT">,
  ship?: Pick<ShipSpec, "displacementT">
): string {
  if (ship && ship.displacementT < LIGHT_SHIP_T)
    return `${Math.max(0, f.waterAboardT).toFixed(1)} t of water`;
  const t = Math.max(0, Math.round(f.waterAboardT / 100) * 100);
  return `${t.toLocaleString("en-US")} t of water`;
}

/** "4.2°" bow down (0 when she is level or stern down). */
export function bowDownText(
  f: Pick<SimFrame, "trimDeg"> & Partial<Pick<SimFrame, "bodies">>
): string {
  // After the break the frame's trim is the stern's: the chip says "bow",
  // so read the bow half's own pitch.
  const bow = f.bodies?.find((b) => b.part === "bow");
  const deg = bow ? (bow.pitch * 180) / Math.PI : f.trimDeg;
  return `${Math.max(0, deg).toFixed(1)}°`;
}

/** "1.1° to port" (listDeg + is to starboard). */
export function leanText(f: Pick<SimFrame, "listDeg">): string {
  const a = Math.abs(f.listDeg);
  if (a < 0.05) return "Upright";
  // Past her side the angle means little: say where she is (a ship that
  // rolls right over, the Poseidon, can go past 180\u00b0 and round again).
  const far = leanFromUpright(f.listDeg);
  if (far > 135) return "upside down";
  if (far >= 90) return "on her side";
  // Round to (-180, 180]: 287\u00b0 to starboard is 73\u00b0 to port.
  const n = ((((f.listDeg + 180) % 360) + 360) % 360) - 180;
  return `${Math.abs(n).toFixed(1)}\u00b0 to ${n < 0 ? "port" : "starboard"}`;
}

export function powerText(
  f: Pick<SimFrame, "power">,
  /** A wave ship (or one adrift) holds her emergency level: no flicker. */
  ship?: Pick<ShipSpec, "cause" | "blackout">
): string {
  const em =
    ship?.cause === "wave" || ship?.cause === "adrift"
      ? ship.blackout?.emergencyLight
      : undefined;
  if (em !== undefined && f.power > 0.001 && Math.abs(f.power - em) < 0.02)
    return "Emergency lights";
  if (f.power >= 0.999) return "Lights on";
  if (f.power <= 0.001) return "Lights out";
  return "Lights flickering";
}

/** "the Bridge, the Grand Staircase, Boiler Room 6 and the Engine Room". */
function placeList(ship: ShipSpec): string {
  // "Boiler Room 1" is a name: no "the".
  const names = PLACES_BY_SHIP[ship.id].map((p) =>
    /\d$/.test(p.label) ? p.label : `the ${p.label}`
  );
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * The lines that differ between the torpedo ships: the Lusitania's (1.1)
 * by default, the Carpathia's own.
 */
function torpedoLines(ship: ShipSpec): {
  lean: string;
  power: string;
  speed: string;
  extra: string[];
} {
  if (storyIdOf(ship) === "carpathia")
    return {
      lean: "The first torpedo let the sea into a coal bunker on her port side, so she leaned a little to port. As the water spread inside her, she came nearly upright again.",
      power:
        "On the real morning the second torpedo flooded her engine room: her engines stopped, and the lights went out at once.",
      speed:
        "Play and pause, and choose how fast the morning goes: ×1 is real time. She stays afloat for more than an hour and a half, so try ×30.",
      extra: [
        "The torpedo on the timeline jumps to 10:50 AM, when the U-boat came back.",
      ],
    };
  return {
    lean: "Long coal bunkers ran down both her sides. When the sea filled the ones on the starboard side, she leaned over a long way, fast.",
    power:
      "On the real afternoon the steam failed a few minutes after the torpedo, and the lights went out.",
    speed:
      "Play and pause, and choose how fast the afternoon goes: ×1 is real time.",
    extra: [],
  };
}

/** The torpedo ship's cards (the Titanic's are below, as in 1.0). */
function torpedoHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = torpedoLines(ship);
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. The more water comes in, the lower she sits.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          `The sea here is only ${ship.seaDepthM} m deep, less than her length: her bow can reach the sea floor while her stern is still up.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          own.lean,
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "The boilers made the steam that turned the engines and the dynamos that made the electricity.",
          own.power,
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          own.speed,
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...own.extra,
          `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}

/** The mine ship's cards (the Britannic's): a mine, her morning, her roll. */
function mineHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. The more water comes in, the lower she sits.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down. As her front sinks lower, the sea reaches rows of open portholes and comes in faster.",
          `The sea here is only ${ship.seaDepthM} m deep, less than her length: her bow can reach the sea floor while her stern is still up.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "The mine opened her starboard side. She leaned only a little until the very end, when she rolled over onto her side.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her boilers made the steam that turned her engines and the dynamos that made the electricity.",
          "Her lights stayed on almost to the end, until she rolled over.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the morning goes: ×1 is real time.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}

/**
 * The rocks ship's cards (the Costa Concordia's): a rock, a blackout, a long
 * slow lean, and a rest on the rocks. No people, no blame.
 */
function rocksHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. A rock tore her left side open, and the sea filled her engine rooms first.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down. She sank a little by the stern, so this stays at zero.",
          `The sea by the island is shallow, about ${ship.seaDepthM} m, so the rocks held her up.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "The rock tore her port side, but the water and the wind slowly tipped her over to starboard. At the end she lay on her side on the rocks.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her engines turned generators that made the electricity for everything, even her propellers.",
          "When the sea reached her generators, her main lights went out. Small emergency lights stayed on.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the night goes: ×1 is real time. Her night lasts three hours, so try ×30.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

/**
 * The controls card's time line for a ship that stayed afloat (the
 * Olympic): her real time of day, not the time she sank.
 */
const AFLOAT_TIME_LINE =
  "The sun-and-moon button at the top changes the sky. Real is the afternoon it really happened, and Fun is other times to try. Water makes the sea clearer, so you can see under it.";

/**
 * The collision ship's cards (the Olympic's Hawke crash): a navy ship's
 * bow, two rooms at her back end, a little settling by the stern, home.
 * An accident in plain words; nobody hurt.
 */
function collisionHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. ${capital(rammerName(ship))}'s bow broke open her side, and the sea filled the rooms behind the holes in a few minutes.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "On the real afternoon the water came in at her back end, so her back end went down a little and her front stayed about level. This number stays at zero.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "On the real afternoon the rooms that filled went right across her, from side to side, so she hardly leaned.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "The boilers made the steam that turned the engines and the dynamos that made the electricity.",
          "On the real afternoon the water stayed far behind her boilers and dynamos, so her lights stayed on.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the afternoon goes: ×1 is real time. She settles in a few minutes, then waits to anchor, so try ×30.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          AFLOAT_TIME_LINE,
        ],
      };
  }
}

/** "The Storstad" for "the Storstad" (a sentence's first word). */
function capital(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * The Storstad crash's cards (the Empress's night, or a ship in it, spec
 * R14): the rammer's bow out of the fog, two big rooms flooding, her lean
 * to one side and her lights going out. An accident in plain words;
 * nothing of people.
 */
function storstadHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const By = capital(rammerName(ship));
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much river water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. ${By}'s bow broke a big hole in her side, and water poured into the rooms behind it.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "On the real night the water came in at her middle, so she tipped over to her side much more than to her front.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "On the real night the water poured in on her right side, so she leaned over to the right, more and more, until she lay on her side.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "The boilers made the steam that turned the engines and the dynamos that made the electricity.",
          "On the real night the water reached her engine room after a few minutes, and her lights went out.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the night goes: ×1 is real time. On the real night she went down in about a quarter of an hour.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          PLACES_BY_SHIP[ship.id].length > 0
            ? `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`
            : "X-ray shows the water inside.",
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}

/**
 * The Andrea Doria's cards (her spec's R11, or a ship in her story): the
 * Stockholm's bow into her side at sea, her empty fuel tanks on one side
 * filling and her lean, her lights burning all night, and her night of
 * eleven hours told faster than real time. An accident in plain words;
 * nothing of people lost.
 */
function doriaHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const By = capital(rammerName(ship));
  const own = ship.id === "doria";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. ${By}'s bow broke a big hole in her side, and the sea poured into the rooms behind it.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "On the real night the water came in on one side, so she leaned over to her side much more than she tipped to her front.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          own
            ? "Near the end of her trip her big fuel tanks were nearly empty. The sea filled the ones on her right side, but the ones on her left stayed light, so she leaned over to the right, more and more, until she rolled over in the morning."
            : "On the real night the sea filled the Andrea Doria's empty fuel tanks on her right side, so she leaned over to the right, more and more, until she rolled over in the morning.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her generators made the electricity for her lights.",
          "On the real night her lights kept burning all night long, so the rescue boats could see her.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the night goes. Her night lasts about 11 hours, so the clock runs faster through the night, and slower again for the morning.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          PLACES_BY_SHIP[ship.id].length > 0
            ? `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`
            : "X-ray shows the water inside.",
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}

/**
 * The controls card's time line for the river crash (the American
 * Heritage's afternoon): the afternoon it happened, not a time she sank.
 */
const RIVER_TIME_LINE =
  "The sun-and-moon button at the top changes the sky. Real is the afternoon it really happened, and Fun is other times to try. Water makes the river clearer, so you can see under it.";

/**
 * The river crash's cards (the American Heritage's afternoon, or a ship in
 * it, spec R13): the tanker's bow in her river side, the river coming in,
 * her lean toward the river and her lying down at the wharf. An accident
 * in plain words; nothing of anyone hurt, no names of people, no blame.
 */
function riverHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const By = capital(rammerName(ship));
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much river water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. ${By}'s bow broke a hole in her side, and the river came into the rooms behind it.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "On the real afternoon the river came in near her middle, so she leaned over to her side much more than she tipped to her front.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "On the real afternoon the river came in on her left side, the side facing the river. She leaned over toward the river, more and more, until she lay on her side at the wharf.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her engines made the electricity for her lights and turned her paddlewheel.",
          "On the real afternoon the river reached her engine room, and her lights went out.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the afternoon goes: ×1 is real time. On the real afternoon she lay down on her side in about 22 minutes.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          PLACES_BY_SHIP[ship.id].length > 0
            ? `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`
            : "X-ray shows the water inside.",
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          RIVER_TIME_LINE,
        ],
      };
  }
}

/**
 * The fire in Hong Kong harbour's cards (the Queen Elizabeth's, or a ship
 * in her place): the fireboats' water up high, her lean, the shallow
 * harbour. The fire's cause in plain words, as the sources give it:
 * thought to be set on purpose, never proven; nobody died.
 */
function harbourFireHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "elizabeth";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much water is inside the ship, in tonnes. One tonne is about five full bathtubs.",
          "The fireboats' water landed high up on her top decks. Water up high, lying on one side, makes a ship lean.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down. Moored in the harbour, she stays nearly level from front to back.",
          `The harbour is only about ${ship.seaDepthM} m deep, so she cannot go far down: she rests on the mud.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "The water pooled high up, a little more on her right side. She leaned more and more, then sea water came in low on that side too.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "She was being fixed up, so her engines were cold and she made little power of her own.",
          "The fireboats brought the water: none of it came from her own pumps.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? "In January 1972, renamed Seawise University, she was being made into a floating school in Hong Kong harbour. On a Sunday, fires broke out in several places at once. They were thought to be set on purpose, but no one was ever caught, and nobody died. The fireboats' water stayed in her, and early the next day she rolled over onto her side."
            : `In January 1972 the Queen Elizabeth caught fire in Hong Kong harbour. Here the ${ship.name} is moored in her place.`,
          ...(own
            ? [
                "On the day of the fire she was painted white, as the Seawise University, and that is how she starts. The paint brush also has her famous Cunard colours: a black hull and red funnels.",
              ]
            : []),
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the day and night go. From the fire to her roll is about 16 hours, so after the first ten minutes the clock runs fast, and slows again for her roll.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          HARBOUR_FIRE_TIME_LINE,
        ],
      };
  }
}

/** The controls card's time line for the fire in Hong Kong harbour. */
const HARBOUR_FIRE_TIME_LINE =
  "The sun-and-moon button at the top changes the sky. Real follows her day into the night, and Fun is other times to try. Water makes the harbour clearer, so you can see under it.";

/**
 * The controls card's time line for the fire (R13): her story plays at
 * night, the time she rolled over, not a time she sank.
 */
const FIRE_TIME_LINE =
  "The sun-and-moon button at the top changes the sky. Real is the night of the fire, and Fun is other times to try. Water makes the river clearer, so you can see under it.";

/**
 * The fire ship's cards (the fire at Pier 88, the Normandie's or a ship in
 * her place): the firefighters' water up high, her lean toward the river,
 * the shallow mud. An accident in plain words; no names, no blame.
 */
function fireHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "normandie";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much water is inside the ship, in tonnes. One tonne is about five full bathtubs.",
          "The firefighters' water landed high up on her top decks. Water up high, lying on one side, makes a ship lean.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down. Tied up at her pier, she stays nearly level from front to back.",
          `The river by the pier is only ${ship.seaDepthM} m deep, so she cannot go far down: she rests on the mud.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "The water pooled high up on her left side, by the river. She leaned more and more, then river water came in low on that side too.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her lights stayed on while the firefighters worked.",
          "When water reached the room that made her electricity, her lights went out.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? "In February 1942 a fire started on the Normandie by accident, while she was tied up at her pier in New York. The firefighters poured water on her to put it out. The water stayed in her, and in the night she rolled over onto her side."
            : `In February 1942 a fire started on the Normandie by accident, at her pier in New York. Here the ${ship.name} is tied up in her place.`,
          ...(own
            ? [
                "On the night of the fire she was painted navy grey: the paint brush has that paint too.",
              ]
            : []),
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the afternoon and night go: ×1 is real time. Her story lasts about twelve hours, so try ×100.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          FIRE_TIME_LINE,
        ],
      };
  }
}

const ADRIFT_TIME_LINE =
  "The sun-and-moon button at the top changes the sky. Real is her five days and nights, and Fun is other times to try. Water makes the sea clearer, so you can see under it.";

/**
 * Adrift (the Carnival Triumph's story, spec R8, R12): a fire in her
 * engine room, no power, days adrift, the tugs and the tow to Mobile.
 * Kind and a little silly; nobody was hurt, and it says so.
 */
function adriftHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "triumph";
  // Her What if "The fire never starts" (R11): no fire, home on time.
  const calm = ship.fireNeverStarts === true;
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          "Nothing opened her hull: the fire was inside, in her engine room. No sea water came in.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "Nothing opened her hull, so she stays level from front to back.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          calm
            ? "With no fire, no water sloshed about in her engine room, so she sails along upright."
            : "Water from a broken fire pipe sloshed to one side of her engine room, and the wind pushed on her. She leaned a little to the right for days.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame, ship) : undefined,
        lines: calm
          ? [
              "No fire, so her engines keep making electricity. Her lights stay on.",
              "Her air conditioning works, and so does every toilet. Phew!",
            ]
          : [
              "The fire stopped the engines that made her electricity. Her main lights went out, and only small emergency lights stayed on.",
              "With no power, her engines, her air conditioning and most of her toilets stopped working. PEE-YEW!",
            ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          calm
            ? own
              ? "What if the fuel pipe had not leaked? Here there is no fire, and the Carnival Triumph sails home to Galveston, Texas, right on time."
              : `What if the Carnival Triumph's fuel pipe had not leaked? Here there is no fire, and the ${ship.name} sails home to Galveston, Texas, in her place.`
            : own
              ? "Early one morning in February 2013, a fire started in the Carnival Triumph's engine room. It was put out and nobody was hurt, but she had no power. She floated for days until tugboats towed her to Mobile, Alabama."
              : `Early one morning in February 2013, a fire started in the Carnival Triumph's engine room and she drifted for days with no power. Here the ${ship.name} is in her place.`,
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          calm
            ? "Play and pause, and choose how fast time goes. The clock runs fast here: a day and a night fit in about half an hour at ×1, so try ×10 or ×30."
            : "Play and pause, and choose how fast the days go. The clock runs fast here: five days and nights fit in about an hour at ×1, so try ×10 or ×30.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          ADRIFT_TIME_LINE,
        ],
      };
  }
}

const CRUSHED_TIME_LINE =
  "The sun-and-moon button at the top changes the sky. Real is her month of days and nights in the ice, and Fun is other times to try. Water makes the sea clearer, so you can see under it.";

/**
 * The ice's cards (the Endurance's month in the pack, spec R1-R6): the
 * squeeze, the leaks and the pumps, the ice holding her up, and the floe
 * letting her go. Everyone survived (R6). Her What if "The ice lets go"
 * (R8): no squeeze, out along a lead into open water.
 */
/**
 * The wind's cards (the Vasa's afternoon, or a ship in it; her R10): her
 * open gunports, the 30 men's test, her four sails of ten, the ship that
 * sank before she left the harbour. Facts from her spec's table ([WP],
 * [VM-ACC]); a ship in her place is told only what the wind does.
 */
function gustHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "vasa";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: own
          ? [
              "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
              "Nothing broke her hull. When the wind leaned her far enough, the sea poured in through her open gunports: the square holes her cannons fired through.",
            ]
          : [
              "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
              "Nothing breaks her hull here: only if the wind leaned her far enough could the sea come in.",
            ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "The wind pushes on her side, so she leans over more than she tips forward.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: own
          ? [
              "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
              "The wind pushes on her tall sails and leans her over. Heavy weight low down stands a ship back up, and she had too little.",
              "Before she sailed, 30 men ran back and forth across her deck to test her. She rocked so much that the test was stopped after only three runs.",
            ]
          : [
              "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
              "With no sails up, the gusts push only on her hull and lean her a little. The Vasa's tall sails caught much more wind.",
            ],
      };
    case "power":
      return own
        ? {
            title: "Power",
            lines: [
              "She had no engines and no electricity: it was 1628. The wind in her sails moved her.",
              "She had ten sails. Only four of them were up that afternoon.",
            ],
          }
        : {
            title: "Power",
            now: frame ? powerText(frame) : undefined,
            lines: ["How much of her lights and machinery still have power."],
          };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? "In 1628 the brand-new Swedish warship Vasa set off from Stockholm on her very first voyage. Two gusts of wind leaned her over, and she sank before she had even left the harbour."
            : `In 1628 the warship Vasa sank in Stockholm harbour when gusts of wind leaned her over. Here the ${ship.name} is in her place.`,
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast time goes: ×1 is real time. The first gust comes half a minute in.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          own
            ? "The camera button picks a view: her poop deck, where her captain stood, the stern, under the water, or the movie camera."
            : "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

/** The kraken's cards. */
function krakenHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  if (topic === "water")
    return {
      title: "Water aboard",
      now: frame ? waterText(frame, ship) : undefined,
      lines: [
        "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
        "If the kraken drags her under, the sea pours in.",
      ],
    };
  if (topic === "bow" || topic === "lean")
    return {
      title: topic === "bow" ? "Bow down" : "Lean",
      now: frame
        ? topic === "bow"
          ? bowDownText(frame)
          : leanText(frame)
        : undefined,
      lines: [
        topic === "bow"
          ? "How far the front of the ship tips down."
          : "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
      ],
    };
  if (topic === "power") return sandbarHelp(topic, frame, ship);
  return {
    title: "How to play",
    lines: [
      KRAKEN_TRUTH,
      krakenShipOf(ship.id)?.words.help ?? "",
      "Nobody gets hurt, and neither does the kraken. If it wins, everybody gets away in the boats.",
      "Drag to look around the ship. Pinch to zoom in and out.",
      "The kraken comes up differently every time.",
    ],
  };
}

/** The sandbar's cards (the Queen Anne's Revenge's evening, or a ship in it). */
function sandbarHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "revenge";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          own
            ? "She was made of wooden planks. When she hit the sand hard, the gaps between them opened and the sea poured in."
            : "When she hits the sand hard, her bottom opens and the sea pours in.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "Her front hit the sandbar first, so the water comes in at the front first.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "A ship floats upright because the water holds her up all around. Sitting on a pile of sand, she can tip over.",
        ],
      };
    case "power":
      return own
        ? {
            title: "Power",
            lines: [
              "She had no engines and no electricity: it was 1718. The wind in her sails moved her.",
            ],
          }
        : {
            title: "Power",
            now: frame ? powerText(frame) : undefined,
            lines: ["How much of her lights and machinery still have power."],
          };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? "In 1718 the pirate Blackbeard's biggest ship, the Queen Anne's Revenge, ran onto a sandbar in North Carolina. Everybody got off."
            : `In 1718 Blackbeard's ship, the Queen Anne's Revenge, ran onto a sandbar in North Carolina. Here the ${ship.name} is in her place.`,
          ...(own
            ? [
                "Fire the cannons with the cannon button, as often as you like! They shoot at the sea and at old barrels, never at people.",
                "Tap Kraken to meet the monster from the old sailors' tales.",
                "Nobody knows for certain what Blackbeard's flag looked like. The skull on this one is our own drawing.",
              ]
            : []),
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast time goes: ×1 is real time.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the deck, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

/** The hot day's cards (the Ice Cream Ship's, or a ship in it). */
function meltHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "icecream";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          "Soggy waffle lets water through, just like a cone you eat too slowly.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "The front fills up faster when the soggy places there are bigger.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "The water inside runs down to the low side, and that makes her lean more.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          own
            ? "How much power is left for her motor and her freezer. She could really use that freezer."
            : "How much of her lights and machinery still have power.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? "The Ice Cream Ship is made of waffle cone. It's a very hot day, and she starts to melt. Nobody gets hurt."
            : `The Ice Cream Ship melted on a very hot day. Here the ${ship.name} is in her place.`,
          ...(own ? ["Fire the sprinkle cannons as often as you like!"] : []),
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast time goes: ×1 is real time.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the deck, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

/** The snag's cards (the Arabia's evening, or a ship in it). */
function snagHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "arabia";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much river water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          "The tree makes a hole right through her, and the river pours in.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "The tree went through her front, so the water comes in at the front first.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "The water inside runs down to the low side, and that makes her lean more.",
        ],
      };
    case "power":
      return own
        ? {
            title: "Power",
            lines: [
              "She had no electricity: it was 1856. Fires boiled water in three big boilers, and the steam turned her paddle wheels.",
            ],
          }
        : {
            title: "Power",
            now: frame ? powerText(frame) : undefined,
            lines: ["How much of her lights and machinery still have power."],
          };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? "In 1856 the steamboat Arabia hit a tree hidden under the Missouri River. Everybody got ashore."
            : `In 1856 the steamboat Arabia hit a tree hidden under the Missouri River. Here the ${ship.name} is in her place.`,
          ...(own
            ? [
                "Then the river moved away, and she was lost under a field of corn. When she's on the bottom, tap Dig her up! to go and find her.",
              ]
            : []),
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast time goes: ×1 is real time.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the deck, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

function crushedHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "endurance";
  const free = ship.iceLetsGo === true;
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          free
            ? "Here the ice never squeezes her, so her planks stay tight and no water comes in."
            : "The ice squeezed her until the gaps between her planks opened. The crew pumped day and night, but the water came in faster.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          free
            ? "No water comes in, so she stays level from front to back."
            : "The ice pushed her back end up and piled onto her front, so her bow sank lower and lower.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          free
            ? "With no squeeze, she floats upright in the open water."
            : "The ice decided her lean: it tipped her far over, set her upright again, then held her as it squeezed.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame, ship) : undefined,
        lines: free
          ? [
              "Her steam engine turns her propeller, and a small engine makes her electricity. Her lights stay on.",
            ]
          : [
              "A small engine made her electricity. After the crew left her, a light shone from her back all night, until the ice cut its wires.",
            ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          free
            ? own
              ? "What if the ice had let the Endurance go? Here a long lane of open water opens, and she steams out of the pack ice."
              : `What if the ice had let the Endurance go? Here the ${ship.name} is in her place, and she steams out of the pack ice.`
            : own
              ? "In 1915 the Endurance was trapped in the pack ice near Antarctica. The ice squeezed her for weeks, and her crew moved onto the ice. A month later the ice let her go, and she sank. Everyone survived."
              : `In 1915 the pack ice near Antarctica trapped and crushed Shackleton's ship, the Endurance. Here the ${ship.name} is in her place. Everyone survived.`,
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          free
            ? "Play and pause, and choose how fast time goes. The clock runs fast here: a day fits in about four minutes at ×1, so try ×10."
            : "Play and pause, and choose how fast the days go. The clock runs fast here: a month fits in about an hour and a half at ×1, so try ×10 or ×30.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          CRUSHED_TIME_LINE,
        ],
      };
  }
}

const BOMB_TIME_LINE =
  "The sun-and-moon button at the top changes the sky. Real is the morning it really happened, and Fun is other times to try. Water makes the harbour clearer, so you can see under it.";

/**
 * The airstrike's cards (the Lexington's day, or a ship in it; her R11):
 * the torpedoes' list and the oil moved across her, the blasts of fuel
 * vapour, her long afternoon, and her own fact cards, each from her
 * spec's Facts: Lady Lex [WP]; begun as battlecruiser CC-1 and finished as
 * a carrier under the Washington Treaty [WP]; her generators lit Tacoma
 * from 17 December 1929 to 16 January 1930 [WP] [NS]; the shoes lined up
 * on her flight deck [DVIDS]; her captain the last to leave [SHR]; Wags
 * saved [DMN] (her How to watch kept short: the carriers that never saw
 * each other are her first caption's [WPcs]). Planes, bombs and
 * torpedoes in the attack; nobody hurt is ever told here (the parent
 * line says it once).
 */
function airstrikeHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "lexington";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          own
            ? "Her sides had a bulge of extra rooms, built to soak up a torpedo's blast. The torpedoes flooded some of them, but the walls inside held."
            : "The torpedoes let the sea into the rooms along her left side.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: own
          ? [
              "How far the front of the ship tips down.",
              "Her long, thin bow was built for speed. She was started in 1921 as a battlecruiser, a big, fast ship with big guns. Then countries agreed to build fewer big warships, so she was finished as an aircraft carrier instead.",
            ]
          : ["How far the front of the ship tips down."],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: own
          ? [
              "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
              "The torpedoes leaned her to the left. Fuel oil was pumped from tanks on her left side to tanks on her right, and she stood up straight again.",
            ]
          : [
              "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
            ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: own
          ? [
              "How much of her lights and machinery still have power.",
              "Her boilers made steam, the steam spun giant generators, and electric motors turned her propellers. After the torpedoes she still steamed fast. The fires stopped her engines that afternoon.",
              "In the winter of 1929 the city of Tacoma ran short of electricity, so she tied up there, and her generators lit up the whole city for a month!",
            ]
          : ["How much of her lights and machinery still have power."],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? 'On 8 May 1942, in the Coral Sea, planes hit the aircraft carrier Lexington, "Lady Lex", with torpedoes and bombs.'
            : `On 8 May 1942 planes hit the aircraft carrier Lexington in the Coral Sea. Here the ${ship.name} is in her place.`,
          ...(own
            ? [
                "When it was time to leave her, everyone lined their shoes up on her flight deck and climbed down ropes into the sea. Her captain left last, and his dog Wags was saved too!",
              ]
            : []),
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Her long afternoon runs faster than the attack: try ×10 or ×30. Drag the timeline, or tap an icon on it, to jump.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

/**
 * The car fire's cards (the Felicity Ace's story, her R1, R5, R10): a fire
 * in her car decks, her crew safe in a lifeboat, days burning and adrift,
 * the salvors' cooling water and tow, and her last rough morning. Kind
 * and honest: nobody was hurt, and nobody knows what started the fire.
 */
function carFireHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "felicity";
  // Her What if "The fire never starts" (R10): no fire, on to port.
  const calm = ship.fireNeverStarts === true;
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          calm
            ? "With no fire, no water came aboard."
            : "Some of the water the tugs sprayed to cool her stayed inside. On her last morning, rough seas got in through her fire-weakened side. How much is our guess: nobody measured it.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: ["How far the front of the ship tips down."],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          calm
            ? "With no fire, she sails along upright."
            : "Her car decks are wide open inside. Water on them runs to the low side and leans her further: that is how she went over.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame, ship) : undefined,
        lines: calm
          ? ["No fire, so her engine keeps running and her lights stay on."]
          : [
              "Once her crew had left, nobody was aboard to run her engine, so her lights went out.",
            ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          calm
            ? `What if the fire had never started? Here the ${ship.name} sails on to Davisville, Rhode Island, with every car.`
            : own
              ? "On 16 February 2022 a fire started in the Felicity Ace's car decks in the middle of the Atlantic. All 22 crew got away in a lifeboat and nobody was hurt. Nobody knows for sure what started it."
              : `In February 2022 a fire started in the car carrier Felicity Ace's car decks. Here the ${ship.name} is in her place.`,
          ...(own && !calm
            ? [
                "The car alarms, the comic words and the Cars toasted counter are our joke: nobody was there to count. The cars were real, and every one was lost. Tap X-ray to see them all parked inside.",
              ]
            : []),
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the days go. Her two weeks fit in about an hour at ×1, so try ×10 or ×30.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

/**
 * The leaky story's cards (the $1 Yacht's, her R1, R6): a worn-out boat
 * that let the lake in, and everybody safe. Why she leaked is our guess
 * and says so; the video is named once, as a plain fact.
 */
function leakyHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "winterhaven";
  const dry = ship.leaksPlugged === true;
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much lake water has come inside, in tonnes. One tonne is about five full bathtubs.",
          dry
            ? "Every leak is plugged, so she stays dry."
            : own
              ? "She weighs about 22 t, so it only takes a few dozen bathtubs to sink her. Where the water got in is our guess, and so is how many minutes she took: nobody has said."
              : "The leaks are as big for her as the little yacht's were for the yacht.",
          ...(own && !dry
            ? [
                "Money lost goes up with the water. When she is gone, so is the whole dollar.",
              ]
            : []),
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          ...(own && !dry
            ? [
                "The real boat went down back end first, so this says 0 while her front points at the sky.",
              ]
            : []),
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          ...(own && !dry
            ? ["The real boat leaned a little to the right as she sank."]
            : []),
          ...(ship.id === "tokio" && isToyStorm(ship)
            ? [
                "Her crew said she tipped 60° one way, then 40° back. The game works her lean out from her shape and a wave that fits, because nobody measured the real one.",
              ]
            : []),
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame, ship) : undefined,
        lines: ["It is a bright morning, so nobody needs the lights."],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          dry
            ? `What if somebody had plugged the leaks? Here the ${ship.name} drives off across the lake.`
            : own
              ? "This boat is from a MrBeast video. In 2023 she was bought for one dollar and put in a lake in an old quarry, and she started to sink right away. Everybody jumped off, and everybody was fine. The counters and jokes are ours."
              : `In 2023 a worn-out yacht bought for one dollar sank in this lake. Here the ${ship.name} is in her place, and the lake has grown to make room.`,
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast it goes: ×1 is real time, and it is all over in a few minutes.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
        ],
      };
  }
}

/**
 * The air raid's cards (the Arizona's morning, spec R9): planes and bombs,
 * her magazine, the shallow harbour. The loss of life is told only in the
 * parent line, never on these cards or in the captions.
 */
function bombHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  const own = ship.id === "arizona";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          "The blast tore her open low down at the front. It was a Sunday morning in harbour, so doors inside her were open, and the water spread from room to room.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          `The harbour is only ${ship.seaDepthM} m deep, about as tall as a four-storey house, so she could not go far: she settled on the bottom.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "Water came in on both sides of her front at once, so she stayed nearly upright as she settled.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her engines were stopped: she was tied up in harbour.",
          "The blast took her power with it, so her pumps could not help.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          own
            ? "On Sunday morning, 7 December 1941, planes attacked the ships at Pearl Harbor in Hawaii. At 8:06\u00a0AM a big bomb set off the Arizona's forward magazine, and she settled on the harbour bottom. Her wreck is a memorial today."
            : `On 7 December 1941 planes attacked the ships at Pearl Harbor. Here the ${ship.name} is tied up in the Arizona's place.`,
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the morning goes: ×1 is real time. Her story lasts half an hour, so try ×10.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          ...(PLACES_BY_SHIP[ship.id].length > 0
            ? [
                `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
              ]
            : ["X-ray shows the water inside."]),
          "The camera button picks a view: the bridge, the stern, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          BOMB_TIME_LINE,
        ],
      };
  }
}

/** The lean card's second line, by the wave the run has. */
const LEAN_WAVE: Record<Exclude<WaveVariant, "lashed">, string> = {
  real: "The wave hit her port side and rolled her all the way over, until she floated upside down. Air caught inside her, like a cup pushed upside down into the bath, kept her up.",
  smaller:
    "A smaller wave hit her port side and leaned her far over, but not all the way. Air and her own weight swung her back upright.",
  ahead:
    "The wave came at her bow, not her side, so it mostly lifted her. It leaned her far less than a wave on her side.",
};

/**
 * The wave ship's cards (the Poseidon's): a giant wave, a roll right over,
 * the air that holds her up and the sea that takes its place. A made-up
 * ship; no people.
 */
function waveHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec,
  variant: WaveVariant = "real"
): Help {
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. The wave smashed windows and doors, and the sea poured in through them.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down. Upside down, she floats level for a long time.",
          `At the end her bow goes down first, and she sinks to the sea floor, ${ship.seaDepthM.toLocaleString("en-US")} m below.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          LEAN_WAVE[variant === "lashed" ? "real" : variant],
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her engines turned generators that made the electricity for everything on board.",
          "When she rolled over, the generators stopped and her main lights went out. Small emergency lights stayed on.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the night goes: ×1 is real time. The wave comes fast, then she floats upside down for most of an hour, so try ×30 after the roll.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}

/**
 * The Queen Mary's giant wave (her story, or a ship in it): a wave's blow
 * heels her far over and she rolls back (physics: no rule). Plain words,
 * no people.
 */
function giantWaveHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec,
  variant: WaveVariant = "real"
): Help {
  // Her own words (her troops, her engines, the 52°) only for her: a ship
  // in her wave is told what the wave does to her.
  const own = ship.id === "mary";
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          own
            ? `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t. The wave hit her hard, but her doors and windows held, so the sea stayed outside.`
            : `${ship.name} weighs about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down. In a gale she pitches up and down on every wave.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          variant === "ahead"
            ? "The wave comes at her bow, not her side, so it lifts her and hardly leans her at all."
            : variant === "smaller"
              ? isToyStorm(ship)
                ? "A much smaller wave slams into her right side and pushes her a little way over to the left."
                : "A wave half as tall slams into her right side and pushes her a little way over to the left."
              : own
                ? "The giant wave slams into her right side and pushes her far over to the left. Her weight, low down in her hull, swings her back upright."
                : "The giant wave slams into her right side and pushes her over to the left. How far depends on her size, her weight and her shape.",
          ...(own
            ? [
                "The game works out her lean from the wave's size and her shape. The troops and crew aboard said she leaned about 52\u00b0 that day.",
              ]
            : []),
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: own
          ? [
              "Her steam turbines turned her four propellers, and turbo-generators made the electricity for her lights.",
              "She was fast: in 1936, and again in 1938, she won the Blue Riband for the fastest crossing of the Atlantic.",
            ]
          : ["How much of her lights and machinery still have power."],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast time goes: ×1 is real time. The wave comes a minute in, so watch it at ×1.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          `X-ray shows the water inside. The pins fly you to ${placeList(ship)}.`,
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}

/** The storm ship's cards (the Fitzgerald's): a laker in a lake storm. */
function stormHelp(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec
): Help {
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much lake water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          `${ship.name} weighed about ${(Math.round(ship.displacementT / 1000) * 1000).toLocaleString("en-US")} t with her cargo of iron ore pellets. Waves washed over her low deck, and water got in through her hatch covers, her broken vents and her tanks.`,
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down. In the storm she pitches up and down on every wave.",
          `The lake here is only ${ship.seaDepthM} m deep, less than her length: if she dives, her bow can hit the bottom while her stern is still at the surface.`,
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "Her captain reported a lean in the afternoon. Water in the tanks along one side makes her lean that way. Experts still argue about how it got in: What if lets you switch each cause off.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "Her steam turbine turned the propeller and made the electricity for her lights.",
          "Her two big pumps worked all afternoon, pumping water out of her tanks.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the storm goes: ×1 is real time, and her storm lasts almost four hours, so try ×100.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          `X-ray shows the water inside, and her cargo of iron ore pellets. The pins fly you to ${placeList(ship)}.`,
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}

/** The words on the card for `topic`, now (`frame` null before a run). */
export function helpFor(
  topic: HelpTopic,
  frame: SimFrame | null,
  ship: ShipSpec = titanic,
  wave?: WaveVariant
): Help {
  if (ship.cause === "wave")
    return storyIdOf(ship) === "mary" || isToyStorm(ship)
      ? giantWaveHelp(topic, frame, ship, wave)
      : waveHelp(topic, frame, ship, wave);
  if (ship.cause === "fire")
    return storyIdOf(ship) === "elizabeth"
      ? harbourFireHelp(topic, frame, ship)
      : fireHelp(topic, frame, ship);
  if (ship.cause === "adrift") return adriftHelp(topic, frame, ship);
  if (ship.cause === "crushed") return crushedHelp(topic, frame, ship);
  if (ship.cause === "gust") return gustHelp(topic, frame, ship);
  if (ship.kraken) return krakenHelp(topic, frame, ship);
  if (ship.cause === "sandbar") return sandbarHelp(topic, frame, ship);
  if (ship.cause === "melt") return meltHelp(topic, frame, ship);
  if (ship.cause === "snag") return snagHelp(topic, frame, ship);
  if (ship.cause === "bomb") return bombHelp(topic, frame, ship);
  if (ship.cause === "airstrike") return airstrikeHelp(topic, frame, ship);
  if (ship.cause === "carfire") return carFireHelp(topic, frame, ship);
  if (ship.cause === "leaky") return leakyHelp(topic, frame, ship);
  if (ship.cause === "storm") return stormHelp(topic, frame, ship);
  if (ship.cause === "torpedo") return torpedoHelp(topic, frame, ship);
  if (ship.cause === "mine") return mineHelp(topic, frame, ship);
  if (ship.cause === "rocks") return rocksHelp(topic, frame, ship);
  if (ship.cause === "collision" && isRiverCrash(ship))
    return riverHelp(topic, frame, ship);
  if (isDoriaStory(ship)) return doriaHelp(topic, frame, ship);
  // The Storstad crash's cards, and ram mode's in the Empress's sea (2.0):
  // each ram sea gets its story's cards (the Hawke sea `collisionHelp`).
  if (
    ship.cause === "collision" &&
    (isShipRammerStory(ship) || ramSeaOf(ship) === "empress")
  )
    return storstadHelp(topic, frame, ship);
  if (ship.cause === "collision") return collisionHelp(topic, frame, ship);
  switch (topic) {
    case "water":
      return {
        title: "Water aboard",
        now: frame ? waterText(frame, ship) : undefined,
        lines: [
          "How much sea water has come inside the ship, in tonnes. One tonne is about five full bathtubs.",
          "Titanic weighed about 49,000 t. The more water comes in, the lower she sits.",
        ],
      };
    case "bow":
      return {
        title: "Bow down",
        now: frame ? bowDownText(frame) : undefined,
        lines: [
          "How far the front of the ship tips down.",
          "The real Titanic broke apart at about 15°.",
        ],
      };
    case "lean":
      return {
        title: "Lean",
        now: frame ? leanText(frame) : undefined,
        lines: [
          "How far the ship leans to one side. Port is the left side looking forward, starboard the right.",
          "Water lies flat inside her, so she leans only a little.",
        ],
      };
    case "power":
      return {
        title: "Power",
        now: frame ? powerText(frame) : undefined,
        lines: [
          "The engineers kept the dynamos running so the lights stayed on almost to the end.",
          "When the water reached them, or the ship broke, the lights went out.",
        ],
      };
    case "controls":
    default:
      return {
        title: "How to watch",
        lines: [
          "Drag to look around the ship. Pinch to zoom in and out. Two fingers move the view. Double-tap the ship to fly close.",
          "Play and pause, and choose how fast the night goes: ×1 is real time.",
          "Drag the timeline, or tap an icon on it, to jump to that moment.",
          "X-ray shows the water inside. The pins fly you to the Bridge, the Grand Staircase, Boiler Room 6 and the Engine Room.",
          "The camera button picks a view: the bridge, the stern, a lifeboat, under the water, or the movie camera.",
          ...walkLines(ship),
          ...liveryLines(ship),
          TIME_LINE,
        ],
      };
  }
}
