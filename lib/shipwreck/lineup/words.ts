/**
 * The line-up card's words: a size in metres and feet, and a comparison a
 * young child can picture ("Almost as long as 3 football fields"). Every
 * number comes from the ship data or `landmarks.ts`.
 */

import { getShip, SHIP_IDS, type ShipSpec } from "@/lib/shipwreck/ships";
import {
  fullNameOf,
  MADE_UP,
  SAILING_TODAY,
} from "@/lib/shipwreck/ships/names";
import { landmark } from "./landmarks";
import { lineupShips, type LineupItem, type LineupMode } from "./layout";

const FT = 0.3048;
/** Under this share of a football field, she is not "almost half" of one. */
const LITTLE_SHARE = 0.4;

export interface CardWords {
  title: string;
  lines: string[];
  madeUp: boolean;
}

/** "as" (about right), "almost" (a little short) or "more" (a little over). */
export interface Amount {
  how: "as" | "almost" | "more";
  n: string;
}

/** A ratio as a child would say it: to the nearest half under ten, whole
 *  numbers from ten up. */
export function amountWords(ratio: number): Amount {
  const big = ratio >= 10;
  const r = big ? Math.round(ratio) : Math.max(0.5, Math.round(ratio * 2) / 2);
  const near = big ? 0.25 : 0.05;
  const how =
    Math.abs(ratio - r) <= near + 1e-9 ? "as" : ratio < r ? "almost" : "more";
  const whole = Math.floor(r);
  const n =
    r === whole ? String(r) : whole === 0 ? "half" : `${whole} and a half`;
  return { how, n };
}

