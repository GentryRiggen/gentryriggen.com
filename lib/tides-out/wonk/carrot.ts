import type { WonkRule } from "./types";

export const carrot: WonkRule = {
  name: "Car-rot!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
