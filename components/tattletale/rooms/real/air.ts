import * as THREE from "three";
import { MOON } from "./lamps";
import type { Uniforms } from "./materials";
import {
  dustFragment,
  dustVertex,
  flameFragment,
  flameVertex,
  steamFragment,
} from "./shaders";

/**
 * What hangs in the air: flames, steam off Gran's tea, dust in the moonlight.
 * It is light and nothing else, so it lies over a picture of the room, and
 * nothing that counts who stands where ever meets it.
 */

const lightOnly = (
  vertexShader: string,
  fragmentShader: string,
  uniforms: Uniforms
) =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });

/** Her own cup, on the low table: nobody can be that one. */
const CUP = new THREE.Vector3(3.12, 0.628, 2.6);
const FLAMES = [
  [3.05, 0.2, 0.3, 0.27, 0.2],
  [3.17, 0.24, 0.24, 0.2, 0.7],
  [2.99, 0.25, 0.2, 0.17, 1.3],
];
const MOTES = 190;

export class Air {
  readonly scene = new THREE.Scene();
  private readonly dust: THREE.Points;
  private readonly card = new THREE.PlaneGeometry(1, 1);

  constructor({ uTime, uFlicker, uPx }: Uniforms) {
    const put = (material: THREE.Material) => {
      const m = new THREE.Mesh(this.card, material);
      m.frustumCulled = false;
      this.scene.add(m);
    };
    put(
      lightOnly(flameVertex, steamFragment, {
        uTime,
        uAt: { value: CUP },
        uSize: { value: new THREE.Vector2(0.17, 0.3) },
      })
    );
    for (const [x, z, w, h, seed] of FLAMES)
      put(
        lightOnly(flameVertex, flameFragment, {
          uTime,
          uFlicker,
          uSeed: { value: seed },
          uAt: { value: new THREE.Vector3(x, 0.155, z) },
          uSize: { value: new THREE.Vector2(w, h) },
        })
      );

    const at = new Float32Array(MOTES * 3),
      seed = new Float32Array(MOTES);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < MOTES; i++) {
      // Spread along the moonbeam, from the window down to the rug.
      const t = r() * 4.6;
      at[i * 3] = 5.9 - t;
      at[i * 3 + 1] = Math.max(0.1, 0.8 + r() * 1.5 - t * 0.62);
      at[i * 3 + 2] = 2.0 + r() * 1.15 + t * 0.2;
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(at, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    this.dust = new THREE.Points(
      g,
      lightOnly(dustVertex, dustFragment, {
        uTime,
        uPx,
        uMoonDir: { value: MOON },
      })
    );
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  set hasDust(is: boolean) {
    this.dust.visible = is;
  }

  dispose(): void {
    this.card.dispose();
    this.dust.geometry.dispose();
    for (const o of this.scene.children)
      ((o as THREE.Mesh).material as THREE.Material).dispose();
  }
}
