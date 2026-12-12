import { MeshLambertMaterial, type IUniform } from "three";

interface TimedLambertOptions {
  /** Lift the colours (snow) by this much. */
  bright?: number;
  /** Colours from a `color` vertex attribute (else the instance colours). */
  vertexColors?: boolean;
}

/**
 * A Lambert material that shows each vertex (or instance) only within its
 * time window: a vec2 attribute `aWin` (shown s, `[from, to)`) against the
 * uniform `uT`; the rest collapse to nothing. The scene's lights and fog.
 */
export function timedLambert({
  bright = 1,
  vertexColors = false,
}: TimedLambertOptions = {}): {
  material: MeshLambertMaterial;
  uT: IUniform<number>;
} {
  const uT: IUniform<number> = { value: 0 };
  const material = new MeshLambertMaterial({ vertexColors });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uT = uT;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec2 aWin;\nuniform float uT;"
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nif (uT < aWin.x || uT >= aWin.y) transformed = vec3(0.0);"
      );
    if (bright !== 1)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>\ndiffuseColor.rgb *= ${bright.toFixed(3)};`
      );
  };
  // Its own program (the attribute): three must not share another's.
  material.customProgramCacheKey = () =>
    `timed-${bright.toFixed(3)}-${vertexColors ? 1 : 0}`;
  return { material, uT };
}

/** A shown-time window for the GPU (no Infinity in a float attribute). */
export function win(t: number): number {
  return Math.max(-1e9, Math.min(1e9, t));
}
