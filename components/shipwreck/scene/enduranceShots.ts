import { getShip } from "@/lib/shipwreck/ships";
import {
  ENDURANCE_LEAD_TIMES,
  ENDURANCE_TIMES,
} from "@/lib/shipwreck/ships/endurance";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { levelToThree, type ShotContext, type View } from "./cameraMath";
import { CAMP, CRACK, iceClosedAt } from "./enduranceIce";

/**
 * The Endurance's month in the ice on camera (README "The Endurance's
 * month in the ice"): the floes heeling her, seen from her port side; the
 * squeeze close on her stern; the emperor penguins in front of her; the
 * boats going down to the floe; the camp with her beyond it as they leave
 * her; her stern light in the night; her masts coming down; her bows
 * buried in November; her last dive from the camp's side; then down with
 * her. Offsets are from her own bow, stern and middle (a crossover in her
 * story is framed too); the camp and the penguins' crack are where they
 * are on the floe. Pure: the camera rig and the tests read the same views.
 */

export type EnduranceShot =
  | "ice-calm"
  | "ice-heel"
  | "ice-days"
  | "ice-squeeze"
  | "ice-cracks"
  | "ice-penguins"
  | "ice-boats"
  | "ice-camp"
  | "ice-stern-light"
  | "ice-masts"
  | "ice-buried"
  | "ice-dive"
  | "ice-lead";

export const ENDURANCE_SHOTS: readonly EnduranceShot[] = [
  "ice-calm",
  "ice-heel",
  "ice-days",
  "ice-squeeze",
  "ice-cracks",
  "ice-penguins",
  "ice-boats",
  "ice-camp",
  "ice-stern-light",
  "ice-masts",
  "ice-buried",
  "ice-dive",
  "ice-lead",
];

const T = ENDURANCE_TIMES;

/** How long each of the cycling shots holds through her quiet days (s). */
export const ICE_CYCLE_S = 80;
/** The dive shot, from this long before the floe lets her go (s). */
export const DIVE_LEAD_S = 30;

/**
 * Which of her shots plays at shown time t (cinematic camera), or the
 * descent's own (`follow-bow`, then `wreck` once her bow is down), which
 * every ship shares. Her What if "The ice lets go" (`free`, R8): her days
 * circling her in the pool, then after her up the lead.
 */
export function enduranceShot(
  track: Pick<SimTrack, "events" | "sankAtT">,
  t: number,
  free = false
): EnduranceShot | "follow-bow" | "wreck" {
  if (t < 0) return "ice-calm";
  if (free) return t < ENDURANCE_LEAD_TIMES.lead - 15 ? "ice-days" : "ice-lead";
  let landed: number | null = null;
  for (const e of track.events) if (e.kind === "bow-lands") landed = e.t;
  if (landed !== null && t >= landed - 4) return "wreck";
  // (The dive shot holds until the ice has closed where she was.)
  if (track.sankAtT !== null && t >= iceClosedAt(track.sankAtT) + 2)
    return "follow-bow";
  if (t >= T.release - DIVE_LEAD_S) return "ice-dive";
  if (t < T.upright + 40) return "ice-heel";
  if (t >= T.squeeze - 30 && t < T.pumps) return "ice-squeeze";
  if (t >= T.planks - 15 && t < T.penguins + 8) return "ice-cracks";
  if (t >= T.penguins && t < T.boatsDown - 20) return "ice-penguins";
  if (t >= T.boatsDown - 20 && t < T.boatsDown + 200) return "ice-boats";
  // The climax: her side and deck breaking, then her stern, rudder gone.
  if (t >= T.climax - 15 && t < T.climax + 30) return "ice-cracks";
  if (t >= T.climax - 30 && t < T.abandon - 20) return "ice-squeeze";
  if (t >= T.abandon - 20 && t < T.camp) return "ice-camp";
  if (t >= T.camp && t < T.lightCut + 5) return "ice-stern-light";
  if (t >= T.mastsFall - 10 && t < T.mastsFall + 40) return "ice-masts";
  if (t >= T.oceanCamp) {
    // November: her bows buried, the camp, wide.
    const k = Math.floor((t - T.oceanCamp) / ICE_CYCLE_S);
    return (["ice-buried", "ice-camp", "ice-days"] as const)[k % 3];
  }
  return "ice-days";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "bow") ??
    ctx.bodies[0]
  );
}

/** Her bow and stern x, half-beam and the height of her masts' tops. */
function hullOf(ctx: ShotContext): {
  bow: number;
  stern: number;
  half: number;
  top: number;
} {
  const s = getShip(ctx.hull ?? ctx.ship ?? "endurance");
  const xs = s.stations.map((st) => st.x);
  const top = Math.max(s.depth + 6, ...s.funnels.map((f) => f.topZ));
  return {
    bow: Math.max(...xs),
    stern: Math.min(...xs),
    half: s.beam / 2,
    top: top - s.draught,
  };
}

