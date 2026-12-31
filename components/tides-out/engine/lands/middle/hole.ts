import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
} from "three";
import { PLANETS } from "@/lib/tides-out/lands/middle";
import { ease, TURN } from "@/lib/tides-out/math";
import type { LandsGot } from "@/lib/tides-out/progress";
import type { Stock } from "../../stock";
import { PlanetView } from "./planets";

const WORLDS = PLANETS.filter((to) => to !== "sea");
const [HIGH, ROUND, SIZE] = [76, 42, 1.3];

/**
 * Over the plug hole: light coming up out of it, and every world there is,
 * small, going round and round.
 */
export class HoleView {
  readonly root = new Group();
  private readonly ring = new Group();
  private readonly planets: PlanetView[];
  private readonly m: ShaderMaterial;
  private readonly light: Mesh;
  private up = 0;

  constructor(stock: Stock, at: { x: number; z: number; r: number }) {
    this.planets = WORLDS.map((to, i) => {
      const a = (i / WORLDS.length) * TURN;
      const p = new PlanetView(
        to,
        stock,
        {
          x: Math.cos(a) * ROUND,
          y: 0,
          z: Math.sin(a) * ROUND,
          a: a + Math.PI,
        },
        i,
        SIZE
      );
      this.ring.add(p.root);
      return p;
    });
    this.m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uUp: { value: 0 } },
      vertexShader: `varying vec2 vUv2;
void main() { vUv2 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime;
uniform float uUp;
varying vec2 vUv2;
void main() {
  float turn = vUv2.x * 6.0 + vUv2.y * 2.4 - uTime * 0.5;
  float band = 0.5 + 0.5 * sin(turn * 6.2831853);
  vec3 c = mix(vec3(0.36, 0.16, 0.95), vec3(0.1, 0.72, 0.95), 0.5 + 0.5 * sin(vUv2.x * 6.2831853 + uTime * 0.7));
  float k = pow(1.0 - vUv2.y, 1.6) * (0.3 + 0.34 * band) * uUp;
  gl_FragColor = vec4(c * k, 1.0);
  #include <colorspace_fragment>
}`,
    });
    this.light = new Mesh(
      new CylinderGeometry(at.r * 2, at.r * 0.92, 74, 40, 1, true).translate(
        0,
        36,
        0
      ),
      this.m
    );
    this.root.add(this.ring, this.light);
    this.root.position.set(at.x, 0, at.z);
  }

  setLands(lands: LandsGot): void {
    for (const p of this.planets) p.setLands(lands);
  }

  /** `isFull`: the sea is still in, and they are all still down there. */
  update(t: number, dt: number, isFull: boolean): void {
    this.up += ((isFull ? 0 : 1) - this.up) * ease(isFull ? 9 : 1.1, dt);
    this.root.visible = this.up > 0.01;
    if (!this.root.visible) return;
    this.ring.position.y = HIGH * this.up;
    this.ring.scale.setScalar(Math.max(0.01, this.up));
    this.ring.rotation.y = t * 0.1;
    this.m.uniforms.uTime.value = t;
    this.m.uniforms.uUp.value = this.up;
    for (const p of this.planets) p.update(t, 0);
  }

  dispose(): void {
    for (const p of this.planets) p.dispose();
    this.light.geometry.dispose();
    this.m.dispose();
  }
}
