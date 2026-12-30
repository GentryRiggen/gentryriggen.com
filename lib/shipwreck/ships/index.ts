import { arizona } from "./arizona";
import { asphalt } from "./asphalt";
import { britannic } from "./britannic";
import { carpathia } from "./carpathia";
import { concordia } from "./concordia";
import { crossover } from "./crossover";
import { empress } from "./empress";
import { fitzgerald } from "./fitzgerald";
import { heritage } from "./heritage";
import { icon } from "./icon";
import { legend } from "./legend";
import { wonder } from "./wonder";
import { lusitania } from "./lusitania";
import { normandie } from "./normandie";
import { storstad } from "./storstad";
export {
  arizona,
  ARIZONA_BOMB,
  ARIZONA_DECKS,
  ARIZONA_LIVERIES,
  ARIZONA_MASTS,
  ARIZONA_SUPERSTRUCTURE,
  ARIZONA_TURRETS,
} from "./arizona";
import { olympic } from "./olympic";
import { poseidon } from "./poseidon";
import { titanic } from "./titanic";
import { triumph } from "./triumph";
import { endurance } from "./endurance";
import { doria } from "./doria";
import { stockholm } from "./stockholm";
import { elizabeth } from "./elizabeth";
import { mary } from "./mary";
import { vasa } from "./vasa";
import { lexington } from "./lexington";
import { felicity } from "./felicity";
import { winterhaven } from "./winterhaven";
export {
  tokio,
  TOKIO_DECKS,
  TOKIO_HOUSE,
  TOKIO_LIVERIES,
  TOKIO_SUPERSTRUCTURE,
} from "./tokio";
import { tokio } from "./tokio";
import { revenge } from "./revenge";
import { arabia } from "./arabia";
import { icecream } from "./icecream";
import type { ShipId, ShipSpec, WreckId } from "./types";

export type * from "./types";
export { arabia, ARABIA_DECKS, ARABIA_LIVERIES } from "./arabia";
export { icecream, ICECREAM_DECKS, ICECREAM_LIVERIES } from "./icecream";
export {
  revenge,
  REVENGE_DECKS,
  REVENGE_LIVERIES,
  REVENGE_TIMES,
} from "./revenge";
export { titanic, TITANIC_BOATS } from "./titanic";
export {
  olympic,
  OLYMPIC_DECKS,
  OLYMPIC_HIT_T,
  OLYMPIC_LIVERIES,
} from "./olympic";
export {
  lusitania,
  LUSITANIA_BOATS,
  LUSITANIA_DECKS,
  LUSITANIA_LIVERIES,
  type LusitaniaBoat,
} from "./lusitania";
export {
  empress,
  EMPRESS_BH,
  EMPRESS_DECKS,
  EMPRESS_HIT_X,
  EMPRESS_HOLE_M2,
  EMPRESS_LIVERIES,
} from "./empress";
export {
  storstad,
  STORSTAD_BH,
  STORSTAD_DECKS,
  STORSTAD_LIVERIES,
} from "./storstad";
export {
  fitzgerald,
  FITZGERALD_BOATS,
  FITZGERALD_CARGO_T,
  FITZGERALD_DECKS,
  FITZGERALD_HATCHES,
  FITZGERALD_TANK_Y,
  type FitzgeraldBoat,
  type FitzgeraldHatch,
} from "./fitzgerald";
export {
  carpathia,
  CARPATHIA_AFTER_DECK,
  CARPATHIA_BOAT_DECK,
  CARPATHIA_BOAT_PLATFORM,
  CARPATHIA_BOATS,
  CARPATHIA_BRIDGE_DECK,
  CARPATHIA_BRIDGE_HOUSE,
  CARPATHIA_DECKS,
  CARPATHIA_FUNNEL_PAINT,
  CARPATHIA_FUNNEL_PAINTS,
  CARPATHIA_HIT_T,
  CARPATHIA_LIVERIES,
  CARPATHIA_MASTS,
  CARPATHIA_STERN_HOUSE,
  CARPATHIA_SUPERSTRUCTURE,
  CARPATHIA_WELLS,
  CARPATHIA_WING_Y,
  type CarpathiaBoat,
} from "./carpathia";
export {
  britannic,
  BRITANNIC_BOATS,
  BRITANNIC_DECKS,
  BRITANNIC_LIVERIES,
  type BritannicBoat,
} from "./britannic";
export {
  concordia,
  CONCORDIA_BOATS,
  CONCORDIA_DECKS,
  CONCORDIA_LIVERIES,
  type ConcordiaBoat,
} from "./concordia";
export {
  poseidon,
  POSEIDON_BOATS,
  POSEIDON_DECKS,
  POSEIDON_LIVERIES,
  type PoseidonBoat,
} from "./poseidon";
export {
  triumph,
  TRIUMPH_BOATS,
  TRIUMPH_DECKS,
  TRIUMPH_LIVERIES,
  TRIUMPH_PIER,
  TRIUMPH_TIMES,
  type TriumphBoat,
} from "./triumph";
export {
  icon,
  AQUADOME,
  ICON_BOATS,
  ICON_DECKS,
  ICON_LIVERIES,
  ICON_SUPERSTRUCTURE,
  ICON_CLASS,
  iconBox,
  iconComp,
  isIconClass,
  type IconBoat,
  type IconClassId,
} from "./icon";
export { legend, LEGEND_LIVERIES } from "./legend";
export {
  wonder,
  AQUATHEATER,
  BOARDWALK,
  CENTRAL_PARK,
  ULTIMATE_ABYSS,
  WONDER_BOATS,
  WONDER_BRIDGE,
  WONDER_DECKS,
  WONDER_LIVERIES,
  WONDER_MAX_BEAM,
  WONDER_OVERHANG_M,
  WONDER_SUPERSTRUCTURE,
  wonderBox,
  wonderComp,
  wonderDeckZ,
  type WonderBoat,
} from "./wonder";
export {
  heritage,
  HERITAGE_BH,
  HERITAGE_DECKS,
  HERITAGE_HIT_X,
  HERITAGE_HOLE_M2,
} from "./heritage";
export {
  asphalt,
  ASPHALT_BH,
  ASPHALT_BULB_TIP_X,
  ASPHALT_DECKS,
  ASPHALT_LIVERIES,
} from "./asphalt";
export {
  normandie,
  NORMANDIE_DECKS,
  NORMANDIE_HOSES,
  NORMANDIE_LIVERIES,
  NORMANDIE_SUPERSTRUCTURE,
} from "./normandie";

