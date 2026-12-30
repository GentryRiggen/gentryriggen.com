import { tokio } from "./ships/tokio";
import { BRITANNIC_GANTRY_SETS, britannic } from "./ships/britannic";
import {
  CARPATHIA_BOAT_DECK,
  CARPATHIA_BRIDGE_DECK,
  carpathia,
} from "./ships/carpathia";
import { CONCORDIA_BOATS, concordia } from "./ships/concordia";
import { FITZGERALD_HATCHES, fitzgerald } from "./ships/fitzgerald";
import {
  AQUADOME,
  ICON_SUPERSTRUCTURE,
  WATER_PARK,
  deckZ as iconDeckZ,
} from "./ships/icon";
import { lusitania } from "./ships/lusitania";
import {
  AQUATHEATER,
  CENTRAL_PARK,
  ULTIMATE_ABYSS,
  WONDER_BRIDGE,
  wonderComp,
  wonderDeckZ,
} from "./ships/wonder";
import { EMPRESS_HIT_X, empress } from "./ships/empress";
import { STORSTAD_BH, storstad } from "./ships/storstad";
import { HERITAGE_HIT_X, heritage } from "./ships/heritage";
import { ASPHALT_BH, asphalt } from "./ships/asphalt";
import {
  ARIZONA_MASTS,
  ARIZONA_TURRETS,
  arizona,
  arizonaComp,
} from "./ships/arizona";
import { normandie, normandieComp } from "./ships/normandie";
import {
  BALLROOM,
  BOAT_DECK_Z,
  POSEIDON_BOATS,
  deckZ as poseidonDeckZ,
  poseidon,
  poseidonComp,
} from "./ships/poseidon";
import { titanic } from "./ships/titanic";
import { TRIUMPH_ENGINE_AFT, triumph } from "./ships/triumph";
import {
  ENDURANCE_BH,
  ENDURANCE_DECKS,
  ENDURANCE_ENGINE,
  ENDURANCE_MASTS_X,
  ENDURANCE_TAFFRAIL_X,
  endurance,
} from "./ships/endurance";
import { DORIA_HIT_X, doria } from "./ships/doria";
import { STOCKHOLM_BH, stockholm } from "./ships/stockholm";
import { elizabeth, elizabethComp } from "./ships/elizabeth";
import { mary, maryComp } from "./ships/mary";
import { VASA_HOLD, VASA_STEM_X, VASA_STERN_X, vasa } from "./ships/vasa";
import { ARABIA_CHIMNEY, ARABIA_WHEEL, arabia } from "./ships/arabia";
import { icecream } from "./ships/icecream";
import { REVENGE_HOLD, REVENGE_STERN_X, revenge } from "./ships/revenge";
import { lexington, lexingtonComp } from "./ships/lexington";
import {
  FELICITY_CAR_DECKS,
  FELICITY_TANK_TOP_Z,
  felicity,
} from "./ships/felicity";
import {
  WINTERHAVEN_STERN_X,
  WINTERHAVEN_SUPERSTRUCTURE,
  WINTERHAVEN_WINDOWS,
  winterhaven,
  winterhavenHB,
} from "./ships/winterhaven";
import type { ShipId, ShipSpec } from "./ships/types";

/**
 * The places a player can fly to. Positions are ship-frame metres (x
 * forward from midships, y to port, z up from the keel) from the general
 * arrangement plans as the ship data lays them out: the bridge's wheelhouse
 * on the boat deck 190 ft from the bow, the forward Grand Staircase under
 * its glass dome between funnels 1 and 2, boiler room 6 between bulkheads E
 * and F (the forward boiler room, where the iceberg opened the side), and
 * the reciprocating engine room between bulkheads K and L.
 */

/** The Titanic's places (the 1.0 list). */
export const PLACE_IDS = [
  "bridge",
  "grand-staircase",
  "boiler-room-6",
  "engine-room",
] as const;
export type TitanicPlaceId = (typeof PLACE_IDS)[number];

/** The Lusitania's places. */
export const LUSITANIA_PLACE_IDS = [
  "bridge",
  "dining-saloon",
  "boiler-room-1",
  "starboard-bunker",
  "turbine-room",
] as const;

/** The Edmund Fitzgerald's places. */
export const FITZGERALD_PLACE_IDS = [
  "pilothouse",
  "bell",
  "cargo-hold-1",
  "ballast-tank",
  "engine-room",
  "hatch-crane",
] as const;

/** The Carpathia's places. */
export const CARPATHIA_PLACE_IDS = [
  "bridge",
  "boiler-room",
  "engine-room",
  "hold-5",
  "dining-saloon",
  "wireless-room",
] as const;

/** The Britannic's places. */
export const BRITANNIC_PLACE_IDS = [
  "bridge",
  "hold-2",
  "boiler-room-6",
  "portholes",
  "gantry-davit",
  "turbine-room",
] as const;

/** The Costa Concordia's places. */
export const CONCORDIA_PLACE_IDS = [
  "bridge",
  "the-rock",
  "motor-room",
  "generator-room",
  "lifeboat",
  "funnel",
  "pool",
] as const;

/** The Poseidon's places (a made-up ship). */
export const POSEIDON_PLACE_IDS = [
  "bridge",
  "ballroom",
  "lobby",
  "engine-room",
  "funnel",
  "propeller",
  "lifeboat",
] as const;

/** The Icon of the Seas's places (a real ship sailing today), and her
 *  sister the Legend of the Seas's (the same ship in steel). */
export const ICON_PLACE_IDS = [
  "aquadome",
  "bridge",
  "pool-deck",
  "water-park",
] as const;

/** The Wonder of the Seas's places (a real ship sailing today). */
export const WONDER_PLACE_IDS = [
  "central-park",
  "aquatheater",
  "ultimate-abyss",
  "bridge",
  "engine-room",
] as const;

/** The Normandie's places. */
export const NORMANDIE_PLACE_IDS = [
  "bridge",
  "grand-salon",
  "dining-room",
  "motor-room",
  "funnel",
] as const;

/** The Arizona's places. */
export const ARIZONA_PLACE_IDS = [
  "bridge",
  "turret",
  "foremast",
  "engine-room",
  "funnel",
] as const;

/** The Empress of Ireland's places. */
export const EMPRESS_PLACE_IDS = [
  "bridge",
  "boiler-room",
  "starboard-bunker",
  "engine-room",
  "funnel",
  "lifeboat",
  "propeller",
] as const;

/** The Storstad's places. */
export const STORSTAD_PLACE_IDS = [
  "bridge",
  "bow",
  "hold-2",
  "engine-room",
  "funnel",
] as const;

/** The Carnival Triumph's places. */
export const TRIUMPH_PLACE_IDS = [
  "bridge",
  "engine-room",
  "lido-deck",
  "poop-deck",
] as const;

/** The American Heritage's places. */
export const HERITAGE_PLACE_IDS = [
  "pilothouse",
  "hole",
  "balcony",
  "putting-green",
  "stacks",
  "engine-room",
  "paddlewheel",
] as const;

/** The Atlantic Asphalt's places. */
export const ASPHALT_PLACE_IDS = [
  "bridge",
  "bow",
  "cargo-tanks",
  "engine-room",
  "steering-room",
  "funnel",
  "lifeboat",
] as const;

/** The Endurance's places, bow to stern up top, then inside her. */
export const ENDURANCE_PLACE_IDS = [
  "forecastle",
  "crows-nest",
  "wheel",
  "stern-star",
  "ritz",
  "engine-room",
] as const;

/** The Andrea Doria's places, bow to stern up top, then inside her. */
export const DORIA_PLACE_IDS = [
  "bridge",
  "lifeboat",
  "funnel",
  "pools",
  "fuel-tanks",
  "generator-room",
  "engine-room",
] as const;

/** The Stockholm's places. */
export const STOCKHOLM_PLACE_IDS = [
  "bridge",
  "bow",
  "engine-room",
  "funnel",
] as const;

/** The Queen Elizabeth's places. */
export const ELIZABETH_PLACE_IDS = [
  "bridge",
  "main-lounge",
  "engine-room",
  "funnel",
] as const;

/** The Queen Mary's places. */
export const MARY_PLACE_IDS = [
  "bridge",
  "promenade",
  "engine-room",
  "funnel",
] as const;

/** The Vasa's places. */
export const VASA_PLACE_IDS = [
  "lion",
  "lower-gun-deck",
  "hold",
  "carved-stern",
] as const;

/** The USS Lexington's places. */
export const LEXINGTON_PLACE_IDS = [
  "flight-deck",
  "island",
  "hangar",
  "boiler-room",
  "funnel",
] as const;

/** The Felicity Ace's places. */
export const TOKIO_PLACE_IDS = [
  "bridge",
  "containers",
  "engine-room",
  "funnel",
] as const;

export const FELICITY_PLACE_IDS = [
  "bridge",
  "car-decks",
  "engine-room",
  "funnel",
] as const;

/** The $1 Yacht's places, top to bottom. */
export const WINTERHAVEN_PLACE_IDS = [
  "flybridge",
  "long-windows",
  "her-name",
] as const;

/** The Queen Anne's Revenge's places. */
export const REVENGE_PLACE_IDS = [
  "black-flag",
  "gun-deck",
  "hold",
  "great-cabin",
] as const;

/** The Arabia's places. */
export const ICECREAM_PLACE_IDS = [
  "cherry",
  "shake",
  "scoop-room",
  "freezer",
] as const;
export const ARABIA_PLACE_IDS = [
  "pilothouse",
  "paddlewheel",
  "boilers",
  "hold",
  "long-cabin",
] as const;

/** Any ship's place (looked up with the ship: several have a bridge). */
export type PlaceId =
  | (typeof TOKIO_PLACE_IDS)[number]
  | TitanicPlaceId
  | (typeof LUSITANIA_PLACE_IDS)[number]
  | (typeof FITZGERALD_PLACE_IDS)[number]
  | (typeof CARPATHIA_PLACE_IDS)[number]
  | (typeof BRITANNIC_PLACE_IDS)[number]
  | (typeof CONCORDIA_PLACE_IDS)[number]
  | (typeof POSEIDON_PLACE_IDS)[number]
  | (typeof ICON_PLACE_IDS)[number]
  | (typeof WONDER_PLACE_IDS)[number]
  | (typeof NORMANDIE_PLACE_IDS)[number]
  | (typeof ARIZONA_PLACE_IDS)[number]
  | (typeof EMPRESS_PLACE_IDS)[number]
  | (typeof STORSTAD_PLACE_IDS)[number]
  | (typeof HERITAGE_PLACE_IDS)[number]
  | (typeof ASPHALT_PLACE_IDS)[number]
  | (typeof TRIUMPH_PLACE_IDS)[number]
  | (typeof ENDURANCE_PLACE_IDS)[number]
  | (typeof DORIA_PLACE_IDS)[number]
  | (typeof STOCKHOLM_PLACE_IDS)[number]
  | (typeof ELIZABETH_PLACE_IDS)[number]
  | (typeof MARY_PLACE_IDS)[number]
  | (typeof VASA_PLACE_IDS)[number]
  | (typeof LEXINGTON_PLACE_IDS)[number]
  | (typeof FELICITY_PLACE_IDS)[number]
  | (typeof WINTERHAVEN_PLACE_IDS)[number]
  | (typeof REVENGE_PLACE_IDS)[number]
  | (typeof ARABIA_PLACE_IDS)[number]
  | (typeof ICECREAM_PLACE_IDS)[number];

export interface Place {
  id: PlaceId;
  label: string;
  /** A short kid-friendly fact. */
  fact: string;
  /** Where the pin sits and the camera looks (ship frame, m). */
  at: readonly [x: number, y: number, z: number];
  /** The floor the water depth is measured from (ship-frame z, m). */
  floorZ: number;
  /** The watertight compartment it is in, or null for open decks. */
  compartmentId: string | null;
  /**
   * The superstructure box it is in (`superstructure[i].id`, the
   * Poseidon's), whose water (`SimFrame.boxWater`) "Water here" reads.
   * Missing: none (open decks, or a compartment).
   */
  boxId?: string;
  /** Inside the hull: flying there turns X-ray on. */
  interior: boolean;
  /** Camera offset from `at` (ship frame, m) when flying there. */
  view: readonly [dx: number, dy: number, dz: number];
}

const DECK = Object.fromEntries(titanic.decks.map((d) => [d.name, d.z]));
/**
 * A deck's height at x: its midships height plus the sheer there. The sheer
 * is measured from the ship's reference deck (`sheerRefDeck`; default the C
 * deck, the top of the hull, as the models do, else `Upper`).
 */
export function deckZAt(
  deck: string,
  x: number,
  spec: Pick<ShipSpec, "decks" | "sheerZ" | "sheerRefDeck"> = titanic
): number {
  const z = (name: string) => spec.decks.find((d) => d.name === name)?.z ?? 0;
  // The Carpathia has no C deck: her upper deck is the top of the hull.
  const ref =
    spec.sheerRefDeck ??
    (spec.decks.some((d) => d.name === "C") ? "C" : "Upper");
  const top = z(ref);
  return z(deck) + (spec.sheerZ(x) - top);
}

