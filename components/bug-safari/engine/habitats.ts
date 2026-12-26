/**
 * The six places and the player's own garden: ground, grass, plants and
 * light, all made in code. A place is a stage about 20 units wide, seen from
 * the front and a little above; bugs live in the middle strip.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { PlaceId } from "@/lib/bug-safari/bugs";
import {
  ball,
  disposeTree,
  fuse,
  joinStill,
  limb,
  limbGeometry,
  matte,
  paint,
  rng,
  shell,
  type Vec,
} from "./kit";
import type { SkyLook } from "./light";

export type SceneId = PlaceId | "garden";

export interface Hide {
  root: THREE.Group;
  /** What lifts (hinged at its back). */
  lid: THREE.Object3D;
  at: THREE.Vector3;
  /** 0 down, 1 lifted. */
  open: number;
  wantOpen: boolean;
}

/** Somewhere to rest: a flower for a flier, a web, a twig, a trunk. */
export interface Perch {
  at: THREE.Vector3;
  /** Which way the bug faces, and which way is up for it. */
  facing: THREE.Quaternion;
}

export interface Habitat {
  id: SceneId;
  group: THREE.Group;
  look: SkyLook;
  background: THREE.Color;
  exposure: number;
  /** Half the stage's width, and how far back and forward bugs go. */
  bounds: { x: number; back: number; front: number };
  /** The pond's middle and half-sizes, where there is one. */
  water: { x: number; z: number; rx: number; rz: number } | null;
  hides: Hide[];
  flowers: Perch[];
  /**
   * Everywhere a bug that sits still may hide, the easier spots first. Lots
   * of them, so nobody is ever twice in the same place.
   */
  perches: Partial<Record<string, Perch[]>>;
  update: (t: number, dt: number) => void;
  dispose: () => void;
}

interface Palette {
  look: SkyLook;
  background: string;
  fog: [string, number, number];
  sun: { color: string; power: number; at: Vec };
  sky: { color: string; ground: string; power: number };
  soil: [string, string, string];
  grass: string[];
  grassCount: number;
  grassHeight: number;
  exposure: number;
  backdrop: (g: CanvasRenderingContext2D, w: number, h: number) => void;
}

function bokeh(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: string[],
  count: number,
  seed: number,
  size = 1
) {
  const rand = rng(seed);
  for (let i = 0; i < count; i += 1) {
    const r = (12 + rand() * 46) * size;
    const x = rand() * w;
    const y = rand() * h;
    const c = g.createRadialGradient(x, y, r * 0.55, x, y, r);
    const color = colors[Math.floor(rand() * colors.length)];
    c.addColorStop(0, color);
    c.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
}

/** Soft, out-of-focus hills and trees behind the stage. */
function softHills(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  sky: [string, string],
  hills: string[],
  seed: number
) {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, sky[0]);
  s.addColorStop(0.62, sky[1]);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const rand = rng(seed);
  hills.forEach((color, i) => {
    const y = h * (0.46 + i * 0.13);
    g.filter = `blur(${10 - i * 2}px)`;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-20, h + 20);
    for (let x = -20; x <= w + 20; x += 40) {
      const bump =
        Math.sin(x * 0.006 + i * 2 + seed) * h * 0.05 +
        Math.sin(x * 0.021 + i * 5) * h * 0.025 +
        rand() * h * 0.02;
      g.lineTo(x, y - bump);
    }
    g.lineTo(w + 20, h + 20);
    g.fill();
  });
  g.filter = "none";
}

