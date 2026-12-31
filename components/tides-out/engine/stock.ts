import {
  BufferGeometry,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
  type Material,
} from "three";
import { inAir, seeThrough, worn } from "./air";
import type { Model } from "./models";
import { SCATTER_R } from "./scatter";

/** Lights are brighter than anything that is only lit: they glow. */
const BRIGHT = new Color(1.5, 1.5, 1.5);

/** Shapes and stuffs shared by everything on the sea bed. */
export class Stock {
  private readonly models = new Map<string, Model>();
  /** x, z of the buggy and how fast: weed leans away from her. */
  readonly car = { value: new Vector3() };
  readonly time = { value: 0 };
  /** The sand where she is, for whatever is made of it. */
  readonly sand = new Color(0xe0bf8c);
  readonly dull = this.real(
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.84 }),
    0.5,
    0.4
  );
  /** Toys and the fair: clean, with a bit of a shine. */
  readonly satin = this.real(
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }),
    0.16,
    0.25
  );
  readonly track = this.real(
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.34 }),
    0.2,
    0
  );
  readonly shiny = this.real(
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.24 }),
    0.1,
    0.15
  );
  readonly gold = this.thin(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.2,
      metalness: 0.85,
      emissive: new Color(0x6a3600),
      emissiveIntensity: 0.7,
    })
  );
  readonly glow = this.thin(
    new MeshBasicMaterial({ vertexColors: true, color: BRIGHT })
  );
  /** As bright as it ever is: the fair can put its lights out. */
  readonly glowHue: Color = this.glow.color.clone();
  readonly weed = this.sway(
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })
  );
  readonly weedGlow = this.sway(
    new MeshBasicMaterial({ vertexColors: true, color: BRIGHT })
  );
  /** Tufts and stones, only near her (scatter.ts). */
  readonly near = this.sway(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.8,
      side: DoubleSide,
    }),
    true
  );

  get(key: string, make: () => Model): Model {
    let m = this.models.get(key);
    if (!m) {
      m = make();
      this.models.set(key, m);
    }
    return m;
  }

  private thin<T extends Material>(m: T): T {
    m.onBeforeCompile = (s) => seeThrough(s);
    m.customProgramCacheKey = () => "thin";
    return m;
  }

  private real(
    m: MeshStandardMaterial,
    grain: number,
    foot: number
  ): MeshStandardMaterial {
    m.onBeforeCompile = (s) => {
      worn(s, { grain, foot });
      inAir(s);
      seeThrough(s);
    };
    m.customProgramCacheKey = () => `real-${grain}-${foot}`;
    return m;
  }

  private sway<T extends Material>(m: T, isNear = false): T {
    if (isNear) m.defines = { ...m.defines, NEAR: "" };
    m.onBeforeCompile = (s) => {
      s.uniforms.uCar = this.car;
      s.uniforms.uTime = this.time;
      if (m instanceof MeshStandardMaterial) inAir(s);
      seeThrough(s);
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
#ifdef NEAR
  transformed *= 1.0 - smoothstep(${(SCATTER_R * 0.72).toFixed(1)}, ${SCATTER_R.toFixed(1)}, distance(foot.xz, cameraPosition.xz) - 22.0);
#endif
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
      this.near,
    ])
      m.dispose();
  }
}