function withCommas(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function metresWords(m: number): string {
  return `${withCommas(Math.round(m))} metres`;
}

export function feetWords(m: number): string {
  return `${withCommas(Math.round(m / FT))} feet`;
}

function both(m: number): string {
  return `${metresWords(m)} (${feetWords(m)})`;
}

function plural(a: Amount, one: string, many: string): string {
  return a.n === "1" ? one : many;
}

/** "Almost as long as 3 football fields." */
function asLongAs(
  ratio: number,
  one: string,
  many: string,
  tail = "",
  dim: "long" | "tall" = "long"
): string {
  const a = amountWords(ratio);
  // Under one (the 44 m Endurance, 1.44): "half a football field".
  const thing =
    a.n === "half"
      ? `half a ${one}${tail}`
      : `${a.n} ${plural(a, one, many)}${tail}`;
  const more = dim === "long" ? "longer" : "taller";
  if (a.how === "more") return `A bit ${more} than ${thing}.`;
  return `${a.how === "almost" ? "Almost as" : "As"} ${dim} as ${thing}.`;
}

/** "The Titanic is almost as long as 9 of them" (or "of her"). */
function titanicIs(sizeM: number, tail = "", them = "them"): string {
  const titanic = getShip("titanic");
  const a = amountWords(titanic.loa / sizeM);
  if (a.how === "more")
    return `The ${titanic.name} is a bit longer than ${a.n} of ${them}${tail}.`;
  return `The ${titanic.name} is ${a.how === "almost" ? "almost " : ""}as long as ${a.n} of ${them}${tail}.`;
}

/**
 * Whether she is the longest ship in the game (by length overall; ties
 * count: the Icon and the Legend, sisters at 364.75 m).
 */
export function isLongestInGame(spec: Pick<ShipSpec, "loa">): boolean {
  return spec.loa >= Math.max(...SHIP_IDS.map((id) => getShip(id).loa));
}

/** What a real ship sailing today says (R6): she has never sunk. Only the
 *  longest in the game calls herself the biggest; one nearly as long (the
 *  Wonder's 362 m against the Icon's 365 m, within 3%) says so. */
export function sailingTodayLine(spec: Pick<ShipSpec, "loa">): string {
  const today = "She is sailing today and has never sunk.";
  if (isLongestInGame(spec))
    return `The biggest ship in the game, and one of the biggest in the world. ${today}`;
  const longest = SHIP_IDS.map((id) => getShip(id)).reduce((a, b) =>
    b.loa > a.loa ? b : a
  );
  return spec.loa >= 0.97 * longest.loa
    ? `One of the biggest ships in the world, almost as long as the ${longest.name}. ${today}`
    : `One of the biggest ships in the world. ${today}`;
}

const field = landmark("field");
const bus = landmark("bus");
const esb = landmark("esb");

export function cardWords(item: LineupItem, mode: LineupMode): CardWords {
  if (item.kind === "ship" && item.shipId) {
    const spec = getShip(item.shipId);
    const madeUp = MADE_UP.has(spec.id);
    const lines: string[] = [];
    if (spec.id === "icecream")
      lines.push(
        "A made-up ship of waffle cone. The US Navy really had a floating ice cream factory, though!"
      );
    else if (madeUp)
      lines.push(
        "A made-up ship from a film: this is the game's size for her."
      );
    // A real ship sailing today (R6): she has never sunk.
    else if (SAILING_TODAY.has(spec.id)) lines.push(sailingTodayLine(spec));
    // The Carnival Triumph sails today under her new name (her R17).
    else if (spec.id === "triumph")
      lines.push(
        "She is still sailing today, with a new name: the Carnival Sunrise."
      );
    // The Queen Mary never sank (her R6): a hotel at Long Beach today.
    else if (spec.id === "mary")
      lines.push(
        "She never sank: she has been a hotel at Long Beach, California, since 1967."
      );
    // The Vasa (her R11): the oldest by far, and her museum today.
    else if (spec.id === "vasa")
      lines.push(
        `The oldest ship in the game: she sank in ${spec.year}, ${getShip("titanic").year - spec.year} years before the ${getShip("titanic").name}. Today she is in the Vasa Museum in Stockholm.`
      );
    // The Lexington (her R12): the game's first aircraft carrier.
    else if (spec.id === "lexington")
      lines.push(
        "The game's first aircraft carrier: planes took off and landed on her long, flat flight deck. She sank in the Coral Sea in 1942."
      );
    // The Tokio Express: the toy spill.
    else if (spec.id === "tokio")
      lines.push(
        "In 1997 a giant wave knocked 62 containers off her. One was full of toys: 4,756,940 pieces!"
      );
    // The Queen Anne's Revenge: the game's pirate ship.
    else if (spec.id === "revenge")
      lines.push(
        `The game's pirate ship: Blackbeard ran her onto a sandbar in North Carolina in ${spec.year}. Divers found her in 1996.`
      );
    // The Arabia: the one who was dug up.
    else if (spec.id === "arabia")
      lines.push(
        "A steamboat with two giant paddle wheels. She was found under a cornfield in 1987, and dug up with a digger!"
      );
    // The $1 Yacht: by far the littlest.
    else if (spec.id === "winterhaven")
      lines.push("The littlest boat in the game, bought for one dollar.");
    const play = field.playM ?? field.lengthM;
    // Too short to be "half a football field": how many of her fit on one.
    const isLittle = spec.loa / play < LITTLE_SHARE;
    if (mode === "stand") {
      lines.push(`Stood on her stern: ${both(spec.loa)} tall.`);
      if (isLittle)
        lines.push(
          asLongAs(
            spec.loa / bus.lengthM,
            "school bus",
            "school buses",
            " stood on end",
            "tall"
          )
        );
      else
        lines.push(
          asLongAs(
            spec.loa / play,
            "football field",
            "football fields",
            " stood on end",
            "tall"
          )
        );
      lines.push(
        `The Empire State Building is ${both(esb.roofM ?? esb.heightM)} to its roof.`
      );
    } else {
      lines.push(`${both(spec.loa)} long.`);
      lines.push(
        isLittle
          ? `${Math.floor(play / spec.loa)} of her would fit along a football field. ${titanicIs(spec.loa, "", "her")}`
          : asLongAs(spec.loa / play, "football field", "football fields")
      );
      lines.push(
        asLongAs(
          spec.loa / bus.lengthM,
          "school bus",
          "school buses",
          " in a row"
        )
      );
    }
    return { title: fullNameOf(spec), lines, madeUp };
  }

  switch (item.landmarkId) {
    case "esb": {
      const roof = esb.roofM ?? esb.heightM;
      const longest = lineupShips()[0];
      const lines = [
        `${both(esb.heightM)} to the tip of its mast.`,
        `${both(roof)} to its roof.`,
      ];
      if (longest && longest.loa < roof)
        lines.push(
          "Even the longest ship here, stood on end, would not reach its roof."
        );
      return { title: esb.name, lines, madeUp: false };
    }
    case "field": {
      const play = field.playM ?? field.lengthM;
      return {
        title: field.name,
        lines: [
          `100 yards (${metresWords(play)}) from goal line to goal line.`,
          `${both(field.lengthM)} with both end zones.`,
          titanicIs(play),
        ],
        madeUp: false,
      };
    }
    case "bus":
      return {
        title: bus.name,
        lines: [
          `About ${both(bus.lengthM)} long.`,
          titanicIs(bus.lengthM, " in a row"),
        ],
        madeUp: false,
      };
    case "whale": {
      const whale = landmark("whale");
      return {
        title: whale.name,
        lines: [
          `About ${both(whale.lengthM)} long: the biggest blue whales grow this long.`,
          asLongAs(whale.lengthM / bus.lengthM, "school bus", "school buses"),
          titanicIs(whale.lengthM),
        ],
        madeUp: false,
      };
    }
    default:
      return { title: item.name, lines: [], madeUp: false };
  }
}