const PALETTES: Record<SceneId, Palette> = {
  meadow: {
    look: {
      top: "#7fbef0",
      horizon: "#fff0cf",
      ground: "#6f8a3a",
      sun: "#fff1cc",
      sunPower: 26,
    },
    background: "#cfe8ee",
    fog: ["#d9ebcb", 17, 40],
    sun: { color: "#ffe9bd", power: 3.4, at: [6, 10, 6] },
    sky: { color: "#d6ecff", ground: "#8a9a4a", power: 0.9 },
    soil: ["#6a8f42", "#83a653", "#527439"],
    grass: ["#5c9a2a", "#79b838", "#8fc94a", "#4d8526", "#a4cf55"],
    grassCount: 5200,
    grassHeight: 0.62,
    exposure: 0.95,
    backdrop: (g, w, h) => {
      softHills(
        g,
        w,
        h,
        ["#86c8f2", "#f6f1d6"],
        ["#a9cfa0", "#8cc06a", "#6fae48"],
        3
      );
      bokeh(
        g,
        w,
        h * 0.9,
        ["rgba(255,250,215,0.28)", "rgba(255,240,170,0.22)"],
        46,
        5
      );
    },
  },
  garden: {
    look: {
      top: "#8ec6f2",
      horizon: "#ffe6c4",
      ground: "#7a8f42",
      sun: "#ffe7b8",
      sunPower: 28,
    },
    background: "#ffe9cf",
    fog: ["#f6e6c4", 18, 42],
    sun: { color: "#ffdca6", power: 3.5, at: [8, 7, 5] },
    sky: { color: "#ffeedd", ground: "#8f9a4e", power: 0.95 },
    soil: ["#7d9f4c", "#9bb562", "#647f3c"],
    grass: ["#6aa531", "#85bd3f", "#a0cc52", "#588f2b"],
    grassCount: 4200,
    grassHeight: 0.42,
    exposure: 0.95,
    backdrop: (g, w, h) => {
      softHills(
        g,
        w,
        h,
        ["#9ccdf0", "#ffe3b8"],
        ["#d9c79a", "#a9c878", "#83b456"],
        8
      );
      bokeh(
        g,
        w,
        h,
        ["rgba(255,232,180,0.35)", "rgba(255,205,190,0.25)"],
        60,
        9
      );
    },
  },
  beach: {
    look: {
      top: "#5fb2ea",
      horizon: "#fff4dc",
      ground: "#cdb586",
      sun: "#fff3d2",
      sunPower: 28,
    },
    background: "#cfeaf2",
    fog: ["#cfe9ee", 20, 46],
    sun: { color: "#ffedc6", power: 3.3, at: [6, 10, 6] },
    sky: { color: "#dcefff", ground: "#d3bd90", power: 0.95 },
    soil: ["#dcc08c", "#ecd6a8", "#c8a86f"],
    grass: ["#a9b45e", "#c2c178", "#8da24c"],
    grassCount: 260,
    grassHeight: 0.6,
    exposure: 0.92,
    backdrop: (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h * 0.42);
      sky.addColorStop(0, "#74bdf0");
      sky.addColorStop(1, "#eef7f2");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      const sea = g.createLinearGradient(0, h * 0.4, 0, h);
      sea.addColorStop(0, "#5db4cf");
      sea.addColorStop(0.35, "#6fc6cf");
      sea.addColorStop(1, "#9bd9d2");
      g.fillStyle = sea;
      g.fillRect(0, h * 0.4, w, h);
      const rand = rng(21);
      g.strokeStyle = "rgba(255,255,255,0.35)";
      for (let i = 0; i < 90; i += 1) {
        const y = h * (0.42 + rand() ** 1.6 * 0.56);
        const x = rand() * w;
        g.lineWidth = 1 + (y / h) * 3;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 30 + rand() * 120, y);
        g.stroke();
      }
      bokeh(g, w, h * 0.4, ["rgba(255,255,255,0.5)"], 34, 4, 1.3);
    },
  },
  backyard: {
    look: {
      top: "#8fb4d6",
      horizon: "#f3f0dc",
      ground: "#5b4a30",
      sun: "#fff0cc",
      sunPower: 22,
    },
    background: "#cfe0dc",
    fog: ["#cfdcc4", 17, 40],
    sun: { color: "#ffe6b8", power: 3.2, at: [6, 9, 6] },
    sky: { color: "#d4e4f2", ground: "#77613f", power: 0.95 },
    soil: ["#6b5236", "#7d6344", "#4f3c26"],
    grass: ["#5c962f", "#74ac3c", "#4c7f29", "#8dbf4d"],
    grassCount: 1900,
    grassHeight: 0.45,
    exposure: 0.95,
    backdrop: (g, w, h) => {
      softHills(
        g,
        w,
        h,
        ["#a8c6dc", "#eef0e0"],
        ["#b9cfa8", "#8fb672", "#6d9a4c"],
        19
      );
      // Next door's fence, and a rainbow after the rain.
      g.filter = "blur(4px)";
      g.lineWidth = h * 0.022;
      [
        "#ef7a7a",
        "#f4a95c",
        "#f5dc6a",
        "#8fd07a",
        "#76b4e6",
        "#a78bd8",
      ].forEach((color, i) => {
        g.strokeStyle = color;
        g.globalAlpha = 0.5;
        g.beginPath();
        g.arc(w * 0.4, h * 0.95, h * (0.86 - i * 0.022), Math.PI, 0);
        g.stroke();
      });
      g.globalAlpha = 1;
      g.fillStyle = "rgba(196,160,118,0.95)";
      for (let x = 0; x < w; x += 34) g.fillRect(x, h * 0.56, 27, h * 0.5);
      g.fillRect(0, h * 0.62, w, 9);
      g.filter = "none";
      bokeh(g, w, h * 0.8, ["rgba(255,255,255,0.3)"], 50, 24);
    },
  },
  desert: {
    look: {
      top: "#5da4dc",
      horizon: "#ffe3bd",
      ground: "#b0683c",
      sun: "#fff0c8",
      sunPower: 30,
    },
    background: "#f4dcb8",
    fog: ["#f0cfa4", 19, 44],
    sun: { color: "#ffe2ae", power: 3.6, at: [6, 10, 6] },
    sky: { color: "#e4edf6", ground: "#c98a58", power: 0.9 },
    soil: ["#cf8a55", "#dd9f6b", "#b87343"],
    grass: ["#b8a45c", "#cdb974", "#998a48"],
    grassCount: 420,
    grassHeight: 0.5,
    exposure: 0.92,
    backdrop: (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
      sky.addColorStop(0, "#6db2e4");
      sky.addColorStop(1, "#ffe9c8");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      // Flat-topped red rocks, then dunes.
      const rand = rng(12);
      g.filter = "blur(3px)";
      for (let i = 0; i < 9; i += 1) {
        const x = (i / 9) * w + rand() * 60;
        const wide = 60 + rand() * 130;
        const tall = h * (0.12 + rand() * 0.2);
        const y = h * 0.62;
        g.fillStyle = ["#c9785a", "#bd6a4c", "#d68b66"][i % 3];
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 14, y - tall);
        g.lineTo(x + wide - 14, y - tall);
        g.lineTo(x + wide, y);
        g.fill();
      }
      g.filter = "blur(5px)";
      ["#e2a874", "#dc9b64", "#d08a54"].forEach((color, i) => {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(-20, h + 20);
        for (let x = -20; x <= w + 20; x += 30)
          g.lineTo(x, h * (0.6 + i * 0.12) + Math.sin(x * 0.007 + i * 2) * 14);
        g.lineTo(w + 20, h + 20);
        g.fill();
      });
      g.filter = "none";
    },
  },
  pond: {
    look: {
      top: "#6fb4e6",
      horizon: "#eef8f2",
      ground: "#3f6a55",
      sun: "#fff6da",
      sunPower: 24,
    },
    background: "#c8e6ea",
    fog: ["#cfe7dc", 17, 40],
    sun: { color: "#fff0cf", power: 3.2, at: [-6, 10, 5] },
    sky: { color: "#d4eefb", ground: "#5d8a6a", power: 0.95 },
    soil: ["#5f8449", "#789a5a", "#7a6d4e"],
    grass: ["#4f8f34", "#6bab42", "#86bf55", "#3f7a33"],
    grassCount: 3600,
    grassHeight: 0.75,
    exposure: 0.95,
    backdrop: (g, w, h) => {
      softHills(
        g,
        w,
        h,
        ["#8fd0ea", "#e8f6ea"],
        ["#9fd0b8", "#6fb58a", "#4f9a62"],
        12
      );
      bokeh(
        g,
        w,
        h,
        ["rgba(235,255,245,0.3)", "rgba(200,240,235,0.28)"],
        60,
        14
      );
    },
  },
  log: {
    look: {
      top: "#8fae78",
      horizon: "#ffe9b0",
      ground: "#4d3b22",
      sun: "#ffe2a0",
      sunPower: 24,
    },
    background: "#a9bd86",
    fog: ["#a7b780", 14, 34],
    sun: { color: "#ffdc96", power: 3.3, at: [5, 9, 6] },
    sky: { color: "#d8e6b0", ground: "#5c4526", power: 0.8 },
    soil: ["#6a5641", "#7d6850", "#4c3e30"],
    grass: ["#5f8a35", "#4a7430", "#7da046", "#6a5a2c"],
    grassCount: 1700,
    grassHeight: 0.4,
    exposure: 0.95,
    backdrop: (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h);
      s.addColorStop(0, "#6f8f4d");
      s.addColorStop(0.55, "#d3d491");
      s.addColorStop(1, "#6d7a3c");
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
      const rand = rng(4);
      for (let i = 0; i < 26; i += 1) {
        g.filter = `blur(${6 + rand() * 8}px)`;
        g.fillStyle = `rgba(66,50,28,${0.2 + rand() * 0.35})`;
        g.fillRect(rand() * w, -20, 16 + rand() * 46, h + 40);
      }
      g.filter = "none";
      bokeh(
        g,
        w,
        h * 0.7,
        ["rgba(255,245,170,0.42)", "rgba(200,225,110,0.4)"],
        100,
        21
      );
    },
  },
  night: {
    look: {
      top: "#24407e",
      horizon: "#6f93cc",
      ground: "#16263c",
      sun: "#dbe8ff",
      sunPower: 14,
    },
    background: "#16244a",
    fog: ["#1b2f56", 14, 36],
    sun: { color: "#c9dbff", power: 3.6, at: [-5, 9, 5] },
    sky: { color: "#9db8f2", ground: "#35588a", power: 1.7 },
    soil: ["#2d5a4c", "#3b6c58", "#1f4038"],
    grass: ["#2f6e58", "#3f8468", "#275a4a", "#54987a"],
    grassCount: 4200,
    grassHeight: 0.6,
    exposure: 1.05,
    backdrop: (g, w, h) => {
      softHills(
        g,
        w,
        h,
        ["#0d1a3e", "#3c5c9c"],
        ["#26447c", "#1d3a62", "#17324e"],
        6
      );
      const rand = rng(31);
      for (let i = 0; i < 150; i += 1) {
        g.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.7})`;
        g.beginPath();
        g.arc(rand() * w, rand() * h * 0.42, 0.7 + rand() * 1.5, 0, 7);
        g.fill();
      }
      const glow = g.createRadialGradient(
        w * 0.62,
        h * 0.36,
        20,
        w * 0.62,
        h * 0.36,
        170
      );
      glow.addColorStop(0, "rgba(255,250,225,0.9)");
      glow.addColorStop(0.2, "rgba(230,235,255,0.35)");
      glow.addColorStop(1, "rgba(200,215,255,0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#fffbe8";
      g.beginPath();
      g.ellipse(w * 0.62, h * 0.36, 24, 27, 0, 0, 7);
      g.fill();
      bokeh(g, w, h, ["rgba(140,180,255,0.12)"], 40, 33);
    },
  },
  jungle: {
    look: {
      top: "#5aa88a",
      horizon: "#eaffc8",
      ground: "#25502e",
      sun: "#fff2bf",
      sunPower: 24,
    },
    background: "#8fcfa0",
    fog: ["#8dc99a", 13, 34],
    sun: { color: "#fff0b8", power: 3.2, at: [4, 11, 5] },
    sky: { color: "#c8f2cf", ground: "#2d5a34", power: 0.9 },
    soil: ["#46663c", "#597c4a", "#5a4a36"],
    grass: ["#2f8a3e", "#46a34a", "#1f6f3a", "#6ab84e"],
    grassCount: 2600,
    grassHeight: 0.55,
    exposure: 0.95,
    backdrop: (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h);
      s.addColorStop(0, "#3f9068");
      s.addColorStop(0.5, "#b9e8a4");
      s.addColorStop(1, "#357a45");
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
      const rand = rng(17);
      for (let i = 0; i < 70; i += 1) {
        g.filter = `blur(${5 + rand() * 9}px)`;
        g.fillStyle = [
          "rgba(24,92,58,0.5)",
          "rgba(60,140,70,0.45)",
          "rgba(16,70,52,0.5)",
        ][i % 3];
        g.beginPath();
        g.ellipse(
          rand() * w,
          rand() * h,
          24 + rand() * 90,
          9 + rand() * 20,
          rand() * 3,
          0,
          7
        );
        g.fill();
      }
      g.filter = "none";
      bokeh(g, w, h * 0.8, ["rgba(240,255,190,0.35)"], 60, 18);
    },
  },
};

// ------------------------------------------------------------- the pieces

const wind = { value: 0 };

/** Curved blades that lean in the wind; one draw call for all of them. */
function grass(
  p: Palette,
  bounds: Habitat["bounds"],
  water: Habitat["water"],
  quality: number
): THREE.InstancedMesh {
  const blade = new THREE.BufferGeometry();
  const w = 0.034;
  const rows = [
    [0, w],
    [0.4, w * 0.85],
    [0.75, w * 0.5],
    [1, 0],
  ];
  const pos: number[] = [];
  const nor: number[] = [];
  const index: number[] = [];
  rows.forEach(([y, half]) => {
    const bend = y * y * 0.22;
    pos.push(-half, y, bend, half, y, bend);
    nor.push(-0.3, 0.8, 0.5, 0.3, 0.8, 0.5);
  });
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  blade.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  blade.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  blade.setIndex(index);
  const material = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float wind;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 root = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(wind * 1.6 + root.x * 0.7 + root.z * 0.9) * 0.10 + sin(wind * 3.7 + root.x * 2.1) * 0.035;
        transformed.x += sway * position.y * position.y;`
      )
      // Dark at the root, bright at the tip: free ground shadow.
      .replace(
        "#include <color_vertex>",
        "#include <color_vertex>\nvColor.rgb *= 0.55 + 0.6 * position.y;"
      );
  };
  const count = Math.round(p.grassCount * quality);
  const mesh = new THREE.InstancedMesh(blade, material, count);
  const rand = rng(77);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  let n = 0;
  let tries = 0;
  while (n < count && tries < count * 12) {
    tries += 1;
    const x = (rand() * 2 - 1) * (bounds.x + 7);
    const z = -11 + rand() * 17;
    // Tall at the back and in front corners, short where bugs walk.
    const inPlay = z > bounds.back - 0.3 && z < bounds.front + 0.4;
    const clump =
      Math.sin(x * 1.7 + Math.sin(z * 1.3) * 2) + Math.sin(z * 2.3 + x * 0.6);
    if (inPlay && (clump < 0.35 || rand() < 0.35)) continue;
    if (water) {
      const d =
        ((x - water.x) / water.rx) ** 2 + ((z - water.z) / water.rz) ** 2;
      if (d < 1.12) continue;
    }
    const back = Math.max(0, (bounds.back - z) / 5);
    const height =
      p.grassHeight *
      (inPlay ? 0.34 : 0.85 + back * 1.3) *
      (0.6 + rand() * 0.8);
    v.set(x, 0, z);
    e.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35);
    q.setFromEuler(e);
    s.set(1 + rand() * 0.9, height, height);
    mesh.setMatrixAt(n, m.compose(v, q, s));
    c.set(p.grass[Math.floor(rand() * p.grass.length)]);
    mesh.setColorAt(n, c);
    n += 1;
  }
  mesh.count = n;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

