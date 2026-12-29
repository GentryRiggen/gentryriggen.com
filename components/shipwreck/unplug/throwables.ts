import {
  AmbientLight,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  LatheGeometry,
  Mesh,
  PerspectiveCamera,
  Scene,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  WebGLRenderTarget,
  type BufferGeometry,
  type Material,
  type WebGLRenderer,
} from "three";
import type { ThrownKind } from "@/lib/shipwreck/unplug/throwing";
import { Painter } from "../bath/paint";

/** Things to throw in: about 9 across, floating with the sea at y = 0. */

const ball = (w = 20, h = 14) => new SphereGeometry(1, w, h);
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const rod = (r: number, h: number, n = 14) => new CylinderGeometry(r, r, h, n);

function piano(): BufferGeometry {
  const p = new Painter();
  const outline = () => {
    const s = new Shape();
    s.moveTo(-4, 0);
    s.lineTo(4, 0);
    s.lineTo(4, 3.4);
    s.bezierCurveTo(3.6, 6, 1.4, 5.2, 0.7, 7.4);
    s.bezierCurveTo(0.2, 9.4, -3.6, 9.8, -4, 7.4);
    s.closePath();
    return s;
  };
  const slab = (depth: number) =>
    new ExtrudeGeometry(outline(), {
      depth,
      bevelEnabled: true,
      bevelSize: 0.12,
      bevelThickness: 0.12,
      bevelSegments: 2,
      curveSegments: 14,
    }).translate(0, -4.5, 0);
  p.add(slab(1.7), 0x14151a, [0, 1.7, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  // The gold inside, and the lid propped open.
  p.add(
    slab(0.1),
    0xc9932f,
    [0, 3.5, 0],
    [0.88, 0.88, 1],
    [-Math.PI / 2, 0, 0]
  );
  p.add(
    slab(0.16),
    0x1d1f26,
    [-1.9, 5.6, 0],
    [1, 1, 1],
    [-Math.PI / 2, 0.75, 0]
  );
  p.add(rod(0.1, 3.4, 8), 0xc9932f, [2.2, 5, 0]);
  p.add(box(7.4, 0.5, 1.7), 0x14151a, [0, 1.9, 5.2]);
  p.add(box(7, 0.35, 1.5), 0xfbf8ee, [0, 2.3, 5.2]);
  for (let i = 0; i < 13; i += 1)
    if (i % 7 !== 2 && i % 7 !== 6)
      p.add(box(0.28, 0.3, 0.85), 0x08080a, [-3.1 + i * 0.52, 2.55, 4.9]);
  for (const [x, z] of [
    [-3.2, 3.6],
    [3.2, 3.6],
    [-1.6, -3.4],
  ])
    p.add(rod(0.42, 3.2, 10), 0x14151a, [x, 0, z]);
  return p.geometry();
}

function toilet(): BufferGeometry {
  const p = new Painter();
  const W = 0xf6f8f8;
  p.add(
    new LatheGeometry(
      [
        [0, -2.6],
        [2.1, -2.6],
        [1.8, -1.4],
        [1.7, -0.4],
        [3.1, 1.4],
        [3.5, 2.4],
        [2.7, 2.5],
        [2, 1.2],
        [0, 0.6],
      ].map(([x, y]) => new Vector2(x, y)),
      30
    ),
    W,
    [0, 0.4, 1.3],
    [1, 1, 1.25]
  );
  p.add(
    new CylinderGeometry(2.4, 2.4, 0.1, 26),
    0x5fc6dc,
    [0, 1.9, 1.3],
    [1, 1, 1.25]
  );
  p.add(
    new TorusGeometry(2.95, 0.5, 10, 32),
    0xe4eaec,
    [0, 3.05, 1.3],
    [1, 1.25, 0.6],
    [Math.PI / 2, 0, 0]
  );
  p.add(ball(26, 16), 0xe4eaec, [0, 6.1, -2], [3.4, 3.7, 0.35], [-0.15, 0, 0]);
  p.add(box(6.6, 5.2, 2.2), W, [0, 5, -3.7]);
  p.add(box(7, 0.6, 2.6), W, [0, 7.8, -3.7]);
  p.add(rod(0.28, 1.6, 8), 0xc4ced4, [-2.7, 6.6, -2.4], [1, 1, 1], [0, 0, 1.3]);
  p.add(
    rod(0.95, 1.8, 18),
    0xffffff,
    [4.2, 4.3, -2.6],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  return p.geometry();
}

function dino(): BufferGeometry {
  const p = new Painter();
  const G = 0x4f9d3a;
  const B = 0xc9dc8a;
  p.add(ball(26, 18), G, [0, 3, -0.4], [2.5, 2.9, 3.1], [0.5, 0, 0]);
  p.add(ball(22, 14), B, [0, 2.7, 0.7], [1.9, 2.3, 2.4], [0.5, 0, 0]);
  p.add(ball(20, 14), G, [0, 6.1, 1.6], [1.4, 2.2, 1.4], [0.35, 0, 0]);
  p.add(ball(24, 16), G, [0, 8.2, 2.9], [1.75, 1.45, 2.5]);
  p.add(ball(20, 12), G, [0, 6.85, 3.2], [1.4, 0.5, 2.1], [0.28, 0, 0]);
  p.add(
    ball(16, 10),
    0xc33b46,
    [0, 7.25, 3.4],
    [1.15, 0.32, 1.7],
    [0.18, 0, 0]
  );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i += 1)
      p.add(
        new ConeGeometry(0.17, 0.62, 6),
        0xffffff,
        [s * (1.25 - i * 0.11), 7.45, 3 + i * 0.4],
        [1, 1, 1],
        [Math.PI, 0, 0]
      );
    p.add(ball(14, 10), 0xffe04a, [s * 1.15, 9.1, 2.7], [0.58, 0.58, 0.58]);
    p.add(ball(10, 8), 0x101010, [s * 1.42, 9.15, 3.05], [0.28, 0.36, 0.28]);
    // Those arms.
    p.add(
      rod(0.28, 1.5, 8),
      G,
      [s * 1.6, 5, 2.7],
      [1, 1, 1],
      [1.2, 0, s * 0.3]
    );
    p.add(ball(18, 12), G, [s * 2, 1.4, -0.3], [1.15, 2.1, 1.7]);
    p.add(ball(16, 10), G, [s * 2.1, -0.6, 0.7], [0.95, 0.6, 1.7]);
  }
  for (let i = 0; i < 9; i += 1) {
    const u = i / 8;
    p.add(
      ball(16, 10),
      G,
      [Math.sin(u * 2.4) * 0.9, 2.5 - u * 1.1, -2.6 - u * 5],
      [1.75 * (1 - u * 0.85), 1.6 * (1 - u * 0.85), 1.4]
    );
    p.add(
      new ConeGeometry(0.5 * (1 - u * 0.5), 1.3 * (1 - u * 0.5), 4),
      0xf08a24,
      [Math.sin(u * 2.4) * 0.9, 5.9 - u * 4.1, -1.2 - u * 5.4],
      [0.5, 1, 1],
      [-0.6, 0, 0]
    );
  }
  return p.geometry();
}

function cow(): BufferGeometry {
  const p = new Painter();
  p.add(
    new TorusGeometry(3.7, 1.75, 18, 40),
    0xfaf9f5,
    [0, 0.9, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  for (let i = 0; i < 7; i += 1) {
    const a = i * 0.93 + 0.4;
    p.add(
      ball(14, 10),
      0x17181b,
      [Math.cos(a) * 3.75, 1.95, Math.sin(a) * 3.75],
      [1.15 + 0.3 * Math.sin(i * 5), 0.78, 0.95]
    );
  }
  p.add(ball(24, 16), 0xfaf9f5, [0, 4.7, 4], [1.9, 2, 1.7]);
  p.add(ball(14, 10), 0xfaf9f5, [0, 2.9, 3.9], [1.4, 1.6, 1.2]);
  p.add(ball(20, 14), 0x17181b, [1, 5.5, 4.1], [1.15, 1.25, 1.4]);
  p.add(ball(20, 14), 0xf3a3b1, [0, 3.95, 5.4], [1.55, 1.05, 0.95]);
  for (const s of [-1, 1]) {
    p.add(ball(12, 8), 0xffffff, [s * 0.8, 5.35, 5.35], [0.5, 0.6, 0.35]);
    p.add(ball(10, 8), 0x08080a, [s * 0.78, 5.3, 5.65], [0.25, 0.34, 0.2]);
    p.add(ball(8, 6), 0x8c3d4d, [s * 0.55, 4.1, 6.3], [0.2, 0.28, 0.12]);
    p.add(
      ball(12, 8),
      0xfaf9f5,
      [s * 2.4, 5.7, 3.8],
      [1, 0.45, 0.6],
      [0, 0, s * -0.35]
    );
    p.add(
      new ConeGeometry(0.34, 1.3, 10),
      0xe8d49a,
      [s * 1.1, 6.9, 3.8],
      [1, 1, 1],
      [0, 0, s * -0.4]
    );
  }
  return p.geometry();
}

function pizza(): BufferGeometry {
  const p = new Painter();
  const T = 5.55;
  p.add(new CylinderGeometry(5, 4.8, 0.5, 40, 1, false, 0, T), 0xd99a4a);
  p.add(
    new CylinderGeometry(4.6, 4.6, 0.2, 40, 1, false, 0, T),
    0xb92f1a,
    [0, 0.3, 0]
  );
  p.add(
    new CylinderGeometry(4.35, 4.35, 0.2, 40, 1, false, 0, T),
    0xffc94a,
    [0, 0.42, 0]
  );
  // The crust goes round as far as the slice somebody had.
  p.add(
    new TorusGeometry(4.75, 0.55, 10, 44, T),
    0xc27c34,
    [0, 0.4, 0],
    [1, 1, 1],
    [-Math.PI / 2, 0, -Math.PI / 2]
  );
  for (let i = 0; i < 13; i += 1) {
    const r = i < 4 ? 1.5 : 3.3;
    const a = i < 4 ? 0.7 + i * 1.25 : 0.4 + (i - 4) * 0.58;
    p.add(rod(0.66, 0.16, 16), 0xc9301f, [
      Math.sin(a) * r,
      0.6,
      Math.cos(a) * r,
    ]);
    p.add(
      ball(8, 6),
      0x3d8a34,
      [Math.sin(a + 0.3) * (r - 0.9), 0.55, Math.cos(a + 0.3) * (r - 0.9)],
      [0.4, 0.13, 0.22],
      [0, i, 0]
    );
  }
  return p.geometry();
}

function sofa(): BufferGeometry {
  const p = new Painter();
  const R = 0xc72f45;
  const L = 0xdf4a5e;
  p.add(box(10, 1.8, 4.6), R, [0, 0.6, 0]);
  p.add(box(10, 3.6, 1.3), R, [0, 3, -2], [1, 1, 1], [-0.12, 0, 0]);
  p.add(rod(0.85, 10, 18), R, [0, 4.7, -2.2], [1, 1, 1], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) {
    p.add(box(1.4, 2.4, 4.8), R, [s * 5.1, 1.7, 0]);
    p.add(
      rod(0.9, 4.9, 18),
      R,
      [s * 5.1, 2.9, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
    p.add(ball(20, 12), L, [s * 2.2, 1.85, 0.5], [2.2, 0.75, 2]);
    p.add(
      ball(20, 12),
      L,
      [s * 2.2, 3.5, -1.2],
      [2.1, 1.5, 0.75],
      [-0.12, 0, 0]
    );
    for (const z of [-1.8, 1.8])
      p.add(rod(0.28, 1.3, 8), 0x5b3a20, [s * 4.4, -0.9, z]);
  }
  p.add(
    ball(16, 10),
    0x2fb3c4,
    [-3.4, 3.1, 0.2],
    [1.25, 1.2, 0.5],
    [-0.4, 0.4, 0.5]
  );
  return p.geometry();
}

function beachBall(): BufferGeometry {
  const p = new Painter();
  const C = [0xe8352c, 0xffffff, 0x2a6fdb, 0xffffff, 0xffc21a, 0xffffff];
  C.forEach((c, i) =>
    p.add(
      new SphereGeometry(3.7, 9, 22, (i / 6) * Math.PI * 2, Math.PI / 3),
      c,
      [0, 2.6, 0],
      [1, 1, 1],
      [0.95, 0, -0.35]
    )
  );
  return p.geometry();
}

export const thrownGeometry: Readonly<
  Record<Exclude<ThrownKind, "duck">, () => BufferGeometry>
> = { piano, toilet, dino, cow, pizza, sofa, ball: beachBall };

/** A picture of each for its button, drawn by the game's own renderer. */
export function pictureOf(
  gl: WebGLRenderer,
  geometry: BufferGeometry,
  material: Material
): string {
  const N = 144;
  const target = new WebGLRenderTarget(N, N, { samples: 4 });
  const scene = new Scene();
  const mesh = new Mesh(geometry, material);
  scene.add(mesh);
  const sun = new DirectionalLight(0xffffff, 3.2);
  sun.position.set(3, 5, 6);
  scene.add(sun, new AmbientLight(0xffffff, 1.6));
  geometry.computeBoundingSphere();
  const { center, radius } = geometry.boundingSphere!;
  const cam = new PerspectiveCamera(30, 1, 0.1, 200);
  cam.position
    .set(0.55, 0.5, 0.85)
    .normalize()
    .multiplyScalar(radius * 3.7)
    .add(center);
  cam.lookAt(center);
  const was = gl.getRenderTarget();
  const clear = gl.getClearAlpha();
  const color = gl.getClearColor(new Color());
  gl.setRenderTarget(target);
  gl.setClearColor(0x000000, 0);
  gl.clear();
  gl.render(scene, cam);
  const px = new Uint8Array(N * N * 4);
  gl.readRenderTargetPixels(target, 0, 0, N, N, px);
  gl.setRenderTarget(was);
  gl.setClearColor(color, clear);
  target.dispose();
  sun.dispose();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  const g = canvas.getContext("2d");
  if (!g) return "";
  const image = g.createImageData(N, N);
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const from = ((N - 1 - y) * N + x) * 4;
      const to = (y * N + x) * 4;
      const a = px[from + 3] / 255;
      for (let k = 0; k < 3; k += 1)
        // Light as the renderer adds it, to colours as a screen shows them.
        image.data[to + k] =
          a > 0
            ? 255 * Math.pow(Math.min(1, px[from + k] / 255 / a), 1 / 2.2)
            : 0;
      image.data[to + 3] = px[from + 3];
    }
  g.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}
