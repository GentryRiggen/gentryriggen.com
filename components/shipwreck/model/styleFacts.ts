import type { ShipView } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  bigBoard,
  bigLetters,
  canBeBig,
  realName,
  topsidesOf,
} from "./shipStyle";
import { recipeFor } from "./shipModel";

/**
 * What "Make her yours" (1.45) needs to know about a ship, from her
 * recipe: her name as painted, her lettering's colour and face, whether a
 * BIG name changes anything, whether she has funnels to paint, and where
 * the camera looks while the player works on her name or her funnels.
 */
export interface StyleFacts {
  name: string;
  /** Her lettering's colour (sRGB), at BIG size down her topsides
   *  (`bigLetters`), and its face. */
  letters: { color: number; big: number; face: "serif" | "sans" | "heavy" };
  /** What her name is painted on at her real size (her topsides, or the
   *  Andrea Doria's white strake: `ShipPaint.nameGround`), and BIG. */
  ground: { real: number; big: number };
  canBeBig: boolean;
  funnels: number;
  /** Funnels with round sides (patterns and letters go on them). */
  roundFunnels: number;
}

const facts = new WeakMap<ShipSpec, StyleFacts>();

export function styleFactsOf(spec: ShipSpec): StyleFacts {
  let f = facts.get(spec);
  if (f) return f;
  const r = recipeFor(spec);
  const real = realName(r);
  const style = real.style;
  f = {
    name: real.name,
    letters: {
      color: style?.bow ?? 0xe2bf62,
      big: bigLetters(r),
      face:
        style?.weight === "heavy"
          ? "heavy"
          : style?.font === "sans"
            ? "sans"
            : "serif",
    },
    ground: {
      real: r.paint?.nameGround ?? topsidesOf(r),
      big: topsidesOf(r),
    },
    canBeBig: spec.id !== "britannic" && canBeBig(r),
    funnels: r.funnels.length,
    roundFunnels: r.funnels.filter((fn) => !fn.whaleTail).length,
  };
  facts.set(spec, f);
  return f;
}

/**
 * Where the free camera goes to show her name (her port bow board, BIG or
 * not) or her funnels, in the ship frame (x forward, y to port, z up).
 */
export function studioView(
  spec: ShipSpec,
  tab: "name" | "funnels",
  big: boolean
): ShipView | null {
  const r = recipeFor(spec);
  if (tab === "funnels") {
    if (r.funnels.length === 0) return null;
    const xs = r.funnels.map((f) => f.x);
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const span = Math.max(...xs) - Math.min(...xs) + 24;
    const z =
      r.funnels.reduce((a, f) => a + (f.baseZ + f.topZ) / 2, 0) /
      r.funnels.length;
    // Back far enough to see past her side (a cruise ship's overhang too).
    const d = Math.max(55, span * 1.25, spec.beam * 1.6 + 30);
    const tx = mid - d * 0.2;
    return { target: [tx, 0, z], cam: [tx - d * 0.05, d, z + d * 0.15] };
  }
  const board =
    r.names.find((n) => n.where === "bow" && n.side === "port") ??
    r.names.find((n) => n.where === "bow");
  if (!board) return null;
  const n = big ? bigBoard(r, board) : board;
  const y = n.side === "starboard" ? -1 : 1;
  const d = Math.max(48, n.width * 2.3);
  // Looking from her side, aft is to the right: aim a little aft of the
  // board so it sits left of the studio's panel.
  const tx = n.x - d * 0.22;
  return {
    target: [tx, 0, n.z],
    cam: [tx + d * 0.1, y * d, n.z + d * 0.12],
  };
}
