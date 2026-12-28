import { vasaGuns } from "./guns";
import { AQUADOME, deckZ } from "../ships/icon";
import { ICON_FUNNEL_TWIN } from "../ships/iconLayout";
import { REVENGE_STEM_X, revengeHB, revengeSheerZ } from "../ships/revenge";
import { titanic } from "../ships/titanic";
import type { ShipId, ShipSpec } from "../ships/types";
import { vasaHB, vasaSheerZ } from "../ships/vasa";
import {
  buildHull,
  hullHalfBreadth,
  sectionAt,
  type HullModel,
} from "../sim/geometry";

/**
 * The ships the kraken comes up round, one entry each: how big it is, what
 * its eight arms take hold of, how she fights back, and what is said of it.
 * Everything else (the fight, the arms' curves, the sea, the camera, the
 * buttons, the end card) reads the entry, never a ship's id. How to add a
 * ship: README.md beside this file.
 */

/** How she fights back: her own guns, her distress rockets and whistle, or
 *  her fire hoses. */
export type KrakenDefence = "cannons" | "rockets" | "hoses";

/** A long thing of hers an arm winds round: its middle, and how thick. */
export interface Post {
  x: number;
  /** The coil's foot and top (z). */
  from: number;
  to: number;
  /** Its radius along her, and across her if that is another. */
  r: number;
  ry?: number;
  turns: number;
  /** How far aft it leans for each metre up. */
  rake?: number;
}

/** A spar out over her bow: its heel, its slope, and where on it the coil
 *  starts and ends (m from the heel). */
export interface Spar {
  x: number;
  z: number;
  deg: number;
  from: number;
  to: number;
  r: number;
  /** The way there from the sea: [x, out, z]. */
  via: readonly (readonly [number, number, number])[];
}

/** What one arm does: it breaks the surface at `x`, `out` m off her middle,
 *  on `side` (+1 port, before the fight's mirror), and takes hold. */
export type Grip = { side: 1 | -1; x: number; out: number } & (
  | {
      /** Over her waist, from rail to rail (a deck with a rail each side). */
      kind: "over";
      at: number;
    }
  | {
      /** Tight round the whole of her, whatever she has there. */
      kind: "wrap";
      at: number;
    }
  | {
      /** Over the rail at `at`, then up round a mast or a funnel. */
      kind: "post";
      at: number;
      post: Post;
    }
  | { kind: "spar"; spar: Spar }
  | {
      /** It only stands over her. */
      kind: "loose";
    }
);

/** Something solid on her that her data's boxes leave out or simplify. */
export interface Solid {
  fromX: number;
  toX: number;
  topZ: number;
  halfM: number;
  /** Its underside, where it stands out over her hull. */
  fromZ?: number;
}

export interface KrakenGun {
  /** Its muzzle, run out (ship frame, port side). */
  x: number;
  y: number;
  z: number;
}

export interface KrakenShip {
  /** The kraken's size against the Queen Anne's Revenge's (1). */
  scale: number;
  /** The sea there (m): deep enough to cover all of her. */
  seaDepthM: number;
  /** The eight arms, four a side. */
  grips: readonly Grip[];
  defence: KrakenDefence;
  /** Her guns a side, when the kraken's own scene fires them (the Queen
   *  Anne's Revenge fires hers herself: `RevengeShip`). */
  guns?: readonly KrakenGun[];
  /** Rockets go up from here, hoses play from here (port side: x, y, z). */
  from?: readonly (readonly [number, number, number])[];
  /** Her whistle's steam (x, y, z), with the rockets. */
  whistle?: readonly [number, number, number];
  /** How far it rocks her, against the Revenge (1): a big ship, less. */
  rock: number;
  /** The holes it tears as it drags her under, all together (m²). Missing:
   *  the Revenge's own (`run.ts`). */
  tearsM2?: number;
  /** How hard it pulls her down as she fills, in her own weights. Missing:
   *  the water alone takes her. */
  pull?: number;
  /** The camera's distance, against her length's (1). */
  camera?: number;
  /** What is on her that her superstructure's boxes don't say. */
  solids?: readonly Solid[];
  /** Her side and her rail, when her data has them exactly. */
  edge?(x: number, z: number): number;
  rail?(x: number): number;
  /** A button for it while her own run plays (else the start screen's). */
  isInHerRun?: true;
  /** No dive to where it dropped her: her real wreck is a real place. */
  noDive?: true;
  words: {
    /** The one hint, only if nobody has fought back yet. */
    hint: string;
    /** Help's "how to play". */
    help: string;
    /** The end card's: she got away. */
    won: string;
    /** As the sea closes over her. Missing: `lostLine`'s own. */
    gone?: string;
    /** The end card's: what is true of the real ship. */
    real: string;
  };
}

