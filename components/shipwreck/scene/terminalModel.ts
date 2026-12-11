import { BufferAttribute, BufferGeometry, Color } from "three";

/**
 * A cruise terminal on a quay (spec R10, R11; README "The Carnival
 * Triumph's days"): our own drawing of the Alabama Cruise Terminal in
 * Mobile, made to be reused without its city (Galveston's pier in her
 * What if). Built in the terminal's own frame: x along the quay, z inland
 * from the quay's face (0), y up from the water; the placing component
 * turns it to the ship's berth.
 *
 * - The quay: a concrete apron 3 m over the water, black fender pads on
 *   its face, lamp posts along its edge.
 * - The terminal: a long two-storey building behind the apron, its
 *   windows lit at night, a canopy over the doors.
 * - A parking garage beside it: open decks on columns, lit inside.
 * - A few people on the apron, waving (their arms swing: `aWave`).
 * - With `city`: a low skyline behind (dark blocks, lit windows) and a
 *   tall tower of our own drawing that stands for the RSA Battle House
 *   Tower (about 228 m), its crown lit green.
 *
 * Every vertex has a day colour (`color`, lit by the scene), a night glow
 * (`aGlow`, emissive, times the material's `uLights`), whether its glow
 * is a window grid (`aWin` 1: the glow is the window texture at `uv`)
 * and how much it waves. Non-indexed, flat normals.
 */

export interface TerminalOptions {
  /** Draw the city behind and the tower (Mobile); false: the terminal only. */
  city: boolean;
}

type P = readonly [number, number, number];

interface Lists {
  pos: number[];
  col: number[];
  glow: number[];
  win: number[];
  uv: number[];
  wave: number[];
}

const c = new Color();
const g = new Color();

interface Look {
  color: number;
  /** Night glow colour (linear multiplier of a hex) and strength. */
  glow?: number;
  glowK?: number;
  /** A window grid: its cell counts across and up (uv repeats). */
  win?: [number, number];
  wave?: number;
}

function tri(L: Lists, a: P, b: P, d: P, look: Look, uvs?: number[]): void {
  c.setHex(look.color);
  if (look.glow !== undefined)
    g.setHex(look.glow).multiplyScalar(look.glowK ?? 1);
  else g.setRGB(0, 0, 0);
  for (const p of [a, b, d]) {
    L.pos.push(p[0], p[1], p[2]);
    L.col.push(c.r, c.g, c.b);
    L.glow.push(g.r, g.g, g.b);
    L.win.push(look.win ? 1 : 0);
    L.wave.push(0);
  }
  L.uv.push(...(uvs ?? [0, 0, 0, 0, 0, 0]));
}

function quad(L: Lists, a: P, b: P, d: P, e: P, look: Look): void {
  if (look.win) {
    const [nu, nv] = look.win;
    tri(L, a, b, d, look, [0, 0, nu, 0, nu, nv]);
    tri(L, a, d, e, look, [0, 0, nu, nv, 0, nv]);
  } else {
    tri(L, a, b, d, look);
    tri(L, a, d, e, look);
  }
}

/**
 * A box from (x0, y0, z0) to (x1, y1, z1): top and four sides, each with
 * its own look (`front`: the face toward the water, z0; the rest `look`).
 */
function box(
  L: Lists,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  look: Look,
  front: Look = look,
  sides: Look = look
): void {
  const v = (x: number, y: number, z: number): P => [x, y, z];
  quad(L, v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1), {
    color: look.color,
  });
  quad(L, v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0), front);
  quad(L, v(x1, y0, z1), v(x0, y0, z1), v(x0, y1, z1), v(x1, y1, z1), look);
  quad(L, v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0), sides);
  quad(L, v(x0, y0, z1), v(x0, y0, z0), v(x0, y1, z0), v(x0, y1, z1), sides);
}

/** A deterministic hash in [0, 1). */
function h01(a: number, b = 0): number {
  const s = Math.sin(a * 91.7 + b * 47.3) * 24634.6345;
  return s - Math.floor(s);
}

/** The apron's height over the water (m). */
export const APRON_Z = 3;

const CONCRETE = 0xb8b3a8;
const TERMINAL = 0xe6e0d2;
const ROOF = 0x55697a;
const GARAGE = 0xa9a59c;
const DARK = 0x2a2f36;
const LAMP = 0xffd9a0;
const LAND = 0x4a4d45;

function quay(L: Lists, span: number): void {
  // The apron and its face (from under the water to the top).
  box(
    L,
    -span,
    span,
    -2,
    APRON_Z,
    0,
    70,
    { color: CONCRETE },
    { color: 0x8a867c }
  );
  // Fender pads along the face.
  for (let x = -span + 10; x <= span - 10; x += 14)
    box(L, x - 1, x + 1, -0.5, APRON_Z - 0.3, -0.6, 0, { color: 0x1a1a1a });
  // Bollards (a few), yellow-topped.
  for (let x = -span + 20; x <= span - 20; x += 40)
    box(L, x - 0.35, x + 0.35, APRON_Z, APRON_Z + 0.8, 1.2, 1.9, {
      color: 0xd8b42a,
    });
  // Lamp posts along the edge, their heads lit at night.
  for (let x = -span + 15; x <= span - 15; x += 30) {
    box(L, x - 0.15, x + 0.15, APRON_Z, APRON_Z + 9, 5, 5.3, {
      color: 0x50555c,
    });
    box(L, x - 0.6, x + 0.6, APRON_Z + 8.6, APRON_Z + 9.2, 4.6, 5.7, {
      color: 0xdedad0,
      glow: LAMP,
      glowK: 4,
    });
  }
}

