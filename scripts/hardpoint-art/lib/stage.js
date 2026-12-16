import * as THREE from "three";
import { makeStage, studio } from "/models/studio.js";
import { buildWalker, buildPilot, plate } from "/models/mech.js";
import * as people from "/models/people.js";
import * as units from "/lib/units.js";
import * as rivals from "/models/rivals.js";
import * as orders from "/lib/orders.js";
window.THREE = THREE;
window.kit = {
  buildWalker,
  buildPilot,
  plate,
  ...people,
  ...units,
  ...rivals,
  ...orders,
};
Object.assign(window, { makeStage, studio, ready: true });
