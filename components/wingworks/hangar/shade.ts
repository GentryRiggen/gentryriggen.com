// The hangar's room in shade: its surfaces take less of the sky's and the
// room's bounced light (the hemisphere light and the environment) and a
// little more of the sun, so the low sun coming in through the doors is the
// bright thing in the room, a long warm patch on the floor. The plane keeps
// the plain light, so its shaded side still reads warm white.
import type {
  Material,
  Object3D,
  WebGLProgramParametersWithUniforms,
} from "three";

/** How much of the fill a room surface keeps... */
export const ROOM_FILL = 0.42;
/** ...and how much more of the sun it takes (it comes in low). */
export const ROOM_SUN = 1.6;

const SCALE = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.directDiffuse *= ${ROOM_SUN.toFixed(2)};
reflectedLight.indirectDiffuse *= ${ROOM_FILL.toFixed(2)};
reflectedLight.indirectSpecular *= ${ROOM_FILL.toFixed(2)};
`;

/** A standard material's `onBeforeCompile`: less fill, more sun. */
export function inShade(shader: WebGLProgramParametersWithUniforms): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <lights_fragment_end>",
    SCALE
  );
}

/**
 * Puts every lit material under `root` in shade, except under an object
 * whose `userData.ownPaint` is set (shared paints, such as a spare part's),
 * and has every mesh take the building's shadows: the sun is low and comes
 * in only through the doors, so anything that did not would glow in it.
 */
export function shadeRoom(root: Object3D): void {
  const visit = (o: Object3D) => {
    if ((o as Object3D & { isMesh?: boolean }).isMesh) o.receiveShadow = true;
    if (o.userData.ownPaint) return;
    const m = (o as Object3D & { material?: Material | Material[] }).material;
    for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
      if ("isMeshStandardMaterial" in mat && mat.onBeforeCompile !== inShade) {
        mat.onBeforeCompile = inShade;
        mat.needsUpdate = true;
      }
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
}
