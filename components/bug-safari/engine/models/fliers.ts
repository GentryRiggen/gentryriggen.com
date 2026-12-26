/** Butterflies, the luna moth, the bumblebee, dragonfly and damselfly. */
import * as THREE from "three";
import {
  assemble,
  ball,
  both,
  curl,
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
  wingPair,
  type BugModel,
  type Painter,
  type Vec,
  type Wing,
} from "../kit";

interface Butterfly {
  fore: Painter;
  hind: Painter;
  foreShape: (s: THREE.Shape) => void;
  hindShape: (s: THREE.Shape) => void;
  body: string;
  material?: THREE.MeshPhysicalMaterialParameters;
  rest?: number;
  speed: number;
}

/** Fore and hind wings beating as one, on a slim furry body. */
function butterflyWings(b: Butterfly): Wing[] {
  const common = {
    rest: b.rest ?? 0.5,
    mid: 0.35,
    flap: 0.85,
    speed: b.speed,
    material: b.material,
  };
  return [
    ...wingPair({
      ...common,
      hinge: [0.03, 0.3, 0.1],
      outline: b.foreShape,
      painter: b.fore,
    }),
    ...wingPair({
      ...common,
      hinge: [0.03, 0.285, 0.03],
      outline: b.hindShape,
      painter: b.hind,
    }),
  ];
}

const THIN_LEGS = [0.12, 0.04, -0.03].map((z, i) => ({
  hip: [0.035, 0.24, z] as Vec,
  joints: [
    [0.09, -0.04, [0.08, 0, -0.07][i]] as Vec,
    [0.13, -0.235, [0.12, 0, -0.12][i]] as Vec,
  ],
  radii: [0.009, 0.008, 0.005],
}));

function clubbed(material: THREE.Material) {
  return both((s) => {
    const g = new THREE.Group();
    g.add(
      curl(
        [
          [0.02 * s, 0.32, 0.27],
          [0.08 * s, 0.42, 0.42],
          [0.16 * s, 0.46, 0.54],
        ],
        0.007,
        0.005,
        material
      ),
      ball([0.013, 0.013, 0.028], [0.165 * s, 0.462, 0.55], material, true)
    );
    return g;
  });
}

/** A straw of a tongue, rolled up under the head. */
function tongue(material: THREE.Material) {
  const points: Vec[] = [];
  for (let i = 0; i <= 26; i += 1) {
    const a = i * 0.42;
    const r = 0.045 * (1 - i / 34);
    points.push([0, 0.225 + Math.cos(a) * r - 0.01, 0.29 + Math.sin(a) * r]);
  }
  return curl(points, 0.006, 0.004, material, 60);
}

const monarchFore = (s: THREE.Shape) => {
  s.moveTo(0, 0.03);
  s.bezierCurveTo(0.2, 0.26, 0.55, 0.5, 0.84, 0.5);
  s.bezierCurveTo(0.93, 0.48, 0.9, 0.36, 0.85, 0.26);
  s.bezierCurveTo(0.78, 0.1, 0.76, 0.0, 0.7, -0.1);
  s.bezierCurveTo(0.6, -0.17, 0.3, -0.13, 0, -0.05);
};
const monarchHind = (s: THREE.Shape) => {
  s.moveTo(0, 0.03);
  s.bezierCurveTo(0.2, 0.05, 0.5, 0.0, 0.62, -0.08);
  s.bezierCurveTo(0.7, -0.2, 0.62, -0.42, 0.44, -0.52);
  s.bezierCurveTo(0.3, -0.58, 0.14, -0.52, 0.08, -0.4);
  s.bezierCurveTo(0.03, -0.25, 0.0, -0.1, 0, -0.04);
};

/**
 * Strokes the outline of the wing itself: the same shape, drawn on its own
 * canvas, so borders and rows of dots follow the edge.
 */
