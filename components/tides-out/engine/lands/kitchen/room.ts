import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import { lathe, plain, Sculpt, type At } from "../../models/kit";
import type { Backdrop } from "../types";

/** The rest of the kitchen, a long way off and very big: morning. */
export function room(): Backdrop {
  const s = new Sculpt();
  // Painted by hand, light and all: nothing here needs the sun's own.
  const box = (at: At, size: At, hex: number, turn: At = [0, 0, 0]) =>
    s.add(new BoxGeometry(...size), plain(hex), at, 1, turn);
  const [X0, X1, Z, LOW, TOP] = [-620, 1500, 560, -330, 560];
  const midX = (X0 + X1) / 2;
  const long = X1 - X0;
  // Tiles on the floor.
  for (let i = 0; i < 18; i += 1)
    for (let j = 0; j < 10; j += 1)
      box(
        [X0 + (i + 0.5) * (long / 18), LOW, -Z + (j + 0.5) * ((Z * 2) / 10)],
        [long / 18 - 4, 6, (Z * 2) / 10 - 4],
        (i + j) % 2 ? 0x9db7a8 : 0xe9dcc0
      );
  box([midX, LOW - 5, 0], [long, 6, Z * 2], 0x8a7a66);
  const wall = 0xffd07a;
  const lower = 0x7fb3a6;
  for (const z of [-Z, Z]) {
    box([midX, 200, z], [long, 720, 8], wall);
    box([midX, LOW + 150, z * 0.985], [long, 300, 8], lower);
    box([midX, LOW + 306, z * 0.975], [long, 16, 16], 0xfff1d6);
  }
  for (const x of [X0, X1]) {
    box([x, 200, 0], [8, 720, Z * 2], x > 0 ? 0xffd68a : 0xf6c673);
    box([x > 0 ? x - 8 : x + 8, LOW + 150, 0], [8, 300, Z * 2], lower);
  }
  box([midX, TOP, 0], [long, 8, Z * 2], 0xfff3dc);

  // Windows full of morning, with curtains.
  const windowAt = (x: number, z: number, isEnd: boolean) =>
    s.within([x, 210, z], [0, isEnd ? Math.PI / 2 : 0, 0], () => {
      const deep = z > 0 || (isEnd && x > 0) ? -10 : 10;
      box([0, 0, deep], [330, 270, 6], 0xfffbe6);
      box([0, -70, deep * 2.2], [330, 130, 6], 0xa8dcf0);
      box([-90, -118, deep * 3.4], [150, 60, 6], 0x86c46a);
      box([70, -126, deep * 4.6], [190, 46, 6], 0x6fb35c);
      for (const y of [-140, 0, 140])
        box([0, y, deep * 6], [350, 14, 10], 0xffffff);
      for (const u of [-172, 0, 172])
        box([u, 0, deep * 6], [14, 290, 10], 0xffffff);
      for (const u of [-1, 1])
        for (let k = 0; k < 4; k += 1)
          box(
            [u * (205 - k * 22), 0, deep * 8 + (k % 2) * 6],
            [22, 330, 14],
            k % 2 ? 0xd2453f : 0xe9685c
          );
      box([0, 172, deep * 9], [500, 26, 22], 0xb8332f);
    });
  windowAt(420, -Z, false);
  windowAt(-260, -Z, false);
  windowAt(1130, -Z, false);
  windowAt(X1 - 12, -40, true);
  windowAt(X0 + 12, 0, true);

  // Cupboards, a shelf of jars, and a fridge with a drawing on it.
  for (let i = 0; i < 9; i += 1) {
    const x = -480 + i * 215;
    box([x, 330, Z - 60], [205, 210, 120], 0x4f8f8b);
    box([x, 330, Z - 124], [180, 185, 8], 0x5fa7a1);
    box([x + 70, 270, Z - 132], [10, 34, 10], 0xf2c14e);
    box([x, -190, Z - 70], [205, 270, 140], 0x4f8f8b);
    box([x, -190, Z - 144], [180, 240, 8], 0x5fa7a1);
    box([x + 70, -110, Z - 152], [10, 34, 10], 0xf2c14e);
  }
  box([midX - 200, -44, Z - 80], [1700, 22, 170], 0xfff1d6);
  const jar = (x: number, r: number, h: number, hex: number) => {
    s.add(
      lathe(
        [
          [0, 0],
          [r, 0],
          [r * 1.05, h * 0.2],
          [r, h * 0.8],
          [r * 0.7, h],
          [0, h],
        ],
        14
      ),
      plain(hex),
      [x, -33, Z - 90]
    );
    s.add(
      lathe(
        [
          [r * 0.8, 0],
          [r * 0.8, h * 0.18],
          [0, h * 0.2],
        ],
        14
      ),
      plain(0xf3e6cc),
      [x, h - 34, Z - 90]
    );
  };
  [0xe2574c, 0xf2c14e, 0x7fb35c, 0xe58a3a, 0x9b6bb5, 0x5fa7d8].forEach((c, i) =>
    jar(-420 + i * 150 + (i % 2) * 30, 32 + (i % 3) * 7, 80 + (i % 3) * 26, c)
  );
  box([X1 - 90, 20, 380], [170, 700, 260], 0xdfeee9);
  box([X1 - 178, 170, 380], [8, 380, 244], 0xf2fbf8);
  box([X1 - 178, -170, 380], [8, 280, 244], 0xf2fbf8);
  box([X1 - 188, 120, 280], [12, 120, 14], 0x8b9aa5);
  box([X1 - 184, 210, 400], [4, 90, 70], 0xffffff);
  box([X1 - 187, 215, 400], [4, 34, 26], 0xd2453f);
  box([X1 - 187, 190, 400], [4, 20, 34], 0x2c66c0);
  // A lamp over the table.
  box([300, 500, 0], [5, 160, 5], 0x3a3c3e);
  s.add(
    lathe(
      [
        [16, 60],
        [40, 44],
        [92, 0],
        [86, 0],
        [0, 30],
      ],
      24
    ),
    plain(0xd2453f),
    [300, 372, 0]
  );
  const g = s.bare();
  // A soft fall of light over the flat paint: brighter to the windows.
  const at = g.getAttribute("position");
  const no = g.getAttribute("normal");
  const c = g.getAttribute("color");
  for (let i = 0; i < at.count; i += 1) {
    const y = (at.getY(i) - LOW) / (TOP - LOW);
    const k =
      0.76 + 0.22 * y + 0.12 * no.getY(i) - 0.1 * Math.abs(no.getX(i)) * 0.5;
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * 0.985, c.getZ(i) * k * 0.95);
  }
  const m = new MeshBasicMaterial({ vertexColors: true, fog: false });
  const root = new Group();
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  root.add(mesh);
  return {
    root,
    update() {},
    dispose() {
      g.dispose();
      m.dispose();
    },
  };
}