/** The camera for one of her shots. */
export function enduranceView(shot: EnduranceShot, ctx: ShotContext): View {
  const b = main(ctx);
  const { bow, stern, half, top } = hullOf(ctx);
  const len = bow - stern;
  const at = (x: number, y: number, z: number) => levelToThree(b, [x, y, z]);
  const sway = Math.sin(ctx.wall * 0.03);
  switch (shot) {
    case "ice-calm": {
      // The title's ship in the ice: circling slowly, far off, high.
      const a = 2.4 + ctx.wall * 0.01;
      const r = len * 4.5 + 60;
      return {
        pos: at(Math.cos(a) * r, Math.sin(a) * r, 28),
        target: at(0, 0, top * 0.35),
      };
    }
    case "ice-heel":
      // Off her port side, a little forward and up: the floes heel her
      // to port, the ice heaped on her far (starboard) side.
      return {
        pos: at(len * 0.35 + 6 * sway, half + len * 1.6, 16),
        target: at(0, 0, 4),
      };
    case "ice-days": {
      // Her days in the ice: circling slowly round her.
      const a = 0.8 + ctx.wall * 0.012;
      const r = len * 3 + 40;
      return {
        pos: at(Math.cos(a) * r, Math.sin(a) * r, 22),
        target: at(0, 0, top * 0.3),
      };
    }
    case "ice-squeeze":
      // Close off her starboard quarter: the floe at her stern, her
      // sternpost and rudder, the ice heaped against her.
      return {
        pos: at(stern - 20 + 3 * sway, -(half + 16), 7),
        target: at(stern + 8, 0, 3),
      };
    case "ice-cracks":
      // Close off her port side, the sunlit one, and over her rail: her
      // planks splitting and her deck breaking upward.
      return {
        pos: at(len * 0.04 + 2 * sway, half + 25, 10),
        target: at(-len * 0.04, 0, 3),
      };
    case "ice-penguins": {
      // Low, beside their crack: they stand near, three-quarters on,
      // looking at her, with her beyond them. Aimed halfway between them
      // and her so both share the frame.
      const d = Math.hypot(CRACK.x, CRACK.z);
      const ux = CRACK.x / d;
      const uz = CRACK.z / d;
      // Where they stand: about 10 m in from the crack, toward her.
      const px = CRACK.x - ux * 10;
      const pz = CRACK.z - uz * 10;
      const cx = CRACK.x - uz * 9;
      const cz = CRACK.z + ux * 9;
      const toP = Math.atan2(pz - cz, px - cx);
      const toHer = Math.atan2(-cz, -cx);
      const mid =
        toP + Math.atan2(Math.sin(toHer - toP), Math.cos(toHer - toP)) / 2;
      return {
        pos: [cx, 2.5, cz],
        target: [cx + Math.cos(mid) * 30, 1.5, cz + Math.sin(mid) * 30],
      };
    }
    case "ice-boats":
      // Off her starboard quarter, low: her boats coming down her side
      // and lying on their sledges on the floe.
      return {
        pos: at(stern - 20, -(half + 45), 8),
        target: at(-3, -(half + 12), 2),
      };
    case "ice-camp": {
      // Behind the camp, low: the tents, the boats and the men in front,
      // her beyond them.
      const d = Math.hypot(CAMP.x, CAMP.z);
      const ux = CAMP.x / d;
      const uz = CAMP.z / d;
      return {
        pos: [
          CAMP.x + ux * 38 - uz * 10 * sway,
          6,
          CAMP.z + uz * 38 + ux * 10 * sway,
        ],
        target: at(len * 0.1, 0, 6),
      };
    }
    case "ice-stern-light":
      // Off her starboard quarter in the night: her stern light, the only
      // one burning.
      return {
        pos: at(stern - 24, -(half + 16), 7),
        target: at(stern + 6, 0, 5),
      };
    case "ice-masts":
      // Abeam to starboard, wide enough for her masts: the foretop
      // coming down, the mainmast falling over her side onto the floe.
      return {
        pos: at(len * 0.1, -(half + len * 1.6), 14),
        target: at(0, 0, top * 0.4),
      };
    case "ice-buried":
      // Off her port bow, low: her bows overridden and buried by the
      // ice, the bowsprit lying square to her side.
      return {
        pos: at(bow + 40, half + 34, 9),
        target: at(bow - len * 0.3, 0, 3),
      };
    case "ice-lead":
      // Her What if (R8): high off her port quarter, looking ahead up the
      // lead to the open water she steams into.
      return {
        pos: at(stern - 40 + 4 * sway, half + 22, 20),
        target: at(bow + 70, 0, 2),
      };
    case "ice-dive": {
      // From the camp's side: the lead opening round her, her last dive,
      // bows first, her stern high; the ice closing after her.
      const d = Math.hypot(CAMP.x, CAMP.z);
      return {
        pos: [(CAMP.x / d) * 95, 12, (CAMP.z / d) * 95],
        target: [0, 6, 0],
      };
    }
  }
}
