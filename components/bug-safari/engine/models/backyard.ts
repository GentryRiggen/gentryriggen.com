/**
 * The back garden's own, and a few friends from the trees: worms and slugs
 * that stretch, crawlers with too many legs to count, and a boy mosquito.
 *
 * Long soft bodies are one skin drawn along a path (`skin`), reshaped as they
 * move, so a millipede is one thing to draw and not fifty.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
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
  type Leg,
  type Painter,
  type Vec,
} from "../kit";
import { speckle } from "./walkers";

const V = (x: number, y: number, z: number): Vec => [x, y, z];

const smooth = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

const oval = (
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  turn = 0
) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
};

// ------------------------------------------------------------- soft bodies

/** Where the body is at one place along it. */
interface Frame {
  at: THREE.Vector3;
  /** Toward the tail, toward the back, and out to the left. */
  along: THREE.Vector3;
  up: THREE.Vector3;
  side: THREE.Vector3;
}

interface SkinSpec {
  material: THREE.Material;
  rings: number;
  sides?: number;
  /** The middle line, from the head (0) to the tail (1). */
  path: (u: number, out: THREE.Vector3) => void;
  /** Half its width and half its height there. */
  girth: (u: number) => readonly [number, number];
  /** Nothing hangs below this: a slug's flat foot. */
  floor?: number;
}

interface Skin {
  mesh: THREE.Mesh;
  update: () => void;
  frame: (u: number) => Frame;
  /** A place to tap: just off the body, out to the left and up. */
  spot: (u: number, out: number, up: number) => Vec;
  /** Puts something on the body, facing forward along it. */
  ride: (thing: THREE.Object3D, u: number) => void;
}

const X_AXIS = new THREE.Vector3(1, 0, 0);

/**
 * One smooth body along a path in the ground's plane or straight up from it.
 * Painted with the head at the top, the back in the middle, and the seam
 * underneath.
 */
