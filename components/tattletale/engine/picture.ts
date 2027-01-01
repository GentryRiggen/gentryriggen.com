import {
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderTarget,
  type Object3D,
  type WebGLRenderer,
} from "three";
import { KINDS } from "@/lib/tattletale/kinds";
import type { Own } from "@/lib/tattletale/types";
import type { Look } from "./look";

/** One of her things on nothing at all, as a picture for a page. */

const SIZE = 192;
const YOU = { tall: 1.14, half: 0.3 };
const made = new Map<Own, string>();

export function pictureOf(gl: WebGLRenderer, look: Look, kind: Own): string {
  const had = made.get(kind);
  if (had) return had;
  const { tall, half } = kind === "me" ? YOU : KINDS[kind];
  const model: Object3D = kind === "me" ? look.you().mesh : look.thing(kind);
  // Under the kitchen lamp.
  model.position.set(5.2, 0, 0);
  const scene = new Scene();
  const key = look.key.clone();
  key.castShadow = false;
  scene.add(model, key, key.target);
  const size = Math.max(tall, half * 2) * 1.16;
  const camera = new PerspectiveCamera(20, 1, 0.1, 40);
  camera.position.set(5.2 + size * 0.5, tall * 0.5 + size * 0.5, size * 2.9);
  camera.lookAt(5.2, tall * 0.5, 0);
  const into = new WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  into.texture.colorSpace = SRGBColorSpace;
  gl.setRenderTarget(into);
  gl.setClearColor(0, 0);
  gl.clear();
  gl.render(scene, camera);
  const dots = new Uint8Array(SIZE * SIZE * 4);
  gl.readRenderTargetPixels(into, 0, 0, SIZE, SIZE, dots);
  gl.setRenderTarget(null);
  into.dispose();
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const g = c.getContext("2d")!;
  const out = g.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y += 1)
    for (let x = 0; x < SIZE; x += 1) {
      const a = ((SIZE - 1 - y) * SIZE + x) * 4;
      const b = (y * SIZE + x) * 4;
      const grey = (dots[a] + dots[a + 1] + dots[a + 2]) / 3;
      for (let k = 0; k < 3; k += 1) {
        // Deeper and richer than it is drawn: it has to be told at a glance.
        const v = Math.max(0, grey + (dots[a + k] - grey) * 1.25) / 255;
        out.data[b + k] = Math.min(255, 255 * Math.pow(v, 0.78) * 1.12);
      }
      out.data[b + 3] = dots[a + 3];
    }
  g.putImageData(out, 0, 0);
  const url = c.toDataURL("image/png");
  made.set(kind, url);
  return url;
}
