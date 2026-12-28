import { krakenShipOf } from "@/lib/shipwreck/kraken/ships";
import { getShip } from "@/lib/shipwreck/ships";
import { REVENGE_TIMES } from "@/lib/shipwreck/ships/revenge";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The Queen Anne's Revenge's evening on camera (README, "Blackbeard's
 * evening"): the low sun is over her port bow, so her port side, where her
 * planks open and her mast falls, is gold from there, and from her other
 * quarter she stands dark against the sunset. Under sail from ahead; low
 * by her bow as she strikes; her mast coming down; the lean, against the
 * light; the boats; sliding off; and at rest in the shallows. Set out for
 * her size, and grown for a bigger ship in her place. Pure.
 */

export type RevengeShot =
  | "bar-sail"
  | "bar-strike"
  | "bar-mast"
  | "bar-lean"
  | "bar-sunset"
  | "bar-boats"
  | "bar-slide"
  | "bar-shallows"
  | "bar-rest"
  | "kraken-calm"
  | "kraken-fight"
  | "kraken-away"
  | "kraken-under"
  | "kraken-whirl";

export const REVENGE_SHOTS: readonly RevengeShot[] = [
  "bar-sail",
  "bar-strike",
  "bar-mast",
  "bar-lean",
  "bar-sunset",
  "bar-boats",
  "bar-slide",
  "bar-shallows",
  "bar-rest",
  "kraken-calm",
  "kraken-fight",
  "kraken-away",
  "kraken-under",
  "kraken-whirl",
];

/** Shown seconds each shot starts. */
export const REVENGE_SHOT_TIMES = {
  strike: -5,
  mast: REVENGE_TIMES.mast - 2,
  lean: 26,
  sunset: 58,
  boats: REVENGE_TIMES.boats[0] - 5,
  slide: REVENGE_TIMES.slides - 6,
  shallows: REVENGE_TIMES.off + 16,
  rest: REVENGE_TIMES.off + 75,
} as const;

/** Which of her shots plays at shown time t (cinematic camera). */
export function revengeShot(
  track: Pick<SimTrack, "events">,
  t: number
): RevengeShot {
  const T = REVENGE_SHOT_TIMES;
  // Afloat at the end (a What if): under sail all the way, but for a bump.
  if (track.events.some((e) => e.kind === "sheltered")) return "bar-sail";
  if (t < T.strike) return "bar-sail";
  if (t < T.mast) return "bar-strike";
  if (t < T.lean) return "bar-mast";
  if (t < T.sunset) return "bar-lean";
  if (t < T.boats) return "bar-sunset";
  if (t < T.slide) return "bar-boats";
  if (t < T.shallows) return "bar-slide";
  if (t < T.rest) return "bar-shallows";
  return "bar-rest";
}

/** The kraken's run (`lib/shipwreck/kraken/`): high over the shadow, down
 *  among the arms, then out as she sails free or goes under. */
export function krakenShot(run: "fight" | "lost", t: number): RevengeShot {
  if (run === "fight")
    return t < 7 ? "kraken-calm" : t < 27 ? "kraken-fight" : "kraken-away";
  return t < 26 ? "kraken-under" : "kraken-whirl";
}

/** The sea's own shots stay up here as she goes down (her keel's z). */
const AFLOAT_Z = -4;

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** Where each stands and looks (m from her middle: ahead, to port, up). */
const FROM: Record<RevengeShot, readonly [number, number, number]> = {
  "bar-sail": [47, 39, 7.5],
  "bar-strike": [37, 26, 4.6],
  "bar-mast": [27, 47, 9],
  "bar-lean": [-22, 52, 11],
  "bar-sunset": [-46, -37, 9],
  "bar-boats": [24, 66, 13],
  "bar-slide": [62, 44, 22],
  "bar-shallows": [30, 44, 13],
  "bar-rest": [-54, -42, 9],
  "kraken-calm": [40, 45, 36],
  "kraken-fight": [31, 42, 13],
  "kraken-away": [48, 46, 15],
  "kraken-under": [31, 41, 13],
  "kraken-whirl": [38, 42, 30],
};
const AT: Record<RevengeShot, readonly [number, number, number]> = {
  "bar-sail": [-3, 0, 10.3],
  "bar-strike": [5, 1, 5.8],
  "bar-mast": [5, 5, 8.8],
  "bar-lean": [0, 0, 8.8],
  "bar-sunset": [2, 0, 8.8],
  "bar-boats": [0, 8, 6.8],
  "bar-slide": [-4, 0, 5.8],
  "bar-shallows": [0, 0, 4.8],
  "bar-rest": [0, 0, 7.3],
  "kraken-calm": [-3, 0, 9],
  "kraken-fight": [1, 0, 8.6],
  "kraken-away": [0, 0, 9],
  "kraken-under": [1, 0, 9],
  "kraken-whirl": [0, 0, 4],
};

/** Is it one of the kraken's? They are set out for each ship already. */
export function isKrakenShot(shot: string): boolean {
  return shot.startsWith("kraken-");
}

/** The camera for one of her shots. */
export function revengeView(shot: RevengeShot, ctx: ShotContext): View {
  const it = main(ctx);
  const ship = getShip(ctx.hull ?? "revenge");
  const k = ship.lbp / 26.5;
  if (isKrakenShot(shot)) return krakenView(shot, ctx, it, ship, k);
  const drift =
    shot === "bar-strike" || shot === "bar-mast"
      ? 0
      : Math.sin(ctx.wall * 0.05) * 5;
  const [x, y, z] = FROM[shot];
  const [tx, ty, tz] = AT[shot];
  return {
    pos: levelToThree(it, [(x + drift) * k, y * k, z * k]),
    target: levelToThree(it, [tx * k, ty * k, tz * k]),
  };
}

/** That much of the camera's distance to one side, on an upright screen. */
const UPRIGHT_SHIFT = 0.045;

/** Out by her length, up by the kraken's height too: a long low ship's
 *  arms stand well over her. */
function krakenView(
  shot: RevengeShot,
  ctx: ShotContext,
  it: BodyPose,
  ship: ShipSpec,
  long: number
): View {
  const entry = krakenShipOf(ship.id);
  const k = long * (entry?.camera ?? 1);
  const up = (k + (entry?.scale ?? k)) / 2;
  // (A liner is low for her length: look lower, or the button hides her.)
  const look = entry?.camera ? entry.scale : up;
  const b = {
    ...it,
    z: ship.id === "revenge" ? AFLOAT_Z : -ship.draught,
    roll: 0,
    pitch: 0,
  };
  const drift = Math.sin(ctx.wall * 0.05) * 5;
  const [x, y, z] = FROM[shot];
  const [tx, ty, tz] = AT[shot];
  const pos = levelToThree(b, [(x + drift) * k, y * k, z * up]);
  const target = levelToThree(b, [tx * k, ty * k, tz * look]);
  // Upright, the buttons down the right-hand side would cover the arms at
  // her stern: a little to the left with all of it, and farther off (a
  // tall ship's shot is a close one, so more of that).
  if (ctx.lens && ctx.lens.aspect < 1) {
    const back = entry?.camera ? 1.06 : 1.3;
    for (let i = 0; i < 3; i += 1)
      pos[i] = target[i] + (pos[i] - target[i]) * back;
    const dx = target[0] - pos[0];
    const dz = target[2] - pos[2];
    for (const p of [pos, target]) {
      p[0] -= dz * UPRIGHT_SHIFT;
      p[2] += dx * UPRIGHT_SHIFT;
    }
  }
  return { pos, target };
}

/** On her quarterdeck, by the wheel, looking forward along her. */
export function revengeBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-7.6, 1.7, 12.1]),
    target: shipToThree(b, [16, -0.4, 9.6]),
  };
}

/** Over her taffrail, looking forward over her poop to her sails. */
export function revengeSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-30, 7, 17]),
    target: shipToThree(b, [12, 0, 11]),
  };
}
