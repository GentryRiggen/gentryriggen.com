import { BufferAttribute, BufferGeometry, Color } from "three";
import type { House } from "@/lib/tattletale/types";
import { dice } from "../../craft/detail";
import {
  ball,
  bare,
  block,
  brass,
  china,
  clay,
  cloth,
  Craft,
  curvy,
  felt,
  iron,
  knit,
  paint,
  paper,
  plate,
  ring,
  rod,
  sheet,
  tube,
  turned,
  wood,
  type Stuff,
} from "../../craft/mesh";
import { BACK, END, floorY, FRONT, STOREY, TALL } from "../../engine/layout";
import { bowAt, sheer, sternAt } from "./lines";
import { ownPicture } from "./pictures";
import { boatPrint, type BoatPrint } from "./prints";
import { foreRoom, type Paper, sideWall } from "../fourth";
import { holesIn } from "../stairs";

/**
 * The boat as a film set: decks, bulkheads, and round them a hull built the
 * old way, each plank lapped over the one below, in paint that has been put on
 * every spring for fifty years.
 */

export interface Bench {
  solid: Craft;
  soft: Craft;
  fores: Craft[];
}

const PI = Math.PI;
export const DEPTH = FRONT - BACK;
const MID = (FRONT + BACK) / 2;
const LIP = -0.44;
const DOOR = 2.02;
export const CREAM = "#f0e4c8";
export const VARNISH = "#8c4a26";
export const RED = "#b23c2c";
export const SEA_GREEN = "#2f6b66";
export const GILT = "#d8a94e";
export const IRON = "#2b3038";
const SAWN = "#f0b876";
const gloss: Stuff = { ...paint, rough: 0.28 };
const oiled: Stuff = { ...wood, rough: 0.34 };

interface Finish {
  deck: BoatPrint;
  per: number;
  tint: string;
  shine: number;
  wall: BoatPrint;
  /** How much of the wall one sheet covers. */
  size: number;
  /** Panels to this height, and their colour. */
  dado?: readonly [number, string];
  over: string;
}

const ROOMS: Record<string, Finish> = {
  bunks: {
    deck: "deck",
    per: 1.8,
    tint: "#c9a98a",
    shine: 0.5,
    wall: "bunks",
    size: 1.7,
    over: "#33496e",
  },
  washroom: {
    deck: "hexes",
    per: 1.1,
    tint: "#f2f4ec",
    shine: 0.3,
    wall: "washroom",
    size: 1.35,
    over: "#e6eee2",
  },
  galley: {
    deck: "checks",
    per: 1.5,
    tint: "#fff4e2",
    shine: 0.3,
    wall: "galley",
    size: 1.5,
    dado: [0.86, "#e9dcc0"],
    over: "#efe2c0",
  },
  stores: {
    deck: "deck",
    per: 2.1,
    tint: "#9c8068",
    shine: 0.72,
    wall: "stores",
    size: 1.7,
    over: "#6e5640",
  },
  captain: {
    deck: "deck",
    per: 1.7,
    tint: "#b98a66",
    shine: 0.42,
    wall: "captain",
    size: 1.5,
    dado: [0.98, "#7a3b22"],
    over: "#e6d3ae",
  },
  foyer: {
    deck: "checks",
    per: 1.5,
    tint: "#ffffff",
    shine: 0.26,
    wall: "foyer",
    size: 1.5,
    dado: [0.9, "#e9dcc0"],
    over: "#f0e4c8",
  },
  saloon: {
    deck: "deck",
    per: 1.7,
    tint: "#d0a078",
    shine: 0.36,
    wall: "saloon",
    size: 1.55,
    dado: [0.72, "#7f4427"],
    over: "#efe0bd",
  },
  sundeck: {
    deck: "deck",
    per: 1.7,
    tint: "#f4e4cc",
    shine: 0.6,
    wall: "deck",
    size: 1.7,
    over: "#f0e4c8",
  },
  wheelhouse: {
    deck: "deck",
    per: 1.7,
    tint: "#dcb58c",
    shine: 0.42,
    wall: "wheelhouse",
    size: 1.6,
    over: "#f0e0be",
  },
  chartroom: {
    deck: "deck",
    per: 1.7,
    tint: "#c79a78",
    shine: 0.42,
    wall: "chartroom",
    size: 2.05,
    dado: [0.8, "#6c3a24"],
    over: "#e6d3ae",
  },
};

/** What is left of a run once the holes are out of it. */
function left(
  x0: number,
  x1: number,
  holes: readonly [number, number][]
): [number, number][] {
  const out: [number, number][] = [];
  let x = x0;
  for (const [a, b] of holes) {
    if (b <= x0 || a >= x1) continue;
    if (a > x) out.push([x, a]);
    x = Math.max(x, b);
  }
  if (x < x1) out.push([x, x1]);
  return out;
}

const PLY = ["#f2cc94", "#d6a368", "#ecc288", "#cf9758", "#f2cc94"];

