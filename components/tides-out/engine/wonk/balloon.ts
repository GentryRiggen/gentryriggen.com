import { Group } from "three";
import type { MakeWonk } from "./types";

export const balloon: MakeWonk = () => ({
  root: new Group(),
  hides: [],
  update() {},
  dispose() {},
});
