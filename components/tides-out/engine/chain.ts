import {
  CatmullRomCurve3,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from "three";

/** One link of the plug's great chain, along x. */
export function chainLink(): BufferGeometry {
  const pts: Vector3[] = [];
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    pts.push(
      new Vector3(
        Math.cos(a) * 0.62 + Math.sign(Math.cos(a)) * 0.55,
        0,
        Math.sin(a) * 0.72
      )
    );
  }
  return new TubeGeometry(new CatmullRomCurve3(pts, true), 28, 0.23, 7, true);
}
