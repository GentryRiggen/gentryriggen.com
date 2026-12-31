import { Group } from "three";
import type { MakeWonk } from "./types";

export const snail: MakeWonk = () => ({
  root: new Group(),
  hides: [],
  update() {},
  dispose() {},
});
