import type { Field } from "../types";
import { sample } from "./state";

export { shapeAhead } from "./bare";
export {
  createField,
  layLand,
  layRock,
  putBack,
  sample,
  settleAt,
  underOf,
  wakeSlide,
} from "./state";
export { blast, brush, isTooHard, shapeTo, surfaceOf } from "./tools";
export { Water, type WaterEvent } from "./water";

/** The ground, smooth between cells. */
export const heightAt = (field: Field, x: number, z: number): number =>
  sample(field.ground, x, z);
/** The top of whatever is there: ground, lava or water. */
export const levelAt = (field: Field, x: number, z: number): number =>
  sample(field.ground, x, z) +
  sample(field.water, x, z) +
  sample(field.lava, x, z);
export const waterAt = (field: Field, x: number, z: number): number =>
  sample(field.water, x, z);