function skin(spec: SkinSpec): Skin {
  const sides = spec.sides ?? 16;
  const count = (spec.rings + 1) * (sides + 1);
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const uv = new Float32Array(count * 2);
  const index: number[] = [];
  // Closer rings at both ends, so they are round.
  const along = (i: number) => {
    const s = i / spec.rings;
    return s - (Math.sin(s * Math.PI * 2) / (Math.PI * 2)) * 0.8;
  };
  for (let i = 0; i <= spec.rings; i += 1)
    for (let j = 0; j <= sides; j += 1) {
      const k = i * (sides + 1) + j;
      uv[k * 2] = j / sides;
      uv[k * 2 + 1] = 1 - along(i);
      if (i < spec.rings && j < sides) {
        const below = k + sides + 1;
        index.push(k, below, k + 1, below, below + 1, k + 1);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const ahead = new THREE.Vector3();
  const behind = new THREE.Vector3();
  const frame = (u: number): Frame => {
    const at = new THREE.Vector3();
    spec.path(u, at);
    spec.path(Math.max(0, u - 0.004), ahead);
    spec.path(Math.min(1, u + 0.004), behind);
    const dir = behind.clone().sub(ahead).normalize();
    // Level bodies turn left and right; a looping one only up and down.
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    if (side.length() < 0.35 || Math.abs(dir.x) < 1e-4) side.copy(X_AXIS);
    side.normalize();
    const up = side.clone().cross(dir).normalize();
    return { at, along: dir, up, side };
  };
  const update = () => {
    for (let i = 0; i <= spec.rings; i += 1) {
      const u = along(i);
      const f = frame(u);
      const [wide, tall] = spec.girth(u);
      for (let j = 0; j <= sides; j += 1) {
        const a = (j / sides) * Math.PI * 2;
        const x = Math.sin(a) * wide;
        const y = -Math.cos(a) * tall;
        const height = f.at.y + f.side.y * x + f.up.y * y;
        position.setXYZ(
          i * (sides + 1) + j,
          f.at.x + f.side.x * x + f.up.x * y,
          spec.floor === undefined ? height : Math.max(spec.floor, height),
          f.at.z + f.side.z * x + f.up.z * y
        );
      }
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.boundingBox = null;
    geometry.boundingSphere = null;
  };
  const basis = new THREE.Matrix4();
  update();
  const mesh = new THREE.Mesh(geometry, spec.material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return {
    mesh,
    update,
    frame,
    spot: (u, out, up) => {
      const f = frame(u);
      return [f.at.x + f.side.x * out, f.at.y + up, f.at.z + f.side.z * out];
    },
    ride: (thing, u) => {
      const f = frame(u);
      thing.position.copy(f.at);
      thing.quaternion.setFromRotationMatrix(
        basis.makeBasis(f.side, f.up, f.along.negate())
      );
    },
  };
}

/** Round at both ends: 0 at the tips, 1 along the middle. */
const roundEnds = (u: number, head: number, tail: number) => {
  const a = Math.min(1, u / head);
  const b = Math.min(1, (1 - u) / tail);
  return Math.sqrt(
    Math.max(0, 1 - (1 - a) ** 2) * Math.max(0, 1 - (1 - b) ** 2)
  );
};

/** Six legs, bent like an insect's: hips, then how far out the knee and foot. */
function walkingLegs(
  o: {
    y: number;
    x: number;
    z: Vec;
    /** Knee, ankle and toe: out, and up or down from the hip. */
    knee: readonly [number, number];
    foot: number;
    lean: Vec;
    thick: number;
  },
  material: THREE.Material
): Leg[] {
  return legPairs(
    o.z.map((z, i) => ({
      hip: V(o.x, o.y, z),
      joints: [
        V(o.knee[0], o.knee[1], o.lean[i] * 0.45),
        V(o.foot * 0.84, -o.y + 0.055, o.lean[i] * 0.85),
        V(o.foot * 0.95, -o.y + 0.012, o.lean[i] * 1.05),
        V(o.foot * 1.08, -o.y + 0.008, o.lean[i] * 1.2),
      ],
      radii: [o.thick, o.thick * 0.9, o.thick * 0.5, o.thick * 0.42, 0.004],
    })),
    material
  );
}

// ---------------------------------------------------------------- the worm

export function earthworm(): BugModel {
  const wet = shell("#ffffff", {
    roughness: 0.36,
    clearcoat: 0.7,
    clearcoatRoughness: 0.25,
    map: paint(
      256,
      (g, w, h) => {
        const round = g.createLinearGradient(0, 0, w, 0);
        round.addColorStop(0, "#f0b7a4");
        round.addColorStop(0.27, "#e39a8a");
        round.addColorStop(0.5, "#b9635c");
        round.addColorStop(0.73, "#e39a8a");
        round.addColorStop(1, "#f0b7a4");
        g.fillStyle = round;
        g.fillRect(0, 0, w, h);
        const front = g.createLinearGradient(0, 0, 0, h * 0.3);
        front.addColorStop(0, "rgba(122,48,56,0.6)");
        front.addColorStop(1, "rgba(122,48,56,0)");
        g.fillStyle = front;
        g.fillRect(0, 0, w, h * 0.3);
        // A dark line down the back, and a hundred rings.
        g.fillStyle = "rgba(110,34,44,0.35)";
        g.fillRect(w * 0.488, 0, w * 0.024, h);
        for (let i = 0; i < 100; i += 1) {
          const y = (h * i) / 100;
          g.fillStyle = "rgba(104,40,40,0.42)";
          g.fillRect(0, y, w, 2.4);
          g.fillStyle = "rgba(255,226,212,0.3)";
          g.fillRect(0, y + 4, w, 2.4);
        }
        // The smooth belt.
        g.fillStyle = "#eba182";
        g.fillRect(0, h * 0.27, w, h * 0.085);
        g.fillStyle = "rgba(196,104,78,0.3)";
        g.fillRect(w * 0.36, h * 0.27, w * 0.28, h * 0.085);
      },
      1024
    ),
  });
  let time = 0;
  let walk = 0;
  const wave = (u: number) => Math.sin(time * 3.6 - u * 11);
  const body = skin({
    material: wet,
    rings: 84,
    sides: 16,
    path: (u, out) => {
      const bend =
        Math.sin(u * 6.6 + 0.5 + Math.sin(time * 0.5) * 0.25) *
        (0.17 - walk * 0.06);
      const nose = Math.max(0, 1 - u / 0.2) ** 2;
      out.set(
        bend + nose * Math.sin(time * 0.9) * 0.05,
        0.062 + nose * (0.1 + Math.sin(time * 1.3) * 0.035),
        0.56 - u * 1.12 + wave(u) * (0.008 + walk * 0.022)
      );
    },
    girth: (u) => {
      const belt = smooth(0.262, 0.28, u) * (1 - smooth(0.345, 0.363, u));
      const squash = 1 + Math.cos(time * 3.6 - u * 11) * (0.05 + walk * 0.14);
      const r =
        0.06 * roundEnds(u, 0.16, 0.13) * squash * (1 + belt * 0.17) -
        0.008 * smooth(0.5, 1, u) * roundEnds(u, 0.16, 0.13);
      return [r, r * 0.95];
    },
    floor: 0.004,
  });
  return assemble({
    body: [body.mesh],
    anchors: {
      head: body.spot(0.03, 0, 0.05),
      belt: body.spot(0.31, 0.03, 0.08),
      rings: body.spot(0.66, 0.03, 0.07),
    },
    tick: (t, motion) => {
      time = t;
      walk = Math.max(motion.walk, motion.shy * 0.8);
      body.update();
    },
  });
}

// ----------------------------------------------------------------- the ant

export function gardenant(): BugModel {
  const black = shell("#2a201c", {
    roughness: 0.34,
    clearcoat: 0.7,
    clearcoatRoughness: 0.3,
  });
  const legMat = shell("#4a3026", { roughness: 0.45, clearcoat: 0.4 });
  const tummy = shell("#ffffff", {
    roughness: 0.32,
    clearcoat: 0.8,
    map: paint(256, (g, w, h) => {
      g.fillStyle = "#211916";
      g.fillRect(0, 0, w, h);
      for (const y of [0.2, 0.42, 0.63, 0.82]) {
        g.fillStyle = "rgba(214,178,130,0.5)";
        g.fillRect(0, h * y, w, h * 0.014);
        g.fillStyle = "rgba(255,240,215,0.1)";
        g.fillRect(0, h * (y + 0.02), w, h * 0.1);
      }
    }),
  });
  const feelers = [1, -1].map((s) => {
    const feeler = new THREE.Group();
    feeler.position.set(0.045 * s, 0.37, 0.46);
    feeler.add(
      limb(
        [
          V(0, 0, 0),
          V(0.12 * s, 0.13, 0.05),
          V(0.14 * s, 0.09, 0.14),
          V(0.13 * s, 0.0, 0.27),
        ],
        [0.012, 0.012, 0.014, 0.019],
        legMat
      )
    );
    return feeler;
  });
  const rear = new THREE.Group();
  rear.position.set(0, 0.27, -0.14);
  rear.add(
    painted([0.165, 0.155, 0.215], [0, 0.015, -0.2], tummy, -0.12),
    fuzz(
      [0.16, 0.15, 0.21],
      [0, 0.015, -0.2],
      150,
      0.032,
      () => "#c9a878",
      4,
      0.0022
    )
  );
  return assemble({
    body: [
      ball([0.075, 0.075, 0.115], [0, 0.31, 0.16], black),
      ball([0.068, 0.07, 0.095], [0, 0.285, 0.01], black),
      // The little upright scale at her waist.
      ball([0.045, 0.062, 0.018], [0, 0.285, -0.105], black, true),
      ball([0.022, 0.022, 0.05], [0, 0.255, -0.1], black, true),
      rear,
      painted([0.128, 0.115, 0.125], [0, 0.34, 0.375], black, -0.1),
      eyes([0.026, 0.034, 0.034], [0.108, 0.37, 0.405]),
      both((s) =>
        curl(
          [
            V(0.055 * s, 0.29, 0.46),
            V(0.085 * s, 0.28, 0.53),
            V(0.012 * s, 0.275, 0.575),
          ],
          0.024,
          0.009,
          shell("#7a4426", { roughness: 0.4 })
        )
      ),
      ...feelers,
    ],
    legs: legPairs(
      [0.17, 0.08, -0.01].map((z, i) => ({
        hip: V(0.05, 0.265, z),
        joints: [
          V(0.17, 0.1, [0.13, 0.0, -0.13][i]),
          V(0.27, -0.12, [0.23, 0.0, -0.26][i]),
          V(0.33, -0.254, [0.3, 0.0, -0.36][i]),
          V(0.37, -0.258, [0.34, 0.01, -0.4][i]),
        ],
        radii: [0.022, 0.021, 0.012, 0.008, 0.005],
      })),
      legMat
    ),
    anchors: {
      antenna: [0.19, 0.44, 0.6],
      tummy: [0.09, 0.44, -0.33],
      jaws: [0.06, 0.29, 0.56],
    },
    tick: (t, motion) => {
      feelers.forEach((feeler, i) => {
        feeler.rotation.x =
          Math.sin(t * (4.2 + motion.walk * 4) + i * 1.9) * 0.2;
        feeler.rotation.y = Math.sin(t * 2.7 + i * 2.4) * 0.16;
      });
      rear.rotation.x = Math.sin(t * 1.5) * 0.03 - motion.shy * 0.25;
    },
  });
}

// -------------------------------------------------------------- the earwig

export function earwig(): BugModel {
  const chestnut = shell("#7a3a1a", { roughness: 0.36, clearcoat: 0.8 });
  const honey = shell("#d99a4a", { roughness: 0.45, clearcoat: 0.4 });
  const legMat = shell("#e0ad62", { roughness: 0.5, clearcoat: 0.3 });
  const horn = shell("#9a4c1e", { roughness: 0.26 });
  const rings = shell("#ffffff", {
    roughness: 0.32,
    clearcoat: 0.8,
    map: paint(
      256,
      (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w, 0);
        c.addColorStop(0.1, "#8a4a22");
        c.addColorStop(0.5, "#5a2812");
        c.addColorStop(0.9, "#8a4a22");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        for (let i = 1; i < 9; i += 1) {
          g.fillStyle = "rgba(24,8,2,0.75)";
          g.fillRect(0, (h * i) / 9, w, h * 0.012);
          g.fillStyle = "rgba(240,170,100,0.35)";
          g.fillRect(0, (h * i) / 9 - h * 0.016, w, h * 0.014);
        }
      },
      512
    ),
  });
  const abdomen = new THREE.Group();
  abdomen.position.set(0, 0.15, 0.02);
  const trunk = skin({
    material: rings,
    rings: 72,
    sides: 18,
    path: (u, out) =>
      out.set(0, 0.012 * Math.sin(u * 3) + u * u * 0.03, -u * 0.47),
    girth: (u) => {
      const step = 1 - 0.07 * (1 - ((u * 9) % 1));
      const r = (0.105 + 0.03 * Math.sin(u * Math.PI)) * step;
      return [
        r * roundEnds(u, 0.05, 0.07),
        r * 0.62 * roundEnds(u, 0.05, 0.07),
      ];
    },
  });
  const pincers = [1, -1].map((s) => {
    const pincer = new THREE.Group();
    pincer.position.set(0.05 * s, 0.03, -0.455);
    pincer.add(
      curl(
        [
          V(0, 0, 0.02),
          V(0.055 * s, 0.005, -0.07),
          V(0.085 * s, 0.015, -0.17),
          V(0.045 * s, 0.025, -0.27),
          V(-0.035 * s, 0.03, -0.315),
        ],
        0.036,
        0.009,
        horn
      ),
      // The small tooth on the inside.
      ball([0.014, 0.012, 0.02], [0.012 * s, 0.008, -0.045], horn, true)
    );
    abdomen.add(pincer);
    return pincer;
  });
  abdomen.add(trunk.mesh);
  const beads = matte("#c98a48", { roughness: 0.55 });
  const feelers = [1, -1].map((s) => {
    const feeler = new THREE.Group();
    feeler.position.set(0.05 * s, 0.185, 0.45);
    const string = new THREE.Group();
    for (let i = 0; i < 12; i += 1) {
      const k = i / 11;
      const bead = ball(
        [0.0105 - k * 0.003, 0.0105 - k * 0.003, 0.021],
        V(
          s * (0.015 + 0.21 * k ** 0.8),
          Math.sin(k * 2.7) * 0.08,
          0.02 + k * 0.33
        ),
        beads,
        true
      );
      bead.rotation.y = s * (0.95 - k * 0.6);
      bead.rotation.x = -0.35 + k * 0.6;
      string.add(bead);
    }
    feeler.add(fuse(string));
    return feeler;
  });
  return assemble({
    body: [
      ball([0.105, 0.075, 0.13], [0, 0.145, 0.13], chestnut),
      abdomen,
      // The neck shield, dark with pale edges.
      painted(
        [0.112, 0.045, 0.085],
        [0, 0.193, 0.27],
        shell("#ffffff", {
          roughness: 0.38,
          clearcoat: 0.7,
          map: paint(128, (g, w, h) => {
            g.fillStyle = "#e0ac66";
            g.fillRect(0, 0, w, h);
            g.fillStyle = "#6a3014";
            oval(g, w / 2, h / 2, w * 0.33, h * 0.46);
          }),
        })
      ),
      // Short covers with the great folded wings' tips peeping out.
      both((s) => {
        const cover = painted([0.066, 0.034, 0.115], [0, 0, 0], honey);
        cover.position.set(0.061 * s, 0.203, 0.12);
        cover.rotation.set(0.05, 0, -0.2 * s);
        return cover;
      }),
      both((s) => {
        const tip = ball([0.04, 0.018, 0.045], [0.052 * s, 0.2, 0.005], honey);
        tip.rotation.z = -0.2 * s;
        return tip;
      }),
      painted([0.095, 0.068, 0.095], [0, 0.175, 0.395], chestnut, -0.08),
      eyes([0.022, 0.026, 0.028], [0.086, 0.19, 0.41]),
      ball([0.05, 0.03, 0.04], [0, 0.15, 0.475], honey, true),
      ...feelers,
    ],
    legs: walkingLegs(
      {
        y: 0.13,
        x: 0.07,
        z: [0.26, 0.14, 0.04],
        knee: [0.12, 0.05],
        foot: 0.25,
        lean: [0.16, -0.02, -0.2],
        thick: 0.022,
      },
      legMat
    ),
    anchors: {
      pincers: [0.09, 0.24, -0.6],
      wings: [0.07, 0.25, 0.1],
      antenna: [0.17, 0.27, 0.66],
    },
    tick: (t, motion) => {
      feelers.forEach((feeler, i) => {
        feeler.rotation.y = Math.sin(t * 2.1 + i * 2.2) * 0.2;
        feeler.rotation.x = Math.sin(t * 2.9 + i) * 0.12;
      });
      // Bothered, it lifts its pincers up and opens them: "Boo!"
      abdomen.rotation.x = Math.sin(t * 1.2) * 0.02 + motion.shy * 0.55;
      abdomen.rotation.y = Math.sin(t * 7) * 0.05 * motion.walk;
      pincers.forEach((pincer, i) => {
        const s = i === 0 ? 1 : -1;
        const snap = Math.max(0, Math.sin(t * 1.4) - 0.7) * 0.6;
        pincer.rotation.y = -s * (0.05 + snap + motion.shy * 0.3);
      });
    },
  });
}

// ------------------------------------------------- the ones with many legs

export function centipede(): BugModel {
  const SEGMENTS = 15;
  const chestnut = shell("#ffffff", {
    roughness: 0.3,
    clearcoat: 0.9,
    map: paint(
      256,
      (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w, 0);
        c.addColorStop(0.1, "#c97a34");
        c.addColorStop(0.32, "#a04c1c");
        c.addColorStop(0.5, "#7a3212");
        c.addColorStop(0.68, "#a04c1c");
        c.addColorStop(0.9, "#c97a34");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i <= SEGMENTS; i += 1) {
          const y = h * (0.06 + (i / SEGMENTS) * 0.92);
          g.fillStyle = "rgba(40,12,4,0.75)";
          g.fillRect(0, y - 3, w, 5);
          g.fillStyle = "rgba(255,190,120,0.4)";
          g.fillRect(0, y - 9, w, 5);
        }
      },
      1024
    ),
  });
  const amber = shell("#dd9240", { roughness: 0.42, clearcoat: 0.5 });
  let time = 0;
  let walk = 0;
  const body = skin({
    material: chestnut,
    rings: 150,
    sides: 16,
    path: (u, out) => {
      const wiggle = 0.045 + walk * 0.035;
      out.set(
        Math.sin(
          u * 7.2 -
            Math.sin(time * 0.7) * 0.3 -
            walk * Math.sin(time * 6) * 1.1 +
            0.6
        ) *
          wiggle *
          (0.35 + u),
        0.115,
        0.42 - u * 0.9
      );
    },
    girth: (u) => {
      const k = Math.max(0, (u - 0.06) / 0.92) * SEGMENTS;
      // Big plates and small ones take turns, each tucked under the last.
      const isBig = [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0][
        Math.min(14, Math.floor(k))
      ];
      const step = 0.86 + 0.14 * Math.min(1, (k % 1) * 1.6);
      const r =
        0.082 *
        (isBig ? 1.04 : 0.94) *
        step *
        roundEnds(u, 0.045, 0.05) *
        (1 - smooth(0.75, 1, u) * 0.25);
      return [r, r * 0.5];
    },
  });
  const legs: Leg[] = [];
  const hips = Array.from({ length: SEGMENTS }, (_, i) => {
    const hip = new THREE.Group();
    const back = i / (SEGMENTS - 1);
    const isLast = i === SEGMENTS - 1;
    for (const side of [1, -1] as const) {
      const pivot = new THREE.Group();
      pivot.position.set(0.055 * side, -0.012, 0);
      const reach = 0.15 + back * 0.05;
      const lean = 0.05 - back * 0.13;
      const mesh = limb(
        isLast
          ? [
              V(0, 0, 0),
              V(0.05 * side, 0.03, -0.1),
              V(0.1 * side, 0.0, -0.22),
              V(0.13 * side, -0.05, -0.34),
            ]
          : [
              V(0, 0, 0),
              V(reach * 0.5 * side, 0.045, lean * 0.5),
              V(reach * 0.86 * side, -0.045, lean),
              V(reach * 1.06 * side, -0.098, lean * 1.3),
            ],
        isLast ? [0.022, 0.02, 0.013, 0.004] : [0.019, 0.017, 0.01, 0.003],
        amber
      );
      pivot.add(mesh);
      hip.add(pivot);
      legs.push({
        pivot,
        side,
        phase: (i * 0.14 + (side === 1 ? 0 : 0.5)) % 1,
        mesh,
      });
    }
    return hip;
  });
  const head = new THREE.Group();
  const feelers = [1, -1].map((s) => {
    const feeler = new THREE.Group();
    feeler.position.set(0.04 * s, 0.012, 0.06);
    feeler.add(
      curl(
        [
          V(0, 0, 0),
          V(0.08 * s, 0.05, 0.1),
          V(0.17 * s, 0.05, 0.2),
          V(0.22 * s, -0.01, 0.33),
        ],
        0.015,
        0.004,
        amber
      )
    );
    head.add(feeler);
    return feeler;
  });
  head.add(
    painted([0.078, 0.042, 0.075], [0, 0.006, 0.01], shell("#a34a1a")),
    eyes(0.017, [0.058, 0.022, 0.045]),
    // The front legs that turned into claws, tucked under its chin.
    both((s) =>
      curl(
        [
          V(0.05 * s, -0.03, 0.0),
          V(0.075 * s, -0.035, 0.06),
          V(0.018 * s, -0.035, 0.105),
        ],
        0.024,
        0.007,
        shell("#7a3212")
      )
    )
  );
  const place = () => {
    hips.forEach((hip, i) => body.ride(hip, 0.09 + (i / SEGMENTS) * 0.92));
    body.ride(head, 0.02);
  };
  place();
  return assemble({
    body: [body.mesh, head, ...hips],
    ridingLegs: legs,
    anchors: {
      tail: [0.12, 0.14, -0.7],
      back: body.spot(0.5, 0, 0.06),
      claws: [0.05, 0.1, 0.53],
    },
    tick: (t, motion) => {
      time = t;
      walk = motion.walk;
      body.update();
      place();
      feelers.forEach((feeler, i) => {
        feeler.rotation.y = Math.sin(t * 4.1 + i * 2.1) * 0.22;
        feeler.rotation.x = Math.sin(t * 5.3 + i) * 0.14;
      });
    },
  });
}

/** One thin bent leg, light enough to draw two hundred of. */
function thinLeg(side: 1 | -1): THREE.BufferGeometry {
  const points = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05 * side, 0.004, 0),
    new THREE.Vector3(0.082 * side, -0.052, 0.004),
  ];
  const up = new THREE.Vector3(0, 1, 0);
  const parts = [0, 1].map((i) => {
    const dir = points[i + 1].clone().sub(points[i]);
    const tube = new THREE.CylinderGeometry(
      i === 0 ? 0.0065 : 0.003,
      i === 0 ? 0.0065 : 0.0065,
      dir.length(),
      5,
      1
    );
    tube.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())
    );
    const middle = points[i]
      .clone()
      .add(points[i + 1])
      .multiplyScalar(0.5);
    tube.translate(middle.x, middle.y, middle.z);
    return tube;
  });
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