function outlineOf(shapeOf: (s: THREE.Shape) => void) {
  const shape = new THREE.Shape();
  shapeOf(shape);
  const points = shape.getSpacedPoints(120);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const at = (p: THREE.Vector2, w: number, h: number): [number, number] => [
    ((p.x - x0) / (x1 - x0)) * w,
    (1 - (p.y - y0) / (y1 - y0)) * h,
  ];
  return {
    trace(g: CanvasRenderingContext2D, w: number, h: number) {
      g.beginPath();
      points.forEach((p, i) => {
        const [x, y] = at(p, w, h);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.closePath();
    },
    /** Points along the edge, pulled `inset` of the way to the middle. */
    dots(
      w: number,
      h: number,
      inset: number,
      every: number,
      from: number,
      to: number
    ) {
      const out: [number, number][] = [];
      const cx = w * 0.42;
      const cy = h * 0.5;
      for (let i = Math.floor(from * 120); i < to * 120; i += every) {
        const [x, y] = at(points[i], w, h);
        out.push([x + (cx - x) * inset, y + (cy - y) * inset]);
      }
      return out;
    },
  };
}

function monarchWing(
  shapeOf: (s: THREE.Shape) => void,
  isFore: boolean
): Painter {
  const edge = outlineOf(shapeOf);
  return (g, w, h) => {
    const orange = g.createRadialGradient(0, h * 0.5, 0, 0, h * 0.5, w);
    orange.addColorStop(0, "#f07a12");
    orange.addColorStop(0.6, "#f58a1c");
    orange.addColorStop(1, "#e06408");
    g.fillStyle = orange;
    g.fillRect(0, 0, w, h);
    g.lineCap = "round";
    g.strokeStyle = "#140b08";
    // Veins fan out from the body.
    const root: [number, number] = [0, isFore ? h * 0.72 : h * 0.1];
    const ends = edge.dots(w, h, 0.05, 9, isFore ? 0.24 : 0.16, 0.86);
    const hub: [number, number] = [w * 0.4, isFore ? h * 0.52 : h * 0.38];
    for (const [x, y] of ends) {
      g.lineWidth = w * 0.014;
      g.beginPath();
      g.moveTo(...hub);
      g.quadraticCurveTo((hub[0] + x) / 2, (hub[1] + y) / 2 - 8, x, y);
      g.stroke();
    }
    g.lineWidth = w * 0.02;
    g.beginPath();
    g.moveTo(...root);
    g.quadraticCurveTo(w * 0.2, hub[1] - h * 0.1, ...hub);
    g.quadraticCurveTo(w * 0.2, hub[1] + h * 0.12, ...root);
    g.stroke();
    if (isFore) {
      // The dark tip.
      g.fillStyle = "#140b08";
      g.beginPath();
      g.moveTo(w * 0.62, 0);
      g.quadraticCurveTo(w * 0.72, h * 0.3, w * 0.9, h * 0.46);
      g.lineTo(w, h * 0.4);
      g.lineTo(w, 0);
      g.fill();
      g.fillStyle = "#f7a040";
      for (const [x, y] of [
        [0.75, 0.17],
        [0.8, 0.25],
        [0.86, 0.32],
      ]) {
        g.beginPath();
        g.ellipse(w * x, h * y, w * 0.032, h * 0.028, 0.9, 0, 7);
        g.fill();
      }
    }
    g.lineWidth = w * (isFore ? 0.1 : 0.14);
    edge.trace(g, w, h);
    g.stroke();
    g.fillStyle = "#fffaf0";
    for (const inset of [0.035, 0.085]) {
      for (const [x, y] of edge.dots(
        w,
        h,
        inset,
        3,
        isFore ? 0.27 : 0.2,
        0.74
      )) {
        g.beginPath();
        g.arc(x, y, w * 0.0095, 0, 7);
        g.fill();
      }
    }
  };
}

export function monarch(): BugModel {
  const black = matte("#17110f", { roughness: 0.85 });
  return assemble({
    body: [
      ball([0.045, 0.045, 0.22], [0, 0.26, -0.16], black),
      ball([0.058, 0.062, 0.1], [0, 0.275, 0.08], black),
      ball([0.045, 0.045, 0.045], [0, 0.285, 0.21], black, true),
      ...[0.04, 0.1, 0.15].flatMap((z) =>
        [1, -1].map((s) =>
          ball(0.01, [0.052 * s, 0.29, z], matte("#fffaf0"), true)
        )
      ),
      eyes(0.026, [0.034, 0.292, 0.225]),
      clubbed(black),
      tongue(black),
    ],
    wings: butterflyWings({
      fore: monarchWing(monarchFore, true),
      hind: monarchWing(monarchHind, false),
      foreShape: monarchFore,
      hindShape: monarchHind,
      body: "#17110f",
      speed: 3.2,
    }),
    legs: legPairs(THIN_LEGS, black),
    anchors: {
      wing: [0.42, 0.55, 0.12],
      tongue: [0, 0.2, 0.33],
      antenna: [0.16, 0.48, 0.55],
    },
  });
}

const morphoFore = (s: THREE.Shape) => {
  s.moveTo(0, 0.03);
  s.bezierCurveTo(0.2, 0.3, 0.6, 0.56, 0.88, 0.5);
  s.bezierCurveTo(0.96, 0.42, 0.88, 0.24, 0.84, 0.12);
  s.bezierCurveTo(0.8, 0.0, 0.74, -0.12, 0.62, -0.16);
  s.bezierCurveTo(0.4, -0.16, 0.2, -0.1, 0, -0.05);
};
const morphoHind = (s: THREE.Shape) => {
  s.moveTo(0, 0.03);
  s.bezierCurveTo(0.2, 0.06, 0.52, 0.02, 0.66, -0.1);
  s.bezierCurveTo(0.76, -0.28, 0.66, -0.5, 0.5, -0.58);
  s.bezierCurveTo(0.32, -0.64, 0.16, -0.56, 0.09, -0.4);
  s.bezierCurveTo(0.03, -0.25, 0.0, -0.1, 0, -0.04);
};

function morphoWing(
  shapeOf: (s: THREE.Shape) => void,
  isFore: boolean
): Painter {
  const edge = outlineOf(shapeOf);
  return (g, w, h) => {
    const blue = g.createRadialGradient(0, h * 0.5, 0, w * 0.2, h * 0.5, w);
    blue.addColorStop(0, "#0b57c8");
    blue.addColorStop(0.35, "#1f8dff");
    blue.addColorStop(0.75, "#23a5ff");
    blue.addColorStop(1, "#0d5fd6");
    g.fillStyle = blue;
    g.fillRect(0, 0, w, h);
    const rand = rng(isFore ? 4 : 9);
    g.strokeStyle = "rgba(255,255,255,0.10)";
    for (let i = 0; i < 130; i += 1) {
      g.lineWidth = 1 + rand();
      const a = (rand() - 0.5) * 2.2;
      g.beginPath();
      g.moveTo(0, h * (isFore ? 0.7 : 0.15));
      g.lineTo(
        Math.cos(a) * w * 1.3,
        h * (isFore ? 0.7 : 0.15) + Math.sin(a) * h * 1.3
      );
      g.stroke();
    }
    g.strokeStyle = "rgba(4,18,60,0.55)";
    g.lineWidth = w * 0.008;
    for (const [x, y] of edge.dots(w, h, 0.05, 11, 0.2, 0.86)) {
      g.beginPath();
      g.moveTo(w * 0.12, h * (isFore ? 0.62 : 0.2));
      g.quadraticCurveTo(w * 0.4, h * 0.45, x, y);
      g.stroke();
    }
    g.strokeStyle = "#070a14";
    g.lineWidth = w * (isFore ? 0.15 : 0.11);
    edge.trace(g, w, h);
    g.stroke();
    if (isFore) {
      g.fillStyle = "#070a14";
      g.beginPath();
      g.moveTo(w * 0.6, 0);
      g.quadraticCurveTo(w * 0.78, h * 0.2, w * 0.86, h * 0.5);
      g.lineTo(w, h * 0.5);
      g.lineTo(w, 0);
      g.fill();
    }
    g.fillStyle = "#eaf4ff";
    for (const [x, y] of edge.dots(w, h, 0.05, 7, isFore ? 0.3 : 0.24, 0.66)) {
      g.beginPath();
      g.arc(x, y, w * 0.011, 0, 7);
      g.fill();
    }
  };
}

export function morpho(): BugModel {
  const brown = matte("#1b1512", { roughness: 0.9 });
  return assemble({
    body: [
      ball([0.045, 0.045, 0.19], [0, 0.26, -0.13], brown),
      ball([0.058, 0.062, 0.1], [0, 0.275, 0.08], brown),
      ball(0.042, [0, 0.285, 0.21], brown, true),
      eyes(0.026, [0.034, 0.292, 0.225]),
      clubbed(brown),
      tongue(brown),
    ],
    wings: butterflyWings({
      fore: morphoWing(morphoFore, true),
      hind: morphoWing(morphoHind, false),
      foreShape: morphoFore,
      hindShape: morphoHind,
      body: "#1b1512",
      speed: 2.2,
      rest: 0.3,
      material: {
        roughness: 0.28,
        metalness: 0.55,
        iridescence: 1,
        iridescenceIOR: 1.7,
        iridescenceThicknessRange: [180, 320],
        emissive: "#0a3fae",
        emissiveIntensity: 0.35,
      },
    }),
    legs: legPairs(THIN_LEGS, brown),
    anchors: {
      wing: [0.4, 0.42, 0.14],
      edge: [0.82, 0.55, 0.45],
      antenna: [0.16, 0.48, 0.55],
    },
  });
}

const lunaFore = (s: THREE.Shape) => {
  s.moveTo(0, 0.04);
  s.bezierCurveTo(0.2, 0.26, 0.5, 0.4, 0.82, 0.36);
  s.bezierCurveTo(0.88, 0.32, 0.8, 0.2, 0.72, 0.1);
  s.bezierCurveTo(0.66, 0.0, 0.62, -0.1, 0.52, -0.14);
  s.bezierCurveTo(0.3, -0.14, 0.14, -0.1, 0, -0.06);
};
const lunaHind = (s: THREE.Shape) => {
  s.moveTo(0, 0.03);
  s.bezierCurveTo(0.2, 0.04, 0.42, 0.0, 0.5, -0.1);
  s.bezierCurveTo(0.56, -0.24, 0.42, -0.36, 0.34, -0.46);
  s.bezierCurveTo(0.26, -0.62, 0.36, -0.8, 0.42, -1.0);
  s.bezierCurveTo(0.42, -1.08, 0.33, -1.1, 0.29, -1.02);
  s.bezierCurveTo(0.2, -0.84, 0.13, -0.6, 0.1, -0.42);
  s.bezierCurveTo(0.04, -0.28, 0.0, -0.12, 0, -0.05);
};

function lunaWing(shapeOf: (s: THREE.Shape) => void, isFore: boolean): Painter {
  const edge = outlineOf(shapeOf);
  return (g, w, h) => {
    const green = g.createLinearGradient(0, 0, w, h);
    green.addColorStop(0, "#b4ecae");
    green.addColorStop(0.5, "#86d88f");
    green.addColorStop(1, "#6cc884");
    g.fillStyle = green;
    g.fillRect(0, 0, w, h);
    const [ex, ey] = isFore ? [w * 0.5, h * 0.42] : [w * 0.46, h * 0.18];
    g.strokeStyle = "rgba(90,150,100,0.45)";
    g.lineWidth = 3;
    for (const [x, y] of edge.dots(w, h, 0.04, 10, 0.12, 0.9)) {
      g.beginPath();
      g.moveTo(0, h * (isFore ? 0.75 : 0.04));
      g.quadraticCurveTo(ex, ey, x, y);
      g.stroke();
    }
    const r = w * 0.05;
    for (const [k, color] of [
      [1.5, "#6d4a2a"],
      [1.2, "#f6d860"],
      [0.85, "#f7f3d8"],
      [0.5, "#5d3b52"],
    ] as const) {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(ex, ey, r * k, r * k * 0.8, 0, 0, 7);
      g.fill();
    }
    g.strokeStyle = "#f3f0c8";
    g.lineWidth = w * 0.02;
    edge.trace(g, w, h);
    g.stroke();
    if (isFore) {
      // The plum-coloured front edge.
      g.strokeStyle = "#7d3a5e";
      g.lineWidth = w * 0.045;
      g.beginPath();
      edge.dots(w, h, 0, 2, 0.0, 0.36).forEach(([x, y], i) => {
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.stroke();
    }
  };
}

export function lunamoth(): BugModel {
  const white = matte("#fbf6e8", { roughness: 1 });
  const feather = matte("#d3a94a");
  const antenna = (s: 1 | -1) => {
    const g = new THREE.Group();
    const stem: Vec[] = [
      [0.025 * s, 0.31, 0.22],
      [0.1 * s, 0.37, 0.31],
      [0.2 * s, 0.38, 0.35],
    ];
    g.add(curl(stem, 0.007, 0.004, feather));
    for (let i = 1; i < 14; i += 1) {
      const t = i / 14;
      const at: Vec = [
        (0.025 + 0.175 * t) * s,
        0.31 + 0.09 * t - 0.02 * t * t,
        0.22 + 0.17 * t - 0.04 * t * t,
      ];
      const len = 0.065 * Math.sin(Math.PI * (0.15 + t * 0.8));
      for (const d of [1, -1]) {
        g.add(
          limb(
            [at, [at[0] + 0.3 * len * s, at[1] + 0.2 * len, at[2] + d * len]],
            [0.003, 0.0015],
            feather
          )
        );
      }
    }
    return g;
  };
  const wings = butterflyWings({
    fore: lunaWing(lunaFore, true),
    hind: lunaWing(lunaHind, false),
    foreShape: lunaFore,
    hindShape: lunaHind,
    body: "#fbf6e8",
    speed: 2.4,
    rest: 0.12,
    material: { emissive: "#7ddf9a", emissiveIntensity: 0.12 },
  });
  return assemble({
    body: [
      ball([0.062, 0.062, 0.18], [0, 0.26, -0.1], white),
      ball([0.078, 0.078, 0.11], [0, 0.275, 0.09], white),
      fuzz(
        [0.075, 0.075, 0.11],
        [0, 0.275, 0.09],
        420,
        0.05,
        () => "#fdf9ee",
        3
      ),
      fuzz([0.06, 0.06, 0.18], [0, 0.26, -0.1], 380, 0.035, () => "#f7f0dc", 4),
      ball(0.045, [0, 0.29, 0.2], white, true),
      eyes(0.024, [0.036, 0.297, 0.215]),
      fuse(both(antenna)),
    ],
    wings,
    legs: legPairs(THIN_LEGS, matte("#7d3a5e")),
    anchors: {
      tail: [0.36, 0.32, -0.75],
      wing: [0.4, 0.38, 0.2],
      antenna: [0.17, 0.4, 0.34],
    },
  });
}

export function bumblebee(): BugModel {
  const black = matte("#1a1410", { roughness: 0.9 });
  const pollen = matte("#f2b31c", { roughness: 1 });
  const legs = legPairs(
    [
      {
        hip: [0.12, 0.2, 0.2],
        joints: [
          [0.1, 0.0, 0.08],
          [0.16, -0.19, 0.14],
        ],
        radii: [0.024, 0.02, 0.01],
      },
      {
        hip: [0.14, 0.19, 0.08],
        joints: [
          [0.13, 0.0, 0],
          [0.2, -0.18, 0.0],
        ],
        radii: [0.024, 0.022, 0.01],
      },
      {
        hip: [0.13, 0.19, -0.04],
        joints: [
          [0.13, 0.0, -0.08],
          [0.19, -0.09, -0.17],
          [0.21, -0.18, -0.22],
        ],
        radii: [0.026, 0.028, 0.026, 0.01],
      },
    ],
    black
  );
  legs.slice(4).forEach((leg) => {
    leg.pivot.add(
      ball([0.045, 0.06, 0.05], [0.19 * leg.side, -0.07, -0.14], pollen, true)
    );
  });
  return assemble({
    body: [
      ball([0.21, 0.2, 0.27], [0, 0.32, -0.2], black),
      ball([0.19, 0.19, 0.18], [0, 0.35, 0.13], black),
      ball([0.11, 0.12, 0.1], [0, 0.31, 0.33], black),
      fuzz(
        [0.2, 0.19, 0.26],
        [0, 0.32, -0.2],
        2300,
        0.085,
        (_x, _y, z) =>
          z > 0.45
            ? "#1a1310"
            : z > 0.0
              ? "#f3b51b"
              : z > -0.55
                ? "#17110e"
                : "#f6ead2",
        2
      ),
      fuzz(
        [0.18, 0.18, 0.17],
        [0, 0.35, 0.13],
        1700,
        0.085,
        (x, y, z) =>
          y > 0.35 && Math.abs(x) < 0.4 && z < 0.4 ? "#241a14" : "#f7bf26",
        5
      ),
      fuzz([0.1, 0.1, 0.08], [0, 0.33, 0.32], 420, 0.05, () => "#d99f1f", 6),
      eyes([0.035, 0.07, 0.05], [0.09, 0.325, 0.37]),
      both((s) =>
        limb(
          [
            [0.035 * s, 0.37, 0.42],
            [0.08 * s, 0.43, 0.48],
            [0.12 * s, 0.38, 0.6],
          ],
          [0.011, 0.012, 0.009],
          black
        )
      ),
    ],
    wings: [
      ...wingPair({
        hinge: [0.12, 0.5, 0.12],
        outline: (s) => {
          s.moveTo(0, 0);
          s.bezierCurveTo(0.2, 0.12, 0.5, 0.16, 0.6, 0.06);
          s.bezierCurveTo(0.64, -0.06, 0.4, -0.16, 0, -0.05);
        },
        painter: veined("rgba(240,232,215,0.55)", "rgba(70,45,20,0.75)"),
        material: { roughness: 0.15, iridescence: 0.6 },
        rest: 0.12,
        fold: 0.95,
        flap: 0.75,
        speed: 17,
      }),
      ...wingPair({
        hinge: [0.13, 0.48, 0.02],
        outline: (s) => {
          s.moveTo(0, 0);
          s.bezierCurveTo(0.14, 0.06, 0.34, 0.06, 0.4, -0.02);
          s.bezierCurveTo(0.4, -0.12, 0.2, -0.16, 0, -0.05);
        },
        painter: veined("rgba(240,232,215,0.55)", "rgba(70,45,20,0.75)"),
        material: { roughness: 0.15, iridescence: 0.6 },
        rest: 0.06,
        fold: 1.05,
        flap: 0.75,
        speed: 17,
      }),
    ],
    legs,
    anchors: {
      fuzz: [0.1, 0.55, 0.1],
      basket: [0.36, 0.13, -0.2],
      wing: [0.4, 0.56, -0.12],
    },
  });
}

interface Darter {
  thorax: string;
  tailPainter: Painter;
  tailLength: number;
  tailWidth: number;
  eye: string;
  /** Dragonfly eyes meet on top; a damselfly's sit apart. */
  eyeGap: number;
  eyeSize: number;
  wingRest: number;
  wingFold: number;
  wingRoll: number;
  tint: string;
  /** How wide the back wings are where they join (a glider's are wide). */
  hindWidth?: number;
}

function darter(d: Darter): BugModel {
  const thorax = shell(d.thorax, { roughness: 0.5, clearcoat: 0.6 });
  const dark = matte("#1d1a17");
  const segment = shell("#ffffff", {
    roughness: 0.4,
    clearcoat: 0.7,
    map: paint(128, d.tailPainter, 512),
  });
  const tail = new THREE.Mesh(
    new THREE.LatheGeometry(
      Array.from({ length: 41 }, (_, i) => {
        const t = i / 40;
        const joint = 1 - 0.1 * Math.exp(-((((t * 9) % 1) - 0.5) ** 2) / 0.4);
        const w =
          d.tailWidth *
          (0.72 + 0.35 * Math.exp(-(t ** 2) / 0.02) + 0.18 * t) *
          joint *
          (t > 0.97 ? 0.5 : 1);
        return new THREE.Vector2(w, t * d.tailLength);
      }),
      16
    ),
    segment
  );
  // The lathe grows along +y: lay it back along -z.
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.3, 0.02);
  tail.castShadow = true;
  const eye = shell(d.eye, {
    roughness: 0.15,
    iridescence: 0.8,
    clearcoat: 1,
  });
  const legs = legPairs(
    [0.2, 0.15, 0.1].map((z, i) => ({
      hip: [0.045, 0.24, z] as Vec,
      joints: [
        [0.09, -0.07, [0.1, 0.06, 0][i]] as Vec,
        [0.1, -0.235, [0.12, 0.05, -0.03][i]] as Vec,
      ],
      radii: [0.013, 0.01, 0.006],
    })),
    dark
  );
  const spot: Painter = (g, w, h) => {
    g.fillStyle = "rgba(60,35,20,0.95)";
    g.fillRect(w * 0.82, h * 0.05, w * 0.07, h * 0.14);
  };
  const paintWing = veined(d.tint, "rgba(50,40,30,0.6)", spot);
  const wing = (z: number, width: number, lag: number) =>
    wingPair({
      hinge: [0.045, 0.375, z],
      outline: (s) => {
        s.moveTo(0, 0.03);
        s.bezierCurveTo(0.25, 0.07, 0.6, 0.07, 0.78, 0.04);
        s.bezierCurveTo(0.85, 0.0, 0.8, -0.07, 0.68, -width);
        s.bezierCurveTo(0.45, -width * 1.15, 0.15, -width * 1.1, 0, -0.04);
      },
      painter: paintWing,
      material: { roughness: 0.08, iridescence: 0.9, metalness: 0.05 },
      rest: d.wingRest,
      fold: d.wingFold,
      roll: d.wingRoll,
      mid: 0.08 + lag,
      flap: 0.42,
      speed: 13,
    });
  return assemble({
    body: [
      ball(
        [1.3 * d.eyeGap * 0.9, d.eyeGap * 1.55, 0.14],
        [0, 0.31, 0.14],
        thorax
      ),
      tail,
      ball([0.05, 0.055, 0.05], [0, 0.31, 0.3], thorax, true),
      both((s) =>
        ball(
          [d.eyeSize, d.eyeSize * 1.05, d.eyeSize],
          [d.eyeGap * s, 0.325, 0.31],
          eye
        )
      ),
      both((s) =>
        ball(
          d.eyeSize * 0.16,
          [
            (d.eyeGap + d.eyeSize * 0.4) * s,
            0.325 + d.eyeSize * 0.72,
            0.31 + d.eyeSize * 0.55,
          ],
          new THREE.MeshBasicMaterial({ color: "#ffffff" }),
          true
        )
      ),
      both((s) =>
        limb(
          [
            [0.02 * s, 0.35, 0.36],
            [0.045 * s, 0.38, 0.42],
          ],
          [0.004, 0.002],
          dark
        )
      ),
    ],
    wings: [...wing(0.17, 0.13, 0), ...wing(0.09, d.hindWidth ?? 0.19, 0.1)],
    legs,
    anchors: {
      eye: [d.eyeGap, 0.42, 0.34],
      wing: d.wingFold > 0.5 ? [0.06, 0.5, -0.4] : [0.5, 0.42, 0.14],
      tail: [0, 0.38, -d.tailLength * 0.62],
    },
  });
}

export function dragonfly(): BugModel {
  return darter({
    thorax: "#6fb52e",
    tailPainter: (g, w, h) => {
      const blue = g.createLinearGradient(0, h, 0, 0);
      blue.addColorStop(0, "#2f9be8");
      blue.addColorStop(0.55, "#2a78c8");
      blue.addColorStop(1, "#4a3a5c");
      g.fillStyle = blue;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#171325";
      g.fillRect(w * 0.42, 0, w * 0.16, h);
      for (let i = 1; i < 9; i += 1) g.fillRect(0, (h * i) / 9 - 4, w, 8);
    },
    tailLength: 0.72,
    tailWidth: 0.05,
    eye: "#6d8a3a",
    eyeGap: 0.058,
    eyeSize: 0.08,
    wingRest: 0.03,
    wingFold: 0,
    wingRoll: 0,
    tint: "rgba(235,242,225,0.5)",
  });
}

export function globeskimmer(): BugModel {
  return darter({
    thorax: "#d9a13a",
    tailPainter: (g, w, h) => {
      const gold = g.createLinearGradient(0, h, 0, 0);
      gold.addColorStop(0, "#f2b632");
      gold.addColorStop(0.7, "#ec9526");
      gold.addColorStop(1, "#d96f1e");
      g.fillStyle = gold;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(90,42,12,0.75)";
      for (let i = 1; i < 9; i += 1) g.fillRect(0, (h * i) / 9 - 2, w, 4);
      // Dark marks along the top, near the tip.
      g.fillStyle = "#3a1c0c";
      for (const y of [0.05, 0.16, 0.27])
        g.fillRect(w * 0.42, h * y, w * 0.16, h * 0.06);
    },
    tailLength: 0.6,
    tailWidth: 0.052,
    eye: "#a8432a",
    eyeGap: 0.058,
    eyeSize: 0.082,
    wingRest: 0.03,
    wingFold: 0,
    wingRoll: 0,
    tint: "rgba(250,240,205,0.42)",
    hindWidth: 0.27,
  });
}

export function damselfly(): BugModel {
  return darter({
    thorax: "#2f9be0",
    tailPainter: (g, w, h) => {
      g.fillStyle = "#35aef2";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#0e1a26";
      for (let i = 1; i < 9; i += 1) {
        const thick = i === 7 || i === 6 ? 0.075 : 0.026;
        g.fillRect(0, h * (1 - i / 9), w, h * thick);
      }
    },
    tailLength: 0.78,
    tailWidth: 0.026,
    eye: "#2b6fc0",
    eyeGap: 0.075,
    eyeSize: 0.048,
    wingRest: 0.14,
    wingFold: 1.5,
    wingRoll: -1.35,
    tint: "rgba(225,240,250,0.5)",
  });
}

/** A caterpillar: its rings, and what is on its head and its two ends. */
interface Grub {
  ring: Painter;
  face: Painter;
  foot: string;
  /** The monarch's soft black horns, front and back. */
  hasHorns: boolean;
  /** How plump each ring is. */
  plump: number;
}

const MONARCH_GRUB: Grub = {
  ring: (g, w, h) => {
    const bands = ["#fbf8ea", "#15110f", "#f7d022", "#15110f", "#fbf8ea"];
    bands.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(0, (h * i) / 5, w, h / 5 + 1);
    });
  },
  face: (g, w, h) => {
    g.fillStyle = "#15110f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f7d022";
    g.fillRect(w * 0.26, 0, w * 0.12, h);
    g.fillRect(w * 0.62, 0, w * 0.12, h);
  },
  foot: "#15110f",
  hasHorns: true,
  plump: 1,
};

/** Bright green, with a pale line and pinkish dots. */
const LUNA_GRUB: Grub = {
  ring: (g, w, h) => {
    g.fillStyle = "#7fc93f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e6f3a4";
    g.fillRect(0, h * 0.86, w, h * 0.07);
    g.fillStyle = "#d8574c";
    for (const x of [0.14, 0.36, 0.64, 0.86]) {
      g.beginPath();
      g.arc(w * x, h * 0.45, w * 0.035, 0, 7);
      g.fill();
    }
  },
  face: (g, w, h) => {
    g.fillStyle = "#5e8f36";
    g.fillRect(0, 0, w, h);
  },
  foot: "#8a5a34",
  hasHorns: false,
  plump: 1.18,
};

export const lunaCaterpillar = () => caterpillar(LUNA_GRUB);

/** Silk with a leaf stuck on the outside, lying where it was spun. */
export function cocoon(): BugModel {
  const silk = matte("#ffffff", {
    roughness: 1,
    map: paint(256, (g, w, h) => {
      g.fillStyle = "#c9b48a";
      g.fillRect(0, 0, w, h);
      const rand = rng(21);
      for (let i = 0; i < 260; i += 1) {
        g.strokeStyle =
          rand() < 0.5 ? "rgba(248,238,210,0.55)" : "rgba(120,92,56,0.35)";
        g.lineWidth = 1 + rand() * 2;
        g.beginPath();
        const y = rand() * h;
        g.moveTo(rand() * w, y);
        g.quadraticCurveTo(rand() * w, y + 30 - rand() * 60, rand() * w, y);
        g.stroke();
      }
    }),
  });
  const leaf = matte("#ffffff", {
    side: THREE.DoubleSide,
    roughness: 0.8,
    map: paint(128, (g, w, h) => {
      g.fillStyle = "#8f9a45";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(70,60,24,0.6)";
      g.lineWidth = 3;
      for (let i = 0; i < 7; i += 1) {
        g.beginPath();
        g.moveTo(w / 2, h * (i / 7));
        g.lineTo(0, h * (i / 7 + 0.16));
        g.moveTo(w / 2, h * (i / 7));
        g.lineTo(w, h * (i / 7 + 0.16));
        g.stroke();
      }
    }),
  });
  const wrap = (from: number, wide: number, turn: number) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 16, from, wide, 0.35, 2.3),
      leaf
    );
    mesh.rotation.set(Math.PI / 2, turn, 0, "YXZ");
    mesh.scale.set(0.215, 0.41, 0.2);
    mesh.position.y = 0.17;
    mesh.castShadow = true;
    return mesh;
  };
  return assemble({
    body: [
      ball([0.19, 0.17, 0.36], [0, 0.16, 0], silk),
      wrap(0.3, 1.9, 0.12),
      wrap(3.2, 1.5, -0.1),
    ],
    anchors: {},
  });
}