const BRIDGE_X = 68.6;
const STAIR_X = 37.4;
const BR6_X = 62.5;
const ENGINE_X = -38;

export const PLACES: Record<TitanicPlaceId, Place> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "The ship was steered from the wheelhouse here. When the iceberg was seen, the officer on watch turned the wheel hard and rang the engines to stop, but she was too big and too fast to miss it.",
    at: [BRIDGE_X, 0, deckZAt("Boat", BRIDGE_X) + 1.6],
    floorZ: deckZAt("Boat", BRIDGE_X),
    compartmentId: null,
    interior: true,
    view: [-14, -10, 6],
  },
  "grand-staircase": {
    id: "grand-staircase",
    label: "Grand Staircase",
    fact: "Oak stairs went down seven decks under a glass dome that let daylight in. It was the most famous room on the ship.",
    at: [STAIR_X, 0, deckZAt("B", STAIR_X)],
    floorZ: deckZAt("E", STAIR_X),
    compartmentId: "br5",
    interior: true,
    view: [20, -30, 12],
  },
  "boiler-room-6": {
    id: "boiler-room-6",
    label: "Boiler Room 6",
    fact: "Four giant boilers, each taller than a grown-up standing on a grown-up, burned coal in 24 fires. The iceberg opened the side here and the sea came in within minutes.",
    at: [BR6_X, 0, 5],
    floorZ: DECK["Tank top"],
    compartmentId: "br6",
    interior: true,
    // From above and aft, inside the ghost hull, looking down on the boilers.
    view: [-15, -9, 17],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Two engines as tall as a four-storey house turned the outside propellers. Their used steam then spun a turbine that turned the middle one.",
    at: [ENGINE_X, 0, 8],
    floorZ: DECK["Tank top"],
    compartmentId: "engine",
    interior: true,
    view: [-16, -24, 10],
  },
};

/**
 * The Lusitania's places, from her general arrangement as her data lays it
 * out: the wheelhouse on the navigating bridge, on the roof of the boat
 * deck's house about 4 m abaft its front; the first class dining saloon on
 * the Upper (D) deck, two decks high under its dome, amidships forward;
 * No. 1 boiler room between bulkheads D and E (the forward one, where the
 * torpedo hit); the starboard side bunker of No. 2 boiler room (the second
 * explosion opened it); and the turbine room between bulkheads H and J.
 */
const L_BRIDGE_X = 68.4;
/** The navigating bridge: the boat deck house's roof (2.6 m up). */
const L_BRIDGE_FLOOR = deckZAt("Boat", L_BRIDGE_X, lusitania) + 2.6;
const L_SALOON_X = 22;
const L_BR1_X = 46;
const L_BUNKER_X = 24;
const L_TURBINE_X = -47;
const L_TANK_TOP =
  lusitania.decks.find((d) => d.name === "Tank top")?.z ?? 1.52;

export const LUSITANIA_PLACES: Record<
  (typeof LUSITANIA_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "The ship was steered from the wheelhouse here, high above the sea. The torpedo hit her side down below, just behind it.",
    at: [L_BRIDGE_X, 0, L_BRIDGE_FLOOR + 1.6],
    floorZ: L_BRIDGE_FLOOR,
    compartmentId: null,
    interior: true,
    view: [-14, -10, 6],
  },
  "dining-saloon": {
    id: "dining-saloon",
    label: "Dining Saloon",
    fact: "First class passengers ate here, in a white and gold room two decks high under a painted dome.",
    at: [L_SALOON_X, 0, deckZAt("D", L_SALOON_X, lusitania) + 2],
    floorZ: deckZAt("D", L_SALOON_X, lusitania),
    compartmentId: null,
    interior: true,
    view: [-16, -22, 10],
  },
  "boiler-room-1": {
    id: "boiler-room-1",
    label: "Boiler Room 1",
    fact: "The front boiler room. She had 25 boilers in four boiler rooms, with 192 fires to stoke. The torpedo hit the side here.",
    at: [L_BR1_X, 0, 5],
    floorZ: L_TANK_TOP,
    compartmentId: "br1",
    interior: true,
    view: [-14, -9, 15],
  },
  "starboard-bunker": {
    id: "starboard-bunker",
    label: "Coal Bunker",
    fact: "Long coal stores ran down both sides of the boiler rooms. When the sea filled the ones on this side, their weight made her lean over fast.",
    at: [L_BUNKER_X, -11.4, 6],
    floorZ: 2,
    compartmentId: "br2-stbd",
    interior: true,
    view: [-14, -14, 9],
  },
  "turbine-room": {
    id: "turbine-room",
    label: "Turbine Room",
    fact: "Giant steam turbines spun her four propellers. They made her one of the fastest ships in the world.",
    at: [L_TURBINE_X, 0, 6],
    floorZ: L_TANK_TOP,
    compartmentId: "turbine",
    interior: true,
    view: [-16, -20, 10],
  },
};

/**
 * The Edmund Fitzgerald's places, from her data (and the model's houses):
 * the pilothouse on the texas deck forward, her bell on its roof, No. 1
 * cargo hold with its taconite, the No. 1 starboard ballast tanks where
 * her vents broke, the engine room aft and the hatch crane on its rails at
 * No. 21 hatch. A deck's height at x is its height amidships plus her
 * sheer there (measured from the spar deck, the top of her hull).
 */
function fitzDeckZ(deck: string, x: number): number {
  const z = (name: string) =>
    fitzgerald.decks.find((d) => d.name === name)?.z ?? 0;
  return z(deck) + fitzgerald.sheerZ(x) - z("Spar");
}
const hatchAt = (n: number) => FITZGERALD_HATCHES[n - 1].x;
/** The pilothouse (the model's, set back on the texas deck). */
const F_PILOT_X = 99;
const F_PILOT_FLOOR = fitzDeckZ("Pilothouse", F_PILOT_X);
/** Its roof: one tier (2.6 m) over the texas deck's step (the model). */
const F_PILOT_ROOF = fitzDeckZ("Texas", F_PILOT_X) + 0.7 + 2.6;
/** The tank top over her double bottom: flat, not following the sheer. */
const F_TANK_TOP =
  fitzgerald.decks.find((d) => d.name === "Tank top")?.z ?? 1.52;
/** Over the No. 1 starboard tanks, between her two broken vents. */
const F_TANK_X = Math.round(((hatchAt(3) + hatchAt(5)) / 2 - 3.6) * 10) / 10;
/** Midway between the tanks' inner wall (7.43 m out) and her side. */
const F_TANK_Y = -9.4;
const F_ENGINE_X = -86;
const F_CRANE_X = hatchAt(21);

export const FITZGERALD_PLACES: Record<
  (typeof FITZGERALD_PLACE_IDS)[number],
  Place
> = {
  pilothouse: {
    id: "pilothouse",
    label: "Pilothouse",
    fact: "She was steered from here, high up at her front. From its windows you could see all 21 of her hatches in a row along her long deck.",
    at: [F_PILOT_X, 0, F_PILOT_FLOOR + 1.6],
    floorZ: F_PILOT_FLOOR,
    compartmentId: null,
    interior: true,
    view: [-14, -10, 6],
  },
  bell: {
    id: "bell",
    label: "Ship's Bell",
    fact: "Her bronze bell stood on the pilothouse roof. Divers brought it up from the wreck in 1995, and it is kept at the Great Lakes Shipwreck Museum at Whitefish Point.",
    at: [F_PILOT_X + 1, 0, F_PILOT_ROOF + 0.6],
    floorZ: F_PILOT_ROOF,
    compartmentId: null,
    interior: false,
    view: [-8, -7, 4],
  },
  "cargo-hold-1": {
    id: "cargo-hold-1",
    label: "Cargo Hold 1",
    fact: "Her holds carried taconite: small, hard pellets of iron ore, over 26,000 tons of them, on their way to be made into steel. In the X-ray they are the dark layer.",
    // Forward in the hold, clear of the ballast tank's pin beside it.
    at: [76, 0, 6],
    floorZ: F_TANK_TOP,
    compartmentId: "hold1",
    interior: true,
    view: [-18, -24, 12],
  },
  "ballast-tank": {
    id: "ballast-tank",
    label: "Ballast Tank",
    fact: "Tanks ran along both sides of her holds. Filled with water, they kept her steady when she had no cargo. Here, water got in and made her lean. Experts still argue how: through her broken vents, or after a scrape on a shoal.",
    at: [F_TANK_X, F_TANK_Y, 6],
    floorZ: 0.3,
    compartmentId: "tank1-s",
    interior: true,
    view: [-14, -14, 9],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "A steam turbine as strong as 7,500 horses turned her one big propeller and drove her along at about 13 miles an hour.",
    at: [F_ENGINE_X, 0, 6],
    floorZ: F_TANK_TOP,
    compartmentId: "engine",
    interior: true,
    view: [-16, -20, 10],
  },
  "hatch-crane": {
    id: "hatch-crane",
    label: "Hatch Crane",
    fact: "This crane rolled on rails along her deck. It lifted the heavy steel hatch covers off for loading, and put them back on before she sailed.",
    at: [F_CRANE_X, 0, fitzDeckZ("Spar", F_CRANE_X) + 5.6],
    floorZ: fitzDeckZ("Spar", F_CRANE_X),
    compartmentId: null,
    interior: false,
    view: [16, -22, 8],
  },
};

/**
 * The Carpathia's places, from her data and the model's houses: the
 * wheelhouse on the navigating bridge (the bridge house's roof, one tier
 * over the boat deck at its front); the boiler room between bulkheads D and
 * E, toward its forward end where the first torpedo struck (at D, her port
 * side); the engine room between E and F (the second torpedo); No. 5 hold
 * under the after well, at No. 5 hatch (the U-boat's third); the dining
 * saloon in the bridge deck house forward of the bridge, on the upper deck
 * (its place is ours: her plans are not online); and the wireless room at
 * the after end of the boat deck's long deckhouse, where the model's
 * aerial lead comes down. A deck's height at x is its height amidships
 * plus her sheer there (measured from the upper deck, the top of her hull).
 * Boats 1 and 2 sit on the forward deckhouse's roof (x 30), clear of all.
 */
function carpDeckZ(deck: string, x: number): number {
  const z = (name: string) =>
    carpathia.decks.find((d) => d.name === name)?.z ?? 0;
  return z(deck) + carpathia.sheerZ(x) - z("Upper");
}
const carpComp = (id: string) => {
  const c = carpathia.compartments.find((k) => k.id === id);
  if (!c) throw new Error(`Carpathia has no ${id}`);
  return c;
};
/** The wheelhouse (the model's: 1.0–3.6 m abaft the boat deck's front). */
const C_BRIDGE_X = CARPATHIA_BOAT_DECK.toX - 2.3;
const C_BRIDGE_FLOOR = carpDeckZ("Boat", C_BRIDGE_X) + 2.6;
/** The first torpedo struck at the boiler room's forward bulkhead. */
const C_BOILER_X = carpComp("boiler").toX - 4;
const C_ENGINE_X = (carpComp("engine").fromX + carpComp("engine").toX) / 2;
/** No. 5 hatch, where the U-boat's third torpedo struck. */
const C_HOLD5_X = carpathia.torpedo?.hitX?.hold5 ?? -57;
/** Forward in the bridge deck house, clear of the bridge and boilers. */
const C_SALOON_X = Math.round((CARPATHIA_BRIDGE_DECK.toX + 2) / 2);
/** The long deckhouse's after end on the boat deck (the aerial's lead). */
const C_WIRELESS_X = -25.5;
const C_TANK_TOP =
  carpathia.decks.find((d) => d.name === "Tank top")?.z ?? 1.52;