export function millipede(): BugModel {
  const RINGS = 50;
  const LENGTH = 1.3;
  const STEPS = 100;
  const black = shell("#ffffff", {
    roughness: 0.24,
    clearcoat: 1,
    map: paint(
      128,
      (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w, 0);
        c.addColorStop(0, "#5a4638");
        c.addColorStop(0.3, "#2a2226");
        c.addColorStop(0.5, "#1b1820");
        c.addColorStop(0.7, "#2a2226");
        c.addColorStop(1, "#5a4638");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < RINGS; i += 1) {
          g.fillStyle = "rgba(196,150,104,0.6)";
          g.fillRect(0, (h * (i + 0.86)) / RINGS, w, (h / RINGS) * 0.14);
        }
      },
      2048
    ),
  });
  const white = matte("#f5ead6", { roughness: 0.5 });
  let time = 0;
  let coil = 0;
  // How far its legs have stepped, so a change of pace never makes them jump.
  let steps = 0;
  // The middle line, worked out from how much it bends at each step: a lazy
  // S out for a walk, and a tight coil round its own head when it's shy.
  const line = Array.from({ length: STEPS + 1 }, () => new THREE.Vector3());
  const layOut = () => {
    let heading = 0;
    const at = new THREE.Vector3();
    const middle = new THREE.Vector3();
    const ds = LENGTH / STEPS;
    for (let i = 0; i <= STEPS; i += 1) {
      const u = i / STEPS;
      line[i].copy(at);
      middle.add(at);
      const lazy = Math.cos(u * 6.6 + 0.4 + Math.sin(time * 0.5) * 0.2) * 2.9;
      const turns = (-0.075 + Math.sqrt(0.0056 + 0.0344 * u * LENGTH)) / 0.0172;
      const tight = 1 / (0.075 + 0.0172 * turns);
      heading += (lazy + (tight - lazy) * coil) * ds;
      at.x += Math.sin(heading) * ds;
      at.z -= Math.cos(heading) * ds;
    }
    middle.divideScalar(STEPS + 1);
    for (const p of line) p.sub(middle).setY(0.088 - coil * 0.036);
  };
  layOut();
  const body = skin({
    material: black,
    rings: RINGS * 4,
    sides: 12,
    path: (u, out) => {
      const k = u * STEPS;
      const i = Math.min(STEPS - 1, Math.floor(k));
      out.lerpVectors(line[i], line[i + 1], k - i);
    },
    girth: (u) => {
      const bump = 0.94 + 0.06 * Math.abs(Math.sin(u * RINGS * Math.PI));
      const r = 0.05 * bump * roundEnds(u, 0.03, 0.06);
      return [r, r];
    },
  });
  // Ten real pairs to count, and the rest drawn all at once.
  const COUNTED = 5;
  const legRings = RINGS - 5;
  const counted: THREE.Mesh[] = [];
  const own: { mesh: THREE.Mesh; place: number; side: 1 | -1 }[] = [];
  const geometry = { 1: thinLeg(1), [-1]: thinLeg(-1) } as Record<
    1 | -1,
    THREE.BufferGeometry
  >;
  const crowds = ([1, -1] as const).map((side) => {
    const mesh = new THREE.InstancedMesh(
      geometry[side],
      white,
      legRings * 2 - COUNTED * 2
    );
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    return { mesh, side };
  });
  for (let i = 0; i < COUNTED * 2; i += 1)
    for (const side of [1, -1] as const) {
      const mesh = new THREE.Mesh(geometry[side].clone(), white);
      counted.push(mesh);
      own.push({ mesh, place: i, side });
    }
  const swing = new THREE.Object3D();
  const holder = new THREE.Object3D();
  holder.add(swing);
  const put = (place: number, side: 1 | -1, walk: number) => {
    const u = 0.05 + (place / (legRings * 2)) * 0.9;
    body.ride(holder, u);
    const a = steps - place * 0.42;
    swing.position.set(0.03 * side, -0.032, 0);
    swing.rotation.set(
      0,
      Math.sin(a) * (0.24 + walk * 0.2),
      Math.max(0, Math.cos(a)) * (0.05 + walk * 0.3) * side
    );
    swing.scale.setScalar(1 - coil * 0.62);
    holder.updateMatrixWorld(true);
    return swing.matrixWorld;
  };
  const place = (walk: number) => {
    for (const leg of own) {
      put(leg.place, leg.side, walk).decompose(
        leg.mesh.position,
        leg.mesh.quaternion,
        leg.mesh.scale
      );
    }
    for (const { mesh, side } of crowds) {
      for (let i = 0; i < mesh.count; i += 1)
        mesh.setMatrixAt(i, put(i + COUNTED * 2, side, walk));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingBox = null;
      mesh.boundingSphere = null;
    }
  };
  const head = new THREE.Group();
  const feelers = [1, -1].map((s) => {
    const feeler = new THREE.Group();
    feeler.position.set(0.025 * s, 0.0, 0.035);
    feeler.add(
      limb(
        [
          V(0, 0, 0),
          V(0.05 * s, 0.02, 0.035),
          V(0.075 * s, -0.005, 0.08),
          V(0.075 * s, -0.045, 0.115),
        ],
        [0.007, 0.0075, 0.0085, 0.009],
        matte("#8a6a50")
      )
    );
    head.add(feeler);
    return feeler;
  });
  head.add(
    ball([0.047, 0.05, 0.042], [0, -0.004, 0.012], shell("#33272a")),
    eyes(0.0145, [0.034, 0.014, 0.034])
  );
  place(0);
  body.ride(head, 0.012);
  return assemble({
    body: [body.mesh, head, ...counted, ...crowds.map((c) => c.mesh)],
    counted,
    anchors: {
      rings: body.spot(0.62, 0, 0.07),
      legs: body.spot(0.3, 0.09, -0.02),
      antenna: body
        .spot(0, 0.06, 0.03)
        .map((v, i) => (i === 2 ? v + 0.09 : v)) as unknown as Vec,
    },
    tick: (t, motion) => {
      steps += Math.min(0.1, Math.max(0, t - time)) * (1.2 + motion.walk * 9);
      time = t;
      coil = motion.shy;
      layOut();
      body.update();
      place(motion.walk);
      body.ride(head, 0.012);
      head.scale.setScalar(1 - coil * 0.2);
      feelers.forEach((feeler, i) => {
        // Tap, tap, tap on the ground ahead.
        feeler.rotation.x = Math.max(0, Math.sin(t * 6 + i * 3.1)) * 0.35;
        feeler.scale.setScalar(1 - coil * 0.6);
      });
    },
  });
}

// ---------------------------------------------------------------- the slug

