import { Group } from "three";
import type { MakeWonk } from "./types";

export const long: MakeWonk = () => ({
  root: new Group(),
  hides: [],
  update() {},
  dispose() {},
});
