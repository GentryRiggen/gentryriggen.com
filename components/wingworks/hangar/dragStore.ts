// The part a finger is holding, shared by the page (tray, bin, the picture
// under the finger) and the scene (socket dots, the green or red ghost).
import { createStore, type StoreApi } from "zustand/vanilla";
import type { Vec3 } from "@/lib/wingworks/math";
import type { PartId } from "@/lib/wingworks/parts/types";
import type { SocketPick } from "./bridge";

export interface DragState {
  /** "part": a new part from the tray; "move": a placed part to the bin. */
  kind: "part" | "move" | null;
  part: PartId | null;
  /** The placed part being carried to the bin. */
  uid: string | null;
  x: number;
  y: number;
  target: SocketPick | null;
  overBin: boolean;
  /** A tile was tapped: show where that part can go for a moment. */
  peek: PartId | null;
  /** The last join, for its spark (plane-local point, a counter). */
  join: { at: Vec3; n: number } | null;
}

export type DragStore = StoreApi<DragState>;

export const IDLE_DRAG: Omit<DragState, "peek" | "join"> = {
  kind: null,
  part: null,
  uid: null,
  x: 0,
  y: 0,
  target: null,
  overBin: false,
};

export function createDragStore(): DragStore {
  return createStore<DragState>()(() => ({
    ...IDLE_DRAG,
    peek: null,
    join: null,
  }));
}