export const CARPATHIA_PLACES: Record<
  (typeof CARPATHIA_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "She was steered from the wheelhouse here. When the first torpedo's trail was seen, the wheel was put hard over to turn her away, but it was too late.",
    at: [C_BRIDGE_X, 0, C_BRIDGE_FLOOR + 1.6],
    floorZ: C_BRIDGE_FLOOR,
    compartmentId: null,
    interior: true,
    view: [-14, 10, 6],
  },
  "boiler-room": {
    id: "boiler-room",
    label: "Boiler Room",
    fact: "Seven big boilers burned coal here to make the steam for her engines. The first torpedo hit her port side here, at 9:15 AM, beside a coal bunker.",
    at: [C_BOILER_X, 0, 5],
    floorZ: C_TANK_TOP,
    compartmentId: "boiler",
    interior: true,
    view: [-14, 9, 15],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Two engines, each with four cylinders, turned her two propellers. The second torpedo hit here seconds after the first, and her engines stopped.",
    at: [C_ENGINE_X, 0, 6],
    floorZ: C_TANK_TOP,
    compartmentId: "engine",
    interior: true,
    view: [-16, 20, 10],
  },
  "hold-5": {
    id: "hold-5",
    label: "Hold 5",
    fact: "A cargo hold, almost empty on this trip. At 10:50 AM the U-boat came back, and its last torpedo hit her here.",
    at: [C_HOLD5_X, 0, 6],
    floorZ: C_TANK_TOP,
    compartmentId: "hold5",
    interior: true,
    view: [-16, 20, 10],
  },
  "dining-saloon": {
    id: "dining-saloon",
    label: "Dining Saloon",
    fact: "Meals were served here at long tables, in a room under the bridge deck in the middle of the ship.",
    at: [C_SALOON_X, 0, carpDeckZ("Upper", C_SALOON_X) + 1.4],
    floorZ: carpDeckZ("Upper", C_SALOON_X),
    compartmentId: null,
    interior: true,
    view: [-16, 18, 8],
  },
  "wireless-room": {
    id: "wireless-room",
    label: "Wireless Room",
    fact: "In 1912 her wireless operator heard the Titanic's call for help here.",
    at: [C_WIRELESS_X, 0, carpDeckZ("Boat", C_WIRELESS_X) + 1.4],
    floorZ: carpDeckZ("Boat", C_WIRELESS_X),
    compartmentId: null,
    interior: true,
    view: [-10, 10, 5],
  },
};

/**
 * The Britannic's places, from her data (the Titanic's frames and decks,
 * her own beam, compartments and davits): the wheelhouse where her
 * sister's stood, 190 ft from the bow; hold 2, beside the hold 2/3
 * bulkhead where the mine went off against her starboard side [WP];
 * boiler room 6 (the firemen's tunnel flooded it); her open portholes on
 * E deck forward, over hold 1 by her starboard side, where the row sits
 * (R8); the gantry davit set by the officers' quarters, starboard forward
 * (R5); and the turbine room between bulkheads L and M, its turbine
 * turning her middle propeller.
 */
const B_BRIDGE_X = 68.6;
const B_TANK_TOP = britannic.decks.find((d) => d.name === "Tank top")?.z ?? 1.6;
const bComp = (id: string) =>
  britannic.compartments.find((c) => c.id === id) as {
    fromX: number;
    toX: number;
  };
const bMid = (id: string) => (bComp(id).fromX + bComp(id).toX) / 2;
/** In hold 2, just forward of the hold 2/3 bulkhead the mine tore. */
const B_HOLD2_X = Math.round((bComp("hold2").fromX + 3) * 10) / 10;
const B_BR6_X = Math.round(bMid("br6") * 10) / 10;
const B_TURBINE_X = Math.round(bMid("turbine") * 10) / 10;
/** Over hold 1, on her open E-deck row, 2 m inside her starboard side. */
const B_PORTHOLE_X = Math.round(bMid("hold1") * 10) / 10;
const B_PORTHOLE_FLOOR = deckZAt("E", B_PORTHOLE_X, britannic);
const B_PORTHOLE_Z = B_PORTHOLE_FLOOR + 1;
const B_PORTHOLE_Y = -6;
const B_GANTRY = BRITANNIC_GANTRY_SETS[0];
const B_GANTRY_DECK = deckZAt("Boat", B_GANTRY.x, britannic);

export const BRITANNIC_PLACES: Record<
  (typeof BRITANNIC_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "She was steered from the wheelhouse here. When the mine broke her steering, her captain steered her with her engines instead, turning her toward the island of Kea.",
    at: [B_BRIDGE_X, 0, deckZAt("Boat", B_BRIDGE_X, britannic) + 1.6],
    floorZ: deckZAt("Boat", B_BRIDGE_X, britannic),
    compartmentId: null,
    interior: true,
    view: [-14, -10, 6],
  },
  "hold-2": {
    id: "hold-2",
    label: "Hold 2",
    fact: "The mine went off against her starboard side here, by the wall between holds 2 and 3. The sea poured into both holds, and on through a tunnel into the boiler rooms behind them.",
    at: [B_HOLD2_X, -5, 6],
    floorZ: B_TANK_TOP,
    compartmentId: "hold2",
    interior: true,
    view: [-16, -18, 12],
  },
  "boiler-room-6": {
    id: "boiler-room-6",
    label: "Boiler Room 6",
    fact: "Her front boiler room. The mine broke the tunnel that joined it to the holds, and the sea came in. A watertight door behind it did not close all the way, so the next boiler room filled too.",
    at: [B_BR6_X, 0, 5],
    floorZ: B_TANK_TOP,
    compartmentId: "br6",
    interior: true,
    view: [-15, -9, 17],
  },
  portholes: {
    id: "portholes",
    label: "Open Portholes",
    fact: "Rows of round windows on E deck near her front were open to let fresh air into the rooms inside. When her front sank low enough, the sea came in through them.",
    at: [B_PORTHOLE_X, B_PORTHOLE_Y, B_PORTHOLE_Z],
    floorZ: B_PORTHOLE_FLOOR,
    compartmentId: "hold1",
    interior: true,
    view: [-12, -26, 4],
  },
  "gantry-davit": {
    id: "gantry-davit",
    label: "Gantry Davit",
    fact: "Giant crane-like arms that could lift six lifeboats each, from either side of the ship. She was built after the Titanic with boats for everyone aboard.",
    at: [B_GANTRY.x, -11, B_GANTRY_DECK + 5],
    floorZ: B_GANTRY_DECK,
    compartmentId: null,
    interior: false,
    view: [-14, -22, 8],
  },
  "turbine-room": {
    id: "turbine-room",
    label: "Turbine Room",
    fact: "Steam from her two big engines came here next and spun a giant turbine, the largest of its time. Together they drove her through the sea at about 24 miles an hour.",
    at: [B_TURBINE_X, 0, 6],
    floorZ: B_TANK_TOP,
    compartmentId: "turbine",
    interior: true,
    view: [-16, -20, 10],
  },
};

/**
 * The Costa Concordia's places, from her data and her model: her bridge on
 * deck 8 behind its band of windows, the rock stuck in her port side at
 * frame 52 [MIT], the electric motor room (WTC 5) and the back generator
 * room (WTC 6) the sea reached first, a starboard lifeboat on deck 4, her
 * yellow funnel with the blue "C", and the pool under its glass roof on
 * deck 12.
 */
const cComp = (id: string) =>
  concordia.compartments.find((c) => c.id === id) as {
    id: string;
    fromX: number;
    toX: number;
  };
const cMid = (id: string) =>
  Math.round(((cComp(id).fromX + cComp(id).toX) / 2) * 10) / 10;
/** The deepest deck inside her: where the engine spaces' floor is. */
const CC_TANK_TOP = 1.6;
const CC_BRIDGE_X = 118;
const C_ROCK_X = concordia.heel?.rock?.x ?? -86;
const C_ROCK_COMP =
  concordia.compartments.find((c) => c.fromX <= C_ROCK_X && C_ROCK_X < c.toX)
    ?.id ?? "wtc4";
const C_BOAT = CONCORDIA_BOATS[6];
const C_FUNNEL = concordia.funnels[0];

export const CONCORDIA_PLACES: Record<
  (typeof CONCORDIA_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "A long room of big windows high at her front, where she was steered from. When the lights went out, her engines and her rudder stopped working.",
    at: [CC_BRIDGE_X, 0, deckZAt("8", CC_BRIDGE_X, concordia) + 1.6],
    floorZ: deckZAt("8", CC_BRIDGE_X, concordia),
    compartmentId: null,
    interior: true,
    view: [-16, -14, 8],
  },
  "the-rock": {
    id: "the-rock",
    label: "The Rock",
    fact: "A pointed rock from the reef called Le Scole. It tore a long gash in her left side, about 53 metres long, and a piece of it stayed stuck in her hull.",
    at: [C_ROCK_X, 13, 4],
    floorZ: CC_TANK_TOP,
    compartmentId: C_ROCK_COMP,
    interior: true,
    view: [-6, 30, 8],
  },
  "motor-room": {
    id: "motor-room",
    label: "Electric Motor Room",
    fact: "Giant electric motors here turned her propellers. The rock opened her side next to this room, and the sea filled it in a few minutes.",
    at: [cMid("wtc5"), 0, 5],
    floorZ: CC_TANK_TOP,
    compartmentId: "wtc5",
    interior: true,
    view: [-14, 20, 10],
  },
  "generator-room": {
    id: "generator-room",
    label: "Generator Room",
    fact: "Big engines here made the electricity for the whole ship. When the sea reached them, her main lights went out, and small emergency lights came on.",
    at: [cMid("wtc6"), 0, 5],
    floorZ: CC_TANK_TOP,
    compartmentId: "wtc6",
    interior: true,
    view: [-14, 20, 10],
  },
  lifeboat: {
    id: "lifeboat",
    label: "Lifeboat",
    fact: "She carried 26 big lifeboats, each with room for 150. They hung high on her sides, and were lowered down to the water one by one.",
    at: [C_BOAT.x, -14.4, deckZAt("4", C_BOAT.x, concordia) + 1.4],
    floorZ: deckZAt("4", C_BOAT.x, concordia),
    compartmentId: null,
    interior: false,
    view: [-12, -26, 7],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "Her one big yellow funnel, with a blue letter C for Costa, the company that owned her. It stood far back, over her engines.",
    at: [C_FUNNEL.x, 0, C_FUNNEL.baseZ + 2],
    floorZ: C_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-14, -26, 6],
  },
  pool: {
    id: "pool",
    label: "Pool",
    fact: "A swimming pool high on her top decks, under a glass roof that could slide open. The deck outside it looked all the way along the ship.",
    at: [16, 0, deckZAt("12", 16, concordia) + 1.4],
    floorZ: deckZAt("12", 16, concordia),
    compartmentId: null,
    interior: true,
    view: [-16, -16, 8],
  },
};

/**
 * The Poseidon's places, from her data and her model: the bridge forward on
 * deck 9, the ballroom under its glass dome, the lobby (the atrium on deck
 * 5), the middle generator room (WTC 6), her tall funnel, a propeller on
 * its open shaft and a starboard lifeboat in the recess on deck 4. All ours
 * (a made-up ship).
 */
const P_BOAT = POSEIDON_BOATS[6];
const P_FUNNEL = poseidon.funnels[0];
const P_ENGINE = poseidonComp("wtc6");
const P_BALLROOM_X =
  Math.round(((BALLROOM.fromX + BALLROOM.toX) / 2) * 10) / 10;
const P_BRIDGE_X = 104;
const P_LOBBY_X = 20;

export const POSEIDON_PLACES: Record<
  (typeof POSEIDON_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "A wide room of windows at her front. The windows were smashed, and the sea got in.",
    at: [P_BRIDGE_X, 0, poseidonDeckZ(9) + 1.6],
    floorZ: poseidonDeckZ(9),
    compartmentId: null,
    boxId: "fwd-upper",
    interior: true,
    view: [-16, -14, 8],
  },
  ballroom: {
    id: "ballroom",
    label: "Ballroom",
    fact: "A round room high on the ship, under a glass dome. When the ship rolled over, the dome was under the water.",
    at: [P_BALLROOM_X, 0, BALLROOM.baseZ + 1.6],
    floorZ: BALLROOM.baseZ,
    compartmentId: null,
    boxId: "ballroom",
    interior: true,
    view: [-20, -20, 10],
  },
  lobby: {
    id: "lobby",
    label: "Lobby",
    fact: "A tall room with glass doors on her side. A giant wave smashed them and filled the room with water.",
    at: [P_LOBBY_X, 0, poseidonDeckZ(5) + 1.6],
    floorZ: poseidonDeckZ(5),
    compartmentId: null,
    boxId: "mid-lower",
    interior: true,
    view: [-14, 20, 8],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Big engines here made the electricity for the whole ship. When she rolled over, the lights went out and little emergency lights came on.",
    at: [Math.round(((P_ENGINE.fromX + P_ENGINE.toX) / 2) * 10) / 10, 0, 6],
    floorZ: 1.6,
    compartmentId: "wtc6",
    interior: true,
    view: [-14, 20, 10],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "Her tall white funnel, with a gold wave on it. Upside down, it was under the water.",
    at: [P_FUNNEL.x, 0, P_FUNNEL.baseZ + 2],
    floorZ: P_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-14, -26, 6],
  },
  propeller: {
    id: "propeller",
    label: "Propeller",
    fact: "One of her two big propellers, which push her through the sea. Keel up, they stuck up in the air.",
    at: [-134, 7.5, 3.1],
    floorZ: 0,
    compartmentId: null,
    interior: false,
    view: [-12, 14, 6],
  },
  lifeboat: {
    id: "lifeboat",
    label: "Lifeboat",
    fact: "She carried 24 big lifeboats, 12 on each side. They stayed in their places on deck 4.",
    at: [P_BOAT.x, -11, BOAT_DECK_Z + 1.4],
    floorZ: BOAT_DECK_Z,
    compartmentId: null,
    interior: false,
    view: [-12, -26, 7],
  },
};