function ground(
  p: Palette,
  water: Habitat["water"],
  isNight: boolean
): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(64, 40, 128, 100);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const shade = new Float32Array(pos.count * 3).fill(1);
  const deep = new THREE.Color("#1d6a72");
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y =
      Math.sin(x * 0.5 + z * 0.3) * 0.03 + Math.sin(x * 1.3 - z * 0.9) * 0.018;
    // Rising ground behind, so the stage feels held.
    const isSea = water !== null && water.rx > 20;
    if (z < -7 && !isSea)
      y += Math.sin(x * 0.35) * 0.25 + ((-7 - z) / 10) * 0.5;
    if (water) {
      const d = Math.sqrt(
        ((x - water.x) / water.rx) ** 2 + ((z - water.z) / water.rz) ** 2
      );
      if (d < 1.2) y -= 0.85 * THREE.MathUtils.smoothstep(1.2 - d, 0, 0.6);
      const k = THREE.MathUtils.smoothstep(1.02 - d, 0, 0.45);
      shade.set(
        [1 + (deep.r - 1) * k, 1 + (deep.g - 1) * k, 1 + (deep.b - 1) * k],
        i * 3
      );
    }
    pos.setY(i, y);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(shade, 3));
  geometry.computeVertexNormals();
  const map = paint(1024, (g, w, h) => {
    g.fillStyle = p.soil[0];
    g.fillRect(0, 0, w, h);
    const rand = rng(9);
    for (let i = 0; i < 500; i += 1) {
      const r = 14 + rand() * 60;
      const x = rand() * w;
      const y = rand() * h;
      const c = g.createRadialGradient(x, y, 0, x, y, r);
      const color = new THREE.Color(p.soil[1 + Math.floor(rand() * 2)]);
      const rgb = `${Math.round(color.r ** (1 / 2.2) * 255)},${Math.round(color.g ** (1 / 2.2) * 255)},${Math.round(color.b ** (1 / 2.2) * 255)}`;
      c.addColorStop(0, `rgba(${rgb},0.4)`);
      c.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = c;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Crumbs, tiny leaves and pebbles.
    for (let i = 0; i < 5200; i += 1) {
      g.fillStyle = [
        "rgba(255,250,200,0.10)",
        "rgba(30,40,10,0.16)",
        "rgba(120,90,50,0.16)",
      ][i % 3];
      g.beginPath();
      g.ellipse(
        rand() * w,
        rand() * h,
        1 + rand() * 4,
        0.6 + rand() * 1.6,
        rand() * 3,
        0,
        7
      );
      g.fill();
    }
  });
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 2.1);
  const mesh = new THREE.Mesh(
    geometry,
    matte("#ffffff", {
      map,
      vertexColors: true,
      roughness: isNight ? 0.85 : 0.97,
    })
  );
  mesh.receiveShadow = true;
  return mesh;
}

interface FlowerLook {
  petals: number;
  color: string;
  tip: string;
  heart: string;
  radius: number;
  shape: "daisy" | "round" | "bell";
}

const FLOWERS: Record<string, FlowerLook> = {
  daisy: {
    petals: 15,
    color: "#ffffff",
    tip: "#f3f0ff",
    heart: "#f7b71d",
    radius: 0.42,
    shape: "daisy",
  },
  cosmos: {
    petals: 8,
    color: "#f77fb0",
    tip: "#ffc3dc",
    heart: "#f4b62c",
    radius: 0.46,
    shape: "round",
  },
  poppy: {
    petals: 5,
    color: "#ef4b2c",
    tip: "#ff8a4a",
    heart: "#2a1a1c",
    radius: 0.44,
    shape: "round",
  },
  violet: {
    petals: 7,
    color: "#8a63d8",
    tip: "#c3a5ff",
    heart: "#ffe07a",
    radius: 0.38,
    shape: "round",
  },
  moon: {
    petals: 6,
    color: "#dfe6ff",
    tip: "#ffffff",
    heart: "#c8f0a0",
    radius: 0.46,
    shape: "round",
  },
  hibiscus: {
    petals: 5,
    color: "#ff3f6e",
    tip: "#ff9a5a",
    heart: "#ffd94a",
    radius: 0.58,
    shape: "round",
  },
  orchid: {
    petals: 6,
    color: "#fbd3e6",
    tip: "#ffffff",
    heart: "#d8448a",
    radius: 0.5,
    shape: "round",
  },
};

/** One flower as a stem and a head; bugs rest on the head. */
function flower(name: string, height: number, seed: number) {
  const f = FLOWERS[name];
  const rand = rng(seed);
  const group = new THREE.Group();
  const lean = (rand() - 0.5) * 0.35;
  const top: Vec = [lean, height, 0.05];
  // Everything is one mesh coloured by its points: a meadow is many flowers.
  const parts: THREE.BufferGeometry[] = [];
  const dye = (
    geometry: THREE.BufferGeometry,
    from: string,
    to = from,
    along: (i: number) => number = () => 0
  ) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const count = flat.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const c0 = new THREE.Color(from);
    const c1 = new THREE.Color(to);
    const c = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      c.lerpColors(c0, c1, along(i));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    flat.deleteAttribute("uv");
    parts.push(flat);
  };
  const green = "#4f8a2e";
  dye(
    limbGeometry(
      [[0, 0, 0], [lean * 0.35, height * 0.5, 0.02], top],
      [0.032, 0.026, 0.022],
      6
    ),
    green
  );
  const shape = new THREE.Shape();
  const wide = f.shape === "daisy" ? 0.16 : 0.5;
  shape.moveTo(0, 0.08);
  shape.bezierCurveTo(-wide, 0.3, -wide * 1.2, 0.85, 0, 1);
  shape.bezierCurveTo(wide * 1.2, 0.85, wide, 0.3, 0, 0.08);
  const petal = new THREE.ShapeGeometry(shape, 7).toNonIndexed();
  const p = petal.attributes.position;
  const far: number[] = [];
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    far.push(y);
    p.setXYZ(
      i,
      x * f.radius,
      y * f.radius,
      (y * y * 0.34 - x * x * 0.9) * f.radius
    );
  }
  petal.computeVertexNormals();
  const head = new THREE.Object3D();
  head.position.set(...top);
  head.rotation.set(0.34, rand() * 6, (rand() - 0.5) * 0.3, "YXZ");
  head.updateMatrix();
  for (let i = 0; i < f.petals; i += 1) {
    const one = petal.clone();
    one.applyMatrix4(
      new THREE.Matrix4().makeRotationX(-Math.PI / 2 + 0.22 + (i % 2) * 0.09)
    );
    one.applyMatrix4(
      new THREE.Matrix4().makeRotationY((i / f.petals) * Math.PI * 2)
    );
    one.applyMatrix4(head.matrix);
    dye(one, f.color, f.tip, (k) => far[k]);
  }
  const heart = new THREE.SphereGeometry(1, 12, 8);
  heart.scale(f.radius * 0.27, 0.07, f.radius * 0.27);
  heart.translate(0, 0.03, 0);
  heart.applyMatrix4(head.matrix);
  dye(heart, f.heart);
  for (const s of [1, -1]) {
    const leaf = new THREE.SphereGeometry(1, 10, 6);
    leaf.scale(0.2, 0.012, 0.075);
    leaf.rotateZ(0.55 * s);
    leaf.translate(0.17 * s + lean * 0.3, height * (0.32 + rand() * 0.15), 0);
    dye(leaf, green);
  }
  const mesh = new THREE.Mesh(
    mergeGeometries(parts),
    matte("#ffffff", {
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.7,
    })
  );
  mesh.castShadow = true;
  group.add(mesh);
  return { group, top: new THREE.Vector3(...top) };
}