/** Kept here with its butterfly: the striped caterpillar and its chrysalis. */
export function caterpillar(grub: Grub = MONARCH_GRUB): BugModel {
  const stripes = matte("#ffffff", {
    roughness: 0.5,
    map: paint(64, grub.ring),
  });
  const black = matte(grub.foot, { roughness: 0.6 });
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i += 1) {
    const ring = painted(
      [0.1 * grub.plump, 0.1 * grub.plump, 0.062],
      [0, 0.13, 0.42 - i * 0.082],
      stripes
    );
    rings.push(ring);
  }
  const head = new THREE.Group();
  head.add(
    painted(
      [0.075, 0.08, 0.06],
      [0, 0, 0],
      matte("#ffffff", {
        roughness: 0.5,
        map: paint(64, grub.face),
      })
    ),
    eyes(0.018, [0.05, 0.02, 0.045])
  );
  const horns = !grub.hasHorns
    ? []
    : [
        ...[1, -1].map((s) =>
          curl(
            [
              [0.05 * s, 0.2, 0.36],
              [0.09 * s, 0.3, 0.42],
              [0.13 * s, 0.34, 0.5],
            ],
            0.012,
            0.005,
            black
          )
        ),
        ...[1, -1].map((s) =>
          curl(
            [
              [0.04 * s, 0.2, -0.4],
              [0.07 * s, 0.27, -0.44],
              [0.09 * s, 0.29, -0.49],
            ],
            0.01,
            0.004,
            black
          )
        ),
      ];
  const feet = [0, 1, 2, 5, 6, 7, 8].flatMap((i) =>
    [1, -1].map((s) =>
      ball([0.022, 0.04, 0.02], [0.05 * s, 0.035, 0.4 - i * 0.082], black, true)
    )
  );
  return assemble({
    body: [...rings, head, ...horns, ...feet],
    anchors: {},
    tick: (t, motion) => {
      rings.forEach((ring, i) => {
        const wave = Math.sin(t * 7 - i * 0.7) * motion.walk;
        ring.position.y = 0.13 + Math.max(0, wave) * 0.05;
        const plump = 1 + Math.sin(t * 2 - i * 0.5) * 0.025;
        ring.scale.set(plump, plump, 1);
      });
      head.position.set(
        Math.sin(t * 1.4) * 0.02,
        0.135 + Math.sin(t * 9) * 0.02 * motion.shy,
        0.5
      );
      head.rotation.y = Math.sin(t * 1.4) * 0.25;
    },
  });
}

