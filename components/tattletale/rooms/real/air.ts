import * as THREE from "three";
import type { Uniforms } from "./materials";
import type { Recipe } from "./recipe";
import {
  dustFragment,
  dustVertex,
  flameFragment,
  flameVertex,
  steamFragment,
} from "./shaders";

/**
 * What hangs in the air: flames, steam, dust in the moonlight.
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

export class Air {
  readonly scene = new THREE.Scene();
  private readonly dust: THREE.Points;
  private readonly onWalls: [string, THREE.Mesh][] = [];
  private readonly card = new THREE.PlaneGeometry(1, 1);

  constructor({ uTime, uFlicker, uPx }: Uniforms, recipe: Recipe) {
    const { steam, beam } = recipe;
    const put = (material: THREE.Material) => {
      const m = new THREE.Mesh(this.card, material);
      m.frustumCulled = false;
      this.scene.add(m);
      return m;
    };
    if (steam)
      put(
        lightOnly(flameVertex, steamFragment, {
          uTime,
          uAt: { value: new THREE.Vector3(...steam.at) },
          uSize: { value: new THREE.Vector2(steam.wide, steam.tall) },
        })
      );
    for (const [x, y, z, w, h, seed, wall] of recipe.flames) {
      const m = put(
        lightOnly(flameVertex, flameFragment, {
          uTime,
          uFlicker,
          uSeed: { value: seed },
          uAt: { value: new THREE.Vector3(x, y, z) },
          uSize: { value: new THREE.Vector2(w, h) },
        })
      );
      if (wall) this.onWalls.push([wall, m]);
    }

    const at = new Float32Array(beam.motes * 3),
      seed = new Float32Array(beam.motes);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < beam.motes; i++) {
      at.set(beam.mote(r), i * 3);
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(at, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    this.dust = new THREE.Points(
      g,
      lightOnly(dustVertex(beam.pane), dustFragment, {
        uTime,
        uPx,
        uMoon: { value: new THREE.Vector3(...recipe.moon).normalize() },
      })
    );
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  /** A torch goes with its wall. */
  open(gone: ReadonlySet<string>): void {
    for (const [wall, m] of this.onWalls) m.visible = !gone.has(wall);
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
