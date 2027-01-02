import type {
  BufferGeometry,
  DepthTexture,
  Material,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  WebGLRendererParameters,
  WebGLRenderTarget,
} from "three";
import type { Pose, Room } from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/types";

/**
 * How a room looks. The rules have the room as data; this draws it. A real
 * look (components/tattletale/rooms) is one of these, and nothing else in the
 * game changes.
 */
export interface Look {
  /** The room, and its lights. Nothing in it moves. */
  readonly group: Object3D;
  /** Once all of it has come. Nothing is drawn or photographed before. */
  readonly ready?: Promise<void>;
  /**
   * What the things made in code are made of (`craft/mesh`), Gran too, so
   * that they sit in this room's light.
   */
  stuff(): Material;
  /**
   * Its own things. Standing on y 0 with the middle at 0, its front to +z,
   * in metres: as big as `reachOf` and `tallOf` say. One mesh: with more than
   * one stuff, groups and a list of materials. The shape is shared between
   * all of a kind, and the materials belong to this one mesh.
   */
  thing?(kind: KindId): Mesh<BufferGeometry, Material | Material[]>;
  /**
   * The address of a small picture of a thing, for the row along the bottom:
   * square, with nothing behind it. Without it one is taken of `thing`.
   */
  picture?(kind: KindId): string;
  /**
   * A thing has been put there: how much of the room's light gets to it, if
   * that is worked out ahead. Called with the thing's own material.
   */
  stand?(material: Material | Material[], at: Pose, tall: number): void;
  /**
   * Take away the walls with these names: "far", "near", "west", "east" and
   * "ceiling" for the outside ones, and the `id` of any solid that `isWall`.
   * All the others are there.
   */
  open(gone: ReadonlySet<string>): void;
  /**
   * Draws the picture, if it has its own way to: `to` the screen (null) or to
   * somewhere else, as it would be on the screen (sRGB, lit and toned the
   * same). Without it: gl.render(scene, camera).
   */
  draw?(
    gl: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    to: WebGLRenderTarget | null,
    how: Shown
  ): void;
  /** How far off everything was in the last picture on the screen. */
  readonly depth?: DepthTexture | null;
  /** Something has moved: the shadows are old. */
  moved?(): void;
  /** So many dots, across and up. */
  resize?(w: number, h: number): void;
  /** Time goes by: for a fire, or steam. True if it should be drawn for it. */
  update?(dt: number, isCalm: boolean): boolean;
  dispose(): void;
}

/** What a picture is for. */
export interface Shown {
  /**
   * "place" close up, while you fit yourself in. "house" from outside.
   * "eyes" through somebody's own. "window" the small one in the corner.
   * "photo" the one to keep. "count" the small ones that the mark is read
   * from: the same light and colours, and nothing soft, grainy or glowing.
   */
  as: "place" | "house" | "eyes" | "window" | "photo" | "count";
  /** How far off what matters is, in metres. */
  focus: number;
}

export interface LookMaker {
  /** What it needs of the canvas. */
  readonly gl: WebGLRendererParameters;
  make(room: Room, gl: WebGLRenderer): Look;
}

/** A mesh that is not there for the photo's count of who is whose. */
export const SEE_THROUGH = "isSeeThrough";

export type { BufferGeometry };

/** A picture of it all, however this room is drawn. */
export function shoot(
  look: Look,
  gl: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  to: WebGLRenderTarget | null,
  how: Shown
): void {
  if (look.draw) {
    look.draw(gl, scene, camera, to, how);
    return;
  }
  gl.setRenderTarget(to);
  if (to) gl.clear();
  gl.render(scene, camera);
}