function decks(b: Bench, house: House): void {
  for (const f of [0, 1, 2]) {
    const y = floorY(f);
    const rooms = house.rooms.filter((r) => r.f === f);
    const holes = holesIn(house, f);
    const x0 = Math.min(...rooms.map((r) => r.x0)) - 0.14;
    const x1 = Math.max(...rooms.map((r) => r.x1)) + 0.14;
    const thick = STOREY - TALL;
    const slab = (a: number, c: number, z0: number, z1: number) =>
      b.solid.add(block(c - a, thick - 0.012, z1 - z0, 0.006), SAWN, bare, {
        at: [(a + c) / 2, y - thick + 0.004, (z0 + z1) / 2],
      });
    slab(x0, x1, LIP, FRONT);
    for (const [a, c] of left(x0, x1, holes)) slab(a, c, BACK - 0.14, LIP);
    // The edge of it: deck planks on edge, over a beam.
    for (let i = 0; i < 5; i += 1)
      b.solid.add(sheet(x1 - x0, (thick - 0.02) / 5), PLY[i], bare, {
        at: [
          (x0 + x1) / 2,
          y - thick + 0.006 + (i * (thick - 0.02)) / 5,
          FRONT + 0.004 + (i % 2) * 0.0015,
        ],
      });
    b.solid.add(block(x1 - x0 + 0.06, 0.03, 0.03, 0.008), GILT, brass, {
      at: [(x0 + x1) / 2, y - 0.026, FRONT + 0.01],
    });
    for (const r of rooms) {
      const { deck, per, tint, shine, over } = ROOMS[r.id];
      const lay = (a: number, c: number, z0: number, z1: number) => {
        const g = sheet(c - a, z1 - z0, per, per);
        const uv = g.getAttribute("uv");
        for (let i = 0; i < 4; i += 1)
          uv.setXY(i, uv.getX(i) + a / per, uv.getY(i) - z1 / per);
        b.solid.add(
          g,
          tint,
          deck === "deck"
            ? { ...bare, rough: shine }
            : { ...china, rough: shine },
          {
            at: [(a + c) / 2, y + 0.002, z1],
            turn: [-PI / 2, 0, 0],
            print: boatPrint(deck),
          }
        );
      };
      lay(r.x0, r.x1, LIP, FRONT);
      for (const [a, c] of left(r.x0, r.x1, holes)) lay(a, c, BACK, LIP);
      if (r.id === "sundeck") continue;
      const up = f < 2 ? holesIn(house, f + 1) : [];
      const ceil = (a: number, c: number, z0: number, z1: number) =>
        b.solid.add(sheet(c - a, z1 - z0), over, paint, {
          at: [(a + c) / 2, y + TALL, z0],
          turn: [PI / 2, 0, 0],
        });
      ceil(r.x0, r.x1, LIP, FRONT);
      for (const [a, c] of left(r.x0, r.x1, up)) ceil(a, c, BACK, LIP);
      // Beams, rounded below, as they are in a boat.
      const n = Math.max(2, Math.round((r.x1 - r.x0) / 0.95));
      for (let i = 0; i < n; i += 1) {
        const x = r.x0 + ((i + 0.5) / n) * (r.x1 - r.x0);
        const isCut = up.some(([p, q]) => x > p - 0.06 && x < q + 0.06);
        const from = isCut ? LIP : BACK;
        b.solid.add(
          block(0.09, 0.12, FRONT - 0.02 - from, 0.024),
          r.id === "stores" ? "#5a4230" : r.id === "bunks" ? "#3d5682" : over,
          r.id === "stores" ? bare : paint,
          { at: [x, y + TALL - 0.115, (from + FRONT - 0.02) / 2] }
        );
      }
    }
  }
}

