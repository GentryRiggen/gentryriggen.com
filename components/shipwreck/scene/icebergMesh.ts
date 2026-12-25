import { IcosahedronGeometry, Vector3, type BufferGeometry } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "@/components/shipwreck/next/shared";

/**
 * The berg's shape: cloven faces, a tall spur and a lower one, most of it
 * under the sea (`detail`: how finely it is cut, 20 (detail + 1)² faces).
 */
export function bergGeometry(
  halfLength: number,
  halfBreadth: number,
  detail: number
): BufferGeometry {
  const rand = seeded(414);
  const raw = new IcosahedronGeometry(1, detail);
  raw.deleteAttribute("uv");
  raw.deleteAttribute("normal");
  const g = mergeVertices(raw, 1e-4);
  raw.dispose();
  // Cut by planes, as ice breaks, then roughened.
  const cuts = Array.from({ length: 60 }, () => {
    const n = new Vector3(
      rand() - 0.5,
      (rand() - 0.42) * 0.9,
      rand() - 0.5
    ).normalize();
    return { n, d: 0.5 + rand() * 0.42 };
  });
  const pos = g.attributes.position;
  const v = new Vector3();
  const wave = (x: number, y: number, z: number) =>
    Math.sin(x * 9 + y * 5) * Math.cos(z * 11 - x * 4) * 0.5 +
    Math.sin(x * 23 - z * 17 + y * 19) * 0.26 +
    Math.sin(y * 47 + x * 31) * Math.cos(z * 41) * 0.13;
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const spur = Math.exp(-((v.x - 0.22) ** 2 + (v.z + 0.05) ** 2) * 6);
    const second = Math.exp(-((v.x + 0.48) ** 2 + (v.z - 0.1) ** 2) * 11);
    let r = 1.05;
    for (const cut of cuts) {
      const f = v.dot(cut.n);
      if (f > 0.05) r = Math.min(r, cut.d / f);
    }
    r *= 1 + 0.03 * wave(v.x, v.y, v.z);
    pos.setXYZ(
      i,
      v.x * r * halfLength,
      (v.y > 0 ? v.y * (11 + 26 * spur + 11 * second) : v.y * 34) * r,
      v.z * r * halfBreadth
    );
  }
  g.computeVertexNormals();
  return g;
}
