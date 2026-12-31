import type { WonkRule } from "./types";

export const carpet: WonkRule = {
  name: "Car-pet!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
