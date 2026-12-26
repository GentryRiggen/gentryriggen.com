import type { BugId } from "@/lib/bug-safari/bugs";
import type { BugModel } from "../kit";
import * as beetles from "./beetles";
import * as fliers from "./fliers";
import * as shore from "./shore";
import * as walkers from "./walkers";

export const BUILDERS: Readonly<Record<BugId, () => BugModel>> = {
  ladybug: beetles.ladybug,
  stagbeetle: beetles.stagbeetle,
  divingbeetle: beetles.divingbeetle,
  firefly: beetles.firefly,
  hercules: beetles.hercules,
  giraffeweevil: beetles.giraffeweevil,
  monarch: fliers.monarch,
  morpho: fliers.morpho,
  lunamoth: fliers.lunamoth,
  bumblebee: fliers.bumblebee,
  dragonfly: fliers.dragonfly,
  globeskimmer: fliers.globeskimmer,
  damselfly: fliers.damselfly,
  grasshopper: walkers.grasshopper,
  cricket: walkers.cricket,
  mantis: walkers.mantis,
  orchidmantis: walkers.orchidmantis,
  strider: walkers.strider,
  caddisfly: walkers.caddisfly,
  pillbug: walkers.pillbug,
  snail: walkers.snail,
  hermitcrab: walkers.hermitcrab,
  fiddlercrab: shore.fiddlercrab,
  sandhopper: shore.sandhopper,
  tigerbeetle: shore.tigerbeetle,
  jumpingspider: walkers.jumpingspider,
  orbweaver: walkers.orbweaver,
  stickinsect: walkers.stickinsect,
  cicada: walkers.cicada,
  leafcutter: walkers.leafcutter,
};

export function buildBug(id: BugId): BugModel {
  return BUILDERS[id]();
}
