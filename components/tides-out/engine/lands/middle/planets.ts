import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type CanvasTexture,
} from "three";
import {
  flagsIn,
  flagsToGo,
  isLandDone,
  landAt,
  type LandId,
  type Way,
} from "@/lib/tides-out/lands";
import { PLANET_R } from "@/lib/tides-out/lands/middle";
import { TURN } from "@/lib/tides-out/math";
import type { LandsGot } from "@/lib/tides-out/progress";
import {
  ball,
  crisp,
  dice,
  drum,
  hoop,
  lathe,
  rock,
  CHROME,
  type At,
  type Sculpt,
} from "../../models/kit";
import type { Stock } from "../../stock";
import { fun, slab, soft, starShape } from "../../toys/bits";
import { painted } from "../gear";
import { moonSkin } from "../moonBits";

/** Seven little worlds, each a ball (or not) with what is on it on top. */
const R = 10;
const K = PLANET_R / R;

type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;
/** `k`: how big a picture; a small one far off needs no more. */
const skin =
  (draw: Paint) =>
  (k = 1) =>
    painted(1024 * k, 512 * k, (c) => {
      c.scale(k, k);
      draw(c, 1024, 512);
    });
const fill = (c: CanvasRenderingContext2D, hue: string) => {
  c.fillStyle = hue;
  c.fillRect(0, 0, 1024, 512);
};
/** Blots, wider towards the poles, as the map squeezes them. */
const blots = (
  c: CanvasRenderingContext2D,
  seed: number,
  n: number,
  size: number,
  hue: string
) => {
  const roll = dice(seed);
  c.fillStyle = hue;
  for (let i = 0; i < n; i += 1) {
    const x = roll() * 1024;
    const y = 60 + roll() * 392;
    const r = size * (0.4 + roll());
    const wide = 1 / Math.max(0.25, Math.sin((y / 512) * Math.PI));
    for (const at of [x - 1024, x, x + 1024])
      for (let k = 0; k < 5; k += 1) {
        const a = k * 1.3 + i;
        c.beginPath();
        c.ellipse(
          at + Math.cos(a) * r * 0.7 * wide,
          y + Math.sin(a) * r * 0.5,
          r * wide * 0.8,
          r * 0.62,
          0,
          0,
          TURN
        );
        c.fill();
      }
  }
};

const SKINS: Readonly<Record<Way, (k?: number) => CanvasTexture>> = {
  middle: skin(() => {}),
  sea: skin((c) => {
    fill(c, "#e9b978");
    for (let y = 0; y < 512; y += 22) {
      c.strokeStyle = y % 44 ? "#d9a05c" : "#f6d49a";
      c.lineWidth = 7;
      c.beginPath();
      for (let x = 0; x <= 1024; x += 16)
        c.lineTo(x, y + 9 * Math.sin((x / 1024) * TURN * 5 + y));
      c.stroke();
    }
    blots(c, 4, 12, 46, "#10a5a0");
    blots(c, 4, 12, 38, "#36d6c8");
  }),
  moon: moonSkin,
  match: skin((c) => {
    for (let i = 0; i < 16; i += 1) {
      c.fillStyle = i % 2 ? "#2f9a3d" : "#4cc152";
      c.fillRect(i * 64, 0, 64, 512);
    }
    c.strokeStyle = "#fffdf0";
    c.lineWidth = 9;
    for (const x of [256, 768]) {
      c.strokeRect(x - 170, 130, 340, 252);
      c.beginPath();
      c.moveTo(x, 130);
      c.lineTo(x, 382);
      c.stroke();
      c.beginPath();
      c.ellipse(x, 256, 58, 58, 0, 0, TURN);
      c.stroke();
    }
  }),
  kitchen: skin((c) => {
    fill(c, "#fff4e2");
    for (let i = 0; i < 24; i += 1)
      for (let j = 0; j < 12; j += 1) {
        const n = (i % 2) + (j % 2);
        if (!n) continue;
        c.fillStyle = n === 2 ? "#d3202a" : "#ee7f7c";
        c.fillRect((i * 1024) / 24, (j * 512) / 12, 43, 43);
      }
  }),
  fair: skin((c) => {
    fill(c, "#3a1f63");
    for (let i = 0; i < 16; i += 2) {
      c.fillStyle = "#5b2f8e";
      c.fillRect(i * 64, 0, 64, 512);
    }
    const hues = ["#ffd23a", "#ff5fa2", "#4fe0d2", "#fff3dc", "#ff8a3a"];
    for (let j = 1; j < 9; j += 1)
      for (let i = 0; i < 32; i += 1) {
        c.fillStyle = hues[(i + j) % hues.length];
        c.beginPath();
        c.arc(i * 32 + (j % 2) * 16, j * 57, 7, 0, TURN);
        c.fill();
      }
  }),
  goat: skin((c) => {
    fill(c, "#f6fbff");
    blots(c, 9, 16, 44, "#cfe2f4");
    blots(c, 21, 9, 26, "#7f95ad");
    blots(c, 33, 7, 18, "#2e6b52");
  }),
  arcade: skin((c) => {
    fill(c, "#0a0c22");
    const roll = dice(5);
    for (let i = 0; i < 16; i += 1)
      for (let j = 0; j < 16; j += 1) {
        const k = roll();
        c.fillStyle =
          k < 0.08
            ? "#ff3fa4"
            : k < 0.16
              ? "#21e6ff"
              : k < 0.2
                ? "#ffe14a"
                : "";
        if (k < 0.2) c.fillRect(i * 64 + 8, j * 32 + 4, 48, 24);
      }
    c.strokeStyle = "#5b4bff";
    c.lineWidth = 5;
    for (let i = 0; i <= 16; i += 1) {
      c.strokeRect(i * 64, -5, 0, 522);
      c.strokeRect(-5, i * 32, 1034, 0);
    }
  }),
};
/** Those that light themselves: how much. */
const LIT: Partial<Readonly<Record<Way, number>>> = { fair: 0.85, arcade: 1.2 };

