import { createStore } from "zustand/vanilla";

/** What the scene tells the screen of the fight: the line up now. */
export const krakenStore = createStore<{ line: string | null }>(() => ({
  line: null,
}));

export function sayKraken(line: string | null): void {
  if (krakenStore.getState().line !== line) krakenStore.setState({ line });
}
