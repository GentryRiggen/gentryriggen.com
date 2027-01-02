import * as THREE from "three";

/**
 * The lamps that loose things throw shadows from. The room's own shadows are
 * already in its light; these only matter where something new gets in the way.
 * Numbers follow scripts/tattletale-rooms/real/room.py (watts over 4 pi squared
 * gives what falls on a surface a metre away).
 */
export interface Lamp {
  at: [number, number, number];
  to: [number, number, number];
  fov: number;
  color: [number, number, number];
  watts: number;
  /** A shade keeps the light to a cone: the least height of its direction. */
  cone?: number;
  sun?: boolean;
  fire?: boolean;
}

const WARM: [number, number, number] = [1, 0.56, 0.25];

export const MOON = new THREE.Vector3(1, 0.62, -0.2).normalize();

export const LAMPS: Lamp[] = [
  {
    at: [5.5, 1.43, 4.6],
    to: [5.49, 0, 4.59],
    fov: 128,
    color: WARM,
    watts: 62,
    cone: 0.44,
  },
  {
    at: [4.9, 0.93, 1.2],
    to: [4.86, 1.0, 0],
    fov: 120,
    color: WARM,
    watts: 9,
  },
  {
    at: [4.9, 0.93, 1.2],
    to: [3.4, 0.35, 3.2],
    fov: 120,
    color: WARM,
    watts: 9,
  },
  {
    at: [3.1, 0.3, 0.3],
    to: [3.1, 0.25, 2],
    fov: 120,
    color: [1, 0.36, 0.09],
    watts: 34,
    fire: true,
  },
  {
    at: [0, 0, 0],
    to: [3.2, 0.4, 2.6],
    fov: 0,
    color: [0.36, 0.55, 1],
    watts: 7,
    sun: true,
  },
  {
    at: [2.45, 1.965, 0.5],
    to: [2.46, 0, 0.56],
    fov: 118,
    color: WARM,
    watts: 11,
    cone: 0.52,
  },
  {
    at: [3.75, 1.965, 0.5],
    to: [3.74, 0, 0.56],
    fov: 118,
    color: WARM,
    watts: 11,
    cone: 0.52,
  },
  {
    at: [-1.35, 2.15, 2.45],
    to: [0, 0, 2.5],
    fov: 120,
    color: [1, 0.6, 0.3],
    watts: 38,
  },
];

const CELL = 512;

/** Eight small shadow pictures on one sheet, drawn again only when asked. */
export class Shadows {
  readonly target: THREE.WebGLRenderTarget;
  readonly matrices: THREE.Matrix4[];
  readonly at: THREE.Vector4[];
  readonly power: THREE.Vector4[];
  /** What the room itself keeps in the dark from each lamp: drawn once. */
  readonly still: THREE.WebGLRenderTarget;
  private cams: THREE.Camera[];
  private material = new THREE.MeshBasicMaterial({
    colorWrite: false,
    side: THREE.DoubleSide,
  });
  stale = true;

  constructor() {
    const sheet = () => {
      const t = new THREE.WebGLRenderTarget(CELL * 4, CELL * 2, {
        format: THREE.RedFormat,
        type: THREE.UnsignedByteType,
      });
      const d = new THREE.DepthTexture(
        CELL * 4,
        CELL * 2,
        THREE.UnsignedIntType
      );
      d.compareFunction = THREE.LessEqualCompare;
      d.minFilter = d.magFilter = THREE.LinearFilter;
      t.depthTexture = d;
      return t;
    };
    this.target = sheet();
    this.still = sheet();
    this.cams = LAMPS.map((l) => {
      let c: THREE.Camera;
      if (l.sun) {
        c = new THREE.OrthographicCamera(-3, 3, 2, -2, 0.1, 14);
        c.position.set(...l.to).addScaledVector(MOON, 7);
      } else {
        c = new THREE.PerspectiveCamera(l.fov, 1, 0.06, 8);
        c.position.set(...l.at);
      }
      c.lookAt(...l.to);
      c.updateMatrixWorld();
      return c;
    });
    this.matrices = this.cams.map((c) =>
      new THREE.Matrix4().multiplyMatrices(
        c.projectionMatrix,
        c.matrixWorldInverse
      )
    );
    this.at = LAMPS.map((l) =>
      l.sun
        ? new THREE.Vector4(MOON.x, MOON.y, MOON.z, 0)
        : new THREE.Vector4(...l.at, l.cone ?? 0)
    );
    this.power = LAMPS.map((l) => {
      const k = l.sun ? l.watts : (l.watts / (4 * Math.PI * Math.PI)) * Math.PI;
      return new THREE.Vector4(
        l.color[0] * k,
        l.color[1] * k,
        l.color[2] * k,
        l.sun ? 1 : 0
      );
    });
  }

  render(r: THREE.WebGLRenderer, scene: THREE.Scene, target = this.target) {
    if (target === this.target) this.stale = false;
    const was = scene.overrideMaterial;
    scene.overrideMaterial = this.material;
    r.setRenderTarget(target);
    r.clear();
    target.scissorTest = true;
    this.cams.forEach((c, i) => {
      const x = (i % 4) * CELL,
        y = Math.floor(i / 4) * CELL;
      target.viewport.set(x, y, CELL, CELL);
      target.scissor.set(x, y, CELL, CELL);
      r.setRenderTarget(target);
      r.render(scene, c);
    });
    target.scissorTest = false;
    scene.overrideMaterial = was;
    r.setRenderTarget(null);
  }

  dispose() {
    for (const t of [this.target, this.still]) {
      t.depthTexture?.dispose();
      t.dispose();
    }
    this.material.dispose();
  }
}
