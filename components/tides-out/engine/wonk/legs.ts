import { Group } from "three";
import type { MakeWonk } from "./types";

export const legs: MakeWonk = () => ({
  root: new Group(),
  hides: [],
  update() {},
  dispose() {},
});
