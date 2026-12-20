// What the 3D scene and the page's buttons and fingers share. The scene
// fills these in as it mounts; the page calls them. A plain object (no
// React state), so a finger moving at 60 Hz never re-renders the page.
import type { PartId } from "@/lib/wingworks/parts/types";

export interface SocketPick {
  owner: string;
  socket: string;
}

export interface HangarBridge {
  /** Camera buttons (HangarCamera). */
  zoomIn?: () => void;
  zoomOut?: () => void;
  resetView?: () => void;
  /** The free socket nearest a screen point, for a part held there. */
  pickSocket?: (
    clientX: number,
    clientY: number,
    part: PartId
  ) => SocketPick | null;
  /** The placed part under a screen point. */
  pickPart?: (clientX: number, clientY: number) => string | null;
  /** Asks the scene for a frame (the canvas renders on demand). */
  invalidate?: () => void;
  /** Last time a finger or the mouse did anything (performance.now()). */
  lastTouch: number;
  /** A finger is holding a part (the turntable stays still). */
  holding: boolean;
}

export function createBridge(): HangarBridge {
  return { lastTouch: 0, holding: false };
}

export function touched(bridge: HangarBridge): void {
  bridge.lastTouch = typeof performance === "undefined" ? 0 : performance.now();
  bridge.invalidate?.();
}

/** Notes whether a finger is holding a part (the turntable waits). */
export function setHolding(bridge: HangarBridge, on: boolean): void {
  bridge.holding = on;
}