function rock(
  size: Vec,
  color: string,
  seed: number,
  moss = false
): THREE.Mesh {
  const geometry = new THREE.IcosahedronGeometry(1, 4);
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  const colors = new Float32Array(p.count * 3);
  const stone = new THREE.Color(color);
  const green = new THREE.Color("#7fa03c");
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const bump =
      Math.sin(v.x * 2.7 + seed) * 0.09 +
      Math.sin(v.y * 3.9 + seed * 2) * 0.07 +
      Math.sin(v.z * 3.3 + v.x * 4.1 + seed) * 0.06;
    c.copy(stone).offsetHSL(0, 0, Math.sin(v.x * 9 + v.z * 7 + seed) * 0.03);
    if (moss && v.y + bump * 2 > 0.45) c.lerp(green, 0.85);
    colors.set([c.r, c.g, c.b], i * 3);
    v.multiplyScalar(1 + bump);
    p.setXYZ(i, v.x * size[0], Math.max(-0.2, v.y) * size[1], v.z * size[2]);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    matte("#ffffff", { vertexColors: true, roughness: 0.92 })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A broad leaf lying on the ground, veined and gently curled. */
function broadLeaf(length: number, width: number, from: string, to: string) {
  const geometry = new THREE.PlaneGeometry(width, length, 14, 24);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const v = p.getY(i) / length + 0.5;
    const u = p.getX(i) / (width / 2);
    const half = Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.02)) ** 0.75;
    p.setXYZ(
      i,
      ((u * width) / 2) * half,
      p.getY(i),
      0.1 +
        Math.sin(v * Math.PI) * 0.2 -
        u * u * half * 0.1 +
        Math.sin(v * 22) * 0.012 * Math.abs(u)
    );
  }
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    matte("#ffffff", {
      side: THREE.DoubleSide,
      roughness: 0.55,
      map: paint(256, (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w, h);
        c.addColorStop(0, from);
        c.addColorStop(1, to);
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(255,255,220,0.35)";
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(w / 2, 0);
        g.lineTo(w / 2, h);
        g.stroke();
        g.lineWidth = 2;
        for (let i = 1; i < 12; i += 1)
          for (const s of [-1, 1]) {
            g.beginPath();
            g.moveTo(w / 2, (h * i) / 12);
            g.quadraticCurveTo(
              w * (0.5 + s * 0.25),
              (h * i) / 12 - 6,
              w * (0.5 + s * 0.5),
              (h * i) / 12 - 32
            );
            g.stroke();
          }
      }),
    })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function mushroom(height: number, color: string, seed: number) {
  const group = new THREE.Group();
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    shell("#ffffff", {
      roughness: 0.45,
      clearcoat: 0.4,
      side: THREE.DoubleSide,
      map: paint(128, (g, w, h) => {
        g.fillStyle = color;
        g.fillRect(0, 0, w, h);
        const rand = rng(seed);
        g.fillStyle = "#fff6e6";
        for (let i = 0; i < 15; i += 1) {
          g.beginPath();
          g.ellipse(
            rand() * w,
            h * (0.52 + rand() * 0.42),
            4 + rand() * 5,
            2 + rand() * 3,
            0,
            0,
            7
          );
          g.fill();
        }
      }),
    })
  );
  cap.scale.set(height * 0.52, height * 0.42, height * 0.52);
  cap.position.y = height * 0.72;
  cap.castShadow = true;
  group.add(
    limb(
      [
        [0, 0, 0],
        [0.02, height * 0.74, 0],
      ],
      [height * 0.13, height * 0.1],
      matte("#f3e6cd")
    ),
    cap
  );
  return group;
}

function fern(size: number, color: string, seed: number): THREE.Group {
  const group = new THREE.Group();
  const rand = rng(seed);
  const material = matte(color, { side: THREE.DoubleSide, roughness: 0.75 });
  const shape = new THREE.Shape();
  // One frond: a stem with leaflets, cut from one sheet.
  shape.moveTo(0, 0);
  const N = 13;
  for (let i = 0; i < N; i += 1) {
    const t = i / N;
    const w = 0.24 * Math.sin(Math.PI * (0.12 + t * 0.86));
    shape.lineTo(0.012, t);
    shape.lineTo(w, t + 0.05);
    shape.lineTo(0.012, t + 0.055);
  }
  shape.lineTo(0, 1);
  for (let i = N - 1; i >= 0; i -= 1) {
    const t = i / N;
    const w = 0.24 * Math.sin(Math.PI * (0.12 + t * 0.86));
    shape.lineTo(-0.012, t + 0.055);
    shape.lineTo(-w, t + 0.05);
    shape.lineTo(-0.012, t);
  }
  const geometry = new THREE.ShapeGeometry(shape);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const y = p.getY(i);
    p.setXYZ(
      i,
      p.getX(i),
      y * (1 - y * 0.25),
      -y * y * 0.62 + Math.abs(p.getX(i)) * 0.1
    );
  }
  geometry.computeVertexNormals();
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const frond = new THREE.Mesh(geometry, material);
    const s = size * (0.75 + rand() * 0.4);
    frond.scale.setScalar(s);
    frond.rotation.set(
      -0.35 - rand() * 0.3,
      (i / count) * Math.PI * 2 + rand() * 0.4,
      0,
      "YXZ"
    );
    frond.castShadow = true;
    group.add(frond);
  }
  return group;
}

function bark(seed: number, light = "#8a6540", dark = "#4d3520") {
  return matte("#ffffff", {
    roughness: 0.95,
    map: paint(
      256,
      (g, w, h) => {
        g.fillStyle = light;
        g.fillRect(0, 0, w, h);
        const rand = rng(seed);
        for (let i = 0; i < 260; i += 1) {
          g.strokeStyle = i % 3 ? dark : "rgba(200,165,115,0.4)";
          g.globalAlpha = 0.25 + rand() * 0.4;
          g.lineWidth = 1 + rand() * 5;
          const x = rand() * w;
          const y = rand() * h;
          g.beginPath();
          g.moveTo(x, y);
          g.bezierCurveTo(
            x + 5,
            y + 20,
            x - 6,
            y + 40,
            x + (rand() - 0.5) * 10,
            y + 40 + rand() * 60
          );
          g.stroke();
        }
        g.globalAlpha = 1;
      },
      512
    ),
  });
}

const FLAT = new THREE.Quaternion();

const UP = new THREE.Vector3(0, 1, 0);

/** Sitting on something: head toward `ahead`, feet away from `out`. */
function sitting(
  at: THREE.Vector3,
  ahead: THREE.Vector3,
  out: THREE.Vector3
): Perch {
  const z = ahead.clone().normalize();
  const x = out.clone().cross(z).normalize();
  const y = z.clone().cross(x);
  return {
    at,
    facing: new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(x, y, z)
    ),
  };
}

/** Along a stem from a to b, `k` of the way, on the side `out` points to. */
function along(a: Vec, b: Vec, k: number, out: Vec, gap: number): Perch {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const side = new THREE.Vector3(...out).normalize();
  return sitting(
    from.clone().lerp(to, k).addScaledVector(side, gap),
    to.clone().sub(from),
    side
  );
}

/** Head up on a tree's bark, `turn` round from the side that faces us. */
function onTrunk(
  tree: { x: number; z: number; r: number },
  y: number,
  turn: number,
  lean: number
): Perch {
  const out = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn));
  const r = tree.r * (1 - (y + 0.3) * 0.033) - 0.05;
  return sitting(
    new THREE.Vector3(tree.x + out.x * r, y, tree.z + out.z * r),
    UP.clone().applyAxisAngle(out, lean),
    out
  );
}

/** The same perches on something that was put down and turned. */
function placed(
  perches: Perch[],
  x: number,
  z: number,
  turn: number,
  scale = 1
): Perch[] {
  const q = new THREE.Quaternion().setFromAxisAngle(UP, turn);
  return perches.map(({ at, facing }) => ({
    at: at
      .clone()
      .multiplyScalar(scale)
      .applyQuaternion(q)
      .add(new THREE.Vector3(x, 0, z)),
    facing: q.clone().multiply(facing),
  }));
}