function terminal(L: Lists): void {
  // Two storeys, a lit window band a floor along its water side and ends.
  const x0 = -95;
  const x1 = 65;
  const z0 = 20;
  const z1 = 46;
  const top = APRON_Z + 12;
  box(
    L,
    x0,
    x1,
    APRON_Z,
    top,
    z0,
    z1,
    { color: TERMINAL },
    { color: TERMINAL },
    { color: TERMINAL }
  );
  box(L, x0 - 1, x1 + 1, top, top + 0.8, z0 - 1, z1 + 1, { color: ROOF });
  // The window bands: a floor each, a little proud of the walls.
  for (const [y0, y1] of [
    [APRON_Z + 1.5, APRON_Z + 4.6],
    [APRON_Z + 7.4, APRON_Z + 10.6],
  ] as const) {
    const look: Look = {
      color: 0x34475a,
      glow: 0xffe2b0,
      glowK: 1.6,
      win: [Math.round((x1 - x0) / 4), 1],
    };
    quad(
      L,
      [x0 + 2, y0, z0 - 0.05],
      [x1 - 2, y0, z0 - 0.05],
      [x1 - 2, y1, z0 - 0.05],
      [x0 + 2, y1, z0 - 0.05],
      look
    );
    quad(
      L,
      [x1 + 0.05, y0, z0 + 2],
      [x1 + 0.05, y0, z1 - 2],
      [x1 + 0.05, y1, z1 - 2],
      [x1 + 0.05, y1, z0 + 2],
      { ...look, win: [5, 1] }
    );
    quad(
      L,
      [x0 - 0.05, y0, z1 - 2],
      [x0 - 0.05, y0, z0 + 2],
      [x0 - 0.05, y1, z0 + 2],
      [x0 - 0.05, y1, z1 - 2],
      { ...look, win: [5, 1] }
    );
  }
  // A canopy over the doors, lit underneath.
  box(L, -30, 10, APRON_Z + 4.8, APRON_Z + 5.4, 12, z0, {
    color: 0xf4f1ea,
    glow: 0xfff0d0,
    glowK: 0.9,
  });
  for (const x of [-29, -10, 9])
    box(L, x - 0.2, x + 0.2, APRON_Z, APRON_Z + 4.8, 12, 12.4, {
      color: 0x50555c,
    });
  // The gangway tower by the berth: a lit glass box on legs.
  box(
    L,
    -6,
    2,
    APRON_Z,
    APRON_Z + 14,
    6,
    12,
    { color: 0xd0cbc0 },
    {
      color: 0x34475a,
      glow: 0xffe8c0,
      glowK: 1.3,
      win: [2, 3],
    }
  );
}

function garage(L: Lists): void {
  const x0 = 75;
  const x1 = 160;
  const z0 = 18;
  const z1 = 66;
  for (let k = 0; k < 5; k += 1) {
    const y = APRON_Z + k * 3.2;
    box(L, x0, x1, y, y + 0.5, z0, z1, { color: GARAGE });
    if (k > 0) {
      // Its lit ceiling's edge between decks: a glowing strip.
      quad(
        L,
        [x0, y - 1.1, z0 - 0.06],
        [x1, y - 1.1, z0 - 0.06],
        [x1, y - 0.1, z0 - 0.06],
        [x0, y - 0.1, z0 - 0.06],
        {
          color: 0x40444a,
          glow: 0xfff4dc,
          glowK: 1.1,
        }
      );
    }
  }
  box(L, x0, x1, APRON_Z + 16, APRON_Z + 17.3, z0, z1, { color: GARAGE });
  for (let x = x0 + 2; x <= x1 - 2; x += 10.5)
    box(L, x - 0.4, x + 0.4, APRON_Z, APRON_Z + 16, z0 + 0.2, z0 + 1, {
      color: GARAGE,
    });
}

/** One person: legs, body, head and two arms (the right one waving). */
function person(L: Lists, x: number, z: number, k: number): void {
  const shirt = [0xd8452f, 0x2f7fd8, 0xf2c230, 0x3fae5a, 0xe86aa0, 0xffffff][
    k % 6
  ];
  const y = APRON_Z;
  box(L, x - 0.18, x + 0.18, y, y + 0.85, z - 0.12, z + 0.12, {
    color: 0x2c3442,
  });
  box(L, x - 0.24, x + 0.24, y + 0.85, y + 1.45, z - 0.15, z + 0.15, {
    color: shirt,
    glow: shirt,
    glowK: 0.05,
  });
  box(L, x - 0.13, x + 0.13, y + 1.47, y + 1.75, z - 0.13, z + 0.13, {
    color: 0xc89a78,
  });
  box(L, x - 0.36, x - 0.26, y + 0.95, y + 1.4, z - 0.07, z + 0.07, {
    color: shirt,
  });
  // The waving arm, up: its top vertices swing (aWave).
  const start = L.wave.length;
  box(L, x + 0.26, x + 0.36, y + 1.35, y + 2.0, z - 0.07, z + 0.07, {
    color: shirt,
  });
  for (let i = start; i < L.wave.length; i += 1)
    if (L.pos[i * 3 + 1] > y + 1.9) L.wave[i] = 1 + h01(k, 3);
}

