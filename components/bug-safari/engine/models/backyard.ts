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
  type BugModel,
  type Leg,
  type Painter,
  type Vec,
} from "../kit";
import { ladybug } from "./beetles";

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

export function housefly(): BugModel {
  return ladybug();
}
export function molecricket(): BugModel {
  return ladybug();
}
export function inchworm(): BugModel {
  return ladybug();
}
export function shieldbug(): BugModel {
  return ladybug();
}
export function thornbug(): BugModel {
  return ladybug();
}
export function acornweevil(): BugModel {
  return ladybug();
}
export function mosquito(): BugModel {
  return ladybug();
}
