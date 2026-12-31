import type { LandmarkId } from "@/lib/tides-out/landmarks";
import { archreef, galleonribs, temple } from "./coral";
import { deeppool, lighthouse, plugrim } from "./home";
import type { Model } from "./kit";
import { buildDriver } from "./drivers";
import { buildItem, ITEM_IDS, type ItemId } from "./items";
import { buildProp } from "./props";
import { THIEF_SEAT } from "./rivals";
import { buildTopper } from "./toppers";
import { containers, crane, linerbow, linerstern } from "./wrecks";
import { basaltgate, geyser, lavabridge, smokerstack } from "./smokers";
import { frozenship, icearch, icesteps, snowman } from "./ice";
import { BONES_MODELS } from "./far/bones";
import { CITY_MODELS } from "./far/city";
import { AIRPORT_MODELS } from "./far/airport";
import { CANYON_MODELS } from "./far/canyon";
import { CASTLE_MODELS } from "./far/castle";
import { anchorstone, divingbell, jellygarden, whaleribs } from "./trench";

/** Everything that stands, lies or rides on the sea bed. */
export type { Model } from "./kit";
export { buildDriver, buildItem, buildProp, buildTopper, ITEM_IDS, THIEF_SEAT };
export type { ItemId };

export const buildLandmark: Record<LandmarkId, () => Model> = {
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
  geyser,
  smokerstack,
  basaltgate,
  lavabridge,
  icearch,
  frozenship,
  icesteps,
  snowman,
  whaleribs,
  divingbell,
  jellygarden,
  anchorstone,
  ...BONES_MODELS,
  ...CITY_MODELS,
  ...AIRPORT_MODELS,
  ...CANYON_MODELS,
  ...CASTLE_MODELS,
};
