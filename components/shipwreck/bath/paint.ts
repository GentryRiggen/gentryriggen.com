import {
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Euler,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { addWaterLook, type WaterUniforms } from "./look";

/** Building the bathroom out of few draw calls: many coloured parts, one
 *  mesh; and signs drawn on a canvas. */

export type At = [x: number, y: number, z: number];

export class Painter {
  private parts: BufferGeometry[] = [];

  /** Adds `g` (used up) in `color`, scaled, then turned, then moved. */
  add(
    g: BufferGeometry,
    color: number,
    at: At = [0, 0, 0],
    scale: At = [1, 1, 1],
    turn: At = [0, 0, 0]
  ): this {
    const part = g.index ? g.toNonIndexed() : g;
    if (part !== g) g.dispose();
    for (const name of Object.keys(part.attributes))
      if (name !== "position" && name !== "normal") part.deleteAttribute(name);
    part.clearGroups();
    part.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...turn)),
        new Vector3(...scale)
      )
    );
    const n = part.attributes.position.count;
    const c = new Color(color);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) c.toArray(colors, i * 3);
    part.setAttribute("color", new BufferAttribute(colors, 3));
    this.parts.push(part);
    return this;
  }

  geometry(): BufferGeometry {
    const g = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    return g;
  }

  mesh(material: Material): Mesh {
    const m = new Mesh(this.geometry(), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

/** Paints a mesh in its parts' own colours; `water`: it can be in it. */
export function painted(
  roughness: number,
  water?: WaterUniforms,
  metalness = 0
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
  });
  if (water) addWaterLook(m, water);
  return m;
}

/** A flat picture drawn on a canvas, `w` by `h` cm. */
export function picture(
  w: number,
  h: number,
  pxPerCm: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  isSheer = false
): Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * pxPerCm);
  canvas.height = Math.round(h * pxPerCm);
  const c = canvas.getContext("2d");
  if (c) {
    c.scale(pxPerCm, pxPerCm);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.textAlign = "center";
    c.textBaseline = "middle";
    draw(c, w, h);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const m = new Mesh(
    new PlaneGeometry(w, h),
    new MeshStandardMaterial({
      map,
      roughness: 0.6,
      transparent: isSheer,
      depthWrite: !isSheer,
    })
  );
  m.receiveShadow = true;
  return m;
}

export const FONT =
  "ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif";

/** A box that is never drawn, only tapped. */
export function hitBox(w: number, h: number, d: number, at: At): Mesh {
  const m = new Mesh(new BoxGeometry(w, h, d), HIT);
  m.position.set(...at);
  m.visible = false;
  return m;
}
const HIT = new MeshBasicMaterial();

/** A little toy liner, 15 cm long, her keel at y = 0, her bow at +x. */
export function miniShip(
  p: Painter,
  hull: number,
  house: number,
  funnel: number,
  at: At = [0, 0, 0],
  size = 1,
  turn: At = [0, 0, 0]
): Painter {
  const deck = (from: number, to: number, w: number, y: number, h: number) => {
    const s = new Shape();
    s.moveTo(from, -w * 0.7);
    s.quadraticCurveTo(from, -w, from + 1.5, -w);
    s.lineTo(to - 4 * (w / 1.3), -w);
    s.quadraticCurveTo(to - 1, -w * 0.7, to, 0);
    s.quadraticCurveTo(to - 1, w * 0.7, to - 4 * (w / 1.3), w);
    s.lineTo(from + 1.5, w);
    s.quadraticCurveTo(from, w, from, w * 0.7);
    return new ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: false,
      curveSegments: 6,
    })
      .rotateX(-Math.PI / 2)
      .translate(0, y, 0);
  };
  const q = new Quaternion().setFromEuler(new Euler(...turn));
  const m = new Matrix4().compose(
    new Vector3(...at),
    q,
    new Vector3(size, size, size)
  );
  const add = (g: BufferGeometry, color: number) =>
    p.add(g.applyMatrix4(m), color);
  add(deck(-7.5, 7.5, 1.3, 0, 1.9), hull);
  add(deck(-5, 4.6, 1.02, 1.9, 0.7), house);
  add(deck(-4, 3.2, 0.8, 2.6, 0.6), house);
  for (const x of [-3, -1.2, 0.6, 2.4]) {
    const s = new Shape();
    s.absarc(0, 0, 0.42, 0, Math.PI * 2, false);
    add(
      new ExtrudeGeometry(s, {
        depth: 1.9,
        bevelEnabled: false,
        curveSegments: 7,
      })
        .rotateX(-Math.PI / 2)
        .translate(x, 3.2, 0),
      funnel
    );
  }
  return p;
}
