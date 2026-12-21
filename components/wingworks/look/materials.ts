// Shared materials: one per paint, made once. A plane of 30 parts uses the
// same handful, so they batch well and cost nothing to swap.
import {
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Material,
} from "three";
import { PALETTE } from "./palette";
import type { Paint } from "./partShapes";

export type Look = "normal" | "selected" | "fits" | "blocked";

const BASE: Record<
  Exclude<Paint, "glow">,
  { color: string; roughness: number; metalness: number }
> = {
  white: { color: PALETTE.planeWhite, roughness: 0.45, metalness: 0 },
  orange: { color: PALETTE.orange, roughness: 0.42, metalness: 0 },
  blue: { color: PALETTE.blue, roughness: 0.42, metalness: 0 },
  charcoal: { color: PALETTE.charcoal, roughness: 0.5, metalness: 0.1 },
  tyre: { color: PALETTE.tyre, roughness: 0.9, metalness: 0 },
  metal: { color: PALETTE.metal, roughness: 0.32, metalness: 0.7 },
  glass: { color: PALETTE.glass, roughness: 0.05, metalness: 0.5 },
  seam: { color: "#d5d9df", roughness: 0.55, metalness: 0 },
  cargo: { color: "#e3e6ea", roughness: 0.6, metalness: 0 },
  teal: { color: PALETTE.teal, roughness: 0.5, metalness: 0 },
};

/** Paints a selection cools to ice blue; the accents keep their colour. */
const COOLS = new Set<Paint>(["white", "seam", "cargo"]);

const made = new Map<string, Material>();

function once<T extends Material>(key: string, make: () => T): T {
  let m = made.get(key) as T | undefined;
  if (!m) {
    m = make();
    made.set(key, m);
  }
  return m;
}

/** A jet's exhaust: warm orange that lights itself, the same in any light. */
const GLOW = "#ff8a3a";

/** The material for a paint in a look (normal, selected, or a ghost). */
export function materialFor(paint: Paint, look: Look): Material {
  if (look === "fits" || look === "blocked") {
    const c = look === "fits" ? PALETTE.fits : PALETTE.blocked;
    return once(`ghost-${look}`, () => {
      const m = new MeshStandardMaterial({
        color: c,
        emissive: new Color(c),
        emissiveIntensity: 0.45,
        roughness: 0.4,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      });
      return m;
    });
  }
  if (paint === "glow") {
    // Unlit-looking: no colour of its own to light, only emission. Task 7
    // turns emissiveIntensity up with the throttle.
    return once(
      "glow",
      () =>
        new MeshStandardMaterial({
          color: "#000000",
          emissive: new Color(GLOW),
          emissiveIntensity: 1,
          roughness: 1,
          metalness: 0,
          envMapIntensity: 0,
          toneMapped: false,
        })
    );
  }
  return once(`${paint}-${look}`, () => {
    const b = BASE[paint];
    const m = new MeshStandardMaterial({
      color: b.color,
      roughness: b.roughness,
      metalness: b.metalness,
      envMapIntensity: paint === "glass" ? 1.4 : 1.25,
    });
    if (look === "selected") {
      // Its own colours, lifted a little (a glow of the same hue, so orange
      // stays orange), and white paint cooled to a pale ice blue; the blue
      // halo round it is drawn by PartMesh.
      if (COOLS.has(paint)) m.color.lerp(new Color(PALETTE.selectWash), 0.7);
      m.emissive = new Color(m.color);
      m.emissiveIntensity = paint === "glass" ? 0.05 : 0.14;
    }
    return m;
  });
}

/** The see-through disc of a fast propeller. */
export function blurMaterial(): Material {
  return once(
    "blur",
    () =>
      new MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: DoubleSide,
      })
  );
}