export function slug(): BugModel {
  const spots: Painter = (g, w, h) => {
    const c = g.createLinearGradient(0, 0, w, 0);
    c.addColorStop(0, "#e8d9c0");
    c.addColorStop(0.2, "#c9b79c");
    c.addColorStop(0.5, "#a89078");
    c.addColorStop(0.8, "#c9b79c");
    c.addColorStop(1, "#e8d9c0");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    // Wrinkles running along it.
    const rand = rng(17);
    g.lineWidth = 2;
    for (let i = 0; i < 420; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      g.strokeStyle =
        rand() < 0.5 ? "rgba(92,70,48,0.22)" : "rgba(255,244,222,0.3)";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rand() - 0.5) * 8, y + 14 + rand() * 18);
      g.stroke();
    }
    // Leopard spots: broken bands down the back and sides.
    g.fillStyle = "#35271f";
    for (const lane of [-0.24, -0.12, 0, 0.12, 0.24])
      for (let y = 0.36 + Math.abs(lane) * 0.12; y < 0.985;) {
        const long = 0.018 + rand() * 0.032;
        oval(
          g,
          w * (0.5 + lane + (rand() - 0.5) * 0.03),
          h * (y + long),
          w * (0.015 + rand() * 0.014),
          h * long,
          (rand() - 0.5) * 0.35
        );
        y += long * 2 + 0.012 + rand() * 0.022;
      }
    // The pale edge of the foot.
    g.fillStyle = "rgba(246,236,214,0.75)";
    g.fillRect(w * 0.1, 0, w * 0.04, h);
    g.fillRect(w * 0.86, 0, w * 0.04, h);
  };
  const wet = shell("#ffffff", {
    roughness: 0.34,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
    map: paint(512, spots, 1024),
  });
  const plain = shell("#c2a988", { roughness: 0.4, clearcoat: 0.6 });
  let time = 0;
  let walk = 0;
  let shy = 0;
  const long = () =>
    1.16 * (1 - shy * 0.3) * (1 + Math.sin(time * 1.7) * (0.012 + walk * 0.03));
  const body = skin({
    material: wet,
    rings: 72,
    sides: 24,
    path: (u, out) => {
      const nose = Math.max(0, 1 - u / 0.22) ** 2;
      out.set(
        Math.sin(u * 3.4 + 0.5 + Math.sin(time * 0.6) * 0.3) *
          0.09 *
          (1 - shy * 0.6),
        0.062 + nose * 0.045,
        (0.5 - u) * long()
      );
    },
    girth: (u) => {
      const ripple = 1 + Math.sin(time * 5 + u * 26) * 0.02 * walk;
      const hump = Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI * 0.62);
      const r = roundEnds(u, 0.12, 0.42) * ripple * (1 + shy * 0.2);
      return [
        r * (0.072 + 0.06 * hump) * (1 - smooth(0.55, 1, u) * 0.3),
        r * (0.075 + 0.055 * hump * (1 - smooth(0.5, 1, u) * 0.55)),
      ];
    },
    floor: 0.003,
  });
  // The cloak: a smooth spotted patch, wrinkled round and round.
  const cloak = new THREE.Group();
  cloak.add(
    painted(
      [0.122, 0.07, 0.185],
      [0, 0.073, 0],
      shell("#ffffff", {
        roughness: 0.36,
        clearcoat: 0.8,
        clearcoatRoughness: 0.2,
        map: paint(256, (g, w, h) => {
          g.fillStyle = "#b8a084";
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "rgba(104,78,52,0.35)";
          g.lineWidth = 1.6;
          for (let i = 1; i < 15; i += 1) {
            g.beginPath();
            g.ellipse(w * 0.6, h * 0.62, i * 10, i * 12, 0, 0, 7);
            g.stroke();
          }
          const rand = rng(31);
          g.fillStyle = "#35271f";
          for (let i = 0; i < 30; i += 1)
            oval(
              g,
              w * (0.1 + ((i * 0.618) % 1) * 0.8),
              h * (0.06 + (i / 30) * 0.88),
              w * (0.022 + rand() * 0.03),
              h * (0.016 + rand() * 0.022),
              rand() * 3
            );
        }),
      }),
      -0.05
    )
  );
  const hole = new THREE.Group();
  hole.position.set(-0.112, 0.055, -0.055);
  hole.rotation.y = -Math.PI / 2 - 0.25;
  hole.add(
    ball([0.024, 0.02, 0.012], [0, 0, 0], shell("#e0cda9"), true),
    ball([0.016, 0.0125, 0.012], [0, 0, 0.0035], matte("#1d120e"), true)
  );
  cloak.add(hole);
  const head = new THREE.Group();
  const stalks = [1, -1].map((s) => {
    const stalk = new THREE.Group();
    stalk.position.set(0.036 * s, 0.045, -0.01);
    stalk.add(
      curl(
        [V(0, -0.02, 0), V(0.03 * s, 0.09, 0.045), V(0.07 * s, 0.185, 0.1)],
        0.019,
        0.0125,
        plain
      ),
      ball(
        0.021,
        [0.072 * s, 0.192, 0.103],
        new THREE.MeshPhysicalMaterial(EYE_BLACK),
        true
      ),
      ball(
        0.0065,
        [0.081 * s, 0.206, 0.117],
        new THREE.MeshBasicMaterial({ color: "#fff" }),
        true
      )
    );
    head.add(stalk);
    return stalk;
  });
  head.add(
    both((s) =>
      curl(
        [V(0.034 * s, -0.012, 0.035), V(0.055 * s, -0.025, 0.09)],
        0.013,
        0.0095,
        plain
      )
    )
  );
  const place = () => {
    body.ride(head, 0.05);
    body.ride(cloak, 0.26);
  };
  place();
  return assemble({
    body: [body.mesh, cloak, head],
    anchors: {
      eye: body.spot(0.02, 0.09, 0.24),
      cloak: body.spot(0.26, 0, 0.15),
      tail: body.spot(0.9, 0.03, 0.05),
    },
    tick: (t, motion) => {
      time = t;
      walk = motion.walk;
      shy = motion.shy;
      body.update();
      place();
      const breath = 0.3 + 0.7 * smooth(-0.3, 0.5, Math.sin(t * 0.8));
      hole.scale.set(breath, breath, 1);
      stalks.forEach((stalk, i) => {
        const pull = Math.max(0, Math.sin(t * 0.7 + i * 2.4) - 0.8) * 3;
        stalk.scale.setScalar(Math.max(0.2, 1 - pull * 0.6 - shy * 0.8));
        stalk.rotation.x = Math.sin(t * 1.1 + i) * 0.16;
        stalk.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.1;
      });
    },
  });
}

// ----------------------------------------------------------------- the fly

export function housefly(): BugModel {
  const grey = shell("#5d5f63", { roughness: 0.6, clearcoat: 0.25 });
  const legMat = shell("#2b2624", { roughness: 0.5, clearcoat: 0.4 });
  const thorax = shell("#ffffff", {
    roughness: 0.55,
    clearcoat: 0.35,
    map: paint(256, (g, w, h) => {
      speckle("#8d9094", "rgba(48,46,48,0.35)", 500, 9)(g, w, h);
      // Four dark stripes, a house fly's own mark.
      g.fillStyle = "#26252a";
      for (const x of [0.24, 0.41, 0.59, 0.76])
        g.fillRect(w * (x - 0.032), h * 0.12, w * 0.064, h * 0.78);
    }),
  });
  const belly = shell("#ffffff", {
    roughness: 0.45,
    clearcoat: 0.5,
    map: paint(256, (g, w, h) => {
      const c = g.createLinearGradient(0, 0, w, 0);
      c.addColorStop(0, "#d8a45a");
      c.addColorStop(0.35, "#8f8468");
      c.addColorStop(0.5, "#6d6a64");
      c.addColorStop(0.65, "#8f8468");
      c.addColorStop(1, "#d8a45a");
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(36,30,28,0.85)";
      g.fillRect(w * 0.47, 0, w * 0.06, h);
      for (const y of [0.22, 0.45, 0.68, 0.88]) {
        g.fillRect(0, h * y, w, h * 0.03);
        oval(g, w * 0.34, h * (y + 0.06), w * 0.07, h * 0.05);
        oval(g, w * 0.66, h * (y + 0.06), w * 0.07, h * 0.05);
      }
    }),
  });
  const red = new THREE.MeshPhysicalMaterial({
    ...EYE_BLACK,
    color: "#ffffff",
    roughness: 0.2,
    map: paint(128, (g, w, h) => {
      g.fillStyle = "#7d2318";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(226,120,84,0.4)";
      for (let y = 0; y < 26; y += 1)
        for (let x = 0; x < 34; x += 1)
          oval(g, ((x + (y % 2) / 2) * w) / 34, (y * h) / 26, 1.2, 1.2);
    }),
  });
  const wings = wingPair({
    hinge: [0.115, 0.34, 0.08],
    outline: (s) => {
      s.moveTo(0, 0.03);
      s.bezierCurveTo(0.18, 0.13, 0.46, 0.12, 0.6, 0.0);
      s.bezierCurveTo(0.62, -0.12, 0.42, -0.2, 0.2, -0.17);
      s.bezierCurveTo(0.1, -0.15, 0.02, -0.08, 0, -0.03);
    },
    painter: veined(
      "rgba(236,240,240,0.34)",
      "rgba(74,60,48,0.8)",
      (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w * 0.3, 0);
        c.addColorStop(0, "rgba(214,164,84,0.6)");
        c.addColorStop(1, "rgba(214,164,84,0)");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
      }
    ),
    material: { roughness: 0.08, iridescence: 0.8 },
    rest: 0.06,
    fold: 1.05,
    roll: 0.12,
    mid: 0.2,
    flap: 0.75,
    speed: 17,
    textureSize: 256,
  });
  const legs = walkingLegs(
    {
      y: 0.2,
      x: 0.09,
      z: [0.2, 0.08, -0.03],
      knee: [0.15, 0.06],
      foot: 0.3,
      lean: [0.2, 0.0, -0.24],
      thick: 0.02,
    },
    legMat
  );
  // The front pair reach forward, where they can meet and be washed.
  return assemble({
    body: [
      painted([0.155, 0.135, 0.185], [0, 0.275, 0.09], thorax),
      ball([0.075, 0.05, 0.05], [0, 0.31, -0.1], grey, true),
      painted([0.15, 0.125, 0.19], [0, 0.245, -0.215], belly, 0.1),
      fuzz(
        [0.155, 0.13, 0.185],
        [0, 0.28, 0.09],
        80,
        0.05,
        () => "#2a282a",
        6,
        0.0026
      ),
      fuzz(
        [0.14, 0.12, 0.185],
        [0, 0.245, -0.22],
        110,
        0.026,
        () => "#4a4238",
        7,
        0.0022
      ),
      // The balancing knobs behind its wings.
      both((s) =>
        limb(
          [V(0.11 * s, 0.29, -0.045), V(0.19 * s, 0.3, -0.075)],
          [0.006, 0.02],
          matte("#f1dfae")
        )
      ),
      ball([0.1, 0.095, 0.07], [0, 0.265, 0.31], matte("#c9c3b4")),
      eyes([0.085, 0.1, 0.08], [0.079, 0.29, 0.325], red),
      ball([0.017, 0.055, 0.02], [0, 0.325, 0.368], matte("#2b2624"), true),
      // Two stubby feelers, and the mouth it dabs with.
      both((s) =>
        limb(
          [
            V(0.018 * s, 0.3, 0.38),
            V(0.022 * s, 0.255, 0.4),
            V(0.045 * s, 0.29, 0.44),
          ],
          [0.012, 0.014, 0.002],
          legMat
        )
      ),
      limb(
        [V(0, 0.2, 0.33), V(0, 0.14, 0.35), V(0, 0.105, 0.36)],
        [0.026, 0.022, 0.03],
        matte("#6b5a4a")
      ),
    ],
    wings,
    legs,
    anchors: {
      eye: [0.14, 0.37, 0.36],
      foot: [0.42, 0.04, 0.44],
      wing: [0.26, 0.38, -0.25],
    },
    tick: (t, motion) => {
      // At rest it stops now and then to wash its hands.
      const wash =
        smooth(0.1, 0.45, Math.sin(t * 0.75)) *
        (1 - Math.min(1, motion.walk + motion.fly + motion.shy));
      legs.slice(0, 2).forEach((leg) => {
        const rub = Math.sin(t * 17) * 0.09 * leg.side;
        leg.pivot.rotation.y += -leg.side * (0.92 + rub) * wash;
        leg.pivot.rotation.x += -0.3 * wash;
      });
    },
  });
}