function bulkheads(b: Bench, house: House): void {
  for (const r of house.rooms) {
    const y = floorY(r.f);
    const w = r.x1 - r.x0;
    const mid = (r.x0 + r.x1) / 2;
    const { wall, size, dado, over, deck, per, tint, shine } = ROOMS[r.id];
    const trim = { color: VARNISH, stuff: oiled };
    const fore = new Craft();
    b.fores.push(fore);
    const floor = {
      print: boatPrint(deck),
      per,
      tint,
      stuff:
        deck === "deck"
          ? { ...bare, rough: shine }
          : { ...china, rough: shine },
    };
    const isTile = r.id === "washroom";
    const isBoard =
      wall === "stores" || wall === "wheelhouse" || wall === "bunks";
    const stuff: Stuff = isTile
      ? { ...china, rough: 0.3 }
      : isBoard
        ? { ...paint, rough: wall === "wheelhouse" ? 0.36 : 0.66 }
        : paper;
    if (r.id === "sundeck") {
      // Out of doors: the cabin on one side, the rail on the other, and the
      // awning let down in front, as on a cold evening.
      foreRoom(fore, house, r, {
        paper: null,
        bands: [],
        floor,
        over: { color: "#f6ead2", stuff: cloth },
        trim,
      });
      const [z0, z1] = [FRONT - 0.1, END];
      const [deep, z] = [z1 - z0, (z0 + z1) / 2];
      const rail = 1.3;
      fore.add(block(0.06, TALL + 0.02, deep, 0.006), "#f6ead2", paint, {
        at: [r.x0 + 0.03, y, z],
      });
      fore.add(block(0.2, DOOR + 0.02, 0.2, 0.012), trim.color, trim.stuff, {
        at: [r.x0, y, z0],
      });
      fore.add(block(0.06, rail, deep, 0.006), "#f6ead2", paint, {
        at: [r.x1 - 0.03, y, z],
      });
      fore.add(block(0.24, 0.07, deep, 0.03), VARNISH, oiled, {
        at: [r.x1 + 0.06, y + rail, z],
      });
      const all = END - BACK;
      fore.add(sheet(all, TALL - rail + 0.1, 1.84, 1.84), "#ffffff", cloth, {
        at: [r.x1 - 0.01, y + rail, (BACK + END) / 2],
        turn: [0, -PI / 2, 0],
        print: boatPrint("stripes"),
      });
      fore.add(sheet(w, TALL + 0.1, 1.84, 1.84), "#ffffff", cloth, {
        at: [mid, y, END],
        turn: [0, PI, 0],
        print: boatPrint("stripes"),
      });
      continue;
    }
    b.solid.add(sheet(w, STOREY, size, size), "#ffffff", stuff, {
      at: [mid, y, BACK],
      print: boatPrint(wall),
    });
    const own: Paper = { print: boatPrint(wall), size: [size, size], stuff };
    const bands = [
      ...(dado
        ? [
            { y0: 0, y1: dado[0], out: 0.02, color: dado[1], stuff: gloss },
            {
              y0: dado[0],
              y1: dado[0] + 0.055,
              out: 0.07,
              color: dado[1],
              stuff: gloss,
            },
          ]
        : []),
      { y0: 0, y1: 0.13, out: 0.05, color: dado?.[1] ?? over, stuff: paint },
      { y0: TALL - 0.065, y1: TALL, out: 0.05, color: over, stuff: paint },
    ];
    for (const s of [-1, 1] as const)
      sideWall(b.solid, house, r, s, own, bands, trim);
    foreRoom(fore, house, r, {
      trim,
      paper: own,
      bands,
      floor,
      over: { color: over, stuff: paint },
    });
    if (dado) {
      const [h, color] = dado;
      const how = color[1] === "e" ? gloss : { ...paint, rough: 0.46 };
      b.solid.add(block(w, h, 0.035, 0.004), color, how, {
        at: [mid, y, BACK + 0.018],
      });
      b.solid.add(block(w, 0.055, 0.085, 0.02), color, how, {
        at: [mid, y + h, BACK + 0.045],
      });
      // Panels with round corners: a ship's joiner did these.
      const n = Math.max(2, Math.round(w / 0.66));
      for (let i = 0; i < n; i += 1) {
        const x = r.x0 + ((i + 0.5) / n) * w;
        const [pw, ph] = [w / n - 0.13, h - 0.3];
        const [my, zz] = [y + 0.17, BACK + 0.042];
        for (const k of [-1, 1]) {
          b.solid.add(block(0.024, ph, 0.02, 0.008), color, how, {
            at: [x + (k * pw) / 2, my, zz],
          });
          b.solid.add(block(pw, 0.024, 0.02, 0.008), color, how, {
            at: [x, my + (k > 0 ? ph - 0.024 : 0), zz],
          });
        }
      }
    }
    b.solid.add(block(w, 0.13, 0.05, 0.014), dado?.[1] ?? over, paint, {
      at: [mid, y, BACK + 0.03],
    });
    b.solid.add(block(w, 0.06, 0.06, 0.02), over, paint, {
      at: [mid, y + TALL - 0.065, BACK + 0.035],
    });
  }
  // The bulkheads between, and a way through with a round top to it.
  for (const d of house.doors) {
    const y = floorY(d.f);
    const isSlide = d.id === "saloon-sundeck";
    b.solid.add(block(0.12, TALL, -0.02 - BACK, 0.006), CREAM, paint, {
      at: [d.x, y, (BACK - 0.02) / 2],
    });
    b.solid.add(block(0.12, TALL - DOOR, FRONT + 0.02, 0.006), CREAM, paint, {
      at: [d.x, y + DOOR, (FRONT - 0.02) / 2],
    });
    b.solid.add(block(0.17, DOOR, 0.06, 0.012), VARNISH, oiled, {
      at: [d.x, y, -0.02],
    });
    const near = (w: number, h: number, up: number, out = 0) =>
      b.solid.add(block(w, h, 0.07, 0.014), VARNISH, oiled, {
        at: [d.x, y + up, FRONT - 0.03 + out],
      });
    near(0.13, DOOR, 0);
    near(0.17, 0.16, 0, 0.012);
    near(0.17, 0.1, DOOR - 0.06, 0.012);
    for (const up of [0.16, DOOR - 0.09])
      b.solid.add(block(0.175, 0.022, 0.09, 0.006), GILT, brass, {
        at: [d.x, y + up, FRONT - 0.02],
      });
    for (let i = 0; i < 4; i += 1)
      b.solid.add(sheet(0.03, TALL - DOOR - 0.03), PLY[i], paper, {
        at: [d.x - 0.045 + i * 0.03, y + DOOR + 0.03, FRONT + 0.003],
      });
    void isSlide;
  }
  // Her end walls, sawn through.
  const end = (x: number, s: number, y: number, h: number) => {
    b.solid.add(block(0.14, h, DEPTH + 0.1, 0.008), CREAM, paint, {
      at: [x + s * 0.07, y, MID - 0.02],
    });
    for (let i = 0; i < 4; i += 1)
      b.solid.add(sheet(0.035, h), PLY[i], paper, {
        at: [x + s * (0.0175 + i * 0.035), y, FRONT + 0.0325],
      });
  };
  end(1.2, -1, 0, TALL);
  end(17.2, 1, 0, TALL);
  end(0, -1, STOREY, TALL);
  end(4.2, -1, STOREY * 2, TALL);
  end(14, 1, STOREY * 2, TALL);
}

type Paint = (y: number, x: number) => string;