/**
 * The Icon of the Seas's places, from her data: the AquaDome forward on
 * top, the bridge under it on deck 12, the pool deck on top of her middle
 * (deck 18) and the water park aft on top. Her facts are true of the real
 * ship; none says she sank (she never has).
 */
const mid10 = (b: { fromX: number; toX: number }) =>
  Math.round(((b.fromX + b.toX) / 2) * 10) / 10;
const I_BRIDGE_X = 112;
const I_TOP = ICON_SUPERSTRUCTURE.find((b) => b.id === "top")!;
const I_POOL_X = -20;

export const ICON_PLACES: Record<(typeof ICON_PLACE_IDS)[number], Place> = {
  aquadome: {
    id: "aquadome",
    label: "AquaDome",
    fact: "A giant glass dome at her front, high over the bridge. Inside it is a theatre with a deep pool, high diving boards and a waterfall.",
    at: [mid10(AQUADOME), 0, AQUADOME.baseZ + 1.6],
    floorZ: AQUADOME.baseZ,
    compartmentId: null,
    boxId: "aquadome",
    interior: true,
    view: [-28, -28, 12],
  },
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "A wide room of windows at her front, under the glass dome. Her captain and officers steer the ship from here.",
    at: [I_BRIDGE_X, 0, iconDeckZ(12) + 1.6],
    floorZ: iconDeckZ(12),
    compartmentId: null,
    boxId: "upper",
    interior: true,
    view: [-18, -16, 8],
  },
  "pool-deck": {
    id: "pool-deck",
    label: "Pool Deck",
    fact: "Her sunny top deck, with swimming pools and hot tubs. She has seven pools in all, high above the sea.",
    at: [I_POOL_X, 0, I_TOP.topZ + 1.6],
    floorZ: I_TOP.topZ,
    compartmentId: null,
    interior: false,
    view: [-30, -34, 14],
  },
  "water-park": {
    id: "water-park",
    label: "Water Park",
    fact: "Six big water slides twist round each other at her back. It is the biggest water park on any ship at sea.",
    at: [mid10(WATER_PARK), 0, WATER_PARK.baseZ + 1.6],
    floorZ: WATER_PARK.baseZ,
    compartmentId: null,
    boxId: "waterpark",
    interior: false,
    view: [-24, -30, 12],
  },
};

/**
 * The Wonder of the Seas's places, from her data (`wonder.ts`): Central
 * Park in the open slot between her towers on deck 8, the AquaTheater at
 * her stern, the top of the Ultimate Abyss on her stern's roof (deck 16),
 * the bridge on deck 14 at the towers' front, and her middle engine room.
 * Her facts are true of the real ship; none says she sank (she never has).
 */
const W_ENGINE = wonderComp("wtc5");
/** Her double bottom's top under the engine rooms (ours). */
const W_TANK_TOP = 1.6;
/** The AquaTheater's floor: the pool's deck, as the walk map has it. */
const W_AQUA_FLOOR_Z = wonderDeckZ(Number(AQUATHEATER.poolDeck));
const W_DECK_STEP = wonderDeckZ(2) - wonderDeckZ(1);

export const WONDER_PLACES: Record<(typeof WONDER_PLACE_IDS)[number], Place> = {
  "central-park": {
    id: "central-park",
    label: "Central Park",
    fact: "A real park in the open middle of the ship, with thousands of real plants and trees. You walk under the trees with cabins rising on both sides and the sky above.",
    at: [mid10(CENTRAL_PARK), 0, wonderDeckZ(8) + 1.6],
    floorZ: wonderDeckZ(8),
    compartmentId: null,
    boxId: "upper",
    interior: false,
    // From above and aft, looking down into the slot between her towers.
    view: [-36, 0, 34],
  },
  aquatheater: {
    id: "aquatheater",
    label: "AquaTheater",
    fact: "An open-air theatre at her back with a deep pool. In the shows, divers jump into it from high towers.",
    // The pin and the eye a deck over the pool's floor, above the seats'
    // block; the water is measured from the pool's floor, where you walk.
    at: [mid10(AQUATHEATER), 0, W_AQUA_FLOOR_Z + W_DECK_STEP + 1.6],
    floorZ: W_AQUA_FLOOR_Z,
    compartmentId: null,
    boxId: "aquatheater",
    interior: false,
    // From astern, looking into the open bowl.
    view: [-40, -10, 12],
  },
  "ultimate-abyss": {
    id: "ultimate-abyss",
    label: "Ultimate Abyss",
    fact: "A giant slide at her back. You ride a mat about ten decks down, twisting round and round, from the top of the ship to the Boardwalk.",
    at: [ULTIMATE_ABYSS.x, 0, wonderDeckZ(16) + 1.6],
    floorZ: wonderDeckZ(16),
    compartmentId: null,
    interior: false,
    view: [-34, -34, 14],
  },
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "A wide room of windows high up at her front. Its ends stick out past her sides, so the captain can look straight down at the water when she comes into port.",
    at: [WONDER_BRIDGE.x, 0, wonderDeckZ(14) + 1.6],
    floorZ: wonderDeckZ(14),
    compartmentId: null,
    boxId: "bridge",
    interior: true,
    view: [-18, -16, 8],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Big engines make electricity here, deep inside her. It turns three giant propellers under her back that also steer her.",
    at: [mid10(W_ENGINE), 0, 8],
    floorZ: W_TANK_TOP,
    compartmentId: W_ENGINE.id,
    interior: true,
    view: [-16, -24, 10],
  },
};

/**
 * The Normandie's places, from her data and model (components/shipwreck/
 * model/normandieRecipe.ts): the wheelhouse on the sun deck at the boat
 * house's rounded front (bridge box 84..96: the wheelhouse 85..91), the
 * Grand Salon on the promenade deck under its lantern between her first
 * two funnels (x 17..42, where the fire began [WP-L]), the first-class
 * dining room on C deck amidships (93 m long [WP-N]; its middle placed
 * over boiler room 1), the propulsion motor room, and the third funnel,
 * a dummy [WP-N]. Facts in plain words; the fire an accident, no names.
 */
const N_BRIDGE_X = 88;
const N_SALON_X = 30;
const N_DINING_X = 16;
const N_FUNNEL = normandie.funnels[2];
const nMid = (id: string) => {
  const c = normandieComp(id);
  return Math.round(((c.fromX + c.toX) / 2) * 10) / 10;
};
const nCompAt = (x: number) =>
  normandie.compartments.find((c) => x >= c.fromX && x < c.toX)!.id;

export const NORMANDIE_PLACES: Record<
  (typeof NORMANDIE_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "The room of windows at the front of her top deck, where she was steered from. She crossed the ocean faster than any ship before her.",
    at: [N_BRIDGE_X, 0, deckZAt("Sun", N_BRIDGE_X, normandie) + 1.6],
    floorZ: deckZAt("Sun", N_BRIDGE_X, normandie),
    compartmentId: null,
    interior: true,
    view: [-18, -20, 8],
  },
  "grand-salon": {
    id: "grand-salon",
    label: "Grand Salon",
    fact: "Her biggest lounge, with tall glass walls and shining panels. In 1942 the fire started here by accident, when sparks from a worker's tool lit a pile of life jackets.",
    at: [N_SALON_X, 0, deckZAt("Promenade", N_SALON_X, normandie) + 2],
    floorZ: deckZAt("Promenade", N_SALON_X, normandie),
    compartmentId: null,
    boxId: "promenade",
    interior: true,
    view: [-20, -26, 8],
  },
  "dining-room": {
    id: "dining-room",
    label: "Dining Room",
    fact: "Her first-class dining room was about as long as a football field. Her chimneys' pipes split in two and went round its sides, so it could be so long.",
    at: [N_DINING_X, 0, deckZAt("C", N_DINING_X, normandie) + 3],
    floorZ: deckZAt("C", N_DINING_X, normandie),
    compartmentId: nCompAt(N_DINING_X),
    interior: true,
    view: [-22, -24, 6],
  },
  "motor-room": {
    id: "motor-room",
    label: "Motor Room",
    fact: "Her steam turned giant generators, and their electricity ran four huge electric motors here. The motors turned her four propellers.",
    at: [nMid("motors"), 0, 6],
    floorZ: deckZAt("Tank top", nMid("motors"), normandie),
    compartmentId: "motors",
    interior: true,
    view: [-14, -20, 8],
  },
  funnel: {
    id: "funnel",
    label: "Third Funnel",
    fact: "Her back funnel was not a real chimney: no smoke came out of it. It let air into the ship, and it held kennels for passengers' dogs.",
    at: [N_FUNNEL.x, 0, (N_FUNNEL.baseZ + N_FUNNEL.topZ) / 2],
    floorZ: N_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-24, -30, 8],
  },
};

/**
 * The Arizona's places (R1, ours from her photographs after the rebuild):
 * her bridge round the foremast's foot, turret 1 (her front three big
 * guns), the foremast's fighting top, her engine rooms and her funnel.
 * Plain facts about the ship; nothing of the people lost (the parent line
 * and the help say that, R9).
 */
/** Her pilot house's middle, and its floor: the bridge's top level. */
const A_BRIDGE_X = 19;
const A_BRIDGE_Z = 27.9;
const A_TURRET = ARIZONA_TURRETS[0];
const A_FUNNEL = arizona.funnels[0];
const aMid = (id: string) => {
  const c = arizonaComp(id);
  return Math.round(((c.fromX + c.toX) / 2) * 10) / 10;
};

export const ARIZONA_PLACES: Record<(typeof ARIZONA_PLACE_IDS)[number], Place> =
  {
    bridge: {
      id: "bridge",
      label: "Bridge",
      fact: "She was steered from up here. Below it stood a tower with walls of thick armour, for steering her in a battle.",
      at: [A_BRIDGE_X, 0, A_BRIDGE_Z + 1.6],
      floorZ: A_BRIDGE_Z,
      compartmentId: null,
      interior: false,
      view: [-16, -22, 8],
    },
    turret: {
      id: "turret",
      label: "Turret 1",
      fact: "Each of her four turrets held three huge guns. Each gun was longer than a city bus, and it could throw a shell farther than you can see.",
      at: [A_TURRET.x, 0, A_TURRET.deckZ + 2.5],
      floorZ: A_TURRET.deckZ,
      compartmentId: null,
      interior: false,
      view: [-18, -22, 9],
    },
    foremast: {
      id: "foremast",
      label: "Tripod Mast",
      fact: "Her front mast stood on three legs, like a camera's tripod. Lookouts at the top could see ships far away, and they aimed her big guns from there.",
      at: [ARIZONA_MASTS.fore.x, 0, ARIZONA_MASTS.fore.fightingTopZ],
      floorZ: ARIZONA_MASTS.fore.fightingTopZ - 1.5,
      compartmentId: null,
      interior: false,
      view: [-20, -24, 4],
    },
    "engine-room": {
      id: "engine-room",
      label: "Engine Rooms",
      fact: "Steam from her boilers spun big turbines here. They turned her four propellers.",
      at: [aMid("engines"), 0, 5],
      floorZ: deckZAt("Hold", aMid("engines"), arizona),
      compartmentId: "engines",
      interior: true,
      view: [-14, -20, 8],
    },
    funnel: {
      id: "funnel",
      label: "Funnel",
      fact: "She had just one funnel. The smoke from all her boilers came out of it.",
      at: [A_FUNNEL.x, 0, (A_FUNNEL.baseZ + A_FUNNEL.topZ) / 2],
      floorZ: A_FUNNEL.baseZ,
      compartmentId: null,
      interior: false,
      view: [-24, -30, 8],
    },
  };

/**
 * The Empress of Ireland's places (spec R14, ours from her profile): her
 * bridge at the boat deck's front, the boiler rooms either side of
 * bulkhead 5 where the Storstad struck, the right-hand coal bunker it
 * broke through, her engine room, her funnels, a lifeboat on the boat
 * deck, and her propellers under the stern. Plain facts about the ship;
 * nothing of the people lost (the parent line says that).
 */
const midOf = (spec: ShipSpec, id: string): number => {
  const c = spec.compartments.find((k) => k.id === id)!;
  return Math.round(((c.fromX + c.toX) / 2) * 10) / 10;
};
const E_BRIDGE_X = 35;
const E_BOAT_X = -10;
const E_STERN_X = -84;
const E_TANK_TOP = empress.decks.find((d) => d.name === "Tank top")!.z;
const E_FUNNEL = empress.funnels[0];