// --------------------------------------------------------- the mole cricket

export function molecricket(): BugModel {
  const velvet = (base: string) =>
    matte("#ffffff", {
      roughness: 0.92,
      map: paint(256, speckle(base, "rgba(198,146,90,0.28)", 1500, 5)),
    });
  const brown = velvet("#5e3c22");
  const claw = shell("#3a1c0c", { roughness: 0.3 });
  const legMat = shell("#99693a", { roughness: 0.6, clearcoat: 0.2 });
  const rings = matte("#ffffff", {
    roughness: 0.8,
    map: paint(128, (g, w, h) => {
      speckle("#7f5632", "rgba(60,30,12,0.3)", 500, 3)(g, w, h);
      for (let i = 0; i < 9; i += 1) {
        g.fillStyle = "rgba(50,24,8,0.6)";
        g.fillRect(0, (h * i) / 9, w, h * 0.022);
        g.fillStyle = "rgba(250,206,140,0.35)";
        g.fillRect(0, (h * (i + 0.24)) / 9, w, h * 0.03);
      }
    }),
  });
  const shovels: Leg[] = ([1, -1] as const).map((side) => {
    const parts = new THREE.Group();
    const s = (x: number, y: number, z: number): Vec => V(x * side, y, z);
    const palm = ball([0.046, 0.108, 0.1], s(0.115, -0.03, 0.17), legMat);
    palm.rotation.set(0.1, 0.35 * side, -0.35 * side);
    parts.add(
      limb(
        [s(0, 0, 0), s(0.09, 0.02, 0.03), s(0.115, -0.01, 0.12)],
        [0.05, 0.062, 0.055],
        legMat
      ),
      palm
    );
    // Four strong fingers, fanned outwards.
    const nails = new THREE.Group();
    [0, 1, 2, 3].forEach((i) => {
      const a = 0.75 - i * 0.5;
      nails.add(
        curl(
          [
            s(0.12, -0.03 + Math.sin(a) * 0.085, 0.2 + Math.cos(a) * 0.02),
            s(0.155, -0.035 + Math.sin(a) * 0.125, 0.265 + Math.cos(a) * 0.03),
            s(0.2, -0.045 + Math.sin(a) * 0.145, 0.3 + Math.cos(a) * 0.035),
          ],
          0.026,
          0.006,
          claw,
          10
        )
      );
    });
    const pivot = new THREE.Group();
    pivot.position.set(0.1 * side, 0.15, 0.3);
    const arm = fuse(parts);
    pivot.add(arm, fuse(nails));
    return {
      pivot,
      side,
      phase: side === 1 ? 0 : 0.5,
      mesh: arm.children[0] as THREE.Mesh,
    };
  });
  const others = legPairs(
    [
      {
        hip: V(0.1, 0.13, 0.12),
        joints: [
          V(0.11, 0.05, 0.0),
          V(0.2, -0.08, 0.02),
          V(0.25, -0.122, 0.05),
        ],
        radii: [0.032, 0.03, 0.018, 0.006],
      },
      {
        hip: V(0.1, 0.13, -0.0),
        joints: [
          V(0.11, 0.09, -0.12),
          V(0.19, -0.05, -0.2),
          V(0.23, -0.12, -0.31),
        ],
        radii: [0.045, 0.046, 0.024, 0.007],
      },
    ],
    legMat
  );
  const wing = both((s) => {
    const cover = painted(
      [0.085, 0.03, 0.15],
      [0, 0, 0],
      matte("#ffffff", {
        roughness: 0.5,
        map: paint(128, (g, w, h) => {
          g.fillStyle = "#c08a4c";
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "rgba(70,36,12,0.85)";
          g.lineWidth = 3;
          for (let i = 0; i < 5; i += 1) {
            g.beginPath();
            g.moveTo(w * (0.2 + i * 0.15), 0);
            g.quadraticCurveTo(w * (0.05 + i * 0.2), h * 0.5, w * 0.5, h);
            g.moveTo(0, h * (0.2 + i * 0.16));
            g.lineTo(w, h * (0.12 + i * 0.18));
            g.stroke();
          }
        }),
      })
    );
    cover.position.set(0.055 * s, 0.232 + (s > 0 ? 0.006 : 0), 0.02);
    cover.rotation.set(0.06, 0.08 * s, -0.24 * s);
    return cover;
  });
  const feelers = [1, -1].map((s) => {
    const feeler = new THREE.Group();
    feeler.position.set(0.04 * s, 0.19, 0.54);
    feeler.add(
      curl(
        [V(0, 0, 0), V(0.05 * s, 0.045, 0.08), V(0.13 * s, 0.02, 0.19)],
        0.012,
        0.004,
        legMat
      )
    );
    return feeler;
  });
  const legs = [...shovels, ...others];
  return assemble({
    body: [
      painted([0.115, 0.1, 0.3], [0, 0.14, -0.2], rings, 0.05),
      // Long folded wings trail out from under the short ones.
      both((s) =>
        curl(
          [
            V(0.02 * s, 0.235, -0.1),
            V(0.018 * s, 0.24, -0.3),
            V(0.01 * s, 0.205, -0.5),
          ],
          0.028,
          0.006,
          matte("#d8b27c")
        )
      ),
      wing,
      painted([0.155, 0.135, 0.2], [0, 0.17, 0.27], brown, -0.12),
      fuzz(
        [0.15, 0.13, 0.195],
        [0, 0.17, 0.27],
        900,
        0.02,
        () => "#8a5e38",
        11,
        0.0022
      ),
      fuzz(
        [0.11, 0.095, 0.29],
        [0, 0.14, -0.2],
        500,
        0.018,
        () => "#a87c4c",
        12,
        0.002
      ),
      painted([0.092, 0.085, 0.1], [0, 0.16, 0.475], brown, -0.1),
      eyes([0.026, 0.03, 0.028], [0.068, 0.2, 0.53]),
      ball([0.05, 0.035, 0.03], [0, 0.125, 0.56], legMat, true),
      both((s) =>
        limb(
          [
            V(0.03 * s, 0.11, 0.56),
            V(0.05 * s, 0.07, 0.6),
            V(0.045 * s, 0.04, 0.63),
          ],
          [0.01, 0.01, 0.013],
          legMat
        )
      ),
      both((s) =>
        curl(
          [
            V(0.05 * s, 0.15, -0.47),
            V(0.11 * s, 0.17, -0.58),
            V(0.15 * s, 0.14, -0.7),
          ],
          0.016,
          0.004,
          legMat
        )
      ),
      ...feelers,
    ],
    legs,
    anchors: {
      shovel: [0.27, 0.2, 0.56],
      ear: [0.2, 0.22, 0.38],
      wing: [0.07, 0.29, -0.02],
    },
    tick: (t, motion) => {
      // It digs with both hands at once: push the dirt out to the sides.
      const dig = 0.5 + 0.5 * Math.sin(t * (motion.walk > 0.5 ? 8 : 1.6));
      for (const { pivot, side } of shovels) {
        pivot.rotation.set(
          0,
          side * (dig * (0.12 + motion.walk * 0.45) - motion.walk * 0.15),
          side * dig * motion.walk * 0.12
        );
      }
      feelers.forEach((feeler, i) => {
        feeler.rotation.y = Math.sin(t * 3.3 + i * 2) * 0.2;
        feeler.rotation.x = Math.sin(t * 2.6 + i) * 0.15;
      });
    },
  });
}

// ------------------------------------------------------------ the inchworm

