import type { BufferGeometry, Material, Object3D, WebGLRenderer } from "three";
import type { Pose, Room } from "@/lib/tattletale/inside/types";

/**
 * How a room looks. The rules have the room as data; this draws it. A real
 * look (components/tattletale/rooms) is one of these, and nothing else in the
 * game changes.
 */
export interface Look {
  /** The room, and its lights. Nothing in it moves. */
  readonly group: Object3D;
  /** What a thing is made of, so that it sits in this room's light. */
  stuff(): Material;
  /**
   * A thing has been put there: how much of the room's light gets to it, if
   * that is worked out ahead. Called with the thing's own material.
   */
  stand?(material: Material, at: Pose, tall: number): void;
  /** Take away the walls with these names: the outer four too. */
  open(gone: ReadonlySet<string>): void;
  dispose(): void;
}

export type MakeLook = (room: Room, gl: WebGLRenderer) => Look;

/** A mesh that is not there for the photo's count of who is whose. */
export const SEE_THROUGH = "isSeeThrough";

export type { BufferGeometry };
