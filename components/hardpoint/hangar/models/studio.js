// The photo studio: an empty stage for one picture. models/paint.js lights
// it, paints what stands on it and draws it. Used by scripts/hardpoint-art
// for every shipped picture, and in the game to draw your own Walker when
// it wears a trophy (0.43.0).
import * as THREE from "three";

export function makeStage({ w, h, dpr = 2, fov = 28, cam, look }) {
  const r = new THREE.WebGLRenderer({
    antialias: false,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  r.setPixelRatio(dpr);
  r.setSize(w, h);
  const s = new THREE.Scene();
  const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 900);
  c.position.set(...cam);
  c.lookAt(...look);
  return {
    r,
    s,
    c,
    /** Gives everything back to the GPU (a page that keeps running). */
    dispose() {
      const seen = new Set();
      s.traverse((n) => {
        n.geometry?.dispose();
        for (const k of [n.material].flat()) if (k) seen.add(k);
      });
      seen.forEach((k) => k.dispose());
      r.dispose();
      r.forceContextLoss();
    },
  };
}
