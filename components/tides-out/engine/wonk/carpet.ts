import { Group } from "three";
import type { MakeWonk } from "./types";

export const carpet: MakeWonk = () => ({
  root: new Group(),
  hides: [],
  update() {},
  dispose() {},
});
