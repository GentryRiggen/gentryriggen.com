import * as THREE from "three";
import { clamp } from "./stage";

/**
 * A Walker in pieces, put together (0.54.0): each chunk flies in from where
 * you say and locks on exactly where it belongs. For a `makeWalker` built
 * with `isBrittle`.
 */

export interface Kit {
  /** Where each piece belongs, in the scene, when the kit was made. */
  homes: readonly THREE.Vector3[];
  /**
   * Piece `i`, from `far` away (in its joint's own directions) and turned by
   * `spin` radians, `home` of the way in: 1 is on, 0 or less isn't there.
   * `size` is about its own middle.
   */
  put: (
    i: number,
    far: THREE.Vector3,
    spin: THREE.Vector3,
    home: number,
    size?: number
  ) => void;
}

export function makeKit(chunks: readonly THREE.Object3D[]): Kit {
  const pieces = chunks.map((part) => {
    part.updateWorldMatrix(true, true);
    part.updateMatrix();
    const box = new THREE.Box3().setFromObject(part);
    const home = box.getCenter(new THREE.Vector3());
    if (box.isEmpty() || !Number.isFinite(home.length())) home.set(0, 7, 0);
    const mid = home.clone();
    if (part.parent) part.parent.worldToLocal(mid);
    return { part, home, mid, base: part.matrix.clone() };
  });
  const turn = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const at = new THREE.Vector3();
  const big = new THREE.Vector3();
  return {
    homes: pieces.map((k) => k.home),
    put(i, far, spin, home, size = 1) {
      const { part, mid, base } = pieces[i];
      const n = clamp(home);
      part.visible = home > 0;
      // On: its own again, so a wing can beat.
      part.matrixAutoUpdate = n >= 1;
      if (n >= 1) return;
      const off = 1 - n;
      q.setFromEuler(e.set(spin.x * off, spin.y * off, spin.z * off));
      at.copy(far).multiplyScalar(off).add(mid);
      part.matrix
        .compose(at, q, big.setScalar(size))
        .multiply(turn.makeTranslation(-mid.x, -mid.y, -mid.z))
        .multiply(base);
      part.matrixWorldNeedsUpdate = true;
    },
  };
}
