import type { WonkRule } from "./types";

export const magnet: WonkRule = {
  name: "Sticky!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
