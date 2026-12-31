import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  RepeatWrapping,
  Vector3,
  type CanvasTexture,
} from "three";
import { dice, TURN } from "@/lib/tides-out/math";
import { ball } from "../../models/kit";
import type { Stock } from "../../stock";
import { painted, weld } from "../gear";

/** The seats, and everybody in them. Hundreds of them, one draw for each
 *  sort, and the wave is done where they are drawn. */

/** One place along the front of a stand: where, and which way is up it. */
interface Spot {
  x: number;
  z: number;
  ox: number;
  oz: number;
  /** How far along. */
  at: number;
}
export type Row = readonly Spot[];

export const roundAbout = (
  x: number,
  z: number,
  r: number,
  from = 0,
  to = TURN
): Row => {
  const n = Math.ceil(((to - from) * r) / 14);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return { x: x + c * r, z: z + s * r, ox: c, oz: s, at: (a - from) * r };
  });
};
/** Facing +z if `out` is -1: the seats go up the other way. */
export const alongX = (x0: number, x1: number, z: number, out: number): Row => {
  const n = Math.max(1, Math.round((x1 - x0) / 20));
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / n;
    return { x, z, ox: 0, oz: out, at: x - x0 };
  });
};

export type Line = readonly (readonly [out: number, up: number, hue: number])[];
/** `line` taken along `row`: each piece in its own colour, flat. */
export function sweep(row: Row, line: Line, isBothSides = false) {
  const p: number[] = [];
  const c: number[] = [];
  const hue = new Color();
  const at = (s: Spot, k: number) => [
    s.x + s.ox * line[k][0],
    line[k][1],
    s.z + s.oz * line[k][0],
  ];
  // Which way round it is told by the seats: up and in is out.
  const [a, b] = [row[0], row[1]];
  const isFlip = (b.x - a.x) * a.oz - (b.z - a.z) * a.ox > 0;
  for (let k = 0; k + 1 < line.length; k += 1) {
    if (line[k][2] < 0) continue;
    hue.set(line[k][2]);
    for (let i = 0; i + 1 < row.length; i += 1) {
      const q = [
        at(row[i], k),
        at(row[i + 1], k),
        at(row[i + 1], k + 1),
        at(row[i], k + 1),
      ];
      const ways = isBothSides ? [false, true] : [false];
      for (const w of ways)
        for (const j of isFlip !== w
          ? [0, 2, 1, 0, 3, 2]
          : [0, 1, 2, 0, 2, 3]) {
          p.push(...q[j]);
          c.push(hue.r, hue.g, hue.b);
        }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  g.computeVertexNormals();
  return g;
}

/** The end of a stand, cut straight through: down to the grass. */
function end(s: Spot, line: Line, hue: number): BufferGeometry {
  const p: number[] = [];
  const c: number[] = [];
  const paint = new Color(hue);
  const at = (k: number, isFoot: boolean) => [
    s.x + s.ox * line[k][0],
    isFoot ? -2 : line[k][1],
    s.z + s.oz * line[k][0],
  ];
  for (let k = 0; k + 1 < line.length; k += 1) {
    if (line[k + 1][0] - line[k][0] < 0.01) continue;
    const q = [at(k, true), at(k + 1, true), at(k + 1, false), at(k, false)];
    for (const j of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) {
      p.push(...q[j]);
      c.push(paint.r, paint.g, paint.b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  g.computeVertexNormals();
  return g;
}

export const [DEEP, TALL] = [8.4, 5.4];
export const WALL = 7;
/** The steps of a stand with this many rows. */
const steps = (rows: number, seat: readonly number[]): Line => {
  const PALE = 0xd6dbe0;
  const out: [number, number, number][] = [[0, WALL, PALE]];
  for (let i = 0; i < rows; i += 1) {
    const [x, y] = [1.2 + i * DEEP, WALL + i * TALL];
    const hue = seat[i % seat.length];
    // Feet, the front of a seat, the seat, and the wall behind it.
    out.push([x, y, PALE], [x + DEEP * 0.62, y, hue]);
    out.push([x + DEEP * 0.62, y + 1.6, PALE], [x + DEEP, y + 1.6, hue]);
  }
  const [x, y] = [1.2 + rows * DEEP, WALL + rows * TALL];
  out.push([x, y, 0xf3ead6], [x, y + 9, 0x24405c]);
  out.push([x + 3, y + 9, 0x24405c], [x + 5, -2, 0]);
  return out;
};

const SIGNS: readonly (readonly [string, string, string])[] = [
  ["QUACK COLA", "#d3202c", "#fff3dc"],
  ["GNOME & SONS HATS", "#fff3dc", "#12343b"],
  ["THE DAILY POND", "#0b8f8a", "#fff3dc"],
  ["SIT DOWN PIES", "#ffc21e", "#5a1f0a"],
  ["BIG DAVE'S SMALL BOATS", "#24508c", "#fff3dc"],
  ["MUD", "#6b3d1c", "#ffe2a8"],
];
function hoardings(font: string): CanvasTexture {
  const [w, h] = [512, 72];
  const map = painted(w * SIGNS.length, h, (c) => {
    c.textAlign = "center";
    c.textBaseline = "middle";
    SIGNS.forEach(([say, back, ink], i) => {
      c.fillStyle = back;
      c.fillRect(i * w, 0, w, h);
      c.fillStyle = ink;
      c.fillRect(i * w, h - 7, w, 7);
      c.font = `46px ${font}`;
      c.fillText(say, (i + 0.5) * w, h / 2 - 1, w - 30);
    });
  });
  map.wrapS = RepeatWrapping;
  return map;
}
/** The boards along the front, facing whoever is playing. */
function boardsOf(row: Row, gangway = 0): BufferGeometry {
  const p: number[] = [];
  const u: number[] = [];
  const LONG = SIGNS.length * 46;
  const [a, b] = [row[0], row[1]];
  const isFlip = (b.x - a.x) * a.oz - (b.z - a.z) * a.ox > 0;
  for (let i = 0; i + 1 < row.length; i += 1) {
    const off = gangway + 0.3;
    const at = (s: Spot, y: number) => [s.x - s.ox * off, y, s.z - s.oz * off];
    const high = gangway ? 4.4 : WALL - 0.4;
    const [e, g] = [row[i], row[i + 1]];
    const q = [at(e, 0), at(g, 0), at(g, high), at(e, high)];
    const way = isFlip ? -1 : 1;
    const t = [e.at, g.at, g.at, e.at].map((k) => (way * k) / LONG);
    for (const j of isFlip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      p.push(...q[j]);
      u.push(t[j], j > 1 ? 1 : 0);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(u), 2));
  g.computeVertexNormals();
  return g;
}

/** A shape in a few colours; `kit` is the bit that is each one's own. */
function fan(
  parts: readonly (readonly [
    g: BufferGeometry,
    hue: number | "kit",
    at: readonly [number, number, number],
    size: readonly [number, number, number],
    /** 1: a hand, that goes up. */
    lift?: number,
  ])[]
): BufferGeometry {
  return weld(
    parts.map(([g, hue, at, size, lift = 0]) => {
      const o = g.index ? g.toNonIndexed() : g;
      o.scale(...size).translate(...at);
      o.computeVertexNormals();
      const n = o.getAttribute("position").count;
      const c = new Float32Array(n * 3);
      const k = new Float32Array(n * 2);
      const h = new Color(hue === "kit" ? 0xffffff : hue);
      for (let i = 0; i < n; i += 1) {
        c.set([h.r, h.g, h.b], i * 3);
        k.set([hue === "kit" ? 1 : 0, lift], i * 2);
      }
      o.deleteAttribute("uv");
      o.setAttribute("color", new BufferAttribute(c, 3));
      o.setAttribute("kit", new BufferAttribute(k, 2));
      return o;
    })
  );
}
const cone = (n: number) => {
  const g = ball(n, 2);
  const at = g.getAttribute("position");
  for (let i = 0; i < at.count; i += 1) if (at.getY(i) < -0.5) at.setY(i, 0);
  return g;
};
/** About 3 high, looking along +x. */
const gnomeFan = () =>
  fan([
    [ball(6, 4), "kit", [0, 0.9, 0], [0.95, 1.1, 0.95]],
    [ball(6, 4), 0xe39b74, [0.12, 2.2, 0], [0.62, 0.62, 0.62]],
    [ball(5, 3), 0xf4efe2, [0.45, 1.85, 0], [0.42, 0.62, 0.55]],
    [cone(6), 0xc9201c, [-0.06, 2.5, 0], [0.74, 1.75, 0.74]],
    [ball(4, 3), 0xe39b74, [0.3, 1.5, -1.05], [0.26, 0.3, 0.26], 1],
    [ball(4, 3), 0xe39b74, [0.3, 1.5, 1.05], [0.26, 0.3, 0.26], 1],
  ]);
const duckFan = () =>
  fan([
    [ball(7, 4), 0xffc814, [-0.1, 0.8, 0], [1.25, 0.95, 1]],
    [ball(6, 5), 0xffc814, [0.35, 2.15, 0], [0.82, 0.8, 0.78]],
    [ball(5, 3), 0xf0590f, [1.15, 2.05, 0], [0.5, 0.2, 0.5]],
    [ball(4, 2), 0x14100e, [0.92, 2.42, 0], [0.2, 0.17, 0.52]],
    // A scarf in somebody's colours.
    [ball(6, 2), "kit", [0.18, 1.48, 0], [0.86, 0.28, 0.84]],
    [ball(4, 3), 0xffb400, [0, 1.2, -1], [0.6, 0.24, 0.3], 1],
    [ball(4, 3), 0xffb400, [0, 1.2, 1], [0.6, 0.24, 0.3], 1],
  ]);
const KITS = [
  0xd3202c, 0xfff3dc, 0x0b8f8a, 0x24508c, 0xef4c8b, 0x7a4fd0, 0xf2571a,
].map((h) => new Color(h));

export interface StandPlan {
  row: Row;
  rows: number;
  seat?: readonly number[];
  /** How many sit between two of them that could have: 0, all of them. */
  gap?: number;
  size?: number;
  isBoarded?: boolean;
  /** The boards stand by themselves, this far in front. */
  gangway?: number;
}

/** All the stands of one place, and one wave for all of them. */
export class Stands {
  readonly root = new Group();
  private readonly bin: { dispose(): void }[] = [];
  private readonly u = {
    uT: { value: 0 },
    /** Where she is, and how wild they are. */
    uHer: { value: new Vector3() },
    uWild: { value: 0.2 },
  };

  constructor(
    stock: Stock,
    plans: readonly StandPlan[],
    font: string,
    /** Whether they go up in turn round the place, or along it. */
    isRound = true
  ) {
    const keep = <T extends { dispose(): void }>(x: T): T => {
      this.bin.push(x);
      return x;
    };
    const steelwork = new Mesh(
      keep(
        weld(
          plans.flatMap((p) => {
            const line = steps(p.rows, p.seat ?? [0x1f6f9c, 0x2a86b5]);
            return [
              sweep(p.row, line),
              end(p.row[0], line, 0xe9dcc0),
              end(p.row[p.row.length - 1], line, 0xe9dcc0),
            ];
          })
        )
      ),
      stock.dull
    );
    steelwork.receiveShadow = true;
    this.root.add(steelwork);
    const front = keep(
      weld(
        plans
          .filter((p) => p.isBoarded !== false)
          .map((p) => boardsOf(p.row, p.gangway))
      )
    );
    const signs = new Mesh(
      front,
      keep(
        new MeshStandardMaterial({ map: keep(hoardings(font)), roughness: 0.6 })
      )
    );
    signs.receiveShadow = true;
    // From behind they are only planks.
    const backs = new Mesh(
      front,
      keep(new MeshStandardMaterial({ color: 0x8a5a30, side: BackSide }))
    );
    this.root.add(signs, backs);

    const roll = dice(0.37);
    const seats: { m: Matrix4; phase: number; wave: number; kit: Color }[][] = [
      [],
      [],
    ];
    const [P, Q, S] = [new Vector3(), new Quaternion(), new Vector3()];
    const UP = new Vector3(0, 1, 0);
    for (const plan of plans) {
      const size = plan.size ?? 2.1;
      const { row } = plan;
      const all = row[row.length - 1].at;
      const step = size * 3;
      for (let i = 0; i < plan.rows; i += 1) {
        const n = Math.floor(all / step);
        for (let k = 0; k < n; k += 1) {
          if (roll() < (plan.gap ?? 0.12)) continue;
          const at = (k + 0.5 + (i % 2) * 0.4 + 0.2 * roll()) * step;
          const j = Math.min(
            row.length - 2,
            Math.max(0, Math.floor((at / all) * (row.length - 1)))
          );
          const [a, b] = [row[j], row[j + 1]];
          const u = Math.min(1, (at - a.at) / (b.at - a.at));
          const out = 1.2 + (i + 0.36) * DEEP;
          const mix = (p: number, q: number) => p + (q - p) * u;
          const [ox, oz] = [mix(a.ox, b.ox), mix(a.oz, b.oz)];
          const x = mix(a.x, b.x) + ox * out;
          const z = mix(a.z, b.z) + oz * out;
          const face = Math.atan2(-oz, -ox) + (roll() - 0.5) * 0.4;
          const own = size * (0.86 + 0.28 * roll());
          seats[roll() < 0.42 ? 1 : 0].push({
            m: new Matrix4().compose(
              P.set(x, WALL + i * TALL, z),
              Q.setFromAxisAngle(UP, -face),
              S.setScalar(own)
            ),
            phase: roll(),
            wave: isRound ? Math.atan2(z, x) : x / 60,
            kit: KITS[Math.floor(roll() * KITS.length)],
          });
        }
      }
    }
    const stuff = keep(
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
    );
    stuff.customProgramCacheKey = () => "match-fans";
    stuff.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
attribute vec2 kit;
attribute vec2 who;
attribute vec3 own;
uniform float uT;
uniform vec3 uHer;
uniform float uWild;`
        )
        .replace(
          "#include <color_vertex>",
          "#include <color_vertex>\nvColor.rgb *= mix(vec3(1.0), own, kit.x);"
        )
        .replace(
          "#include <begin_vertex>",
          /* glsl */ `#include <begin_vertex>
{
  vec3 seat = instanceMatrix[3].xyz;
  // Up as she goes by; and one going round, all by itself.
  float near = exp(-pow(distance(seat.xz, uHer.xz) / 62.0, 2.0) * 1.2) * uHer.y;
  float lap = pow(0.5 + 0.5 * cos(who.y - uT * 0.9), 14.0);
  float up = clamp(max(max(near, lap * 0.9), uWild * uWild), 0.0, 1.0);
  float beat = abs(sin(uT * (5.0 + 3.0 * who.x) + who.x * 40.0));
  float hop = up * (0.35 + 0.65 * beat);
  transformed.y += hop * 1.1 + kit.y * up * 1.7;
  transformed.y *= 1.0 + 0.05 * sin(uT * 2.0 + who.x * 30.0);
  float lean = (0.1 + 0.18 * up) * sin(uT * (1.4 + who.x) + who.x * 20.0);
  transformed.z += lean * transformed.y * 0.6;
}`
        );
    };
    [gnomeFan, duckFan].forEach((make, k) => {
      const list = seats[k];
      const g = keep(make());
      const who = new Float32Array(list.length * 2);
      const own = new Float32Array(list.length * 3);
      const mesh = new InstancedMesh(g, stuff, list.length);
      list.forEach((o, i) => {
        mesh.setMatrixAt(i, o.m);
        who.set([o.phase, o.wave], i * 2);
        own.set([o.kit.r, o.kit.g, o.kit.b], i * 3);
      });
      g.setAttribute("who", new InstancedBufferAttribute(who, 2));
      g.setAttribute("own", new InstancedBufferAttribute(own, 3));
      mesh.computeBoundingSphere();
      this.root.add(keep(mesh));
    });
  }

  update(t: number, x: number, z: number, cheer: number, near = 1): void {
    this.u.uT.value = t;
    this.u.uHer.value.set(x, near, z);
    this.u.uWild.value += (cheer - this.u.uWild.value) * 0.08;
  }
  dispose(): void {
    for (const x of this.bin) x.dispose();
  }
}