export function chrysalis(): BugModel {
  const profile = [
    [0.0, 0.0],
    [0.02, 0.01],
    [0.025, 0.06],
    [0.1, 0.12],
    [0.155, 0.22],
    [0.165, 0.32],
    [0.15, 0.36],
    [0.158, 0.38],
    [0.15, 0.5],
    [0.12, 0.6],
    [0.06, 0.67],
    [0.0, 0.69],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const jade = shell("#ffffff", {
    roughness: 0.3,
    map: paint(256, (g, w, h) => {
      const c = g.createLinearGradient(0, 0, 0, h);
      c.addColorStop(0, "#7fd9a0");
      c.addColorStop(1, "#a9ecb8");
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#16120c";
      g.fillRect(0, h * 0.462, w, h * 0.02);
      g.fillStyle = "#f7c62f";
      g.fillRect(0, h * 0.442, w, h * 0.02);
      for (let i = 0; i < 6; i += 1) {
        g.beginPath();
        g.arc(w * (0.08 + i * 0.17), h * 0.8, w * 0.013, 0, 7);
        g.fill();
      }
    }),
  });
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), jade);
  // It hangs: the stem is at the top.
  body.rotation.x = Math.PI;
  body.castShadow = true;
  return assemble({ body: [body], anchors: {} });
}