function skyline(L: Lists): void {
  // Low blocks behind the waterfront, their water sides' windows lit.
  for (let i = 0; i < 34; i += 1) {
    const x = -620 + i * 37 + h01(i) * 12;
    const w = 18 + h01(i, 1) * 22;
    const d = 18 + h01(i, 2) * 20;
    const z = 230 + h01(i, 3) * 380;
    const hgt = 12 + h01(i, 4) ** 2 * 55;
    box(
      L,
      x,
      x + w,
      0,
      hgt,
      z,
      z + d,
      { color: DARK },
      {
        color: 0x3a4250,
        glow: h01(i, 5) < 0.5 ? 0xffd89a : 0xdfe8ff,
        glowK: 0.9 + h01(i, 6) * 0.6,
        win: [
          Math.max(2, Math.round(w / 4)),
          Math.max(2, Math.round(hgt / 3.6)),
        ],
      }
    );
  }
  // A mid-rise with a lit top (ours).
  box(
    L,
    140,
    168,
    0,
    105,
    330,
    356,
    { color: DARK },
    {
      color: 0x3a4250,
      glow: 0xffe4b8,
      glowK: 1.1,
      win: [7, 28],
    }
  );
  box(L, 139, 169, 105, 108, 329, 357, {
    color: 0x404850,
    glow: 0xffffff,
    glowK: 2.2,
  });
}

/**
 * The tall tower (ours, for the RSA Battle House Tower): a slender shaft
 * of lit windows, set back near the top, and a glass crown with a spire,
 * lit green.
 */
function tower(L: Lists): void {
  const x = -150;
  const z = 470;
  const win: Look = {
    color: 0x3a4250,
    glow: 0xfff0d0,
    glowK: 1.0,
    win: [8, 46],
  };
  box(L, x - 18, x + 18, 0, 170, z - 18, z + 18, { color: DARK }, win, {
    ...win,
    win: [8, 46],
  });
  box(
    L,
    x - 14,
    x + 14,
    170,
    196,
    z - 14,
    z + 14,
    { color: DARK },
    { ...win, win: [6, 7] },
    { ...win, win: [6, 7] }
  );
  // The crown: a stepped green glow, a dome, a spire. A deep green at a
  // modest strength: brighter glows wash out to white in the tone map.
  const green: Look = { color: 0x2c6b46, glow: 0x12d84a, glowK: 0.9 };
  box(L, x - 11, x + 11, 196, 210, z - 11, z + 11, green);
  box(L, x - 7, x + 7, 210, 222, z - 7, z + 7, green);
  box(L, x - 3.5, x + 3.5, 222, 230, z - 3.5, z + 3.5, {
    ...green,
    glowK: 1.2,
  });
  box(L, x - 0.6, x + 0.6, 230, 246, z - 0.6, z + 0.6, {
    color: 0xdddddd,
    glow: 0xff3030,
    glowK: 1.4,
  });
}

export function buildTerminalGeometry(opts: TerminalOptions): BufferGeometry {
  const L: Lists = { pos: [], col: [], glow: [], win: [], uv: [], wave: [] };
  quay(L, 230);
  // The land behind the apron (a little lower), out under the city.
  if (opts.city) box(L, -700, 700, -2, APRON_Z - 0.4, 70, 700, { color: LAND });
  else box(L, -230, 230, -2, APRON_Z - 0.4, 70, 160, { color: LAND });
  terminal(L);
  garage(L);
  for (let k = 0; k < 9; k += 1)
    person(L, -26 + k * 3.1 + h01(k, 9) * 1.2, 9 + h01(k, 8) * 3, k);
  if (opts.city) {
    skyline(L);
    tower(L);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(L.pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(L.col), 3));
  geo.setAttribute("aGlow", new BufferAttribute(new Float32Array(L.glow), 3));
  geo.setAttribute("aWin", new BufferAttribute(new Float32Array(L.win), 1));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(L.uv), 2));
  geo.setAttribute("aWave", new BufferAttribute(new Float32Array(L.wave), 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Where the lights fall on the water in front of the quay (x, length). */
export function waterGlowsOf(
  opts: TerminalOptions
): [number, number, number][] {
  const out: [number, number, number][] = [];
  // Under the lamp posts and the terminal's windows: warm streaks.
  for (let x = -215; x <= 215; x += 30) out.push([x, 60, 0.7]);
  for (let x = -85; x <= 55; x += 20) out.push([x, 90, 0.5]);
  if (opts.city) out.push([-150, 240, 0.55]);
  return out;
}