export const EMPRESS_PLACES: Record<(typeof EMPRESS_PLACE_IDS)[number], Place> =
  {
    bridge: {
      id: "bridge",
      label: "Bridge",
      fact: "She was steered from up here. On the night of the fog her captain stopped her here and blew her whistle to say so.",
      at: [E_BRIDGE_X, 0, deckZAt("Boat", E_BRIDGE_X, empress) + 1.6],
      floorZ: deckZAt("Boat", E_BRIDGE_X, empress),
      compartmentId: null,
      interior: false,
      view: [-16, -22, 8],
    },
    "boiler-room": {
      id: "boiler-room",
      label: "Boiler Rooms",
      fact: "Her boilers stood in two big rooms side by side. The Storstad's bow broke into her right side here, right where the two rooms met, so both filled with water.",
      at: [EMPRESS_HIT_X, 0, 5],
      floorZ: E_TANK_TOP,
      compartmentId: "br1",
      interior: true,
      view: [-14, -12, 12],
    },
    "starboard-bunker": {
      id: "starboard-bunker",
      label: "Coal Bunker",
      fact: "Coal for her boilers was kept in long rooms down both sides. The Storstad's bow broke through the one on the right first.",
      at: [midOf(empress, "br2-stbd"), -9, 6],
      floorZ: E_TANK_TOP,
      compartmentId: "br2-stbd",
      interior: true,
      view: [-14, -14, 9],
    },
    "engine-room": {
      id: "engine-room",
      label: "Engine Room",
      fact: "Two big steam engines, each as tall as a house, turned her two propellers.",
      at: [midOf(empress, "engine"), 0, 6],
      floorZ: E_TANK_TOP,
      compartmentId: "engine",
      interior: true,
      view: [-14, -18, 9],
    },
    funnel: {
      id: "funnel",
      label: "Funnels",
      fact: "Smoke from all her boilers came out of her two tall funnels.",
      at: [E_FUNNEL.x, 0, (E_FUNNEL.baseZ + E_FUNNEL.topZ) / 2],
      floorZ: E_FUNNEL.baseZ,
      compartmentId: null,
      interior: false,
      view: [-24, -30, 8],
    },
    lifeboat: {
      id: "lifeboat",
      label: "Lifeboat",
      fact: "Her lifeboats were made of steel, eight on each side. They hung here on the boat deck.",
      at: [E_BOAT_X, -8.5, deckZAt("Boat", E_BOAT_X, empress) + 1.4],
      floorZ: deckZAt("Boat", E_BOAT_X, empress),
      compartmentId: null,
      interior: false,
      view: [-12, -26, 7],
    },
    propeller: {
      id: "propeller",
      label: "Propellers",
      fact: "Her two big bronze propellers were under the back of the ship. Divers can still see one on the wreck today.",
      at: [E_STERN_X, 0, 3],
      floorZ: 0,
      compartmentId: null,
      interior: false,
      view: [-14, -18, 4],
    },
  };

/**
 * The Storstad's places (spec R14, ours: her layout is unsourced): the
 * bridge on her bridge house, her ice-strong bow that struck the Empress,
 * a coal hold, her engine room and her funnel.
 */
const S_BRIDGE_X = 10;
const S_BOW_X = Math.round((STORSTAD_BH[1] + 2) * 10) / 10;
const S_FUNNEL = storstad.funnels[0];
const S_TANK_TOP = storstad.decks.find((d) => d.name === "Tank top")!.z;

export const STORSTAD_PLACES: Record<
  (typeof STORSTAD_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "She was steered from up here, on top of the house in her middle.",
    at: [S_BRIDGE_X, 0, deckZAt("Bridge", S_BRIDGE_X, storstad) + 1.6],
    floorZ: deckZAt("Bridge", S_BRIDGE_X, storstad),
    compartmentId: null,
    interior: false,
    view: [-14, -20, 7],
  },
  bow: {
    id: "bow",
    label: "Bow",
    fact: "Her bow was made extra strong for pushing through ice. When it bumped into the Empress of Ireland it was crumpled and twisted, but the wall behind it held.",
    at: [S_BOW_X, 0, deckZAt("Forecastle", S_BOW_X, storstad) + 1],
    floorZ: deckZAt("Forecastle", S_BOW_X, storstad),
    compartmentId: null,
    interior: false,
    view: [16, -20, 6],
  },
  "hold-2": {
    id: "hold-2",
    label: "Coal Hold",
    fact: "She was a coal ship. Her holds were full of coal, carried up the river to the city of Montreal.",
    at: [midOf(storstad, "hold2"), 0, 5],
    floorZ: S_TANK_TOP,
    compartmentId: "hold2",
    interior: true,
    view: [-14, -16, 9],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "One steam engine turned her one propeller. She was slow and steady, not fast.",
    at: [midOf(storstad, "engine"), 0, 5],
    floorZ: S_TANK_TOP,
    compartmentId: "engine",
    interior: true,
    view: [-14, -16, 8],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "She had one black funnel, just behind her bridge. The smoke from her boilers came out of it.",
    at: [S_FUNNEL.x, 0, (S_FUNNEL.baseZ + S_FUNNEL.topZ) / 2],
    floorZ: S_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-20, -24, 6],
  },
};

/**
 * The American Heritage's places (spec R13; places ours from her spec and
 * photographs): her pilothouse forward on deck 5, where the tanker's bow
 * broke into her river side, a balcony, the putting green on her top
 * deck, her folding stacks, her engine room and her paddlewheel at the
 * transom. Plain facts about the ship [WH]; nothing of anyone hurt.
 */
const H_DECK = (deck: string, x: number) => deckZAt(deck, x, heritage);
const H_PILOT_X = 23.5;
const H_GREEN_X = -36;
const H_BALCONY_X = 5;
const H_STACK = heritage.funnels[0];
const H_STERN_X = heritage.stations[0].x;

export const HERITAGE_PLACES: Record<
  (typeof HERITAGE_PLACE_IDS)[number],
  Place
> = {
  pilothouse: {
    id: "pilothouse",
    label: "Pilothouse",
    fact: "She was steered from up here, at the front of her top deck, by river pilots who know every bend of the Mississippi.",
    at: [H_PILOT_X, 0, H_DECK("Deck 5", H_PILOT_X) + 1.6],
    floorZ: H_DECK("Deck 5", H_PILOT_X),
    compartmentId: null,
    interior: false,
    view: [-12, 16, 6],
  },
  hole: {
    id: "hole",
    label: "Hole",
    fact: "The tanker's bow broke into her left side about here, just behind her middle, on the side facing the river. The river poured into the rooms under her main deck and the cabins on it.",
    at: [HERITAGE_HIT_X, 4, 2],
    floorZ: 0,
    compartmentId: "crew3",
    interior: true,
    view: [-12, 14, 6],
  },
  balcony: {
    id: "balcony",
    label: "Balconies",
    fact: "Almost every cabin had its own balcony with rocking chairs, for watching the river go by.",
    at: [
      H_BALCONY_X,
      heritage.beam / 2 - 0.8,
      H_DECK("Deck 3", H_BALCONY_X) + 1,
    ],
    floorZ: H_DECK("Deck 3", H_BALCONY_X),
    compartmentId: null,
    interior: false,
    view: [-10, 14, 3],
  },
  "putting-green": {
    id: "putting-green",
    label: "Putting Green",
    fact: "Her top deck had a little putting green for practising golf, out in the sunshine.",
    at: [H_GREEN_X, 0, H_DECK("Deck 5", H_GREEN_X) + 0.5],
    floorZ: H_DECK("Deck 5", H_GREEN_X),
    compartmentId: null,
    interior: false,
    view: [-12, 12, 8],
  },
  stacks: {
    id: "stacks",
    label: "Stacks",
    fact: "Her two black stacks fold down flat, so she can pass under low bridges on the river.",
    at: [H_STACK.x, 0, (H_STACK.baseZ + H_STACK.topZ) / 2],
    floorZ: H_STACK.baseZ,
    compartmentId: null,
    interior: false,
    view: [-12, 14, 5],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Her diesel engines were down here. They made her electricity and ran the pumps that turned her paddlewheel.",
    at: [midOf(heritage, "engine"), 0, 1.8],
    floorZ: 0,
    compartmentId: "engine",
    interior: true,
    view: [-12, 12, 6],
  },
  paddlewheel: {
    id: "paddlewheel",
    label: "Paddlewheel",
    fact: "Her big red paddlewheel at the back pushed her along, like the riverboats of long ago. Two propellers under her that could turn any way helped her steer.",
    at: [H_STERN_X + 1, 0, H_DECK("Main", H_STERN_X + 1)],
    floorZ: H_DECK("Main", H_STERN_X + 1),
    compartmentId: null,
    interior: false,
    view: [-16, 10, 4],
  },
};

/**
 * The Atlantic Asphalt's places (spec R13; places ours from her spec): her
 * bridge on the house aft, her bow that struck the riverboat, her empty
 * cargo tanks, her engine room, the steering room where her rudder is
 * turned, her funnel and her free-fall lifeboat. Plain facts; no blame:
 * why her steering broke is still being checked.
 */
const AS_DECK = (deck: string, x: number) => deckZAt(deck, x, asphalt);
const AS_BRIDGE_X = -66;
const AS_BOW_X = Math.round((ASPHALT_BH.collision + 3) * 10) / 10;
const AS_FUNNEL = asphalt.funnels[0];
const AS_STERN_X = asphalt.stations[0].x;
const AS_TANK_TOP = AS_DECK("Tank top", 0);

export const ASPHALT_PLACES: Record<(typeof ASPHALT_PLACE_IDS)[number], Place> =
  {
    bridge: {
      id: "bridge",
      label: "Bridge",
      fact: "She is steered from up here, on top of the white house at her back. A river pilot comes aboard to steer her up the Mississippi.",
      at: [AS_BRIDGE_X, 0, AS_DECK("Bridge", AS_BRIDGE_X) + 1.6],
      floorZ: AS_DECK("Bridge", AS_BRIDGE_X),
      compartmentId: null,
      interior: false,
      view: [-18, -24, 8],
    },
    bow: {
      id: "bow",
      label: "Bow",
      fact: "Her bow bumped into the side of the riverboat American Heritage. Under the water it has a round bulb that helps her slip through the water.",
      at: [AS_BOW_X, 0, AS_DECK("Forecastle", AS_BOW_X) + 1],
      floorZ: AS_DECK("Forecastle", AS_BOW_X),
      compartmentId: null,
      interior: false,
      view: [18, -24, 6],
    },
    "cargo-tanks": {
      id: "cargo-tanks",
      label: "Cargo Tanks",
      fact: "She carries hot asphalt, the black stuff roads are made of, in tanks inside a double hull. That afternoon her tanks were empty: she was going up the river to fill them.",
      at: [midOf(asphalt, "tank3"), 0, 6],
      floorZ: AS_TANK_TOP,
      compartmentId: "tank3",
      interior: true,
      view: [-18, -20, 10],
    },
    "engine-room": {
      id: "engine-room",
      label: "Engine Room",
      fact: "One big diesel engine turns her one propeller.",
      at: [midOf(asphalt, "engine"), 0, 6],
      floorZ: AS_TANK_TOP,
      compartmentId: "engine",
      interior: true,
      view: [-16, -18, 9],
    },
    "steering-room": {
      id: "steering-room",
      label: "Steering Room",
      fact: "Machines in this room at the very back turn her rudder. That afternoon her steering broke, and the rudder stayed turned to one side. Investigators are still checking why.",
      at: [midOf(asphalt, "aft-peak"), 0, 8],
      // Over the run of her bottom as it rises to the transom (ours).
      floorZ: 4,
      compartmentId: "aft-peak",
      interior: true,
      view: [-14, -16, 6],
    },
    funnel: {
      id: "funnel",
      label: "Funnel",
      fact: "Smoke from her engine comes out of her dark funnel, behind the white house.",
      at: [AS_FUNNEL.x, 0, (AS_FUNNEL.baseZ + AS_FUNNEL.topZ) / 2],
      floorZ: AS_FUNNEL.baseZ,
      compartmentId: null,
      interior: false,
      view: [-22, -26, 8],
    },
    lifeboat: {
      id: "lifeboat",
      label: "Lifeboat",
      fact: "Her orange lifeboat sits on a slide at the very back, pointing down at the water. If it is ever needed, it slides off and drops into the river.",
      at: [AS_STERN_X + 3, 0, AS_DECK("Main", AS_STERN_X + 3) + 4],
      floorZ: AS_DECK("Main", AS_STERN_X + 3),
      compartmentId: null,
      interior: false,
      view: [-16, -14, 5],
    },
  };

/**
 * The Olympic's places (spec R21): the Titanic's, named and placed the
 * same (the same frames and decks), with her own facts where the
 * Titanic's tell of the iceberg. The Hawke struck far aft, by her back
 * shaft tunnel, and twisted her starboard propeller shaft [WP-H].
 */
const OLYMPIC_FACTS: Partial<Record<TitanicPlaceId, string>> = {
  bridge:
    "The ship was steered from the wheelhouse here. Her sister the Titanic had one just like it.",
  "boiler-room-6":
    "Four giant boilers, each taller than a grown-up standing on a grown-up, burned coal in 24 fires. HMS Hawke hit her far behind here, so this room stayed dry.",
  "engine-room":
    "Two engines as tall as a four-storey house turned the outside propellers. When HMS Hawke hit her, it bent the long shaft that turned her right-hand one.",
};
const OLYMPIC_PLACES: readonly Place[] = PLACE_IDS.map((id) => ({
  ...PLACES[id],
  fact: OLYMPIC_FACTS[id] ?? PLACES[id].fact,
}));