/** On its skin, standing up from it: `lon` round, `lat` from the top. */
const on = (
  s: Sculpt,
  lon: number,
  lat: number,
  build: () => void,
  size = 1
) => {
  const at: At = [
    Math.cos(lon) * Math.sin(lat) * R,
    Math.cos(lat) * R,
    Math.sin(lon) * Math.sin(lat) * R,
  ];
  // Leaning out from the middle: over towards `lon`.
  s.within([0, 0, 0], [0, -lon, 0], () =>
    s.within(
      [Math.sin(lat) * R, Math.cos(lat) * R, 0],
      [0, 0, -lat],
      build,
      size
    )
  );
  return at;
};
const cone = (r: number, h: number, n = 8) => crisp(drum(r, 0.05, h, n));

/** What stands on each, about its middle; it faces +x, to the island. */
const TOPS: Readonly<Record<Way, ReturnType<typeof fun> | null>> = {
  middle: null,
  sea: fun(
    (s, glow) => {
      // The plug hole, on the side that is looked at.
      on(s, 0, 0.95, () => {
        s.add(hoop(3.1, 0.5, 30, 8).rotateX(Math.PI / 2), CHROME, [0, 0, 0]);
        s.add(crisp(drum(2.9, 2.9, 0.3, 30)), 0x07262e, [0, 0, 0]);
      });
      on(s, 2, 0.5, () =>
        s.add(rock(3, 3), 0xc96f4a, [0, 0.4, 0], [1.3, 1.7, 1.2])
      );
      on(s, 1.1, 1.15, () => {
        s.add(slab(starShape(1.5, 0.45), 0.5), 0xf2571a, [0, 0.2, 0], 1, [
          0,
          0,
          Math.PI / 2,
        ]);
      });
      on(s, -0.9, 0.42, () => {
        s.add(drum(0.18, 0.24, 3.2, 8), 0x8a5a2e, [0, 1.6, 0]);
        for (let i = 0; i < 6; i += 1)
          s.add(
            ball(8, 5),
            0x2f9a5a,
            [0, 3.2, 0],
            [1.7, 0.16, 0.4],
            [0, i * 1.05, -0.5]
          );
      });
      on(s, -1.3, 1.25, () => s.add(rock(8, 3), 0xd98a5a, [0, 0, 0], 1.2));
      void glow;
    },
    { cell: 0.5 },
    true
  ),
  moon: fun(
    (s) => {
      on(s, 0.25, 0.32, () => {
        s.add(drum(0.12, 0.12, 4.4, 8), CHROME, [0, 2.2, 0]);
        s.add(soft(0.14, 1.7, 2.9, 0.06), 0xf2571a, [0, 3.4, 1.45]);
      });
      on(s, -0.7, 0.62, () => {
        s.add(crisp(drum(2.1, 2.1, 1.1, 24)), 0xffc52e, [0, 0.4, 0]);
        for (const [x, z] of [
          [0.7, 0.4],
          [-0.6, 0.8],
          [-0.2, -0.9],
        ])
          s.add(crisp(drum(0.38, 0.38, 0.06, 10)), 0xd98c12, [x, 0.97, z]);
      });
    },
    { cell: 0.5 },
    true
  ),
  match: fun(
    (s, glow) => {
      // A stadium for a hat.
      s.add(
        crisp(
          lathe(
            [
              [4.4, 9.1],
              [5.1, 9.5],
              [6.8, 11.6],
              [7.1, 11.4],
              [6.9, 7.2],
            ],
            32,
            0.5
          )
        ),
        (c, x, y, z) =>
          c.set(
            Math.floor((Math.atan2(z, x) / TURN) * 16 + 16) % 2
              ? 0xf2571a
              : 0xfff3dc
          )
      );
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * TURN + 0.78;
        const at: At = [Math.cos(a) * 7, 12.4, Math.sin(a) * 7];
        s.strut([at[0], 8, at[2]], at, 0.25, 0.25, 0xdfe6ea);
        glow.add(soft(0.6, 0.9, 1.5, 0.1), 0xfff6cf, at, 1, [0, -a, 0]);
      }
      on(s, 0, 1.05, () => {
        for (const z of [-1.7, 1.7])
          s.add(drum(0.13, 0.13, 2.2, 8), 0xffffff, [0, 1.1, z]);
        s.strut([0, 2.2, -1.7], [0, 2.2, 1.7], 0.26, 0.26, 0xffffff);
        s.add(ball(12, 8), 0xffffff, [1.7, 0.6, 0.4], 0.62);
      });
    },
    { cell: 0.5 },
    true
  ),
  kitchen: fun(
    (s, glow) => {
      on(s, 0, 0.1, () => {
        s.add(soft(5.4, 3.6, 3, 0.8), CHROME, [0, 1.9, 0]);
        s.add(soft(4.2, 0.2, 0.55, 0.05), 0x1a1210, [0, 3.66, 0.6]);
        s.add(soft(4.2, 0.2, 0.55, 0.05), 0x1a1210, [0, 3.66, -0.6]);
        s.add(soft(3.1, 2.8, 0.42, 0.3), 0xe0a052, [0, 4.4, 0.6], 1);
        s.add(soft(3.1, 2.8, 0.42, 0.3), 0xd08c40, [0, 3.6, -0.6], 1);
        s.add(soft(0.3, 0.5, 1, 0.1), 0xf2571a, [2.9, 2.5, 0]);
      });
      on(s, 0.9, 1.05, () => {
        s.add(ball(18, 8), 0xffffff, [0, 0, 0], [2.4, 0.4, 2]);
        s.add(ball(14, 8), 0xffb51e, [0.2, 0.3, 0], [1, 0.6, 1]);
      });
      on(s, -0.95, 0.95, () => {
        s.add(drum(0.22, 0.3, 4, 8), CHROME, [0, 1.9, 0]);
        for (const z of [-0.6, -0.2, 0.2, 0.6])
          s.add(soft(0.2, 1.7, 0.18, 0.06), CHROME, [0, 5, z]);
        s.add(soft(0.24, 0.7, 1.5, 0.1), CHROME, [0, 4.1, 0]);
      });
      void glow;
    },
    { cell: 0.5 },
    true
  ),
  fair: fun(
    (s, glow) => {
      const hues = [0xffd23a, 0xff5fa2, 0x4fe0d2, 0xff8a3a];
      // The big wheel, seen face on.
      s.within([0, 15, 0], [0, 0, 0], () => {
        s.add(hoop(5, 0.2, 32, 6).rotateY(Math.PI / 2), 0xfff3dc);
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * TURN;
          const [y, z] = [Math.cos(a) * 5, Math.sin(a) * 5];
          s.strut([0, 0, 0], [0, y, z], 0.16, 0.16, 0xe9dcff);
          s.add(soft(1.1, 1, 1.1, 0.25), hues[i % 4], [0, y - 0.5, z]);
          glow.add(ball(8, 6), hues[(i + 1) % 4], [0.4, y, z], 0.3);
        }
        for (const z of [-2.6, 2.6])
          s.strut([0, -6, z], [0, 0, 0], 0.4, 0.4, 0xef4c8b);
      });
      on(s, 0.9, 0.85, () => {
        s.add(crisp(drum(2, 2, 1.7, 14)), 0xfff3dc, [0, 0.8, 0]);
        s.add(cone(2.5, 2.2, 14), 0xef4c8b, [0, 2.7, 0]);
        glow.add(ball(8, 6), 0xffd23a, [0, 0, 0], 0.01);
      });
      on(s, -0.9, 0.95, () => {
        s.add(crisp(drum(1.4, 0.8, 4.4, 14)), 0xffd23a, [0, 2, 0]);
        s.add(cone(1.1, 1.4, 14), 0xd3202a, [0, 4.8, 0]);
      });
    },
    { cell: 0.5 },
    true
  ),
  goat: fun(
    (s) => {
      const peak = (lon: number, lat: number, r: number, h: number) =>
        on(s, lon, lat, () => {
          s.add(cone(r, h, 6), 0x6d7f95, [0, h / 2 - 0.4, 0]);
          s.add(cone(r * 0.56, h * 0.56, 6), 0xffffff, [0, h * 0.72, 0]);
        });
      peak(0, 0.05, 4.4, 8);
      peak(1.6, 0.5, 3, 5);
      peak(-1.5, 0.55, 3.2, 5.6);
      peak(3, 0.6, 3, 4.6);
      for (const [lon, lat] of [
        [0.5, 0.95],
        [0.1, 1.15],
        [-0.5, 1],
        [-0.9, 1.3],
        [0.95, 1.3],
      ] as const)
        on(s, lon, lat, () => {
          s.add(drum(0.2, 0.2, 1, 6), 0x5b3b22, [0, 0.4, 0]);
          s.add(cone(1, 1.7), 0x1f6b4d, [0, 1.6, 0]);
          s.add(cone(0.75, 1.4), 0x2a8560, [0, 2.5, 0]);
        });
      // And one goat, right on the point of it.
      s.within([0, 17.9, 0], [0, 0, 0], () => {
        s.add(soft(1.9, 1.1, 0.9, 0.35), 0xf4ead8, [0, 1.5, 0]);
        s.add(soft(0.8, 0.8, 0.6, 0.2), 0xf4ead8, [1.25, 2.3, 0]);
        for (const x of [-0.6, 0.6])
          for (const z of [-0.25, 0.25])
            s.add(soft(0.2, 1.1, 0.2, 0.05), 0x3a2c22, [x * 0.5, 0.5, z]);
        for (const z of [-0.2, 0.2])
          s.strut([1.1, 2.6, z], [0.5, 3.5, z * 2], 0.2, 0.2, 0x4a3a2c);
      });
    },
    { cell: 0.5 },
    true
  ),
  arcade: fun(
    (s, glow) => {
      // A cabinet on a cube.
      s.within([0, 8, 0], [0, 0, 0], () => {
        s.add(soft(3.6, 7, 4, 0.2), 0x2a1f6b, [-0.4, 3.5, 0]);
        s.add(soft(2.4, 0.9, 4.2, 0.2), 0xff3fa4, [0.6, 6.8, 0]);
        s.add(soft(2.2, 0.7, 4.1, 0.2), 0x21e6ff, [1.2, 2.6, 0]);
        glow.add(soft(0.2, 2.6, 3.2, 0.05), 0x21e6ff, [1.42, 4.7, 0]);
        glow.add(soft(0.1, 0.6, 0.6, 0.02), 0xffe14a, [1.56, 4.9, -0.6]);
        glow.add(soft(0.1, 0.6, 1.2, 0.02), 0xff3fa4, [1.56, 4.2, 0.5]);
        s.add(ball(10, 8), 0xffe14a, [1.6, 3.5, -0.9], 0.36);
        s.add(drum(0.1, 0.1, 0.8, 6), CHROME, [1.6, 3.1, -0.9]);
      });
      for (const [y, z, hue] of [
        [4, 5, 0xff3fa4],
        [-3, -5.4, 0x21e6ff],
        [-5, 3, 0xffe14a],
      ])
        glow.add(soft(1.4, 2, 2, 0.1), hue, [8, y, z]);
    },
    { cell: 0.5 },
    true
  ),
};

