/**
 * The lamp's visitors, the ones that shine, the ones that hide and the one
 * that dances: moths, a May bug, a lacewing, three living lamps, two leaves
 * that aren't, a drop of gold and the peacock spider.
 *
 * The three that shine keep their lights' materials in
 * `root.userData.glow`; the game may set each one's emissiveIntensity (1 is
 * lit, 0 is dark), and nothing here changes it after the bug is built.
 */
import * as THREE from "three";
import {
  assemble,
  ball,
  both,
  curl,
  EYE_BLACK,
  eyes,
  fuse,
  fuzz,
  legPairs,
  limb,
  matte,
  paint,
  painted,
  rng,
  shell,
  veined,
  wingCovers,
  wingPair,
  type BugModel,
  type LegSpec,
  type Painter,
  type Vec,
  type Wing,
} from "../kit";

const V = (x: number, y: number, z: number): Vec => [x, y, z];
type Outline = (s: THREE.Shape) => void;
type G = CanvasRenderingContext2D;
type XY = readonly [number, number];

// ------------------------------------------------------------ shared parts

/**
 * Paints a wing in its own measurements (x out from the hinge, y toward the
 * head), so a stripe can carry on from one wing to the next.
 */
function onWing(
  outline: Outline,
  draw: (g: G, edge: THREE.Vector2[]) => void
): Painter {
  const shape = new THREE.Shape();
  outline(shape);
  const points = shape.getPoints(24);
  const box = new THREE.Box2().setFromPoints(points);
  const edge = shape.getSpacedPoints(120);
  return (g, w, h) => {
    const kx = w / (box.max.x - box.min.x);
    const ky = h / (box.max.y - box.min.y);
    g.setTransform(kx, 0, 0, -ky, -box.min.x * kx, box.max.y * ky);
    g.lineCap = "round";
    g.lineJoin = "round";
    draw(g, edge);
  };
}

function flood(g: G, color: string | CanvasGradient) {
  g.fillStyle = color;
  g.fillRect(-2, -2, 4, 4);
}

function line(g: G, points: readonly XY[], color: string, width: number) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  bend(g, points);
  g.stroke();
}

/** A smooth path through points. */
function bend(g: G, points: readonly XY[]) {
  const last = points.length - 1;
  g.moveTo(...points[0]);
  for (let i = 1; i < last; i += 1) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const end: XY = i === last - 1 ? [nx, ny] : [(x + nx) / 2, (y + ny) / 2];
    g.quadraticCurveTo(x, y, ...end);
  }
  if (last === 1) g.lineTo(...points[1]);
}

function patch(g: G, points: readonly XY[], color: string | CanvasGradient) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

function rim(g: G, edge: THREE.Vector2[], color: string, width: number) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  edge.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.closePath();
  g.stroke();
}

/** The powder of tiny scales on a moth's wing. */
function powder(g: G, colors: readonly string[], count: number, seed: number) {
  const rand = rng(seed);
  for (let i = 0; i < count; i += 1) {
    g.fillStyle = colors[i % colors.length];
    const r = 0.002 + rand() * 0.003;
    g.beginPath();
    g.arc(rand() * 1.05, rand() * 1.5 - 0.85, r, 0, 7);
    g.fill();
  }
}

const OPAQUE: THREE.MeshPhysicalMaterialParameters = {
  transparent: false,
  alphaTest: 0.5,
  roughness: 0.85,
};

/** A moth's comb of a nose: a stem with fine teeth on both sides. */
function feathers(
  root: Vec,
  tip: Vec,
  width: number,
  material: THREE.Material
): THREE.Group {
  return fuse(
    both((s) => {
      const g = new THREE.Group();
      const at = (t: number): Vec => [
        (root[0] + (tip[0] - root[0]) * t) * s,
        root[1] + (tip[1] - root[1]) * Math.sin((t * Math.PI) / 2),
        root[2] + (tip[2] - root[2]) * t,
      ];
      g.add(curl([at(0), at(0.5), at(1)], 0.008, 0.004, material));
      for (let i = 1; i < 16; i += 1) {
        const t = i / 16;
        const p = at(t);
        const len = width * Math.sin(Math.PI * (0.12 + t * 0.82));
        for (const d of [1, -1]) {
          g.add(
            limb(
              [p, [p[0] + (0.4 - d * 0.55) * len * s, p[1], p[2] + d * len]],
              [0.0035, 0.002],
              material
            )
          );
        }
      }
      return g;
    })
  );
}

/** Fine soft fur the sky shines through, so its shady side stays warm. */
function fluff(
  shade: string,
  r: Vec,
  at: Vec,
  count: number,
  length: number,
  color: Parameters<typeof fuzz>[4],
  seed = 1,
  thick = 0.0038
) {
  const mesh = fuzz(r, at, Math.round(count * 1.5), length, color, seed, thick);
  (mesh.material as THREE.MeshStandardMaterial).emissive.set(shade);
  return mesh;
}

function mothLegs(material: THREE.Material, thick = 0.013) {
  return legPairs(
    [0.13, 0.05, -0.03].map((z, i) => ({
      hip: V(0.04, 0.22, z),
      joints: [
        V(0.1, -0.03, [0.1, 0, -0.07][i]),
        V(0.15, -0.21, [0.15, 0.01, -0.13][i]),
      ],
      radii: [thick, thick * 0.9, thick * 0.5],
    })),
    material
  );
}

function sixLegs(
  y: number,
  x: number,
  zs: readonly [number, number, number],
  reach: number,
  thick: number
): LegSpec[] {
  const lean = [0.16, -0.02, -0.2];
  return zs.map((z, i) => ({
    hip: V(x, y, z),
    joints: [
      V(reach * 0.5, y * 0.35, lean[i] * 0.5),
      V(reach * 0.85, -y * 0.72, lean[i] * 1.2),
      V(reach * 1.12, -y + thick * 0.4, lean[i] * 1.7),
    ],
    radii: [thick, thick * 1.05, thick * 0.6, thick * 0.35],
  }));
}

/** The soft wings folded away under a beetle's covers. */
function hindWings(y: number, z: number, scale: number): Wing[] {
  return wingPair({
    hinge: [0.06 * scale, y, z],
    outline: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.3, 0.16, 0.75, 0.14, 0.85, -0.02);
      s.bezierCurveTo(0.86, -0.24, 0.4, -0.34, 0, -0.14);
    },
    painter: veined("rgba(230,205,160,0.5)", "rgba(90,60,30,0.7)"),
    material: { roughness: 0.3 },
    rest: 0.02,
    fold: 1.45,
    mid: 0.3,
    flap: 0.6,
    speed: 14,
    textureSize: 256,
  }).map((wing) => {
    wing.pivot.scale.setScalar(scale);
    return wing;
  });
}

function tuckAway(wings: { pivot: THREE.Group }[], fly: number) {
  for (const wing of wings) wing.pivot.visible = fly > 0.05;
}

/** A living light: `emissiveIntensity` 1 is lit, 0 is dark. */
function lamp(
  color: string,
  light: string,
  power = 1.5
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: light,
    emissiveIntensity: 0.7,
    roughness: 0.45,
  });
  // Brighter than any paint, so it reads as light in the sunshine too.
  material.emissive.multiplyScalar(power);
  return material;
}

/** One link of a long body, painted as seen from above: few triangles. */
function plateLink(r: Vec, at: Vec, material: THREE.Material): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(1, 20, 14);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i += 1)
    uv.setXY(i, pos.getX(i) / 2 + 0.5, pos.getZ(i) / 2 + 0.5);
  geometry.scale(...r);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** The soft bloom round a light, as strong as the light is now. */
function halo(
  lights: THREE.MeshStandardMaterial,
  rgb: string,
  size: number,
  at: Vec
) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: paint(128, (g, w, h) => {
        const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        r.addColorStop(0, `rgba(${rgb},0.75)`);
        r.addColorStop(0.3, `rgba(${rgb},0.28)`);
        r.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = r;
        g.fillRect(0, 0, w, h);
      }),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    })
  );
  sprite.position.set(...at);
  sprite.scale.setScalar(size);
  const update = () => {
    sprite.material.opacity = Math.min(1, lights.emissiveIntensity * 0.8);
  };
  update();
  return { sprite, update };
}

// ------------------------------------------------------- the lamp's visitors

const rosyFore: Outline = (s) => {
  s.moveTo(0, 0.08);
  s.bezierCurveTo(0.2, 0.26, 0.45, 0.42, 0.66, 0.44);
  s.bezierCurveTo(0.76, 0.43, 0.76, 0.34, 0.72, 0.24);
  s.bezierCurveTo(0.68, 0.08, 0.62, -0.06, 0.52, -0.14);
  s.bezierCurveTo(0.34, -0.17, 0.16, -0.12, 0, -0.06);
};
const rosyHind: Outline = (s) => {
  s.moveTo(0, 0.04);
  s.bezierCurveTo(0.2, 0.06, 0.42, 0.0, 0.52, -0.08);
  s.bezierCurveTo(0.56, -0.24, 0.44, -0.38, 0.3, -0.42);
  s.bezierCurveTo(0.16, -0.42, 0.06, -0.3, 0, -0.08);
};

