import type {
  BufferGeometry,
  IUniform,
  Mesh,
  Object3D,
  ShaderMaterial,
} from "three";
import type { RoomId } from "@/lib/tattletale/types";
import type { Craft } from "../../craft/mesh";

/** How things are just now, for what moves by itself. */
export interface Now {
  time: number;
  dt: number;
  /** Which of the six nights it is, and whether it changes at once. */
  night: number;
  isNow: boolean;
  /** How far the picture leans, in radians: what is level turns with it. */
  lean: number;
  isCalm: boolean;
}

/** What moves by itself: the sea, the sky, lamps, gulls. */
export interface Live {
  group: Object3D;
  step(now: Now): void;
  /** How far the lamp of that room has swung, along. */
  swung(room: RoomId): number;
  /** Fewer and plainer, on a device that can't keep up. */
  goPlain(): void;
}

export interface Kit {
  /** Makes a mesh of a craft, in the set's own stuff. */
  piece(
    craft: Craft,
    as?: "thing" | "set" | "cloth"
  ): Mesh<BufferGeometry, ShaderMaterial>;
  /** The weather's uniforms, and the picture's height in dots. */
  air: Readonly<Record<string, IUniform>>;
  scale: IUniform;
  /** What the set is lit with: rooms, lamps and the detail texture. */
  set: Readonly<Record<string, IUniform>>;
}
