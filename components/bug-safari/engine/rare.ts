/** Paints a finished bug in its rare colour: every material, map and hair. */
import * as THREE from "three";
import type { RareId } from "@/lib/bug-safari/rare";
import type { BugModel } from "./kit";

type Hsl = [h: number, s: number, l: number];
type Tint = (h: number, s: number, l: number) => Hsl;

const isGreen = (h: number, s: number) => h > 0.14 && h < 0.48 && s > 0.12;
const isRed = (h: number, s: number, l: number) =>
  (h < 0.05 || h > 0.93) && s > 0.35 && l > 0.12;

const TINTS: Readonly<Record<RareId, Tint>> = {
  grasshopper: (h, s, l) =>
    isGreen(h, s) || (h > 0.07 && s > 0.25)
      ? [0.94, Math.min(0.85, s * 1.15 + 0.12), Math.min(0.86, l * 1.05 + 0.16)]
      : [h, s, l],
  monarch: (h, s, l) =>
    h > 0.015 && h < 0.16 && s > 0.4 && l > 0.2
      ? [0.11, 0.25, 0.8 + l * 0.18]
      : [h, s, l],
  // Red goes dark, and the dark spots go red.
  ladybug: (h, s, l) =>
    isRed(h, s, l) ? [0, 0.1, 0.05] : l < 0.16 ? [0.01, 0.85, 0.42] : [h, s, l],
  mantis: (h, s, l) =>
    isGreen(h, s) ? [0.085, Math.min(0.5, s * 0.75), l * 0.82] : [h, s, l],
  pillbug: (h, s, l) => [0.065, 0.78, Math.min(0.72, l * 1.15 + 0.13)],
  hercules: (h, s, l) =>
    h > 0.08 && h < 0.35 && s > 0.12 && l > 0.2
      ? [0.1, 0.12, l * 0.2]
      : [h, s, l],
  orchidmantis: (h, s, l) => [h, s * 0.22, Math.min(0.97, l * 0.7 + 0.3)],
};

export function paintRare(id: RareId, model: BugModel) {
  const tint = TINTS[id];
  const c = new THREE.Color();
  const hsl = { h: 0, s: 0, l: 0 };
  const dye = (color: THREE.Color) => {
    color.getHSL(hsl, THREE.SRGBColorSpace);
    color.setHSL(...tint(hsl.h, hsl.s, hsl.l), THREE.SRGBColorSpace);
  };
  const seen = new Set<THREE.Material>();
  const maps = new Set<THREE.Texture>();
  model.root.traverse((node) => {
    const mesh = node as THREE.InstancedMesh;
    if (!mesh.isMesh) return;
    if (mesh.instanceColor) {
      for (let i = 0; i < mesh.count; i += 1) {
        mesh.getColorAt(i, c);
        dye(c);
        mesh.setColorAt(i, c);
      }
      mesh.instanceColor.needsUpdate = true;
    }
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list as THREE.MeshStandardMaterial[]) {
      if (seen.has(material)) continue;
      seen.add(material);
      // Hairs and painted parts keep their white base; the colour is on top.
      if (material.map) maps.add(material.map);
      else if (id !== "ladybug" && !mesh.instanceColor && material.color)
        dye(material.color);
    }
  });
  for (const map of maps) {
    const canvas = map.image as HTMLCanvasElement;
    const g = canvas.getContext?.("2d");
    if (!g) continue;
    const data = g.getImageData(0, 0, canvas.width, canvas.height);
    const px = data.data;
    // Only the ladybug's wing covers change: her head and legs stay black.
    if (id === "ladybug") {
      let red = 0;
      for (let i = 0; i < px.length; i += 4)
        if (px[i] > 120 && px[i + 1] < 70 && px[i + 2] < 80) red += 1;
      if (red < px.length / 16) continue;
    }
    // The same few colours come up again and again.
    const known = new Map<number, [number, number, number]>();
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 0) continue;
      const key =
        ((px[i] >> 2) << 12) | ((px[i + 1] >> 2) << 6) | (px[i + 2] >> 2);
      let to = known.get(key);
      if (!to) {
        c.setRGB(
          px[i] / 255,
          px[i + 1] / 255,
          px[i + 2] / 255,
          THREE.SRGBColorSpace
        );
        dye(c);
        const hex = c.getHex(THREE.SRGBColorSpace);
        to = [hex >> 16, (hex >> 8) & 255, hex & 255];
        known.set(key, to);
      }
      [px[i], px[i + 1], px[i + 2]] = to;
    }
    g.putImageData(data, 0, 0);
    map.needsUpdate = true;
  }
}
