import * as THREE from "three";
import { dull } from "../hangar/models/paint.js";
import { seeded } from "./fx";
import type { Set3D } from "./stage";

/** Things that stand about on a set (0.54.0), and things that break. */

type Keep = Pick<Set3D, "scene" | "keep">;

/** Light with nothing behind it: a beam, a plume, a glowing line. */
export const beam = (color: string | THREE.Color, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

export function prop(
  set: Pick<Set3D, "keep">,
  geometry: THREE.BufferGeometry,
  material: THREE.Material
): THREE.Mesh {
  const k = new THREE.Mesh(geometry, material);
  k.castShadow = k.receiveShadow = true;
  set.keep(geometry);
  set.keep(material);
  return k;
}

interface Bit {
  mesh: THREE.Mesh;
  v: THREE.Vector3;
  spin: THREE.Vector3;
  r: number;
}

export interface Rubble {
  /** Throws `count` pieces out from a point. */
  burst: (at: THREE.Vector3, count: number, speed: number) => void;
  step: (dt: number) => void;
}

/** Broken floor and wall: thrown, bounced, and left lying. */
export function makeRubble(set: Keep, most = 16, size = 1): Rubble {
  const roll = seeded(977);
  const rock = new THREE.DodecahedronGeometry(0.55 * size, 0);
  const paint = dull("#4a4462");
  set.keep(rock);
  set.keep(paint);
  const bits: Bit[] = Array.from({ length: most }, () => {
    const mesh = new THREE.Mesh(rock, paint);
    mesh.castShadow = true;
    mesh.visible = false;
    const s = 0.35 + roll() * 0.9;
    mesh.scale.set(s, s * (0.4 + roll() * 0.5), s * (0.6 + roll() * 0.6));
    set.scene.add(mesh);
    return {
      mesh,
      v: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      r: 0.28 * s * size,
    };
  });
  let next = 0;
  return {
    burst(at, count, speed) {
      for (let i = 0; i < count && next < bits.length; i++) {
        const b = bits[next++];
        const a = roll() * Math.PI * 2;
        const out = (0.35 + roll() * 0.65) * speed;
        b.mesh.visible = true;
        b.mesh.position
          .copy(at)
          .add(new THREE.Vector3(Math.cos(a) * 1.4, 0.3, Math.sin(a) * 1.4));
        b.v.set(Math.cos(a) * out, (0.5 + roll()) * speed, Math.sin(a) * out);
        b.spin.set(roll() * 14 - 7, roll() * 14 - 7, roll() * 14 - 7);
      }
    },
    step(dt) {
      for (const b of bits) {
        if (!b.mesh.visible) continue;
        b.v.y -= 30 * dt;
        b.mesh.position.addScaledVector(b.v, dt);
        b.mesh.rotation.x += b.spin.x * dt;
        b.mesh.rotation.y += b.spin.y * dt;
        b.mesh.rotation.z += b.spin.z * dt;
        if (b.mesh.position.y > b.r || b.v.y > 0) continue;
        b.mesh.position.y = b.r;
        const hard = -b.v.y;
        b.v.set(b.v.x * 0.5, hard > 3 ? hard * 0.3 : 0, b.v.z * 0.5);
        b.spin.multiplyScalar(hard > 3 ? 0.5 : 0);
      }
    },
  };
}

/** Cracks running out over the floor, glowing. Set its `opacity`. */
export function makeCracks(
  set: Keep,
  color: string,
  far = 8
): THREE.MeshBasicMaterial {
  const roll = seeded(331);
  const place: number[] = [];
  const line = (
    x: number,
    z: number,
    a: number,
    long: number,
    wide: number,
    depth: number
  ) => {
    const steps = 5;
    let [px, pz, pw] = [x, z, wide];
    for (let i = 0; i < steps; i++) {
      const turn = a + (roll() - 0.5) * 0.9;
      const nx = px + (Math.cos(turn) * long) / steps;
      const nz = pz + (Math.sin(turn) * long) / steps;
      const w = wide * (1 - (i + 1) / steps);
      const [sx, sz] = [-Math.sin(turn), Math.cos(turn)];
      const quad = [
        [px + sx * pw, pz + sz * pw],
        [px - sx * pw, pz - sz * pw],
        [nx - sx * w, nz - sz * w],
        [nx + sx * w, nz + sz * w],
      ];
      for (const n of [0, 1, 2, 0, 2, 3])
        place.push(quad[n][0], 0.06, quad[n][1]);
      if (depth > 0 && i === 2) line(nx, nz, a + 0.7, long * 0.45, w, 0);
      [px, pz, pw] = [nx, nz, w];
    }
  };
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + roll() * 0.4;
    line(
      Math.cos(a),
      Math.sin(a),
      a,
      far * (0.6 + roll() * 0.6),
      0.12,
      i % 2 ? 1 : 0
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(place), 3)
  );
  const material = beam(color, 0);
  const mesh = new THREE.Mesh(geometry, material);
  set.scene.add(mesh);
  set.keep(geometry);
  set.keep(material);
  return material;
}

export interface Pane {
  mesh: THREE.Mesh;
  /** Its middle, in the wall's own plane. */
  x: number;
  y: number;
}

/**
 * A wall that comes apart: crooked slabs, `wide` by `tall`, standing on the
 * floor at z 0 of the group.
 */
export function makePanes(
  set: Keep,
  { wide, tall, cols, rows }: Record<"wide" | "tall" | "cols" | "rows", number>,
  paint: THREE.Material
): { group: THREE.Group; panes: Pane[] } {
  const roll = seeded(2203);
  const group = new THREE.Group();
  const spots = Array.from({ length: (cols + 1) * (rows + 1) }, (_, n) => {
    const c = n % (cols + 1);
    const r = Math.floor(n / (cols + 1));
    const isEdge = c === 0 || r === 0 || c === cols || r === rows;
    const off = isEdge ? 0 : 0.62;
    return new THREE.Vector2(
      ((c + (roll() - 0.5) * off) / cols - 0.5) * wide,
      ((r + (roll() - 0.5) * off) / rows) * tall
    );
  });
  const panes: Pane[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const n = r * (cols + 1) + c;
      const four = [
        spots[n],
        spots[n + 1],
        spots[n + cols + 2],
        spots[n + cols + 1],
      ];
      // Half of them cracked corner to corner.
      const shapes =
        roll() > 0.5
          ? [four]
          : [
              [four[0], four[1], four[2]],
              [four[0], four[2], four[3]],
            ];
      for (const shape of shapes) {
        const mid = shape
          .reduce((sum, p) => sum.add(p), new THREE.Vector2())
          .divideScalar(shape.length);
        const geometry = new THREE.ExtrudeGeometry(
          new THREE.Shape(
            shape.map((p) => p.clone().sub(mid).multiplyScalar(0.985))
          ),
          { depth: 0.9, bevelEnabled: false }
        ).translate(0, 0, -0.45);
        const mesh = new THREE.Mesh(geometry, paint);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.position.set(mid.x, mid.y, 0);
        set.keep(geometry);
        group.add(mesh);
        panes.push({ mesh, x: mid.x, y: mid.y });
      }
    }
  set.keep(paint);
  set.scene.add(group);
  return { group, panes };
}
