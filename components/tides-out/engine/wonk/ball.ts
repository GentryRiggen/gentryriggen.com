import { Group } from "three";
import type { MakeWonk } from "./types";

export const ball: MakeWonk = () => ({
  root: new Group(),
  hides: [],
  update() {},
  dispose() {},
});