/** Red and white, with a bobble: for whoever is asleep. */
const nightcap = fun(
  (s) => {
    const at = (u: number): At => [
      -7.5 * u * u,
      1.2 + 9 * Math.sin(u * 2.2),
      1.5 * u,
    ];
    s.add(hoop(6.6, 1.3, 30, 9).rotateX(Math.PI / 2), 0xffffff, [0, 0.4, 0]);
    const N = 9;
    for (let i = 0; i < N; i += 1) {
      const a = at(i / N);
      const r = 6.6 * (1 - i / N) ** 0.8 + 0.4;
      s.add(
        ball(22, 10),
        i % 2 ? 0xffffff : 0x2f6fd6,
        a,
        [r, r * 0.62 + 0.7, r],
        [0, 0, 0.12 * i]
      );
    }
    s.add(ball(14, 10), 0xffffff, at(1.05), 1.9);
  },
  { cell: 0.6 },
  true
);

export class PlanetView {
  readonly root = new Group();
  private readonly own = new Group();
  private readonly cap: Mesh;
  private readonly crown: Mesh;
  private readonly bin: { dispose(): void }[] = [];
  private readonly m: MeshStandardMaterial;
  private readonly top: MeshStandardMaterial;
  private readonly bulbs: Mesh | null = null;
  isAwake = true;
  private readonly bob: number;