export function inchworm(): BugModel {
  const LONG = 1.08;
  const RADIUS = 0.05;
  const green = shell("#ffffff", {
    roughness: 0.5,
    clearcoat: 0.3,
    map: paint(
      128,
      (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w, 0);
        c.addColorStop(0, "#c9e27a");
        c.addColorStop(0.5, "#79b52f");
        c.addColorStop(1, "#c9e27a");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(240,250,190,0.85)";
        for (const x of [0.3, 0.7]) g.fillRect(w * (x - 0.015), 0, w * 0.03, h);
        g.fillStyle = "rgba(62,110,24,0.6)";
        g.fillRect(w * 0.485, 0, w * 0.03, h);
        for (let i = 1; i < 13; i += 1) {
          g.fillStyle = "rgba(66,108,24,0.5)";
          g.fillRect(0, (h * i) / 13, w, 3);
          g.fillStyle = "rgba(236,248,180,0.4)";
          g.fillRect(0, (h * i) / 13 + 4, w, 3);
        }
      },
      1024
    ),
  });
  const skinGreen = matte("#9cc94a", { roughness: 0.6 });
  const STEPS = 60;
  let twigness = 1;
  let gait = 0;
  let time = 0;
  const line = Array.from({ length: STEPS + 1 }, () => new THREE.Vector3());
  const loop = Array.from({ length: STEPS + 1 }, () => new THREE.Vector3());
  /** The loop between two feet `gap` apart: flat, or a tall bow like an Ω. */
  const bow = (gap: number, tall: number) => {
    const k = 0.75 * (1 - gap / LONG);
    for (let i = 0; i <= STEPS; i += 1) {
      const s = i / STEPS;
      loop[i].set(
        0,
        tall * Math.sin(Math.PI * s) ** 2,
        -gap * (s + (k * Math.sin(4 * Math.PI * s)) / (4 * Math.PI))
      );
    }
    let length = 0;
    for (let i = 1; i <= STEPS; i += 1)
      length += loop[i].distanceTo(loop[i - 1]);
    return length;
  };
  const twig = new THREE.Vector3();
  const layOut = () => {
    // Half a step the back catches up; half a step the front reaches out.
    const step = gait % 1;
    const NEAR = LONG * 0.34;
    const FAR = LONG * 0.96;
    const isPulling = step < 0.5;
    const k = smooth(0, 1, (step % 0.5) * 2);
    const gap = isPulling ? FAR + (NEAR - FAR) * k : NEAR + (FAR - NEAR) * k;
    // As tall as it must be for the body to stay the same length.
    let low = 0;
    let high = LONG * 0.6;
    for (let i = 0; i < 9; i += 1) {
      const tall = (low + high) / 2;
      if (bow(gap, tall) > LONG) high = tall;
      else low = tall;
    }
    bow(gap, (low + high) / 2);
    const front =
      LONG / 2 + (isPulling ? 0 : (FAR - NEAR) * k) - (FAR - NEAR) * step;
    const sway = Math.sin(time * 0.9) * 0.025;
    for (let i = 0; i <= STEPS; i += 1) {
      const u = i / STEPS;
      const walk = loop[i];
      walk.z += front;
      walk.y += 0.088;
      // A twig: held at a slant by the back feet, a little crooked.
      const from = 1 - u;
      const up = smooth(0.08, 0.26, from);
      const reach = Math.max(0, from - 0.14);
      twig.set(
        reach * sway,
        0.088 + reach * 0.66 * up,
        -0.42 + from * 0.17 + reach * (0.66 + sway)
      );
      line[i].lerpVectors(walk, twig, twigness);
    }
  };
  layOut();
  const body = skin({
    material: green,
    rings: 78,
    sides: 14,
    path: (u, out) => {
      const k = u * STEPS;
      const i = Math.min(STEPS - 1, Math.floor(k));
      out.lerpVectors(line[i], line[i + 1], k - i);
    },
    girth: (u) => {
      const ring = 0.93 + 0.07 * Math.abs(Math.sin(u * 13 * Math.PI));
      const r = RADIUS * ring * roundEnds(u, 0.05, 0.05);
      return [r, r];
    },
  });
  // Six little true legs in front, four soft grippers behind.
  const counted: THREE.Mesh[] = [];
  const pairs = [0.07, 0.115, 0.16, 0.845, 0.955].map((u, i) => {
    const pair = new THREE.Group();
    for (const s of [1, -1]) {
      const mesh =
        i < 3
          ? limb(
              [
                V(0.022 * s, -0.03, 0),
                V(0.042 * s, -0.062, 0.012),
                V(0.026 * s, -0.088, 0.03),
              ],
              [0.014, 0.012, 0.004],
              matte("#a8743a", { roughness: 0.5 })
            )
          : limb(
              [
                V(0.022 * s, -0.026, 0),
                V(0.036 * s, -0.06, 0),
                V(0.04 * s, -0.08, 0),
              ],
              [0.026, 0.021, 0.023],
              skinGreen
            );
      counted.push(mesh);
      pair.add(mesh);
    }
    return { pair, u };
  });
  const head = new THREE.Group();
  head.add(
    painted(
      [0.056, 0.058, 0.05],
      [0, 0, 0.018],
      shell("#ffffff", {
        roughness: 0.45,
        clearcoat: 0.5,
        map: paint(64, (g, w, h) => {
          g.fillStyle = "#c08a3e";
          g.fillRect(0, 0, w, h);
          g.fillStyle = "#94602a";
          g.fillRect(w * 0.47, 0, w * 0.06, h);
        }),
      })
    ),
    eyes(0.0165, [0.041, 0.012, 0.044]),
    ball([0.02, 0.012, 0.012], [0, -0.03, 0.058], matte("#6e431c"), true)
  );
  const place = () => {
    body.ride(head, 0.008);
    for (const { pair, u } of pairs) body.ride(pair, u);
  };
  place();
  return assemble({
    body: [body.mesh, head, ...pairs.map(({ pair }) => pair)],
    counted,
    anchors: {
      middle: body.spot(0.5, 0, 0.07),
      grip: body.spot(0.9, 0.05, 0.03),
      head: body.spot(0, 0.02, 0.08),
    },
    tick: (t, motion) => {
      gait += Math.min(0.1, Math.max(0, t - time)) * 0.85 * motion.walk;
      time = t;
      twigness = 1 - smooth(0.05, 0.6, motion.walk * (1 - motion.shy));
      layOut();
      body.update();
      place();
      // Looking about for the next leaf.
      head.rotateY(Math.sin(t * 1.3) * 0.22 * (1 - motion.shy));
    },
  });
}

// ---------------------------------------------------------- the shield bug

/** A flat-bellied shell with any outline, painted as seen from above. */
function plate(
  long: number,
  tall: number,
  /** Half its width, from the tail (-1) to the head (1). */
  outline: (z: number) => number,
  material: THREE.Material,
  /** How sharp its edges are: 1 is a dome, less is flatter on top. */
  dome = 0.8
): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(1, 48, 32);
  geometry.rotateX(Math.PI / 2);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  let widest = 0;
  for (let i = -20; i <= 20; i += 1) widest = Math.max(widest, outline(i / 20));
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    const ring = Math.sqrt(Math.max(1e-6, 1 - z * z));
    const x = (pos.getX(i) / ring) * outline(z);
    const lift = pos.getY(i) / ring;
    const y =
      Math.sign(lift) * Math.abs(lift) ** dome * tall * (lift < 0 ? 0.55 : 1);
    pos.setXYZ(i, x, y * ring ** 0.6, z * long);
    uv.setXY(i, 0.5 + x / (widest * 2), 0.5 + z / 2);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A line through points, for an outline read off a photograph. */
const through =
  (points: readonly (readonly [number, number])[]) => (z: number) => {
    for (let i = 1; i < points.length; i += 1) {
      const [z1, w1] = points[i];
      const [z0, w0] = points[i - 1];
      if (z <= z1) return w0 + (w1 - w0) * ((z - z0) / (z1 - z0));
    }
    return points[points.length - 1][1];
  };

export function shieldbug(): BugModel {
  const outline = through([
    [-1, 0.0],
    [-0.97, 0.07],
    [-0.9, 0.125],
    [-0.75, 0.195],
    [-0.5, 0.262],
    [-0.2, 0.292],
    [0.1, 0.292],
    [0.3, 0.305],
    [0.42, 0.318],
    [0.5, 0.3],
    [0.7, 0.225],
    [0.88, 0.14],
    [0.96, 0.1],
    [1, 0.0],
  ]);
  const back: Painter = (g, w, h) => {
    const c = g.createLinearGradient(0, 0, 0, h);
    c.addColorStop(0, "#7dba3a");
    c.addColorStop(0.45, "#63a332");
    c.addColorStop(1, "#54922c");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    // The see-through brown wing tips.
    g.fillStyle = "#7b5836";
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.67);
    g.quadraticCurveTo(w * 0.76, h * 0.78, w * 0.7, h);
    g.lineTo(w * 0.3, h);
    g.quadraticCurveTo(w * 0.24, h * 0.78, w * 0.5, h * 0.67);
    g.fill();
    g.strokeStyle = "rgba(240,214,170,0.45)";
    g.lineWidth = 2;
    for (let i = -3; i <= 3; i += 1) {
      g.beginPath();
      g.moveTo(w * (0.5 + i * 0.022), h * 0.72);
      g.lineTo(w * (0.5 + i * 0.05), h);
      g.stroke();
    }
    // Hundreds of tiny dark dots.
    const rand = rng(23);
    for (let i = 0; i < 1500; i += 1) {
      const y = rand();
      if (y > 0.7) continue;
      g.fillStyle = "rgba(24,70,14,0.42)";
      oval(g, rand() * w, y * h, 1.7, 1.7);
    }
    // Seams: across the shoulders, and around the big triangle.
    g.strokeStyle = "rgba(26,74,14,0.95)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, h * 0.285);
    g.quadraticCurveTo(w * 0.5, h * 0.33, w, h * 0.285);
    g.moveTo(w * 0.24, h * 0.305);
    g.quadraticCurveTo(w * 0.4, h * 0.5, w * 0.455, h * 0.66);
    g.quadraticCurveTo(w * 0.5, h * 0.705, w * 0.545, h * 0.66);
    g.quadraticCurveTo(w * 0.6, h * 0.5, w * 0.76, h * 0.305);
    g.stroke();
    g.strokeStyle = "rgba(206,240,130,0.8)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * 0.265, h * 0.32);
    g.quadraticCurveTo(w * 0.415, h * 0.5, w * 0.468, h * 0.655);
    g.moveTo(w * 0.735, h * 0.32);
    g.quadraticCurveTo(w * 0.585, h * 0.5, w * 0.532, h * 0.655);
    g.moveTo(w * 0.04, h * 0.297);
    g.quadraticCurveTo(w * 0.5, h * 0.342, w * 0.96, h * 0.297);
    g.stroke();
  };
  const green = shell("#ffffff", {
    roughness: 0.42,
    clearcoat: 0.55,
    clearcoatRoughness: 0.3,
    map: paint(512, back, 1024),
  });
  const plain = shell("#68a936", { roughness: 0.45, clearcoat: 0.5 });
  const under = shell("#b6d96a", { roughness: 0.5, clearcoat: 0.3 });
  const legMat = shell("#7fbf3c", { roughness: 0.5, clearcoat: 0.35 });
  const top = plate(0.45, 0.115, outline, green);
  top.position.set(0, 0.19, -0.05);
  // A pale rim shows all round, like piping on a cushion.
  const rim = plate(0.462, 0.05, (z) => outline(z) * 1.035, under);
  rim.position.set(0, 0.178, -0.05);
  const triangle = plate(
    0.165,
    0.03,
    through([
      [-1, 0],
      [-0.9, 0.028],
      [0.6, 0.128],
      [0.95, 0.15],
      [1, 0],
    ]),
    shell("#ffffff", {
      roughness: 0.42,
      clearcoat: 0.55,
      map: paint(256, (g, w, h) => {
        g.fillStyle = "#71b037";
        g.fillRect(0, 0, w, h);
        const rand = rng(29);
        g.fillStyle = "rgba(24,70,14,0.4)";
        for (let i = 0; i < 240; i += 1)
          oval(g, rand() * w, rand() * h, 2.2, 2.2);
      }),
    })
  );
  triangle.position.set(0, 0.286, 0.0);
  triangle.rotation.x = 0.06;
  const feelers = [1, -1].map((s) => {
    const feeler = new THREE.Group();
    feeler.position.set(0.06 * s, 0.2, 0.5);
    feeler.add(
      limb(
        [V(0, 0, 0), V(0.07 * s, 0.04, 0.06), V(0.13 * s, 0.06, 0.13)],
        [0.011, 0.01, 0.009],
        legMat
      ),
      limb(
        [
          V(0.13 * s, 0.06, 0.13),
          V(0.18 * s, 0.05, 0.21),
          V(0.21 * s, 0.02, 0.29),
        ],
        [0.012, 0.0135, 0.008],
        shell("#a8503a", { roughness: 0.5 })
      )
    );
    return feeler;
  });
  return assemble({
    body: [
      rim,
      top,
      triangle,
      ball([0.22, 0.075, 0.36], [0, 0.155, -0.04], under),
      painted([0.082, 0.05, 0.085], [0, 0.195, 0.44], plain, -0.1),
      eyes([0.03, 0.032, 0.03], [0.083, 0.21, 0.43]),
      both((s) => ball(0.009, [0.034 * s, 0.24, 0.4], shell("#c4452a"), true)),
      // The straw, folded back under its chin.
      limb(
        [
          V(0, 0.17, 0.52),
          V(0, 0.125, 0.47),
          V(0, 0.085, 0.3),
          V(0, 0.08, 0.14),
        ],
        [0.017, 0.014, 0.01, 0.005],
        shell("#8a6a2c")
      ),
      ...feelers,
    ],
    legs: walkingLegs(
      {
        y: 0.14,
        x: 0.13,
        z: [0.24, 0.06, -0.1],
        knee: [0.17, 0.045],
        foot: 0.33,
        lean: [0.18, 0.0, -0.22],
        thick: 0.02,
      },
      legMat
    ),
    anchors: {
      shield: [0.02, 0.36, 0.05],
      wing: [0.02, 0.3, -0.4],
      straw: [0.05, 0.14, 0.55],
    },
    tick: (t, motion) => {
      feelers.forEach((feeler, i) => {
        feeler.rotation.y =
          Math.sin(t * (2 + motion.walk * 2) + i * 2.3) * 0.22;
        feeler.rotation.x = Math.sin(t * 2.7 + i) * 0.14;
      });
    },
  });
}