/** One end of her: lapped planks, round to the stem. */
function shell(
  tip: (y: number) => number,
  inner: number,
  from: number,
  y0: number,
  top: (x: number) => number,
  color: Paint
): BufferGeometry {
  const PLANK = 0.235;
  const AROUND = 18;
  const POW = 2.5;
  const R = FRONT - MID;
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const c = new Color();
  const s = Math.sign(tip(3) - inner);
  const high = Math.max(top(tip(4)), top(from));
  const rows: [number, number][] = [];
  const first = Math.floor((y0 + 1.1) / PLANK);
  for (let i = first; i * PLANK - 1.1 < high; i += 1) {
    const a = Math.max(y0, i * PLANK - 1.1);
    const z = Math.min(high, (i + 1) * PLANK - 1.1);
    // Each stands out at its foot, over the head of the one below.
    rows.push([a, 0.034], [a + 0.012, 0.042], [z, 0]);
  }
  rows.forEach(([y, out], j) => {
    const far = tip(y);
    const k0 = Math.min(0.999, Math.abs((from - inner) / (far - inner)));
    const a0 = Math.asin(Math.pow(k0, POW / 2));
    const isBelow = j % 3 === 0;
    c.set(color(rows[j - (j % 3)][0] + 0.1, far));
    if (isBelow) c.multiplyScalar(0.55);
    for (let i = 0; i <= AROUND; i += 1) {
      const a = a0 + (i / AROUND) * (PI / 2 - a0);
      const u = Math.pow(Math.sin(a), 2 / POW);
      const v = Math.pow(Math.max(0, Math.cos(a)), 2 / POW);
      const x = inner + (far - inner) * u + s * out * u;
      const yy = Math.min(y, top(x));
      pos.push(x, yy, MID + R * v + out * v);
      col.push(c.r, c.g, c.b);
      if (i && j) {
        const o = j * (AROUND + 1) + i;
        const p = o - AROUND - 1;
        if (s < 0) index.push(p - 1, p, o, p - 1, o, o - 1);
        else index.push(p - 1, o, p, p - 1, o - 1, o);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // Wound the other way round, it would be dark: face out.
  const n = g.getAttribute("normal");
  if (n.getZ(2) < 0) {
    for (let i = 0; i < index.length; i += 3)
      [index[i], index[i + 1]] = [index[i + 1], index[i]];
    g.setIndex(index);
    g.computeVertexNormals();
  }
  return g;
}

const coat: Paint = (y) =>
  y < 0.42
    ? SEA_GREEN
    : y < 0.66
      ? CREAM
      : y > 3.36
        ? CREAM
        : y > 3.12
          ? "#e0a53e"
          : RED;

/** A porthole no bigger than a saucepan, lit from inside. */
function porthole(c: Craft, x: number, y: number, z: number, r = 0.13): void {
  c.add(rod(r, r, 0.02, 18), "#ffc873", paper, {
    at: [x, y, z],
    turn: [PI / 2, 0, 0],
    glow: 1.15,
  });
  c.add(ring(r, 0.032), GILT, brass, { at: [x, y, z + 0.022] });
  c.add(block(0.014, r * 2, 0.012, 0.003), GILT, brass, {
    at: [x, y - r, z + 0.026],
  });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2 + 0.5;
    c.add(ball(0.012, 6), GILT, brass, {
      at: [x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.05],
    });
  }
}

function ends(b: Bench): void {
  const c = b.solid;
  const flat = () => 2.72;
  for (const [tip, inner, low, high] of [
    [bowAt, 3.2, 1.07, -0.13],
    [sternAt, 15.2, 17.33, 18.33],
  ] as const) {
    const s = tip === bowAt ? -1 : 1;
    c.add(shell(tip, inner, low, -1.02, flat, coat), "#ffffff", gloss);
    c.add(shell(tip, inner, high, 2.6, sheer, coat), "#ffffff", gloss);
    // The rail along the top of it, and the post at the very end.
    const at = (k: number, up: number) => {
      const y = 4.1;
      const far = tip(y);
      const u = Math.pow(Math.sin(k), 0.8);
      const v = Math.pow(Math.max(0, Math.cos(k)), 0.8);
      const x = inner + (far - inner) * u;
      return [
        x + s * 0.02 * u,
        sheer(x) + up,
        MID + (FRONT - MID) * v,
      ] as const;
    };
    const a0 = Math.asin(
      Math.pow(Math.abs((high - inner) / (tip(4.1) - inner)), 1.25)
    );
    const way = Array.from({ length: 9 }, (_, i) =>
      at(a0 + (i / 8) * (PI - a0 * 2), 0.01)
    ).map(([x, y, z], i) =>
      i > 4 ? ([x, y, 2 * MID - z] as const) : ([x, y, z] as const)
    );
    c.add(tube(way.slice(0, 5), 0.06, 20, 9), VARNISH, oiled);
    // A little deck inside it, and a red strake of rope below the rail.
    c.add(
      plate(
        [
          ...Array.from({ length: 9 }, (_, i) => {
            const p = at(a0 + (i / 8) * (PI / 2 - a0), 0);
            return [p[0], -p[2]] as const;
          }),
          ...Array.from({ length: 9 }, (_, i) => {
            const p = at(PI / 2 - (i / 8) * (PI / 2 - a0), 0);
            return [p[0], -(2 * MID - p[2])] as const;
          }),
        ],
        0.03
      ),
      "#c9a172",
      bare,
      { at: [0, sheer(high) - 0.07, 0], turn: [-PI / 2, 0, 0] }
    );
    c.add(
      tube(
        Array.from({ length: 7 }, (_, i) => {
          const y = -0.8 + (i / 6) * (s < 0 ? 5.55 : 5.1);
          return [tip(Math.min(4.5, y)) + s * 0.05, y, MID] as const;
        }),
        [0.06, 0.07, 0.085, 0.09],
        22,
        9
      ),
      VARNISH,
      oiled
    );
  }
  // A great knitted fender on her nose.
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const y = 3.2 + t * 0.78;
    c.add(
      ball(0.1 + Math.sin(t * PI) * 0.07, 10),
      i % 2 ? "#d9bf8c" : "#c8a970",
      knit,
      {
        at: [bowAt(y) - 0.1, y, MID + 0.02],
        size: [1, 0.72, 1.25],
      }
    );
  }
  // Her anchor, catted up to the side.
  const k = new Craft();
  k.add(rod(0.034, 0.03, 0.72, 8), IRON, iron);
  k.add(ring(0.07, 0.018), IRON, iron, { at: [0, 0.79, 0] });
  k.add(rod(0.022, 0.022, 0.42, 7), IRON, iron, {
    at: [0.21, 0.6, 0],
    turn: [0, 0, PI / 2],
  });
  k.add(
    tube(
      [
        [-0.3, 0.2, 0],
        [-0.2, 0.02, 0],
        [0, -0.05, 0],
        [0.2, 0.02, 0],
        [0.3, 0.2, 0],
      ],
      [0.018, 0.036, 0.042, 0.036, 0.018],
      18,
      8
    ),
    IRON,
    iron
  );
  for (const s of [-1, 1])
    k.add(
      plate(
        [
          [0, 0.1],
          [-0.08, -0.06],
          [0.08, -0.06],
        ],
        0.03
      ),
      IRON,
      iron,
      { at: [s * 0.29, 0.19, -0.015], turn: [0, 0, s * -0.5] }
    );
  c.take(k, { at: [-0.62, 2.16, 0.98], turn: [0, -0.5, 0.12], size: 0.9 });
  c.add(
    tube(
      [
        [-0.7, 2.94, 0.96],
        [-0.66, 3.2, 0.98],
        [-0.58, 3.44, 1],
      ],
      0.02,
      6,
      6
    ),
    IRON,
    iron
  );
  c.add(ring(0.07, 0.026), GILT, brass, {
    at: [-0.58, 3.47, 1.0],
    turn: [0, -0.5, 0],
  });
  porthole(c, 0.34, 1.62, 1.1, 0.14);
  porthole(c, 18.0, 1.62, 1.12, 0.14);
  porthole(c, 18.95, 3.34 - 0.6, 0.86, 0.1);

  // Her figurehead, for a boat with that name: a glass to look at you with.
  const g = new Craft();
  g.add(ring(0.25, 0.04), GILT, brass);
  g.add(
    rod(0.235, 0.235, 0.012, 26),
    "#bfe0e0",
    { ...china, rough: 0.06 },
    {
      at: [0, 0, -0.006],
      turn: [PI / 2, 0, 0],
      glow: 0.16,
    }
  );
  g.add(rod(0.05, 0.034, 0.1, 10), GILT, brass, { at: [0, -0.37, 0] });
  g.add(
    curvy(
      [
        [0.028, 0],
        [0.055, 0.06],
        [0.04, 0.2],
        [0.05, 0.32],
        [0.036, 0.36],
      ],
      12,
      12
    ),
    VARNISH,
    oiled,
    { at: [0, -0.72, 0] }
  );
  c.take(g, { at: [-2.1, 5.06, MID + 0.05], turn: [0, 0.35, 0.5] });
}

/** Under the lowest deck: ribs, stones to keep her upright, and who lives there. */
function bilge(b: Bench): void {
  const c = b.solid;
  const line: [number, number][] = [];
  for (let i = 0; i <= 8; i += 1) {
    const y = -0.2 - (i / 8) * 0.8;
    line.push([bowAt(y) + 0.06, y]);
  }
  for (let i = 8; i >= 0; i -= 1) {
    const y = -0.2 - (i / 8) * 0.8;
    line.push([sternAt(y) - 0.06, y]);
  }
  c.add(plate(line, 0.05), "#4a3326", bare, { at: [0, 0, FRONT - 0.34] });
  const lip = line.slice(0, 9).map(([x, y]) => [x, y, FRONT - 0.02] as const);
  const lip2 = line.slice(9).map(([x, y]) => [x, y, FRONT - 0.02] as const);
  c.add(tube([...lip, ...lip2], 0.075, 60, 7), SEA_GREEN, gloss, {
    size: [1, 1, 1],
  });
  const roll = dice(64);
  for (let x = 1.9; x < 17.3; x += 0.94)
    c.add(block(0.1, 0.5, 0.3, 0.02), "#a8713f", bare, {
      at: [x, -0.74, FRONT - 0.16],
    });
  for (let x = 2.1; x < 17; x += 0.15 + roll() * 0.12)
    c.add(
      ball(0.07 + roll() * 0.05, 7),
      roll() > 0.5 ? "#6f7480" : "#8a8580",
      clay,
      {
        at: [x, -0.72 + roll() * 0.07, FRONT - 0.2 + roll() * 0.1],
        size: [1.25, 0.8, 1],
      }
    );
}

const AWNING = { x0: 14.07, x1: 18.5 };

/** Above everything: roofs, a funnel, a mast, and things for the wind. */
function aloft(b: Bench): void {
  const c = b.solid;
  const roof = (
    x0: number,
    x1: number,
    y: number,
    rise: number,
    top: string
  ) => {
    const n = 22;
    const arc = (k: number, lift: number): [number, number] => [
      x0 + (x1 - x0) * k,
      y + lift + rise * (1 - (2 * k - 1) ** 2),
    ];
    const edge = (a: number, z: number): [number, number][] => [
      ...Array.from({ length: n + 1 }, (_, i) => arc(i / n, a)),
      ...Array.from({ length: n + 1 }, (_, i) => arc(1 - i / n, z)),
    ];
    // No further out than the decks: what Gran thinks hangs just before it.
    const deep = DEPTH + 0.23;
    c.add(plate(edge(0, 0.15), deep), CREAM, paint, {
      at: [0, 0, BACK - 0.2],
    });
    c.add(plate(edge(0.15, 0.2), deep + 0.03), top, felt, {
      at: [0, 0, BACK - 0.2],
    });
    // A bead along the edge, painted red.
    c.add(
      tube(
        Array.from({ length: 9 }, (_, i) => {
          const [x, yy] = arc(i / 8, 0.035);
          return [x, yy, FRONT + 0.035] as const;
        }),
        0.022,
        26,
        7
      ),
      RED,
      gloss
    );
    return (x: number) => arc((x - x0) / (x1 - x0), 0.2)[1];
  };
  // Under the roof and over the ceiling: a cream board, with holes to breathe.
  const fill2 = (x0: number, x1: number, y: number, h: number) =>
    c.add(block(x1 - x0, h, DEPTH + 0.1, 0.01), CREAM, paint, {
      at: [(x0 + x1) / 2, y, MID],
    });
  fill2(-0.14, 4.2, STOREY + TALL, 0.24);
  fill2(4.06, 14.14, STOREY * 2 + TALL, 0.14);
  const low = roof(-0.42, 4.1, STOREY + TALL + 0.2, 0.12, "#3d6e66");
  const high = roof(3.78, 14.42, STOREY * 2 + TALL + 0.1, 0.2, "#3d6e66");

  // Cowls: they turn their backs on the weather.
  const cowl = (x: number, y: number, size: number, turn: number) => {
    const v = new Craft();
    v.add(
      tube(
        [
          [0, 0, 0],
          [0, 0.42, 0],
          [0.05, 0.66, 0.02],
          [0.2, 0.78, 0.04],
        ],
        [0.11, 0.11, 0.14, 0.19],
        12,
        14
      ),
      CREAM,
      gloss
    );
    v.add(ring(0.2, 0.028), GILT, brass, {
      at: [0.32, 0.81, 0.05],
      turn: [0, PI / 2 - 0.2, 0.2],
    });
    v.add(ball(0.2, 14), RED, paint, {
      at: [0.29, 0.81, 0.05],
      size: [0.35, 1, 1],
    });
    v.add(rod(0.15, 0.13, 0.06, 14), GILT, brass);
    c.take(v, { at: [x, y, 0.35], size, turn: [0, turn, 0] });
  };
  cowl(0.55, low(0.55) - 0.03, 0.95, -0.55);
  cowl(3.1, low(3.1) - 0.03, 0.82, -0.9);
  cowl(9.5, high(9.5) - 0.03, 0.95, -0.5);
  cowl(13.45, high(13.45) - 0.03, 0.8, -2.5);

  // The funnel: mustard, with a teapot on it. She runs on tea.
  const f = new Craft();
  const fat = [0.66, 1, 0.52] as const;
  const band = (
    y0: number,
    y1: number,
    r0: number,
    r1: number,
    color: string
  ) => f.add(rod(r0, r1, y1 - y0, 30), color, gloss, { at: [0, y0, 0] });
  f.add(rod(1.1, 1.04, 0.12, 30), VARNISH, oiled);
  band(0.08, 0.92, 0.98, 0.94, "#e3a53a");
  band(0.92, 1.16, 0.94, 0.93, CREAM);
  band(1.16, 1.56, 0.93, 0.91, "#243a4e");
  f.add(ring(0.93, 0.045), GILT, brass, {
    at: [0, 1.55, 0],
    turn: [PI / 2, 0, 0],
  });
  f.add(ring(0.96, 0.02), GILT, brass, {
    at: [0, 0.92, 0],
    turn: [PI / 2, 0, 0],
  });
  const at = { at: [11.35, high(11.35) - 0.06, -0.2] as const, size: fat };
  c.take(f, at);
  const pot = new Craft();
  const P = (d: readonly (readonly [number, number])[], color = CREAM) =>
    pot.add(plate(d, 0.02), color, gloss);
  P(
    Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * PI * 2;
      return [Math.cos(a) * 0.19, Math.sin(a) * 0.145] as const;
    })
  );
  P([
    [0.15, -0.03],
    [0.28, 0.1],
    [0.32, 0.1],
    [0.22, -0.1],
  ]);
  P([
    [-0.1, 0.13],
    [0.1, 0.13],
    [0.06, 0.185],
    [-0.06, 0.185],
  ]);
  pot.add(ball(0.026, 8), CREAM, gloss, { at: [0, 0.205, 0.01] });
  pot.add(ring(0.085, 0.02), CREAM, gloss, { at: [-0.2, 0.01, 0.01] });
  c.take(pot, { at: [11.35, at.at[1] + 0.47, 0.305] });
  // A pipe beside it, for the whistle.
  c.add(
    tube(
      [
        [12.16, at.at[1], 0.05],
        [12.16, at.at[1] + 1.1, 0.05],
      ],
      0.045,
      3,
      9
    ),
    GILT,
    brass
  );
  c.add(rod(0.075, 0.055, 0.16, 10), GILT, brass, {
    at: [12.16, at.at[1] + 1.1, 0.05],
  });
  c.add(ball(0.06, 10), GILT, brass, { at: [12.16, at.at[1] + 1.29, 0.05] });

  // What she is called.
  const board = new Craft();
  board.add(block(2.75, 0.46, 0.06, 0.02), VARNISH, oiled, {
    at: [0, -0.02, -0.035],
  });
  board.take(ownPicture("name", 2.62, 0.36), { at: [0, 0.03, 0.002] });
  for (const s of [-1, 1]) {
    board.add(rod(0.025, 0.025, 0.3, 7), GILT, brass, {
      at: [s * 1.05, -0.26, -0.07],
    });
    // A lamp on a swan's neck, to read it by.
    board.add(
      tube(
        [
          [s * 0.7, 0.42, -0.05],
          [s * 0.7, 0.58, 0.02],
          [s * 0.7, 0.6, 0.14],
          [s * 0.7, 0.54, 0.2],
        ],
        0.013,
        10,
        6
      ),
      GILT,
      brass
    );
    board.add(rod(0.07, 0.025, 0.07, 12), SEA_GREEN, gloss, {
      at: [s * 0.7, 0.48, 0.2],
    });
    board.add(ball(0.035, 8), "#ffd48a", paper, {
      at: [s * 0.7, 0.475, 0.2],
      glow: 2,
    });
  }
  c.take(board, { at: [6.55, high(6.55) + 0.2, 0.9] });

  // The mast, with a ball on top, and a light for other boats.
  const foot = low(1.95) - 0.05;
  c.add(rod(0.075, 0.045, 10.05 - foot, 10), "#b9783f", oiled, {
    at: [1.95, foot, -0.3],
  });
  c.add(rod(0.13, 0.1, 0.12, 12), GILT, brass, { at: [1.95, foot, -0.3] });
  c.add(rod(0.022, 0.022, 2.1, 7), "#b9783f", oiled, {
    at: [3.0, 8.75, -0.3],
    turn: [0, 0, PI / 2],
  });
  c.add(ball(0.075, 10), GILT, brass, { at: [1.95, 10.1, -0.3] });
  for (const [x, y, z] of [
    [-1.2, 4.3, -0.25],
    [0, 5.85, 0.95],
    [3.8, 5.85, 0.95],
  ] as const)
    c.add(
      tube(
        [
          [1.95, 9.4, -0.3],
          [x, y, z],
        ],
        0.011,
        1,
        5
      ),
      "#4a3a34",
      felt
    );
  // The staff at her stern.
  c.add(rod(0.03, 0.022, 1.7, 7), "#b9783f", oiled, {
    at: [19.28, 4.05, MID],
    turn: [0, 0, -0.16],
  });
  c.add(ball(0.04, 8), GILT, brass, { at: [19.55, 5.75, MID] });
  festoon(c);
}

