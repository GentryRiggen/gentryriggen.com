import { dice } from "../math";
import { makePlace } from "./place";
import type { Level } from "./types";

/**
 * Six jokes on the Moon. Each breaks another rule of what a driving game is:
 * the road ends, the flag runs, the road is food, do not honk, first is last,
 * and it was on your head all along.
 */
/** The flag is behind her from the start; the way to it is off the end. */
const step1: Level = {
  id: "moon-1",
  name: "One small step",
  line: "The flag is just past the end of the road. Off you go!",
  won: [
    "It was right behind you the whole time!",
    "One small step for car. One giant splat for gnome kind.",
  ],
  oops: ["Not that side! The end. Go off the end!"],
  says: ["Wheee! You fell all the way round the Moon!"],
  wonk: "legs",
  quick: 12,
  world(seed) {
    const roll = dice(seed);
    const side = roll() < 0.5 ? -1 : 1;
    const end = 178;
    const gnome = 26 + 32 * roll();
    return makePlace({
      start: { x: 0, z: 0, yaw: 0 },
      floor: -26,
      decks: [
        { x: -26, z: 0, long: 74, wide: 34, y: 0 },
        { x: 40, z: 0, long: 66, wide: 22, y: 0 },
        { x: 92, z: side * 4, long: 42, wide: 22, y: 2.5, rise: 5 },
        { x: 148, z: side * 8, long: 60, wide: 24, y: 0 },
        { x: gnome, z: side * -17, long: 15, wide: 16, y: -0.6 },
      ],
      things: [
        { id: "endsign", x: end - 7, z: side * 8 - 9, yaw: Math.PI, r: 1 },
        { id: "endsign", x: end - 7, z: side * 8 + 9, yaw: Math.PI, r: 1 },
        ...[-1, 0, 1, 2].map((i) => ({
          id: "mooner",
          x: 60 + i * 26,
          z: (i % 2 ? 1 : -1) * 9 + (i > 0 ? side * 6 : 0),
          yaw: 0,
          size: 1.2,
        })),
      ],
      flag: { x: -44, z: 0 },
      gnome: { x: gnome, z: side * -19 },
    });
  },
  fell(r) {
    // Off the end, and round: out of the sky, over where she began.
    if (r.d.x < 150) return false;
    r.q.n.round = 1;
    r.say("Wheee! You fell all the way round the Moon!");
    r.noise("whoosh");
    const { vx } = r.d;
    r.put(-64, 74, 0, 0);
    r.d.vx = Math.min(16, Math.max(8, vx * 0.3));
    r.d.vy = -14;
    return true;
  },
};

export const MOON_LEVELS: readonly Level[] = [step1];
