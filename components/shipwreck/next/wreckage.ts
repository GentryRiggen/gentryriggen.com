import {
  BoxGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  BufferGeometry,
  BufferAttribute,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  Euler,
} from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lightByShip, type PartUniforms } from "./shipLight";
import { mix, seeded, sheerAt, type SharedUniforms } from "./shared";

/** What shows in the tear, what falls from it, the ice and the sea floor. */

const DECKS = [1.6, 6.25, 8.69, 11.2, 13.72, 16.46, 19.66, 22.4, 25.15, 28.19];

/** Her insides at the break: ten decks ripped open, with what was in them. */
export function createInsides(
  shared: SharedUniforms,
  part: PartUniforms,
  breakX: number,
  side: "bow" | "stern"
): { group: Group; dispose(): void } {
  const rand = seeded(side === "bow" ? 11 : 12);
  const out = side === "bow" ? -1 : 1;
  const group = new Group();
  const box = new BoxGeometry(1, 1, 1);
  const mat = new MeshStandardMaterial({ roughness: 0.8 });
  lightByShip(mat, shared, part, "insides");
  const items: { m: Matrix4; c: Color }[] = [];
  const put = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    c: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) =>
    items.push({
      m: new Matrix4().compose(
        new Vector3(x, y, z),
        new Quaternion().setFromEuler(new Euler(rx, ry, rz)),
        new Vector3(sx, sy, sz)
      ),
      c: new Color(c).multiplyScalar(0.7 + rand() * 0.5),
    });
  const walls = [0xe6dcc4, 0x7a4a2a, 0xc9b88c, 0x9aa79a, 0x6e2d22, 0xd9d4c8];
  const s = sheerAt(breakX);
  DECKS.forEach((deck, d) => {
    const half = d === 0 ? 11 : 13.4;
    const y = deck + s;
    // The deck plates, torn off at different lengths and bent.
    for (let z = -half; z < half; z += 1.5) {
      const len = 2.5 + rand() * rand() * 7;
      const bend = (rand() - 0.7) * 0.55 * out;
      put(
        breakX + out * (len / 2 - 2.6),
        y + bend * len * 0.25 * out,
        z + 0.75,
        len,
        0.09,
        1.42,
        d > 7 ? 0xa68a5c : 0x4a4744,
        (rand() - 0.5) * 0.12,
        0,
        bend
      );
      if (rand() < 0.6)
        put(
          breakX + out * (rand() * 2.4 - 1.8),
          y - 0.2,
          z + 0.75,
          3 + rand() * 3,
          0.28,
          0.12,
          0x3b2a22,
          0,
          (rand() - 0.5) * 0.2,
          bend
        );
    }
    if (d === DECKS.length - 1) return;
    const h = DECKS[d + 1] - deck;
    // Cabin walls and the doors, chairs and pipes of each deck.
    const rooms = d < 2 ? 3 : 7;
    for (let k = 0; k <= rooms; k += 1) {
      const z = mix(-half + 0.4, half - 0.4, k / rooms);
      const len = 2 + rand() * 4;
      put(
        breakX + out * (len / 2 - 3.4),
        y + h / 2,
        z,
        len,
        h * 0.94,
        0.1,
        d < 3 ? 0x4c3a30 : walls[Math.floor(rand() * walls.length)],
        0,
        (rand() - 0.5) * 0.14,
        0
      );
      if (d > 2 && rand() < 0.8)
        put(
          breakX - out * (1.2 + rand() * 2),
          y + 0.45,
          z + 1.2,
          0.7 + rand(),
          0.8,
          1.2,
          0x5a3018,
          0,
          rand() * 3,
          rand() * 0.5
        );
    }
    // The back wall of the rooms: what the light falls on.
    for (let z = -half + 1; z < half; z += 2.4)
      put(
        breakX - out * (4.6 + rand() * 0.6),
        y + h / 2,
        z,
        0.12,
        h * 0.96,
        2.35,
        d < 3 ? 0x33261f : walls[(d + Math.floor(z)) & 3]
      );
    for (let k = 0; k < 5; k += 1)
      put(
        breakX + out * (rand() * 4 - 2.4),
        y + h - 0.3 - rand() * 0.3,
        (rand() - 0.5) * half * 1.9,
        2.5 + rand() * 4,
        0.16,
        0.16,
        0x8c5a3a,
        0,
        (rand() - 0.5) * 0.5,
        (rand() - 0.75) * 0.9 * out
      );
  });
  const mesh = new InstancedMesh(box, mat, items.length);
  items.forEach((it, i) => {
    mesh.setMatrixAt(i, it.m);
    mesh.setColorAt(i, it.c);
  });
  mesh.frustumCulled = false;
  group.add(mesh);
  // Wires hanging out of her.
  const pts: number[] = [];
  for (let i = 0; i < 46; i += 1) {
    let x = breakX + out * rand() * 2;
    let y = 4 + rand() * 25;
    const z = (rand() - 0.5) * 25;
    const n = 4 + Math.floor(rand() * 4);
    for (let k = 0; k < n; k += 1) {
      const nx = x + out * (0.5 - k * 0.1);
      const ny = y - 0.5 - k * 0.3;
      pts.push(x, y, z, nx, ny, z + (rand() - 0.5) * 0.3);
      x = nx;
      y = ny;
    }
  }
  const wg = new BufferGeometry();
  wg.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
  const wm = new LineBasicMaterial({ color: 0x9a8a78 });
  lightByShip(wm, shared, part, "cable");
  const wires = new LineSegments(wg, wm);
  wires.frustumCulled = false;
  group.add(wires);
  return {
    group,
    dispose() {
      box.dispose();
      mat.dispose();
      mesh.dispose();
      wg.dispose();
      wm.dispose();
    },
  };
}