  constructor(
    readonly to: Way,
    stock: Stock,
    at: { x: number; y: number; z: number; a: number },
    private readonly i: number,
    /** Against how big it is in the middle of everywhere. */
    size = K
  ) {
    const isSmall = size < K;
    const map = SKINS[to](isSmall ? 0.25 : 1);
    const lit = LIT[to] ?? 0;
    this.m = new MeshStandardMaterial({
      map,
      roughness: 0.62,
      ...(lit && {
        emissive: 0xffffff,
        emissiveMap: map,
        emissiveIntensity: lit,
      }),
    });
    this.top = stock.satin.clone();
    this.bin.push(map, this.m, this.top);
    const keep = (g: BufferGeometry) => {
      this.bin.push(g);
      return g;
    };
    const body = new Mesh(
      keep(
        to === "arcade"
          ? new BoxGeometry(16, 16, 16)
          : new SphereGeometry(R, isSmall ? 24 : 48, isSmall ? 16 : 32)
      ),
      this.m
    );
    // The seam, and the best of the picture, where they belong.
    if (to !== "arcade") body.rotation.y = to === "match" ? Math.PI / 2 : 0.6;
    this.own.add(body);
    const top = TOPS[to];
    if (top) {
      const model = stock.get(`planet-${to}`, top);
      this.own.add(new Mesh(model.body, this.top));
      if (model.glow) {
        this.bulbs = new Mesh(model.glow, stock.glow);
        this.own.add(this.bulbs);
      }
    }
    this.cap = new Mesh(stock.get("planet-cap", nightcap).body, stock.satin);
    this.cap.position.y = to === "arcade" ? 8 : 7.6;
    this.crown = new Mesh(
      keep(new TorusGeometry(15.5, 0.55, 12, 80).rotateX(Math.PI / 2)),
      stock.gold
    );
    this.root.add(this.own, this.cap, this.crown);
    this.root.position.set(at.x, at.y, at.z);
    this.root.scale.setScalar(size);
    this.bob = isSmall ? 0.8 : 2.4;
    // It faces the island.
    this.root.rotation.y = -(at.a + Math.PI);
    this.crown.visible = false;
  }