/** The Titanic's boat deck and what stands on it. */
const BOAT_DECK_M = 28.9;
const funnelPost = (i: number, turns: number): Post => {
  const f = titanic.funnels[i];
  return {
    x: f.x,
    from: f.baseZ + 5,
    to: f.baseZ + 17.5,
    r: 3.75,
    ry: 2.9,
    turns,
    rake: 0.035,
  };
};

const ICON_TOP = deckZ(16);
const ICON_ROOF = deckZ(18);

export const KRAKEN_SHIPS: Partial<Record<ShipId, KrakenShip>> = {
  revenge: {
    scale: 1,
    seaDepthM: 44,
    defence: "cannons",
    rock: 1,
    isInHerRun: true,
    edge: revengeHB,
    rail(x) {
      const deck = revengeSheerZ(x);
      if (x < -10) return deck + 5.1;
      if (x < -5.2) return deck + 3.35;
      if (x < 8.6) return deck + 1.36;
      return deck + 2.55;
    },
    grips: [
      { side: 1, x: 5.6, out: 12, kind: "over", at: 4.9 },
      {
        side: 1,
        x: -1,
        out: 13,
        kind: "post",
        at: 0.9,
        post: { x: -0.8, from: 9, to: 15.6, r: 0.27, turns: 2.6 },
      },
      { side: 1, x: -13.5, out: 11, kind: "over", at: -7.2 },
      {
        side: 1,
        x: 16.5,
        out: 10.5,
        kind: "spar",
        spar: {
          x: 12.6,
          z: 8.7,
          deg: 27,
          from: 8.4,
          to: 3.2,
          r: 0.2,
          via: [
            [REVENGE_STEM_X + 3.4, 9, 8.9],
            [REVENGE_STEM_X + 4, 5.5, 12.5],
            [REVENGE_STEM_X + 3.2, 2.4, 12.8],
          ],
        },
      },
      { side: -1, x: -3.6, out: 12, kind: "over", at: -3.5 },
      {
        side: -1,
        x: 11,
        out: 12.5,
        kind: "post",
        at: 7.7,
        post: { x: 9.4, from: 10.4, to: 14.4, r: 0.25, turns: 2 },
      },
      {
        side: -1,
        x: -10.5,
        out: 12.5,
        kind: "post",
        at: -6.7,
        post: { x: -9, from: 11.4, to: 15.2, r: 0.23, turns: 2 },
      },
      { side: -1, x: 3.4, out: 15, kind: "loose" },
    ],
    words: {
      hint: "Her cannons might make it let go.",
      help: "Fire the cannons at its arms. When an arm has been hit a few times, it lets go and slaps back into the sea. When enough have let go, it gives up and swims away. The guns on the side you are looking at fire first.",
      won: "Her cannons made it let go, one arm after another, until it sank back into the deep. She's battered, but she's still afloat.",
      gone: "Glug, glug, glug. She's gone!",
      real: "The real Queen Anne's Revenge got stuck on a sandbar.",
    },
  },

  vasa: {
    scale: 1.45,
    seaDepthM: 64,
    defence: "cannons",
    guns: vasaGuns(),
    rock: 0.8,
    tearsM2: 40,
    pull: 0.6,
    edge: vasaHB,
    // Her bulwarks, and her castles' (the model's).
    rail(x) {
      if (x < -20.5) return 18.6;
      if (x < -12) return 15.4;
      if (x < 17) return vasaSheerZ(x) + 1.5;
      return 14.2;
    },
    grips: [
      { side: 1, x: 11, out: 17.5, kind: "over", at: 9.4 },
      {
        side: 1,
        x: -2.5,
        out: 18,
        kind: "post",
        at: 1.6,
        post: { x: -1, from: 13, to: 24, r: 0.42, turns: 2.7 },
      },
      { side: 1, x: -24, out: 16, kind: "over", at: -17.6 },
      {
        side: 1,
        x: 34,
        out: 15,
        kind: "spar",
        spar: {
          x: 22.5,
          z: 13,
          deg: 30,
          from: 18.5,
          to: 9.5,
          r: 0.34,
          via: [
            [39, 13, 12],
            [39.8, 8, 19.6],
            [38.9, 3.4, 21.6],
          ],
        },
      },
      { side: -1, x: 2.5, out: 17.5, kind: "over", at: 4.2 },
      { side: -1, x: 23.5, out: 17, kind: "over", at: 21 },
      {
        side: -1,
        x: -19,
        out: 17,
        kind: "over",
        at: -9.4,
      },
      { side: -1, x: -5, out: 21, kind: "loose" },
    ],
    words: {
      hint: "Her cannons might make it let go.",
      help: "Fire the cannons at its arms. When an arm has been hit a few times, it lets go and slaps back into the sea. When enough have let go, it gives up and swims away. The guns on the side you are looking at fire first.",
      won: "Her cannons thundered, and it let go, one arm after another, until it sank back into the deep. Her sails are a mess, but she's still afloat.",
      real: "The real Vasa tipped over in the wind on her very first trip. She was lifted up again, and you can visit her in Stockholm.",
    },
  },

  titanic: {
    scale: 3.1,
    seaDepthM: 150,
    defence: "rockets",
    rock: 0.4,
    tearsM2: 330,
    camera: 0.56,
    noDive: true,
    from: [
      [64.5, 12.6, 30.4],
      [62, 12.6, 30.4],
    ],
    // The front of her first funnel, where her whistle is.
    whistle: [titanic.funnels[0].x + 3.4, 0, titanic.funnels[0].topZ - 5],
    solids: [
      // Her forecastle and poop with their rails, her boat deck with its
      // boats, her bridge and the houses.
      { fromX: 91, toX: 131, topZ: 26.6, halfM: 14 },
      { fromX: -139, toX: -106, topZ: 25.2, halfM: 14 },
      { fromX: -76, toX: 72, topZ: BOAT_DECK_M, halfM: 14.1 },
      { fromX: 57, toX: 72, topZ: 32, halfM: 14.1 },
      { fromX: -76, toX: 60, topZ: 32.2, halfM: 5.5 },
    ],
    grips: [
      { side: 1, x: 112, out: 38, kind: "wrap", at: 106 },
      {
        side: 1,
        x: 38,
        out: 39,
        kind: "post",
        at: 47,
        post: funnelPost(0, 1.6),
      },
      {
        side: 1,
        x: -24,
        out: 40,
        kind: "post",
        at: -20,
        post: funnelPost(2, 1.6),
      },
      { side: 1, x: -98, out: 38, kind: "wrap", at: -112 },
      { side: -1, x: 78, out: 39, kind: "wrap", at: 66 },
      {
        side: -1,
        x: 12,
        out: 40,
        kind: "post",
        at: 14,
        post: funnelPost(1, 1.6),
      },
      {
        side: -1,
        x: -62,
        out: 39,
        kind: "post",
        at: -56,
        post: funnelPost(3, 1.6),
      },
      { side: -1, x: 106, out: 45, kind: "loose" },
    ],
    words: {
      hint: "Her rockets and her whistle might startle it.",
      help: "Tap the rocket button. The bang, the bright white stars and her loud whistle startle its arms. A startled arm lets go and slaps back into the sea. When enough have let go, it gives up and swims away.",
      won: "Her rockets and her whistle startled it so much that it let go, one arm after another, and swam away.",
      real: "The real Titanic never met a monster. This is only a make-believe game with her model.",
    },
  },

  icon: {
    scale: 5.2,
    seaDepthM: 250,
    defence: "hoses",
    rock: 0.24,
    tearsM2: 1500,
    pull: 2,
    camera: 0.56,
    from: [
      [134, 25, 37],
      [58, 26.5, ICON_ROOF + 1.5],
      [-22, 26.5, ICON_ROOF + 1.5],
      [-96, 26.5, ICON_ROOF + 1.5],
    ],
    solids: [
      {
        fromX: -177,
        toX: 128,
        topZ: ICON_TOP + 1.2,
        halfM: 32.4,
        fromZ: deckZ(8),
      },
      { fromX: -106, toX: 71, topZ: ICON_ROOF + 1.2, halfM: 26 },
      {
        fromX: AQUADOME.fromX + 3,
        toX: AQUADOME.toX - 3,
        topZ: AQUADOME.topZ + 1,
        halfM: 14,
      },
      { fromX: -150, toX: -106, topZ: deckZ(19) + 1, halfM: 26 },
      { fromX: 128, toX: 168, topZ: deckZ(8) + 1.2, halfM: 24 },
    ],
    grips: [
      { side: 1, x: 160, out: 62, kind: "wrap", at: 146 },
      { side: 1, x: 44, out: 72, kind: "wrap", at: 30 },
      {
        side: 1,
        x: -74,
        out: 72,
        kind: "post",
        at: -82,
        post: {
          x: -92,
          from: ICON_ROOF + 5,
          to: deckZ(20) + 4,
          r: ICON_FUNNEL_TWIN.semiA,
          ry: ICON_FUNNEL_TWIN.twinY + ICON_FUNNEL_TWIN.semiB,
          turns: 1.2,
        },
      },
      { side: 1, x: -140, out: 70, kind: "wrap", at: -152 },
      { side: -1, x: 108, out: 71, kind: "wrap", at: 95 },
      { side: -1, x: -8, out: 72, kind: "wrap", at: -22 },
      { side: -1, x: -112, out: 72, kind: "wrap", at: -122 },
      { side: -1, x: 60, out: 80, kind: "loose" },
    ],
    words: {
      hint: "Her fire hoses might wash it off.",
      help: "Tap the hose button. Big jets of water sweep along its arms. A soaked arm lets go and slaps back into the sea. When enough have let go, it gives up and swims away. The hoses on the side you are looking at spray first.",
      won: "Her fire hoses washed it off, one arm after another, until it sank back into the deep. Her pools are a bit splashy, but she's fine.",
      real: "The real Icon of the Seas has never met a kraken. She is out sailing today.",
    },
  },
};

