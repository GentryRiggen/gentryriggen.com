import type { WonkRule } from "./types";

export const snail: WonkRule = {
  name: "S-car-go!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