export function rosymaplemoth(): BugModel {
  const yellow = matte("#ffdf6b", { roughness: 1 });
  const pink = matte("#f0568f", { roughness: 0.9 });
  const fore = onWing(rosyFore, (g, edge) => {
    flood(g, "#ffe27a");
    // Pink at the shoulder, yellow in the middle, pink at the edge.
    g.fillStyle = "#f2608f";
    g.beginPath();
    g.moveTo(-0.1, 0.5);
    g.lineTo(0.36, 0.5);
    g.bezierCurveTo(0.3, 0.24, 0.34, 0.12, 0.2, -0.3);
    g.lineTo(-0.1, -0.3);
    g.fill();
    g.beginPath();
    g.moveTo(0.6, 0.6);
    g.bezierCurveTo(0.56, 0.3, 0.52, 0.1, 0.36, -0.3);
    g.lineTo(1, -0.3);
    g.lineTo(1, 0.6);
    g.fill();
    powder(g, ["rgba(255,190,205,0.6)", "rgba(255,240,170,0.5)"], 900, 3);
    line(g, edgeSpan(edge, 0.02, 0.36), "#ee4d83", 0.035);
    rim(g, edge, "rgba(255,214,190,0.9)", 0.014);
  });
  const hind = onWing(rosyHind, (g, edge) => {
    flood(g, "#ffe88f");
    rim(g, edge, "#f78fac", 0.16);
    powder(g, ["rgba(255,205,190,0.6)", "rgba(255,245,190,0.6)"], 700, 5);
    rim(g, edge, "rgba(255,224,190,0.9)", 0.016);
  });
  const look = {
    rest: 0.1,
    mid: 0.3,
    flap: 0.85,
    speed: 5,
    material: { ...OPAQUE, emissive: "#ff7a8c", emissiveIntensity: 0.06 },
  };
  const head = new THREE.Group();
  head.add(
    ball(0.062, [0, 0.31, 0.24], yellow, true),
    fluff(
      "#6a4410",
      [0.06, 0.06, 0.055],
      [0, 0.315, 0.235],
      260,
      0.042,
      () => "#ffdc5e",
      8
    ),
    eyes(0.038, [0.056, 0.318, 0.285]),
    feathers([0.03, 0.36, 0.27], [0.2, 0.43, 0.38], 0.045, matte("#d9785a"))
  );
  return assemble({
    body: [
      ball([0.075, 0.075, 0.2], [0, 0.27, -0.13], yellow),
      ball([0.1, 0.1, 0.12], [0, 0.29, 0.1], yellow),
      fluff(
        "#6a4410",
        [0.1, 0.1, 0.12],
        [0, 0.29, 0.1],
        1100,
        0.085,
        (x, y) => (y < -0.35 ? "#f77fa5" : "#ffdb55"),
        3,
        0.0055
      ),
      fluff(
        "#6a4410",
        [0.075, 0.075, 0.2],
        [0, 0.27, -0.13],
        950,
        0.05,
        (_x, y, z) => (y < -0.2 || z < -0.93 ? "#f77fa5" : "#ffe06a"),
        4
      ),
      head,
    ],
    wings: [
      ...wingPair({
        ...look,
        hinge: [0.05, 0.32, 0.1],
        outline: rosyFore,
        painter: fore,
      }),
      ...wingPair({
        ...look,
        hinge: [0.05, 0.3, 0.02],
        outline: rosyHind,
        painter: hind,
      }),
    ],
    legs: mothLegs(pink, 0.02),
    anchors: {
      fuzz: [0.04, 0.42, 0.08],
      wing: [0.45, 0.4, 0.25],
      antenna: [0.17, 0.44, 0.36],
    },
    tick: (t) => {
      head.rotation.z = Math.sin(t * 1.7) * 0.04;
      head.position.y = Math.sin(t * 2.3) * 0.004;
    },
  });
}

/** Part of an outline, from and to so far along it (0 to 1). */
function edgeSpan(edge: THREE.Vector2[], from: number, to: number): XY[] {
  return edge
    .slice(Math.round(from * 120), Math.round(to * 120) + 1)
    .map((p) => [p.x, p.y] as const);
}

const hawkFore: Outline = (s) => {
  s.moveTo(0, 0.1);
  s.bezierCurveTo(0.25, 0.24, 0.65, 0.33, 0.95, 0.31);
  s.bezierCurveTo(0.82, 0.1, 0.66, -0.08, 0.46, -0.2);
  s.bezierCurveTo(0.32, -0.22, 0.14, -0.16, 0, -0.1);
};
const hawkHind: Outline = (s) => {
  s.moveTo(0, 0.05);
  s.bezierCurveTo(0.2, 0.07, 0.42, 0.03, 0.52, -0.02);
  s.bezierCurveTo(0.46, -0.14, 0.32, -0.25, 0.16, -0.27);
  s.bezierCurveTo(0.08, -0.24, 0.02, -0.16, 0, -0.06);
};

export function elephanthawkmoth(): BugModel {
  const olive = matte("#a9a04a", { roughness: 1 });
  const pinkish = matte("#f3b9c4", { roughness: 0.9 });
  const fore = onWing(hawkFore, (g, edge) => {
    flood(g, "#aba24c");
    powder(g, ["rgba(214,204,120,0.5)", "rgba(120,112,40,0.4)"], 1200, 6);
    line(g, edgeSpan(edge, 0.4, 0.72), "#e26a92", 0.13);
    line(
      g,
      [
        [0.93, 0.31],
        [0.62, 0.13],
        [0.4, 0.0],
        [0.2, -0.16],
      ],
      "#d8507f",
      0.034
    );
    line(g, edgeSpan(edge, 0.0, 0.45), "#e65f8e", 0.045);
    rim(g, edge, "rgba(250,200,200,0.8)", 0.01);
    g.fillStyle = "#fff6ec";
    g.beginPath();
    g.arc(0.36, 0.13, 0.013, 0, 7);
    g.fill();
  });
  const hind = onWing(hawkHind, (g, edge) => {
    flood(g, "#ea6a94");
    patch(
      g,
      [
        [-0.1, 0.2],
        [0.4, 0.2],
        [0.3, 0],
        [0.12, -0.16],
        [-0.1, -0.16],
      ],
      "#241a1c"
    );
    powder(g, ["rgba(255,180,190,0.4)"], 300, 6);
    rim(g, edge, "#fff0ea", 0.018);
  });
  const look = {
    mid: 0.2,
    flap: 0.75,
    speed: 14,
    material: { ...OPAQUE, emissive: "#c2607c", emissiveIntensity: 0.07 },
  };
  const coat = (x: number, y: number, z: number) => {
    if (y < -0.25) return "#ee8fa8";
    if (Math.abs(x) < 0.13 && z < 0.7) return "#e8638f";
    return Math.abs(x) > 0.72 ? "#e8638f" : "#b0a74f";
  };
  const feelers = new THREE.Group();
  feelers.add(
    both((s) =>
      curl(
        [
          [0.03 * s, 0.34, 0.33],
          [0.13 * s, 0.4, 0.4],
          [0.27 * s, 0.4, 0.38],
          [0.33 * s, 0.385, 0.33],
        ],
        0.011,
        0.006,
        pinkish
      )
    )
  );
  const coil: Vec[] = [];
  for (let i = 0; i <= 26; i += 1) {
    const a = i * 0.42;
    const r = 0.045 * (1 - i / 34);
    coil.push([0, 0.235 + Math.cos(a) * r, 0.4 + Math.sin(a) * r]);
  }
  const straw = matte("#c99a5e", { roughness: 0.5 });
  const rolled = new THREE.Group();
  rolled.add(curl(coil, 0.008, 0.005, straw, 60));
  // Uncurled to drink while it hovers.
  const long = new THREE.Group();
  long.add(
    curl(
      [
        [0, 0.27, 0.38],
        [0, 0.27, 0.5],
        [0, 0.21, 0.66],
        [0, 0.12, 0.78],
      ],
      0.009,
      0.005,
      straw
    )
  );
  return assemble({
    body: [
      painted([0.085, 0.085, 0.31], [0, 0.27, -0.2], olive, 0.3),
      ball([0.1, 0.095, 0.15], [0, 0.29, 0.12], olive),
      ball([0.068, 0.065, 0.075], [0, 0.295, 0.29], olive),
      fluff(
        "#3c3410",
        [0.098, 0.093, 0.15],
        [0, 0.29, 0.12],
        1300,
        0.045,
        coat,
        3
      ),
      fluff(
        "#3c3410",
        [0.082, 0.082, 0.3],
        [0, 0.27, -0.21],
        1700,
        0.016,
        coat,
        4
      ),
      fluff(
        "#3c3410",
        [0.064, 0.06, 0.07],
        [0, 0.297, 0.287],
        420,
        0.035,
        coat,
        5
      ),
      eyes(0.04, [0.056, 0.297, 0.325]),
      feelers,
      rolled,
      long,
    ],
    wings: [
      ...wingPair({
        ...look,
        hinge: [0.06, 0.325, 0.14],
        outline: hawkFore,
        painter: fore,
        rest: 0.06,
        fold: 0.72,
      }),
      ...wingPair({
        ...look,
        hinge: [0.06, 0.305, 0.03],
        outline: hawkHind,
        painter: hind,
        rest: 0.04,
        fold: 0.55,
      }),
    ],
    legs: mothLegs(pinkish, 0.012),
    anchors: {
      eye: [0.07, 0.33, 0.35],
      tongue: [0.02, 0.25, 0.43],
      wing: [0.55, 0.37, -0.25],
    },
    tick: (t, motion) => {
      feelers.rotation.x = Math.sin(t * 2.1) * 0.03;
      long.visible = motion.fly > 0.6;
      rolled.visible = !long.visible;
    },
  });
}

const atlasFore: Outline = (s) => {
  s.moveTo(0, 0.06);
  s.bezierCurveTo(0.22, 0.34, 0.56, 0.56, 0.82, 0.56);
  s.bezierCurveTo(0.95, 0.57, 1.02, 0.46, 0.96, 0.33);
  s.bezierCurveTo(0.84, 0.2, 0.76, 0.04, 0.8, -0.2);
  s.bezierCurveTo(0.55, -0.26, 0.2, -0.16, 0, -0.05);
};
const atlasHind: Outline = (s) => {
  s.moveTo(0, 0.04);
  s.bezierCurveTo(0.35, 0.06, 0.62, 0.02, 0.74, -0.1);
  s.bezierCurveTo(0.86, -0.32, 0.8, -0.56, 0.6, -0.68);
  s.bezierCurveTo(0.42, -0.76, 0.16, -0.62, 0.05, -0.24);
  s.lineTo(0, -0.08);
};

/** A clear window with a dark frame: a real hole in the paint. */
function pane(g: G, corners: readonly XY[]) {
  g.beginPath();
  corners.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.strokeStyle = "#f3d9a8";
  g.lineWidth = 0.05;
  g.stroke();
  g.strokeStyle = "#2a130b";
  g.lineWidth = 0.028;
  g.stroke();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000000";
  g.fill();
  g.globalCompositeOperation = "source-over";
}