/** A forked branch stuck in the ground, and where a thin bug may lie on it. */
function twigBranch(isGreen: boolean, seed: number) {
  const branch = new THREE.Group();
  const twig = isGreen
    ? matte("#6f9a4a", { roughness: 0.7 })
    : bark(seed, "#8d6e45", "#5a4024");
  const fork: Vec[] = [
    [0, 0, 0],
    [0.35, 1.3, 0.1],
    [1.4, 1.95, 0.25],
    [2.7, 2.2, 0.2],
  ];
  const left: Vec[] = [
    [0.35, 1.3, 0.1],
    [-0.3, 2.1, 0.1],
    [-0.5, 2.8, 0.2],
  ];
  const thick = isGreen ? 0.7 : 1;
  branch.add(
    limb(
      fork,
      [0.13, 0.1, 0.07, 0.03].map((r) => r * thick),
      twig
    ),
    limb(
      left,
      [0.08, 0.05, 0.02].map((r) => r * thick),
      twig
    ),
    limb(
      [
        [1.4, 1.95, 0.25],
        [1.75, 2.6, 0.3],
      ],
      [0.05, 0.02],
      twig
    )
  );
  const leafMat = matte("#7fb03c", { side: THREE.DoubleSide });
  for (const [x, y] of [
    [-0.5, 2.8],
    [1.8, 2.65],
    [2.75, 2.25],
    [2.1, 1.98],
  ]) {
    const leaf = ball([0.24, 0.02, 0.12], [x + 0.12, y, 0.25], leafMat, true);
    leaf.rotation.z = -0.5;
    branch.add(leaf);
  }
  const spots = [
    along(fork[1], fork[2], 0.65, [-0.3, 0.75, 0.6], 0.02),
    along(fork[2], fork[3], 0.4, [0, 0.8, 0.6], 0),
    along(fork[0], fork[1], 0.6, [0.6, 0, 0.8], 0.06),
    along(left[1], left[0], 0.35, [-0.5, 0, 0.85], 0.02),
  ];
  return { branch, spots };
}

function hideAt(lid: THREE.Object3D, x: number, z: number, dirt: string): Hide {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  const patch = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 28),
    matte(dirt, { roughness: 1 })
  );
  patch.rotation.x = -Math.PI / 2;
  patch.position.y = 0.045;
  patch.receiveShadow = true;
  // The lid turns about its back edge.
  const hinge = new THREE.Group();
  hinge.position.set(0, 0, -0.62);
  lid.position.z += 0.62;
  hinge.add(lid);
  root.add(patch, hinge);
  return {
    root,
    lid: hinge,
    at: new THREE.Vector3(x, 0, z + 0.05),
    open: 0,
    wantOpen: false,
  };
}

// ------------------------------------------------------------- the places

