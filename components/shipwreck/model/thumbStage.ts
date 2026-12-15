import {
  CanvasTexture,
  Matrix4,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
  type Mesh,
  type Object3D,
  type PerspectiveCamera,
} from "three";

/**
 * The stage for a ship's picture on the start screen
 * (`scripts/shipwreck-thumbs.mjs`, through the model viewer's "thumb"
 * camera and stage): every ship from the same three-quarter bow view, in
 * bright daylight, as big as the frame allows.
 */

/** Off her bow and up (degrees), the same for every ship. */
const AZIMUTH_DEG = 37;
const ELEVATION_DEG = 7.5;
/** How much of the frame she may fill, across and up. */
const FILL_X = 0.94;
const FILL_Y = 0.9;

export const THUMB_SKY = { top: 0x5fb4ea, horizon: 0xdff1fb } as const;
export const THUMB_SEA = 0x3688b8;

const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** A plain sky: blue above, pale at the horizon. */
export function thumbSky(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, css(THUMB_SKY.top));
    g.addColorStop(0.7, css(THUMB_SKY.horizon));
    g.addColorStop(1, css(THUMB_SKY.horizon));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Points of everything drawn of her above `waterY` (world axes). */
function shipPoints(root: Object3D, waterY: number): Vector3[] {
  root.updateMatrixWorld(true);
  const out: Vector3[] = [];
  const m = new Matrix4();
  const take = (g: BufferGeometry, world: Matrix4, max: number) => {
    const pos = g.attributes.position;
    if (!pos) return;
    const step = Math.max(1, Math.floor(pos.count / max));
    for (let i = 0; i < pos.count; i += step) {
      const p = new Vector3().fromBufferAttribute(pos, i).applyMatrix4(world);
      if (p.y >= waterY && Number.isFinite(p.x)) out.push(p);
    }
  };
  root.traverseVisible((o) => {
    const mesh = o as Mesh & { isLine?: boolean };
    if (!mesh.isMesh && !mesh.isLine) return;
    const many = o as InstancedMesh;
    if (many.isInstancedMesh) {
      for (let i = 0; i < many.count; i += 1) {
        many.getMatrixAt(i, m);
        take(mesh.geometry, m.premultiply(many.matrixWorld), 8);
      }
    } else take(mesh.geometry, mesh.matrixWorld, 400_000);
  });
  return out;
}

/**
 * Puts `camera` off her bow so she fills the frame: back until her length
 * or her height fits, then aimed at the middle of what is seen.
 */
export function fitThumbCamera(
  camera: PerspectiveCamera,
  root: Object3D,
  waterY: number
): { target: Vector3; distance: number } {
  const points = shipPoints(root, waterY);
  const az = (AZIMUTH_DEG * Math.PI) / 180;
  const el = (ELEVATION_DEG * Math.PI) / 180;
  const dir = new Vector3(
    Math.cos(el) * Math.cos(az),
    Math.sin(el),
    Math.cos(el) * Math.sin(az)
  );
  const target = new Vector3(0, waterY + 10, 0);
  const right = new Vector3();
  const up = new Vector3();
  const p = new Vector3();
  let distance = 400;
  const tanY = Math.tan((camera.fov * Math.PI) / 360);
  for (let i = 0; i < 120; i += 1) {
    camera.position.copy(target).addScaledVector(dir, distance);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const q of points) {
      p.copy(q).project(camera);
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    // Her middle to the frame's, and back (or in) until she fits: in small
    // steps, as her near bow moves far more than her stern.
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    const half = distance * tanY * 0.35;
    target.addScaledVector(right, ((x0 + x1) / 2) * half * camera.aspect);
    target.addScaledVector(up, ((y0 + y1) / 2) * half);
    const over = Math.max((x1 - x0) / 2 / FILL_X, (y1 - y0) / 2 / FILL_Y);
    distance *= 1 + (over - 1) * 0.35;
  }
  camera.position.copy(target).addScaledVector(dir, distance);
  camera.lookAt(target);
  camera.updateMatrixWorld(true);
  return { target, distance };
}