const LAMPS2 = ["#ffc15e", "#ffe0a0", "#ff9a5e", "#ffc15e", "#ffd98a"];
/** Where the little lamps are strung: from her nose to her tail, over it all. */
const STRINGS: readonly (readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  number,
  number,
])[] = [
  [[-1.5, 4.75, 0.2], [1.95, 9.55, -0.25], 0.5, 11],
  [[1.95, 9.55, -0.25], [5.15, 9.15, 0.4], 0.34, 7],
  [[7.95, 9.15, 0.4], [10.7, 9.95, 0.1], 0.3, 6],
  [[12.0, 9.95, 0.1], [19.5, 5.72, MID], 0.6, 17],
];
export const BULBS: readonly (readonly [number, number, number])[] =
  STRINGS.flatMap(([a, z, sag, n]) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      return [
        a[0] + (z[0] - a[0]) * t,
        a[1] + (z[1] - a[1]) * t - Math.sin(t * PI) * sag - 0.055,
        a[2] + (z[2] - a[2]) * t,
      ] as const;
    })
  );

function festoon(c: Craft): void {
  for (const [a, z, sag] of STRINGS)
    c.add(
      tube(
        Array.from({ length: 7 }, (_, i) => {
          const t = i / 6;
          return [
            a[0] + (z[0] - a[0]) * t,
            a[1] + (z[1] - a[1]) * t - Math.sin(t * PI) * sag,
            a[2] + (z[2] - a[2]) * t,
          ] as const;
        }),
        0.01,
        14,
        4
      ),
      "#3a2c2a",
      felt
    );
  BULBS.forEach(([x, y, z], i) => {
    c.add(ball(0.04, 7), LAMPS2[i % LAMPS2.length], paper, {
      at: [x, y, z],
      size: [1, 1.2, 1],
      glow: 2,
    });
    c.add(rod(0.018, 0.016, 0.03, 5), IRON, iron, { at: [x, y + 0.04, z] });
  });
}

