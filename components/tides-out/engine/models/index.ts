import type { DriverId, SecretId } from "@/lib/tides-out/ids";
import { DRIVER_IDS, SECRET_IDS } from "@/lib/tides-out/ids";
import { LANDMARK_IDS, type LandmarkId } from "@/lib/tides-out/landmarks";
import { rock, Sculpt, type Model } from "./kit";
import { buildItem, ITEM_IDS, type ItemId } from "./items";
import { buildProp } from "./props";
import { THIEF_SEAT } from "./rivals";

/** Everything that stands, lies or rides on the sea bed. */
export type { Model } from "./kit";
export { buildItem, buildProp, ITEM_IDS, THIEF_SEAT };
export type { ItemId };

const stub = (): Model => ({
  body: new Sculpt().add(rock(1), 0x888888).done(),
});
const stubs = <T extends string>(ids: readonly T[]) =>
  Object.fromEntries(ids.map((id) => [id, stub])) as Record<T, () => Model>;
export const buildLandmark: Record<LandmarkId, () => Model> =
  stubs(LANDMARK_IDS);
export const buildTopper: Record<SecretId, () => Model> = stubs(SECRET_IDS);
export const buildDriver: Record<DriverId, () => Model> = stubs(DRIVER_IDS);
