import {
  AmbientLight,
  DirectionalLight,
  Mesh,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { reachOf, tallOf } from "@/lib/tattletale/inside/solid";
import type { KindId } from "@/lib/tattletale/types";
import type { Look } from "./look";
import { shapeOf, sizeOf } from "./things";

/** Each thing on nothing at all, as a picture for the row. */

const SIDE = 144;
const made = new Map<KindId, string>();

/** Drawn as if on the screen: three.js keeps its colours for the last step. */
export function asScreen(target: WebGLRenderTarget): WebGLRenderTarget {
  target.texture.colorSpace = SRGBColorSpace;
  // The shader has done that already: the texture is not to do it again.
  target.texture.internalFormat = "RGBA8";
  (target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
  return target;
}

export function portraits(
  gl: WebGLRenderer,
  look: Look,
  kinds: readonly KindId[]
): { kind: KindId; picture: string }[] {
  const into = asScreen(new WebGLRenderTarget(SIDE, SIDE, { samples: 4 }));
  const scene = new Scene();
  const key = new DirectionalLight("#ffe3bd", 3.6);
  key.position.set(-1.5, 2.4, 2.2);
  const back = new DirectionalLight("#9fb6ff", 1.6);
  back.position.set(2, 1, -2);
  scene.add(key, back, new AmbientLight("#ffe9d2", 1.1));
  const camera = new PerspectiveCamera(20, 1, 0.05, 30);
  const material = look.stuff();
  const dots = new Uint8Array(SIDE * SIDE * 4);
  const out = kinds.map((kind) => {
    const had = made.get(kind);
    if (had) return { kind, picture: had };
    const file = look.picture?.(kind);
    if (file) return { kind, picture: file };
    const mesh = new Mesh(shapeOf(kind), material);
    mesh.scale.setScalar(sizeOf(kind));
    mesh.rotation.y = -0.45;
    scene.add(mesh);
    const tall = tallOf(kind);
    const { hx, hz } = reachOf(kind);
    const size = Math.max(tall, Math.max(hx, hz) * 2.1);
    camera.position.set(0, tall * 0.5 + size * 0.7, size * 3);
    camera.lookAt(0, tall * 0.5, 0);
    gl.setRenderTarget(into);
    gl.setClearColor(0, 0);
    gl.clear();
    gl.render(scene, camera);
    gl.readRenderTargetPixels(into, 0, 0, SIDE, SIDE, dots);
    scene.remove(mesh);
    const c = document.createElement("canvas");
    c.width = SIDE;
    c.height = SIDE;
    const g = c.getContext("2d")!;
    const image = g.createImageData(SIDE, SIDE);
    for (let y = 0; y < SIDE; y += 1)
      image.data.set(
        dots.subarray((SIDE - 1 - y) * SIDE * 4, (SIDE - y) * SIDE * 4),
        y * SIDE * 4
      );
    g.putImageData(image, 0, 0);
    const picture = c.toDataURL("image/png");
    made.set(kind, picture);
    return { kind, picture };
  });
  gl.setRenderTarget(null);
  gl.setClearColor("#0c0f19", 1);
  material.dispose();
  into.dispose();
  return out;
}