export function krakenShipOf(id: ShipId): KrakenShip | null {
  return KRAKEN_SHIPS[id] ?? null;
}

/** Her, as the arms feel her: ship frame, metres. */
export interface Held {
  /** The kraken's size. */
  k: number;
  /** Her waterline over her keel. */
  wl: number;
  /** Her side's half-breadth at x, z (her deck edge's over it). */
  edge(x: number, z: number): number;
  /** The top of her rail at x. */
  rail(x: number): number;
  /** Her deck's edge at x (z). */
  deck(x: number): number;
  /** The outline of her across at x: [half-breadth, z] points. */
  section(x: number): [number, number][];
}

const held = new WeakMap<ShipSpec, Held>();

export function heldOf(spec: ShipSpec): Held {
  const known = held.get(spec);
  if (known) return known;
  const it = krakenShipOf(spec.id);
  if (!it) throw new Error(`No kraken for ${spec.id}`);
  const k = it.scale;
  const wl = spec.draught;
  let hull: HullModel | null = null;
  const lines = () => (hull ??= buildHull(spec));
  const edge = (x: number, z: number) => {
    const top = Math.min(z, spec.sheerZ(x));
    if (it.edge) return it.edge(x, top);
    const h = lines();
    return hullHalfBreadth(h, x, Math.min(top, sectionAt(h, x).zt - 1e-6));
  };
  const solids: readonly Solid[] =
    it.solids ??
    spec.superstructure.map((b) => ({
      fromX: b.fromX,
      toX: b.toX,
      topZ: b.topZ,
      halfM:
        b.halfBreadthM ??
        edge((b.fromX + b.toX) / 2, Infinity) + (b.overhangM ?? 0),
    }));
  // (As wide as an arm is: it lies on whatever is under any of it.)
  const over = (x: number) =>
    solids.filter((b) => b.fromX < x + 0.5 * k && b.toX > x - 0.5 * k);
  const sectionOf = (x: number): [number, number][] => {
    const out: [number, number][] = [];
    const low = wl - 1.6 * k;
    const top = spec.sheerZ(x);
    for (let i = 0; i <= 6; i += 1) {
      const z = low + ((top - low) * i) / 6;
      out.push([edge(x, z), z]);
    }
    // (A box is no wider than the hull under it, unless it stands out: at
    // her fine ends her rails draw in with her side.)
    const deck = edge(x, top);
    const isOut = solids.some((b) => b.halfM > spec.beam / 2 + 1);
    for (const b of over(x)) {
      const half = isOut ? b.halfM : Math.min(b.halfM, deck + 0.2);
      out.push([half, b.topZ]);
      out.push([half, Math.min(b.topZ, b.fromZ ?? top + 1)]);
    }
    return out;
  };
  const h: Held = {
    k,
    wl,
    edge,
    deck: (x) => spec.sheerZ(x),
    rail:
      it.rail ??
      ((x) => {
        let z = spec.sheerZ(x) + 1.2;
        const wide = edge(x, Infinity) * 0.8;
        for (const b of over(x)) if (b.halfM >= wide) z = Math.max(z, b.topZ);
        return z;
      }),
    section: sectionOf,
  };
  held.set(spec, h);
  return h;
}