export {
  endurance,
  ENDURANCE_BOATS,
  ENDURANCE_CLOCK_LAPSE,
  ENDURANCE_DECKS,
  ENDURANCE_ICE_PACE,
  ENDURANCE_LIVERIES,
  ENDURANCE_RELEASE_T,
  ENDURANCE_TIMES,
} from "./endurance";
export {
  doria,
  A_DECK_DOWN_M2_PER_M,
  DORIA_BH,
  DORIA_CLOCK_LAPSE,
  DORIA_DECKS,
  DORIA_GM,
  DORIA_HIT_X,
  DORIA_HOLE_M2,
  DORIA_LIVERIES,
  DORIA_TANK_Y,
  DORIA_TIMES,
} from "./doria";
export {
  stockholm,
  STOCKHOLM_BH,
  STOCKHOLM_DECKS,
  STOCKHOLM_LIVERIES,
} from "./stockholm";
export {
  elizabeth,
  ELIZABETH_CLOCK_LAPSE,
  ELIZABETH_DECKS,
  ELIZABETH_HOSES,
  ELIZABETH_LIVERIES,
  ELIZABETH_SUPERSTRUCTURE,
  ELIZABETH_TIMES,
} from "./elizabeth";
export { mary, MARY_DECKS, MARY_LIVERIES, MARY_SUPERSTRUCTURE } from "./mary";
export {
  vasa,
  VASA_DECKS,
  VASA_GUNPORTS,
  VASA_LIVERIES,
  VASA_SUPERSTRUCTURE,
} from "./vasa";
export {
  lexington,
  LEXINGTON_DECKS,
  LEXINGTON_LIVERIES,
  LEXINGTON_SUPERSTRUCTURE,
  LEXINGTON_TIMES,
} from "./lexington";
export {
  felicity,
  FELICITY_DECKS,
  FELICITY_LIVERIES,
  FELICITY_SUPERSTRUCTURE,
  FELICITY_TIMES,
  FELICITY_TOW,
} from "./felicity";
export {
  winterhaven,
  WINTERHAVEN_DECKS,
  WINTERHAVEN_LAKE_DEPTH_M,
  WINTERHAVEN_LIVERIES,
  WINTERHAVEN_PLUGGED,
  WINTERHAVEN_SUPERSTRUCTURE,
  WINTERHAVEN_TIMES,
  WINTERHAVEN_WINDOWS,
} from "./winterhaven";

