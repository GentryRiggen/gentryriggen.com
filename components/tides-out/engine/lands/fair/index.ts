import type { Session } from "@/lib/tides-out/session";
import type { FairWorld } from "@/lib/tides-out/lands/fair/kit";
import { metal } from "../../models/kit";
import { slab } from "../gear";
import type { Extra, LandExtra, LandLook } from "../types";
import {
  bear,
  candystall,
  chest,
  clock,
  CREAM,
  dodgem,
  ghost,
  hats,
  hoover,
  horse,
  mop,
  PINK,
  PLUM,
  RED,
  shroud,
  stall,
  stillSheet,
  SUN,
  table,
  tallghost,
  TEAL,
  token,
} from "./models";
import { backdrop, LAID, SKY, wetGround } from "./night";
import { fairground } from "./rides";
import {
  clawSet,
  coasterSet,
  dodgeSet,
  ghostSet,
  ringsSet,
  wheelSet,
} from "./shows";
import { Stage } from "./stage";

/** Which set goes with which show. */
const SETS = {
  rings: ringsSet,
  dodge: dodgeSet,
  wheel: wheelSet,
  ghosts: ghostSet,
  claw: clawSet,
  coaster: coasterSet,
} as const;
/** Looked at from above or through a wall: nothing of it in the wet. */
const DRY: readonly string[] = ["dodge", "ghosts", "claw"];

function extra(o: Extra): LandExtra {
  const { show } = o.world as FairWorld;
  const stage = new Stage(o, !DRY.includes(show.kind));
  if (show.kind === "place") {
    const run = fairground(stage);
    return {
      update(_dt, t) {
        stage.mains(show.dark);
        run(t, show.turn, show.puck);
      },
      dispose: () => stage.dispose(),
    };
  }
  const run = (
    SETS[show.kind] as (
      s: Stage
    ) => (show: unknown, t: number, dt: number, s: Session) => void
  )(stage);
  return {
    update(dt, t, s) {
      stage.mains(-1);
      run(show, t, dt, s);
    },
    dispose: () => stage.dispose(),
  };
}

export const fairLook: LandLook = {
  sky: SKY,
  haze: SKY.haze,
  backdrop,
  ground: (noise) => (LAID.ground = wetGround(noise)),
  deck: (k) => slab(k, 1.4, 0),
  ramps: [PINK, CREAM],
  pearl: token,
  models: {
    horse: horse(CREAM, RED, SUN),
    horse2: horse(0x2f3a6e, TEAL, CREAM),
    goldhorse: horse(0xffc43a, RED, CREAM),
    dodgem1: dodgem(RED, CREAM),
    dodgem2: dodgem(TEAL, SUN),
    dodgem3: dodgem(PLUM, PINK),
    dodgemx: dodgem(metal(0xffb81c, 0.4), RED),
    stall,
    candy: candystall,
    candystall,
    ghost1: ghost(1),
    ghost2: ghost(2),
    ghost3: ghost(3),
    "sheet-mop": stillSheet("mop"),
    "sheet-hats": stillSheet("hats"),
    "sheet-hoover": stillSheet("hoover"),
    mop,
    hats,
    hoover,
    shroud,
    tallghost,
    table,
    clock,
    chest,
    bear,
  },
  extra,
};
