import { Group } from "three";
import type { MakeWonk } from "./types";

export const carrot: MakeWonk = () => ({
  root: new Group(),
  hides: [],
  update() {},
  dispose() {},
});
