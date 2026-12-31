import type { WonkRule } from "./types";

export const gnomes: WonkRule = {
  name: "Car-ry on!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
