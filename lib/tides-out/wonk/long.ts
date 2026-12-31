import type { WonkRule } from "./types";

export const long: WonkRule = {
  name: "Looooong!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