  setLands(lands: LandsGot): void {
    const p = { lands };
    const land = this.to === "sea" ? null : (this.to as LandId);
    this.isAwake = !land || flagsToGo(p, land) === 0;
    this.crown.visible = !!land && isLandDone(p, land);
    this.cap.visible = !this.isAwake;
    const dim = this.isAwake ? 1 : 0.34;
    this.m.color.setRGB(dim, dim, dim * (this.isAwake ? 1 : 1.35));
    this.m.emissiveIntensity = (LIT[this.to] ?? 0) * (this.isAwake ? 1 : 0.12);
    this.top.color.copy(this.m.color);
    if (this.bulbs) this.bulbs.visible = this.isAwake;
  }
  update(t: number, y: number): void {
    const k = t * 0.5 + this.i * 1.7;
    this.root.position.y = y + this.bob * Math.sin(k);
    this.own.rotation.y = this.isAwake ? 0.42 * Math.sin(k * 0.62) : 0;
    this.own.rotation.z = this.isAwake ? 0.05 * Math.sin(k) : 0.1;
    // Breathing in, and out.
    const puff = this.isAwake ? 1 : 1 + 0.035 * Math.sin(t * 1.5 + this.i);
    this.own.scale.set(puff, puff, puff);
    this.cap.rotation.z = 0.1 + 0.05 * Math.sin(t * 1.5 + this.i);
    this.crown.rotation.set(0.35, 0, 0.12 + 0.1 * Math.sin(k));
  }
  dispose(): void {
    for (const x of this.bin) x.dispose();
  }
}

/** The words on its board. */
export function boardWords(to: Way, lands: LandsGot): [string, string] {
  if (to === "sea" || to === "middle") return ["The sea bed", "Home"];
  const p = { lands };
  const more = flagsToGo(p, to);
  const land = landAt(to)!;
  return [
    land.name,
    more > 0
      ? `Zzz... ${more} more ${more === 1 ? "flag" : "flags"}`
      : `${flagsIn(p, to)} of ${land.levels.length} flags`,
  ];
}
