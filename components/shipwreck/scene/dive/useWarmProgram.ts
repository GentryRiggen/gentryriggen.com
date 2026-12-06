"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { WebGLRenderTarget, type Object3D } from "three";

/**
 * Compiles a dive piece's program once it is mounted (hidden), with the
 * scene's lights and fog, so entering a dive compiles nothing new (spec
 * R18: no hitch on the way in). The dive pieces are mounted with the
 * scene and hidden outside a dive; the scene's own `gl.compile` calls
 * (ShipRig, on each built model) cover them again.
 *
 * The scene always draws through its EffectComposer, into a linear
 * render target with the tone mapping left to the composer's last pass.
 * A program's key holds both (three reads them from the render target
 * bound when it builds the key), so the warm-up binds such a target
 * too: compiled against the canvas (sRGB, the renderer's tone mapping)
 * it made a second program the first dive frame then compiled anyway.
 */
export function useWarmProgram(object: Object3D): void {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const target = new WebGLRenderTarget(1, 1);
    const before = gl.getRenderTarget();
    try {
      gl.setRenderTarget(target);
      gl.compile(object, camera, scene);
    } catch {
      // Not fatal: the first dive frame compiles it instead.
    } finally {
      gl.setRenderTarget(before);
      target.dispose();
    }
  }, [gl, scene, camera, object]);
}