export function atlasmoth(): BugModel {
  const rust = matte("#b4541f", { roughness: 1 });
  const base = (g: G, hub: XY) => {
    const c = g.createRadialGradient(...hub, 0, ...hub, 1.05);
    c.addColorStop(0, "#8c3413");
    c.addColorStop(0.45, "#c0561d");
    c.addColorStop(1, "#cf7a35");
    flood(g, c);
    powder(g, ["rgba(240,180,110,0.35)", "rgba(110,36,14,0.35)"], 1600, 9);
  };
  /** The white, black and pink line, and the sandy edge past it. */
  const lace = (g: G, path: readonly XY[]) => {
    line(g, path, "#e79a8c", 0.075);
    line(g, path, "#2a130b", 0.045);
    line(g, path, "#fff2dc", 0.022);
  };
  const fore = onWing(atlasFore, (g, edge) => {
    base(g, [0, 0]);
    line(g, edgeSpan(edge, 0.3, 0.6), "#dba55c", 0.3);
    lace(g, [
      [0.64, 0.6],
      [0.72, 0.34],
      [0.62, 0.14],
      [0.58, -0.2],
    ]);
    lace(g, [
      [0.24, 0.38],
      [0.3, 0.16],
      [0.18, 0.04],
      [0.2, -0.2],
    ]);
    pane(g, [
      [0.4, 0.22],
      [0.53, 0.25],
      [0.5, 0.1],
    ]);
    // The snake's head at the tip: a warm face, an eye and a mouth.
    const face = g.createRadialGradient(0.9, 0.46, 0.02, 0.88, 0.45, 0.17);
    face.addColorStop(0, "#ffd87a");
    face.addColorStop(0.6, "#eda04a");
    face.addColorStop(1, "rgba(214,112,60,0)");
    patch(
      g,
      [
        [0.7, 0.7],
        [1.1, 0.7],
        [1.1, 0.26],
        [0.76, 0.26],
      ],
      face
    );
    line(
      g,
      [
        [0.99, 0.41],
        [0.91, 0.37],
        [0.82, 0.38],
      ],
      "#8a2414",
      0.016
    );
    g.fillStyle = "#fff0c8";
    g.beginPath();
    g.arc(0.88, 0.48, 0.033, 0, 7);
    g.fill();
    g.fillStyle = "#1c0d08";
    g.beginPath();
    g.arc(0.885, 0.482, 0.022, 0, 7);
    g.fill();
    line(
      g,
      [
        [0.9, 0.3],
        [0.78, 0.14],
        [0.7, -0.12],
      ],
      "#2a130b",
      0.011
    );
    rim(g, edge, "#8b4a20", 0.018);
  });
  const hind = onWing(atlasHind, (g, edge) => {
    base(g, [0, 0]);
    const span = edgeSpan(edge, 0.34, 0.82);
    line(g, span, "#dba55c", 0.26);
    const inward = (k: number): XY[] =>
      span.map(([x, y]) => [
        x + (0.3 - x) * k,
        y + (-0.24 - y) * k,
      ]) as unknown as XY[];
    line(g, inward(0.12), "#2a130b", 0.012);
    inward(0.2).forEach(([x, y], i) => {
      if (i % 5) return;
      g.fillStyle = "#a63c1a";
      g.beginPath();
      g.arc(x, y, 0.022, 0, 7);
      g.fill();
    });
    lace(g, inward(0.36));
    pane(g, [
      [0.3, -0.16],
      [0.42, -0.2],
      [0.33, -0.3],
    ]);
    rim(g, edge, "#8b4a20", 0.018);
  });
  const look = {
    rest: 0.07,
    mid: 0.3,
    flap: 0.75,
    speed: 1.8,
    textureSize: 768,
    material: { ...OPAQUE, emissive: "#a04a1c", emissiveIntensity: 0.08 },
  };
  const coat = (_x: number, _y: number, z: number) =>
    Math.abs(((z + 1) * 3.2) % 1) < 0.2 ? "#f6e0c0" : "#b9551f";
  const nose = feathers(
    [0.02, 0.32, 0.22],
    [0.17, 0.37, 0.32],
    0.045,
    matte("#d79a4c")
  );
  return assemble({
    body: [
      ball([0.055, 0.055, 0.13], [0, 0.265, -0.08], rust),
      ball([0.066, 0.066, 0.09], [0, 0.28, 0.09], rust),
      fluff(
        "#3a1606",
        [0.054, 0.054, 0.13],
        [0, 0.265, -0.08],
        700,
        0.035,
        coat,
        3
      ),
      fluff(
        "#3a1606",
        [0.066, 0.066, 0.09],
        [0, 0.28, 0.09],
        800,
        0.045,
        (_x, _y, z) => (z > 0.6 ? "#f4d9b4" : "#a8461a")
      ),
      ball(0.042, [0, 0.29, 0.19], rust, true),
      fluff(
        "#3a1606",
        [0.04, 0.04, 0.036],
        [0, 0.295, 0.187],
        200,
        0.03,
        () => "#b9551f"
      ),
      eyes(0.025, [0.034, 0.297, 0.208]),
      nose,
    ],
    wings: [
      ...wingPair({
        ...look,
        hinge: [0.03, 0.31, 0.1],
        outline: atlasFore,
        painter: fore,
        fold: 0.09,
      }),
      ...wingPair({
        ...look,
        hinge: [0.03, 0.29, 0.03],
        outline: atlasHind,
        painter: hind,
        fold: 0.14,
      }),
    ],
    legs: mothLegs(rust, 0.012),
    anchors: {
      snake: [0.98, 0.42, 0.37],
      window: [0.52, 0.37, 0.19],
      body: [0, 0.36, 0.03],
    },
    tick: (t) => {
      nose.rotation.x = Math.sin(t * 1.6) * 0.03;
    },
  });
}

export function cockchafer(): BugModel {
  const dark = shell("#2b1a14", { roughness: 0.45 });
  const chestnut = shell("#8a4219", { roughness: 0.42 });
  const ginger = shell("#c26a24", { roughness: 0.45 });
  const cream = matte("#f7efdc");
  const back: Painter = (g, w, h) => {
    const c = g.createLinearGradient(0, 0, w, 0);
    c.addColorStop(0, "#8a4318");
    c.addColorStop(0.5, "#b5642a");
    c.addColorStop(1, "#8a4318");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    // Long ribs with pale dust between them.
    for (const s of [-1, 1])
      for (const k of [0.1, 0.19, 0.28, 0.37]) {
        g.lineWidth = w * 0.035;
        g.strokeStyle = "rgba(240,205,160,0.3)";
        const x = (z: number) => w * (0.5 + s * k * Math.sin(z));
        g.beginPath();
        g.moveTo(x(0.75), h * 0.05);
        g.quadraticCurveTo(x(1.6) + s * w * 0.06, h * 0.5, x(0.7), h * 0.98);
        g.stroke();
        g.lineWidth = w * 0.012;
        g.strokeStyle = "rgba(90,36,12,0.6)";
        g.stroke();
      }
    const rand = rng(4);
    g.fillStyle = "rgba(255,232,196,0.28)";
    for (let i = 0; i < 1500; i += 1)
      g.fillRect(rand() * w, rand() * h, 1.6, 2.4);
  };
  const wings = hindWings(0.34, 0.06, 0.95);
  /** A stem and seven leaves, opened like a fan. */
  const fans = ([1, -1] as const).map((s) => {
    const g = new THREE.Group();
    g.position.set(0.1 * s, 0.21, 0.47);
    g.add(
      limb(
        [V(0, 0, 0), V(0.05 * s, 0.03, 0.06), V(0.1 * s, 0.05, 0.12)],
        [0.013, 0.013, 0.015],
        ginger
      )
    );
    const leaves = new THREE.Group();
    leaves.position.set(0.1 * s, 0.05, 0.12);
    for (let i = 0; i < 7; i += 1) {
      const a = 0.05 + i * 0.2;
      const leaf = ball(
        [0.017, 0.028, 0.085],
        [Math.sin(a) * 0.09 * s, 0.01, Math.cos(a) * 0.09],
        ginger,
        true
      );
      leaf.rotation.y = a * s;
      leaves.add(leaf);
    }
    g.add(leaves);
    return { g, leaves, s };
  });
  /** A white triangle, one of the row along each side. */
  const snow = (x: number, z: number, s: number) => {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.07, 3), cream);
    mesh.position.set((x - 0.018) * s, 0.155, z);
    mesh.scale.x = 0.4;
    mesh.rotation.z = -0.35 * s;
    return mesh;
  };
  const teeth = [0.1, 0.0, -0.1, -0.2, -0.29].map((z, i) => ({
    z,
    x: [0.262, 0.277, 0.276, 0.255, 0.215][i],
  }));
  return assemble({
    body: [
      ball([0.277, 0.175, 0.38], [0, 0.195, -0.09], dark),
      ...teeth.flatMap(({ z, x }) => [1, -1].map((s) => snow(x, z, s))),
      // The point at the tail, for tucking eggs into the soil.
      curl(
        [
          V(0, 0.2, -0.36),
          V(0, 0.18, -0.46),
          V(0, 0.14, -0.55),
          V(0, 0.08, -0.62),
        ],
        0.13,
        0.012,
        ginger
      ),
      painted([0.235, 0.15, 0.14], [0, 0.255, 0.27], dark),
      fluff(
        "#40321c",
        [0.225, 0.14, 0.13],
        [0, 0.265, 0.28],
        900,
        0.035,
        (_x, y) => (y < 0.1 ? "#f0dcb4" : "#b59a78"),
        6,
        0.004
      ),
      fluff(
        "#40321c",
        [0.24, 0.15, 0.2],
        [0, 0.19, 0.12],
        600,
        0.05,
        () => "#efdcb6",
        7
      ),
      painted([0.13, 0.085, 0.09], [0, 0.23, 0.43], dark),
      ball([0.085, 0.03, 0.04], [0, 0.215, 0.51], chestnut, true),
      eyes(0.043, [0.115, 0.25, 0.445]),
      ...fans.map((fan) => fan.g),
    ],
    covers: wingCovers(
      [0.28, 0.215, 0.385],
      [0, 0.232, -0.085],
      shell("#ffffff", { map: paint(512, back), roughness: 0.4 }),
      0.04
    ),
    wings,
    legs: legPairs(
      sixLegs(0.18, 0.16, [0.23, 0.02, -0.16], 0.32, 0.027),
      chestnut
    ),
    anchors: {
      fan: [0.26, 0.29, 0.66],
      tail: [0, 0.2, -0.54],
      shell: [0.13, 0.42, -0.1],
    },
    tick: (t, motion) => {
      tuckAway(wings, motion.fly);
      // The fans open to sniff, and close again.
      const open = 0.62 + 0.38 * Math.sin(t * 1.5) * (1 - motion.shy);
      for (const { g, leaves, s } of fans) {
        leaves.scale.x = open;
        g.rotation.y = Math.sin(t * 1.1 + s) * 0.12;
      }
    },
  });
}

/** The green net of a lacewing's wing: long veins and many little rungs. */
const net: Painter = (g, w, h) => {
  g.fillStyle = "rgba(222,246,214,0.2)";
  g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  const lanes = 8;
  const y = (lane: number, x: number) =>
    h * (0.05 + (lane / lanes) * (0.35 + 0.58 * Math.sin(x * 2.2 + 0.35)));
  for (let lane = 0; lane <= lanes; lane += 1) {
    g.strokeStyle = lane === 0 ? "#6fbf3f" : "rgba(82,158,60,0.95)";
    g.lineWidth = lane === 0 ? h * 0.05 : h * 0.014;
    g.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const x = i / 40;
      if (i) g.lineTo(x * w, y(lane, x));
      else g.moveTo(0, y(lane, x));
    }
    g.stroke();
  }
  g.lineWidth = h * 0.009;
  g.strokeStyle = "rgba(74,146,58,0.85)";
  for (let lane = 0; lane < lanes; lane += 1)
    for (let i = 1; i < 24; i += 1) {
      const x = (i + (lane % 2) * 0.5) / 24;
      g.beginPath();
      g.moveTo(x * w, y(lane, x));
      g.lineTo((x + 0.012) * w, y(lane + 1, x + 0.012));
      g.stroke();
    }
};

