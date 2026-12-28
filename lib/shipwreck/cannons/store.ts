import { createStore } from "zustand/vanilla";

/**
 * What the button and the scene tell each other (`cannons.ts`): the scene
 * says whether she can fire, the button asks, the sound listens. Outside
 * the playback store: a broadside is no part of a run.
 */
/** (And the parrot's squawk, 1.90: the same toy's sounds. The kraken's.) */
export type KrakenSound =
  | "kraken-bubbles"
  | "kraken-groan"
  | "kraken-rise"
  | "kraken-creak"
  | "kraken-thud"
  | "kraken-slap"
  | "kraken-whistle"
  | "kraken-rocket"
  | "kraken-hose";
export type CannonSound = "boom" | "splash" | "burst" | "squawk" | KrakenSound;

interface CannonState {
  /** Her guns are over the water, and nothing else is on the stage. */
  isReady: boolean;
  /** A broadside is rolling, or her crews are loading. */
  isBusy: boolean;
  /** Orders given: the scene fires when it goes up. */
  orders: number;
  /** Barrels burst since she came on the stage. */
  barrels: number;
}

export const cannonStore = createStore<CannonState>(() => ({
  isReady: false,
  isBusy: false,
  orders: 0,
  barrels: 0,
}));

export function fireCannons(): void {
  const s = cannonStore.getState();
  if (!s.isReady || s.isBusy) return;
  cannonStore.setState({ orders: s.orders + 1, isBusy: true });
}

/** Sets only what changed (the scene calls it each frame). */
export function setCannons(isReady: boolean, isBusy: boolean): void {
  const s = cannonStore.getState();
  if (s.isReady !== isReady || s.isBusy !== isBusy)
    cannonStore.setState({ isReady, isBusy });
}

type Listener = (sound: CannonSound, level: number) => void;
const listeners = new Set<Listener>();

export function onCannonSound(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function cannonSound(sound: CannonSound, level = 1): void {
  for (const l of listeners) l(sound, level);
}