// ------------------------------------------------------------ the thorn bug

export function thornbug(): BugModel {
  // The thorn is drawn level by level, from the wide base to the point.
  const LEVELS = 40;
  const AROUND = 36;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  for (let i = 0; i <= LEVELS; i += 1) {
    const s = i / LEVELS;
    const thin = (1 - s) ** 1.75;
    const front = mix(0.0, 0.35, thin) + 0.03 * (1 - s) * s - 0.24 * s ** 2.4;
    const back =
      mix(0.0, -0.6, (1 - s) ** 2.6) - 0.03 * (1 - s) * s - 0.24 * s ** 2.4;
    const wide = 0.04 * (1 - s) + 0.215 * (1 - s) ** 2.1;
    for (let j = 0; j <= AROUND; j += 1) {
      const a = (j / AROUND) * Math.PI * 2;
      const c = Math.cos(a);
      // Rounder in front, drawn out to a point behind.
      const z = (front + back) / 2 + (c * (front - back)) / 2;
      const tail = c < 0 ? 1 - 0.55 * c * c * (1 - s) : 1;
      const x = Math.sin(a) * wide * tail;
      const droop = c < 0 ? c * c * 0.05 * (1 - s) ** 3 : 0;
      position.push(x, 0.17 + s * 0.78 + droop * -1, z);
      uv.push(j / AROUND, s);
      if (i < LEVELS && j < AROUND) {
        const k = i * (AROUND + 1) + j;
        const up = k + AROUND + 1;
        index.push(k, k + 1, up, k + 1, up + 1, up);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(position, 3)
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  // The seam runs down the front: its two sides must shine alike.
  const normal = geometry.attributes.normal;
  for (let i = 0; i <= LEVELS; i += 1)
    for (const k of [0, AROUND]) {
      const n = i * (AROUND + 1) + k;
      normal.setXYZ(n, 0, normal.getY(n), normal.getZ(n));
    }
  const thorn = new THREE.Mesh(
    geometry,
    shell("#ffffff", {
      roughness: 0.4,
      clearcoat: 0.6,
      side: THREE.DoubleSide,
      map: paint(512, (g, w, h) => {
        const c = g.createLinearGradient(0, 0, 0, h);
        c.addColorStop(0, "#c2532c");
        c.addColorStop(0.16, "#b5b53a");
        c.addColorStop(0.5, "#8cc63e");
        c.addColorStop(1, "#74b832");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        // Red-brown lines running from the shoulders up to the point.
        g.strokeStyle = "#c04a26";
        g.lineCap = "round";
        for (const x of [0.07, 0.17, 0.28, 0.39, 0.61, 0.72, 0.83, 0.93]) {
          g.lineWidth = w * 0.014;
          g.beginPath();
          g.moveTo(w * x, h);
          g.lineTo(w * x, 0);
          g.stroke();
        }
        g.lineWidth = w * 0.02;
        g.beginPath();
        g.moveTo(w * 0.5, h);
        g.lineTo(w * 0.5, 0);
        g.moveTo(0, h);
        g.lineTo(0, 0);
        g.moveTo(w, h);
        g.lineTo(w, 0);
        g.stroke();
        const rand = rng(41);
        g.fillStyle = "rgba(240,250,170,0.4)";
        for (let i = 0; i < 260; i += 1)
          oval(g, rand() * w, h * (0.2 + rand() * 0.8), 1.8, 1.8);
      }),
    })
  );
  thorn.castShadow = true;
  thorn.receiveShadow = true;
  const green = shell("#a6cf55", { roughness: 0.5, clearcoat: 0.4 });
  const wings = wingPair({
    hinge: [0.13, 0.2, 0.06],
    outline: (s) => {
      s.moveTo(0, 0.04);
      s.bezierCurveTo(0.2, 0.09, 0.5, 0.08, 0.68, -0.03);
      s.bezierCurveTo(0.66, -0.13, 0.3, -0.16, 0, -0.06);
    },
    painter: veined("rgba(240,236,214,0.5)", "rgba(130,90,40,0.85)"),
    material: { roughness: 0.1, iridescence: 0.6 },
    rest: -0.1,
    fold: 1.42,
    roll: 0.95,
    mid: 0.3,
    flap: 0.7,
    speed: 16,
    textureSize: 256,
  });
  const hat = new THREE.Group();
  hat.add(
    thorn,
    // The shoulders' two small points.
    both((s) =>
      curl(
        [
          V(0.15 * s, 0.25, 0.14),
          V(0.23 * s, 0.29, 0.13),
          V(0.275 * s, 0.33, 0.1),
        ],
        0.04,
        0.005,
        shell("#c0632c", { roughness: 0.4 })
      )
    )
  );
  return assemble({
    body: [
      hat,
      ball([0.13, 0.085, 0.3], [0, 0.15, -0.1], green),
      // A wide little face, looking out from under the hat.
      painted([0.125, 0.085, 0.06], [0, 0.15, 0.3], green),
      eyes(
        [0.044, 0.046, 0.042],
        [0.122, 0.175, 0.315],
        new THREE.MeshPhysicalMaterial({ ...EYE_BLACK, color: "#a82a1c" })
      ),
      both((s) =>
        ball(0.01, [0.034 * s, 0.185, 0.353], shell("#c0502c"), true)
      ),
      ball([0.045, 0.05, 0.03], [0, 0.095, 0.335], shell("#c8dd78"), true),
      both((s) =>
        limb(
          [V(0.055 * s, 0.135, 0.35), V(0.075 * s, 0.12, 0.41)],
          [0.007, 0.002],
          matte("#8a5a2c")
        )
      ),
    ],
    wings,
    legs: legPairs(
      [0.2, 0.08, -0.05].map((z, i) => ({
        hip: V(0.08, 0.12, z),
        joints: [
          V(0.11, 0.02, [0.07, 0.01, -0.07][i]),
          V(0.15, -0.09, [0.1, 0.01, -0.14][i]),
          V(0.19, -0.11, [0.14, 0.02, -0.18][i]),
        ],
        radii: [0.026, 0.028, 0.018, 0.007],
      })),
      shell("#c88a3c", { roughness: 0.5, clearcoat: 0.3 })
    ),
    anchors: {
      thorn: [0.02, 0.8, -0.13],
      eye: [0.15, 0.2, 0.36],
      wing: [0.14, 0.14, -0.38],
    },
    tick: (t, motion) => {
      // Now and then it shivers, which its family feels through the twig.
      const call = smooth(0.75, 0.95, Math.sin(t * 0.9)) + motion.shy;
      hat.rotation.z = Math.sin(t * 34) * 0.012 * Math.min(1, call);
      hat.rotation.x = Math.sin(t * 1.2) * 0.012 - motion.walk * 0.03;
    },
  });
}

// --------------------------------------------------------- the acorn weevil

/** The soft wings folded away under a beetle's covers. */
function softWings(y: number, z: number, scale: number) {
  return wingPair({
    hinge: [0.06, y, z],
    outline: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(
        0.3 * scale,
        0.16 * scale,
        0.75 * scale,
        0.14 * scale,
        0.85 * scale,
        -0.02
      );
      s.bezierCurveTo(
        0.86 * scale,
        -0.24 * scale,
        0.4 * scale,
        -0.34 * scale,
        0,
        -0.14 * scale
      );
    },
    painter: veined("rgba(230,205,160,0.5)", "rgba(90,60,30,0.7)"),
    material: { roughness: 0.3 },
    rest: 0.02,
    fold: 1.45,
    mid: 0.3,
    flap: 0.6,
    speed: 14,
    textureSize: 256,
  });
}

export function acornweevil(): BugModel {
  const mottled =
    (seed: number): Painter =>
    (g, w, h) => {
      g.fillStyle = "#9c6430";
      g.fillRect(0, 0, w, h);
      // Tiny scales lying backwards, dark, tan and cream in patches.
      const rand = rng(seed);
      for (let i = 0; i < 5200; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const patch =
          Math.sin((x / w) * 11 + Math.sin((y / h) * 9) * 1.6) *
          Math.sin((y / h) * 10 + Math.sin((x / w) * 8) * 1.4);
        g.fillStyle =
          patch > 0.28
            ? "rgba(232,200,142,0.7)"
            : patch < -0.4
              ? "rgba(84,46,20,0.6)"
              : "rgba(190,132,72,0.7)";
        g.fillRect(x, y, 2.4, 5 + rand() * 3);
      }
    };
  const covers: Painter = (g, w, h) => {
    mottled(8)(g, w, h);
    g.strokeStyle = "rgba(60,28,10,0.55)";
    g.lineWidth = 3;
    for (const k of [0.08, 0.17, 0.26, 0.35, 0.43])
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(w * (0.5 + s * k * 0.95), 0);
        g.quadraticCurveTo(
          w * (0.5 + s * k * 1.2),
          h * 0.5,
          w * (0.5 + s * k * 0.5),
          h
        );
        g.stroke();
      }
  };
  const coat = matte("#ffffff", {
    roughness: 0.7,
    map: paint(256, mottled(3)),
  });
  const chestnut = shell("#7c3a17", { roughness: 0.28 });
  const legMat = shell("#a5622e", { roughness: 0.5, clearcoat: 0.3 });
  const wings = softWings(0.37, 0.0, 0.8);
  const head = new THREE.Group();
  head.position.set(0, 0.315, 0.27);
  const bends = [
    V(0, 0.0, 0.08),
    V(0, 0.035, 0.24),
    V(0, 0.015, 0.4),
    V(0, -0.07, 0.55),
    V(0, -0.19, 0.65),
  ];
  const feelers = [1, -1].map((s) => {
    const feeler = new THREE.Group();
    // They grow halfway along the snout.
    feeler.position.set(0.015 * s, 0.026, 0.33);
    feeler.add(
      limb(
        [
          V(0, 0, 0),
          V(0.15 * s, 0.09, -0.05),
          V(0.2 * s, 0.075, 0.04),
          V(0.235 * s, 0.045, 0.11),
        ],
        [0.008, 0.01, 0.008, 0.008],
        chestnut
      ),
      ball([0.018, 0.018, 0.036], [0.248 * s, 0.032, 0.14], chestnut, true)
    );
    head.add(feeler);
    return feeler;
  });
  head.add(
    painted([0.082, 0.08, 0.09], [0, 0, 0.03], coat),
    curl(bends, 0.034, 0.015, chestnut, 32),
    ball([0.02, 0.02, 0.024], [0, -0.195, 0.655], chestnut, true),
    // The tiny jaws, right at the tip.
    both((s) =>
      limb(
        [
          V(0.01 * s, -0.205, 0.665),
          V(0.018 * s, -0.222, 0.678),
          V(0.004 * s, -0.235, 0.684),
        ],
        [0.007, 0.006, 0.002],
        shell("#2c1208")
      )
    ),
    eyes([0.036, 0.042, 0.042], [0.068, 0.026, 0.075])
  );
  return assemble({
    body: [
      ball([0.2, 0.14, 0.3], [0, 0.255, -0.18], coat),
      painted([0.155, 0.135, 0.125], [0, 0.3, 0.15], coat, -0.16),
      head,
    ],
    covers: wingCovers(
      [0.235, 0.21, 0.31],
      [0, 0.25, -0.19],
      matte("#ffffff", { roughness: 0.6, map: paint(512, covers) }),
      0.2
    ),
    wings,
    legs: legPairs(
      [0.16, 0.0, -0.16].map((z, i) => ({
        hip: V(0.12, 0.2, z),
        joints: [
          V(0.1, 0.05, [0.06, 0.0, -0.05][i]),
          V(0.19, 0.03, [0.14, 0.0, -0.11][i]),
          V(0.28, -0.155, [0.2, 0.0, -0.18][i]),
          V(0.35, -0.188, [0.25, 0.01, -0.24][i]),
        ],
        radii: [0.022, 0.046, 0.026, 0.016, 0.012],
      })),
      legMat
    ),
    anchors: {
      snout: [0.02, 0.34, 0.76],
      antenna: [0.2, 0.44, 0.6],
      coat: [0.1, 0.47, -0.22],
    },
    tick: (t, motion) => {
      for (const wing of wings) wing.pivot.visible = motion.fly > 0.05;
      head.rotation.x = Math.sin(t * 1.1) * 0.07 + motion.shy * 0.2;
      head.rotation.y = Math.sin(t * 0.7) * 0.18;
      feelers.forEach((feeler, i) => {
        feeler.rotation.x = Math.sin(t * 2.9 + i * 2.2) * 0.2;
      });
    },
  });
}

// ------------------------------------------------------------- the mosquito

export function mosquito(): BugModel {
  const brown = shell("#ffffff", {
    roughness: 0.5,
    clearcoat: 0.4,
    map: paint(128, (g, w, h) => {
      speckle("#7a5638", "rgba(232,200,150,0.4)", 260, 6)(g, w, h);
      g.fillStyle = "rgba(246,230,196,0.9)";
      g.fillRect(w * 0.47, 0, w * 0.06, h);
      g.fillRect(w * 0.24, h * 0.1, w * 0.045, h * 0.8);
      g.fillRect(w * 0.715, h * 0.1, w * 0.045, h * 0.8);
    }),
  });
  const banded = shell("#ffffff", {
    roughness: 0.45,
    clearcoat: 0.4,
    map: paint(
      64,
      (g, w, h) => {
        g.fillStyle = "#6a4a34";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#f6e8c8";
        for (let i = 0; i < 8; i += 1) g.fillRect(0, (h * i) / 8, w, h * 0.036);
      },
      512
    ),
  });
  const legMat = shell("#ffffff", {
    roughness: 0.5,
    clearcoat: 0.3,
    // Each joint has a pale band, like stripy socks.
    map: paint(32, (g, w, h) => {
      g.fillStyle = "#5a4234";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#f8edd4";
      g.fillRect(0, 0, w, h * 0.12);
      g.fillRect(0, h * 0.9, w, h * 0.1);
    }),
  });
  const fluff = matte("#c9a884", { roughness: 0.9 });
  const HIGH = 0.44;
  const belly = skin({
    material: banded,
    rings: 48,
    sides: 14,
    path: (u, out) => out.set(0, -0.02 - u * 0.02 - u * u * 0.09, -u * 0.52),
    girth: (u) => {
      const r =
        (0.044 + 0.012 * Math.sin(u * Math.PI)) * roundEnds(u, 0.06, 0.08);
      return [r, r];
    },
  });
  const tail = new THREE.Group();
  tail.position.set(0, HIGH + 0.03, -0.06);
  tail.add(belly.mesh);
  const head = new THREE.Group();
  head.position.set(0, HIGH + 0.005, 0.185);
  const plumes = [1, -1].map((s) => {
    const plume = new THREE.Group();
    plume.position.set(0.026 * s, 0.035, 0.04);
    const parts = new THREE.Group();
    const stem = [V(0, 0, 0), V(0.05 * s, 0.075, 0.1), V(0.1 * s, 0.09, 0.25)];
    parts.add(
      ball([0.022, 0.022, 0.02], [0, 0, 0], fluff, true),
      curl(stem, 0.007, 0.0025, fluff, 10)
    );
    // Feathers: rings of long soft hairs all along the stem.
    const path = new THREE.CatmullRomCurve3(
      stem.map((p) => new THREE.Vector3(...p))
    );
    const hair = new THREE.ConeGeometry(0.0028, 1, 3, 1, true);
    hair.translate(0, 0.5, 0);
    const up = new THREE.Vector3(0, 1, 0);
    for (let ring = 0; ring < 11; ring += 1) {
      const u = 0.12 + ring * 0.078;
      const at = path.getPointAt(u);
      const along = path.getTangentAt(u);
      const long =
        0.085 * Math.sin(Math.min(1, u * 0.85 + 0.28) * Math.PI * 0.86);
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2 + ring * 0.4;
        const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0)
          .addScaledVector(along, 0.55)
          .normalize();
        const one = new THREE.Mesh(hair, fluff);
        one.position.copy(at);
        one.quaternion.setFromUnitVectors(up, dir);
        one.scale.set(1, long, 1);
        parts.add(one);
      }
    }
    plume.add(fuse(parts));
    hair.dispose();
    head.add(plume);
    return plume;
  });
  head.add(
    ball([0.062, 0.062, 0.06], [0, 0, 0.012], brown),
    eyes(
      [0.052, 0.06, 0.055],
      [0.043, 0.008, 0.028],
      new THREE.MeshPhysicalMaterial({
        ...EYE_BLACK,
        color: "#1f6a58",
        iridescence: 1,
        iridescenceIOR: 1.6,
      })
    ),
    // The straw, and a fluffy feeler each side of it.
    limb(
      [V(0, -0.03, 0.05), V(0, -0.08, 0.19), V(0, -0.13, 0.34)],
      [0.0115, 0.0095, 0.0065],
      shell("#4a3428")
    ),
    both((s) =>
      limb(
        [
          V(0.018 * s, -0.022, 0.06),
          V(0.045 * s, -0.045, 0.18),
          V(0.075 * s, -0.045, 0.27),
        ],
        [0.0075, 0.0075, 0.013],
        fluff
      )
    )
  );
  const wings = wingPair({
    hinge: [0.045, HIGH + 0.085, 0.05],
    outline: (s) => {
      s.moveTo(0, 0.012);
      s.bezierCurveTo(0.2, 0.06, 0.46, 0.065, 0.6, 0.0);
      s.bezierCurveTo(0.6, -0.075, 0.4, -0.125, 0.2, -0.095);
      s.bezierCurveTo(0.1, -0.075, 0.03, -0.03, 0, -0.014);
    },
    painter: veined("rgba(238,244,250,0.4)", "rgba(110,84,60,0.85)"),
    material: { roughness: 0.06, iridescence: 1 },
    rest: 0.1,
    fold: 1.18,
    roll: 0.08,
    mid: 0.25,
    flap: 0.85,
    speed: 19,
    textureSize: 256,
  });
  return assemble({
    body: [
      painted([0.082, 0.098, 0.115], [0, HIGH + 0.045, 0.06], brown),
      fuzz(
        [0.08, 0.096, 0.11],
        [0, HIGH + 0.045, 0.06],
        130,
        0.035,
        () => "#d8b684",
        14,
        0.0025
      ),
      tail,
      head,
      both((s) =>
        limb(
          [V(0.06 * s, HIGH + 0.05, -0.03), V(0.1 * s, HIGH + 0.05, -0.06)],
          [0.004, 0.011],
          matte("#f0e0b8")
        )
      ),
    ],
    wings,
    legs: legPairs(
      [
        {
          hip: V(0.045, HIGH - 0.03, 0.12),
          joints: [
            V(0.17, 0.11, 0.1),
            V(0.28, -0.2, 0.2),
            V(0.34, -HIGH + 0.036, 0.29),
            V(0.38, -HIGH + 0.036, 0.35),
          ],
          radii: [0.013, 0.0125, 0.009, 0.007, 0.004],
        },
        {
          hip: V(0.05, HIGH - 0.035, 0.05),
          joints: [
            V(0.21, 0.13, -0.01),
            V(0.34, -0.2, -0.03),
            V(0.42, -HIGH + 0.041, -0.04),
            V(0.48, -HIGH + 0.041, -0.03),
          ],
          radii: [0.013, 0.0125, 0.009, 0.007, 0.004],
        },
        {
          hip: V(0.045, HIGH - 0.03, -0.01),
          joints: [
            V(0.17, 0.15, -0.14),
            V(0.27, -0.14, -0.32),
            V(0.32, -HIGH + 0.036, -0.44),
            V(0.35, -HIGH + 0.04, -0.54),
          ],
          radii: [0.013, 0.0125, 0.009, 0.007, 0.004],
        },
      ],
      legMat
    ),
    anchors: {
      antenna: [0.12, HIGH + 0.14, 0.38],
      wing: [0.2, HIGH + 0.13, -0.28],
      straw: [0, HIGH - 0.09, 0.45],
    },
    tick: (t, motion) => {
      plumes.forEach((plume, i) => {
        plume.rotation.y = Math.sin(t * 2.3 + i * 2.6) * 0.16;
        plume.rotation.x = Math.sin(t * 1.7 + i) * 0.1;
      });
      head.rotation.y = Math.sin(t * 0.8) * 0.2 * (1 - motion.fly);
      tail.rotation.x = Math.sin(t * 1.9) * 0.03 - motion.fly * 0.2;
    },
  });
}