export function lacewing(): BugModel {
  const green = matte("#93d64f", { roughness: 0.55 });
  const pale = matte("#d8ef7f", { roughness: 0.6 });
  const gold = new THREE.MeshPhysicalMaterial({
    color: "#ffc02e",
    metalness: 0.75,
    roughness: 0.18,
    clearcoat: 1,
    emissive: "#b86a00",
    emissiveIntensity: 0.35,
  });
  const wide =
    (long: number, deep: number): Outline =>
    (s) => {
      s.moveTo(0, 0.03);
      s.bezierCurveTo(long * 0.3, 0.09, long * 0.7, 0.1, long * 0.93, 0.03);
      s.bezierCurveTo(
        long * 1.03,
        -0.03,
        long * 0.98,
        -deep * 0.5,
        long * 0.86,
        -deep * 0.8
      );
      s.bezierCurveTo(
        long * 0.6,
        -deep * 1.1,
        long * 0.2,
        -deep * 0.7,
        0,
        -0.04
      );
    };
  const look = {
    painter: net,
    mid: 0.25,
    flap: 0.8,
    speed: 7,
    material: {
      roughness: 0.12,
      iridescence: 0.9,
      iridescenceIOR: 1.5,
      depthWrite: false,
    },
  };
  const feelers = ([1, -1] as const).map((s) => {
    const g = new THREE.Group();
    g.position.set(0.02 * s, 0.27, 0.38);
    g.add(
      curl(
        [
          [0, 0, 0],
          [0.09 * s, 0.08, 0.17],
          [0.2 * s, 0.1, 0.36],
          [0.32 * s, 0.05, 0.52],
        ],
        0.007,
        0.003,
        pale
      )
    );
    return { g, s };
  });
  const tail = new THREE.Group();
  for (let i = 0; i < 7; i += 1) {
    const k = 1 - Math.abs(i - 2.4) * 0.07;
    tail.add(
      ball(
        [0.047 * k, 0.047 * k, 0.05],
        [0, 0.215, 0.04 - i * 0.066],
        green,
        true
      )
    );
  }
  tail.add(ball([0.014, 0.01, 0.25], [0, 0.262, -0.14], pale, true));
  return assemble({
    body: [
      fuse(tail),
      ball([0.066, 0.066, 0.075], [0, 0.23, 0.12], green),
      ball([0.052, 0.05, 0.05], [0, 0.235, 0.21], green, true),
      ball([0.012, 0.03, 0.1], [0, 0.27, 0.15], pale, true),
      ball([0.035, 0.035, 0.05], [0, 0.235, 0.28], green, true),
      ball([0.058, 0.055, 0.048], [0, 0.24, 0.35], green, true),
      eyes(0.04, [0.056, 0.25, 0.362], gold),
      ...feelers.map((f) => f.g),
    ],
    wings: [
      ...wingPair({
        ...look,
        hinge: [0.035, 0.29, 0.15],
        outline: wide(0.92, 0.27),
        rest: 0,
        fold: 1.36,
        roll: 0.75,
      }),
      ...wingPair({
        ...look,
        hinge: [0.03, 0.27, 0.07],
        outline: wide(0.8, 0.22),
        rest: 0,
        fold: 1.42,
        roll: 0.85,
      }),
    ],
    legs: legPairs(
      [0.22, 0.13, 0.06].map((z, i) => ({
        hip: V(0.04, 0.2, z),
        joints: [
          V(0.1, 0.03, [0.1, 0.02, -0.06][i]),
          V(0.17, -0.19, [0.17, 0.03, -0.14][i]),
        ],
        radii: [0.011, 0.009, 0.005],
      })),
      pale
    ),
    anchors: {
      eye: [0.07, 0.28, 0.38],
      wing: [0.12, 0.3, -0.35],
      antenna: [0.2, 0.37, 0.72],
    },
    tick: (t) => {
      for (const { g, s } of feelers) {
        g.rotation.y = Math.sin(t * 1.3 + s) * 0.16;
        g.rotation.x = Math.sin(t * 1.9 + s * 0.6) * 0.1;
      }
    },
  });
}

// --------------------------------------------------------- the living lamps

export function glowworm(): BugModel {
  const under = matte("#c08a6c", { roughness: 0.7 });
  const dark = matte("#3a2620", { roughness: 0.6 });
  const green = lamp("#e9ffb0", "#6dff3c");
  const plate = matte("#ffffff", {
    roughness: 0.5,
    map: paint(128, (g, w, h) => {
      g.fillStyle = "#4a3028";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#2c1b17";
      g.lineWidth = w * 0.03;
      g.beginPath();
      g.moveTo(w / 2, 0);
      g.lineTo(w / 2, h);
      g.stroke();
      // Rosy back corners.
      g.fillStyle = "#e79a78";
      for (const x of [0.12, 0.88]) {
        g.beginPath();
        g.ellipse(w * x, h * 0.8, w * 0.13, h * 0.26, 0, 0, 7);
        g.fill();
      }
    }),
  });
  const COUNT = 11;
  const links: THREE.Group[] = [];
  const restZ = (i: number) => 0.3 - i * 0.088;
  const restY = (i: number) => 0.13 + Math.max(0, i - 7) ** 1.6 * 0.017;
  for (let i = 0; i < COUNT; i += 1) {
    const link = new THREE.Group();
    const wide = 0.115 + 0.045 * Math.sin(((i + 1.2) / COUNT) * Math.PI);
    const isLit = i >= COUNT - 3;
    link.add(
      ball(
        [wide * 0.93, 0.062, 0.062],
        [0, -0.022, 0],
        isLit ? green : under,
        true
      ),
      plateLink([wide, 0.055, 0.066], [0, 0.015, 0], plate)
    );
    if (isLit) {
      // The light shows below and between the plates.
      link.children[0].scale.set(wide * 1.03, 0.075, 0.068);
      link.children[1].scale.set(0.8, 0.9, 0.62);
    }
    links.push(link);
  }
  const legs = legPairs(
    [0, 1, 2].map((i) => ({
      hip: V(0.09, -0.02, 0),
      joints: [
        V(0.08, 0.02, [0.05, 0.0, -0.03][i]),
        V(0.13, -0.1, [0.1, 0.01, -0.06][i]),
      ],
      radii: [0.018, 0.015, 0.007],
    })),
    dark
  );
  legs.forEach((leg, i) => links[Math.floor(i / 2)].add(leg.pivot));
  const head = new THREE.Group();
  head.add(
    ball([0.05, 0.04, 0.06], [0, 0.0, 0], dark, true),
    eyes(0.022, [0.036, 0.01, 0.035]),
    both((s) =>
      limb(
        [
          V(0.02 * s, 0.01, 0.04),
          V(0.045 * s, 0.03, 0.09),
          V(0.055 * s, 0.03, 0.12),
        ],
        [0.009, 0.008, 0.005],
        dark
      )
    )
  );
  // The hood her head hides under.
  const hood = painted(
    [0.135, 0.05, 0.1],
    [0, 0.155, 0.385],
    matte("#ffffff", {
      roughness: 0.5,
      map: paint(128, (g, w, h) => {
        g.fillStyle = "#efae8a";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#4a3028";
        g.beginPath();
        g.ellipse(w / 2, h * 0.58, w * 0.35, h * 0.4, 0, 0, 7);
        g.fill();
      }),
    }),
    -0.12
  );
  const bloom = halo(green, "150,255,90", 0.85, [0, 0.17, -0.52]);
  const place = (i: number, t: number, walk: number, shy: number) => {
    const wave = Math.sin(t * 6 - i * 0.75) * walk;
    links[i].position.set(
      Math.sin(t * 1.1 - i * 0.35) * 0.006 * i,
      restY(i) + Math.max(0, wave) * 0.022 + Math.max(0, i - 6) * 0.012 * shy,
      restZ(i) + wave * 0.01
    );
    links[i].rotation.x = Math.max(0, i - 7) * 0.1;
  };
  links.forEach((_, i) => place(i, 0, 0, 0));
  const model = assemble({
    body: [...links, head, hood, bloom.sprite],
    ridingLegs: legs,
    anchors: {
      light: [0.03, 0.24, -0.5],
      head: [0.03, 0.21, 0.42],
      foot: [0.21, 0.04, 0.32],
    },
    tick: (t, motion) => {
      links.forEach((_, i) => place(i, t, motion.walk, motion.shy));
      // She peeps out from under her hood.
      const peep = 0.5 + 0.5 * Math.sin(t * 0.9);
      head.position.set(
        0,
        0.125,
        0.425 + 0.045 * peep * (1 - motion.shy) - 0.05 * motion.shy
      );
      bloom.update();
    },
  });
  model.root.userData.glow = [green];
  return model;
}

/** Fine long grooves on a click beetle's covers. */
const grooves: Painter = (g, w, h) => {
  const c = g.createLinearGradient(0, 0, w, 0);
  c.addColorStop(0, "#3a2114");
  c.addColorStop(0.5, "#6b4326");
  c.addColorStop(1, "#3a2114");
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  g.lineWidth = w * 0.012;
  g.strokeStyle = "rgba(24,11,6,0.65)";
  for (const s of [-1, 1])
    for (let i = 1; i < 8; i += 1) {
      g.beginPath();
      g.moveTo(w * (0.5 + s * i * 0.052), 0);
      g.quadraticCurveTo(
        w * (0.5 + s * i * 0.062),
        h * 0.5,
        w * (0.5 + s * i * 0.022),
        h
      );
      g.stroke();
    }
};

