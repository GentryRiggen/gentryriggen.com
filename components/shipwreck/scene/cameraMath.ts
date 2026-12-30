import { getShip } from "@/lib/shipwreck/ships";
import { asphalt } from "@/lib/shipwreck/ships/asphalt";
import { heritage } from "@/lib/shipwreck/ships/heritage";
import { carpathia } from "@/lib/shipwreck/ships/carpathia";
import { SPURS, concordia } from "@/lib/shipwreck/ships/concordia";
import { fitzgerald } from "@/lib/shipwreck/ships/fitzgerald";
import { icon, isIconClass } from "@/lib/shipwreck/ships/icon";
import { normandie } from "@/lib/shipwreck/ships/normandie";
import { WONDER_DOMES, wonder } from "@/lib/shipwreck/ships/wonder";
import type { ShipId, ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { poseidon } from "@/lib/shipwreck/ships/poseidon";
import { triumph } from "@/lib/shipwreck/ships/triumph";
import { endurance } from "@/lib/shipwreck/ships/endurance";
import { revenge } from "@/lib/shipwreck/ships/revenge";
import { arabia } from "@/lib/shipwreck/ships/arabia";
import { icecream } from "@/lib/shipwreck/ships/icecream";
import { vasa } from "@/lib/shipwreck/ships/vasa";
import { lexington } from "@/lib/shipwreck/ships/lexington";
import { felicity } from "@/lib/shipwreck/ships/felicity";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import { doria } from "@/lib/shipwreck/ships/doria";
import { elizabeth } from "@/lib/shipwreck/ships/elizabeth";
import { mary } from "@/lib/shipwreck/ships/mary";
import { tokio } from "@/lib/shipwreck/ships/tokio";
import { stockholm } from "@/lib/shipwreck/ships/stockholm";
import { empressShot, empressView, type EmpressShot } from "./empressShots";
import { doriaShot, doriaView, type DoriaShot } from "./doriaShots";
import { harbourShot, harbourView, type HarbourShot } from "./harbourShots";
import { galeShot, galeView, type GaleShot } from "./galeShots";
import { toyShot, toyView, type ToyShot } from "./toyShots";
import { quarryGround } from "./quarryLayout";
import {
  quarryBoatView,
  quarryShot,
  quarryUnderwater,
  quarryView,
  type QuarryShot,
} from "./quarryShots";
import { vasaShot, vasaView, type VasaShot } from "./vasaShots";
import {
  isKrakenShot,
  krakenShot,
  revengeShot,
  revengeView,
  type RevengeShot,
} from "./revengeShots";
import { coralShot, coralView, type CoralShot } from "./coralShots";
import { arabiaShot, arabiaView, type ArabiaShot } from "./arabiaShots";
import { icecreamShot, icecreamView, type IcecreamShot } from "./icecreamShots";
import { heritageShot, heritageView, type HeritageShot } from "./heritageShots";
import { triumphShot, triumphView, type TriumphShot } from "./triumphShots";
import { felicityShot, felicityView, type FelicityShot } from "./felicityShots";
import {
  enduranceShot,
  enduranceView,
  type EnduranceShot,
} from "./enduranceShots";
import { riverGround } from "./riverfront";
import { HARBOUR_MOUTH, groundZ } from "./giglio";
import {
  normandieShot,
  normandieView,
  type NormandieShot,
} from "./normandieShots";
import { pierGround, pierLayout } from "./pierLayout";
import { pearlShot, pearlView, type PearlShot } from "./pearlShots";
import { poseidonShot, poseidonView, type PoseidonShot } from "./poseidonShots";

/**
 * Camera maths with no three.js: points are [x, y, z] in three.js axes
 * (x forward along her heading, y up, z to starboard), ship-frame points
 * are [x forward, y port, z up from the keel].
 */

export type V3 = [number, number, number];

/** A ship-frame point under a sim pose, in three.js axes. */
export function shipToThree(pose: BodyPose, p: readonly number[]): V3 {
  return shipToThreeInto(pose, p, [0, 0, 0]);
}

/** As `shipToThree`, written into `out` (no allocation). */
export function shipToThreeInto(
  pose: BodyPose,
  p: readonly number[],
  out: V3
): V3 {
  const [x, y, z] = p;
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  const cr = Math.cos(pose.roll);
  const sr = Math.sin(pose.roll);
  // Rx(roll)
  const y1 = cr * y - sr * z;
  const z1 = sr * y + cr * z;
  // Ry(pitch): + pitch puts the bow (+x) down
  const x2 = cp * x + sp * z1;
  const z2 = -sp * x + cp * z1;
  // Rz(yaw)
  const x3 = cy * x2 - sy * y1;
  const y3 = sy * x2 + cy * y1;
  out[0] = pose.x + x3;
  out[1] = pose.z + z2;
  out[2] = -(pose.y + y3);
  return out;
}

/**
 * The first body's speed over the sea (m/s) between `t - span` and `t`,
 * read off the track's frames (their last at or before each time), with
 * no allocation. 0 when they are the same frame.
 */
export function trackSpeedAt(
  frames: readonly { t: number; bodies: readonly BodyPose[] }[],
  t: number,
  span = 2
): number {
  const at = (time: number): number => {
    let lo = 0;
    let hi = frames.length - 1;
    if (hi < 0 || time <= frames[0].t) return 0;
    if (time >= frames[hi].t) return hi;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (frames[mid].t <= time) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const i = at(t);
  const j = at(t - span);
  if (i === j) return 0;
  const a = frames[i];
  const b = frames[j];
  const dt = a.t - b.t;
  if (!(dt > 0)) return 0;
  return (
    Math.hypot(a.bodies[0].x - b.bodies[0].x, a.bodies[0].y - b.bodies[0].y) /
    dt
  );
}

/**
 * One step of a critically damped spring (no overshoot), per axis.
 * `omega` is the stiffness (1/s): larger is faster. Mutates and returns
 * `pos` and `vel`.
 */
export function dampSpring(
  pos: number[],
  vel: number[],
  target: readonly number[],
  omega: number,
  dt: number
): void {
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  for (let i = 0; i < pos.length; i += 1) {
    const change = pos[i] - target[i];
    const temp = (vel[i] + omega * change) * dt;
    vel[i] = (vel[i] - omega * temp) * exp;
    pos[i] = target[i] + (change + temp) * exp;
  }
}

/** How far `goal` went with `move`: 1 all the way, 0 not at all. */
function shareOf(
  was: readonly number[],
  now: readonly number[],
  move: readonly number[]
): number {
  let len2 = 0;
  let dot = 0;
  for (let i = 0; i < 3; i += 1) {
    len2 += move[i] * move[i];
    dot += (now[i] - was[i]) * move[i];
  }
  return len2 < 1e-12 ? 0 : Math.min(1, Math.max(0, dot / len2));
}

/**
 * Carry a sprung point along with her before its spring steps. At ×30 a
 * steaming ship covers hundreds of metres a second (and a sinking one
 * falls as fast): a spring alone trails her by so much that she is a speck,
 * or off the screen. `was` and `now` are the point's goal in the last frame
 * and this one; `moves` is how far each part of her went. A goal that keeps
 * by her is carried whole; one that stands on a place and lets her come is
 * not carried. Mutates `pos`.
 */
export function carryAlong(
  pos: number[],
  was: readonly number[],
  now: readonly number[],
  moves: readonly (readonly number[])[]
): void {
  let best = 0;
  let by: readonly number[] | null = null;
  for (const move of moves) {
    const went =
      shareOf(was, now, move) * Math.hypot(move[0], move[1], move[2]);
    if (went > best) {
      best = went;
      by = move;
    }
  }
  if (!by) return;
  const k = shareOf(was, now, by);
  for (let i = 0; i < 3; i += 1) pos[i] += k * by[i];
}

/** A box region the camera must stay out of (ship frame: x, y, z ranges). */
export interface HullBox {
  x: [number, number];
  y: [number, number];
  z: [number, number];
}

/** The Titanic's hull boxes (1.0). */
export const HULL_BOXES: readonly HullBox[] = [
  // The hull to C deck, then the long superstructure to the boat deck.
  { x: [-138.5, 130], y: [-14.2, 14.2], z: [-0.5, 21] },
  { x: [-126, 105], y: [-13, 13], z: [21, 29.3] },
];

/**
 * The Lusitania's (lib/shipwreck/ships/lusitania.ts): the hull from the
 * counter's end (-123.2) to the stem (116.6), 26.7 m across, to the
 * Shelter deck with its sheer; then the house from the second class
 * house's after end (-104.3) forward, with the foredeck plated up to B,
 * to the boat deck's top (24 m and its houses).
 */
export const LUSITANIA_HULL_BOXES: readonly HullBox[] = [
  { x: [-123.4, 116.8], y: [-13.5, 13.5], z: [-0.5, 19.8] },
  { x: [-104.3, 116.8], y: [-13.2, 13.2], z: [19.8, 25.4] },
];

/**
 * The Britannic's: the Titanic's boxes on her 94 ft hull (her beam
 * 28.65 m, the same frames and decks; the boat deck house a little wider
 * with her).
 */
export const BRITANNIC_HULL_BOXES: readonly HullBox[] = [
  { x: [-138.5, 130], y: [-14.45, 14.45], z: [-0.5, 21] },
  { x: [-126, 105], y: [-13.2, 13.2], z: [21, 29.3] },
];

/**
 * A laker's boxes from her data (lib/shipwreck/ships/fitzgerald.ts): the
 * hull from her stern to her stem, the beam across, in three lengths so
 * the free camera can come down to her low open deck between her houses:
 * the after house (to its top tier), the spar deck amidships (to its
 * sheer there) and the forecastle with the texas house and the pilothouse
 * (about 3 m over its floor).
 */
function lakerBoxes(spec: ShipSpec): HullBox[] {
  const xs = spec.stations.map((st) => st.x);
  const stern = Math.min(...xs) - 0.2;
  const stem = Math.max(...xs) + 0.2;
  const y: [number, number] = [-(spec.beam / 2 + 0.1), spec.beam / 2 + 0.1];
  const deck = spec.openDeck;
  const aftX = deck?.fromX ?? -spec.lbp / 3;
  const fwdX = deck?.toX ?? spec.lbp / 3;
  const top = (from: number, to: number) =>
    Math.max(
      spec.sheerZ(from),
      spec.sheerZ(to),
      ...spec.superstructure
        .filter((b) => b.fromX < to && b.toX > from)
        .map((b) => b.topZ)
    );
  const pilothouse = spec.decks.find((d) => d.name === "Pilothouse");
  return [
    { x: [stern, aftX], y, z: [-0.5, top(stern, aftX)] },
    {
      x: [aftX, fwdX],
      y,
      z: [-0.5, Math.max(spec.sheerZ(aftX), spec.sheerZ(fwdX)) + 0.3],
    },
    {
      x: [fwdX, stem],
      y,
      z: [-0.5, Math.max(top(fwdX, stem), (pilothouse?.z ?? 0) + 3)],
    },
  ];
}

export const FITZGERALD_HULL_BOXES: readonly HullBox[] = lakerBoxes(fitzgerald);

/**
 * The Carpathia's (lib/shipwreck/ships/carpathia.ts): the hull from her
 * stern to her stem, her beam across, to her sheer's highest (the
 * forecastle head); then each house from her data (the stern deckhouse
 * inboard of its walkways, the long bridge deck house, the bridge house
 * and the forecastle) to its top with 2.5 m more for the boat deck's
 * boats, rails and the navigating bridge.
 */
function carpathiaBoxes(spec: ShipSpec): HullBox[] {
  const xs = spec.stations.map((st) => st.x);
  const stern = Math.min(...xs) - 0.2;
  const stem = Math.max(...xs) + 0.2;
  const half = spec.beam / 2 + 0.1;
  const sheer = Math.max(spec.sheerZ(stern + 0.2), spec.sheerZ(stem - 0.2));
  return [
    { x: [stern, stem], y: [-half, half], z: [-0.5, sheer] },
    ...spec.superstructure.map((b): HullBox => {
      const r = Math.min(b.halfBreadthM ?? Infinity, half + (b.overhangM ?? 0));
      return { x: [b.fromX, b.toX], y: [-r, r], z: [sheer - 1, b.topZ + 2.5] };
    }),
  ];
}

export const CARPATHIA_HULL_BOXES: readonly HullBox[] =
  carpathiaBoxes(carpathia);

/**
 * The Concordia's (lib/shipwreck/ships/concordia.ts), as the Carpathia's
 * are made: her hull to deck 1's sheer, her beam across, then her
 * superstructure's blocks (the aft terraces to deck 9, the main block to
 * deck 11, the top tier to deck 14, the stepped front) to their tops with
 * 2.5 m for the rails and glass. Her funnel and masts are not boxed.
 */
export const CONCORDIA_HULL_BOXES: readonly HullBox[] =
  carpathiaBoxes(concordia);

/**
 * The Carnival Triumph's (lib/shipwreck/ships/triumph.ts), as the
 * Concordia's: her hull to deck 3's sheer, her beam across, then her
 * superstructure's blocks to their tops with 2.5 m for rails and glass.
 * Her funnel is not boxed.
 */
export const TRIUMPH_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(triumph);

/**
 * The Endurance's (lib/shipwreck/ships/endurance.ts), made as the
 * Carpathia's: her hull to her deck, her beam across, then her three
 * houses. Her masts and funnel are not boxed.
 */
export const ENDURANCE_HULL_BOXES: readonly HullBox[] =
  carpathiaBoxes(endurance);

/** The Vasa's hull boxes: her stations' outline (no funnels, no houses). */
export const VASA_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(vasa);
/** The Queen Anne's Revenge's, made the same way. */
export const REVENGE_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(revenge);
/** The Arabia's, made the same way. */
export const ARABIA_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(arabia);
/** The Ice Cream Ship's, and her scoops up to the cherry. */
export const ICECREAM_HULL_BOXES: readonly HullBox[] = [
  ...carpathiaBoxes(icecream),
  { x: [-15, 15], y: [-6, 6], z: [7, 14] },
  { x: [-5.5, 6.5], y: [-5, 5], z: [14, 19] },
];

/**
 * The Lexington's hull boxes: her hull to the hangar deck, then the
 * hangar to her flight deck and her island (as the Carpathia's).
 */
export const LEXINGTON_HULL_BOXES: readonly HullBox[] =
  carpathiaBoxes(lexington);

/**
 * The Felicity Ace's hull boxes: her hull to her freeboard deck, then her
 * car decks' tall box to her top deck and her bridge on it (as the
 * Carpathia's). Her funnel is not boxed.
 */
export const FELICITY_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(felicity);

/**
 * The Poseidon's (lib/shipwreck/ships/poseidon.ts), made as the
 * Carpathia's: her hull to deck 1, her beam across, then her tiers (lower
 * decks 1–6 and upper decks 7–11 fore, midships and aft, the top tier to
 * deck 14) and the ballroom's box, each to its top with 2.5 m for rails
 * and glass; the dome's crown over it (9 m over deck 14) gets its own box.
 * Her funnel and masts are not boxed. Posed by the body's full rotation
 * (`keepClear` works in her frame), so they hold at any roll.
 */
export const POSEIDON_HULL_BOXES: readonly HullBox[] = [
  ...carpathiaBoxes(poseidon),
  ...poseidon.superstructure
    .filter((b) => b.id === "ballroom")
    .map((b): HullBox => {
      const r = b.halfBreadthM ?? poseidon.beam / 2;
      return {
        x: [b.fromX, b.toX],
        y: [-r, r],
        z: [b.topZ, poseidon.decks[0].z + 9.5],
      };
    }),
];

/**
 * The Icon of the Seas's (lib/shipwreck/ships/icon.ts), and her sister
 * the Legend of the Seas's (the Icon class: one shape), made as the
 * Poseidon's: her hull to deck 2, her beam across, then her five boxes
 * (decks 2–7, 8–15, the pool deck's house, the AquaDome, the water park),
 * each to its top with 2.5 m for rails, slides and glass (her upper
 * works as wide as their overhang); the AquaDome's crown over its box
 * gets its own box. 365 m long and 78 m to her funnels' tops: the free camera
 * and double-tap fly-to read these, so a 1.0-sized box never stands in
 * for her. Her funnel and mast are not boxed.
 */
export const ICON_HULL_BOXES: readonly HullBox[] = [
  ...carpathiaBoxes(icon),
  ...icon.superstructure
    .filter((b) => b.id === "aquadome")
    .map((b): HullBox => {
      const r = b.halfBreadthM ?? icon.beam / 2;
      return {
        x: [b.fromX, b.toX],
        y: [-r, r],
        z: [b.topZ, b.topZ + 2.5],
      };
    }),
];

/**
 * The Wonder of the Seas's (lib/shipwreck/ships/wonder.ts), made as the
 * Carpathia's: her hull to deck 2, her beam across, then her five boxes
 * (decks 2–7, the towers' decks 8–15, the pool deck's houses, the bridge
 * block, the AquaTheater's stern) each to its top with 2.5 m for rails
 * and slides (her upper works as wide as their overhang); her two glass
 * roofs (`WONDER_DOMES`), which stand over their boxes, get their own,
 * from their floors to their crowns and 1.5 m. 362 m long: the free camera
 * and double-tap fly-to read these. Her funnels are not boxed.
 */
export const WONDER_HULL_BOXES: readonly HullBox[] = [
  ...carpathiaBoxes(wonder),
  ...Object.values(WONDER_DOMES).map((d): HullBox => {
    const floor = wonder.decks.find((k) => k.name === d.floorDeck)!.z;
    return {
      x: [d.x - d.aft, d.x + d.fore],
      y: [-d.halfWidthM, d.halfWidthM],
      z: [floor, floor + d.drumM + 0.5 + d.riseM + 1.5],
    };
  }),
];

/**
 * The Normandie's (lib/shipwreck/ships/normandie.ts), made as the
 * Carpathia's: her hull to her sheer, her beam across, then her five boxes
 * (the after house, the promenade, boat and sun decks, the bridge) each to
 * its top with 2.5 m for rails and boats. Her funnels and masts are not
 * boxed.
 */
export const NORMANDIE_HULL_BOXES: readonly HullBox[] =
  carpathiaBoxes(normandie);

/**
 * The American Heritage's (lib/shipwreck/ships/heritage.ts), made as the
 * Carpathia's: her low hull to her main deck, her beam across, then her
 * tiers (deck 2's house to deck 5's, the pilothouse) each to its top with
 * 2.5 m for rails; her paddlewheel abaft her transom gets its own box.
 * A Titanic-sized box would keep the camera 140 m off a 90 m riverboat.
 * Her stacks are not boxed.
 */
export const HERITAGE_HULL_BOXES: readonly HullBox[] = [
  ...carpathiaBoxes(heritage),
  {
    x: [
      Math.min(...heritage.stations.map((s) => s.x)) - 4.5,
      -heritage.lbp / 2,
    ],
    y: [-6, 6],
    z: [0, 9],
  },
];

/**
 * The Atlantic Asphalt's (lib/shipwreck/ships/asphalt.ts), made as the
 * Carpathia's: her hull to her main deck, her beam across, then her
 * accommodation block aft and her forecastle. Her funnel and masts are
 * not boxed.
 */
export const ASPHALT_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(asphalt);

/**
 * The Andrea Doria's and the Stockholm's (lib/shipwreck/ships/doria.ts,
 * stockholm.ts), made as the Carpathia's: each hull to her top deck, her
 * beam across, then her superstructure's boxes. Funnels and masts are not
 * boxed.
 */
export const DORIA_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(doria);
export const STOCKHOLM_HULL_BOXES: readonly HullBox[] =
  carpathiaBoxes(stockholm);

/**
 * The Queen Elizabeth's (lib/shipwreck/ships/elizabeth.ts), made as the
 * Carpathia's: her hull to her main deck, her beam across, then her
 * superstructure's boxes. Funnels and masts are not boxed.
 */
export const ELIZABETH_HULL_BOXES: readonly HullBox[] =
  carpathiaBoxes(elizabeth);

/**
 * The Queen Mary's (lib/shipwreck/ships/mary.ts), as her sister's: her
 * hull to her main deck, her beam across, then her superstructure's
 * boxes. Funnels and masts are not boxed.
 */
export const MARY_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(mary);

/** The Tokio Express's (lib/shipwreck/ships/tokio.ts): her hull, her two
 *  blocks of containers and her house. */
export const TOKIO_HULL_BOXES: readonly HullBox[] = carpathiaBoxes(tokio);

/**
 * The $1 Yacht's (lib/shipwreck/ships/winterhaven.ts), made as the
 * Carpathia's: her hull to her flat deck, her saloon and her flybridge,
 * then the platform over her stern with its rails.
 */
export const WINTERHAVEN_HULL_BOXES: readonly HullBox[] = [
  ...carpathiaBoxes(winterhaven),
  { x: [-10.1, -8.5], y: [-2.2, 2.2], z: [2.3, 3.6] },
];

/** The hull boxes of a ship (the camera's bounds and the double-tap proxies). */
export function hullBoxesFor(ship: ShipId): readonly HullBox[] {
  if (ship === "normandie") return NORMANDIE_HULL_BOXES;
  if (ship === "heritage") return HERITAGE_HULL_BOXES;
  if (ship === "asphalt") return ASPHALT_HULL_BOXES;
  if (ship === "doria") return DORIA_HULL_BOXES;
  if (ship === "stockholm") return STOCKHOLM_HULL_BOXES;
  if (ship === "elizabeth") return ELIZABETH_HULL_BOXES;
  if (ship === "mary") return MARY_HULL_BOXES;
  if (ship === "tokio") return TOKIO_HULL_BOXES;
  if (isIconClass(ship)) return ICON_HULL_BOXES;
  if (ship === "wonder") return WONDER_HULL_BOXES;
  if (ship === "poseidon") return POSEIDON_HULL_BOXES;
  if (ship === "concordia") return CONCORDIA_HULL_BOXES;
  if (ship === "triumph") return TRIUMPH_HULL_BOXES;
  if (ship === "endurance") return ENDURANCE_HULL_BOXES;
  if (ship === "vasa") return VASA_HULL_BOXES;
  if (ship === "revenge") return REVENGE_HULL_BOXES;
  if (ship === "arabia") return ARABIA_HULL_BOXES;
  if (ship === "icecream") return ICECREAM_HULL_BOXES;
  if (ship === "lexington") return LEXINGTON_HULL_BOXES;
  if (ship === "felicity") return FELICITY_HULL_BOXES;
  if (ship === "winterhaven") return WINTERHAVEN_HULL_BOXES;
  if (ship === "fitzgerald") return FITZGERALD_HULL_BOXES;
  if (ship === "carpathia") return CARPATHIA_HULL_BOXES;
  if (ship === "britannic") return BRITANNIC_HULL_BOXES;
  return ship === "lusitania" ? LUSITANIA_HULL_BOXES : HULL_BOXES;
}

/**
 * A camera height kept clear of the sea's surface under it (a storm's
 * waves; `surface` the sea's height there): a camera meant above the sea
 * (at or over the still water, y ≥ 0) stays `clearance` over the crest
 * under it; one meant under it stays that far below the trough over it.
 */
export function aboveWaves(
  y: number,
  surface: number,
  clearance = 1.5
): number {
  return y >= 0
    ? Math.max(y, surface + clearance)
    : Math.min(y, surface - clearance);
}

function insideBox(p: readonly number[], b: HullBox, margin: number): boolean {
  return (
    p[0] > b.x[0] - margin &&
    p[0] < b.x[1] + margin &&
    p[1] > b.y[0] - margin &&
    p[1] < b.y[1] + margin &&
    p[2] > b.z[0] - margin &&
    p[2] < b.z[1] + margin
  );
}

/**
 * Keeps a ship-frame camera point out of the hull boxes and above the sea
 * floor: through the nearest face that leaves it outside every box and at
 * least `clearance` over the floor (a hull lying on its side has a face on
 * the floor, which `pushOutOfHull` could push it through). Unchanged when
 * it is outside; `pushOutOfHull`'s answer when no face will do.
 */
export function keepClear(
  p: V3,
  pose: BodyPose,
  seaDepthM: number,
  boxes: readonly HullBox[],
  margin = 0.6,
  clearance = 2,
  /** A sloping floor or land (three y at three x, z): else −seaDepthM. */
  ground?: Ground
): V3 {
  if (!boxes.some((b) => insideBox(p, b, margin))) return [p[0], p[1], p[2]];
  const floor = -seaDepthM + clearance;
  let best: V3 | null = null;
  let bestD = Infinity;
  for (const b of boxes) {
    if (!insideBox(p, b, margin)) continue;
    const faces: [number, number][] = [
      [0, b.x[0] - margin],
      [0, b.x[1] + margin],
      [1, b.y[0] - margin],
      [1, b.y[1] + margin],
      [2, b.z[0] - margin],
      [2, b.z[1] + margin],
    ];
    for (const [axis, to] of faces) {
      const d = Math.abs(to - p[axis]);
      if (d >= bestD) continue;
      const q: V3 = [p[0], p[1], p[2]];
      // Just past the face, so the margin's own test counts it outside.
      q[axis] = to + Math.sign(to - p[axis]) * 1e-6;
      if (boxes.some((o) => insideBox(q, o, margin))) continue;
      const w = shipToThree(pose, q);
      if (w[1] < (ground ? ground(w[0], w[2]) + clearance : floor)) continue;
      best = q;
      bestD = d;
    }
  }
  return best ?? pushOutOfHull(p, margin, boxes);
}

/**
 * Pushes a ship-frame point out of the hull boxes through the nearest face
 * (with `margin`). Returns the point unchanged when it is outside.
 */
export function pushOutOfHull(
  p: V3,
  margin = 0.6,
  boxes: readonly HullBox[] = HULL_BOXES
): V3 {
  const out: V3 = [p[0], p[1], p[2]];
  for (const b of boxes) {
    const inside =
      out[0] > b.x[0] - margin &&
      out[0] < b.x[1] + margin &&
      out[1] > b.y[0] - margin &&
      out[1] < b.y[1] + margin &&
      out[2] > b.z[0] - margin &&
      out[2] < b.z[1] + margin;
    if (!inside) continue;
    const moves: [number, number][] = [
      [0, b.x[0] - margin - out[0]],
      [0, b.x[1] + margin - out[0]],
      [1, b.y[0] - margin - out[1]],
      [1, b.y[1] + margin - out[1]],
      [2, b.z[0] - margin - out[2]],
      [2, b.z[1] + margin - out[2]],
    ];
    let best = moves[0];
    for (const m of moves) if (Math.abs(m[1]) < Math.abs(best[1])) best = m;
    out[best[0]] += best[1];
  }
  return out;
}

/** How much further back a preset stands on a screen this shape (w / h). */
export function portraitPullBack(aspect: number): number {
  if (!(aspect > 0) || aspect >= 1.2) return 1;
  return Math.min(1.9, 1.2 / aspect);
}

/**
 * How much further back a shot `dist` m from its target must stand so
 * `width` m fits across a screen this shape (w / h) with this vertical
 * field of view (degrees): at least 1.
 */
export function fitAcross(
  aspect: number,
  fovDeg: number,
  dist: number,
  width: number
): number {
  if (!(aspect > 0) || !(dist > 0)) return 1;
  const halfH = Math.tan((fovDeg * Math.PI) / 360) * aspect;
  return Math.max(1, width / 2 / halfH / dist);
}

/** Her wide shots above the sea, fitted to her length on a narrow screen. */
export const FITZGERALD_WIDE_SHOTS: readonly ShotId[] = [
  "storm",
  "storm-beam",
  "sisters",
  "going",
];

/** The ground (three y) under a three.js x, z: a sloping floor, or land. */
export type Ground = (x: number, z: number) => number;

/**
 * The ground the camera keeps over for a ship: the Concordia's island and
 * sloping floor (`groundZ`: her seabed's `floorAt` offshore, Giglio's
 * land inland of the same shore), else none (her flat `seaDepthM`).
 */
export function groundFor(
  ship: ShipId,
  /** The ship at the pier (the Normandie's or the American Heritage's
   *  story): the pier is placed from her stem and beam. Missing: the
   *  story's own ship. */
  atPier?: Pick<ShipSpec, "stations" | "beam" | "seaDepthM">
): Ground | undefined {
  if (ship === "normandie") {
    const s = atPier ?? normandie;
    return pierGround(pierLayout(s), s.seaDepthM);
  }
  if (ship === "heritage") {
    // The Thalia Street Wharf on her starboard side (R2), the west bank.
    const s = atPier ?? heritage;
    return riverGround(pierLayout(s, "thalia", "starboard"), s.seaDepthM);
  }
  // The quarry's ledge, cliffs and trees, grown with the lake.
  if (ship === "winterhaven")
    return quarryGround(
      (atPier ?? winterhaven).seaDepthM / winterhaven.seaDepthM
    );
  return ship === "concordia" ? concordiaGround : undefined;
}

/** The Concordia's ground in three axes (earth y = −z). */
export function concordiaGround(x: number, z: number): number {
  return groundZ(x, -z);
}

/** Keeps a three.js point `clearance` over the ground under it. */
export function clampAboveGround(p: V3, ground: Ground, clearance = 2): V3 {
  return [p[0], Math.max(p[1], ground(p[0], p[2]) + clearance), p[2]];
}

/** Keeps a three.js point above the sea floor (three y = -depth). */
export function clampAboveFloor(p: V3, seaDepthM: number, clearance = 2): V3 {
  return [p[0], Math.max(p[1], -seaDepthM + clearance), p[2]];
}

/**
 * The scene's own lens (the Canvas's camera): what every camera but walk
 * and dive uses, and what CameraRig puts back when a dive ends (the orbit
 * camera then sets its near plane from `nearFor` each frame).
 */
export const SCENE_LENS = { fov: 42, near: 0.5, far: 42000 } as const;

/** The camera's near plane for a view this far from its target. */
export function nearFor(distance: number): number {
  return Math.min(4, Math.max(0.1, distance * 0.02));
}

// ---------------------------------------------------------------------------
// Preset and cinematic shots

export type ShotId =
  | "establishing"
  | "along-hull"
  | "lifeboat"
  | "wide-starboard"
  | "night-bow"
  | "night-boats"
  | "night-stern"
  | "break"
  | "plunge"
  | "follow-bow"
  | "wreck"
  // The Lusitania's afternoon.
  | "afternoon"
  | "run-in"
  | "hit"
  | "list"
  | "boats"
  | "port-boats"
  | "bow-down"
  | "grounded"
  | "grounded-below"
  | "on-floor"
  // The Britannic's morning (the rest are the Lusitania's).
  | "morning"
  | "turn"
  // The Fitzgerald's storm.
  | "storm"
  | "storm-beam"
  | "deck"
  | "sisters"
  | "going"
  | "dive"
  | "strike"
  | "stern-roll"
  | "parts"
  | "astern"
  // The Concordia's night by Giglio.
  | "giglio"
  | "giglio-strike"
  | "giglio-drift"
  | "giglio-boats"
  | "giglio-aground"
  // The Olympic's afternoon (the rest are the Lusitania's).
  | "hawke-astern"
  | "stern-down"
  // The Poseidon's night (poseidonShots.ts).
  | PoseidonShot
  // The fire at Pier 88 (normandieShots.ts).
  | NormandieShot
  // The Empress's foggy night (empressShots.ts).
  | EmpressShot
  // The American Heritage's afternoon (heritageShots.ts).
  | HeritageShot
  // The Carnival Triumph's days adrift (triumphShots.ts).
  | TriumphShot
  // The Endurance's month in the ice (enduranceShots.ts).
  | EnduranceShot
  // The Andrea Doria's night (doriaShots.ts).
  | DoriaShot
  // The Queen Elizabeth's fire in Hong Kong harbour (harbourShots.ts).
  | HarbourShot
  // The Queen Mary's winter gale (galeShots.ts).
  | GaleShot
  // The toy spill (toyShots.ts).
  | ToyShot
  // The Vasa's afternoon in Stockholm harbour (vasaShots.ts).
  | VasaShot
  // The Queen Anne's Revenge's evening at Topsail Inlet (revengeShots.ts).
  | RevengeShot
  // The Arabia's evening on the Missouri (arabiaShots.ts).
  | ArabiaShot
  // The hot day (icecreamShots.ts).
  | IcecreamShot
  // The Arizona's morning at Pearl Harbor (pearlShots.ts).
  | PearlShot
  // The $1 Yacht's morning in the quarry (quarryShots.ts).
  | QuarryShot
  // The Lexington's day in the Coral Sea (coralShots.ts).
  | CoralShot
  // The Felicity Ace's two weeks (felicityShots.ts).
  | FelicityShot;

export interface View {
  pos: V3;
  target: V3;
  /** Framed for the screen already (`frameBySize`): no portrait pull-back. */
  framed?: boolean;
}

export interface ShotContext {
  /** Shown time and wall-clock seconds (for slow drifts while paused). */
  t: number;
  wall: number;
  bodies: readonly BodyPose[];
  breakX: number | null;
  seaDepthM: number;
  /** The wreck on the stage (her story's shots; default the Titanic's). */
  ship?: ShipId;
  /** The ship herself (her bridge and stern cameras), when another ship's
   *  wreck is on the stage (a crossover). Missing: `ship`. */
  hull?: ShipId;
  /** Ship-frame x where the torpedo struck (her shots aim there). */
  hitX?: number;
  /** Where it struck on the sea (three.js), fixed where it happened. */
  hitAt?: V3;
  /** When it struck (shown s; default the first moment). */
  hitT?: number;
  /** What struck her (the Hawke), while drawn: her middle (three.js). */
  rammerAt?: V3;
  /** Its stem (three.js, at the sea), while drawn. */
  rammerBowAt?: V3;
  /** Its stern (three.js, at the sea), while drawn. Missing: as far
   *  behind her middle (`rammerAt`) as her stem is ahead. */
  rammerSternAt?: V3;
  /** The side it struck (`RammerSpec.side`): the collision story's shots
   *  stand on that side. Missing: starboard (the Hawke's). */
  hitSide?: "port" | "starboard";
  /** Ram mode's straight run-in (`RammerSpec.path`): the run-in shot
   *  widens to hold both ships. */
  straightRunIn?: boolean;
  /** A ram-mode blow (`RammerSpec.ram`, 2.0 aim): the hit shot turns
   *  with the rammer's angle (`aimedHitView`). */
  aimed?: boolean;
  /** The screen's lens: a giant (`framesBySize`) is framed to fit it. */
  lens?: ShotLens;
  /**
   * The iceberg is drawn (the Titanic's night after the hit, `Iceberg.tsx`:
   * off her starboard bow, slipping astern): her opening shot stands on
   * her port side, the berg's far side, so it never hides her.
   */
  iceberg?: boolean;
  /**
   * The camera's framings of a giant, kept between frames (the scene's
   * camera; tests leave it out to frame every call afresh).
   */
  framing?: FrameCache;
}

/** The camera's lens: the screen's shape (w / h) and vertical fov (°). */
export interface ShotLens {
  aspect: number;
  fovDeg: number;
  /**
   * How far the air lets her be seen (fog: `FOG_CLEAR_SHARE` of its
   * visibility): a framed shot stands no further from its target, though
   * a narrow screen then crops her. Missing: `FRAME_MAX_M`.
   */
  clearM?: number;
}

/** Of a fog's visibility, how far a framed shot may stand from her. */
export const FOG_CLEAR_SHARE = 0.8;

function body(
  ctx: ShotContext,
  part: "whole" | "bow" | "stern"
): BodyPose | null {
  return ctx.bodies.find((b) => b.part === part) ?? null;
}

/** The body holding the stern (whole or stern). */
function sternBody(ctx: ShotContext): BodyPose {
  return body(ctx, "stern") ?? body(ctx, "whole") ?? ctx.bodies[0];
}

/** The body holding the bow (whole or bow). */
function bowBody(ctx: ShotContext): BodyPose {
  return body(ctx, "bow") ?? body(ctx, "whole") ?? ctx.bodies[0];
}

/** A camera and its target in the ship frame (x fwd, y port, z up). */
interface ShipFrameView {
  pos: V3;
  target: V3;
}

/**
 * The big cruise ships' own bridge and stern cameras (the default points
 * would sit inside them), by hull: the Icon class's and the Wonder's.
 *
 * - Icon: her starboard bridge wing on deck 12 (about 50 m up, 1.35.1),
 *   out past her side, looking aft along her balconies to the water park;
 *   high over her stern, a little to port, looking forward over the water
 *   park's slides and the pool deck to the AquaDome.
 * - Wonder: her starboard bridge wing on deck 14, out past her side,
 *   looking aft along her balconies; high over her stern on the centre
 *   line, looking forward down the slot over the Ultimate Abyss, the
 *   Boardwalk and Central Park to her forward glass roof.
 */
const CRUISE_DECK_VIEWS: Record<
  "icon" | "wonder",
  { bridge: ShipFrameView; stern: ShipFrameView }
> = {
  icon: {
    bridge: { pos: [112, -33, 50.4], target: [-60, -30, 44] },
    stern: { pos: [-178.5, 16, 71.5], target: [120, 4, 64] },
  },
  wonder: {
    bridge: { pos: [140, -32.6, 60.6], target: [-60, -30, 54] },
    stern: { pos: [-183, 2, 72], target: [120, 0, 58] },
  },
};

function cruiseDeckViews(
  ship: ShipId | null | undefined
): (typeof CRUISE_DECK_VIEWS)[keyof typeof CRUISE_DECK_VIEWS] | null {
  if (isIconClass(ship)) return CRUISE_DECK_VIEWS.icon;
  if (ship === "wonder") return CRUISE_DECK_VIEWS.wonder;
  return null;
}

/** Whether a hull has its own bridge and stern cameras (the big cruise ships). */
export function hasCruiseDeckViews(ship: ShipId | null | undefined): boolean {
  return cruiseDeckViews(ship) !== null;
}

/** A big cruise ship's bridge-wing camera (`CRUISE_DECK_VIEWS`, by hull). */
export function cruiseBridgeView(ctx: ShotContext): View {
  const v = (cruiseDeckViews(ctx.hull ?? ctx.ship) ?? CRUISE_DECK_VIEWS.icon)
    .bridge;
  const b = bowBody(ctx);
  return { pos: shipToThree(b, v.pos), target: shipToThree(b, v.target) };
}

/** A big cruise ship's high stern camera (`CRUISE_DECK_VIEWS`, by hull). */
export function cruiseSternView(ctx: ShotContext): View {
  const v = (cruiseDeckViews(ctx.hull ?? ctx.ship) ?? CRUISE_DECK_VIEWS.icon)
    .stern;
  const s = sternBody(ctx);
  return { pos: shipToThree(s, v.pos), target: shipToThree(s, v.target) };
}

/** The classic view: low on the water off the port quarter, drifting
 *  (brought in close for the little $1 Yacht). */
export function lifeboatView(ctx: ShotContext): View {
  if (ctx.ship === "winterhaven") return quarryBoatView(ctx);
  const v = storyLifeboatView(ctx);
  return isSmallBoat(ctx) ? smallBoatView(v, ctx) : v;
}

function storyLifeboatView(ctx: ShotContext, distance = 420): View {
  if (ctx.ship === "concordia") return concordiaView("giglio-boats", ctx);
  if (ctx.ship === "fitzgerald") return fitzgeraldBoatView(ctx);
  if (ctx.ship === "carpathia") return carpathiaBoatView(ctx);
  const drift = Math.sin(ctx.t / 900) * 12 + ctx.wall * 0.15;
  const s = sternBody(ctx);
  const tgt = shipToThree(s, [-10, 0, 14]);
  // Keep looking at the surface where she went down, a little above the
  // ship so the rockets' bursts are in the frame.
  // (The Lusitania fired none: just over her. Her boats got away from
  // the starboard side, so her boat camera is off the starboard quarter.)
  // (Nor the Britannic: no rockets either, her boats from both sides.)
  const lusitania = ctx.ship === "lusitania" || ctx.ship === "britannic";
  tgt[1] = Math.max(tgt[1], 6) + (lusitania ? 6 : 22);
  const a = ((lusitania ? 145 : 215) * Math.PI) / 180 + drift / distance;
  // Around where she is (the hull drifts a little through the night).
  const o = shipToThree(s, [-60, 0, 10]);
  return {
    pos: [
      o[0] + Math.cos(a) * distance,
      2.2 + Math.sin(ctx.wall * 0.7) * 0.15,
      o[2] + Math.sin(a) * distance,
    ],
    target: tgt,
  };
}

/** Follows the bow down (under water), then circles the wreck (close by
 *  the little $1 Yacht, and kept clear of the rock in her lake). */
export function underwaterView(ctx: ShotContext): View {
  if (ctx.ship === "winterhaven") return quarryUnderwater(ctx);
  return isSmallBoat(ctx) ? smallBoatUnderwater(ctx) : storyUnderwaterView(ctx);
}

function storyUnderwaterView(ctx: ShotContext): View {
  if (ctx.ship === "concordia") return concordiaUnderwater(ctx);
  if (ctx.ship === "poseidon") return poseidonUnderwater(ctx);
  if (ctx.ship === "lusitania" || ctx.ship === "britannic")
    return lusitaniaUnderwater(ctx);
  if (ctx.ship === "carpathia") return carpathiaUnderwater(ctx);
  if (ctx.ship === "fitzgerald") return fitzgeraldUnderwater(ctx);
  if (ctx.ship === "empress") return empressView("fog-wreck", ctx);
  if (ctx.ship === "doria") return doriaView("doria-wreck", ctx);
  if (ctx.ship === "heritage") return heritageView("river-under", ctx);
  const b = bowBody(ctx);
  const mid = ctx.breakX !== null && b.part === "bow" ? ctx.breakX + 70 : 60;
  const tgt = shipToThree(b, [mid, 0, 6]);
  const floor = -ctx.seaDepthM;
  const onFloor = tgt[1] < floor + 60;
  if (onFloor) {
    const a = 0.9 + ctx.wall * 0.04;
    return {
      pos: [
        tgt[0] + Math.cos(a) * 150,
        Math.max(floor + 30, tgt[1] + 34),
        tgt[2] + Math.sin(a) * 150,
      ],
      target: tgt,
    };
  }
  const pos: V3 = [tgt[0] - 60, tgt[1] - 10, tgt[2] + 170];
  pos[1] = Math.min(pos[1], -4);
  return { pos, target: tgt };
}

/**
 * Whether the run has something to follow (`cinematicShot`'s `hit`): a hole
 * in her side, or a storm run (the Fitzgerald's deck openings never reach
 * the playback, so a storm run has none yet is still a run, not the title's
 * calm ship), or a ship adrift (the Carnival Triumph: a fire, no hole),
 * or one the ice crushes (the Endurance: the floes heel her before any
 * opening), or one a wave's blow heels (`blow`, the Queen Mary: nothing
 * opens her), or the wind's (the Vasa: the gusts heel her before her
 * gunports dip), or the planes' (the Lexington: a What if whose torpedoes
 * miss is still her day), or a car fire's (the Felicity Ace: her days
 * burning and adrift, even in calm seas), or a leaky one (the $1 Yacht:
 * plugged, she drives off across the lake).
 */
export function cinematicHit(
  openingCount: number,
  cause: ShipSpec["cause"],
  preview: boolean,
  blow = false
): boolean {
  return (
    openingCount > 0 ||
    ((cause === "storm" ||
      cause === "adrift" ||
      cause === "crushed" ||
      cause === "gust" ||
      cause === "airstrike" ||
      cause === "sandbar" ||
      cause === "snag" ||
      cause === "melt" ||
      cause === "carfire" ||
      cause === "leaky" ||
      blow) &&
      !preview)
  );
}

/**
 * The long hours of the boats and the rockets: these shots in turn, each
 * this long (shown s; 16 s at ×30), so she is seen close and from all round.
 */
const LONG_NIGHT = [
  "lifeboat",
  "night-bow",
  "night-boats",
  "night-stern",
] as const satisfies readonly ShotId[];
export const LONG_NIGHT_S = 480;

/** Which scripted shot plays at `t` (cinematic camera). */
export function cinematicShot(
  track: Pick<SimTrack, "events" | "brokeAtT" | "sankAtT"> &
    Partial<Pick<SimTrack, "storm" | "frames">>,
  t: number,
  ship: ShipId = "titanic",
  /** False for a run with no holes (the title's calm ship). */
  hit = true,
  /** The Carnival Triumph's What if with no fire (her R11), or the
   *  Endurance's with the ice letting go (her R8). */
  calm = false,
  /** The ship herself, where the shots follow what she does (the toy
   *  spill: whether her containers go). Missing: the story's own. */
  hull?: Pick<ShipSpec, "id"> & Partial<Pick<ShipSpec, "lashed" | "kraken">>
): ShotId {
  if (hull?.kraken) return krakenShot(hull.kraken, t);
  if (ship === "lusitania") return hit ? lusitaniaShot(track, t) : "afternoon";
  if (ship === "carpathia") return hit ? carpathiaShot(track, t) : "afternoon";
  if (ship === "britannic") return hit ? britannicShot(track, t) : "morning";
  if (ship === "fitzgerald") return hit ? fitzgeraldShot(track, t) : "storm";
  if (ship === "concordia") return hit ? concordiaShot(track, t) : "giglio";
  if (ship === "poseidon")
    return hit ? poseidonShot(track, t) : "poseidon-party";
  if (ship === "olympic") return hit ? olympicShot(track, t) : "afternoon";
  if (ship === "normandie") return hit ? normandieShot(track, t) : "pier-fire";
  if (ship === "empress") return hit ? empressShot(track, t) : "fog-night";
  if (ship === "doria") return hit ? doriaShot(track, t) : "doria-night";
  if (ship === "elizabeth") return hit ? harbourShot(track, t) : "harbour-fire";
  if (ship === "mary") return hit ? galeShot(track, t) : "gale";
  if (ship === "tokio")
    return hit
      ? toyShot(track as SimTrack, t, hull ?? { id: "tokio" })
      : "toy-storm";
  if (ship === "arizona") return hit ? pearlShot(track, t) : "pearl-morning";
  if (ship === "vasa") return hit ? vasaShot(track, t) : "vasa-sail";
  if (ship === "revenge") return hit ? revengeShot(track, t) : "bar-sail";
  if (ship === "arabia")
    return hit || t > -5 ? arabiaShot(track, t) : "snag-steam";
  if (ship === "icecream")
    return hit || t > -4 ? icecreamShot(track, t) : "melt-sail";
  if (ship === "winterhaven")
    return hit || calm ? quarryShot(track, t, calm) : "quarry-float";
  if (ship === "lexington") return hit ? coralShot(track, t) : "coral-fleet";
  if (ship === "heritage") return hit ? heritageShot(track, t) : "river-midday";
  if (ship === "triumph") return hit ? triumphShot(t, calm) : "gulf-calm";
  if (ship === "felicity")
    return hit ? felicityShot(track, t, calm) : "cars-calm";
  if (ship === "endurance")
    return hit ? enduranceShot(track, t, calm) : "ice-calm";
  const firstOf = (kind: string): number | null => {
    for (const e of track.events) if (e.kind === kind) return e.t;
    return null;
  };
  const landed = firstOf("bow-lands");
  if (landed !== null && t >= landed - 4) return "wreck";
  if (track.sankAtT !== null && t >= track.sankAtT + 8) return "follow-bow";
  if (track.sankAtT !== null && t >= track.sankAtT - 40) return "plunge";
  if (track.brokeAtT !== null && t >= track.brokeAtT - 60) return "break";
  const lastBoat = firstOf("last-boat");
  if (lastBoat !== null && t >= lastBoat) return "wide-starboard";
  // The front deck going under: close on her bow.
  const bowUnder = firstOf("forecastle-under");
  if (bowUnder !== null && t >= bowUnder - 60 && t < bowUnder + 240)
    return "night-bow";
  const rocket = firstOf("rocket");
  if (rocket !== null && t >= rocket - 30)
    return LONG_NIGHT[
      Math.floor((t - rocket + 30) / LONG_NIGHT_S) % LONG_NIGHT.length
    ];
  if (t >= 600) return "along-hull";
  return "establishing";
}

/** Is the ship on the stage the $1 Yacht, in any story? */
function isSmallBoat(ctx: Pick<ShotContext, "ship" | "hull">): boolean {
  return (ctx.hull ?? ctx.ship) === "winterhaven";
}

/** A small boat's camera keeps this far over (or under) the water (m)... */
const SMALL_BOAT_OVER_M = 1.2;
const SMALL_BOAT_UNDER_M = 0.8;
/** ...and this far off the floor. */
const SMALL_BOAT_FLOOR_M = 1;

/**
 * A story's shot brought in for the $1 Yacht, 17 m long: the story's shots
 * are framed for its own ship, and she would be a dot in them. The whole view shrinks about her by her length over
 * that ship's, staying on its own side of the water and off the floor.
 */
function smallBoatView(v: View, ctx: ShotContext): View {
  const k = winterhaven.loa / getShip(ctx.ship ?? "titanic").loa;
  const b = bowBody(ctx);
  const about = shipToThree(b, [0, 0, winterhaven.draught]);
  const near = (p: V3): V3 => [
    about[0] + (p[0] - about[0]) * k,
    about[1] + (p[1] - about[1]) * k,
    about[2] + (p[2] - about[2]) * k,
  ];
  const pos = near(v.pos);
  pos[1] =
    v.pos[1] >= 0
      ? Math.max(pos[1], SMALL_BOAT_OVER_M)
      : Math.max(
          Math.min(pos[1], -SMALL_BOAT_UNDER_M),
          -ctx.seaDepthM + SMALL_BOAT_FLOOR_M
        );
  return { ...v, pos, target: near(v.target) };
}

/** The small boat's under-water camera stands this far from her (m). */
const SMALL_BOAT_ORBIT_M = 13;

/** Circling the small boat under water: looking up at her while she is at
 *  the top, and down on her once she is near the floor. */
function smallBoatUnderwater(ctx: ShotContext): View {
  const target = shipToThree(bowBody(ctx), [0, 0, 1.5]);
  const floor = -ctx.seaDepthM;
  const y = target[1] < floor + 5 ? target[1] + 3 : target[1] - 2;
  const a = 0.9 + ctx.wall * 0.04;
  return {
    pos: [
      target[0] + Math.cos(a) * SMALL_BOAT_ORBIT_M,
      Math.max(Math.min(y, -SMALL_BOAT_UNDER_M), floor + SMALL_BOAT_FLOOR_M),
      target[2] + Math.sin(a) * SMALL_BOAT_ORBIT_M,
    ],
    target,
  };
}

/** A ship's length and her height over the water (funnels, boxes). */
function sizeOf(id: ShipId): { len: number; h: number } {
  const s = getShip(id);
  const top = Math.max(
    ...s.funnels.map((f) => f.topZ),
    ...s.superstructure.map((b) => b.topZ)
  );
  return { len: s.loa, h: top - s.draught };
}

/**
 * How much further back a crossover's shots stand (1.35.1): the story's
 * shots are framed for its own ship, so a bigger ship in them (the Icon in
 * the Titanic's night) would be cut off. Her length or height over the
 * story ship's, whichever is more, never closer (1) and at most 2.2.
 */
export function crossoverScale(
  hull?: ShipId,
  ship: ShipId = "titanic"
): number {
  // (The quarry's shots grow with the lake: `quarryShots.ts`.)
  if (
    !hull ||
    hull === ship ||
    ship === "winterhaven" ||
    ship === "revenge" ||
    ship === "arabia" ||
    ship === "icecream"
  )
    return 1;
  const a = sizeOf(hull);
  const b = sizeOf(ship);
  return Math.min(2.2, Math.max(1, a.len / b.len, a.h / b.h));
}

/** Shots that stand on her (her bridge and stern cameras): never pulled. */
const ON_BOARD: ReadonlySet<ShotId> = new Set(["deck", "astern"]);

/**
 * The camera for a scripted shot; in a crossover, out from its target by
 * `crossoverScale` (above the water only: an underwater shot keeps its
 * murk, and a camera below its target keeps its height). A giant
 * (`framesBySize`) on a known screen (`ctx.lens`) is framed by her own
 * size instead (`frameBySize`), and the view says so (`framed`): every
 * shot whose camera is over the sea, even looking down under it.
 */
export function shotView(shot: ShotId, ctx: ShotContext): View {
  if (ctx.ship === "winterhaven") return storyShotView(shot, ctx);
  if (isSmallBoat(ctx))
    return shot === "wreck" || shot === "follow-bow"
      ? smallBoatUnderwater(ctx)
      : smallBoatView(storyShotView(shot, ctx), ctx);
  const v = storyShotView(shot, ctx);
  if (ON_BOARD.has(shot) || isKrakenShot(shot) || v.pos[1] < 0) return v;
  // (A giant's target can be under the sea from a camera over it: the
  // story's waterline is above hers, 9 m down.)
  if (ctx.lens && framesBySize(ctx.hull) && validLens(ctx.lens))
    return ctx.framing
      ? frameBySizeCached(
          ctx.framing,
          shot,
          v,
          ctx.bodies,
          ctx.hull!,
          ctx.breakX,
          ctx.lens,
          ctx.wall
        )
      : frameBySize(v, ctx.bodies, ctx.hull!, ctx.breakX, ctx.lens);
  if (v.target[1] < 0) return v;
  const k = crossoverScale(ctx.hull, ctx.ship);
  return k <= 1 ? v : { ...v, pos: pulledBack(v, k) };
}

/**
 * The camera `k` times as far from its target, the same way (a camera
 * below its target keeps its height, so one on the water stays there).
 */
function pulledBack(v: View, k: number): V3 {
  const [tx, ty, tz] = v.target;
  const dy = v.pos[1] - ty;
  return [
    tx + (v.pos[0] - tx) * k,
    dy > 0 ? ty + dy * k : v.pos[1],
    tz + (v.pos[2] - tz) * k,
  ];
}

// ---------------------------------------------------------------------------
// The giants framed by their own size (seas upgrades R6)

/**
 * The giants: the Icon class and the Wonder (the cruise ships with their
 * own deck cameras), 362–365 m long and 70–80 m tall. No story's shots
 * hold them (a story's shots are framed for its own ship, and
 * `crossoverScale`'s 2.2 still crops them on a phone or in a close shot),
 * so their story shots that stand off them fit them to the screen.
 */
export function framesBySize(ship: ShipId | null | undefined): boolean {
  return hasCruiseDeckViews(ship);
}

function validLens(lens: ShotLens): boolean {
  return lens.aspect > 0 && lens.fovDeg > 0 && lens.fovDeg < 180;
}

/** Her share of the screen's width and height a framed shot fills at most. */
export const FRAME_FILL = { x: 0.86, y: 0.78 } as const;

/**
 * A framed shot looks at her middle instead of its own target when that
 * stands it this many times closer (its target far off her).
 */
export const FRAME_RECENTRE = 1.5;

/** A framed shot stands at most this far from its target (m). */
export const FRAME_MAX_M = 3000;

/** Her bounding box in her ship frame (hull boxes and funnel tops). */
interface ShipExtent {
  x: [number, number];
  y: [number, number];
  z: [number, number];
}

const EXTENTS = new Map<ShipId, ShipExtent>();

function extentOf(ship: ShipId): ShipExtent {
  const known = EXTENTS.get(ship);
  if (known) return known;
  const boxes = hullBoxesFor(ship);
  const spec = getShip(ship);
  const e: ShipExtent = {
    x: [
      Math.min(...boxes.map((b) => b.x[0])),
      Math.max(...boxes.map((b) => b.x[1])),
    ],
    y: [
      Math.min(...boxes.map((b) => b.y[0])),
      Math.max(...boxes.map((b) => b.y[1])),
    ],
    z: [
      Math.min(...boxes.map((b) => b.z[0])),
      Math.max(...boxes.map((b) => b.z[1]), ...spec.funnels.map((f) => f.topZ)),
    ],
  };
  EXTENTS.set(ship, e);
  return e;
}

/**
 * What of her a shot must hold (three.js points): each body's box (the
 * bow from the break forward, the stern aft of it) under its pose, cut at
 * the sea: its corners above the water and where its edges cross it.
 * Empty once she is all under.
 */
export function framePoints(
  bodies: readonly BodyPose[],
  ship: ShipId,
  breakX: number | null
): V3[] {
  const e = extentOf(ship);
  const out: V3[] = [];
  for (const b of bodies) {
    const xs: [number, number] =
      breakX === null || b.part === "whole"
        ? e.x
        : b.part === "bow"
          ? [Math.max(e.x[0], breakX), e.x[1]]
          : [e.x[0], Math.min(e.x[1], breakX)];
    const corners: V3[] = [];
    for (let i = 0; i < 8; i += 1)
      corners.push(
        shipToThree(b, [xs[i & 1], e.y[(i >> 1) & 1], e.z[(i >> 2) & 1]])
      );
    for (const c of corners) if (c[1] >= 0) out.push(c);
    // The 12 edges: corners one bit apart.
    for (let i = 0; i < 8; i += 1)
      for (const bit of [1, 2, 4]) {
        const j = i | bit;
        if (j === i) continue;
        const a = corners[i];
        const c = corners[j];
        if (a[1] >= 0 === c[1] >= 0) continue;
        const s = a[1] / (a[1] - c[1]);
        out.push([a[0] + (c[0] - a[0]) * s, 0, a[2] + (c[2] - a[2]) * s]);
      }
  }
  return out;
}

/**
 * Whether every point is in front of a camera at `pos` looking at
 * `target` and within `tanX`, `tanY` of its middle (tangents of the half
 * angles across and up).
 */
export function pointsInFrame(
  pos: readonly number[],
  target: readonly number[],
  points: readonly (readonly number[])[],
  tanX: number,
  tanY: number
): boolean {
  let fx = target[0] - pos[0];
  let fy = target[1] - pos[1];
  let fz = target[2] - pos[2];
  const fl = Math.hypot(fx, fy, fz);
  if (!(fl > 0)) return false;
  fx /= fl;
  fy /= fl;
  fz /= fl;
  // Right = forward × up (world up), level; up = right × forward.
  let rx = -fz;
  let rz = fx;
  const rl = Math.hypot(rx, rz);
  if (rl < 1e-6) {
    rx = 1;
    rz = 0;
  } else {
    rx /= rl;
    rz /= rl;
  }
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;
  for (const p of points) {
    const dx = p[0] - pos[0];
    const dy = p[1] - pos[1];
    const dz = p[2] - pos[2];
    const depth = dx * fx + dy * fy + dz * fz;
    if (depth <= 1) return false;
    if (Math.abs(dx * rx + dz * rz) > tanX * depth) return false;
    if (Math.abs(dx * ux + dy * uy + dz * uz) > tanY * depth) return false;
  }
  return true;
}

/** Whether a three.js point is inside her hull boxes (any body). */
function insideHer(
  p: readonly number[],
  bodies: readonly BodyPose[],
  boxes: readonly HullBox[]
): boolean {
  return bodies.some((b) => {
    const q = threeToShip(b, p);
    return boxes.some((x) => insideBox(q, x, 0.6));
  });
}

/**
 * How many times as far back (`pulledBack`) a view must stand for every
 * point to fit within `tanX`, `tanY`, at most `maxM` from its target: at least 1 (`fits` false, and `k` the furthest, when even that
 * far is not enough).
 */
function pullToFit(
  v: View,
  pts: readonly V3[],
  tanX: number,
  tanY: number,
  maxM: number
): { k: number; most: number; fits: boolean } {
  const fits = (k: number) =>
    pointsInFrame(pulledBack(v, k), v.target, pts, tanX, tanY);
  const dist = Math.hypot(
    v.pos[0] - v.target[0],
    v.pos[1] - v.target[1],
    v.pos[2] - v.target[2]
  );
  const most = Math.max(1, maxM / Math.max(dist, 1));
  if (pts.length === 0 || fits(1)) return { k: 1, most, fits: true };
  if (!fits(most)) return { k: most, most, fits: false };
  let lo = 1;
  let hi = most;
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  return { k: hi, most, fits: true };
}

/**
 * A story shot framed by her own size: as far back from its target, the
 * same way (`pulledBack`), as it takes for what of her is above the sea
 * (`framePoints`: her length, her height, her list, trim or break) to fit
 * `FRAME_FILL` of a screen this shape; never closer than the story's own
 * shot, and never inside her. A target so far off her that she would
 * fit only `FRAME_RECENTRE` times further back than from her middle, or
 * not within `FRAME_MAX_M` (or the fog's `lens.clearM`) at all, moves to
 * her middle, the camera with it (the same height, the same way across).
 * All of her under the sea: framed by `lastAbove` (what of her was last
 * above it) when given, else the story's own shot.
 */
export function frameBySize(
  v: View,
  bodies: readonly BodyPose[],
  ship: ShipId,
  breakX: number | null,
  lens: ShotLens,
  lastAbove?: readonly V3[]
): View {
  const { view, k } = frameFit(v, bodies, ship, breakX, lens, lastAbove).fit;
  return { pos: pulledBack(view, k), target: view.target, framed: true };
}

interface FrameFit {
  /** The view pulled back: the story's, or moved to her middle. */
  fit: { view: View; k: number };
  /** Whether it moved to her middle (`FRAME_RECENTRE`). */
  centred: boolean;
  /** What of her was framed (empty: all of her under, nothing to frame). */
  pts: readonly V3[];
}

function frameFit(
  v: View,
  bodies: readonly BodyPose[],
  ship: ShipId,
  breakX: number | null,
  lens: ShotLens,
  lastAbove?: readonly V3[]
): FrameFit {
  const tanY = Math.tan((lens.fovDeg * Math.PI) / 360);
  const tanX = tanY * lens.aspect * FRAME_FILL.x;
  const tanV = tanY * FRAME_FILL.y;
  const above = framePoints(bodies, ship, breakX);
  const pts = above.length === 0 && lastAbove ? lastAbove : above;
  const maxM = Math.min(FRAME_MAX_M, lens.clearM ?? Infinity);
  let view = v;
  let centred = false;
  let fit = pullToFit(view, pts, tanX, tanV, maxM);
  if (fit.k > 1) {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const p of pts)
      for (let i = 0; i < 3; i += 1) {
        lo[i] = Math.min(lo[i], p[i]);
        hi[i] = Math.max(hi[i], p[i]);
      }
    const mid: V3 = [
      (lo[0] + hi[0]) / 2,
      (lo[1] + hi[1]) / 2,
      (lo[2] + hi[2]) / 2,
    ];
    const there = pullToFit(centredOn(v, mid), pts, tanX, tanV, maxM);
    if (!fit.fits || (there.fits && fit.k > FRAME_RECENTRE * there.k)) {
      view = centredOn(v, mid);
      centred = true;
      fit = there;
    }
  }
  const { most } = fit;
  let { k } = fit;
  // A shot whose way back runs through her: on out past her.
  const boxes = hullBoxesFor(ship);
  while (k < most && insideHer(pulledBack(view, k), bodies, boxes))
    k = Math.min(most, k + 0.05);
  return { fit: { view, k }, centred, pts: above };
}

/** `v` moved to look at `mid`: the same height, the same way across. */
function centredOn(v: View, mid: V3): View {
  return {
    pos: [
      mid[0] + v.pos[0] - v.target[0],
      v.pos[1],
      mid[2] + v.pos[2] - v.target[2],
    ],
    target: mid,
  };
}

// ---------------------------------------------------------------------------
// Framing the giants once in a while, not every frame

/**
 * Framing a giant (`frameFit`: two bisections over her box, her hull
 * walked) costs too much for every frame on an iPad, and she changes
 * slowly: a `FrameCache` keeps each shot's framing (its distance from its
 * target and whether it looks at her middle) and frames her again only
 * when the screen, the fog, her break or the shot's lens changed, when
 * she or the shot moved a lot, or `FRAME_EVERY_S` after the last time
 * when either moved at all; the camera's spring smooths between. In
 * between, a frame costs a few sums and no allocation. It also keeps what
 * of her was last above the sea, so she going all under keeps the shot
 * where it was instead of snapping to the story's own.
 */
export interface FrameCache {
  /** How many times she was framed (tests: proof it was reused). */
  computes: number;
  /** @internal */
  readonly shots: Map<ShotId, FrameEntry>;
  /** @internal What of her was last above the sea (her hull's). */
  lastAbove: V3[];
  /** @internal */
  lastAboveHull: ShipId | null;
}

/** @internal One shot's framing, as it was framed. */
interface FrameEntry {
  hull: ShipId;
  aspect: number;
  fovDeg: number;
  clearM: number;
  breakX: number | null;
  /** Her bodies' poses, flattened (part index, x, y, z, pitch, roll, yaw). */
  pose: number[];
  /** The story shot's offset from its target, and its target. */
  off: V3;
  target: V3;
  wall: number;
  /** Framed: the distance from the target, and her middle (centred). */
  dist: number;
  centred: boolean;
  mid: V3;
  /** Where her first body stood (three.js x, z): her middle rides with her. */
  at: [number, number];
  /** The view handed out (rewritten each frame: never kept by callers). */
  out: View;
}

/** A framed shot is framed again at most this often while she moves (s). */
export const FRAME_EVERY_S = 0.25;

/** Moved less than this, a framing waits for `FRAME_EVERY_S` (m, rad). */
const FRAME_STILL = { m: 0.05, rad: 0.0005 } as const;

/** Moved more than this, she is framed again at once (m, rad). */
const FRAME_JUMP = { m: 20, rad: 0.1 } as const;

export function createFrameCache(): FrameCache {
  return { computes: 0, shots: new Map(), lastAbove: [], lastAboveHull: null };
}

const PART_INDEX = { whole: 0, bow: 1, stern: 2 } as const;

/** How far she or the shot moved since `e` was framed (largest m, rad). */
function frameDrift(
  e: FrameEntry,
  v: View,
  bodies: readonly BodyPose[]
): { m: number; rad: number } {
  let m = 0;
  let rad = 0;
  for (let i = 0; i < bodies.length; i += 1) {
    const b = bodies[i];
    const o = i * 7;
    m = Math.max(
      m,
      Math.abs(b.x - e.pose[o + 1]),
      Math.abs(b.y - e.pose[o + 2]),
      Math.abs(b.z - e.pose[o + 3])
    );
    rad = Math.max(
      rad,
      Math.abs(b.pitch - e.pose[o + 4]),
      Math.abs(b.roll - e.pose[o + 5]),
      Math.abs(b.yaw - e.pose[o + 6])
    );
  }
  // The shot: its target, and its offset (the way back, and how far).
  const ox = v.pos[0] - v.target[0];
  const oy = v.pos[1] - v.target[1];
  const oz = v.pos[2] - v.target[2];
  const la = Math.hypot(ox, oy, oz);
  const lb = Math.hypot(e.off[0], e.off[1], e.off[2]);
  const dot =
    la > 0 && lb > 0
      ? (ox * e.off[0] + oy * e.off[1] + oz * e.off[2]) / (la * lb)
      : 1;
  rad = Math.max(rad, Math.acos(Math.min(1, Math.max(-1, dot))));
  m = Math.max(
    m,
    Math.abs(la - lb),
    Math.abs(v.target[0] - e.target[0]),
    Math.abs(v.target[1] - e.target[1]),
    Math.abs(v.target[2] - e.target[2])
  );
  return { m, rad };
}

/** Whether `e` was framed for this screen, fog, hull, break and bodies. */
function sameSetting(
  e: FrameEntry,
  hull: ShipId,
  breakX: number | null,
  lens: ShotLens,
  bodies: readonly BodyPose[]
): boolean {
  if (
    e.hull !== hull ||
    e.breakX !== breakX ||
    e.aspect !== lens.aspect ||
    e.fovDeg !== lens.fovDeg ||
    e.clearM !== (lens.clearM ?? Infinity) ||
    e.pose.length !== bodies.length * 7
  )
    return false;
  for (let i = 0; i < bodies.length; i += 1)
    if (e.pose[i * 7] !== PART_INDEX[bodies[i].part]) return false;
  return true;
}

/** Frames her for `shot` now, into its entry (made the first time). */
function frameInto(
  cache: FrameCache,
  shot: ShotId,
  v: View,
  bodies: readonly BodyPose[],
  hull: ShipId,
  breakX: number | null,
  lens: ShotLens,
  wall: number
): FrameEntry {
  cache.computes += 1;
  if (cache.lastAboveHull !== hull) {
    cache.lastAbove.length = 0;
    cache.lastAboveHull = hull;
  }
  const r = frameFit(v, bodies, hull, breakX, lens, cache.lastAbove);
  if (r.pts.length > 0) {
    cache.lastAbove.length = 0;
    for (const p of r.pts) cache.lastAbove.push(p);
  }
  const { view, k } = r.fit;
  let e = cache.shots.get(shot);
  if (!e) {
    e = {
      hull,
      aspect: 0,
      fovDeg: 0,
      clearM: 0,
      breakX: null,
      pose: [],
      off: [0, 0, 0],
      target: [0, 0, 0],
      wall: 0,
      dist: 0,
      centred: false,
      mid: [0, 0, 0],
      at: [0, 0],
      out: { pos: [0, 0, 0], target: [0, 0, 0], framed: true },
    };
    cache.shots.set(shot, e);
  }
  e.hull = hull;
  e.aspect = lens.aspect;
  e.fovDeg = lens.fovDeg;
  e.clearM = lens.clearM ?? Infinity;
  e.breakX = breakX;
  e.pose.length = 0;
  for (const b of bodies)
    e.pose.push(PART_INDEX[b.part], b.x, b.y, b.z, b.pitch, b.roll, b.yaw);
  for (let i = 0; i < 3; i += 1) {
    e.off[i] = v.pos[i] - v.target[i];
    e.target[i] = v.target[i];
    e.mid[i] = view.target[i];
  }
  e.wall = wall;
  e.centred = r.centred;
  e.dist =
    k *
    Math.hypot(
      view.pos[0] - view.target[0],
      view.pos[1] - view.target[1],
      view.pos[2] - view.target[2]
    );
  e.at[0] = bodies[0]?.x ?? 0;
  e.at[1] = -(bodies[0]?.y ?? 0);
  return e;
}

/**
 * `frameBySize` through `cache`: framed again only when needed (see
 * `FrameCache`), else the last framing (its distance, and her middle
 * riding with her) applied to this frame's story shot. The view returned
 * is the cache's own, rewritten on the next call for the same shot.
 */
export function frameBySizeCached(
  cache: FrameCache,
  shot: ShotId,
  v: View,
  bodies: readonly BodyPose[],
  hull: ShipId,
  breakX: number | null,
  lens: ShotLens,
  wall: number
): View {
  let e = cache.shots.get(shot);
  if (!e || !sameSetting(e, hull, breakX, lens, bodies))
    e = frameInto(cache, shot, v, bodies, hull, breakX, lens, wall);
  else {
    const drift = frameDrift(e, v, bodies);
    const jumped = drift.m > FRAME_JUMP.m || drift.rad > FRAME_JUMP.rad;
    const moved = drift.m > FRAME_STILL.m || drift.rad > FRAME_STILL.rad;
    const due = wall - e.wall >= FRAME_EVERY_S || wall < e.wall;
    if (jumped || (moved && due))
      e = frameInto(cache, shot, v, bodies, hull, breakX, lens, wall);
  }
  return applyFrame(e, v, bodies);
}

/** The entry's framing on this frame's story shot, into `e.out`. */
function applyFrame(e: FrameEntry, v: View, bodies: readonly BodyPose[]): View {
  const out = e.out;
  const pos = out.pos;
  const target = out.target;
  if (e.centred) {
    // Her middle, moved as far as her first body moved since.
    const b = bodies[0];
    target[0] = e.mid[0] + (b ? b.x - e.at[0] : 0);
    target[1] = e.mid[1];
    target[2] = e.mid[2] + (b ? -b.y - e.at[1] : 0);
    pos[0] = target[0] + v.pos[0] - v.target[0];
    pos[1] = v.pos[1];
    pos[2] = target[2] + v.pos[2] - v.target[2];
  } else {
    for (let i = 0; i < 3; i += 1) {
      target[i] = v.target[i];
      pos[i] = v.pos[i];
    }
  }
  // As far back as framed (never closer than the shot), the same way.
  const dist = Math.hypot(
    pos[0] - target[0],
    pos[1] - target[1],
    pos[2] - target[2]
  );
  const k = Math.max(1, e.dist / Math.max(dist, 1e-9));
  const dy = pos[1] - target[1];
  pos[0] = target[0] + (pos[0] - target[0]) * k;
  if (dy > 0) pos[1] = target[1] + dy * k;
  pos[2] = target[2] + (pos[2] - target[2]) * k;
  return out;
}

function storyShotView(shot: ShotId, ctx: ShotContext): View {
  const w = bowBody(ctx);
  const s = sternBody(ctx);
  switch (shot) {
    case "afternoon":
    case "run-in":
    case "hit":
    case "list":
    case "boats":
    case "port-boats":
    case "bow-down":
    case "grounded":
    case "grounded-below":
    case "on-floor":
      return ctx.ship === "carpathia"
        ? carpathiaView(shot, ctx)
        : ctx.ship === "olympic"
          ? olympicView(shot, ctx)
          : lusitaniaView(shot, ctx);
    case "hawke-astern":
    case "stern-down":
      return olympicView(shot, ctx);
    case "morning":
    case "turn":
      return lusitaniaView(shot, ctx);
    case "giglio":
    case "giglio-strike":
    case "giglio-drift":
    case "giglio-boats":
    case "giglio-aground":
      return concordiaView(shot, ctx);
    case "poseidon-party":
    case "poseidon-wave":
    case "poseidon-roll":
    case "poseidon-keel":
    case "poseidon-dome":
    case "poseidon-dive":
    case "poseidon-floor":
      return poseidonView(shot, ctx);
    case "pier-fire":
    case "pier-hoses":
    case "pier-night":
    case "pier-roll":
    case "pier-rest":
      return normandieView(shot, ctx);
    case "harbour-fire":
    case "harbour-boats":
    case "harbour-night":
    case "harbour-roll":
    case "harbour-rest":
      return harbourView(shot, ctx);
    case "gale":
    case "gale-wave":
    case "gale-hit":
    case "gale-heel":
    case "gale-roll":
    case "gale-on":
      return galeView(shot, ctx);
    case "toy-storm":
    case "toy-wave":
    case "toy-tumble":
    case "toy-burst":
    case "toy-roll":
    case "toy-sea":
    case "toy-wide":
      return toyView(shot, ctx);
    case "pearl-morning":
    case "pearl-raid":
    case "pearl-blast":
    case "pearl-fire":
    case "pearl-fire-high":
    case "pearl-rest":
    case "pearl-today":
      return pearlView(shot, ctx);
    case "vasa-sail":
    case "vasa-gust":
    case "vasa-ports":
    case "vasa-over":
    case "vasa-gone":
      return vasaView(shot, ctx);
    case "bar-sail":
    case "bar-strike":
    case "bar-mast":
    case "bar-lean":
    case "bar-sunset":
    case "bar-boats":
    case "bar-slide":
    case "bar-shallows":
    case "bar-rest":
    case "kraken-calm":
    case "kraken-fight":
    case "kraken-away":
    case "kraken-under":
    case "kraken-whirl":
      return revengeView(shot, ctx);
    case "snag-steam":
    case "snag-strike":
    case "snag-deck":
    case "snag-lean":
    case "snag-boats":
    case "snag-settle":
    case "snag-rest":
      return arabiaView(shot, ctx);
    case "melt-sail":
    case "melt-drip":
    case "melt-cherry":
    case "melt-boats":
    case "melt-slide":
    case "melt-soup":
      return icecreamView(shot, ctx);
    case "quarry-float":
    case "quarry-launch":
    case "quarry-ledge":
    case "quarry-leak":
    case "quarry-jump":
    case "quarry-tip":
    case "quarry-bow":
    case "quarry-gone":
    case "quarry-under":
      return quarryView(shot, ctx);
    case "coral-fleet":
    case "coral-torpedo":
    case "coral-bombs":
    case "coral-steaming":
    case "coral-blast":
    case "coral-fire":
    case "coral-fire-wide":
    case "coral-abandon":
    case "coral-phelps":
    case "coral-sinking":
    case "coral-gone":
      return coralView(shot, ctx);
    case "fog-night":
    case "fog-run-in":
    case "fog-closing":
    case "fog-hit":
    case "fog-apart":
    case "fog-list":
    case "fog-going":
    case "fog-on-side":
    case "fog-wreck":
      return empressView(shot, ctx);
    case "doria-night":
    case "doria-run-in":
    case "doria-closing":
    case "doria-hit":
    case "doria-crushed":
    case "doria-list":
    case "doria-boats":
    case "doria-ile":
    case "doria-dawn":
    case "doria-air":
    case "doria-capsize":
    case "doria-going":
    case "doria-wreck":
      return doriaView(shot, ctx);
    case "river-midday":
    case "river-run-in":
    case "river-closing":
    case "river-hit":
    case "river-pushed":
    case "river-list":
    case "river-roll":
    case "river-rest":
    case "river-under":
      return heritageView(shot, ctx);
    case "gulf-calm":
    case "gulf-fire":
    case "gulf-smoke":
    case "gulf-adrift":
    case "gulf-stink":
    case "gulf-tent-city":
    case "gulf-tugs":
    case "gulf-tow":
    case "gulf-tow-wide":
    case "gulf-snap":
    case "gulf-mobile":
    case "gulf-cheer":
      return triumphView(shot, ctx);
    case "cars-calm":
    case "cars-fire":
    case "cars-chorus":
    case "cars-round":
    case "cars-ramp":
    case "cars-roof":
    case "cars-low":
    case "cars-tugs":
    case "cars-tow":
    case "cars-tow-wide":
    case "cars-list":
    case "cars-going":
    case "cars-gone":
      return felicityView(shot, ctx);
    case "ice-calm":
    case "ice-heel":
    case "ice-days":
    case "ice-squeeze":
    case "ice-cracks":
    case "ice-penguins":
    case "ice-boats":
    case "ice-camp":
    case "ice-stern-light":
    case "ice-masts":
    case "ice-buried":
    case "ice-dive":
    case "ice-lead":
      return enduranceView(shot, ctx);
    case "storm":
    case "storm-beam":
    case "deck":
    case "sisters":
    case "going":
    case "dive":
    case "strike":
    case "stern-roll":
    case "parts":
    case "astern":
      return fitzgeraldView(shot, ctx);
    case "establishing": {
      // With the iceberg by her (it sits off her starboard bow and slips
      // astern along that side), off her port bow instead, the berg
      // behind her: turning only with the night (still while paused).
      const a = ctx.iceberg
        ? -(0.55 + Math.max(0, ctx.t) * 0.0006)
        : 0.55 + ctx.t * 0.0006 + ctx.wall * 0.004;
      const tgt = shipToThree(w, [10, 0, 16]);
      return {
        // Close enough that the ship fills the frame for the opening minutes.
        pos: [tgt[0] + Math.cos(a) * 320, 52, tgt[2] + Math.sin(a) * 320],
        target: tgt,
      };
    }
    case "along-hull": {
      const u = ((ctx.t - 600) / 2400) % 1;
      const x = 120 - u * 240;
      const pos = shipToThree(w, [x, -70, 16]);
      pos[1] = Math.max(pos[1], 4);
      return { pos, target: shipToThree(w, [x - 60, 0, 18]) };
    }
    case "lifeboat":
      return storyLifeboatView(ctx);
    case "night-bow": {
      // Low off her port bow: the sea creeping up her front deck.
      const tgt = shipToThree(w, [52, 0, 14]);
      tgt[1] = Math.max(tgt[1], 7);
      return { pos: levelToThree(w, [215, 125, 15]), target: tgt };
    }
    case "night-boats": {
      // On the water off her port side: the boats coming down.
      const tgt = shipToThree(w, [-5, 8, 20]);
      tgt[1] = Math.max(tgt[1], 8);
      return { pos: levelToThree(w, [70, 175, 6]), target: tgt };
    }
    case "night-stern": {
      // Off her starboard quarter: her stern and screws lifting.
      const tgt = shipToThree(s, [-60, 0, 12]);
      tgt[1] = Math.max(tgt[1], 8);
      return { pos: levelToThree(s, [-235, -130, 12]), target: tgt };
    }
    case "wide-starboard": {
      const tgt = shipToThree(w, [0, 0, 14]);
      tgt[1] = Math.max(tgt[1], 6);
      return { pos: [tgt[0] - 90, 22, tgt[2] + 320], target: tgt };
    }
    case "break": {
      const x = ctx.breakX ?? -27;
      const tgt = shipToThree(s, [x + 25, 0, 16]);
      tgt[1] = Math.max(tgt[1], 4);
      return { pos: [tgt[0] + 15, 24, tgt[2] + 320], target: tgt };
    }
    case "plunge":
      return storyLifeboatView(ctx, 190);
    case "follow-bow":
    case "wreck":
      return underwaterView(ctx);
  }
}

// ---------------------------------------------------------------------------
// The Lusitania's afternoon (93 m of water, the bow on the floor while the
// stern is still up, the wreck on her starboard side).

/**
 * A point beside a body, level: [x along her heading, y to port] from the
 * body's origin (turned with her yaw, not her list or trim) at height `h`
 * over the still sea. Shots stand here so a list never tips them under.
 */
export function levelToThree(pose: BodyPose, p: readonly number[]): V3 {
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const ex = pose.x + cy * p[0] - sy * p[1];
  const ey = pose.y + sy * p[0] + cy * p[1];
  return [ex, p[2], -ey];
}

function lusitaniaShot(
  track: Pick<SimTrack, "events" | "brokeAtT" | "sankAtT">,
  t: number
): ShotId {
  const firstOf = (kind: string): number | null => {
    for (const e of track.events) if (e.kind === kind) return e.t;
    return null;
  };
  const sternUnder = firstOf("stern-under") ?? track.sankAtT;
  const landed = firstOf("bow-lands");
  if (t < 0) return "run-in";
  if (sternUnder !== null && t >= sternUnder + 6) return "on-floor";
  if (landed !== null && t >= landed - 4) {
    // Her bow on the floor while her stern is still up: above, then below.
    const end = sternUnder ?? landed + 60;
    return t < landed + (end - landed) * 0.55 ? "grounded" : "grounded-below";
  }
  const going =
    firstOf("forecastle-under") ??
    (sternUnder !== null ? sternUnder - 120 : null);
  if (going !== null && t >= going + 20) return "bow-down";
  if (t < 40) return "hit";
  const firstBoat = firstOf("boat-lowered");
  if (firstBoat === null || t < firstBoat) return "list";
  // The boats (starboard swung far out), then the port side's against her
  // hull, then the starboard boats again.
  if (t >= firstBoat + 240 && t < firstBoat + 390) return "port-boats";
  return "boats";
}

function lusitaniaView(shot: ShotId, ctx: ShotContext): View {
  const b = bowBody(ctx);
  const floor = -ctx.seaDepthM;
  const hitX = ctx.hitX ?? 63.7;
  const drift = ctx.wall * 0.004;
  switch (shot) {
    case "turn": {
      // The Britannic's turn for Kea: high off her port quarter, looking
      // over her bow as she swings toward the island, her wake behind.
      const tgt = shipToThree(b, [60, 0, 14]);
      return { pos: levelToThree(b, [-300, 190, 85]), target: tgt };
    }
    case "morning":
    case "afternoon": {
      // Circling slowly from her starboard bow: the coast behind her.
      const a = 0.55 + drift;
      return {
        pos: levelToThree(b, [Math.cos(a) * 320, -Math.sin(a) * 320, 42]),
        target: shipToThree(b, [5, 0, 18]),
      };
    }
    case "run-in": {
      // Before the hit: standing well ahead of where the torpedo will
      // strike, off her starboard bow, looking back along her course. She
      // steams toward us from the distance; the white track streaks in
      // from the left; they meet at the hit.
      const h = ctx.hitAt ?? shipToThree(b, [hitX, -13.4, 9]);
      const drift = Math.sin(ctx.wall * 0.05) * 6;
      return {
        pos: [h[0] + 300 + drift, 75, h[2] + 260],
        target: [h[0] - 90, 0, h[2] + 110],
      };
    }
    case "hit": {
      // Low off her starboard bow, looking aft at the hit: the track runs
      // in from the right, the column goes up; slowly pulling back.
      const k = 1 + Math.min(Math.max(0, ctx.t), 40) / 60;
      return {
        pos: levelToThree(b, [hitX + 120 * k, -150 * k, 12 + 6 * k]),
        target: shipToThree(b, [hitX - 25, -8, 16]),
      };
    }
    case "list":
      // Ahead on the starboard bow: she leans toward us, smoking.
      return {
        pos: levelToThree(b, [190, -250, 44]),
        target: shipToThree(b, [0, 0, 18]),
      };
    case "boats": {
      // Low on the starboard side, close: the boats hanging far out.
      const x = 10 + Math.sin(ctx.wall * 0.03) * 30;
      const tgt = shipToThree(b, [x - 10, -14, 20]);
      tgt[1] = Math.max(tgt[1], 4);
      return { pos: levelToThree(b, [x + 50, -165, 7]), target: tgt };
    }
    case "port-boats": {
      // High on the port quarter: her port side lifted, the boats in
      // against the hull.
      const tgt = shipToThree(b, [10, 12, 16]);
      return { pos: levelToThree(b, [-70, 120, 18]), target: tgt };
    }
    case "bow-down": {
      const tgt = shipToThree(b, [30, 0, 10]);
      tgt[1] = Math.max(tgt[1], 3);
      return { pos: levelToThree(b, [230, -200, 30]), target: tgt };
    }
    case "grounded": {
      // Off the starboard quarter, low: her stern and screws in the air.
      const tgt = shipToThree(b, [-75, 0, 8]);
      tgt[1] = Math.max(tgt[1], 8);
      return { pos: levelToThree(b, [-190, -150, 9]), target: tgt };
    }
    case "grounded-below": {
      // Under water on her starboard side: the bow dug into the floor, the
      // hull rising to the surface.
      const tgt = shipToThree(b, [55, 0, 6]);
      tgt[1] = Math.min(-8, Math.max(tgt[1], floor + 8));
      return {
        pos: levelToThree(b, [120, -125, Math.max(floor + 22, -60)]),
        target: tgt,
      };
    }
    default:
      return lusitaniaUnderwater(ctx);
  }
}

/**
 * The Britannic's morning: the Lusitania's story of shots (the hit, the
 * list, the boats, the bow on the floor, her side) with her turn for Kea
 * after the mine (from 40 s to 5 minutes).
 */
function britannicShot(
  track: Pick<SimTrack, "events" | "brokeAtT" | "sankAtT">,
  t: number
): ShotId {
  const shot = lusitaniaShot(track, t);
  return shot === "list" && t < 300 ? "turn" : shot;
}

/** Under water with her: following her bow down, then circling the wreck. */
function lusitaniaUnderwater(ctx: ShotContext): View {
  const b = bowBody(ctx);
  const floor = -ctx.seaDepthM;
  const tgt = shipToThree(b, [10, 4, 12]);
  tgt[1] = Math.min(-6, Math.max(tgt[1], floor + 6));
  // Swinging slowly to and fro off her starboard side, where her decks
  // face once she lies on that side (a starboard list turns them so).
  const a = Math.PI / 2 + 0.35 + Math.sin(ctx.wall * 0.03) * 0.6;
  const r = 115;
  return {
    pos: [
      tgt[0] + Math.cos(a) * r,
      Math.min(-6, Math.max(floor + 24, tgt[1] + 16)),
      tgt[2] + Math.sin(a) * r,
    ],
    target: tgt,
  };
}

// ---------------------------------------------------------------------------
// The Olympic's afternoon (20 m of water, the Hawke on her starboard side,
// no boats: she settles a little by the stern and anchors off Cowes).

/** Her shots after the Hawke's blow, by shown time (s). */
export const OLYMPIC_HIT_SHOT_S = 12;
export const OLYMPIC_ASTERN_S = 55;
/** Then circling her and low by her stern in turn, each this long (s). */
const OLYMPIC_CIRCLE_S = 200;
const OLYMPIC_STERN_S = 160;

function olympicShot(
  track: Pick<SimTrack, "events" | "brokeAtT" | "sankAtT">,
  t: number
): ShotId {
  // A What if that sinks her: the Lusitania's shots for her going.
  const firstOf = (kind: string): number | null => {
    for (const e of track.events) if (e.kind === kind) return e.t;
    return null;
  };
  const going =
    firstOf("forecastle-under") ??
    firstOf("bow-lands") ??
    firstOf("stern-under") ??
    track.sankAtT;
  if (t >= 0 && going !== null && t >= going - 60)
    return lusitaniaShot(track, t);
  if (t < 0) return "run-in";
  if (t < OLYMPIC_HIT_SHOT_S) return "hit";
  if (t < OLYMPIC_ASTERN_S) return "hawke-astern";
  const u = (t - OLYMPIC_ASTERN_S) % (OLYMPIC_CIRCLE_S + OLYMPIC_STERN_S);
  return u < OLYMPIC_CIRCLE_S ? "afternoon" : "stern-down";
}

/**
 * The Olympic's afternoon: the Hawke's run-in seen from out on her
 * starboard side (the cruiser between us and her quarter, the sun behind
 * us); the blow, close and low; then from her starboard quarter looking
 * back at the Hawke falling astern, her bow crushed; then circling her,
 * and low by her stern, where she has settled. Ship-sized offsets from
 * the hit (`hitX`), so any ship in her story is framed.
 */
/**
 * Ram mode's straight run-in (spec R17): from ahead of the hit and out on
 * the struck side, high, far enough back to hold her side at the hit and
 * the rammer coming straight in (she starts 30 s × her speed out), the
 * camera's distance shrinking with the gap. Numbers ours: the distance
 * 1.6 × the gap + 200 m (320–1200 m) holds the pair inside a portrait
 * iPad's 32° across; the camera a third of that up.
 */
export function ramRunInView(
  ctx: ShotContext,
  hitX: number,
  side: 1 | -1
): View | null {
  const ram = ctx.rammerAt;
  if (!ram) return null;
  const b = bowBody(ctx);
  const hit = shipToThree(b, [hitX, 0, 6]);
  const gap = Math.hypot(ram[0] - hit[0], ram[2] - hit[2]);
  const d = clamp(1.6 * gap + 200, 320, 1200);
  const mid: V3 = [(hit[0] + ram[0]) / 2, 6, (hit[2] + ram[2]) / 2];
  // The camera in her level frame: ahead of the hit, out on the struck
  // side beyond the middle of the gap.
  const pos = levelToThree(b, [
    hitX + 0.85 * d,
    side * -(gap / 2 + 0.3 * d),
    0.3 * d,
  ]);
  return { pos, target: mid };
}

/** The shortest rammer the aimed hit shot is framed for (m; ours: a
 *  small bow still gets a shot that shows the struck ship's side). */
const AIM_MIN_LENGTH_M = 100;

/**
 * Ram mode's hit shot, turned with the aim (2.0): a fixed three-quarter
 * view. With H the hit at her side, S her fore-and-aft axis, N her
 * outward normal on the struck side (toward the rammer) and R the
 * rammer's length (stem `rammerBowAt` to stern `rammerSternAt`; at least
 * `AIM_MIN_LENGTH_M`), the camera stands at H + S·(±0.9 R) + N·(0.6 R) +
 * up·(0.25 R), at the struck ship's end away from the rammer's stern, so
 * the rammer crosses the frame side-on, the hit sits where the two hulls
 * meet and the struck ship runs away into the distance; it looks at H
 * raised 5 m. Kept above the sea and floor. Unchanged when it is not an
 * aimed blow or she is not drawn. Numbers ours.
 */
export function aimedHitView(
  base: View,
  ctx: ShotContext,
  pose: BodyPose,
  hitX: number,
  side: 1 | -1
): View {
  const mid = ctx.rammerAt;
  const bow = ctx.rammerBowAt;
  if (!ctx.aimed || !mid || !bow) return base;
  const stern: V3 = ctx.rammerSternAt ?? [
    2 * mid[0] - bow[0],
    mid[1],
    2 * mid[2] - bow[2],
  ];
  const r = Math.max(
    AIM_MIN_LENGTH_M,
    Math.hypot(stern[0] - bow[0], stern[2] - bow[2])
  );
  // Her level frame on the sea: along her (S), out on the struck side (N).
  const h = levelToThree(pose, [hitX, 0, 0]);
  const ax = levelToThree(pose, [hitX + 1, 0, 0]);
  const s = [ax[0] - h[0], ax[2] - h[2]];
  const ay = levelToThree(pose, [hitX, side * -1, 0]);
  const n = [ay[0] - h[0], ay[2] - h[2]];
  // The end away from the rammer's stern (square on: ahead).
  const sternAlong = (stern[0] - h[0]) * s[0] + (stern[2] - h[2]) * s[1];
  const k = sternAlong > 1 ? -1 : 1;
  const pos: V3 = [
    h[0] + s[0] * k * 0.9 * r + n[0] * 0.6 * r,
    Math.max(8, 0.25 * r),
    h[2] + s[1] * k * 0.9 * r + n[1] * 0.6 * r,
  ];
  return {
    pos: clampAboveFloor(pos, ctx.seaDepthM),
    target: [h[0], 5, h[2]],
  };
}

function olympicView(shot: ShotId, ctx: ShotContext): View {
  const b = bowBody(ctx);
  const hitX = ctx.hitX ?? -119.6;
  const drift = ctx.wall * 0.004;
  // The struck side's: every offset out from her side below is to
  // starboard (y < 0) for the Hawke's, mirrored for a port-side blow.
  const m: 1 | -1 = ctx.hitSide === "port" ? -1 : 1;
  switch (shot) {
    case "run-in": {
      // Ram mode: the straight run-in, wide enough to hold both ships.
      const wide = ctx.straightRunIn ? ramRunInView(ctx, hitX, m) : null;
      if (wide) return wide;
      // High off her starboard side, ahead of the hit, looking aft past
      // the Hawke (running beside her, then turning in) to her quarter.
      const sway = Math.sin(ctx.wall * 0.05) * 6;
      return {
        pos: levelToThree(b, [hitX + 150 + sway, m * -250, 70]),
        target: shipToThree(b, [hitX - 35, m * -45, 4]),
      };
    }
    case "hit": {
      // Low off her starboard quarter, looking at the blow: the spray, the
      // Hawke's bow against her side; pulling back a little.
      const k = 1 + Math.min(Math.max(0, ctx.t), OLYMPIC_HIT_SHOT_S) / 24;
      const base = {
        pos: levelToThree(b, [hitX + 75 * k, m * -110 * k, 14 + 4 * k]),
        target: shipToThree(b, [hitX - 12, m * -8, 9]),
      };
      // Ram mode: turned with the aim, clear of the rammer.
      return aimedHitView(base, ctx, b, hitX, m);
    }
    case "hawke-astern": {
      // Off her starboard quarter, ahead of the hit, looking aft: her stern
      // in the near side of the frame and the Hawke falling astern beyond
      // it, her crushed bow toward us.
      const ram = ctx.rammerAt ?? levelToThree(b, [hitX - 150, m * -40, 5]);
      const stern = shipToThree(b, [hitX - 15, 0, 8]);
      const k = 0.65;
      return {
        pos: levelToThree(b, [hitX + 70, m * -85, 22]),
        target: [
          stern[0] + (ram[0] - stern[0]) * k,
          6,
          stern[2] + (ram[2] - stern[2]) * k,
        ],
      };
    }
    case "stern-down": {
      // Low off her starboard quarter, close: her stern settled, the sea
      // up over the red of her bottom paint there.
      return {
        pos: levelToThree(b, [hitX + 45, m * -175, 3]),
        target: shipToThree(b, [hitX + 65, 0, 9]),
      };
    }
    case "afternoon": {
      // Circling slowly from her starboard quarter.
      const a = 0.9 + drift;
      return {
        pos: levelToThree(b, [-Math.cos(a) * 340, -Math.sin(a) * 340, 46]),
        target: shipToThree(b, [-10, 0, 16]),
      };
    }
    default:
      // A What if that sinks her: the Lusitania's shots of her going.
      return lusitaniaView(shot, ctx);
  }
}

// ---------------------------------------------------------------------------
// The Fitzgerald's storm (162 m of water: her bow on the floor as her stern
// goes under, the stern rolling over, both parts apart on the floor). Shots
// above the sea stand at least 14 m up (her crests reach about 8 m, the
// three sisters a few more); the camera rig also keeps every camera clear
// of the local wave surface (`aboveWaves`).

/** Shown seconds after 3:30 PM for h:mm PM. */
function stormPm(h: number, m: number): number {
  return (h + 12 - 15) * 3600 + (m - 30) * 60;
}

/** Each of her storm shots in turn through the afternoon, this long (s). */
const STORM_SHOT_S = 900;
const STORM_CYCLE: readonly ShotId[] = ["storm", "storm-beam", "deck"];
/**
 * The dark stretches between her squalls (`SQUALLS`, storm.ts) when the
 * cinematic camera looks aft from her pilothouse at the Anderson's lights.
 */
const ASTERN_WINDOWS: readonly (readonly [number, number])[] = [
  [stormPm(5, 50), stormPm(6, 5)],
  [stormPm(6, 34), stormPm(6, 40)],
];

function fitzgeraldShot(
  track: Pick<SimTrack, "events" | "brokeAtT" | "sankAtT">,
  t: number
): ShotId {
  let bowUnder: number | null = null;
  let bowLands: number | null = null;
  let sternUnder: number | null = null;
  let sternLands: number | null = null;
  for (const e of track.events) {
    if (e.kind === "bow-under" && bowUnder === null) bowUnder = e.t;
    if (e.kind === "bow-lands" && bowLands === null) bowLands = e.t;
    if (e.kind === "stern-under" && sternUnder === null) sternUnder = e.t;
    if (e.kind === "stern-lands" && sternLands === null) sternLands = e.t;
  }
  if (sternLands !== null && t >= sternLands + 4) return "parts";
  if (sternUnder !== null && t >= sternUnder - 0.5) return "stern-roll";
  if (bowLands !== null && t >= bowLands - 3) return "strike";
  if (bowUnder !== null && t >= bowUnder + 8) return "dive";
  if (bowUnder !== null && t >= bowUnder - 30) return "going";
  if (t >= stormPm(7, 0)) return "sisters";
  // Looking aft when the snow thins in the dark: the Anderson's lights.
  for (const [a, b] of ASTERN_WINDOWS) if (t >= a && t < b) return "astern";
  const i = Math.floor(Math.max(0, t) / STORM_SHOT_S) % STORM_CYCLE.length;
  return STORM_CYCLE[i];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function fitzgeraldView(shot: ShotId, ctx: ShotContext): View {
  const b = bowBody(ctx);
  const s = sternBody(ctx);
  const floor = -ctx.seaDepthM;
  const breakX = ctx.breakX ?? 18;
  // Her two on-deck shots stand on the Fitzgerald's low deck: on a big
  // cruise ship (a crossover: the Icon class, the Wonder) they would sit
  // inside her, so they use her own stern (looking forward) and bridge
  // (looking aft) cameras.
  if (hasCruiseDeckViews(ctx.hull) && shot === "deck")
    return cruiseSternView(ctx);
  if (hasCruiseDeckViews(ctx.hull) && shot === "astern")
    return cruiseBridgeView(ctx);
  switch (shot) {
    case "storm": {
      // High on her starboard quarter (26–43° off astern: nearer dead
      // astern her square house and long side read as a kink), looking
      // along her: the seas rolling up from astern and overtaking her.
      const a = 0.6 + 0.15 * Math.sin(ctx.wall * 0.01);
      return {
        pos: levelToThree(b, [-360 * Math.cos(a), -360 * Math.sin(a), 65]),
        target: shipToThree(b, [15, 0, 10]),
      };
    }
    case "storm-beam":
      // Low off her starboard beam: the seas over her low deck.
      return {
        pos: levelToThree(b, [-90, -245, 26]),
        target: shipToThree(b, [-5, 0, 13]),
      };
    case "deck":
      // Over her after house's starboard side, looking forward along her
      // deck to the pilothouse (riding with her).
      return {
        pos: shipToThree(s, [-104, -13.5, 30]),
        target: shipToThree(s, [50, 0, 12]),
      };
    case "sisters": {
      // Wide on her starboard quarter: the big seas overtaking her.
      const tgt = shipToThree(b, [-20, 0, 10]);
      // (High enough to see her deck over the crest between.)
      return { pos: levelToThree(b, [-290, -260, 50]), target: tgt };
    }
    case "going": {
      // Off her starboard bow as her bow goes under.
      const tgt = shipToThree(b, [30, 0, 8]);
      tgt[1] = Math.max(tgt[1], 2);
      return { pos: levelToThree(b, [215, -240, 48]), target: tgt };
    }
    case "astern":
      // From her pilothouse's top, aft over her deck and after house to
      // the Anderson's lights astern (a little to starboard).
      return {
        pos: shipToThree(b, [101, -5, 24.5]),
        target: shipToThree(b, [-1500, -40, 16]),
      };
    case "dive": {
      // Under water beside her bow, going down with it (about 75 m off).
      const tgt = shipToThree(b, [60, 0, 6]);
      tgt[1] = clamp(tgt[1], floor + 8, -10);
      const pos = levelToThree(b, [45, -75, 0]);
      pos[1] = clamp(tgt[1] + 8, floor + 14, -14);
      return { pos, target: tgt };
    }
    case "strike": {
      // Low on the floor ahead of her starboard bow, looking back along
      // the clay: her bow strikes it (the plume) while her hull rises
      // behind toward the surface. About 85 m off.
      const tgt = shipToThree(b, [85, 0, 4]);
      tgt[1] = clamp(tgt[1], floor + 4, -14);
      const pos = levelToThree(b, [140, -60, 0]);
      pos[1] = floor + 9;
      return { pos, target: tgt };
    }
    case "stern-roll": {
      // Off her stern's starboard quarter, a little below it: the hull
      // turns over against the grey window of the surface. About 65 m.
      const tgt = shipToThree(s, [-60, 0, 4]);
      tgt[1] = clamp(tgt[1], floor + 8, -14);
      const pos = levelToThree(s, [-105, -50, 0]);
      pos[1] = clamp(tgt[1] - 6, floor + 12, -14);
      return { pos, target: tgt };
    }
    default:
      return fitzgeraldParts(ctx, breakX);
  }
}

/** Both parts on the floor, circled slowly from above the gap between them. */
function fitzgeraldParts(ctx: ShotContext, breakX: number): View {
  const floor = -ctx.seaDepthM;
  const bw = shipToThree(bowBody(ctx), [breakX + 20, 0, 4]);
  const st = shipToThree(sternBody(ctx), [breakX - 20, 0, 4]);
  const tgt: V3 = [
    (bw[0] + st[0]) / 2,
    clamp((bw[1] + st[1]) / 2, floor + 6, -14),
    (bw[2] + st[2]) / 2,
  ];
  const a = 0.9 + ctx.wall * 0.04;
  return {
    pos: [
      tgt[0] + Math.cos(a) * 80,
      clamp(tgt[1] + 26, floor + 18, -14),
      tgt[2] + Math.sin(a) * 80,
    ],
    target: tgt,
  };
}

/** Under water with her: her bow going down, then both parts on the floor. */
function fitzgeraldUnderwater(ctx: ShotContext): View {
  const floor = -ctx.seaDepthM;
  const b = bowBody(ctx);
  const tgt = shipToThree(b, [40, 0, 6]);
  if (tgt[1] < floor + 40) return fitzgeraldParts(ctx, ctx.breakX ?? 18);
  tgt[1] = clamp(tgt[1], floor + 8, -10);
  const pos = levelToThree(b, [20, -80, 0]);
  pos[1] = clamp(tgt[1] + 6, floor + 14, -14);
  return { pos, target: tgt };
}

/**
 * Her boat camera: off her starboard quarter, high enough to stay over
 * the crests between, where the Anderson's crew would have looked from.
 */
function fitzgeraldBoatView(ctx: ShotContext): View {
  const s = sternBody(ctx);
  const tgt = shipToThree(s, [-40, 0, 10]);
  tgt[1] = Math.max(tgt[1], 6);
  const a = 0.6 + Math.sin(ctx.wall * 0.02) * 0.1;
  return {
    pos: levelToThree(s, [-320 * Math.cos(a), -320 * Math.sin(a), 17]),
    target: tgt,
  };
}

// ---------------------------------------------------------------------------
// The Carpathia's morning (150 m of water; her torpedoes into her port
// side; upright on the floor). Her shots are the Lusitania's turned to her
// port side and her 170 m, with a second run-in and hit for the U-boat's
// torpedo at 10:50 AM.

/** Seconds before a torpedo's hit its run-in shot starts (its wake's 40 s). */
export const CARPATHIA_RUN_IN_S = 45;

/** Her torpedo hits after the first moment's pair (the U-boat's return). */
function lateHitOf(track: Pick<SimTrack, "events">, t: number): number | null {
  let late: number | null = null;
  for (const e of track.events)
    if (e.kind === "torpedo-hit" && e.t > 60 && e.t - CARPATHIA_RUN_IN_S <= t)
      late = e.t;
  return late;
}

/**
 * The torpedo her shots aim at, at `t` (index into the run's torpedoes in
 * landing order): the last whose run-in has begun, else the first.
 */
export function torpedoInView(
  torpedoes: readonly { t: number }[],
  t: number
): number {
  let k = 0;
  for (let i = 0; i < torpedoes.length; i += 1)
    if (torpedoes[i].t - CARPATHIA_RUN_IN_S <= t) k = i;
  return k;
}

function carpathiaShot(
  track: Pick<SimTrack, "events" | "brokeAtT" | "sankAtT">,
  t: number
): ShotId {
  const firstOf = (kind: string): number | null => {
    for (const e of track.events) if (e.kind === kind) return e.t;
    return null;
  };
  if (t < 0) return "run-in";
  const sternUnder = firstOf("stern-under") ?? track.sankAtT;
  const sternLands = firstOf("stern-lands");
  // Her way down (R22): her stern up as it goes, then under water as she
  // swings down to the floor, then circling the wreck.
  if (sternUnder !== null) {
    const landed = sternLands ?? sternUnder + 20;
    if (t >= landed + 8) return "on-floor";
    if (t >= sternUnder + 3) return "grounded-below";
    if (t >= sternUnder - 25) return "grounded";
  }
  const bowUnder = firstOf("bow-under");
  if (bowUnder !== null && t >= bowUnder - 20) return "bow-down";
  // The U-boat's torpedo at 10:50 AM: its run-in, then its hit.
  const late = lateHitOf(track, t);
  if (late !== null)
    return t < late ? "run-in" : t < late + 40 ? "hit" : "list";
  if (t < 40) return "hit";
  const firstBoat = firstOf("boat-lowered");
  if (firstBoat === null || t < firstBoat) return "list";
  const lastBoat = firstOf("last-boat");
  // The boats on her port side (the hits' side), a while on her starboard
  // side's, then (all away) her settling with the boats clear of her.
  if (lastBoat !== null && t >= lastBoat + 180) return "list";
  if (t >= firstBoat + 240 && t < firstBoat + 390) return "port-boats";
  return "boats";
}

function carpathiaView(shot: ShotId, ctx: ShotContext): View {
  const b = bowBody(ctx);
  const floor = -ctx.seaDepthM;
  const hitX = ctx.hitX ?? 12;
  const drift = ctx.wall * 0.004;
  switch (shot) {
    case "afternoon": {
      // Circling slowly from her port bow (the title).
      const a = 0.55 + drift;
      return {
        pos: levelToThree(b, [Math.cos(a) * 240, Math.sin(a) * 240, 32]),
        target: shipToThree(b, [0, 0, 16]),
      };
    }
    case "run-in": {
      // High over the sea off her port side, beside the far end of the
      // torpedo's track and a little ahead of it, looking in at where it
      // will strike: the white track streaks up the frame to her side.
      const h = ctx.hitAt ?? shipToThree(b, [hitX, 9.9, 9]);
      const sway = Math.sin(ctx.wall * 0.05) * 5;
      return {
        pos: [h[0] + 110 + sway, 85, h[2] - 640],
        target: [h[0] - 10, 4, h[2] - 140],
      };
    }
    case "hit": {
      // Low off her port bow, looking aft at the hit: the column goes up;
      // slowly pulling back.
      const since = ctx.t - (ctx.hitT ?? 0);
      const k = 1 + Math.min(Math.max(0, since), 40) / 60;
      return {
        pos: levelToThree(b, [hitX + 95 * k, 120 * k, 10 + 5 * k]),
        target: shipToThree(b, [hitX - 20, 6, 14]),
      };
    }
    case "list": {
      // Ahead on her port bow: down by the head, leaning toward us.
      const tgt = shipToThree(b, [0, 0, 15]);
      tgt[1] = Math.max(tgt[1], 5);
      return { pos: levelToThree(b, [150, 200, 36]), target: tgt };
    }
    case "boats": {
      // High off her port quarter: her boats on their falls, and those
      // away pulling clear of her on the sea between.
      const x = Math.sin(ctx.wall * 0.03) * 15;
      const tgt = shipToThree(b, [x - 15, 40, 6]);
      tgt[1] = Math.max(tgt[1], 3);
      return { pos: levelToThree(b, [x - 150, 200, 48]), target: tgt };
    }
    case "port-boats": {
      // High on her starboard quarter: that side's boats going down.
      const tgt = shipToThree(b, [0, -10, 14]);
      tgt[1] = Math.max(tgt[1], 4);
      return { pos: levelToThree(b, [-60, -110, 18]), target: tgt };
    }
    case "bow-down": {
      const tgt = shipToThree(b, [10, 0, 10]);
      tgt[1] = Math.max(tgt[1], 3);
      return { pos: levelToThree(b, [170, 170, 26]), target: tgt };
    }
    case "grounded": {
      // Off her port quarter, low: her stern up, the screws in the air.
      const tgt = shipToThree(b, [-60, 0, 8]);
      tgt[1] = Math.max(tgt[1], 8);
      return { pos: levelToThree(b, [-150, 130, 10]), target: tgt };
    }
    case "grounded-below": {
      // Under water off her port beam, between the surface and the floor:
      // her bow on the floor, her hull swinging down to it.
      const tgt = shipToThree(b, [-10, 0, 8]);
      tgt[1] = clamp(tgt[1], floor + 12, -20);
      return {
        pos: levelToThree(b, [10, 125, clamp(tgt[1] + 6, floor + 20, -30)]),
        target: tgt,
      };
    }
    default:
      return carpathiaUnderwater(ctx);
  }
}

/** Under water with her: following her bow down, then circling the wreck. */
function carpathiaUnderwater(ctx: ShotContext): View {
  const b = bowBody(ctx);
  const floor = -ctx.seaDepthM;
  const tgt = shipToThree(b, [0, 0, 10]);
  tgt[1] = Math.min(-6, Math.max(tgt[1], floor + 8));
  // Swinging slowly to and fro off her port side (her list to port turns
  // her decks a little toward it).
  const a = -Math.PI / 2 - 0.4 + Math.sin(ctx.wall * 0.03) * 0.6;
  const r = 105;
  return {
    pos: [
      tgt[0] + Math.cos(a) * r,
      Math.min(-6, Math.max(floor + 22, tgt[1] + 14)),
      tgt[2] + Math.sin(a) * r,
    ],
    target: tgt,
  };
}

/**
 * Her boat camera: low on the water off her port quarter, among her boats,
 * a little above her so the rockets are in frame.
 */
function carpathiaBoatView(ctx: ShotContext): View {
  const s = sternBody(ctx);
  const tgt = shipToThree(s, [-10, 0, 12]);
  tgt[1] = Math.max(tgt[1], 6) + 14;
  const a = 0.75 + Math.sin(ctx.t / 900) * 0.08 + ctx.wall * 0.0004;
  return {
    pos: levelToThree(s, [
      -300 * Math.cos(a),
      300 * Math.sin(a),
      2.2 + Math.sin(ctx.wall * 0.7) * 0.15,
    ]),
    target: tgt,
  };
}

// ---------------------------------------------------------------------------
// The Concordia's night off Giglio: the island close by, her lit run past
// it, the strike, her drift back with Giglio Porto behind her, the boats
// going in to the harbour, and her rest on her side by Punta Gabbianara.
// Her shots stand at earth-fixed places round her (her heading swings
// round through 210°), each kept over the island's ground and her
// sloping floor (`concordiaGround`).

/** A three.js point in a pose's ship frame (`shipToThree` undone). */
export function threeToShip(pose: BodyPose, p: readonly number[]): V3 {
  const x0 = p[0] - pose.x;
  const y0 = -p[2] - pose.y;
  const z0 = p[1] - pose.z;
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  const cr = Math.cos(pose.roll);
  const sr = Math.sin(pose.roll);
  // Rz(yaw)⁻¹, Ry(pitch)⁻¹, Rx(roll)⁻¹.
  const x2 = cy * x0 + sy * y0;
  const y1 = -sy * x0 + cy * y0;
  const x = cp * x2 - sp * z0;
  const z1 = sp * x2 + cp * z0;
  return [x, cr * y1 + sr * z1, -sr * y1 + cr * z1];
}

/**
 * Her side on the rock spurs (R9, [WPP]): when a spur lies under her
 * (within 60 m of her hull's middle line), a low view across the shelf
 * at the spur's granite with her hull lying on it: from 60–75 m off, on
 * the first bearing round from her starboard beam toward her stern that
 * is clear of her and in water deep enough to stand 3 m over the floor.
 * Null when no spur is under her (afloat, or out at sea).
 */
function spurView(b: BodyPose, wall: number): View | null {
  let best: (typeof SPURS)[number] | null = null;
  let bestD = Infinity;
  for (const sp of SPURS) {
    const l = threeToShip(b, [sp[0], -sp[3], -sp[1]]);
    const d = Math.hypot(l[1], l[2]);
    if (Math.abs(l[0]) < concordia.loa / 2 && d < 60 && d < bestD) {
      best = sp;
      bestD = d;
    }
  }
  if (!best) return null;
  const [sx, sy, , top] = best;
  // Her starboard beam and her stern on the sea's plane (earth).
  const stbd = b.yaw - Math.PI / 2;
  const sway = Math.sin(wall * 0.03) * 0.15;
  for (let k = 0; k <= 8; k += 1) {
    const a = stbd + (k * Math.PI) / 8 + sway;
    for (const r of [60, 75]) {
      const ex = sx + Math.cos(a) * r;
      const ey = sy + Math.sin(a) * r;
      const fl = groundZ(ex, ey);
      const y = Math.max(fl + 3, -top + 3);
      if (y > -4) continue;
      const pos: V3 = [ex, y, -ey];
      const l = threeToShip(b, pos);
      if (
        CONCORDIA_HULL_BOXES.some(
          (h) =>
            l[0] > h.x[0] - 3 &&
            l[0] < h.x[1] + 3 &&
            l[1] > h.y[0] - 3 &&
            l[1] < h.y[1] + 3 &&
            l[2] > h.z[0] - 3 &&
            l[2] < h.z[1] + 3
        )
      )
        continue;
      return { pos, target: [sx, -top + 2, -sy] };
    }
  }
  return null;
}

/** Giglio Porto's mouth in three axes (x, z). */
const HARBOUR_THREE: readonly [number, number] = [
  HARBOUR_MOUTH[0],
  -HARBOUR_MOUTH[1],
];

function concordiaShot(
  track: Pick<SimTrack, "events" | "brokeAtT" | "sankAtT">,
  t: number
): ShotId {
  const firstOf = (kind: string): number | null => {
    for (const e of track.events) if (e.kind === kind) return e.t;
    return null;
  };
  if (t < 0) return "giglio";
  if (t < 40) return "giglio-strike";
  const rest = firstOf("floating-steady");
  const sank = track.sankAtT;
  if (rest !== null && t >= rest - 30) return "giglio-aground";
  if (sank !== null && t >= sank - 120) return "giglio-drift";
  const firstBoat = firstOf("boat-lowered");
  const lastBoat = firstOf("last-boat");
  if (firstBoat !== null && t >= firstBoat - 5) {
    if (lastBoat === null || t < lastBoat + 90) return "giglio-boats";
    return "giglio-aground";
  }
  return "giglio-drift";
}

/** A three.js point `clear` m over her ground, at least `minY`. */
function overGround(p: V3, clear: number, minY = 1.5): V3 {
  p[1] = Math.max(p[1], minY, concordiaGround(p[0], p[2]) + clear);
  return p;
}

/** Unit (x, z) from a to b, or along +x when they meet. */
function unitXZ(
  ax: number,
  az: number,
  bx: number,
  bz: number
): [number, number] {
  const dx = bx - ax;
  const dz = bz - az;
  const l = Math.hypot(dx, dz);
  return l > 1 ? [dx / l, dz / l] : [1, 0];
}

function concordiaView(shot: ShotId, ctx: ShotContext): View {
  const b = bowBody(ctx);
  const mid = shipToThree(b, [0, 0, 20]);
  const sway = Math.sin(ctx.wall * 0.03);
  switch (shot) {
    case "giglio": {
      // Her lit run past the island: off her starboard bow on the open
      // sea side, the island and its lights beyond her.
      const a = 0.7 + sway * 0.12;
      return {
        pos: overGround(
          levelToThree(b, [Math.cos(a) * 330, -Math.sin(a) * 330, 34]),
          20
        ),
        target: shipToThree(b, [-10, 0, 24]),
      };
    }
    case "giglio-strike": {
      // From her port quarter, low, between her and the rocks: the white
      // water along her side aft where the rock runs along her.
      const tgt = shipToThree(b, [-45, 17, 6]);
      return {
        pos: overGround(levelToThree(b, [-150, 62, 16]), 12),
        target: tgt,
      };
    }
    case "giglio-drift": {
      // Out to sea from her, looking in: Giglio Porto's lights behind her.
      const [ux, uz] = unitXZ(
        HARBOUR_THREE[0],
        HARBOUR_THREE[1],
        mid[0],
        mid[2]
      );
      const d = 430 + sway * 25;
      return {
        pos: overGround([mid[0] + ux * d, 62, mid[2] + uz * d], 30),
        target: [mid[0], Math.max(4, mid[1] - 6), mid[2]],
      };
    }
    case "giglio-boats": {
      // Off the coast between her and the harbour, low: her boats going
      // in to Giglio Porto, her leaning hull beyond.
      const m: V3 = [
        mid[0] + (HARBOUR_THREE[0] - mid[0]) * 0.4,
        6,
        mid[2] + (HARBOUR_THREE[1] - mid[2]) * 0.4,
      ];
      const [ux, uz] = unitXZ(
        HARBOUR_THREE[0],
        HARBOUR_THREE[1],
        mid[0],
        mid[2]
      );
      // To seaward of the line from the harbour to her (the island lies
      // on its other side: three +z is east, out to sea, here).
      const sx = -uz;
      const sz = ux;
      const pos = overGround(
        [m[0] + sx * 280 + ux * 60, 24, m[2] + sz * 280 + uz * 60],
        15
      );
      return { pos, target: [m[0] + ux * 120, 6, m[2] + uz * 120] };
    }
    default: {
      // On her side by the island: from the sea off her port side (her
      // bottom to us, half out of the water), Giglio Porto's lights and
      // the harbour beyond her.
      const [ux, uz] = unitXZ(
        HARBOUR_THREE[0],
        HARBOUR_THREE[1],
        mid[0],
        mid[2]
      );
      const sx = -uz;
      const sz = ux;
      const pos = overGround(
        [
          mid[0] + ux * 250 + sx * 190,
          44 + sway * 4,
          mid[2] + uz * 250 + sz * 190,
        ],
        25
      );
      return {
        pos,
        target: [
          mid[0] + (HARBOUR_THREE[0] - mid[0]) * 0.2,
          6,
          mid[2] + (HARBOUR_THREE[1] - mid[2]) * 0.2,
        ],
      };
    }
  }
}

/**
 * Under water with her: ahead of her bow, a little to starboard (the
 * island's side, where she lies on the spurs), looking aft along her on
 * the granite shelf and the seagrass; kept over the floor.
 */
function concordiaUnderwater(ctx: ShotContext): View {
  const b = bowBody(ctx);
  const spur = spurView(b, ctx.wall);
  if (spur) return spur;
  // Her starboard bilge: the low side once she lies to starboard.
  const tgt = shipToThree(b, [10, -17, 2]);
  tgt[1] = Math.min(-3, Math.max(tgt[1], concordiaGround(tgt[0], tgt[2]) + 2));
  const a = Math.sin(ctx.wall * 0.03) * 0.25;
  const pos = levelToThree(b, [
    95 * Math.cos(a) + 50,
    -95 * Math.sin(a) - 25,
    0,
  ]);
  // Where the shelf is too shallow there, out toward her port side
  // (seaward once she lies on her starboard side) to deeper water.
  const px = -Math.sin(b.yaw) * 20;
  const pz = -Math.cos(b.yaw) * 20;
  let fl = concordiaGround(pos[0], pos[2]);
  for (let k = 0; k < 12 && fl > -9; k += 1) {
    pos[0] += px;
    pos[2] += pz;
    fl = concordiaGround(pos[0], pos[2]);
  }
  pos[1] = clamp(tgt[1] + 1, fl + 3, -4);
  return { pos, target: tgt };
}

/**
 * The Poseidon under water: by the dome while she floats keel up, then
 * following her dive, then over her on the floor (poseidonShots.ts).
 */
function poseidonUnderwater(ctx: ShotContext): View {
  const b =
    ctx.bodies.find((x) => x.part === "whole") ??
    ctx.bodies.find((x) => x.part === "stern") ??
    ctx.bodies[0];
  if (b.z < -ctx.seaDepthM + 120) return poseidonView("poseidon-floor", ctx);
  if (b.z > -20) return poseidonView("poseidon-dome", ctx);
  return poseidonView("poseidon-dive", ctx);
}
