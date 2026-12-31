import { dice, TURN } from "../math";
import { makePlace } from "./place";
import {
  LEVEL_NUMBERS,
  LEVELS_IN,
  type Land,
  type LandId,
  type LevelId,
} from "./types";

/** A land with nothing in it yet, to be replaced. */
export function bareLand(id: LandId, name: string): Land {
  const numbers = LEVEL_NUMBERS.slice(0, LEVELS_IN[id]);
  return {
    id,
    name,
    line: "Nobody has built this one yet.",
    weight: 1,
    levels: numbers.map((n) => ({
      id: `${id}-${n}` as LevelId,
      name: `Level ${n}`,
      line: "There is the flag. Go and get it.",
      won: ["That was easy."],
      wonk: null,
      quick: 8,
      world: (seed) => {
        const roll = dice(seed);
        return makePlace({
          start: { x: 0, z: 0, yaw: 0 },
          shape: () => 0,
          edge: 180,
          flag: { x: 100, z: 0 },
          gnome: { x: 40 + 30 * roll(), z: 30 + 40 * roll() },
        });
      },
    })),
    world: () =>
      makePlace({
        start: { x: -76, z: 0, yaw: 0 },
        shape: () => 0,
        edge: 150,
        arches: numbers.map((n) => {
          const a = ((n - 1) / numbers.length) * TURN;
          return { n, x: 90 * Math.cos(a), z: 90 * Math.sin(a), yaw: a };
        }),
        doors: [{ to: "middle", x: -128, z: 0, yaw: Math.PI }],
        plinth: { x: 0, z: 0 },
      }),
  };
}
