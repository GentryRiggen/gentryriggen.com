import type { WonkRule } from "./types";

export const legs: WonkRule = {
  name: "Leg day!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