/** The sundeck: walled in to the chest, and a striped awning over it. */
function sundeck(b: Bench): void {
  const c = b.solid;
  const y = STOREY;
  const wall = 1.3;
  const [x0, x1] = [13.8, 18.2];
  c.add(
    sheet(x1 - x0, wall, 1.7, 1.7),
    "#f6ead2",
    { ...paint, rough: 0.5 },
    {
      at: [(x0 + x1) / 2, y, BACK],
    }
  );
  for (let x = x0 + 0.16; x < x1; x += 0.19)
    c.add(block(0.014, wall, 0.012, 0.004), "#cdb994", paint, {
      at: [x, y, BACK + 0.004],
    });
  c.add(block(x1 - x0, 0.2, 0.06, 0.014), SEA_GREEN, gloss, {
    at: [(x0 + x1) / 2, y, BACK + 0.03],
  });
  c.add(block(x1 - x0 + 0.1, 0.07, 0.2, 0.03), VARNISH, oiled, {
    at: [(x0 + x1) / 2, y + wall, BACK + 0.03],
  });
  // The end of her: the same wall, seen along.
  c.add(block(0.14, wall, DEPTH, 0.01), CREAM, paint, {
    at: [x1 + 0.07, y, MID],
  });
  c.add(block(0.24, 0.07, DEPTH + 0.1, 0.03), VARNISH, oiled, {
    at: [x1 + 0.06, y + wall, MID],
  });
  c.add(sheet(DEPTH, wall), "#f6ead2", paint, {
    at: [x1 - 0.004, y, MID],
    turn: [0, -PI / 2, 0],
  });
  // Turned posts, and what they hold up.
  for (const x of [x0 + 0.24, 16, x1 + 0.03])
    for (const z of x > 18 ? [BACK + 0.05, FRONT - 0.07] : [BACK + 0.05])
      c.add(
        turned(
          [
            [0.05, 0],
            [0.05, 0.1],
            [0.03, 0.16],
            [0.042, 0.5],
            [0.03, 0.9],
            [0.05, 0.96],
            [0.05, 1.2],
          ],
          10
        ),
        CREAM,
        gloss,
        { at: [x, y + wall + 0.06, z] }
      );
  c.add(block(AWNING.x1 - AWNING.x0, 0.07, 0.07, 0.02), VARNISH, oiled, {
    at: [(AWNING.x0 + AWNING.x1) / 2, y + TALL - 0.03, FRONT + 0.02],
  });
  c.add(block(AWNING.x1 - AWNING.x0, 0.07, 0.07, 0.02), VARNISH, oiled, {
    at: [(AWNING.x0 + AWNING.x1) / 2, y + TALL - 0.03, BACK + 0.05],
  });
  awning(b.soft);
  // What the slide's hole would show of the sky, from the room over this.
  b.solid.add(block(0.3, 0.86, 0.05, 0.01), "#e9dcc0", paint, {
    at: [13.87, y + TALL - 0.72, BACK - 0.03],
  });
}