/** Every ship the game knows, in the order the title screen lists them. */
export const SHIP_IDS = [
  "titanic",
  "olympic",
  "lusitania",
  "empress",
  "storstad",
  "fitzgerald",
  "carpathia",
  "britannic",
  "concordia",
  "poseidon",
  "triumph",
  "icon",
  "legend",
  "wonder",
  "heritage",
  "asphalt",
  "normandie",
  "arizona",
  "endurance",
  "doria",
  "stockholm",
  "elizabeth",
  "mary",
  "vasa",
  "lexington",
  "felicity",
  "winterhaven",
  "tokio",
  "revenge",
  "arabia",
  "icecream",
] as const satisfies readonly ShipId[];
/** Every ShipId is in SHIP_IDS: this fails to compile if one is missing. */
const ALL_SHIP_IDS: [Exclude<ShipId, (typeof SHIP_IDS)[number]>] extends [never]
  ? true
  : never = true;
void ALL_SHIP_IDS;

/**
 * The ships with no wreck of their own (`ShipSpec.noWreck`): exactly what
 * `WreckId` leaves out of `ShipId`. A test checks it against each ship's
 * `noWreck`, and this fails to compile if `WreckId` disagrees with it.
 */
export const NO_WRECK_IDS = [
  "storstad",
  "icon",
  "legend",
  "wonder",
  "asphalt",
  "stockholm",
] as const satisfies readonly ShipId[];
type NoWreckId = (typeof NO_WRECK_IDS)[number];
const WRECK_ID_MATCHES: [WreckId] extends [Exclude<ShipId, NoWreckId>]
  ? [Exclude<ShipId, NoWreckId>] extends [WreckId]
    ? true
    : never
  : never = true;
void WRECK_ID_MATCHES;

/** Every ship the game knows, by id. */
export const SHIPS: Record<ShipId, ShipSpec> = {
  titanic,
  olympic,
  lusitania,
  empress,
  storstad,
  fitzgerald,
  carpathia,
  britannic,
  concordia,
  poseidon,
  triumph,
  icon,
  legend,
  wonder,
  heritage,
  asphalt,
  normandie,
  arizona,
  endurance,
  doria,
  stockholm,
  elizabeth,
  mary,
  vasa,
  lexington,
  felicity,
  winterhaven,
  tokio,
  revenge,
  arabia,
  icecream,
};

/**
 * Every ship with a wreck of her own (a story), in SHIP_IDS order: the
 * wreck tray's list. A ship with `noWreck` (the Icon of the Seas, the
 * Legend of the Seas, the Wonder of the Seas) is not one.
 */
export const WRECK_IDS: readonly WreckId[] = SHIP_IDS.filter(
  (id): id is WreckId => !SHIPS[id].noWreck
);

/** Whether `v` names a ship with a wreck of her own (a save's `wreck`). */
export function isWreckId(v: unknown): v is WreckId {
  return (WRECK_IDS as readonly unknown[]).includes(v);
}

/** The story a ship plays with no wreck chosen: her own, or (a ship with no
 *  wreck: `noWreck`) the one she plays by default. */
export function defaultWreckOf(id: ShipId): WreckId {
  // (An id from outside the game, never a ship's: no story but its own.)
  const spec: ShipSpec | undefined = SHIPS[id];
  return spec?.noWreck?.story ?? (id as WreckId);
}

export function getShip(id: ShipId): ShipSpec {
  return SHIPS[id];
}

/**
 * A ship with no funnels has no boilers: no steam, steam engines' hum,
 * falling funnel or steam whistle in a steamship's story. Her sounds follow
 * this, never her id (the Vasa, who sails, and the $1 Yacht, who motors).
 */
export function hasNoSteam(ship: Pick<ShipSpec, "funnels">): boolean {
  return ship.funnels.length === 0;
}

/**
 * A ship with no funnels and no motors sails (the Vasa): her captions
 * follow this, never her id.
 */
export function isSailingShip(
  ship: Pick<ShipSpec, "funnels" | "motorBoat">
): boolean {
  return hasNoSteam(ship) && ship.motorBoat !== true;
}

const crossovers = new Map<string, ShipSpec>();

/**
 * Ship `id` in the story of ship `wreck` (any ship in any wreck): her own
 * spec when `wreck` is hers or missing, else the crossover (one object
 * per pair, so it can be compared and cached by identity). A ship with no
 * wreck of her own (`noWreck`) with none chosen, or her own id, plays her
 * default story (`defaultWreckOf`): she is never played in her own spec.
 */
export function specFor(id: ShipId, wreck?: WreckId | null): ShipSpec {
  const story = !wreck || wreck === id ? defaultWreckOf(id) : wreck;
  if (story === id) return SHIPS[id];
  const key = `${id}>${story}`;
  let spec = crossovers.get(key);
  if (!spec) {
    spec = crossover(SHIPS[id], SHIPS[story]);
    crossovers.set(key, spec);
  }
  return spec;
}
