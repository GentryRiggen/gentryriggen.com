import { SRGBColorSpace, type WebGLRenderTarget } from "three";

/** Drawn as if on the screen: three.js keeps its colours for the last step. */
export function asScreen(target: WebGLRenderTarget): WebGLRenderTarget {
  target.texture.colorSpace = SRGBColorSpace;
  // The shader has done that already: the texture is not to do it again.
  target.texture.internalFormat = "RGBA8";
  (target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
  return target;
}
