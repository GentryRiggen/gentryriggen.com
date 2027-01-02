import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  type PerspectiveCamera,
} from "three";
import type { Pose } from "@/lib/tattletale/inside/types";
import { MINE } from "./over";

/**
 * A small lit arrow over your head. Beside another just like you, even you
 * couldn't say which one you are. For somebody who seeks it is over whatever
 * they would poke, be it what it may. Only ever on your own picture.
 */
export class Pin {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;

  constructor() {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute(
        [-0.5, 0.95, 0, 0, 0.72, 0, 0, 0, 0, 0.5, 0.95, 0, 0, 0, 0, 0, 0.72, 0],
        3
      )
    );
    this.mesh = new Mesh(
      g,
      new MeshBasicMaterial({
        color: "#ffd88a",
        side: DoubleSide,
        depthTest: false,
        transparent: true,
        toneMapped: false,
      })
    );
    this.mesh.renderOrder = 30;
    this.mesh.layers.set(MINE);
    this.mesh.visible = false;
  }

  /** As big from wherever it is seen; nowhere, if there is no camera. */
  point(camera: PerspectiveCamera | null, at?: Pose, tall = 0): void {
    const { mesh } = this;
    mesh.visible = camera !== null;
    if (!camera || !at) return;
    mesh.position.set(at.x, at.y + tall + 0.05, at.z);
    const far = camera.position.distanceTo(mesh.position);
    mesh.scale.setScalar(far * Math.tan((camera.fov * Math.PI) / 360) * 0.055);
    mesh.quaternion.copy(camera.quaternion);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