function awning(c: Craft): void {
  const { x0, x1 } = AWNING;
  const y = STOREY + TALL + 0.03;
  const canvas: Stuff = { ...cloth, rough: 0.85 };
  const RISE = 0.62;
  const nx = 26;
  const grid = (
    line: readonly (readonly [number, number])[],
    sag: number
  ): BufferGeometry => {
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    let run = 0;
    line.forEach(([yy, z], j) => {
      if (j) run += Math.hypot(yy - line[j - 1][0], z - line[j - 1][1]);
      for (let i = 0; i <= nx; i += 1) {
        const t = i / nx;
        const dip =
          Math.sin(((t * 3) % 1) * PI) *
          sag *
          Math.sin((j / (line.length - 1)) * PI);
        pos.push(x0 + (x1 - x0) * t, yy - dip, z);
        uv.push(((x1 - x0) * t) / 1.84, run);
        if (i && j) {
          const o = j * (nx + 1) + i;
          const u = o - nx - 1;
          index.push(u - 1, o - 1, u, u, o - 1, o);
        }
      }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  const N = 6;
  c.add(
    grid(
      Array.from({ length: N * 2 + 1 }, (_, i) => {
        const k = i / (N * 2);
        return [
          y + RISE * (1 - Math.abs(2 * k - 1)),
          BACK - 0.06 + (DEPTH + 0.07) * k,
        ] as const;
      }),
      0.05
    ),
    "#ffffff",
    canvas,
    { print: boatPrint("stripes"), glow: 0.05 }
  );
  // Its hem, cut in scallops: one to a stripe.
  const half = 1.84 / 8;
  for (let i = 0; i * half < x1 - x0 - 0.1; i += 1) {
    const x = x0 + (i + 0.5) * half;
    const w = Math.min(half, x1 - x0 - i * half);
    c.add(
      plate(
        [
          [-w / 2, 0],
          ...Array.from({ length: 9 }, (_, k) => {
            const a = PI + (k / 8) * PI;
            return [Math.cos(a) * (w / 2), -0.12 + Math.sin(a) * 0.1] as const;
          }),
          [w / 2, 0],
        ],
        0.012
      ),
      i % 2 ? "#f6ead2" : "#d9583f",
      canvas,
      { at: [x, y + 0.02, FRONT + 0.01] }
    );
  }
}

/** Everything of her that isn't in a room. */
export function buildHull(b: Bench, house: House): void {
  decks(b, house);
  bulkheads(b, house);
  ends(b);
  bilge(b);
  sundeck(b);
  aloft(b);
}
