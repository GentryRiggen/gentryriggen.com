import type { WonkRule } from "./types";

export const pogo: WonkRule = {
  name: "Boing!",
  on: [],
  off: [],
  step: (_w, _state, drive) => drive(),
};