export function headlightbeetle(): BugModel {
  const brown = shell("#4a2b1a", { roughness: 0.45, clearcoat: 0.6 });
  const dark = shell("#2a1710", { roughness: 0.45, clearcoat: 0.6 });
  const green = lamp("#f0ffb8", "#5cff52");
  const belly = lamp("#fff2a8", "#c8ff3a");
  const wings = hindWings(0.24, 0.06, 0.9);
  const front = new THREE.Group();
  front.position.set(0, 0.17, 0.1);
  front.add(
    painted([0.17, 0.095, 0.19], [0, 0.03, 0.14], brown, -0.12),
    // The sharp back corners of a click beetle.
    both((s) =>
      limb(
        [
          V(0.13 * s, 0.02, 0.06),
          V(0.17 * s, 0.015, -0.03),
          V(0.19 * s, 0.01, -0.09),
        ],
        [0.05, 0.034, 0.01],
        brown
      )
    ),
    // The lamps, each in a dark rim.
    both((s) => {
      const g = new THREE.Group();
      g.add(
        ball([0.052, 0.034, 0.06], [0.112 * s, 0.078, 0.055], dark, true),
        ball([0.044, 0.038, 0.051], [0.114 * s, 0.085, 0.055], green, true)
      );
      return g;
    }),
    painted([0.1, 0.06, 0.07], [0, 0.015, 0.32], dark),
    eyes(0.036, [0.082, 0.02, 0.345]),
    both((s) => {
      const g = new THREE.Group();
      const at = (i: number): Vec => [
        (0.05 + i * 0.03) * s,
        0.02 + Math.sin(i * 0.35) * 0.05,
        0.37 + i * 0.03 - i * i * 0.0022,
      ];
      for (let i = 0; i < 9; i += 1)
        g.add(limb([at(i), at(i + 1)], [0.008, 0.014], dark));
      return g;
    })
  );
  const glows = [
    halo(green, "130,255,110", 0.36, [0.114, 0.1, 0.055]),
    halo(green, "130,255,110", 0.36, [-0.114, 0.1, 0.055]),
  ];
  front.add(...glows.map((g) => g.sprite));
  const below = halo(belly, "210,255,90", 0.6, [0, 0.12, 0.02]);
  const model = assemble({
    body: [
      ball([0.165, 0.085, 0.4], [0, 0.15, -0.26], dark),
      ball([0.12, 0.05, 0.07], [0, 0.085, 0.0], belly),
      below.sprite,
      front,
    ],
    covers: wingCovers(
      [0.19, 0.135, 0.43],
      [0, 0.155, -0.27],
      shell("#ffffff", {
        map: paint(512, grooves),
        roughness: 0.42,
        clearcoat: 0.6,
      }),
      0.16
    ),
    wings,
    legs: legPairs(sixLegs(0.13, 0.1, [0.22, 0.02, -0.14], 0.25, 0.02), dark),
    anchors: {
      lights: [0.114, 0.3, 0.16],
      eye: [0.1, 0.22, 0.47],
      hinge: [0.02, 0.28, 0.1],
    },
    tick: (t, motion) => {
      tuckAway(wings, motion.fly);
      // It bends at the hinge: a slow nod, and a quick click when startled.
      const click = Math.max(0, Math.sin(t * 9)) ** 6 * motion.shy;
      front.rotation.x = Math.sin(t * 1.2) * 0.025 - click * 0.4;
      glows.forEach((g) => g.update());
      below.update();
      below.sprite.material.opacity *= 0.25 + 0.75 * motion.fly;
    },
  });
  model.root.userData.glow = [green, belly];
  return model;
}
export function railroadworm(): BugModel {
  const red = lamp("#d8200c", "#ff1606", 1.15);
  const green = lamp("#efffb0", "#7dff38");
  const jaw = shell("#5a2412", { roughness: 0.4 });
  const skin = matte("#ffffff", {
    roughness: 0.42,
    map: paint(128, (g, w, h) => {
      // A honey-brown plate with a paler, softer join.
      const c = g.createLinearGradient(0, 0, 0, h);
      c.addColorStop(0, "#f0cf8e");
      c.addColorStop(0.25, "#a8672c");
      c.addColorStop(0.75, "#8c4f20");
      c.addColorStop(1, "#f0cf8e");
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(240,207,142,0.75)";
      g.fillRect(w * 0.485, 0, w * 0.03, h);
    }),
  });
  const COUNT = 13;
  const LENGTH = 0.092;
  const links: THREE.Group[] = [];
  const blooms: ReturnType<typeof halo>[] = [];
  for (let i = 0; i < COUNT; i += 1) {
    const link = new THREE.Group();
    const wide =
      0.062 + 0.026 * Math.sin(((i + 1) / (COUNT + 1)) * Math.PI) ** 0.7;
    link.add(plateLink([wide, wide * 0.86, 0.064], [0, 0, 0], skin));
    // Eleven pairs of windows.
    if (i > 0 && i < 12) {
      for (const s of [1, -1])
        link.add(
          ball(
            [0.017, 0.022, 0.026],
            [wide * 0.93 * s, 0.028, -0.02],
            green,
            true
          )
        );
      if (i % 3 === 2) {
        const bloom = halo(green, "150,255,90", 0.42, [0, 0.05, 0]);
        blooms.push(bloom);
        link.add(bloom.sprite);
      }
    }
    links.push(link);
  }
  const legs = legPairs(
    [0, 1, 2].map((i) => ({
      hip: V(0.05, -0.03, 0.0),
      joints: [
        V(0.07, 0.01, [0.05, 0.01, -0.03][i]),
        V(0.11, -0.082, [0.09, 0.02, -0.05][i]),
      ],
      radii: [0.016, 0.013, 0.006],
    })),
    jaw
  );
  legs.forEach((leg, i) => links[Math.floor(i / 2)].add(leg.pivot));
  const head = new THREE.Group();
  const headBloom = halo(red, "255,70,40", 0.5, [0, 0.03, 0.05]);
  head.add(
    ball([0.064, 0.056, 0.07], [0, 0.005, 0.02], red),
    eyes(0.02, [0.05, 0.03, 0.055]),
    both((s) => {
      const g = new THREE.Group();
      g.add(
        curl(
          [
            V(0.03 * s, -0.015, 0.075),
            V(0.035 * s, -0.018, 0.11),
            V(0.01 * s, -0.018, 0.125),
          ],
          0.01,
          0.004,
          jaw
        ),
        limb(
          [
            V(0.045 * s, 0.015, 0.07),
            V(0.07 * s, 0.03, 0.11),
            V(0.08 * s, 0.03, 0.13),
          ],
          [0.008, 0.007, 0.004],
          jaw
        )
      );
      return g;
    }),
    headBloom.sprite
  );
  /** A lazy S, sliding along the body as it goes. */
  const place = (t: number, walk: number, shy: number) => {
    const x = (i: number) =>
      Math.sin(i * 0.62 - t * (0.5 + walk * 0.01)) *
      0.062 *
      Math.min(1, 0.25 + i * 0.16) *
      (1 + shy * 0.7);
    links.forEach((link, i) => {
      const lift = Math.max(0, Math.sin(t * 7 - i * 0.8)) * walk;
      link.position.set(x(i), 0.09 + lift * 0.02, 0.44 - i * LENGTH);
      link.rotation.y = Math.atan2(x(i - 0.5) - x(i + 0.5), LENGTH);
    });
    head.position.set(x(-0.8), 0.098 + Math.sin(t * 1.6) * 0.006, 0.52);
    head.rotation.y = Math.sin(t * 0.8) * 0.22;
  };
  place(0, 0, 0);
  const model = assemble({
    body: [...links, head],
    ridingLegs: legs,
    anchors: {
      headlight: [0.02, 0.16, 0.56],
      windows: [0.12, 0.14, -0.1],
      foot: [0.14, 0.05, 0.42],
    },
    tick: (t, motion) => {
      place(t, motion.walk, motion.shy);
      blooms.forEach((b) => b.update());
      headBloom.update();
    },
  });
  model.root.userData.glow = [red, green];
  return model;
}

// ----------------------------------------------------- the ones that hide

/**
 * A soft sheet along +z from its base, as wide as `half` says: a leaf, a
 * flap on a leg, a fan. Its picture's u runs edge to edge and v from the base
 * to the tip, so a midrib is always down the middle.
 */
function sheet(o: {
  length: number;
  half: (v: number) => number;
  lift: (u: number, v: number) => number;
  rows?: number;
  cols?: number;
}): THREE.BufferGeometry {
  const rows = o.rows ?? 24;
  const cols = o.cols ?? 12;
  const geometry = new THREE.PlaneGeometry(1, 1, cols, rows);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const u = uv.getX(i) * 2 - 1;
    const v = uv.getY(i);
    pos.setXYZ(i, -u * o.half(v), o.lift(u, v), v * o.length);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A living leaf: a pale midrib, side veins, and edges gone a little brown. */
function leafPainter(seed: number, isNibbled: boolean): Painter {
  return (g, w, h) => {
    const c = g.createLinearGradient(0, 0, w, 0);
    c.addColorStop(0, "#7fae2c");
    c.addColorStop(0.5, "#a5cf48");
    c.addColorStop(1, "#7fae2c");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    const rand = rng(seed);
    for (let i = 0; i < 260; i += 1) {
      g.fillStyle = i % 2 ? "rgba(202,228,110,0.16)" : "rgba(70,118,20,0.16)";
      g.beginPath();
      g.arc(rand() * w, rand() * h, w * (0.01 + rand() * 0.04), 0, 7);
      g.fill();
    }
    g.lineCap = "round";
    for (const [color, width] of [
      ["rgba(76,120,24,0.55)", 0.022],
      ["#d9eb93", 0.01],
    ] as const) {
      g.strokeStyle = color;
      for (let i = 1; i < 9; i += 1)
        for (const s of [-1, 1]) {
          const y = h * (1 - i / 9.5);
          g.lineWidth = w * width;
          g.beginPath();
          g.moveTo(w / 2, y + h * 0.05);
          g.quadraticCurveTo(
            w * (0.5 + s * 0.26),
            y + h * 0.075,
            w * (0.5 + s * 0.47),
            y + h * 0.15
          );
          g.stroke();
        }
      g.lineWidth = w * width * 2.4;
      g.beginPath();
      g.moveTo(w / 2, 0);
      g.lineTo(w / 2, h);
      g.stroke();
    }
    if (!isNibbled) return;
    for (let i = 0; i < 44; i += 1) {
      const s = rand() > 0.5 ? 1 : 0;
      const y = h * (0.1 + rand() * 0.8);
      g.fillStyle = ["#a9702c", "#c08f3a", "#7d4c1e"][i % 3];
      g.beginPath();
      g.ellipse(
        s * w,
        y,
        w * (0.012 + rand() * 0.035),
        h * (0.008 + rand() * 0.026),
        0,
        0,
        7
      );
      g.fill();
    }
    // Two eye-like spots, as on the real one.
    g.fillStyle = "rgba(148,98,38,0.55)";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(w * (0.5 + s * 0.27), h * 0.55, w * 0.035, h * 0.022, 0, 0, 7);
      g.fill();
    }
  };
}

/** The leaf on its back, tail (or tip) to shoulders. */
const LEAF_BACK = {
  length: 0.8,
  half: (v: number) =>
    0.32 *
      Math.sin(Math.PI * Math.min(1, 0.004 + v * 0.93)) ** 0.72 *
      (1 - 0.09 * Math.max(0, Math.sin(v * 24)) ** 6) *
      (1 - 0.12 * v) +
    0.012,
  lift: (u: number, v: number) =>
    (0.05 * (1 - u * u) - 0.035 * u ** 4) * Math.min(1, v * 3) +
    0.05 * Math.sin(v * Math.PI),
};

/**
 * Real leaves for the leaf insect to hide among: its own shape and greens,
 * from the stalk at the middle out along +z.
 */
