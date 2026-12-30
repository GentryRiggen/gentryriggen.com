import { LANDMARK_IDS, type LandmarkId } from "@/lib/tides-out/landmarks";
import { archreef, galleonribs, temple } from "./coral";
import { deeppool, lighthouse, plugrim } from "./home";
import { rock, Sculpt, type Model } from "./kit";
import { buildDriver } from "./drivers";
import { buildItem, ITEM_IDS, type ItemId } from "./items";
import { buildProp } from "./props";
import { THIEF_SEAT } from "./rivals";
import { buildTopper } from "./toppers";
import { containers, crane, linerbow, linerstern } from "./wrecks";

/** Everything that stands, lies or rides on the sea bed. */
export type { Model } from "./kit";
export { buildDriver, buildItem, buildProp, buildTopper, ITEM_IDS, THIEF_SEAT };
export type { ItemId };

const stub = (): Model => ({
  body: new Sculpt().add(rock(1), 0x888888).done(),
});
const stubs = <T extends string>(ids: readonly T[]) =>
  Object.fromEntries(ids.map((id) => [id, stub])) as Record<T, () => Model>;
export const buildLandmark: Record<LandmarkId, () => Model> = {
  ...stubs(LANDMARK_IDS),
  lighthouse,
  plugrim,
  deeppool,
  temple,
  archreef,
  galleonribs,
  linerbow,
  linerstern,
  containers,
  crane,
};
