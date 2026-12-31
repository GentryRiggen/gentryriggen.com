import {
  BufferGeometry,
  Color,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
  type Material,
} from "three";
import type { Model } from "./models";

/** Shapes and stuffs shared by everything on the sea bed. */
export class Stock {
  private readonly models = new Map<string, Model>();
  /** x, z of the buggy and how fast: weed leans away from her. */
  readonly car = { value: new Vector3() };
  readonly time = { value: 0 };
  /** The sand where she is, for whatever is made of it. */
  readonly sand = new Color(0xe0bf8c);
  readonly dull = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
  });
  /** Toys and the fair: clean, with a bit of a shine. */
  readonly satin = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.02,
    envMapIntensity: 1.1,
  });
  readonly track = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    envMapIntensity: 1.15,
  });
  readonly shiny = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.1,
    envMapIntensity: 1.3,
  });
  readonly gold = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.75,
    envMapIntensity: 1.7,
    emissive: new Color(0x5a3000),
    emissiveIntensity: 0.55,
  });
  readonly glow = new MeshBasicMaterial({ vertexColors: true });
  readonly weed = this.sway(
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })
  );
  readonly weedGlow = this.sway(new MeshBasicMaterial({ vertexColors: true }));

  get(key: string, make: () => Model): Model {
    let m = this.models.get(key);
    if (!m) {
      m = make();
      this.models.set(key, m);
    }
    return m;
  }

  private sway<T extends Material>(m: T): T {
    m.onBeforeCompile = (s) => {
      s.uniforms.uCar = this.car;
      s.uniforms.uTime = this.time;
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform vec3 uCar;\nuniform float uTime;"
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
#ifdef USE_INSTANCING
{
  vec3 foot = instanceMatrix[3].xyz;
  float size = length(instanceMatrix[0].xyz);
  float up = max(0.0, position.y);
  vec2 way = foot.xz - uCar.xy;
  float near = exp(-dot(way, way) / 70.0);
  vec2 push = way / max(1.0, length(way)) * near * uCar.z * 1.1;
  push += vec2(sin(uTime * 1.1 + foot.x * 0.13 + up * 0.22), cos(uTime * 0.9 + foot.z * 0.11 + up * 0.2)) * 0.13;
  vec2 bend = push * up * up / (up + 5.0);
  // Its own turn undone: the wind is the world's.
  vec2 ax = normalize(instanceMatrix[0].xz);
  transformed.xz += vec2(dot(bend, ax), dot(bend, vec2(-ax.y, ax.x))) / max(0.2, size);
  transformed.y -= dot(push, push) * up * 0.18;
}
#endif`
        );
    };
    return m;
  }

  dispose(): void {
    for (const m of this.models.values())
      for (const g of Object.values(m))
        if (g instanceof BufferGeometry) g.dispose();
    for (const m of [
      this.dull,
      this.satin,
      this.track,
      this.shiny,
      this.gold,
      this.glow,
      this.weed,
      this.weedGlow,
    ])
      m.dispose();
  }
}
