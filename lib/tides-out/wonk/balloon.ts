import type { WonkRule } from "./types";

export const balloon: WonkRule = {
  name: "Hiccups!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