/**
 * The Carnival Triumph's places (spec R8, ours from her data): the bridge
 * high at her front on deck 8, the back engine room where the fire was
 * (generators 4–6 [BMA]), the Lido deck (9) where the food lines were, and
 * the poop deck: her aftmost open deck, on top of her stern's terraces.
 * Kind words; nothing gross.
 */
const T_DECK = (deck: string, x: number) => deckZAt(deck, x, triumph);
const T_BRIDGE_X = 96;
const T_LIDO_X = -20;
const T_POOP_X = triumph.stations[0].x + 6;
const tComp = triumph.compartments.find((c) => c.id === TRIUMPH_ENGINE_AFT)!;
const T_ENGINE_X = Math.round(((tComp.fromX + tComp.toX) / 2) * 10) / 10;

export const TRIUMPH_PLACES: Record<(typeof TRIUMPH_PLACE_IDS)[number], Place> =
  {
    bridge: {
      id: "bridge",
      label: "Bridge",
      fact: "A long room of big windows high at her front, where she was steered from. With no power she could not move or steer, so tugboats came to help.",
      at: [T_BRIDGE_X, 0, T_DECK("8", T_BRIDGE_X) + 1.6],
      floorZ: T_DECK("8", T_BRIDGE_X),
      compartmentId: null,
      interior: true,
      view: [-16, -14, 8],
    },
    "engine-room": {
      id: "engine-room",
      label: "Back Engine Room",
      fact: "Three giant engines here made electricity for the ship. Early one morning a fuel pipe leaked and one of them caught fire. Sprinklers and the crew put it out, and nobody was hurt.",
      at: [T_ENGINE_X, 0, 5],
      floorZ: 1.6,
      compartmentId: TRIUMPH_ENGINE_AFT,
      interior: true,
      view: [-14, 20, 10],
    },
    "lido-deck": {
      id: "lido-deck",
      label: "Lido Deck",
      fact: "The deck with the pools and the buffet. With no power, people waited in long lines here for hot dogs and sandwiches (even onion sandwiches!), and some camped out in tents.",
      at: [T_LIDO_X, 0, T_DECK("9", T_LIDO_X) + 1.4],
      floorZ: T_DECK("9", T_LIDO_X),
      compartmentId: null,
      interior: false,
      view: [-16, -18, 8],
    },
    "poop-deck": {
      id: "poop-deck",
      label: "Poop Deck",
      fact: "The deck at the back of a ship is really called the poop deck! Sailors have called it that for hundreds of years. It comes from an old word for the back of a ship.",
      at: [T_POOP_X, 0, T_DECK("9", T_POOP_X) + 1.4],
      floorZ: T_DECK("9", T_POOP_X),
      compartmentId: null,
      interior: false,
      view: [-18, -16, 7],
    },
  };

/**
 * The Endurance's places (ours, from her data and her model): her front
 * deck over her thick bow; the crow's-nest barrel high on her mainmast
 * (`enduranceRecipe.ts`, `crowsNest`); her wheel on her deck aft; her
 * stern with her gold name and the star; the Ritz, the hold where the men
 * lived and slept that winter; and her engine room.
 */
const E_RITZ_X = (ENDURANCE_BH.bunkers + ENDURANCE_BH.ritz) / 2;
const E_FORECASTLE_X = 18;
/** The crow's nest: on the main topmast's after side, its floor 28.6 m
 *  over her keel (the model's). */
const E_NEST_X = ENDURANCE_MASTS_X[1] + 0.25;
const E_NEST_Z = 28.6;
const E_ENGINE_X = (ENDURANCE_BH.afterHold + ENDURANCE_BH.engine) / 2;
/** Her wheel right aft (the model's, `ENDURANCE_WHEEL`). */
const E_WHEEL_X = -20.3;
const E_LOWER = ENDURANCE_DECKS.find((d) => d.name === "Lower")!.z;

export const ENDURANCE_PLACES: Record<
  (typeof ENDURANCE_PLACE_IDS)[number],
  Place
> = {
  forecastle: {
    id: "forecastle",
    label: "Forecastle",
    fact: "Sailors call the front deck the forecastle. Under it her bow was built of oak more than a metre thick, to push through ice. Even so, the ice piled right over it.",
    at: [E_FORECASTLE_X, 0, deckZAt("Main", E_FORECASTLE_X, endurance) + 1.2],
    floorZ: deckZAt("Main", E_FORECASTLE_X, endurance),
    compartmentId: null,
    interior: false,
    view: [12, -10, 6],
  },
  "crows-nest": {
    id: "crows-nest",
    label: "Crow's Nest",
    fact: "A lookout climbed up to this barrel, high on her middle mast, to search the ice for a crack of open water she could sail through.",
    at: [E_NEST_X, 0, E_NEST_Z + 1],
    floorZ: E_NEST_Z,
    compartmentId: null,
    interior: false,
    view: [-10, -12, 3],
  },
  ritz: {
    id: "ritz",
    label: "The Ritz",
    fact: "The men turned this hold into their home for the long winter in the ice. They called it the Ritz, after a fancy hotel, and each had a little cubicle to sleep in.",
    at: [E_RITZ_X, 0, E_LOWER + 1.4],
    floorZ: E_LOWER,
    compartmentId: "ritz",
    interior: true,
    view: [-8, 9, 4],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "A small steam engine turned her propeller when there was open water. When the ice held her tight, it could not push her free.",
    at: [E_ENGINE_X, 0, 2.4],
    floorZ: 0.8,
    compartmentId: ENDURANCE_ENGINE,
    interior: true,
    view: [-8, 9, 4],
  },
  "stern-star": {
    id: "stern-star",
    label: "Name and Star",
    fact: "Her name is painted in gold across her stern, with a big star under it. She was first called Polaris, after the North Star, and she kept the star.",
    at: [ENDURANCE_TAFFRAIL_X + 0.6, 0, 5.0],
    floorZ: deckZAt("Main", ENDURANCE_TAFFRAIL_X + 0.6, endurance) - 1.5,
    compartmentId: null,
    interior: false,
    view: [-12, 3, 1.5],
  },
  wheel: {
    id: "wheel",
    label: "Ship's Wheel",
    fact: "She was steered from this big wooden wheel at her back. Later the crew carried the little wheel-house over it across the ice to their camp, and used it as their kitchen.",
    at: [E_WHEEL_X, 0, deckZAt("Main", E_WHEEL_X, endurance) + 1.4],
    floorZ: deckZAt("Main", E_WHEEL_X, endurance),
    compartmentId: null,
    interior: false,
    view: [-10, -9, 5],
  },
};

/**
 * The Andrea Doria's places (her spec's facts; places from doria.ts and
 * her model, `doriaRecipe.ts`): her bridge in the wheelhouse on the Sun
 * Deck's front (x 35.6–42.6), a port lifeboat in its gravity davits (the
 * boats every 10.6 m from x −56.5), her funnel, the first-class pool on
 * the Boat Deck's terrace aft (x −45), the starboard fuel tanks the
 * Stockholm's bow broke into, the generator room behind them, and her
 * engine room. Plain facts about the ship; nothing of the people lost.
 */
const D_BRIDGE_X = 39;
const D_BOAT_X = -56.5 + 10.6 * 4;
const D_POOL_X = -45;
const D_FUNNEL = doria.funnels[0];
const D_TANK_TOP = doria.decks.find((d) => d.name === "Tank top")!.z;

export const DORIA_PLACES: Record<(typeof DORIA_PLACE_IDS)[number], Place> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "She was steered from up here. On the foggy night her officers watched the Stockholm on the radar, a screen that can see ships in fog.",
    at: [D_BRIDGE_X, 0, deckZAt("Sun", D_BRIDGE_X, doria) + 1.6],
    floorZ: deckZAt("Sun", D_BRIDGE_X, doria),
    compartmentId: null,
    interior: false,
    view: [-16, -22, 8],
  },
  lifeboat: {
    id: "lifeboat",
    label: "Lifeboats",
    fact: "She had 16 steel lifeboats, eight on each side. On the real night she leaned so far that only the eight on her right side could go down.",
    at: [D_BOAT_X, 11.2, deckZAt("Boat", D_BOAT_X, doria) + 1.4],
    floorZ: deckZAt("Boat", D_BOAT_X, doria),
    compartmentId: null,
    interior: false,
    view: [-12, 26, 7],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "Her one big funnel had a red band with thin white and green lines under it, the colours of Italy's flag.",
    at: [D_FUNNEL.x, 0, (D_FUNNEL.baseZ + D_FUNNEL.topZ) / 2],
    floorZ: D_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-24, -30, 8],
  },
  pools: {
    id: "pools",
    label: "Pools",
    fact: "She had three outdoor swimming pools at her back end, one for each class of passenger, on terraces that step down to her stern.",
    at: [D_POOL_X, 0, deckZAt("Boat", D_POOL_X, doria) + 1],
    floorZ: deckZAt("Boat", D_POOL_X, doria),
    compartmentId: null,
    interior: false,
    view: [-20, -20, 12],
  },
  "fuel-tanks": {
    id: "fuel-tanks",
    label: "Fuel Tanks",
    fact: "Her fuel tanks were here, five on each side. Near the end of her trip they were nearly empty. The Stockholm's bow broke into the ones on her right side, and the sea filled them.",
    at: [DORIA_HIT_X + 6, -9, 6],
    floorZ: D_TANK_TOP,
    compartmentId: "deep-stbd",
    interior: true,
    view: [-14, -14, 9],
  },
  "generator-room": {
    id: "generator-room",
    label: "Generator Room",
    fact: "Her generators made electricity for the whole ship here. The Stockholm's bow reached this room too, and it filled with water.",
    at: [midOf(doria, "generator"), 0, 6],
    floorZ: D_TANK_TOP,
    compartmentId: "generator",
    interior: true,
    view: [-14, -18, 9],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Big steam turbines turned her two propellers. She could go 23 knots, fast for a ship of her day.",
    at: [midOf(doria, "engine"), 0, 6],
    floorZ: D_TANK_TOP,
    compartmentId: "engine",
    interior: true,
    view: [-14, -18, 9],
  },
};

/**
 * The Stockholm's places (her spec's facts; places from stockholm.ts and
 * her model, `stockholmRecipe.ts`): her bridge in the wheelhouse on the
 * Boat Deck's front (about x 29), her ice-strong bow that struck the
 * Doria, her engine room and her funnel.
 */
const SH_BRIDGE_X = 29;
const SH_BOW_X = Math.round((STOCKHOLM_BH[1] + 3) * 10) / 10;
const SH_FUNNEL = stockholm.funnels[0];
const SH_TANK_TOP = stockholm.decks.find((d) => d.name === "Tank top")!.z;

export const STOCKHOLM_PLACES: Record<
  (typeof STOCKHOLM_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "She was steered from up here. In the fog her officers watched the Andrea Doria on the radar, but they guessed wrong which way she was going.",
    at: [SH_BRIDGE_X, 0, deckZAt("Boat", SH_BRIDGE_X, stockholm) + 1.6],
    floorZ: deckZAt("Boat", SH_BRIDGE_X, stockholm),
    compartmentId: null,
    interior: false,
    view: [-14, -18, 7],
  },
  bow: {
    id: "bow",
    label: "Ice Bow",
    fact: "Her bow was built extra strong, to push through ice. In the crash it was crushed flat, but she stayed afloat.",
    at: [SH_BOW_X, 0, deckZAt("Upper", SH_BOW_X, stockholm) + 1],
    floorZ: deckZAt("Upper", SH_BOW_X, stockholm),
    compartmentId: null,
    interior: false,
    view: [14, -16, 6],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "She was a motor ship: big diesel engines, like a truck's but as tall as a house, turned her propellers.",
    at: [midOf(stockholm, "engine"), 0, 5],
    floorZ: SH_TANK_TOP,
    compartmentId: "engine",
    interior: true,
    view: [-14, -16, 8],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "Her one short funnel was painted yellow, her company's colour.",
    at: [SH_FUNNEL.x, 0, (SH_FUNNEL.baseZ + SH_FUNNEL.topZ) / 2],
    floorZ: SH_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-20, -24, 7],
  },
};

/**
 * The Queen Elizabeth's places, from her data (ships/elizabeth.ts) and
 * model: her wheelhouse at the boat house's front (bridge box 78..92), her
 * main lounge on the promenade deck between her funnels (the fires broke
 * out in several places at once [OLM]: it is one of her burning decks),
 * her forward engine room and her forward funnel. Plain facts; the fire's
 * cause is only in the parent line and the help.
 */
