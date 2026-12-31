import type { Land, Level } from "../types";
import { bricks } from "./bricks";
import { frogs } from "./frogs";
import { maze } from "./maze";
import { placeStep, placeWorld } from "./place";
import { platform } from "./platform";
import { snake } from "./snake";
import { space } from "./space";
import {
  BRICKS,
  FROGS,
  LAND_LINE,
  MAZE,
  PLACE,
  PLATFORM,
  saidIn,
  SNAKE,
  SPACE,
} from "./words";

export type { ArcadeWorld, Box, Mat } from "./bits";

const heard = (level: Level, words: object): Level => ({
  ...level,
  says: saidIn(words),
});

/** The last land to open: every level is another kind of game. */
export const arcade: Land = {
  id: "arcade",
  name: "Inside the Arcade",
  line: LAND_LINE,
  weight: 1,
  world: placeWorld,
  step: placeStep,
  says: saidIn(PLACE),
  levels: [
    heard(frogs, FROGS),
    heard(snake, SNAKE),
    heard(space, SPACE),
    heard(platform, PLATFORM),
    heard(bricks, BRICKS),
    heard(maze, MAZE),
  ],
};
