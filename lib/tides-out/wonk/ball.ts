import type { WonkRule } from "./types";

export const ball: WonkRule = {
  name: "Have a ball!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