const QE_BRIDGE_X = 86;
const QE_LOUNGE_X = 6;
const QE_FUNNEL = elizabeth.funnels[0];
const qeMid = (id: string) => {
  const c = elizabethComp(id);
  return Math.round(((c.fromX + c.toX) / 2) * 10) / 10;
};

export const ELIZABETH_PLACES: Record<
  (typeof ELIZABETH_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "The room of windows at the front of her top deck, where she was steered from. In the war she raced across the ocean alone, too fast for submarines to catch.",
    at: [QE_BRIDGE_X, 0, deckZAt("Sun", QE_BRIDGE_X, elizabeth) + 1.6],
    floorZ: deckZAt("Sun", QE_BRIDGE_X, elizabeth),
    compartmentId: null,
    interior: true,
    view: [-18, -20, 8],
  },
  "main-lounge": {
    id: "main-lounge",
    label: "Main Lounge",
    fact: "Her big lounge, with tall windows and wood panels. On her last day, fires broke out in several places at once, and her top decks burned.",
    at: [QE_LOUNGE_X, 0, deckZAt("Promenade", QE_LOUNGE_X, elizabeth) + 2],
    floorZ: deckZAt("Promenade", QE_LOUNGE_X, elizabeth),
    compartmentId: null,
    boxId: "promenade",
    interior: true,
    view: [-20, -26, 8],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Steam from her boilers spun giant turbines here. They turned her four propellers, each one taller than two grown-ups.",
    at: [qeMid("er-fwd"), 0, 6],
    floorZ: deckZAt("Tank top", qeMid("er-fwd"), elizabeth),
    compartmentId: "er-fwd",
    interior: true,
    view: [-14, -20, 8],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "She had two funnels, one fewer than her older sister the Queen Mary. They stood up on their own, with no wires holding them.",
    at: [QE_FUNNEL.x, 0, (QE_FUNNEL.baseZ + QE_FUNNEL.topZ) / 2],
    floorZ: QE_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-24, -30, 8],
  },
};

/**
 * The Queen Mary's places, from her data (ships/mary.ts): her wheelhouse
 * at the boat house's front (bridge box 78..92), her promenade deck's
 * house (where troops were berthed in the war, her R2), her forward engine
 * room and her first funnel. Plain facts, each sourced in her spec's
 * Facts table: the wave's place [WP-RW], her record load [WHN] [OLM], the
 * Blue Riband [WP-QM] and Long Beach today [WP-QM].
 */
const QM_BRIDGE_X = 86;
const QM_PROM_X = 10;
const QM_FUNNEL = mary.funnels[0];
const qmMid = (id: string) => {
  const c = maryComp(id);
  return Math.round(((c.fromX + c.toX) / 2) * 10) / 10;
};

export const MARY_PLACES: Record<(typeof MARY_PLACE_IDS)[number], Place> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "Where she was steered from. In December 1942, about 700 miles from Scotland in a winter gale, a giant wave came at her right side.",
    at: [QM_BRIDGE_X, 0, deckZAt("Sun", QM_BRIDGE_X, mary) + 1.6],
    floorZ: deckZAt("Sun", QM_BRIDGE_X, mary),
    compartmentId: null,
    interior: true,
    view: [-18, -20, 8],
  },
  promenade: {
    id: "promenade",
    label: "Promenade Deck",
    fact: "In the war, troops slept all over her decks. In July 1943 she carried 16,683 people in one trip: still the most ever on one ship.",
    at: [QM_PROM_X, 0, deckZAt("Promenade", QM_PROM_X, mary) + 2],
    floorZ: deckZAt("Promenade", QM_PROM_X, mary),
    compartmentId: null,
    boxId: "promenade",
    interior: true,
    view: [-20, -26, 8],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Steam from her boilers spun giant turbines here, turning her four propellers. In 1936, and again in 1938, she won the Blue Riband for the fastest crossing of the Atlantic.",
    at: [qmMid("er-fwd"), 0, 6],
    floorZ: deckZAt("Tank top", qmMid("er-fwd"), mary),
    compartmentId: "er-fwd",
    interior: true,
    view: [-14, -20, 8],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "She had three funnels, one more than her sister the Queen Elizabeth. You can still see them today at Long Beach, California, where she is a hotel.",
    at: [QM_FUNNEL.x, 0, (QM_FUNNEL.baseZ + QM_FUNNEL.topZ) / 2],
    floorZ: QM_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-24, -30, 8],
  },
};

/**
 * The Vasa's places, from her data (ships/vasa.ts): the lion at her bow,
 * her lower gun deck amidships (whose open ports let the sea in), her hold
 * (her ballast stone) and her carved stern. Plain facts, checked: the
 * lion 3 m long, holding the Vasa dynasty's arms, the lion a symbol of
 * Sweden's kings [VM]; 64 guns, 48 of them 24-pounders [VM]; the gunports
 * open [VM-ACC]; the ballast "as there was room for" [CMU]; close to 500
 * sculptures, brightly painted, some gilded [WP].
 */
const VASA_GUN_X = 0;
const VASA_HOLD_X = -4;

export const VASA_PLACES: Record<(typeof VASA_PLACE_IDS)[number], Place> = {
  lion: {
    id: "lion",
    label: "Lion Figurehead",
    fact: "A carved lion 3 m long leaps from the front of her beakhead, ready to pounce. It holds the coat of arms of the king's family in its front paws: lions stood for Sweden's kings.",
    at: [VASA_STEM_X, 0, deckZAt("Upper", VASA_STEM_X, vasa)],
    floorZ: deckZAt("Upper", VASA_STEM_X, vasa),
    compartmentId: null,
    interior: false,
    view: [14, -12, 3],
  },
  "lower-gun-deck": {
    id: "lower-gun-deck",
    label: "Lower Gun Deck",
    fact: "She carried 64 cannons on two gun decks: 48 of them were big 24-pounders. On the afternoon she sailed, the gunports on this deck were open, not far above the water.",
    at: [VASA_GUN_X, 0, deckZAt("Lower gun", VASA_GUN_X, vasa) + 1.2],
    floorZ: deckZAt("Lower gun", VASA_GUN_X, vasa),
    compartmentId: VASA_HOLD,
    interior: true,
    view: [-8, 9, 3],
  },
  hold: {
    id: "hold",
    label: "Hold",
    fact: "Stones were stowed down here as ballast, to help her stand up. Her captain said she had as much as there was room for, but it was not enough.",
    at: [VASA_HOLD_X, 0, 2.4],
    floorZ: 0.6,
    compartmentId: VASA_HOLD,
    interior: true,
    view: [-8, 9, 4],
  },
  "carved-stern": {
    id: "carved-stern",
    label: "Carved Stern",
    fact: "She had about 500 carved sculptures, painted in bright colours, some with gold. The biggest crowd of them is here, on her tall stern.",
    at: [VASA_STERN_X + 0.5, 0, 15],
    floorZ: deckZAt("Upper", VASA_STERN_X + 0.5, vasa),
    compartmentId: null,
    interior: false,
    view: [-16, 4, 2],
  },
};

/**
 * The USS Lexington's places, from her data (ships/lexington.ts): her
 * flight deck, her island and her great funnel on her starboard side, her
 * hangar and her forward boiler rooms (where the second torpedo struck).
 * Plain facts, checked: a flight deck 866 ft long [WP]; the hangar 424 ft
 * [WP]; sixteen boilers, her turbo-electric plant [WPc]; she powered the
 * city of Tacoma for a month, 1929–30 [WP].
 */
const LEX_ISLAND = lexington.superstructure.find((b) => b.id === "island")!;
const LEX_FUNNEL = lexington.funnels[0];
/** Her island and funnel stand at her starboard deck edge (ours). */
const LEX_STARBOARD_Y = -13.5;
const lexMid = (id: string) => {
  const c = lexingtonComp(id);
  return Math.round(((c.fromX + c.toX) / 2) * 10) / 10;
};

export const LEXINGTON_PLACES: Record<
  (typeof LEXINGTON_PLACE_IDS)[number],
  Place
> = {
  "flight-deck": {
    id: "flight-deck",
    label: "Flight Deck",
    fact: "Her flight deck was 264 m long, almost three football fields, made of wooden planks. Her planes took off from it and landed on it again.",
    at: [-40, 0, deckZAt("Flight", -40, lexington) + 1.5],
    floorZ: deckZAt("Flight", -40, lexington),
    compartmentId: null,
    interior: false,
    view: [-40, -40, 20],
  },
  island: {
    id: "island",
    label: "Island",
    fact: "She was steered from this tower on the side of her deck, called the island, so her planes had the whole deck to themselves.",
    at: [
      (LEX_ISLAND.fromX + LEX_ISLAND.toX) / 2,
      LEX_STARBOARD_Y,
      LEX_ISLAND.topZ - 2,
    ],
    floorZ: LEX_ISLAND.baseZ ?? 0,
    compartmentId: null,
    interior: false,
    view: [-20, -26, 6],
  },
  hangar: {
    id: "hangar",
    label: "Hangar",
    fact: "Under the flight deck was a big room for her planes, 129 m long. Lifts carried the planes up to the deck.",
    at: [10, 0, deckZAt("Hangar", 10, lexington) + 2],
    floorZ: deckZAt("Hangar", 10, lexington),
    compartmentId: null,
    boxId: "hangar",
    interior: true,
    view: [-24, -14, 4],
  },
  "boiler-room": {
    id: "boiler-room",
    label: "Boiler Rooms",
    fact: "Her sixteen boilers made steam to spin generators, and electric motors turned her four propellers. Once her power even lit up a whole city.",
    at: [lexMid("boilers-fwd"), 0, 5],
    floorZ: deckZAt("Hold", lexMid("boilers-fwd"), lexington),
    compartmentId: "boilers-fwd",
    interior: true,
    view: [-16, -20, 8],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "Her one huge, flat-sided funnel stood on the edge of her deck. The smoke from all sixteen boilers came out of it.",
    at: [
      LEX_FUNNEL.x,
      LEX_STARBOARD_Y,
      (LEX_FUNNEL.baseZ + LEX_FUNNEL.topZ) / 2,
    ],
    floorZ: LEX_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-28, -34, 8],
  },
};

/**
 * The Felicity Ace's places, from her data (ships/felicity.ts): her bridge
 * on her top deck forward, her car decks (one box over her hull), her
 * engine room aft and her small funnel. Plain facts, checked: 3,965 cars
 * aboard [WP]; one diesel engine and one propeller [WP]. How many car
 * decks she had is not in the sources: the words say "deck after deck".
 */
const FEL_BRIDGE = felicity.superstructure.find((b) => b.id === "bridge")!;
const FEL_FUNNEL = felicity.funnels[0];
const FEL_TOP_Z = FEL_BRIDGE.baseZ ?? 0;
const felMid = (from: number, to: number) =>
  Math.round(((from + to) / 2) * 10) / 10;
const FEL_ENGINE = felicity.compartments.find((c) => c.id === "engine-room")!;

export const FELICITY_PLACES: Record<
  (typeof FELICITY_PLACE_IDS)[number],
  Place
> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "Her bridge sat right on top of her tall box, so her crew could see over it.",
    at: [felMid(FEL_BRIDGE.fromX, FEL_BRIDGE.toX), 0, FEL_BRIDGE.topZ - 2],
    floorZ: FEL_TOP_Z,
    compartmentId: null,
    interior: false,
    view: [-30, -30, 10],
  },
  "car-decks": {
    id: "car-decks",
    label: "Car Decks",
    fact: "Inside, deck after deck was packed with 3,965 brand-new cars, parked bumper to bumper.",
    at: [10, 0, 20],
    floorZ: felicity.depth,
    compartmentId: null,
    boxId: FELICITY_CAR_DECKS,
    interior: true,
    view: [-24, -14, 4],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "One big diesel engine turned her one propeller.",
    at: [felMid(FEL_ENGINE.fromX, FEL_ENGINE.toX), 0, 5],
    floorZ: FELICITY_TANK_TOP_Z,
    compartmentId: "engine-room",
    interior: true,
    view: [-16, -20, 8],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "Her funnel was small and short, at the back of her roof.",
    at: [FEL_FUNNEL.x, 0, (FEL_FUNNEL.baseZ + FEL_FUNNEL.topZ) / 2],
    floorZ: FEL_FUNNEL.baseZ,
    compartmentId: null,
    interior: false,
    view: [-24, -30, 8],
  },
};

/**
 * The $1 Yacht's places, from her data (ships/winterhaven.ts): all seen in
 * pictures of her [PH] and the divers' pictures [SCB]. She is small: the
 * camera stands a few metres off.
 */
const YACHT_FLYBRIDGE = WINTERHAVEN_SUPERSTRUCTURE.find(
  (b) => b.id === "flybridge"
)!;
const YACHT_WINDOW_X =
  (WINTERHAVEN_WINDOWS.fromX + WINTERHAVEN_WINDOWS.toX) / 2;