export function buildHabitat(id: SceneId, quality: number): Habitat {
  const p = PALETTES[id];
  const group = new THREE.Group();
  const bounds = { x: 9, back: -3.4, front: 2.6 };
  const water =
    id === "pond"
      ? { x: 0.4, z: -0.7, rx: 7.2, rz: 3.0 }
      : id === "beach"
        ? // The sea: a curve so wide it reads as a shoreline.
          { x: 0, z: -25.5, rx: 40, rz: 20.2 }
        : id === "garden"
          ? { x: 6.4, z: -1.9, rx: 2.2, rz: 1.15 }
          : null;
  const isNight = id === "night";

  const sun = new THREE.DirectionalLight(p.sun.color, p.sun.power);
  sun.position.set(...p.sun.at);
  sun.castShadow = true;
  sun.shadow.mapSize.set(
    quality > 0.8 ? 2048 : 1024,
    quality > 0.8 ? 1024 : 1024
  );
  const cam = sun.shadow.camera;
  cam.left = -13;
  cam.right = 13;
  cam.top = 9;
  cam.bottom = -8;
  cam.near = 1;
  cam.far = 30;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  group.add(
    sun,
    new THREE.HemisphereLight(p.sky.color, p.sky.ground, p.sky.power)
  );

  const backdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 9, 40, 1, true, Math.PI - 1.35, 2.7),
    new THREE.MeshBasicMaterial({
      map: paint(2048, p.backdrop, 340),
      side: THREE.BackSide,
      fog: false,
      toneMapped: false,
    })
  );
  backdrop.position.set(0, 3.2, 5);
  group.add(
    backdrop,
    ground(p, water, isNight),
    grass(p, bounds, water, quality)
  );

  const flowers: Perch[] = [];
  const hides: Hide[] = [];
  const perches: Habitat["perches"] = {};
  const swaying: { node: THREE.Object3D; phase: number; base: number }[] = [];
  const tickers: ((t: number, dt: number) => void)[] = [];

  const plant = (
    name: string,
    x: number,
    z: number,
    h: number,
    seed: number
  ) => {
    const f = flower(name, h, seed);
    f.group.position.set(x, 0, z);
    group.add(f.group);
    const at = f.top.clone().add(f.group.position);
    at.y += 0.08;
    flowers.push({ at, facing: FLAT });
    swaying.push({ node: f.group, phase: seed, base: 0 });
  };
  const put = (
    node: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    turn = 0
  ) => {
    node.position.set(x, y, z);
    node.rotation.y = turn;
    group.add(node);
    return node;
  };
  const addHide = (lid: THREE.Object3D, x: number, z: number, dirt: string) => {
    const hide = hideAt(lid, x, z, dirt);
    hides.push(hide);
    group.add(hide.root);
  };
  const scatter = (
    names: string[],
    count: number,
    seed: number,
    tall: number
  ) => {
    const rand = rng(seed);
    for (let i = 0; i < count; i += 1) {
      const x =
        -bounds.x -
        1.5 +
        ((i + 0.2 + rand() * 0.6) / count) * (bounds.x * 2 + 3);
      const z = i % 6 === 0 ? 2.5 + rand() * 0.5 : -2.3 - rand() * 2.4;
      if (water) {
        const d =
          ((x - water.x) / water.rx) ** 2 + ((z - water.z) / water.rz) ** 2;
        if (d < 1.15) continue;
      }
      const front = z > 0 ? 0.45 : 1;
      plant(
        names[Math.floor(rand() * names.length)],
        x,
        z,
        (tall + rand() * 0.6) * front,
        i + seed
      );
    }
  };

  if (id === "meadow") {
    scatter(["daisy", "cosmos", "poppy", "violet", "daisy"], 20, 5, 0.95);
    addHide(rock([0.8, 0.5, 0.66], "#a39c8c", 1.5), -4.4, 0.6, "#5a4326");
    addHide(broadLeaf(1.7, 1.15, "#7fb23a", "#4f8a2a"), 4.6, 0.9, "#5a4326");
    put(rock([1.3, 0.9, 1], "#a8a294", 4, true), -9.6, 0, -4.4);
    // Tall green stems, for somebody tall and green.
    perches.mantis = [
      [3.1, -1.7, 0.2],
      [-3.3, -1.5, 2.7],
      [7.4, -0.9, 2.9],
      [-8, -0.4, 0.3],
    ].flatMap(([x, z, turn], i) => {
      const { branch, spots } = twigBranch(true, i);
      branch.scale.setScalar(0.72);
      put(branch, x, 0, z, turn);
      return placed(spots.slice(0, 3), x, z, turn, 0.72);
    });
    put(rock([0.9, 0.6, 0.7], "#b0a898", 6), 8.6, 0, -4.6);
  }

  if (id === "garden") {
    scatter(
      ["daisy", "cosmos", "poppy", "violet", "cosmos", "daisy"],
      26,
      41,
      0.9
    );
    // A bug hotel: a little house of tubes and sticks.
    const hotel = new THREE.Group();
    const wood = bark(3, "#c08a52", "#7d5330");
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.9, 0.7),
      matte("#6b4526")
    );
    box.position.y = 1.25;
    hotel.add(box);
    for (const s of [1, -1]) {
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.12, 1.1),
        matte("#b5472f", { roughness: 0.7 })
      );
      roof.position.set(0.66 * s, 2.55, 0);
      roof.rotation.z = -0.62 * s;
      roof.castShadow = true;
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.85), wood);
      side.position.set(1.18 * s, 1.22, 0);
      side.castShadow = true;
      hotel.add(roof, side);
    }
    for (const y of [0.3, 0.92, 1.55, 2.18]) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.08, 0.85),
        wood
      );
      shelf.position.y = y;
      shelf.castShadow = true;
      hotel.add(shelf);
    }
    const tube = new THREE.CylinderGeometry(1, 1, 1, 14);
    tube.rotateX(Math.PI / 2);
    const rand = rng(6);
    const ends = ["#e2bd7e", "#c9965a", "#b5cc7a", "#d8a86c"].map((c) =>
      matte(c)
    );
    const hole = matte("#2c1a0e");
    for (let row = 0; row < 3; row += 1)
      for (let i = 0; i < 9; i += 1)
        for (let k = 0; k < 2; k += 1) {
          const r = 0.105 + rand() * 0.02;
          const x = -1 + i * 0.25 + (k ? 0.12 : 0);
          const y = 0.47 + row * 0.63 + k * 0.23;
          if (x > 1.08) continue;
          const end = new THREE.Mesh(tube, ends[Math.floor(rand() * 4)]);
          end.scale.set(r, r, 0.75);
          end.position.set(x, y, 0.03);
          const dark = new THREE.Mesh(tube, hole);
          dark.scale.set(r * 0.55, r * 0.55, 0.762);
          dark.position.copy(end.position);
          hotel.add(end, dark);
        }
    for (const s of [1, -1])
      hotel.add(
        limb(
          [
            [0.95 * s, 0, 0],
            [0.95 * s, 0.35, 0],
          ],
          [0.09, 0.09],
          wood
        )
      );
    put(fuse(hotel), -5.6, 0, -4.1, 0.28);
    put(rock([1.1, 0.7, 0.9], "#b0a898", 3, true), 9.4, 0, -3.4);
  }

  if (water) {
    const surface = new THREE.Mesh(
      new THREE.CircleGeometry(1, 96),
      new THREE.MeshPhysicalMaterial({
        color: id === "pond" ? "#4fa8a8" : "#69b6c0",
        roughness: 0.06,
        metalness: 0.1,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      })
    );
    const ripple = { value: 0 };
    const mat = surface.material as THREE.MeshPhysicalMaterial;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.ripple = ripple;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vPond;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvPond = position.xy;"
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec2 vPond;\nuniform float ripple;"
        )
        .replace(
          "#include <normal_fragment_maps>",
          `vec2 q = vPond * vec2(26.0, 12.0);
          float a = cos(q.x + ripple * 1.1 + sin(q.y * 0.8)) + 0.6 * cos(q.x * 1.9 - q.y * 1.4 - ripple * 1.7);
          float b = cos(q.y * 1.2 - ripple * 0.9 + sin(q.x * 0.7)) + 0.6 * cos(q.y * 2.3 + q.x + ripple * 1.4);
          normal = normalize(normal + (viewMatrix * vec4(a * 0.045, 0.0, b * 0.045, 0.0)).xyz);`
        );
    };
    surface.rotation.x = -Math.PI / 2;
    surface.scale.set(water.rx * 1.18, water.rz * 1.18, 1);
    surface.position.set(water.x, -0.09, water.z);
    surface.receiveShadow = true;
    surface.renderOrder = 2;
    group.add(surface);
    tickers.push((t) => {
      ripple.value = t;
    });
  }

  if (id === "pond" && water) {
    const pad = (x: number, z: number, r: number, turn: number) => {
      const lily = new THREE.Mesh(
        new THREE.CircleGeometry(r, 40, 0.16, Math.PI * 2 - 0.32),
        matte("#ffffff", {
          roughness: 0.45,
          side: THREE.DoubleSide,
          map: paint(128, (g, w, h) => {
            const c = g.createRadialGradient(
              w / 2,
              h / 2,
              0,
              w / 2,
              h / 2,
              w / 2
            );
            c.addColorStop(0, "#8fc84e");
            c.addColorStop(1, "#4a9444");
            g.fillStyle = c;
            g.fillRect(0, 0, w, h);
            g.strokeStyle = "rgba(225,250,170,0.4)";
            g.lineWidth = 1.6;
            for (let i = 0; i < 16; i += 1) {
              g.beginPath();
              g.moveTo(w / 2, h / 2);
              g.lineTo(
                w / 2 + Math.cos(i * 0.393) * w,
                h / 2 + Math.sin(i * 0.393) * w
              );
              g.stroke();
            }
          }),
        })
      );
      lily.rotation.set(-Math.PI / 2, 0, turn);
      lily.position.set(x, -0.05, z);
      lily.castShadow = true;
      lily.receiveShadow = true;
      lily.renderOrder = 3;
      group.add(lily);
      tickers.push((t) => {
        lily.position.y = -0.05 + Math.sin(t * 1.1 + x) * 0.012;
      });
      flowers.push({ at: new THREE.Vector3(x, -0.02, z), facing: FLAT });
    };
    pad(-3.6, -1.4, 0.8, 0.4);
    pad(-2.5, -2.2, 0.6, 2);
    pad(3.3, -2.0, 0.85, 1);
    pad(4.6, -1.0, 0.65, 3);
    pad(-0.4, -2.6, 0.55, 4);
    pad(1.6, 0.6, 0.6, 5);
    for (const [x, z, s] of [
      [-2.95, -1.45, 1],
      [3.9, -1.7, 1.1],
    ]) {
      const bloom = new THREE.Group();
      const petalMat = matte("#ffd9ea", {
        side: THREE.DoubleSide,
        roughness: 0.6,
      });
      for (let ring = 0; ring < 3; ring += 1)
        for (let i = 0; i < 8; i += 1) {
          const petal = ball([0.085, 0.022, 0.24], [0, 0, 0], petalMat, true);
          const a = (i / 8) * Math.PI * 2 + ring * 0.4;
          const tilt = 0.35 + ring * 0.42;
          petal.position.set(
            Math.sin(a) * 0.17 * (1 - ring * 0.18),
            0.06 + ring * 0.05,
            Math.cos(a) * 0.17 * (1 - ring * 0.18)
          );
          petal.rotation.set(-tilt, a, 0, "YXZ");
          bloom.add(petal);
        }
      bloom.add(ball([0.08, 0.06, 0.08], [0, 0.13, 0], matte("#f7c12c"), true));
      bloom.scale.setScalar(s);
      put(fuse(bloom), x, -0.02, z);
      flowers.push({ at: new THREE.Vector3(x, 0.24, z), facing: FLAT });
    }
    const rand = rng(8);
    const reed = matte("#5f9a3c");
    const brown = matte("#6b3f1f", { roughness: 1 });
    for (let i = 0; i < 34; i += 1) {
      const isLeft = i % 2 === 0;
      const x = (isLeft ? -7.4 : 7.9) + (rand() - 0.5) * 3.6;
      const z = -3.6 + rand() * 1.7;
      const h = 1.8 + rand() * 1.5;
      const lean = (rand() - 0.5) * 0.5;
      const stalk = new THREE.Group();
      stalk.add(
        limb(
          [
            [0, 0, 0],
            [lean * 0.4, h * 0.55, 0],
            [lean, h, 0],
          ],
          [0.035, 0.028, 0.012],
          reed
        )
      );
      if (i % 3 === 0)
        stalk.add(
          limb(
            [
              [lean * 0.92, h - 0.12, 0],
              [lean * 1.04, h + 0.34, 0],
            ],
            [0.085, 0.085],
            brown
          )
        );
      put(stalk, x, 0, z);
      swaying.push({ node: stalk, phase: i, base: 0 });
      if (i % 5 === 0)
        flowers.push({
          at: new THREE.Vector3(x + lean, h + (i % 3 ? 0.02 : 0.42), z),
          facing: FLAT,
        });
    }
    addHide(rock([0.8, 0.45, 0.62], "#8c9490", 7, true), -5.4, 2.35, "#4d4230");
    addHide(rock([0.72, 0.42, 0.6], "#9a9a90", 9), 5.2, 2.4, "#4d4230");
    addHide(broadLeaf(1.6, 1.1, "#7aa644", "#4c7f3a"), 0.2, 2.75, "#4d4230");
    put(rock([1.1, 0.7, 0.9], "#8a918c", 3, true), 9.6, 0, -1.2);
  }

  if (id === "beach" && water) {
    // Two lines of foam that creep up the sand and slide back.
    for (const k of [0, 1]) {
      const foam = new THREE.Mesh(
        new THREE.RingGeometry(1.082, 1.088, 200, 1, 0.9, Math.PI - 1.8),
        new THREE.MeshBasicMaterial({
          color: "#ffffff",
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      foam.rotation.x = Math.PI / 2;
      foam.renderOrder = 3;
      group.add(foam);
      tickers.push((t) => {
        const wave = Math.sin(t * 0.6 + k * 1.9);
        const s = 1 - k * 0.035 + wave * 0.006;
        foam.scale.set(water.rx * s, water.rz * s, 1);
        foam.position.set(water.x, -0.055 + wave * 0.02, water.z);
        (foam.material as THREE.MeshBasicMaterial).opacity = 0.5 + wave * 0.25;
      });
    }
    addHide(rock([0.8, 0.5, 0.66], "#9a9488", 2.5), -3.6, 1.1, "#a98a58");
    addHide(rock([0.75, 0.46, 0.7], "#b3a794", 5.5), 4.2, 0.7, "#a98a58");
    put(rock([1.4, 0.9, 1], "#8f8b84", 4), -8.6, -0.1, -3);
    put(rock([1, 0.55, 0.8], "#a39d92", 7), 8.4, -0.1, -2.6);
    put(rock([0.5, 0.3, 0.4], "#a39d92", 9), 7.1, 0, -1.9);
    // Driftwood, washed grey.
    put(
      limb(
        [
          [-1.7, 0.12, 0.1],
          [-0.6, 0.2, 0],
          [0.7, 0.17, 0.12],
          [1.8, 0.3, -0.1],
        ],
        [0.12, 0.17, 0.15, 0.06],
        bark(8, "#c9bba2", "#8d7f69")
      ),
      1.4,
      0,
      -1.1,
      0.2
    );
    // Shells and a starfish, left by the tide.
    const rand = rng(33);
    const pinks = ["#f6d9c4", "#f3b9a6", "#fff1df", "#e3b98c"].map((c) =>
      matte(c, { roughness: 0.5, side: THREE.DoubleSide })
    );
    const fan = new THREE.SphereGeometry(
      1,
      22,
      10,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2
    );
    const fp = fan.attributes.position;
    for (let i = 0; i < fp.count; i += 1) {
      const a = Math.atan2(fp.getZ(i), fp.getX(i));
      const rib = 1 + Math.sin(a * 11) * 0.05;
      fp.setXYZ(
        i,
        fp.getX(i) * rib,
        fp.getY(i) * 0.36 * rib,
        fp.getZ(i) * rib * (fp.getZ(i) < 0 ? 0.6 : 1)
      );
    }
    fan.computeVertexNormals();
    for (let i = 0; i < 26; i += 1) {
      const one = new THREE.Mesh(fan, pinks[i % 4]);
      one.scale.setScalar(0.07 + rand() * 0.1);
      one.castShadow = true;
      put(one, (rand() - 0.5) * 18, 0.03, -1 + rand() * 4.2, rand() * 6);
    }
    const star = new THREE.Group();
    const orange = matte("#ea7a3c", { roughness: 0.8 });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      star.add(
        limb(
          [
            [0, 0.05, 0],
            [Math.cos(a) * 0.2, 0.045, Math.sin(a) * 0.2],
            [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4],
          ],
          [0.1, 0.07, 0.025],
          orange
        )
      );
    }
    put(fuse(star), -0.9, 0.02, 2.2, 0.4);
  }

  if (id === "log") {
    const wood = bark(11);
    const log = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.1, 10, 36, 12, true),
      wood
    );
    const tp = trunk.geometry.attributes.position;
    for (let i = 0; i < tp.count; i += 1) {
      const k =
        1 +
        Math.sin(tp.getY(i) * 1.7) * 0.05 +
        Math.sin(Math.atan2(tp.getZ(i), tp.getX(i)) * 6) * 0.03;
      tp.setX(i, tp.getX(i) * k);
      tp.setZ(i, tp.getZ(i) * k);
    }
    trunk.geometry.computeVertexNormals();
    trunk.rotation.z = Math.PI / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    const cut = new THREE.Mesh(
      new THREE.CircleGeometry(1.08, 40),
      matte("#ffffff", {
        map: paint(256, (g, w, h) => {
          g.fillStyle = "#d3a56a";
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "rgba(120,75,35,0.6)";
          for (let r = 8; r < 128; r += 9) {
            g.lineWidth = 2 + (r % 4);
            g.beginPath();
            g.ellipse(w / 2 + 6, h / 2, r, r * 0.96, 0, 0, 7);
            g.stroke();
          }
        }),
      })
    );
    cut.rotation.y = Math.PI / 2;
    cut.position.x = 5;
    log.add(trunk, cut);
    const moss = matte("#7fa33a", { roughness: 1 });
    const rand = rng(23);
    for (let i = 0; i < 34; i += 1) {
      const x = -4.6 + rand() * 9;
      const a = -0.6 + rand() * 1.3;
      log.add(
        ball(
          [0.3 + rand() * 0.35, 0.09, 0.2 + rand() * 0.2],
          [x, Math.cos(a) * 0.98, Math.sin(a) * 0.98],
          moss,
          true
        )
      );
    }
    // Shelf mushrooms on its side.
    for (let i = 0; i < 7; i += 1) {
      const shelf = ball(
        [0.34 - i * 0.02, 0.07, 0.24],
        [-3 + (i % 4) * 0.55, 0.45 - Math.floor(i / 4) * 0.4, 0.95],
        shell(i % 2 ? "#e2a35a" : "#d4823c", { clearcoat: 0.2, roughness: 0.6 })
      );
      log.add(shelf);
    }
    put(fuse(log), 0.4, 0.86, -3.5, 0.06);
    // Last autumn's leaves.
    const litter = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 5),
      matte("#ffffff", { roughness: 0.9 }),
      420
    );
    const m = new THREE.Matrix4();
    const e = new THREE.Euler();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const tones = [
      "#a8622e",
      "#c98a3e",
      "#7d4a28",
      "#b5762f",
      "#8f5a3a",
      "#6b7a35",
    ];
    for (let i = 0; i < 420; i += 1) {
      e.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
      m.compose(
        new THREE.Vector3((rand() * 2 - 1) * 15, 0.05, -10 + rand() * 15),
        q.setFromEuler(e),
        new THREE.Vector3(0.16 + rand() * 0.14, 0.012, 0.09 + rand() * 0.06)
      );
      litter.setMatrixAt(i, m);
      litter.setColorAt(i, c.set(tones[i % tones.length]));
    }
    litter.receiveShadow = true;
    litter.frustumCulled = false;
    group.add(litter);
    for (const [x, z, h, c, s] of [
      [-6.4, -1.9, 1.15, "#d8452f", 2],
      [-7.1, -1.5, 0.75, "#d8452f", 3],
      [-5.9, -1.4, 0.55, "#e25a3a", 4],
      [6.5, -2.0, 0.9, "#c98f4a", 5],
      [7.1, -1.6, 0.6, "#c98f4a", 6],
    ] as [number, number, number, string, number][]) {
      put(mushroom(h, c, s), x, 0, z);
      flowers.push({ at: new THREE.Vector3(x, h * 1.13, z), facing: FLAT });
    }
    put(fern(2.2, "#4f8f38", 3), -8.7, 0, -3.8);
    put(fern(2.0, "#5a9a3c", 5), 8.4, 0, -3.9);
    put(fern(1.2, "#6aa544", 7), 9.2, 0, 0.4);
    addHide(rock([0.8, 0.48, 0.66], "#8f8a7c", 2, true), -3.4, 0.7, "#3b2a18");
    addHide(broadLeaf(1.8, 1.25, "#c9762c", "#a5521f"), 0.6, 1.5, "#3b2a18");
    addHide(rock([0.72, 0.42, 0.6], "#9b9284", 5, true), 4.3, 0.4, "#3b2a18");
    // Twiggy branches. One of them has a twig too many.
    perches.stickinsect = [
      [5.1, -1.6, 0.12, 1],
      [-8.4, -0.5, 0.35, 0.85],
      [8.6, 0.6, 2.75, 0.75],
      [-0.6, -2.1, 0.5, 0.62],
      [-5.4, -2.0, 2.6, 1.08],
    ].flatMap(([x, z, turn, scale], i) => {
      const { branch, spots } = twigBranch(false, i + 5);
      branch.scale.setScalar(scale);
      put(branch, x, 0, z, turn);
      return placed(spots, x, z, turn, scale);
    });
  }

  if (id === "night") {
    scatter(["moon", "violet", "moon", "daisy"], 15, 61, 0.9);
    const trees = [
      { x: 6.9, z: -2.9, r: 1.35 },
      { x: -8.1, z: -3.2, r: 1.2 },
      { x: 1.7, z: -4.0, r: 0.85 },
    ];
    const skin = bark(19, "#6b6a7c", "#33344a");
    for (const tree of trees) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(tree.r * 0.7, tree.r, 9, 32, 6),
        skin
      );
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      put(trunk, tree.x, 4.2, tree.z);
    }
    // Any tree, any height, a little round the side or not.
    perches.cicada = [
      [0, 1.75, -0.25],
      [1, 1.5, 0.2],
      [2, 1.7, 0.1],
      [0, 2.7, 0.35],
      [1, 2.6, 0.5],
      [2, 2.8, -0.35],
      [0, 0.75, -0.6],
      [1, 0.8, 0.75],
      [0, 2.2, -0.85],
      [2, 1.05, 0.55],
    ].map(([tree, y, turn], i) =>
      onTrunk(trees[tree], y, turn, ((i % 3) - 1) * 0.3)
    );
    // The orb web, between two stalks.
    const web = new THREE.Group();
    const stalk = matte("#3c6a58");
    web.add(
      limb(
        [
          [-1.5, -1.9, 0],
          [-1.42, 0.2, 0],
          [-1.15, 1.5, 0],
        ],
        [0.05, 0.04, 0.02],
        stalk
      ),
      limb(
        [
          [1.5, -1.9, 0],
          [1.4, 0.1, 0],
          [1.2, 1.55, 0],
        ],
        [0.05, 0.04, 0.02],
        stalk
      )
    );
    const silk = new THREE.LineBasicMaterial({
      color: "#dfe9ff",
      transparent: true,
      opacity: 0.75,
    });
    const lines: number[] = [];
    const SPOKES = 18;
    const rim = (a: number) => 1.22 + Math.sin(a * 3 + 1) * 0.09;
    for (let i = 0; i < SPOKES; i += 1) {
      const a = (i / SPOKES) * Math.PI * 2;
      lines.push(0, 0, 0, Math.cos(a) * rim(a), Math.sin(a) * rim(a), 0);
    }
    for (let k = 0; k < SPOKES * 13; k += 1) {
      const ring = (n: number) => {
        const a = (n / SPOKES) * Math.PI * 2;
        const r = (0.16 + (n / (SPOKES * 13)) * 0.84) * rim(a);
        return [Math.cos(a) * r, Math.sin(a) * r, 0];
      };
      lines.push(...ring(k), ...ring(k + 1));
    }
    const thread = new THREE.BufferGeometry();
    thread.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
    web.add(new THREE.LineSegments(thread, silk));
    const dew = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.013, 6, 5),
      new THREE.MeshBasicMaterial({ color: "#f4f8ff" }),
      130
    );
    const rand = rng(44);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 130; i += 1) {
      const n = Math.floor(rand() * SPOKES * 13);
      const a = (n / SPOKES) * Math.PI * 2;
      const r = (0.16 + (n / (SPOKES * 13)) * 0.84) * rim(a);
      dew.setMatrixAt(
        i,
        m.makeTranslation(Math.cos(a) * r, Math.sin(a) * r, 0)
      );
    }
    web.add(dew);
    web.rotation.x = -0.16;
    // She spins somewhere new every night.
    const webX = [-4.7, 3.6, -1.2][Math.floor(Math.random() * 3)];
    put(web, webX, 1.85, -1.6, 0.16);
    web.rotation.set(-0.16, 0.16, 0);
    perches.orbweaver = [
      {
        at: new THREE.Vector3(webX, 1.85, -1.55),
        // She hangs head down, facing us.
        facing: new THREE.Quaternion().setFromEuler(
          new THREE.Euler(Math.PI / 2 - 0.16, 0.16, 0, "YXZ")
        ),
      },
    ];
    addHide(rock([0.8, 0.46, 0.66], "#6f7a94", 2, true), -1.4, 1.0, "#1c2c30");
    addHide(broadLeaf(1.7, 1.2, "#4d9a72", "#2c6a58"), 3.0, 1.3, "#1c2c30");
    put(fern(2, "#2f7a5c", 9), -9, 0, -3.6);
    // Far fireflies, only sparks.
    const N = 46;
    const spark = new THREE.BufferGeometry();
    const sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i += 1)
      sp.set([(rand() * 2 - 1) * 11, 0.5 + rand() * 3, -6 + rand() * 6], i * 3);
    spark.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: "#e6ff8a",
      size: 0.13,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      map: paint(32, (g, w, h) => {
        const c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        c.addColorStop(0, "#fff");
        c.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
      }),
    });
    const sparks = new THREE.Points(spark, sparkMat);
    group.add(sparks);
    tickers.push((t) => {
      sparks.position.set(Math.sin(t * 0.21) * 0.8, Math.sin(t * 0.4) * 0.2, 0);
      sparkMat.opacity = 0.45 + Math.sin(t * 1.9) * 0.35;
    });
  }

  if (id === "jungle") {
    scatter(["hibiscus", "orchid", "hibiscus", "orchid"], 13, 71, 1.15);
    for (const [x, z, s, c, k] of [
      [-9, -3.6, 3, "#2f8a45", 1],
      [-6.4, -4.6, 2.8, "#3f9a4c", 2],
      [6.8, -4.4, 3, "#2c7f42", 3],
      [9.3, -2.8, 2.6, "#48a552", 4],
      [1.4, -5.2, 2.6, "#348f48", 5],
      [9.4, 0.8, 1.4, "#4aa850", 6],
      [-9.6, 0.6, 1.4, "#3f9c4a", 7],
    ] as [number, number, number, string, number][]) {
      put(fern(s, c, k), x, 0, z);
    }
    const rand = rng(90);
    for (let i = 0; i < 9; i += 1) {
      const leaf = broadLeaf(
        2.8 + rand(),
        1.5 + rand() * 0.5,
        "#4fb053",
        "#1f7a40"
      );
      const holder = new THREE.Group();
      leaf.position.z = -1.4;
      holder.add(leaf);
      const x = -10 + i * 2.5;
      put(
        holder,
        x,
        0.1 + rand() * 0.5,
        -4.8 - rand() * 1.2,
        rand() * 1.4 - 0.7
      );
      holder.rotation.x = 0.95;
      swaying.push({ node: holder, phase: i, base: 0 });
    }
    const vine = matte("#3a7a35");
    for (let i = 0; i < 6; i += 1) {
      const x = -9 + i * 3.7;
      const pts: Vec[] = [];
      for (let k = 0; k <= 8; k += 1)
        pts.push([x + Math.sin(k * 0.9 + i) * 0.28, 9 - k * 0.72, -4.6]);
      group.add(
        limb(
          pts,
          pts.map((_, k) => 0.05 * (1 - k / 9)),
          vine
        )
      );
    }
    addHide(broadLeaf(1.9, 1.35, "#4fae4c", "#237a3c"), -3.6, 1.0, "#3a2a18");
    addHide(rock([0.8, 0.46, 0.66], "#7d8a78", 4, true), 3.7, 1.2, "#3a2a18");
    // Orchids, and one that isn't only an orchid.
    const stemGreen = matte("#4d9a40");
    perches.orchidmantis = [
      [4.6, -1.9, 1],
      [-6.9, -1.7, 1.12],
      [0.2, -2.4, 0.9],
      [7.3, -0.8, 0.8],
    ].flatMap(([x, z, tall], i) => {
      put(
        limb(
          [
            [0, 0, 0],
            [0.12, 0.8 * tall, 0.05],
            [0.5, 1.5 * tall, 0.15],
            [1.2, 1.75 * tall, 0.25],
          ],
          [0.06, 0.05, 0.04, 0.02],
          stemGreen
        ),
        x,
        0,
        z
      );
      [
        [0.5, 1.45, 0.15],
        [1.35, 1.7, 0.28],
        [0.9, 1.62, 0.2],
      ].forEach(([dx, y, dz], k) => {
        const f = flower("orchid", 0.05, k + 1);
        put(f.group, x + dx, y * tall, z + dz, 0);
        f.group.rotation.x = 0.6;
      });
      return [
        [0.75, 1.72, 0.45, -0.7],
        [1.45, 1.86, 0.5, 0.6],
        [0.42, 1.55, 0.42, -0.2],
      ].map(([dx, y, dz, turn]) => ({
        at: new THREE.Vector3(x + dx, y * tall, z + dz),
        facing: new THREE.Quaternion().setFromEuler(
          new THREE.Euler(0, turn + i * 0.3, 0)
        ),
      }));
    });
  }

  const update = (t: number, dt: number) => {
    wind.value = t;
    for (const s of swaying) {
      s.node.rotation.z = Math.sin(t * 1.2 + s.phase * 1.7) * 0.025;
    }
    for (const hide of hides) {
      const to = hide.wantOpen ? 1 : 0;
      hide.open += (to - hide.open) * Math.min(1, dt * 7);
      hide.lid.rotation.x = -hide.open * 1.25;
    }
    for (const tick of tickers) tick(t, dt);
  };

  joinStill(
    group,
    (moment) => {
      for (const hide of hides) hide.open = moment % 2;
      update(moment * 0.7, 0);
    },
    8
  );

  return {
    id,
    group,
    look: p.look,
    background: new THREE.Color(p.background),
    exposure: p.exposure,
    bounds,
    water,
    hides,
    flowers,
    perches,
    update,
    dispose: () => disposeTree(group),
  };
}

export function fogOf(id: SceneId): THREE.Fog {
  const [color, near, far] = PALETTES[id].fog;
  return new THREE.Fog(color, near + 3, far);
}

/** A place's far view on its own, for behind a bug being looked at. */
export function viewOf(id: SceneId): THREE.Texture {
  return paint(1024, PALETTES[id].backdrop, 768);
}

export function lookOf(
  id: SceneId
): Pick<Palette, "look" | "sun" | "sky" | "exposure"> {
  return PALETTES[id];
}

export { broadLeaf, flower, rock, bark };