export function livingLeaves(): (seed: number) => THREE.Mesh {
  const looks = [11, 12, 13].map((seed) =>
    matte("#ffffff", {
      side: THREE.DoubleSide,
      roughness: 0.62,
      map: paint(256, leafPainter(seed, seed === 12)),
    })
  );
  return (seed) => {
    const mesh = new THREE.Mesh(
      sheet({
        length: LEAF_BACK.length,
        // Its widest part is toward the tip, like the bug's.
        half: (v) => LEAF_BACK.half(1 - v),
        lift: (u, v) =>
          LEAF_BACK.lift(u, 1 - v) - 0.07 * v * v * (0.4 + (seed % 3) * 0.4),
        rows: 18,
        cols: 8,
      }),
      looks[seed % looks.length]
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
}

export function leafinsect(): BugModel {
  const both2 = { side: THREE.DoubleSide, roughness: 0.62 };
  const leaf = matte("#ffffff", {
    ...both2,
    map: paint(512, leafPainter(5, true)),
  });
  const flapMat = matte("#ffffff", {
    ...both2,
    map: paint(256, leafPainter(8, true)),
  });
  const green = matte("#96c23e", { roughness: 0.65 });
  const stem = matte("#86ac35", { roughness: 0.7 });
  const whole = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, at: Vec, turn = 0) => {
    const mesh = new THREE.Mesh(geometry, leaf);
    mesh.position.set(...at);
    mesh.rotation.y = turn;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    whole.add(mesh);
  };
  // The broad leaf of its back, tail first, with a wavy, nibbled edge.
  add(sheet({ ...LEAF_BACK, rows: 72, cols: 16 }), [0, 0.19, -0.66]);
  // The shoulders, and the small leaf behind the head.
  add(
    sheet({
      length: 0.22,
      half: (v) => 0.05 + 0.075 * Math.sin(Math.PI * (0.15 + v * 0.8)),
      lift: (u, v) => 0.035 * (1 - u * u) + v * 0.02,
    }),
    [0, 0.21, 0.1]
  );
  add(
    sheet({
      length: 0.11,
      half: (v) => 0.075 - 0.03 * v,
      lift: (u) => 0.03 * (1 - u * u),
    }),
    [0, 0.235, 0.3]
  );
  const head = new THREE.Group();
  head.position.set(0, 0.245, 0.43);
  head.add(
    ball([0.056, 0.046, 0.07], [0, 0, 0.01], green),
    eyes(0.02, [0.05, 0.016, 0.04]),
    both((s) =>
      limb(
        [
          V(0.025 * s, 0.02, 0.06),
          V(0.05 * s, 0.035, 0.1),
          V(0.06 * s, 0.035, 0.13),
        ],
        [0.007, 0.006, 0.004],
        stem
      )
    )
  );
  whole.add(ball([0.055, 0.035, 0.28], [0, 0.205, 0.08], green), head);
  const specs: LegSpec[] = [
    {
      hip: V(0.05, 0.22, 0.33),
      joints: [V(0.13, 0.0, 0.17), V(0.08, -0.1, 0.32), V(0.09, -0.215, 0.37)],
      radii: [0.014, 0.013, 0.011, 0.006],
    },
    {
      hip: V(0.08, 0.21, 0.2),
      joints: [V(0.2, 0.0, 0.05), V(0.31, -0.1, -0.03), V(0.35, -0.205, -0.02)],
      radii: [0.014, 0.013, 0.011, 0.006],
    },
    {
      hip: V(0.07, 0.205, 0.12),
      joints: [V(0.22, 0.0, -0.12), V(0.31, -0.1, -0.28), V(0.34, -0.2, -0.32)],
      radii: [0.014, 0.013, 0.011, 0.006],
    },
  ];
  const legs = legPairs(specs, stem);
  legs.forEach((leg, n) => {
    const pair = Math.floor(n / 2);
    const mirror = (p: Vec) => new THREE.Vector3(p[0] * leg.side, p[1], p[2]);
    const [a, b] = specs[pair].joints.map(mirror);
    // A leafy flap on the thigh, and a smaller one on the shin.
    for (const [from, to, wide] of [
      [new THREE.Vector3(), a, pair === 0 ? 0.075 : 0.06],
      [a, b, 0.038],
    ] as const) {
      const length = from.distanceTo(to);
      const flap = new THREE.Mesh(
        sheet({
          length,
          half: (v) =>
            wide * Math.sin(Math.PI * (0.08 + v * 0.86)) ** 0.6 + 0.004,
          lift: (u) => 0.018 * (1 - u * u),
          rows: 12,
          cols: 6,
        }),
        flapMat
      );
      flap.position.copy(from);
      flap.lookAt(to);
      flap.castShadow = true;
      leg.pivot.add(flap);
    }
    whole.add(leg.pivot);
  });
  return assemble({
    body: [whole],
    ridingLegs: legs,
    anchors: {
      wing: [0.08, 0.31, -0.25],
      edge: [0.29, 0.2, -0.3],
      leg: [0.2, 0.25, 0.42],
    },
    tick: (t, motion) => {
      // A breeze comes and goes, and it rocks with it like any leaf.
      const breeze = 0.45 + 0.55 * Math.sin(t * 0.42) ** 2 + motion.walk * 0.7;
      whole.rotation.z =
        (Math.sin(t * 2.1) * 0.085 + Math.sin(t * 3.7) * 0.025) * breeze;
      whole.rotation.x = Math.sin(t * 1.6 + 1) * 0.03 * breeze;
      whole.position.x = Math.sin(t * 2.1) * 0.014 * breeze;
      head.rotation.y = Math.sin(t * 0.7) * 0.12;
    },
  });
}

const oakFore: Outline = (s) => {
  s.moveTo(0, 0.04);
  s.bezierCurveTo(0.18, 0.28, 0.52, 0.44, 0.88, 0.42);
  s.bezierCurveTo(0.8, 0.32, 0.77, 0.2, 0.76, 0.08);
  s.bezierCurveTo(0.74, -0.04, 0.68, -0.14, 0.6, -0.2);
  s.bezierCurveTo(0.4, -0.18, 0.16, -0.12, 0, -0.04);
};
const oakHind: Outline = (s) => {
  s.moveTo(0, 0.03);
  s.bezierCurveTo(0.2, 0.08, 0.5, 0.02, 0.62, -0.14);
  s.bezierCurveTo(0.62, -0.32, 0.5, -0.48, 0.34, -0.56);
  s.bezierCurveTo(0.24, -0.62, 0.16, -0.66, 0.1, -0.78);
  s.bezierCurveTo(0.05, -0.79, 0.04, -0.74, 0.06, -0.64);
  s.bezierCurveTo(0.08, -0.45, 0.02, -0.2, 0, -0.05);
};

/** The line down the leaf, from the tail right up to the wing's tip. */
const RIB: readonly XY[] = [
  [0.075, -0.78],
  [0.17, -0.5],
  [0.42, -0.08],
  [0.88, 0.42],
];

/** How far the rib leans up from the body when the wings are shut. */
export const DEAD_LEAF_LEAN = Math.atan2(
  RIB[3][1] - RIB[0][1],
  RIB[3][0] - RIB[0][0]
);

/** A dry leaf, drawn straight across both wings. */
function dryLeaf(outline: Outline, seed: number): Painter {
  return onWing(outline, (g, edge) => {
    const c = g.createLinearGradient(0.1, 0.2, 0.7, -0.4);
    c.addColorStop(0, "#b98a52");
    c.addColorStop(0.45, "#a8713a");
    c.addColorStop(1, "#c79a5c");
    flood(g, c);
    const rand = rng(seed);
    for (let i = 0; i < 90; i += 1) {
      g.fillStyle = [
        "rgba(96,56,24,0.16)",
        "rgba(232,196,132,0.16)",
        "rgba(140,84,36,0.2)",
      ][i % 3];
      g.beginPath();
      g.ellipse(
        rand(),
        rand() * 1.25 - 0.8,
        0.02 + rand() * 0.07,
        0.015 + rand() * 0.04,
        rand() * 3,
        0,
        7
      );
      g.fill();
    }
    powder(g, ["rgba(84,48,20,0.45)", "rgba(240,210,150,0.35)"], 900, seed);
    // Shade on one side of the rib, as if the leaf were folded there.
    patch(
      g,
      [...RIB, [1, 0.42], [1, -0.9], [0.1, -0.9]],
      "rgba(84,46,18,0.16)"
    );
    const path = new THREE.CatmullRomCurve3(
      RIB.map(([x, y]) => new THREE.Vector3(x, y, 0))
    );
    for (let i = 2; i < 10; i += 1) {
      const p = path.getPoint(i / 11);
      const reach = 0.3 * Math.sin((i / 11) * Math.PI);
      for (const [dx, dy] of [
        [-0.35, 1],
        [1, 0.1],
      ])
        line(
          g,
          [
            [p.x, p.y],
            [p.x + dx * reach * 0.6, p.y + dy * reach * 0.45],
            [p.x + dx * reach, p.y + dy * reach],
          ],
          "rgba(84,46,20,0.5)",
          0.006
        );
    }
    line(g, RIB, "#5a3216", 0.018);
    rim(g, edge, "rgba(84,46,20,0.7)", 0.014);
    // Specks of mould, like any old leaf.
    for (const [x, y, r] of [
      [0.42, 0.16, 0.02],
      [0.6, -0.05, 0.014],
      [0.3, -0.38, 0.016],
      [0.48, -0.28, 0.012],
    ]) {
      g.fillStyle = "rgba(70,38,16,0.75)";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.fillStyle = "rgba(236,214,170,0.8)";
      g.beginPath();
      g.arc(x, y, r * 0.45, 0, 7);
      g.fill();
    }
  });
}

/** Wings with one picture on top and another underneath. */
function twoFaced(
  spec: Parameters<typeof wingPair>[0],
  under: Painter
): Wing[] {
  const tops = wingPair(spec);
  const unders = wingPair({
    ...spec,
    painter: under,
    material: { ...OPAQUE, roughness: 0.9 },
  });
  return tops.map((wing, i) => {
    const top = wing.pivot.children[0] as THREE.Mesh;
    const below = unders[i].pivot.children[0] as THREE.Mesh;
    (top.material as THREE.Material).side = THREE.BackSide;
    (below.material as THREE.Material).side = THREE.FrontSide;
    wing.pivot.add(below);
    return wing;
  });
}

/**
 * Real dead leaves for it to hang among, cut from its own shut wings: the
 * stalk at the middle, the tip hanging down, one side facing +z.
 */
export function deadLeaves(): (seed: number) => THREE.Group {
  const parts = ([oakFore, oakHind] as const).map((outline, i) => {
    const shape = new THREE.Shape();
    outline(shape);
    const geometry = new THREE.ShapeGeometry(shape, 24);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox as THREE.Box3;
    const size = box.getSize(new THREE.Vector3());
    const pos = geometry.attributes.position;
    for (let k = 0; k < pos.count; k += 1)
      geometry.attributes.uv.setXY(
        k,
        (pos.getX(k) - box.min.x) / size.x,
        (pos.getY(k) - box.min.y) / size.y
      );
    // The tail is the stalk, and the rib hangs straight down from it.
    geometry.translate(-RIB[0][0], -RIB[0][1], i * -0.004);
    geometry.rotateZ(-Math.PI / 2 - DEAD_LEAF_LEAN);
    return {
      geometry,
      looks: [21, 22].map((seed) =>
        matte("#ffffff", {
          side: THREE.DoubleSide,
          roughness: 0.9,
          alphaTest: 0.02,
          map: paint(
            256,
            dryLeaf(outline, seed + i),
            Math.round((256 * size.y) / size.x)
          ),
        })
      ),
    };
  });
  return (seed) => {
    const group = new THREE.Group();
    for (const { geometry, looks } of parts) {
      const one = geometry.clone();
      const pos = one.attributes.position;
      // Each one has dried its own way.
      for (let k = 0; k < pos.count; k += 1) {
        const x = pos.getX(k);
        const y = pos.getY(k);
        pos.setZ(
          k,
          pos.getZ(k) +
            x * x * (0.3 + (seed % 3) * 0.25) +
            Math.sin(y * 2.4 + seed) * 0.05
        );
      }
      one.computeVertexNormals();
      const mesh = new THREE.Mesh(one, looks[seed % looks.length]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  };
}

export function deadleafbutterfly(): BugModel {
  const brown = matte("#4a2f1c", { roughness: 0.95 });
  const tan = matte("#a87b4a", { roughness: 0.9 });
  const fore = onWing(oakFore, (g, edge) => {
    const blue = g.createRadialGradient(0, 0, 0, 0, 0, 0.75);
    blue.addColorStop(0, "#1c3f9c");
    blue.addColorStop(0.6, "#2f7fe0");
    blue.addColorStop(1, "#1d4fae");
    flood(g, blue);
    // The dark tip, then the wide orange sash.
    patch(
      g,
      [
        [0.5, 0.6],
        [1, 0.6],
        [1, -0.4],
        [0.66, -0.4],
      ],
      "#1d1420"
    );
    g.strokeStyle = "#ff9a1f";
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(0.4, 0.46);
    g.quadraticCurveTo(0.58, 0.2, 0.7, -0.22);
    g.stroke();
    powder(g, ["rgba(255,255,255,0.12)"], 500, 4);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(0.72, 0.31, 0.017, 0, 7);
    g.fill();
    g.fillStyle = "#1d1420";
    g.beginPath();
    g.arc(0.5, 0.06, 0.03, 0, 7);
    g.fill();
    rim(g, edge, "#3a2418", 0.03);
  });
  const hind = onWing(oakHind, (g, edge) => {
    const blue = g.createRadialGradient(0.2, -0.1, 0, 0.2, -0.2, 0.6);
    blue.addColorStop(0, "#2f7fe0");
    blue.addColorStop(0.65, "#2a66c4");
    blue.addColorStop(1, "#5b4a4e");
    flood(g, blue);
    rim(g, edge, "#6b4a32", 0.09);
    powder(g, ["rgba(255,255,255,0.12)"], 400, 7);
  });
  const look = {
    rest: 1.52,
    mid: 0.55,
    flap: 0.85,
    speed: 3,
    material: {
      ...OPAQUE,
      roughness: 0.4,
      metalness: 0.25,
      iridescence: 0.6,
      iridescenceIOR: 1.5,
      emissive: "#123a80",
      emissiveIntensity: 0.18,
    },
  };
  const wings = [
    ...twoFaced(
      {
        ...look,
        hinge: [0.022, 0.3, 0.07],
        outline: oakFore,
        painter: fore,
      },
      dryLeaf(oakFore, 5)
    ),
    ...twoFaced(
      {
        ...look,
        hinge: [0.032, 0.292, 0.07],
        outline: oakHind,
        painter: hind,
      },
      dryLeaf(oakHind, 9)
    ),
  ];
  const feelers = new THREE.Group();
  feelers.add(
    both((s) => {
      const g = new THREE.Group();
      g.add(
        curl(
          [
            [0.02 * s, 0.32, 0.26],
            [0.06 * s, 0.39, 0.4],
            [0.1 * s, 0.42, 0.52],
          ],
          0.007,
          0.005,
          brown
        ),
        ball([0.012, 0.012, 0.03], [0.105 * s, 0.422, 0.535], tan, true)
      );
      return g;
    })
  );
  const coil: Vec[] = [];
  for (let i = 0; i <= 26; i += 1) {
    const a = i * 0.42;
    const r = 0.042 * (1 - i / 34);
    coil.push([0, 0.22 + Math.cos(a) * r, 0.285 + Math.sin(a) * r]);
  }
  return assemble({
    body: [
      ball([0.042, 0.045, 0.17], [0, 0.265, -0.12], brown),
      ball([0.055, 0.062, 0.1], [0, 0.275, 0.08], brown),
      fluff(
        "#2c1808",
        [0.054, 0.06, 0.1],
        [0, 0.275, 0.08],
        420,
        0.03,
        () => "#8a6238",
        3
      ),
      fluff(
        "#2c1808",
        [0.04, 0.043, 0.17],
        [0, 0.265, -0.12],
        420,
        0.018,
        () => "#7a5632",
        4
      ),
      ball(0.044, [0, 0.285, 0.2], brown, true),
      eyes(0.027, [0.033, 0.293, 0.215]),
      feelers,
      curl(coil, 0.006, 0.004, tan, 60),
    ],
    wings,
    legs: mothLegs(tan, 0.01),
    anchors: {
      rib: [0.07, 0.72, -0.01],
      stem: [0.06, 0.38, -0.66],
      tongue: [0.02, 0.22, 0.33],
    },
    tick: (t) => {
      feelers.rotation.x = Math.sin(t * 1.4) * 0.04;
    },
  });
}

export function tortoisebeetle(): BugModel {
  const GOLD = new THREE.Color("#ffcc45");
  const RUST = new THREE.Color("#d9441a");
  const gold = new THREE.MeshPhysicalMaterial({
    color: GOLD,
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    emissive: "#c88400",
    emissiveIntensity: 0.42,
  });
  /** Clear, with a bright rim like the lip of a glass. */
  const glassy = (isFront: boolean) =>
    new THREE.MeshPhysicalMaterial({
      map: paint(256, (g, w, h) => {
        g.fillStyle = "rgba(255,226,150,0.34)";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(255,240,196,0.8)";
        g.lineWidth = w * 0.014;
        g.beginPath();
        const [from, to] = isFront ? [-2.75, -0.39] : [-0.5, 3.64];
        g.ellipse(w / 2, h / 2, w * 0.485, h * 0.485, 0, from, to);
        g.stroke();
      }),
      transparent: true,
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    });
  const straw = matte("#e8b64a", { roughness: 0.5 });
  const dark = shell("#2a1a10", { roughness: 0.4 });
  const wings = hindWings(0.28, 0.1, 0.9);
  const glass = painted([0.45, 0.12, 0.36], [0, 0.12, 0.13], glassy(true));
  glass.castShadow = false;
  const rims = wingCovers([0.47, 0.17, 0.47], [0, 0.115, -0.05], glassy(false));
  rims.forEach((cover) => {
    (cover.pivot.children[0] as THREE.Mesh).castShadow = false;
  });
  return assemble({
    body: [
      ball([0.27, 0.08, 0.36], [0, 0.13, -0.03], dark),
      painted([0.27, 0.13, 0.16], [0, 0.15, 0.25], gold),
      ball([0.09, 0.055, 0.07], [0, 0.115, 0.4], straw, true),
      eyes(0.034, [0.075, 0.13, 0.425]),
      both((s) =>
        curl(
          [
            [0.04 * s, 0.12, 0.45],
            [0.12 * s, 0.14, 0.55],
            [0.2 * s, 0.12, 0.62],
          ],
          0.011,
          0.016,
          straw
        )
      ),
      glass,
    ],
    covers: [
      ...wingCovers([0.315, 0.27, 0.36], [0, 0.13, -0.05], gold),
      ...rims,
    ],
    wings,
    legs: legPairs(sixLegs(0.11, 0.17, [0.2, 0.0, -0.18], 0.3, 0.024), straw),
    anchors: {
      shell: [0.12, 0.38, -0.05],
      rim: [0.4, 0.18, -0.1],
      head: [0.05, 0.19, 0.42],
    },
    tick: (_t, motion) => {
      tuckAway(wings, motion.fly);
      // Bothered, its gold drains away to orange-red.
      gold.color.lerpColors(GOLD, RUST, motion.shy);
      gold.metalness = 0.92 - 0.6 * motion.shy;
      gold.emissive.set("#c88400").lerp(RUST, motion.shy * 0.5);
    },
  });
}

// ---------------------------------------------------------- the dancer

/** A peacock spider's fan, tail at the top: the same on both sides. */
const fanPainter: Painter = (g, w, h) => {
  const half = (s: 1 | -1) => {
    const X = (u: number) => w * (0.5 + (s * u) / 2);
    const Y = (v: number) => h * v;
    const area = (points: readonly XY[], color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(X(points[0][0]), Y(points[0][1]));
      for (let i = 1; i < points.length; i += 1)
        g.lineTo(X(points[i][0]), Y(points[i][1]));
      g.closePath();
      g.fill();
    };
    // The flaps he folds away: orange, with blue bands.
    area(
      [
        [0.52, 0],
        [1, 0],
        [1, 1],
        [0.52, 1],
      ],
      "#ff8a1c"
    );
    for (let i = 0; i < 5; i += 1) {
      const y = 0.16 + i * 0.16;
      area(
        [
          [0.52, y],
          [0.96, y - 0.05],
          [0.96, y + 0.02],
          [0.52, y + 0.07],
        ],
        "#1c49c9"
      );
    }
    // Red and turquoise down the middle.
    area(
      [
        [0, 0],
        [0.54, 0],
        [0.54, 1],
        [0, 1],
      ],
      "#16b8c9"
    );
    area(
      [
        [0.38, 0],
        [0.56, 0],
        [0.56, 1],
        [0.38, 1],
      ],
      "#e8262c"
    );
    area(
      [
        [0, 0.08],
        [0.13, 0.16],
        [0.13, 0.84],
        [0, 0.95],
      ],
      "#e8262c"
    );
    for (const y of [0.28, 0.48, 0.68])
      area(
        [
          [0.1, y],
          [0.4, y - 0.05],
          [0.4, y + 0.02],
          [0.1, y + 0.07],
        ],
        "#e8262c"
      );
  };
  half(1);
  half(-1);
  const rand = rng(6);
  for (let i = 0; i < 1600; i += 1) {
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.14)" : "rgba(20,10,60,0.12)";
    g.fillRect(rand() * w, rand() * h, 2, 4);
  }
  g.strokeStyle = "#fff4e0";
  g.lineWidth = w * 0.03;
  g.strokeRect(0, 0, w, h);
};

export function peacockspider(): BugModel {
  const fur = matte("#4a3a30", { roughness: 1 });
  const legMat = matte("#7a6654", { roughness: 0.95 });
  const black = matte("#1c1820", { roughness: 0.9 });
  const white = matte("#fffaf0", { roughness: 1 });
  const y = 0.16;
  const specs: LegSpec[] = [1.05, 0.42, -0.3, -0.95].map((a, i) => {
    const r = 0.4 * [0.95, 0.85, 1.55, 1.0][i];
    const c = Math.cos(a);
    const s = Math.sin(a);
    const thick = 0.034;
    return {
      hip: V(0.14 * (0.7 + 0.3 * c), y, 0.12 + s * 0.11),
      joints: [
        V(c * r * 0.42, 0.09, s * r * 0.42),
        V(c * r * 0.74, -y * 0.35, s * r * 0.74),
        V(c * r, -y + thick * 0.3, s * r),
      ],
      radii: [thick * 1.1, thick, thick * 0.75, thick * 0.42],
    };
  });
  const legs = [...legPairs(specs, legMat).filter((_, i) => i < 4 || i > 5)];
  // The third pair are his dancing legs: longer, dark, with white tips.
  const dancers = legPairs(specs, black).slice(4, 6);
  legs.splice(4, 0, ...dancers);
  dancers.forEach((leg, n) => {
    const [, b, c] = specs[2].joints;
    const tip = fluff(
      "#2a1a12",
      [0.02, 0.062, 0.02],
      [
        (b[0] * 0.1 + c[0] * 0.9) * leg.side,
        b[1] * 0.1 + c[1] * 0.9 + 0.01,
        b[2] * 0.1 + c[2] * 0.9,
      ],
      150,
      0.03,
      () => "#ffffff",
      n + 3,
      0.006
    );
    leg.pivot.add(tip);
  });
  const palps = both((s) => {
    const g = new THREE.Group();
    g.add(
      limb(
        [
          V(0.09 * s, 0.17, 0.38),
          V(0.105 * s, 0.14, 0.45),
          V(0.075 * s, 0.1, 0.475),
        ],
        [0.02, 0.022, 0.018],
        white
      )
    );
    return g;
  });
  const eyeMat = new THREE.MeshPhysicalMaterial(EYE_BLACK);
  const front = new THREE.Group();
  front.add(
    ball([0.16, 0.14, 0.19], [0, 0.235, 0.19], fur),
    fluff(
      "#2a1a12",
      [0.155, 0.135, 0.185],
      [0, 0.235, 0.19],
      1300,
      0.027,
      (x, up, z) => {
        if (z > 0.7) return up > 0.45 ? "#e2502a" : "#fff2dc";
        const across = Math.abs(x);
        if (up > 0 && across < 0.12) return "#f6e6c8";
        if (up > 0 && across > 0.3 && across < 0.5) return "#d8452a";
        return across > 0.82 ? "#f3e6d0" : "#3a2c26";
      },
      11
    ),
    eyes(0.06, [0.062, 0.262, 0.355], eyeMat),
    eyes(0.032, [0.134, 0.288, 0.312], eyeMat),
    eyes(0.014, [0.13, 0.33, 0.23], eyeMat),
    eyes(0.026, [0.118, 0.34, 0.12], eyeMat)
  );
  // The fan rides on his tail, hinged at his waist.
  const lifted = new THREE.Group();
  lifted.position.set(0, 0.24, 0.0);
  const cloth = new THREE.MeshPhysicalMaterial({
    map: paint(256, fanPainter),
    side: THREE.DoubleSide,
    roughness: 0.45,
    iridescence: 0.7,
    iridescenceIOR: 1.6,
    emissive: "#ffffff",
    emissiveIntensity: 0.12,
  });
  cloth.emissiveMap = cloth.map;
  const fan = new THREE.Mesh(
    sheet({
      length: 0.56,
      half: (v) => 0.4 * Math.sin(Math.PI * (0.1 + v * 0.885)) ** 0.55,
      lift: (u, v) =>
        0.085 * Math.sin(Math.PI * (0.1 + v * 0.8)) -
        0.05 * u * u * Math.min(1, (1 - v) * 3),
      rows: 28,
      cols: 20,
    }),
    cloth
  );
  fan.castShadow = true;
  fan.rotation.y = Math.PI;
  fan.position.set(0, 0.075, 0.03);
  lifted.add(
    ball([0.145, 0.105, 0.2], [0, 0.02, -0.2], fur),
    fluff(
      "#2a1a12",
      [0.14, 0.1, 0.195],
      [0, 0.02, -0.2],
      600,
      0.035,
      (_x, up) => (up < -0.1 ? "#d9c6a8" : "#6b5444"),
      12
    ),
    fan
  );
  const open = (shy: number, t: number) => {
    lifted.rotation.x = 0.16 + shy * 1.2;
    lifted.rotation.z = Math.sin(t * 4.2) * 0.16 * shy;
    fan.scale.x = 0.46 + 0.54 * shy;
  };
  open(0, 0);
  return assemble({
    body: [front, palps, lifted],
    legs,
    anchors: {
      fan: [0.05, 0.42, -0.25],
      legs: [0.44, 0.16, 0.02],
      eye: [0.07, 0.3, 0.41],
    },
    tick: (t, motion) => {
      open(motion.shy, t);
      front.rotation.y = Math.sin(t * 0.8) * 0.16 * (1 - motion.shy);
      front.rotation.z = Math.sin(t * 1.3) * 0.07;
      palps.position.y = Math.abs(Math.sin(t * 5)) * 0.018;
      // Two legs up, and a wave: now both, now one after the other.
      dancers.forEach((leg) => {
        const wave = Math.sin(t * 4.2 + (leg.side === 1 ? 0 : 0.6)) * 0.22;
        leg.pivot.rotation.z += (1.12 + wave) * motion.shy * leg.side;
      });
    },
  });
}

// ------------------------------------------------------------ wolf spider

/**
 * A mother wolf spider with her babies on her back. Her eyes are in the real
 * order: four small in a row, two big ones above, two more behind them.
 */
export function wolfspider(): BugModel {
  const skin = matte("#6d4f36", { roughness: 1 });
  const legSkin = matte("#86644a", { roughness: 0.95 });
  const REACH = [
    { a: 1.02, r: 0.66, z: 0.27 },
    { a: 0.36, r: 0.56, z: 0.2 },
    { a: -0.4, r: 0.56, z: 0.12 },
    { a: -1.02, r: 0.76, z: 0.05 },
  ];
  const legs = legPairs(
    REACH.map(({ a, r, z }) => {
      const c = Math.cos(a) * r;
      const s = Math.sin(a) * r;
      return {
        hip: V(0.11, 0.19, z),
        joints: [
          V(c * 0.38, 0.17, s * 0.38),
          V(c * 0.72, 0.0, s * 0.72),
          V(c, -0.175, s),
        ],
        radii: [0.036, 0.036, 0.025, 0.012],
      };
    }),
    legSkin
  );
  // Dark bands, as on her own legs.
  const band = matte("#3f2c1f", { roughness: 1 });
  legs.forEach((leg, i) => {
    const { a, r } = REACH[Math.floor(i / 2)];
    const c = Math.cos(a) * r * leg.side;
    const s = Math.sin(a) * r;
    for (const k of [0.3, 0.62]) {
      const from = [V(0, 0, 0), V(c * 0.38, 0.17, s * 0.38)];
      const to = V(c * 0.72, 0, s * 0.72);
      const [p, q] = k < 0.4 ? from : [from[1], to];
      const at = (u: number) =>
        V(
          p[0] + (q[0] - p[0]) * u,
          p[1] + (q[1] - p[1]) * u,
          p[2] + (q[2] - p[2]) * u
        );
      leg.pivot.add(limb([at(0.55), at(0.78)], [0.039, 0.037], band));
    }
  });

  const front = new THREE.Group();
  const eyeMat = new THREE.MeshPhysicalMaterial(EYE_BLACK);
  front.add(
    ball([0.17, 0.13, 0.25], [0, 0.235, 0.2], skin),
    ball([0.115, 0.115, 0.1], [0, 0.265, 0.385], skin),
    fuzz(
      [0.168, 0.128, 0.247],
      [0, 0.235, 0.2],
      2200,
      0.032,
      (x, y) =>
        y > 0 && Math.abs(x) < 0.24
          ? "#d9b98a"
          : Math.abs(x) > 0.82
            ? "#c4a078"
            : "#4c3524",
      61,
      0.0034
    ),
    eyes(0.05, [0.052, 0.292, 0.462], eyeMat),
    eyes(0.034, [0.082, 0.362, 0.385], eyeMat),
    eyes(0.017, [0.022, 0.232, 0.48], eyeMat),
    eyes(0.016, [0.062, 0.23, 0.468], eyeMat),
    both((s) => ball([0.04, 0.07, 0.042], [0.043 * s, 0.155, 0.44], band, true))
  );
  const palps = both((s) =>
    limb(
      [
        V(0.09 * s, 0.17, 0.4),
        V(0.12 * s, 0.16, 0.54),
        V(0.075 * s, 0.06, 0.6),
      ],
      [0.022, 0.024, 0.016],
      legSkin
    )
  );

  const abdomen = new THREE.Group();
  abdomen.add(
    ball([0.22, 0.18, 0.3], [0, 0.25, -0.31], skin),
    fuzz(
      [0.217, 0.177, 0.297],
      [0, 0.25, -0.31],
      2000,
      0.034,
      (x, y) => (y > 0.2 && Math.abs(x) < 0.3 ? "#c9a578" : "#5b412d"),
      62,
      0.0034
    )
  );
  // The babies: tiny round spiders, holding on all over her back.
  const baby = [
    matte("#c9a06a", { roughness: 0.9 }),
    matte("#a97d4e", { roughness: 0.9 }),
  ];
  const tinyLeg = matte("#8d6a45", { roughness: 1 });
  const crowd = [new THREE.Group(), new THREE.Group()];
  const rand = rng(63);
  const up = V(0, 1, 0);
  for (let i = 0; i < 40; i += 1) {
    const y = 1 - 0.86 * ((i + 0.5) / 40);
    const a = i * 2.399963;
    const ring = Math.sqrt(1 - y * y);
    const out = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
    const one = new THREE.Group();
    const coat = baby[i % 2];
    one.add(
      ball([0.036, 0.032, 0.042], [0, 0.034, -0.022], coat, true),
      ball([0.026, 0.024, 0.028], [0, 0.034, 0.034], coat, true),
      eyes(0.0105, [0.013, 0.046, 0.055], eyeMat)
    );
    for (const s of [1, -1])
      for (const z of [0.045, 0.02, -0.005, -0.03])
        one.add(
          limb(
            [
              V(0.018 * s, 0.03, z * 0.5),
              V(0.052 * s, 0.05, z * 1.2),
              V(0.074 * s, 0.004, z * 1.7),
            ],
            [0.006, 0.006, 0.004],
            tinyLeg
          )
        );
    one.position.set(out.x * 0.235, 0.25 + out.y * 0.195, -0.31 + out.z * 0.31);
    one.quaternion.setFromUnitVectors(new THREE.Vector3(...up), out);
    one.rotateY(rand() * 6.3);
    one.scale.setScalar(0.95 + rand() * 0.3);
    crowd[i % 2].add(one);
  }
  abdomen.add(...crowd);

  return assemble({
    body: [abdomen, front, palps],
    legs,
    anchors: {
      eye: [0.052, 0.31, 0.5],
      babies: [0.08, 0.47, -0.3],
      legs: [0.32, 0.38, 0.42],
    },
    tick: (t, motion) => {
      abdomen.rotation.x = Math.sin(t * 1.4) * 0.02;
      // They shuffle about; nobody ever falls off.
      crowd.forEach((some, i) => {
        some.rotation.z = Math.sin(t * 1.9 + i * 2.6) * 0.022;
      });
      palps.rotation.x = Math.sin(t * 3.1) * 0.05 * (1 - motion.walk);
    },
  });
}
