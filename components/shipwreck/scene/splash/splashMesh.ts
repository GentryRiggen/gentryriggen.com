import {
  BufferAttribute,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
} from "three";

/**
 * The white water where somebody lands: a crown thrown up and out, a spout
 * after it, and foam rings spreading on the sea. One instanced draw, every
 * shape worked out in the shader from the splash's age, so it is the same
 * whenever that moment is shown.
 */

/** crown, spout, ring. */
const PART = { crown: 0, spout: 1, ring: 2 } as const;
const AROUND = 30;

function geometry(): InstancedBufferGeometry {
  /** Angle, height or radius share 0..1, which part, an odd or even point. */
  const v: number[] = [];
  const strip = (part: number, n: number, rows: number) => {
    for (let r = 0; r < rows; r += 1)
      for (let i = 0; i < n; i += 1) {
        const a0 = i / n;
        const a1 = (i + 1) / n;
        const h0 = r / rows;
        const h1 = (r + 1) / rows;
        const put = (a: number, h: number, k: number) =>
          v.push(a, h, part, k % 2);
        put(a0, h0, i);
        put(a1, h0, i + 1);
        put(a1, h1, i + 1);
        put(a0, h0, i);
        put(a1, h1, i + 1);
        put(a0, h1, i);
      }
  };
  strip(PART.crown, AROUND, 3);
  strip(PART.spout, 7, 3);
  strip(PART.ring, 28, 4);
  const g = new InstancedBufferGeometry();
  const data = new Float32Array(v);
  g.setAttribute("aShape", new BufferAttribute(data, 4));
  // (three wants a position; the shader makes its own.)
  g.setAttribute(
    "position",
    new BufferAttribute(new Float32Array((data.length / 4) * 3), 3)
  );
  return g;
}

const PARS = /* glsl */ `
attribute vec4 aShape;
attribute vec4 iAt;
attribute vec3 iHow;
varying float vFoam;
float hump(float t, float a, float b) {
  float u = clamp(t / a, 0.0, 1.0);
  float d = clamp((t - a) / b, 0.0, 1.0);
  return u * (2.0 - u) * (1.0 - d * d);
}
`;

const BODY = /* glsl */ `
vec3 transformed;
{
  float age = iHow.x;
  float big = iHow.y;
  float ang = (aShape.x + iHow.z) * 6.2831853;
  float h = aShape.y;
  float r;
  float y;
  if (aShape.z < 0.5) {
    // The crown: up and out, its rim ragged, falling back in.
    float rag = 0.7 + 0.2 * aShape.w + 0.17 * sin(ang * 5.0 + iHow.z * 40.0)
      + 0.13 * sin(ang * 9.0 - iHow.z * 23.0);
    y = hump(age, 0.28, 0.75) * 2.5 * h * mix(1.0, rag, h);
    r = (0.3 + 1.45 * (1.0 - exp(-age * 3.2))) * (0.66 + 0.55 * h * h);
    vFoam = (1.0 - smoothstep(0.5, 1.05, age)) * (0.92 - 0.8 * h * h);
  } else if (aShape.z < 1.5) {
    // The spout, as the water closes over them.
    float t = max(0.0, age - 0.22);
    y = hump(t, 0.32, 0.6) * 3.3 * h;
    r = 0.34 * (1.0 - 0.75 * h) * (1.0 + 0.4 * t);
    vFoam = step(0.001, t) * (1.0 - smoothstep(0.6, 0.95, t)) * (0.85 - 0.6 * h);
  } else {
    // Foam spreading: two rings, the outer thinner.
    float open = 1.0 - exp(-age * 0.95);
    r = mix(0.5 + 1.2 * open, 0.9 + 4.4 * open, h);
    y = 0.07 + 0.05 * h;
    // Bright at the outer edge, broken up, fading inward.
    float lip = smoothstep(0.35, 0.8, h) * (1.0 - smoothstep(0.86, 1.0, h));
    float broken = 0.72 + 0.28 * sin(ang * 7.0 + iHow.z * 31.0) * sin(ang * 3.0 + age);
    vFoam = (0.2 * (1.0 - h) + 0.62 * lip * broken) * (1.0 - smoothstep(1.2, 4.0, age)) * smoothstep(0.0, 0.12, age);
  }
  transformed = iAt.xyz + iAt.w * big * vec3(cos(ang) * r, y, sin(ang) * r);
}
`;

export class SplashDraw {
  readonly mesh: Mesh;
  count = 0;
  readonly material: MeshBasicMaterial;
  private readonly geometry: InstancedBufferGeometry;
  private readonly at: InstancedBufferAttribute;
  private readonly how: InstancedBufferAttribute;

  constructor(readonly capacity: number) {
    this.geometry = geometry();
    const make = (size: number) => {
      const a = new InstancedBufferAttribute(
        new Float32Array(capacity * size),
        size
      );
      a.setUsage(DynamicDrawUsage);
      return a;
    };
    this.at = make(4);
    this.how = make(3);
    this.geometry.setAttribute("iAt", this.at);
    this.geometry.setAttribute("iHow", this.how);
    this.geometry.instanceCount = 0;
    this.material = new MeshBasicMaterial({
      color: new Color(1, 1, 1),
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    this.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>${PARS}`)
        .replace("#include <begin_vertex>", BODY);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vFoam;")
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.a *= vFoam;"
        );
    };
    this.material.customProgramCacheKey = () => "shipwreck-people-splash";
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.name = "people-splash";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 31;
    this.mesh.visible = false;
  }

  begin(): void {
    this.count = 0;
  }

  /** A splash at a three.js point: `scale` for the eye, `big` its own size. */
  add(
    x: number,
    y: number,
    z: number,
    scale: number,
    age: number,
    big: number,
    seed: number
  ): void {
    const i = this.count;
    if (i >= this.capacity) return;
    this.at.setXYZW(i, x, y, z, scale);
    this.how.setXYZ(i, age, big, seed);
    this.count = i + 1;
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    for (const a of [this.at, this.how]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
  }

  get triangles(): number {
    return (this.geometry.getAttribute("position").count / 3) * this.count;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