const YACHT_WINDOW_Z =
  (WINTERHAVEN_WINDOWS.zLow + WINTERHAVEN_WINDOWS.zHigh) / 2;

export const WINTERHAVEN_PLACES: Record<
  (typeof WINTERHAVEN_PLACE_IDS)[number],
  Place
> = {
  flybridge: {
    id: "flybridge",
    label: "Flybridge",
    fact: "The best seat on the boat: up here were a steering wheel, a seat and a tiny sink.",
    at: [
      (YACHT_FLYBRIDGE.fromX + YACHT_FLYBRIDGE.toX) / 2,
      0,
      YACHT_FLYBRIDGE.topZ,
    ],
    floorZ: YACHT_FLYBRIDGE.baseZ ?? winterhaven.depth,
    compartmentId: null,
    interior: false,
    view: [-6, -5, 3],
  },
  "long-windows": {
    id: "long-windows",
    label: "Long Windows",
    fact: "A row of big dark windows ran along each side, just above the water. A lovely view. Not so lovely once the lake gets up to them.",
    at: [
      YACHT_WINDOW_X,
      -winterhavenHB(YACHT_WINDOW_X, YACHT_WINDOW_Z),
      YACHT_WINDOW_Z,
    ],
    floorZ: WINTERHAVEN_WINDOWS.zLow,
    compartmentId: null,
    interior: false,
    view: [-3, -8, 1.5],
  },
  "her-name": {
    id: "her-name",
    label: "Stern",
    fact: "Her real name is painted across her back: Winter Haven.",
    at: [WINTERHAVEN_STERN_X, 0, 1.8],
    floorZ: winterhaven.depth,
    compartmentId: null,
    interior: false,
    view: [-7, -2, 2],
  },
};

/**
 * The Tokio Express's places, from her data (ships/tokio.ts). Facts: what a
 * container is and her build year [WP]; the rest what the room does.
 */
export const TOKIO_PLACES: Record<(typeof TOKIO_PLACE_IDS)[number], Place> = {
  bridge: {
    id: "bridge",
    label: "Bridge",
    fact: "Where she is steered from, high up so the captain can see over all the containers. He called the wave a once in 100 years one.",
    at: [-46, 0, tokio.decks[0].z + 1.6],
    floorZ: tokio.decks[0].z,
    compartmentId: null,
    interior: true,
    view: [30, -26, 12],
  },
  containers: {
    id: "containers",
    label: "Containers",
    fact: "Big metal boxes, stacked like blocks. A long one is as long as a school bus. You can't tell from outside which one has the toys in it!",
    at: [12, 6, 34],
    floorZ: tokio.depth,
    compartmentId: null,
    interior: false,
    view: [30, 44, 18],
  },
  "engine-room": {
    id: "engine-room",
    label: "Engine Room",
    fact: "Her engines are down here, under the white house where the crew live. When she was new in 1973 she was one of the biggest container ships in the world.",
    at: [-58, 0, 8],
    floorZ: 2,
    compartmentId: "engine",
    interior: true,
    view: [24, -26, 8],
  },
  funnel: {
    id: "funnel",
    label: "Funnel",
    fact: "Her tall orange funnel stands right on top of the house. The smoke from her engines goes up it.",
    at: [-56, 0, 50],
    floorZ: 43.4,
    compartmentId: null,
    interior: false,
    view: [-28, -32, 8],
  },
};

/**
 * The Queen Anne's Revenge's places, from her data (ships/revenge.ts, its
 * sources there): her flag (ours: the real one is not known), her gun deck
 * (30 guns found), her hold and her cabin.
 */
const REVENGE_MAIN = revenge.sailMasts![1];

export const REVENGE_PLACES: Record<(typeof REVENGE_PLACE_IDS)[number], Place> =
  {
    "black-flag": {
      id: "black-flag",
      label: "Black Flag",
      fact: "Pirates flew black flags to scare other ships into giving up without a fight. A newspaper in 1718 said Blackbeard's had a skull on it. Nobody knows exactly how it looked, so we drew this one.",
      at: [REVENGE_MAIN.x - 1.5, 0, REVENGE_MAIN.topZ - 1],
      floorZ: revenge.depth,
      compartmentId: null,
      interior: false,
      view: [-9, -12, 1],
    },
    "gun-deck": {
      id: "gun-deck",
      label: "Gun Deck",
      fact: "Divers have found 30 cannons where she sank. They came from different countries, because pirates used whatever they could grab.",
      at: [0, 0, deckZAt("Gun", 0, revenge) + 1.1],
      floorZ: deckZAt("Gun", 0, revenge),
      compartmentId: REVENGE_HOLD,
      interior: true,
      view: [-7, 8, 3],
    },
    hold: {
      id: "hold",
      label: "Hold",
      fact: "Barrels, ropes, spare sails and food were kept down here, on top of heavy stones that helped her stand up.",
      at: [-3, 0, 2],
      floorZ: 0.5,
      compartmentId: REVENGE_HOLD,
      interior: true,
      view: [-7, 8, 4],
    },
    "great-cabin": {
      id: "great-cabin",
      label: "Captain's Cabin",
      fact: "The captain had the best room, behind the big windows at the back. Divers found pewter plates, and brass dividers for measuring how far to sail on a map.",
      at: [REVENGE_STERN_X + 2, 0, 8.4],
      floorZ: deckZAt("Upper", REVENGE_STERN_X + 2, revenge),
      compartmentId: null,
      interior: false,
      view: [-13, 5, 2],
    },
  };

/** The Arabia's places, from her data (ships/arabia.ts, its sources there). */
export const ARABIA_PLACES: Record<(typeof ARABIA_PLACE_IDS)[number], Place> = {
  pilothouse: {
    id: "pilothouse",
    label: "Pilothouse",
    fact: "The pilot steered from this little glass room, high up so he could look for ripples on the water. A ripple could mean a hidden tree.",
    at: [3, 0, 12.6],
    floorZ: 11.3,
    compartmentId: null,
    interior: false,
    view: [10, 14, 3],
  },
  paddlewheel: {
    id: "paddlewheel",
    label: "Paddle Wheel",
    fact: "She had one of these on each side, 28 feet across: taller than a two-storey house. Going up the river she did about 5 miles an hour, as fast as a person jogging.",
    at: [ARABIA_WHEEL.x, ARABIA_WHEEL.y1, ARABIA_WHEEL.z],
    floorZ: 2.1,
    compartmentId: null,
    interior: false,
    view: [9, 14, 2],
  },
  boilers: {
    id: "boilers",
    label: "Boilers",
    fact: "Fires under three big boilers made the steam that turned her wheels. She burned a huge pile of wood every day, and half-burned logs were still in the fire when she was dug up.",
    at: [ARABIA_CHIMNEY.x - 2, 0, 3.2],
    floorZ: 2.1,
    compartmentId: null,
    interior: false,
    view: [13, 9, 3],
  },
  hold: {
    id: "hold",
    label: "Hold",
    fact: "This was full of things for new shops up the river: boots, dishes, buttons, tools, hats, and jars of pickles. About 200 tons of it!",
    at: [6, 0, 1],
    floorZ: 0.2,
    compartmentId: arabia.compartments[1].id,
    interior: true,
    view: [6, 9, 5],
  },
  "long-cabin": {
    id: "long-cabin",
    label: "Long Cabin",
    fact: "One long room where everybody ate together, with little bedrooms down both sides. When she hit the tree, people were just sitting down to supper.",
    at: [-6, 3, 7],
    floorZ: 5.7,
    compartmentId: null,
    interior: false,
    view: [-12, 13, 3],
  },
};

/** The Ice Cream Ship's places (made up; the facts are real). */
export const ICECREAM_PLACES: Record<
  (typeof ICECREAM_PLACE_IDS)[number],
  Place
> = {
  cherry: {
    id: "cherry",
    label: "The Cherry",
    fact: "The cherry on top! Cherries grow on trees, and each one has a hard stone inside. Don't bite it!",
    at: [0.4, 0, 17],
    floorZ: 15.6,
    compartmentId: null,
    interior: false,
    view: [9, 12, 5],
  },
  shake: {
    id: "shake",
    label: "Milkshake",
    fact: "A milkshake is just ice cream and milk, whizzed round very fast. This one is as tall as a giraffe!",
    at: [17.2, 0, 11],
    floorZ: 8,
    compartmentId: null,
    interior: false,
    view: [10, 11, 3],
  },
  "scoop-room": {
    id: "scoop-room",
    label: "Scoop Room",
    fact: "In World War II the US Navy had a real floating ice cream factory. It made about 10 gallons every seven minutes!",
    at: [-5, 0, 2],
    floorZ: 0.4,
    compartmentId: icecream.compartments[1].id,
    interior: true,
    view: [-7, 14, 5],
  },
  freezer: {
    id: "freezer",
    label: "Freezer",
    fact: "Ice cream has to stay colder than water's freezing point, or it goes soft. That's why it melts so fast in the sun.",
    at: [-14, 0, 2],
    floorZ: 0.4,
    compartmentId: icecream.compartments[0].id,
    interior: true,
    view: [-10, 13, 5],
  },
};

/** Each ship's places, in the order the HUD lists them. */
export const PLACES_BY_SHIP: Record<ShipId, readonly Place[]> = {
  titanic: PLACE_IDS.map((id) => PLACES[id]),
  // Her places are the Titanic's, with her own facts (spec R21).
  olympic: OLYMPIC_PLACES,
  lusitania: LUSITANIA_PLACE_IDS.map((id) => LUSITANIA_PLACES[id]),
  empress: EMPRESS_PLACE_IDS.map((id) => EMPRESS_PLACES[id]),
  storstad: STORSTAD_PLACE_IDS.map((id) => STORSTAD_PLACES[id]),
  fitzgerald: FITZGERALD_PLACE_IDS.map((id) => FITZGERALD_PLACES[id]),
  carpathia: CARPATHIA_PLACE_IDS.map((id) => CARPATHIA_PLACES[id]),
  britannic: BRITANNIC_PLACE_IDS.map((id) => BRITANNIC_PLACES[id]),
  concordia: CONCORDIA_PLACE_IDS.map((id) => CONCORDIA_PLACES[id]),
  poseidon: POSEIDON_PLACE_IDS.map((id) => POSEIDON_PLACES[id]),
  triumph: TRIUMPH_PLACE_IDS.map((id) => TRIUMPH_PLACES[id]),
  icon: ICON_PLACE_IDS.map((id) => ICON_PLACES[id]),
  // Her sister in steel (spec R11): the same places, the same facts.
  legend: ICON_PLACE_IDS.map((id) => ICON_PLACES[id]),
  wonder: WONDER_PLACE_IDS.map((id) => WONDER_PLACES[id]),
  normandie: NORMANDIE_PLACE_IDS.map((id) => NORMANDIE_PLACES[id]),
  arizona: ARIZONA_PLACE_IDS.map((id) => ARIZONA_PLACES[id]),
  heritage: HERITAGE_PLACE_IDS.map((id) => HERITAGE_PLACES[id]),
  asphalt: ASPHALT_PLACE_IDS.map((id) => ASPHALT_PLACES[id]),
  endurance: ENDURANCE_PLACE_IDS.map((id) => ENDURANCE_PLACES[id]),
  doria: DORIA_PLACE_IDS.map((id) => DORIA_PLACES[id]),
  stockholm: STOCKHOLM_PLACE_IDS.map((id) => STOCKHOLM_PLACES[id]),
  elizabeth: ELIZABETH_PLACE_IDS.map((id) => ELIZABETH_PLACES[id]),
  mary: MARY_PLACE_IDS.map((id) => MARY_PLACES[id]),
  vasa: VASA_PLACE_IDS.map((id) => VASA_PLACES[id]),
  lexington: LEXINGTON_PLACE_IDS.map((id) => LEXINGTON_PLACES[id]),
  felicity: FELICITY_PLACE_IDS.map((id) => FELICITY_PLACES[id]),
  winterhaven: WINTERHAVEN_PLACE_IDS.map((id) => WINTERHAVEN_PLACES[id]),
  tokio: TOKIO_PLACE_IDS.map((id) => TOKIO_PLACES[id]),
  revenge: REVENGE_PLACE_IDS.map((id) => REVENGE_PLACES[id]),
  arabia: ARABIA_PLACE_IDS.map((id) => ARABIA_PLACES[id]),
  icecream: ICECREAM_PLACE_IDS.map((id) => ICECREAM_PLACES[id]),
};

/** A ship's place by id, or null if she has none by that id. */
export function placeFor(ship: ShipId, id: string | null): Place | null {
  if (id === null) return null;
  return PLACES_BY_SHIP[ship].find((p) => p.id === id) ?? null;
}

/** Water depth here as a short line ("Water here: 2.1 m deep"). */
export function waterHereText(depthM: number): string {
  if (!(depthM > 0.05)) return "Dry here";
  return `Water here: ${depthM < 10 ? depthM.toFixed(1) : Math.round(depthM)} m deep`;
}