export interface Launch {
  /** When it is thrown (night s), from where (world), and how. */
  t: number;
  from: Vector3;
  v: Vector3;
}

/** Bits thrown from the tear or coming up after her: they fall, then float. */
export function createDebris(
  shared: SharedUniforms,
  part: PartUniforms,
  launches: readonly Launch[]
): {
  mesh: InstancedMesh;
  update(t: number, wall: number): void;
  dispose(): void;
} {
  const rand = seeded(77);
  const box = new BoxGeometry(1, 1, 1);
  const mat = new MeshStandardMaterial({ roughness: 0.85 });
  lightByShip(mat, shared, part, "debris");
  const mesh = new InstancedMesh(box, mat, launches.length);
  mesh.frustumCulled = false;
  const woods = [0x8a6a42, 0xc9b48a, 0x6b4526, 0xe4dfd2, 0x4a4a4c, 0x9b7a4c];
  const c = new Color();
  const kinds = launches.map((_, i) => {
    const k = rand();
    const scale =
      k < 0.45
        ? new Vector3(0.6 + rand() * 1.6, 0.08, 0.2 + rand() * 0.5)
        : k < 0.8
          ? new Vector3(0.5 + rand(), 0.4 + rand() * 0.5, 0.5 + rand() * 0.7)
          : new Vector3(1.5 + rand() * 3, 0.1, 1 + rand() * 1.6);
    mesh.setColorAt(i, c.set(woods[Math.floor(rand() * woods.length)]));
    return {
      scale,
      axis: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
      spin: (rand() - 0.5) * 6,
      yaw: rand() * 6.28,
      phase: rand() * 6.28,
      sinks: rand() < 0.35,
    };
  });
  const p = new Vector3();
  const q = new Quaternion();
  const q2 = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const m = new Matrix4();
  const none = new Matrix4().makeScale(0, 0, 0);
  return {
    mesh,
    update(t, wall) {
      launches.forEach((l, i) => {
        const s = t - l.t;
        const k = kinds[i];
        if (s < 0) {
          mesh.setMatrixAt(i, none);
          return;
        }
        // When it meets the water: ½·9.8·s² = v·s + y.
        const hit =
          (l.v.y + Math.sqrt(l.v.y * l.v.y + 19.6 * Math.max(0, l.from.y))) /
          9.8;
        const f = Math.min(s, hit);
        const after = s - f;
        p.set(
          l.from.x + l.v.x * f + l.v.x * 0.5 * (1 - Math.exp(-after)),
          l.from.y + l.v.y * f - 4.9 * f * f,
          l.from.z + l.v.z * f + l.v.z * 0.5 * (1 - Math.exp(-after))
        );
        if (after > 0) {
          if (k.sinks) p.y = -after * 1.6;
          else
            p.y =
              -2.4 * Math.exp(-after * 0.9) * Math.sin(after * 2.2) +
              Math.sin(wall * 0.9 + k.phase) * 0.05;
          if (k.sinks && after > 14) {
            mesh.setMatrixAt(i, none);
            return;
          }
        }
        q.setFromAxisAngle(k.axis, k.spin * f + k.phase);
        if (after > 0) {
          q2.setFromAxisAngle(up, k.yaw + wall * 0.01);
          q.slerp(q2, Math.min(1, after * 0.7));
        }
        m.compose(p, q, k.scale);
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      box.dispose();
      mat.dispose();
      mesh.dispose();
    },
  };
}

/** The berg: cloven faces, a tall spur, most of it under the sea. */
export function createBerg(
  shared: SharedUniforms,
  part: PartUniforms,
  halfLength: number,
  halfBreadth: number
): { mesh: Mesh; dispose(): void } {
  const rand = seeded(414);
  const raw = new IcosahedronGeometry(1, 42);
  raw.deleteAttribute("uv");
  raw.deleteAttribute("normal");
  const g = mergeVertices(raw, 1e-4);
  raw.dispose();
  // Cut by planes, as ice breaks, then roughened.
  const cuts = Array.from({ length: 60 }, () => {
    const n = new Vector3(
      rand() - 0.5,
      (rand() - 0.42) * 0.9,
      rand() - 0.5
    ).normalize();
    return { n, d: 0.5 + rand() * 0.42 };
  });
  const pos = g.attributes.position;
  const v = new Vector3();
  const wave = (x: number, y: number, z: number) =>
    Math.sin(x * 9 + y * 5) * Math.cos(z * 11 - x * 4) * 0.5 +
    Math.sin(x * 23 - z * 17 + y * 19) * 0.26 +
    Math.sin(y * 47 + x * 31) * Math.cos(z * 41) * 0.13;
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const spur = Math.exp(-((v.x - 0.22) ** 2 + (v.z + 0.05) ** 2) * 6);
    const second = Math.exp(-((v.x + 0.48) ** 2 + (v.z - 0.1) ** 2) * 11);
    let r = 1.05;
    for (const cut of cuts) {
      const f = v.dot(cut.n);
      if (f > 0.05) r = Math.min(r, cut.d / f);
    }
    r *= 1 + 0.03 * wave(v.x, v.y, v.z);
    pos.setXYZ(
      i,
      v.x * r * halfLength,
      (v.y > 0 ? v.y * (11 + 26 * spur + 11 * second) : v.y * 34) * r,
      v.z * r * halfBreadth
    );
  }
  g.computeVertexNormals();
  const mat = new MeshStandardMaterial({
    color: 0xd9e6ee,
    roughness: 0.4,
    flatShading: true,
  });
  const own = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, gl) => {
    own.call(mat, shader, gl);
    // Veins of clear blue ice, and light passing a little way through it.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      {
        float v1 = texture2D(uNoise, vNW.xy * 0.011 + vNW.z * 0.006).r;
        float v2 = texture2D(uNoise, vec2(vNW.x + vNW.z, vNW.y * 3.0) * 0.028).g;
        diffuseColor.rgb *= mix(vec3(0.62, 0.8, 0.9), vec3(1.0), smoothstep(0.38, 0.6, v1));
        diffuseColor.rgb *= 0.72 + 0.5 * v2;
      }`
    );
  };
  lightByShip(mat, shared, part, "ice");
  const mesh = new Mesh(g, mat);
  return {
    mesh,
    dispose() {
      g.dispose();
      mat.dispose();
    },
  };
}

/** The sea floor where the bow comes down: soft mud, low swells. */
export function createFloor(
  shared: SharedUniforms,
  part: PartUniforms,
  x: number,
  y: number,
  z: number
): { mesh: Mesh; dispose(): void } {
  const g = new PlaneGeometry(1600, 1600, 160, 160).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const a = p.getX(i);
    const b = p.getZ(i);
    p.setY(
      i,
      Math.sin(a * 0.021 + b * 0.013) * 1.3 +
        Math.sin(a * 0.07 - b * 0.09) * 0.35
    );
  }
  g.computeVertexNormals();
  const mat = new MeshStandardMaterial({ color: 0x4a4238, roughness: 1 });
  lightByShip(mat, shared, part, "floor");
  const mesh = new Mesh(g, mat);
  mesh.position.set(x, y, z);
  return {
    mesh,
    dispose() {
      g.dispose();
      mat.dispose();
    },
  };
}
