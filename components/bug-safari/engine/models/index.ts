import type { BugId } from "@/lib/bug-safari/bugs";
import { isRareId } from "@/lib/bug-safari/rare";
import { paintRare } from "../rare";
import type { BugModel } from "../kit";
import * as beetles from "./beetles";
import * as backyard from "./backyard";
import * as desert from "./desert";
import * as fliers from "./fliers";
import * as glow from "./glow";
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
  earthworm: backyard.earthworm,
  gardenant: backyard.gardenant,
  earwig: backyard.earwig,
  centipede: backyard.centipede,
  millipede: backyard.millipede,
  slug: backyard.slug,
  housefly: backyard.housefly,
  molecricket: backyard.molecricket,
  inchworm: backyard.inchworm,
  shieldbug: backyard.shieldbug,
  thornbug: backyard.thornbug,
  acornweevil: backyard.acornweevil,
  mosquito: backyard.mosquito,
  scorpion: desert.scorpion,
  tarantula: desert.tarantula,
  fogbeetle: desert.fogbeetle,
  velvetmite: desert.velvetmite,
  honeypotant: desert.honeypotant,
  antlion: desert.antlion,
  dungbeetle: desert.dungbeetle,
  jewelbeetle: desert.jewelbeetle,
  whirligig: desert.whirligig,
  waterboatman: desert.waterboatman,
  dragonflynymph: desert.dragonflynymph,
  waterscorpion: desert.waterscorpion,
  springtail: desert.springtail,
  rosymaplemoth: glow.rosymaplemoth,
  elephanthawkmoth: glow.elephanthawkmoth,
  atlasmoth: glow.atlasmoth,
  cockchafer: glow.cockchafer,
  lacewing: glow.lacewing,
  glowworm: glow.glowworm,
  headlightbeetle: glow.headlightbeetle,
  railroadworm: glow.railroadworm,
  leafinsect: glow.leafinsect,
  deadleafbutterfly: glow.deadleafbutterfly,
  tortoisebeetle: glow.tortoisebeetle,
  peacockspider: glow.peacockspider,
  wolfspider: glow.wolfspider,
};

export function buildBug(id: BugId, isRare = false): BugModel {
  const model = BUILDERS[id]();
  if (isRare && isRareId(id)) paintRare(id, model);
  return model;
}
