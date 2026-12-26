/**
 * The desert's own (a scorpion that glows, a beetle that drinks fog, an ant
 * full of honey), and the little swimmers and the hopper met by a trick.
 */
import * as THREE from "three";
import {
  assemble,
  ball,
  both,
  curl,
  eyes,
  fuse,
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
} from "../kit";
import { speckle } from "./walkers";

const V = (x: number, y: number, z: number): Vec => [x, y, z];

const UP = new THREE.Vector3(0, 1, 0);

/** Hairs standing where `place` says, as one thing to draw. */
function hairs(
  count: number,
  thick: number,
  place: (
    i: number,
    rand: () => number,
    root: THREE.Vector3,
    way: THREE.Vector3
  ) => { length: number; color: string },
  seed: number
): THREE.InstancedMesh {
  const hair = new THREE.ConeGeometry(thick, 1, 3, 1, true);
  hair.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(
    hair,
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    count
  );
  const rand = rng(seed);
  const root = new THREE.Vector3();
  const way = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const tint = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const { length, color } = place(i, rand, root, way);
    turn.setFromUnitVectors(UP, way.normalize());
    matrix.compose(root, turn, new THREE.Vector3(1, length, 1));
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, tint.set(color).offsetHSL(0, 0, (rand() - 0.5) * 0.1));
  }
  return mesh;
}

/** A furry coat for a jointed leg: `u` runs from its hip (0) to its tip. */
function furryLeg(
  points: readonly Vec[],
  radii: readonly number[],
  count: number,
  length: number,
  color: (u: number) => string,
  seed: number,
  thick = 0.004
): THREE.InstancedMesh {
  const at = points.map((p) => new THREE.Vector3(...p));
  const spans = at.slice(1).map((p, i) => p.distanceTo(at[i]));
  const whole = spans.reduce((sum, span) => sum + span, 0);
  const along = new THREE.Vector3();
  const across = new THREE.Vector3();
  return hairs(
    count,
    thick,
    (i, rand, root, way) => {
      const u = (i + 0.5) / count;
      let far = u * whole;
      let part = 0;
      while (part < spans.length - 1 && far > spans[part]) {
        far -= spans[part];
        part += 1;
      }
      const k = far / spans[part];
      along.copy(at[part + 1]).sub(at[part]);
      along.normalize();
      const a = i * 2.399963;
      across.set(Math.cos(a), Math.sin(a * 1.7), Math.sin(a));
      across.addScaledVector(along, -across.dot(along)).normalize();
      const r = radii[part] + (radii[part + 1] - radii[part]) * k;
      root
        .copy(at[part])
        .lerp(at[part + 1], k)
        .addScaledVector(across, r * 0.8);
      way
        .copy(across)
        .addScaledVector(along, 0.55)
        .add(
          root
            .clone()
            .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
            .multiplyScalar(0.5)
        );
      return { length: length * (0.6 + rand() * 0.7), color: color(u) };
    },
    seed
  );
}

/** A soft lumpy body: `shape` moves each point of a ball to where it goes. */
function plush(
  shape: (x: number, y: number, z: number) => Vec,
  material: THREE.Material,
  count: number,
  length: number,
  color: (x: number, y: number, z: number) => string,
  seed: number,
  thick = 0.006
): THREE.Object3D[] {
  const geometry = new THREE.SphereGeometry(1, 40, 28);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1)
    pos.setXYZ(i, ...shape(pos.getX(i), pos.getY(i), pos.getZ(i)));
  geometry.computeVertexNormals();
  const skin = new THREE.Mesh(geometry, material);
  skin.castShadow = true;
  skin.receiveShadow = true;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const coat = hairs(
    count,
    thick,
    (i, rand, root, way) => {
      const n = new THREE.Vector3();
      const y = 1 - 2 * ((i + 0.5) / count);
      const ring = Math.sqrt(1 - y * y);
      n.set(Math.cos(i * 2.399963) * ring, y, Math.sin(i * 2.399963) * ring);
      root.set(...shape(n.x, n.y, n.z));
      // Straight out from the skin, found from two points close by.
      const side = Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP;
      const t1 = a.crossVectors(side, n).normalize().multiplyScalar(0.02);
      const t2 = b.crossVectors(n, t1).normalize().multiplyScalar(0.02);
      const p1 = n.clone().add(t1).normalize();
      const p2 = n.clone().add(t2).normalize();
      way.crossVectors(
        new THREE.Vector3(...shape(p1.x, p1.y, p1.z)).sub(root),
        new THREE.Vector3(...shape(p2.x, p2.y, p2.z)).sub(root)
      );
      way
        .normalize()
        .add(
          p1.set(rand() - 0.5, rand() - 0.5, rand() - 0.9).multiplyScalar(0.4)
        );
      return {
        length: length * (0.65 + rand() * 0.6),
        color: color(n.x, n.y, n.z),
      };
    },
    seed
  );
  return [skin, coat];
}

/** Hips and joints for legs that share one height: [z, reach, ahead]. */
function legsAt(
  y: number,
  x: number,
  thick: number,
  lift: number,
  rows: readonly (readonly [number, number, number])[]
): LegSpec[] {
  return rows.map(([z, reach, ahead]) => ({
    hip: V(x, y, z),
    joints: [
      V(reach * 0.42, lift, ahead * 0.38),
      V(reach * 0.8, -y * 0.55, ahead * 0.78),
      V(reach, -y + thick * 0.4, ahead),
    ],
    radii: [thick, thick * 1.02, thick * 0.65, thick * 0.38],
  }));
}

// --------------------------------------------------------------- scorpion

/**
 * One scorpion, two skins: sandy by day, and the blue-green it really turns
 * under an ultraviolet light.
 */
function scorpionIn(isGlowing: boolean): BugModel {
  const coat = (
    base: string,
    glow: string,
    painter?: Painter
  ): THREE.MeshPhysicalMaterial => {
    const map = painter && paint(256, painter);
    if (!isGlowing)
      return shell(map ? "#ffffff" : base, {
        ...(map && { map }),
        roughness: 0.45,
        clearcoat: 0.7,
      });
    return shell(glow, {
      ...(map && { map, emissiveMap: map }),
      emissive: glow,
      emissiveIntensity: 0.75,
      roughness: 0.35,
      clearcoat: 0.8,
    });
  };
  // Darker down the middle of each plate, and round its edge.
  const banded =
    (light: string, dark: string): Painter =>
    (g, w, h) => {
      const c = g.createLinearGradient(0, 0, 0, h);
      c.addColorStop(0, isGlowing ? "#9ab8b0" : dark);
      c.addColorStop(0.55, isGlowing ? "#ffffff" : dark);
      c.addColorStop(1, isGlowing ? "#5c7c80" : light);
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
      const edge = g.createLinearGradient(0, 0, w, 0);
      const side = isGlowing ? "rgba(20,70,90,0.75)" : light;
      edge.addColorStop(0, side);
      edge.addColorStop(
        0.24,
        isGlowing ? "rgba(20,70,90,0)" : "rgba(231,178,92,0)"
      );
      edge.addColorStop(
        0.76,
        isGlowing ? "rgba(20,70,90,0)" : "rgba(231,178,92,0)"
      );
      edge.addColorStop(1, side);
      g.fillStyle = edge;
      g.fillRect(0, 0, w, h);
    };
  const back = coat("#8a5a2c", "#35f0cf", banded("#e7b25c", "#7d5228"));
  const sand = coat("#e6ae58", "#2fe0dc");
  const pale = coat("#f0c67c", "#25c3e8");
  const tip = coat("#5a2f1a", "#1f86c8");

  const plates: THREE.Object3D[] = [];
  for (let i = 0; i < 7; i += 1) {
    const u = i / 6;
    const wide = 0.135 + 0.045 * Math.sin(Math.PI * (0.2 + u * 0.62));
    const plate = painted(
      [wide, 0.075, 0.058],
      [0, 0.185, 0.16 - i * 0.068],
      back
    );
    plate.rotation.x = -0.12;
    plates.push(plate);
  }
  const front = painted([0.155, 0.08, 0.15], [0, 0.185, 0.29], back, -0.12);
  const belly = ball([0.13, 0.055, 0.32], [0, 0.145, 0.04], pale);

  // The tail: beads in a chain, curling up and over the back.
  const tail = new THREE.Group();
  tail.position.set(0, 0.19, -0.29);
  const beads: THREE.Group[] = [];
  let parent: THREE.Object3D = tail;
  const bends = [0.42, 0.58, 0.62, 0.64, 0.6, 0.62];
  for (let i = 0; i < 6; i += 1) {
    const bead = new THREE.Group();
    if (i > 0) bead.position.z = -0.125;
    parent.add(bead);
    if (i < 5) {
      const r = 0.062 - i * 0.002;
      bead.add(ball([r, r, 0.076], [0, 0, -0.06], i === 4 ? pale : sand));
      bead.add(
        both((s) =>
          limb(
            [V(0.03 * s, r * 0.88, -0.015), V(0.034 * s, r * 0.9, -0.11)],
            [0.011, 0.013],
            sand
          )
        )
      );
    } else {
      bead.add(
        ball([0.056, 0.06, 0.075], [0, -0.004, -0.058], sand),
        curl(
          [V(0, 0.0, -0.11), V(0, 0.022, -0.17), V(0, 0.075, -0.2)],
          0.026,
          0.003,
          tip
        )
      );
    }
    beads.push(bead);
    parent = bead;
  }

  // Two big friendly pincers, held out in front.
  const arms = ([1, -1] as const).map((s) => {
    const arm = new THREE.Group();
    arm.position.set(0.11 * s, 0.17, 0.37);
    const parts = new THREE.Group();
    const hand = new THREE.Group();
    hand.position.set(0.17 * s, 0.03, 0.27);
    hand.rotation.y = -0.42 * s;
    hand.add(
      ball([0.075, 0.062, 0.11], [0, 0, 0.05], sand),
      curl(
        [V(0.045 * s, 0, 0.12), V(0.062 * s, 0.005, 0.2), V(0.012 * s, 0, 0.3)],
        0.034,
        0.007,
        tip
      ),
      curl(
        [
          V(-0.03 * s, 0, 0.13),
          V(-0.045 * s, 0.005, 0.2),
          V(-0.002 * s, 0, 0.29),
        ],
        0.026,
        0.007,
        tip
      )
    );
    parts.add(
      limb(
        [
          V(0, 0, 0),
          V(0.13 * s, 0.03, 0.05),
          V(0.2 * s, 0.045, 0.17),
          V(0.17 * s, 0.03, 0.27),
        ],
        [0.03, 0.036, 0.045, 0.03],
        sand
      ),
      hand
    );
    arm.add(fuse(parts));
    return arm;
  });

  const legs = legPairs(
    legsAt(0.17, 0.115, 0.026, 0.075, [
      [0.32, 0.27, 0.2],
      [0.24, 0.34, 0.09],
      [0.16, 0.37, -0.07],
      [0.08, 0.38, -0.25],
    ]),
    pale
  );
  return assemble({
    body: [
      belly,
      ...plates,
      front,
      eyes(0.02, [0.026, 0.262, 0.33]),
      eyes(0.013, [0.1, 0.225, 0.4]),
      both((s) => ball([0.036, 0.034, 0.05], [0.036 * s, 0.17, 0.44], sand)),
      tail,
      ...arms,
    ],
    legs,
    anchors: {
      claw: [0.2, 0.26, 0.76],
      tail: [0, 0.6, -0.2],
      eye: [0.03, 0.31, 0.34],
    },
    tick: (t, motion) => {
      beads.forEach((bead, i) => {
        bead.rotation.x =
          bends[i] + Math.sin(t * 1.4 - i * 0.5) * 0.035 + motion.shy * 0.06;
        bead.rotation.y = Math.sin(t * 0.9 - i * 0.4) * 0.05;
      });
      arms.forEach((arm, i) => {
        const s = i === 0 ? 1 : -1;
        arm.rotation.y = s * (Math.sin(t * 1.1 + i) * 0.07 - motion.shy * 0.35);
        arm.rotation.x = -0.05 - Math.max(0, Math.sin(t * 0.8 + i * 2)) * 0.14;
      });
    },
  });
}

export function scorpion(): BugModel {
  return scorpionIn(false);
}

/** The same scorpion with an ultraviolet light on it. */
export function scorpionGlow(): BugModel {
  return scorpionIn(true);
}

// -------------------------------------------------------------- tarantula

export function tarantula(): BugModel {
  const skin = matte("#8a5534", { roughness: 1 });
  const legSkin = matte("#b8834e", { roughness: 1 });
  const legs = legPairs(
    [
      { a: 1.12, r: 0.5, z: 0.24 },
      { a: 0.42, r: 0.44, z: 0.17 },
      { a: -0.34, r: 0.43, z: 0.1 },
      { a: -1.02, r: 0.52, z: 0.03 },
    ].map(({ a, r, z }) => {
      const c = Math.cos(a) * r;
      const s = Math.sin(a) * r;
      return {
        hip: V(0.11, 0.17, z),
        joints: [
          V(c * 0.45, 0.13, s * 0.45),
          V(c * 0.8, -0.02, s * 0.8),
          V(c, -0.145, s),
        ],
        radii: [0.05, 0.052, 0.043, 0.034],
      };
    }),
    legSkin
  );
  const specs: Vec[][] = legs.map((_, i) => {
    const { a, r } = [
      { a: 1.12, r: 0.5 },
      { a: 0.42, r: 0.44 },
      { a: -0.34, r: 0.43 },
      { a: -1.02, r: 0.52 },
    ][Math.floor(i / 2)];
    const side = i % 2 === 0 ? 1 : -1;
    const c = Math.cos(a) * r * side;
    const s = Math.sin(a) * r;
    return [
      V(0, 0, 0),
      V(c * 0.45, 0.13, s * 0.45),
      V(c * 0.8, -0.02, s * 0.8),
      V(c, -0.145, s),
    ];
  });
  legs.forEach((leg, i) => {
    leg.pivot.add(
      furryLeg(
        specs[i],
        [0.05, 0.052, 0.043, 0.034],
        560,
        0.05,
        (u) =>
          u < 0.36
            ? "#94623a"
            : u < 0.5
              ? "#f0c589"
              : u < 0.86
                ? "#c98f56"
                : "#8c5f3c",
        i + 3,
        0.0034
      )
    );
  });
  const palps = both((s) => {
    const path = [
      V(0, 0, 0),
      V(0.035 * s, 0.05, 0.1),
      V(0.015 * s, -0.1, 0.17),
    ];
    const g = new THREE.Group();
    g.position.set(0.07 * s, 0.17, 0.36);
    g.add(
      limb(path, [0.034, 0.036, 0.03], legSkin),
      furryLeg(path, [0.034, 0.036, 0.03], 130, 0.045, () => "#d9a266", 31)
    );
    return g;
  });
  const back = plush(
    (x, y, z) =>
      V(x * 0.215 * (1 - 0.12 * z), 0.245 + y * 0.19, -0.27 + z * 0.255),
    skin,
    1700,
    0.06,
    (x, y, z) =>
      Math.hypot(x, z + 0.1) < 0.45 && y > 0 ? "#c07848" : "#9c6440",
    21,
    0.005
  );
  const front = plush(
    (x, y, z) => V(x * 0.185, 0.215 + y * 0.115, 0.17 + z * 0.215),
    matte("#c08a50", { roughness: 1 }),
    900,
    0.034,
    (x, y, z) =>
      Math.abs(x) > 0.86 || (y > 0 && Math.hypot(x, z + 0.25) < 0.13)
        ? "#9a6a3c"
        : "#f0c98d",
    22,
    0.005
  );
  const abdomen = new THREE.Group();
  abdomen.add(
    ...back,
    both((s) =>
      limb(
        [V(0.03 * s, 0.19, -0.5), V(0.045 * s, 0.2, -0.58)],
        [0.022, 0.012],
        skin
      )
    )
  );
  return assemble({
    body: [
      abdomen,
      ...front,
      // Eight little eyes, close together on a bump.
      ball([0.075, 0.035, 0.05], [0, 0.318, 0.315], skin, true),
      eyes(0.036, [0.038, 0.337, 0.345]),
      eyes(0.016, [0.078, 0.325, 0.345]),
      eyes(0.013, [0.07, 0.342, 0.3]),
      eyes(0.011, [0.036, 0.355, 0.295]),
      both((s) =>
        limb(
          [
            V(0.04 * s, 0.2, 0.36),
            V(0.042 * s, 0.16, 0.42),
            V(0.036 * s, 0.09, 0.42),
          ],
          [0.044, 0.042, 0.018],
          skin
        )
      ),
      palps,
    ],
    legs,
    anchors: {
      eye: [0.05, 0.38, 0.35],
      fluff: [0.1, 0.45, -0.28],
      foot: [0.33, 0.06, 0.68],
    },
    tick: (t, motion) => {
      abdomen.scale.setScalar(1 + Math.sin(t * 1.5) * 0.012);
      palps.rotation.x = Math.sin(t * 2.2) * 0.04;
      // It feels its way with one front foot, softly.
      const feel = Math.max(0, Math.sin(t * 0.9)) ** 2 * (1 - motion.walk);
      legs[0].pivot.rotation.z += feel * 0.28;
      legs[0].pivot.rotation.y -= feel * 0.18;
    },
  });
}

// ------------------------------------------------------- fog-basking beetle

export function fogbeetle(): BugModel {
  const black = shell("#17161b", { roughness: 0.3 });
  const legMat = shell("#221d1f", { roughness: 0.4 });
  const water = new THREE.MeshPhysicalMaterial({
    color: "#dff4ff",
    roughness: 0.02,
    clearcoat: 1,
    transparent: true,
    opacity: 0.72,
    emissive: "#6fb6dc",
    emissiveIntensity: 0.25,
  });
  // It turns about its chin: tail up in the fog, mouth low.
  const chin = V(0, 0.2, 0.36);
  const tilting = new THREE.Group();
  tilting.position.set(...chin);
  const body = new THREE.Group();
  body.position.set(-chin[0], -chin[1], -chin[2]);
  tilting.add(body);
  const back = painted(
    [0.23, 0.19, 0.33],
    [0, 0.32, -0.12],
    shell("#ffffff", {
      roughness: 0.24,
      map: paint(512, (g, w, h) => {
        const c = g.createRadialGradient(
          w / 2,
          h * 0.4,
          0,
          w / 2,
          h / 2,
          w * 0.6
        );
        c.addColorStop(0, "#34313c");
        c.addColorStop(1, "#131217");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        // Grooves on the back half, and the join that never opens.
        g.strokeStyle = "rgba(0,0,0,0.75)";
        g.lineCap = "round";
        g.lineWidth = 5;
        for (let i = -5; i <= 5; i += 1) {
          g.beginPath();
          g.moveTo(w * (0.5 + i * 0.078), h * (i === 0 ? 0.02 : 0.5));
          g.quadraticCurveTo(
            w * (0.5 + i * 0.074),
            h * 0.8,
            w * (0.5 + i * 0.03),
            h * 0.98
          );
          g.stroke();
        }
      }),
    }),
    -0.1
  );
  body.add(
    back,
    ball([0.17, 0.12, 0.28], [0, 0.27, -0.08], black),
    painted([0.185, 0.115, 0.115], [0, 0.31, 0.22], black),
    painted([0.105, 0.08, 0.1], [0, 0.275, 0.355], black),
    eyes(0.03, [0.09, 0.3, 0.38]),
    both((s) =>
      curl(
        [
          V(0.03 * s, 0.24, 0.42),
          V(0.05 * s, 0.2, 0.45),
          V(0.02 * s, 0.17, 0.45),
        ],
        0.012,
        0.008,
        legMat
      )
    )
  );
  const feelers = both((s) => {
    const string = new THREE.Group();
    const path = new THREE.CatmullRomCurve3(
      [
        V(0.08 * s, 0.29, 0.42),
        V(0.16 * s, 0.33, 0.52),
        V(0.25 * s, 0.31, 0.62),
      ].map((p) => new THREE.Vector3(...p))
    );
    for (let i = 0; i < 9; i += 1) {
      const p = path.getPointAt(i / 8);
      string.add(ball([0.013, 0.013, 0.016], [p.x, p.y, p.z], legMat, true));
    }
    return fuse(string);
  });
  body.add(feelers);
  // Fog on its back, gathered into drops.
  const dew = new THREE.Group();
  const rand = rng(8);
  for (let i = 0; i < 26; i += 1) {
    const a = rand() * Math.PI * 2;
    const k = Math.sqrt(rand()) * 0.78;
    const x = Math.cos(a) * k;
    const z = Math.sin(a) * k;
    const y = Math.sqrt(Math.max(0, 1 - x * x - z * z));
    const f = 1 - 0.1 * z;
    dew.add(
      ball(
        0.009 + rand() * 0.014,
        [x * 0.23 * f, 0.32 + y * 0.192 * f, -0.12 + z * 0.33],
        water,
        true
      )
    );
  }
  body.add(dew);
  // A few drops that run down to its mouth.
  const runs = [0, 1, 2].map((i) => {
    const drop = ball([0.021, 0.021, 0.026], [0, 0, 0], water, true);
    body.add(drop);
    return { drop, x: (i - 1) * 0.055, start: i / 3 };
  });
  const legs = legPairs(
    [
      { hip: V(0.12, 0.26, 0.22), reach: 0.3, ahead: 0.2, lift: 0.08 },
      { hip: V(0.14, 0.26, 0.06), reach: 0.36, ahead: -0.02, lift: 0.1 },
      { hip: V(0.12, 0.27, -0.12), reach: 0.36, ahead: -0.4, lift: 0.17 },
    ].map(({ hip, reach, ahead, lift }) => ({
      hip,
      joints: [
        V(reach * 0.5, lift, ahead * 0.42),
        V(reach * 0.88, -hip[1] * 0.72, ahead * 0.85),
        V(reach * 1.08, -hip[1] + 0.008, ahead * 1.1),
      ],
      radii: [0.024, 0.025, 0.014, 0.009],
    })),
    legMat
  );
  const hips = legs.map((leg) => leg.pivot.position.clone());
  const spot = new THREE.Vector3();
  return assemble({
    body: [tilting],
    legs,
    anchors: {
      back: [0.1, 0.64, -0.14],
      mouth: [0.03, 0.16, 0.44],
      legs: [0.33, 0.55, -0.36],
    },
    tick: (t, motion) => {
      const lean =
        (0.4 + Math.sin(t * 0.7) * 0.03) *
        (1 - motion.walk) *
        (1 - motion.shy * 0.6);
      tilting.rotation.x = lean;
      // Its feet stay on the sand while its hips go up.
      legs.forEach((leg, i) => {
        spot.copy(hips[i]).sub(tilting.position);
        const y = spot.y * Math.cos(lean) - spot.z * Math.sin(lean);
        const z = spot.y * Math.sin(lean) + spot.z * Math.cos(lean);
        leg.pivot.position.set(
          hips[i].x,
          tilting.position.y + y,
          tilting.position.z + z
        );
        leg.pivot.scale.y = leg.pivot.position.y / hips[i].y;
      });
      for (const { drop, x, start } of runs) {
        const u = (t * 0.22 + start) % 1;
        const z = -0.6 + u * 1.42;
        const inside = Math.min(0.985, Math.max(-0.985, z));
        const f = 1 - 0.1 * inside;
        drop.visible = motion.walk < 0.3;
        drop.position.set(
          x * (1 - u * 0.6),
          0.32 +
            Math.sqrt(1 - inside * inside * 0.86) * 0.185 * f -
            Math.max(0, u - 0.8) * 0.2,
          -0.12 + inside * 0.33 + Math.max(0, z - 0.985) * 0.3
        );
      }
      feelers.rotation.y = Math.sin(t * 1.7) * 0.04;
    },
  });
}

// ------------------------------------------------------------- velvet mite

export function velvetmite(): BugModel {
  const red = matte("#b3140f", { roughness: 1 });
  const legSkin = matte("#e0452c", { roughness: 1 });
  const cushion = plush(
    (x, y, z) => {
      // Broad shoulders, a round bottom, and dimples like a buttoned pillow.
      const wide = 0.3 + 0.055 * Math.exp(-((z - 0.42) ** 2) / 0.09) - 0.02 * z;
      const dimple = [
        [0.36, 0.3],
        [0.4, -0.25],
        [0, 0.02],
        [0.2, -0.66],
      ].reduce(
        (sum, [dx, dz]) =>
          sum + Math.exp(-((Math.abs(x) - dx) ** 2 + (z - dz) ** 2) / 0.022),
        0
      );
      return V(
        x * wide,
        0.27 + y * (y > 0 ? 0.215 : 0.15) - (y > 0 ? dimple * 0.045 : 0),
        -0.06 + z * 0.4
      );
    },
    red,
    4600,
    0.027,
    (x, y, z) =>
      y > 0.55 && z > -0.5 ? "#ff3a22" : y < -0.2 ? "#b5140f" : "#ee2318",
    41,
    0.007
  );
  const legs = legPairs(
    [
      { z: 0.25, reach: 0.24, ahead: 0.26 },
      { z: 0.14, reach: 0.27, ahead: 0.1 },
      { z: -0.06, reach: 0.27, ahead: -0.08 },
      { z: -0.18, reach: 0.25, ahead: -0.2 },
    ].map(({ z, reach, ahead }) => ({
      hip: V(0.18, 0.17, z),
      joints: [
        V(reach * 0.55, 0.05, ahead * 0.5),
        V(reach * 0.95, -0.07, ahead * 0.9),
        V(reach * 1.08, -0.14, ahead * 1.1),
      ],
      radii: [0.036, 0.036, 0.032, 0.026],
    })),
    legSkin
  );
  const rows = [
    [0.24, 0.26],
    [0.27, 0.1],
    [0.27, -0.08],
    [0.25, -0.2],
  ];
  legs.forEach((leg, i) => {
    const [reach, ahead] = rows[Math.floor(i / 2)];
    const s = leg.side;
    leg.pivot.add(
      furryLeg(
        [
          V(0, 0, 0),
          V(reach * 0.55 * s, 0.05, ahead * 0.5),
          V(reach * 0.95 * s, -0.07, ahead * 0.9),
          V(reach * 1.08 * s, -0.14, ahead * 1.1),
        ],
        [0.036, 0.036, 0.032, 0.026],
        130,
        0.03,
        (u) => (u > 0.8 ? "#ffa184" : "#f8553a"),
        60 + i,
        0.005
      )
    );
  });
  const feelers = both((s) =>
    limb(
      [
        V(0.05 * s, 0.2, 0.36),
        V(0.075 * s, 0.2, 0.44),
        V(0.06 * s, 0.13, 0.48),
      ],
      [0.026, 0.026, 0.018],
      legSkin
    )
  );
  return assemble({
    body: [
      ...cushion,
      ball([0.095, 0.08, 0.09], [0, 0.22, 0.34], legSkin),
      eyes(0.03, [0.062, 0.268, 0.4]),
      feelers,
    ],
    legs,
    anchors: {
      fur: [0.12, 0.5, -0.05],
      feeler: [0.075, 0.16, 0.48],
      leg: [0.42, 0.12, 0.44],
    },
    tick: (t) => {
      feelers.position.y = Math.abs(Math.sin(t * 4)) * 0.012;
    },
  });
}

// ------------------------------------------------------------ honeypot ant

export function honeypotant(): BugModel {
  const skin = shell("#ffffff", {
    roughness: 0.42,
    clearcoat: 0.6,
    map: paint(64, speckle("#c9803a", "rgba(110,55,15,0.35)", 130, 4)),
  });
  const dark = shell("#8a4a1c", { roughness: 0.4 });
  // The tummy, stretched so tight that its plates are islands in the honey.
  const skinOfHoney = paint(512, (g, w, h) => {
    const c = g.createLinearGradient(0, 0, 0, h);
    c.addColorStop(0, "#ffb52e");
    c.addColorStop(0.55, "#ffa51c");
    c.addColorStop(1, "#f28a10");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#6e3511";
    for (const [v, half, thick] of [
      [0.13, 0.17, 0.05],
      [0.33, 0.125, 0.05],
      [0.54, 0.11, 0.046],
      [0.75, 0.13, 0.042],
    ]) {
      g.beginPath();
      g.ellipse(w * 0.75, h * v, w * half, h * thick * 0.6, 0, 0, 7);
      g.fill();
    }
  });
  const ROUND = 0.3;
  const pot = new THREE.Group();
  pot.position.set(0, 0.36, -0.4);
  const skinGeometry = new THREE.SphereGeometry(ROUND, 40, 30);
  // Its poles run nose to tail, so the plates are bands across the top.
  skinGeometry.rotateX(Math.PI / 2);
  const tummy = new THREE.Mesh(
    skinGeometry,
    new THREE.MeshPhysicalMaterial({
      map: skinOfHoney,
      transparent: true,
      opacity: 0.78,
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    })
  );
  tummy.castShadow = true;
  tummy.renderOrder = 2;
  pot.add(
    tummy,
    ball(
      [ROUND * 0.8, ROUND * 0.78, ROUND * 0.8],
      [0, -0.03, 0],
      new THREE.MeshStandardMaterial({
        color: "#ffc23a",
        emissive: "#ff9a14",
        emissiveIntensity: 0.6,
        roughness: 0.3,
      })
    )
  );
  const feelers = both((s) =>
    limb(
      [
        V(0.05 * s, 0.41, 0.42),
        V(0.17 * s, 0.52, 0.47),
        V(0.2 * s, 0.43, 0.66),
      ],
      [0.012, 0.012, 0.014],
      dark
    )
  );
  const legs = legPairs(
    [0.17, 0.08, -0.01].map((z, i) => ({
      hip: V(0.055, 0.32, z),
      joints: [
        V(0.18, 0.12, [0.14, 0.02, -0.1][i]),
        V(0.32, -0.16, [0.24, 0.04, -0.2][i]),
        V(0.37, -0.314, [0.31, 0.05, -0.26][i]),
      ],
      radii: [0.022, 0.018, 0.012, 0.007],
    })),
    skin
  );
  return assemble({
    body: [
      pot,
      ball([0.038, 0.055, 0.03], [0, 0.35, -0.075], dark, true),
      ball([0.07, 0.07, 0.09], [0, 0.345, 0.0], skin),
      ball([0.08, 0.085, 0.1], [0, 0.365, 0.13], skin),
      painted([0.125, 0.11, 0.115], [0, 0.375, 0.33], skin, 0.1),
      eyes(0.034, [0.108, 0.405, 0.375]),
      both((s) =>
        curl(
          [
            V(0.05 * s, 0.32, 0.41),
            V(0.08 * s, 0.305, 0.48),
            V(0.012 * s, 0.305, 0.52),
          ],
          0.024,
          0.008,
          dark
        )
      ),
      feelers,
    ],
    legs,
    anchors: {
      tummy: [0.14, 0.62, -0.4],
      jaws: [0.03, 0.31, 0.51],
      antenna: [0.2, 0.5, 0.52],
    },
    tick: (t, motion) => {
      // Full to the brim: it wobbles.
      const wobble = Math.sin(t * 3.1) * (0.012 + motion.walk * 0.025);
      pot.scale.set(1 + wobble, 1 - wobble, 1 + wobble * 0.5);
      pot.rotation.z = Math.sin(t * 2.6) * 0.03 * (1 + motion.walk);
      feelers.rotation.x = Math.sin(t * 3.3) * 0.05;
    },
  });
}

// ----------------------------------------------------------------- antlion

export function antlion(): BugModel {
  const soil: Painter = (g, w, h) => {
    speckle("#b3926a", "rgba(74,52,36,0.55)", 420, 23)(g, w, h);
    g.fillStyle = "rgba(68,46,32,0.6)";
    for (let i = 0; i < 8; i += 1)
      for (const x of [0.2, 0.5, 0.8]) {
        g.beginPath();
        g.ellipse(w * x, h * (0.1 + i * 0.12), w * 0.055, h * 0.025, 0, 0, 7);
        g.fill();
      }
  };
  const skin = matte("#ffffff", { roughness: 0.85, map: paint(256, soil) });
  const pale = matte("#c9a87c", { roughness: 0.8 });
  const jaw = shell("#6e3517", { roughness: 0.28 });
  // A plump, wrinkled bottom, wider in the middle.
  const rump = new THREE.Group();
  const shapes: { z: number; w: number; y: number }[] = [];
  for (let i = 0; i < 9; i += 1) {
    const u = i / 8;
    const w = 0.12 + 0.15 * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.72));
    const at = { z: 0.02 - i * 0.063, w, y: 0.19 };
    shapes.push(at);
    rump.add(painted([w, w * 0.62, 0.062], [0, at.y, at.z], skin));
  }
  rump.add(
    hairs(
      420,
      0.004,
      (i, rand, root, way) => {
        const s = shapes[i % 9];
        const side = rand() < 0.5 ? 1 : -1;
        // Tufts along both sides, and a few on top.
        const a = i % 4 === 0 ? 0.6 + rand() * 0.9 : rand() * 0.5 - 0.15;
        root.set(
          Math.cos(a) * s.w * side * 0.96,
          s.y + Math.sin(a) * s.w * 0.6,
          s.z + (rand() - 0.5) * 0.05
        );
        way.set(
          Math.cos(a) * side + (rand() - 0.5) * 0.5,
          Math.sin(a) + 0.25,
          0.35 + (rand() - 0.5) * 0.8
        );
        return { length: 0.05 + rand() * 0.045, color: "#4a3324" };
      },
      77
    )
  );
  const head = new THREE.Group();
  head.position.set(0, 0.19, 0.14);
  const jaws = ([1, -1] as const).map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(0.075 * s, 0.01, 0.2);
    const parts = new THREE.Group();
    parts.add(
      curl(
        [
          V(0, 0, 0),
          V(0.08 * s, 0.015, 0.11),
          V(0.08 * s, 0.03, 0.23),
          V(-0.025 * s, 0.045, 0.32),
        ],
        0.03,
        0.006,
        jaw
      ),
      ...[
        [0.066, 0.1, 0.05],
        [0.08, 0.17, 0.05],
        [0.065, 0.235, 0.04],
      ].map(([x, z, long]) =>
        limb(
          [V(x * s, 0.02, z), V((x - long) * s, 0.024, z + 0.022)],
          [0.011, 0.003],
          jaw
        )
      )
    );
    hinge.add(fuse(parts));
    return hinge;
  });
  head.add(
    ball([0.075, 0.06, 0.07], [0, -0.01, 0.0], pale),
    painted(
      [0.115, 0.06, 0.12],
      [0, 0.005, 0.12],
      matte("#ffffff", {
        roughness: 0.6,
        map: paint(128, (g, w, h) => {
          speckle("#c39a68", "rgba(80,50,30,0.5)", 90, 5)(g, w, h);
          g.fillStyle = "rgba(74,44,26,0.85)";
          for (const s of [-1, 1]) {
            g.beginPath();
            g.ellipse(
              w * (0.5 + s * 0.17),
              h * 0.55,
              w * 0.07,
              h * 0.26,
              s * 0.3,
              0,
              7
            );
            g.fill();
          }
        }),
      }),
      0.12
    ),
    eyes(0.027, [0.115, 0.032, 0.185]),
    ...jaws,
    both((s) =>
      curl(
        [
          V(0.085 * s, 0.03, 0.21),
          V(0.13 * s, 0.05, 0.25),
          V(0.16 * s, 0.045, 0.27),
        ],
        0.007,
        0.004,
        pale
      )
    )
  );
  const legs = legPairs(
    [
      { z: 0.14, reach: 0.21, ahead: 0.17 },
      { z: 0.06, reach: 0.3, ahead: 0.12 },
      { z: -0.03, reach: 0.27, ahead: -0.14 },
    ].map(({ z, reach, ahead }) => ({
      hip: V(0.09, 0.15, z),
      joints: [
        V(reach * 0.6, 0.05, ahead * 0.5),
        V(reach * 0.95, -0.08, ahead * 0.85),
        V(reach * 1.08, -0.142, ahead * 1.15),
      ],
      radii: [0.024, 0.024, 0.016, 0.009],
    })),
    pale
  );
  return assemble({
    body: [painted([0.13, 0.08, 0.08], [0, 0.185, 0.09], skin), rump, head],
    legs,
    anchors: {
      jaws: [0.14, 0.24, 0.5],
      head: [0.02, 0.27, 0.26],
      bottom: [0, 0.2, -0.54],
    },
    tick: (t, motion) => {
      jaws.forEach((hinge, i) => {
        const s = i === 0 ? 1 : -1;
        hinge.rotation.y =
          s * (0.12 + Math.sin(t * 1.2) * 0.1 - motion.shy * 0.25);
      });
      // A toss of its flat head now and then: that's how sand is flicked.
      const flick = Math.max(0, Math.sin(t * 1.1)) ** 16 * (1 - motion.walk);
      head.rotation.x = -flick * 0.55;
      rump.rotation.y = Math.sin(t * 2.4) * (0.02 + motion.walk * 0.07);
    },
  });
}
// ------------------------------------------------------------ dung beetle

/**
 * It really does walk backward, head down, pushing with its back legs. So
 * the ball leads the way (+z) and the beetle follows, facing the other way.
 */
export function dungbeetle(): BugModel {
  const black = shell("#24212a", { roughness: 0.36 });
  const legMat = shell("#2a2326", { roughness: 0.42 });
  const R = 0.31;
  const lump = new THREE.Group();
  lump.position.set(0, R, 0.36);
  const crumbs = new THREE.Group();
  const round = new THREE.SphereGeometry(R, 40, 28);
  const p = round.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k =
      1 +
      0.014 * Math.sin(x * 26 + y * 11) * Math.sin(y * 21 - z * 9) +
      0.012 * Math.sin(z * 31 + x * 13);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  round.computeVertexNormals();
  const dung = new THREE.Mesh(
    round,
    matte("#ffffff", {
      roughness: 0.95,
      map: paint(512, (g, w, h) => {
        speckle("#8b6236", "rgba(74,46,22,0.45)", 900, 31)(g, w, h);
        speckleOver(g, w, h, "rgba(196,154,92,0.5)", 500, 32);
      }),
    })
  );
  dung.castShadow = true;
  dung.receiveShadow = true;
  // Bits of straw and grass, so you can see it roll.
  const straw = [matte("#dcb965"), matte("#a9a04c"), matte("#c08d4a")];
  const rand = rng(14);
  for (let i = 0; i < 46; i += 1) {
    const y = 1 - 2 * ((i + 0.5) / 46);
    const ring = Math.sqrt(1 - y * y);
    const n = new THREE.Vector3(
      Math.cos(i * 2.4) * ring,
      y,
      Math.sin(i * 2.4) * ring
    );
    const along = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .cross(n)
      .normalize()
      .multiplyScalar(0.03 + rand() * 0.035);
    const mid = n.multiplyScalar(R * 1.012);
    crumbs.add(
      limb(
        [
          [mid.x - along.x, mid.y - along.y, mid.z - along.z],
          [mid.x + along.x, mid.y + along.y, mid.z + along.z],
        ],
        [0.007, 0.005],
        straw[i % 3]
      )
    );
  }
  lump.add(dung, fuse(crumbs));

  // The beetle, built the usual way round, then turned to face away.
  const body = new THREE.Group();
  body.position.set(0, 0.29, -0.2);
  body.rotation.set(0.5, Math.PI, 0, "YXZ");
  const back = painted(
    [0.205, 0.145, 0.235],
    [0, 0.01, -0.12],
    shell("#ffffff", {
      roughness: 0.32,
      map: paint(256, (g, w, h) => {
        const c = g.createRadialGradient(
          w / 2,
          h / 2,
          0,
          w / 2,
          h / 2,
          w * 0.6
        );
        c.addColorStop(0, "#45404f");
        c.addColorStop(1, "#1d1a22");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(0,0,0,0.65)";
        for (let i = -4; i <= 4; i += 1) {
          g.lineWidth = i === 0 ? 5 : 2.5;
          g.beginPath();
          g.moveTo(w * (0.5 + i * 0.1), 0);
          g.quadraticCurveTo(
            w * (0.5 + i * 0.115),
            h * 0.5,
            w * (0.5 + i * 0.075),
            h
          );
          g.stroke();
        }
      }),
    }),
    0.04
  );
  const head = new THREE.Group();
  head.position.set(0, 0.0, 0.25);
  head.rotation.x = -0.28;
  // A flat shovel with a row of points round its front.
  head.add(painted([0.125, 0.048, 0.1], [0, 0, 0.03], black));
  for (let i = 0; i < 6; i += 1) {
    const a = ((i - 2.5) / 5) * 2.0;
    head.add(
      limb(
        [
          V(Math.sin(a) * 0.09, 0, 0.03 + Math.cos(a) * 0.072),
          V(Math.sin(a) * 0.152, 0.004, 0.03 + Math.cos(a) * 0.135),
        ],
        [0.03, 0.011],
        black
      )
    );
  }
  const feelers = both((s) => {
    const g = new THREE.Group();
    g.add(
      limb(
        [V(0.09 * s, 0.03, 0.04), V(0.16 * s, 0.06, 0.09)],
        [0.008, 0.008],
        legMat
      ),
      ball(
        [0.026, 0.02, 0.026],
        [0.172 * s, 0.063, 0.1],
        matte("#d9772c"),
        true
      )
    );
    return g;
  });
  head.add(eyes(0.03, [0.108, 0.035, 0.012]), feelers);
  body.add(
    ball([0.17, 0.1, 0.25], [0, -0.05, -0.04], black),
    back,
    painted([0.2, 0.125, 0.125], [0, 0.0, 0.125], black),
    head,
    // A soft fringe where the plates meet, as real ones have.
    hairs(
      130,
      0.004,
      (i, r, root, way) => {
        const a = (i / 130) * Math.PI * 2;
        root.set(
          Math.cos(a) * 0.185,
          -0.03 + Math.sin(a) * 0.03,
          0.12 + Math.sin(a) * 0.1
        );
        way.set(Math.cos(a), -0.5, 0.3 + r() * 0.4);
        return { length: 0.05 + r() * 0.03, color: "#8a4f24" };
      },
      17
    )
  );

  const specs: LegSpec[] = [
    // Front: its rakes, on the ground.
    {
      hip: V(0.13, 0.17, -0.36),
      joints: [V(0.13, 0.03, -0.05), V(0.2, -0.155, -0.15)],
      radii: [0.034, 0.04, 0.018],
    },
    {
      hip: V(0.15, 0.24, -0.22),
      joints: [V(0.16, 0.06, 0.0), V(0.27, -0.14, 0.02), V(0.33, -0.23, 0.05)],
      radii: [0.03, 0.03, 0.022, 0.01],
    },
    // Back: long and curved, holding the ball.
    {
      hip: V(0.13, 0.33, -0.08),
      joints: [V(0.16, 0.1, 0.02), V(0.17, 0.12, 0.2), V(0.1, 0.17, 0.32)],
      radii: [0.03, 0.03, 0.022, 0.01],
    },
  ];
  const legs = legPairs(specs, legMat);
  legs.slice(0, 2).forEach((leg) => {
    const s = leg.side;
    const teeth = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const k = 0.35 + i * 0.2;
      const at = V((0.13 + 0.07 * k) * s, 0.03 - 0.185 * k, -0.05 - 0.1 * k);
      teeth.add(
        limb(
          [at, V(at[0] + 0.05 * s, at[1] - 0.01, at[2] - 0.03)],
          [0.02, 0.005],
          legMat
        )
      );
    }
    leg.pivot.add(fuse(teeth));
  });
  let last = 0;
  let rolled = 0.4;
  return assemble({
    body: [lump, body],
    legs,
    anchors: {
      ball: [0.12, 0.6, 0.38],
      legs: [0.27, 0.46, 0.06],
      head: [0.05, 0.16, -0.62],
    },
    tick: (t, motion) => {
      const step = Math.min(0.1, Math.max(0, t - last));
      last = t;
      rolled += step * motion.walk * 3.2;
      lump.rotation.x = rolled + Math.sin(t * 1.3) * 0.03;
      body.position.y = 0.29 + Math.abs(Math.sin(t * 8)) * 0.012 * motion.walk;
      head.rotation.y = Math.sin(t * 1.1) * 0.12;
      feelers.rotation.z = Math.sin(t * 4) * 0.05;
    },
  });
}

function speckleOver(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  count: number,
  seed: number
) {
  const rand = rng(seed);
  g.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    g.beginPath();
    g.arc(rand() * w, rand() * h, 0.8 + rand() * 2.4, 0, 7);
    g.fill();
  }
}

// ----------------------------------------------------------- jewel beetle

export function jewelbeetle(): BugModel {
  const gleam = {
    metalness: 0.62,
    roughness: 0.24,
    iridescence: 1,
    iridescenceIOR: 1.6,
  };
  const green = shell("#22b053", gleam);
  const copper = shell("#c4552a", { ...gleam, metalness: 0.7 });
  const lines =
    (isBack: boolean): Painter =>
    (g, w, h) => {
      const c = g.createLinearGradient(0, 0, 0, h);
      c.addColorStop(0, "#2fd068");
      c.addColorStop(0.5, "#1fc35a");
      c.addColorStop(1, "#8bd63a");
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
      for (const s of [-1, 1]) {
        const x = (k: number) => w * (0.5 + s * k);
        for (const [wide, color] of [
          [0.17, "#e6b32c"],
          [0.125, "#d2412f"],
          [0.07, "#8a2c9c"],
        ] as const) {
          g.strokeStyle = color;
          g.lineWidth = w * wide;
          g.beginPath();
          g.moveTo(x(0.27), isBack ? -h * 0.02 : 0);
          g.bezierCurveTo(
            x(0.29),
            h * 0.4,
            x(0.25),
            h * 0.7,
            x(isBack ? 0.13 : 0.28),
            h * 1.02
          );
          g.stroke();
        }
      }
      if (!isBack) return;
      // Fine ridges run the whole way down.
      g.strokeStyle = "rgba(0,50,25,0.35)";
      g.lineWidth = 2;
      for (let i = 1; i < 24; i += 1) {
        g.beginPath();
        g.moveTo((w * i) / 24, 0);
        g.lineTo((w * i) / 24, h);
        g.stroke();
      }
    };
  const wings = wingPair({
    hinge: [0.06, 0.34, 0.1],
    outline: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.3, 0.17, 0.75, 0.14, 0.82, -0.02);
      s.bezierCurveTo(0.82, -0.24, 0.4, -0.32, 0, -0.14);
    },
    painter: veined("rgba(150,120,70,0.5)", "rgba(70,45,20,0.75)"),
    material: { roughness: 0.25, iridescence: 0.6 },
    rest: 0.02,
    fold: 1.45,
    mid: 0.3,
    flap: 0.6,
    speed: 14,
    textureSize: 256,
  });
  const painting = (isBack: boolean) =>
    shell("#ffffff", {
      ...gleam,
      map: paint(isBack ? 512 : 256, lines(isBack)),
    });
  return assemble({
    body: [
      ball([0.18, 0.1, 0.42], [0, 0.22, -0.14], copper),
      painted([0.2, 0.125, 0.13], [0, 0.26, 0.31], painting(false)),
      painted([0.145, 0.105, 0.09], [0, 0.25, 0.43], green),
      eyes(
        [0.05, 0.075, 0.06],
        [0.118, 0.265, 0.455],
        new THREE.MeshPhysicalMaterial({
          color: "#2a1016",
          roughness: 0.12,
          clearcoat: 1,
        })
      ),
      both((s) =>
        curl(
          [
            V(0.05 * s, 0.26, 0.5),
            V(0.13 * s, 0.31, 0.6),
            V(0.22 * s, 0.28, 0.67),
          ],
          0.014,
          0.007,
          green
        )
      ),
    ],
    covers: wingCovers(
      [0.215, 0.165, 0.45],
      [0, 0.22, -0.2],
      painting(true),
      0.16
    ),
    wings,
    legs: legPairs(
      legsAt(0.2, 0.13, 0.026, 0.06, [
        [0.28, 0.26, 0.17],
        [0.08, 0.3, 0.02],
        [-0.06, 0.3, -0.2],
      ]),
      green
    ),
    anchors: {
      shell: [0.03, 0.42, -0.1],
      eye: [0.16, 0.32, 0.47],
      stripe: [0.12, 0.36, -0.3],
    },
    tick: (_t, motion) => {
      for (const wing of wings) wing.pivot.visible = motion.fly > 0.05;
    },
  });
}

// ------------------------------------------------------- whirligig beetle

export function whirligig(): BugModel {
  const under = shell("#a8602a", { roughness: 0.35 });
  const amber = shell("#d38a35", { roughness: 0.35 });
  const back = painted(
    [0.27, 0.135, 0.41],
    [0, 0.2, -0.05],
    shell("#ffffff", {
      roughness: 0.14,
      metalness: 0.25,
      iridescence: 0.5,
      map: paint(512, (g, w, h) => {
        g.fillStyle = "#1a1d26";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#c98a3c";
        g.lineWidth = w * 0.022;
        g.beginPath();
        g.ellipse(w / 2, h / 2, w * 0.474, h * 0.481, 0, 0, 7);
        g.stroke();
        const c = g.createRadialGradient(
          w / 2,
          h * 0.4,
          0,
          w / 2,
          h / 2,
          w * 0.55
        );
        c.addColorStop(0, "#3c4a63");
        c.addColorStop(1, "#141821");
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(w / 2, h / 2, w * 0.468, h * 0.475, 0, 0, 7);
        g.fill();
        // Rows of tiny dots, the join down the middle, and its shoulders.
        g.fillStyle = "rgba(150,175,205,0.5)";
        for (const k of [0.07, 0.14, 0.21, 0.28, 0.35])
          for (const s of [-1, 1])
            for (let i = 0; i < 22; i += 1) {
              const y = 0.31 + i * 0.027;
              const pinch = Math.sqrt(
                Math.max(0, 1 - ((y - 0.45) / 0.55) ** 2)
              );
              g.beginPath();
              g.arc(w * (0.5 + s * k * pinch * 1.15), h * y, 1.9, 0, 7);
              g.fill();
            }
        g.strokeStyle = "rgba(4,6,10,0.9)";
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(w / 2, h * 0.28);
        g.lineTo(w / 2, h);
        g.moveTo(0, h * 0.24);
        g.quadraticCurveTo(w / 2, h * 0.32, w, h * 0.24);
        g.stroke();
      }),
    })
  );
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: "#0b0a10",
    roughness: 0.1,
    clearcoat: 1,
  });
  const glint = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  // Each eye is two: one for the sky, one for the water.
  const looks = both((s) => {
    const g = new THREE.Group();
    g.add(
      ball([0.062, 0.045, 0.066], [0.098 * s, 0.248, 0.352], amber, true),
      ball([0.056, 0.05, 0.06], [0.101 * s, 0.257, 0.354], eyeMat, true),
      ball(0.013, [0.122 * s, 0.293, 0.381], glint, true),
      ball([0.062, 0.045, 0.066], [0.1 * s, 0.142, 0.352], amber, true),
      ball([0.056, 0.05, 0.06], [0.104 * s, 0.132, 0.356], eyeMat, true),
      ball(0.012, [0.132 * s, 0.112, 0.397], glint, true)
    );
    return g;
  });
  const face = painted(
    [0.155, 0.095, 0.13],
    [0, 0.195, 0.33],
    shell("#242c3b", { roughness: 0.16, metalness: 0.25, iridescence: 0.5 })
  );
  const mouth = ball([0.07, 0.035, 0.05], [0, 0.175, 0.435], amber, true);
  const bubble = ball(
    [0.085, 0.075, 0.085],
    [0, 0.155, -0.46],
    new THREE.MeshPhysicalMaterial({
      color: "#e6f7ff",
      roughness: 0.02,
      clearcoat: 1,
      transparent: true,
      opacity: 0.55,
      emissive: "#9ad4ee",
      emissiveIntensity: 0.25,
    }),
    true
  );
  const legs = legPairs(
    [
      {
        hip: V(0.12, 0.13, 0.2),
        joints: [
          V(0.17, -0.01, 0.12),
          V(0.13, -0.06, 0.32),
          V(0.1, -0.075, 0.38),
        ],
        radii: [0.024, 0.024, 0.016, 0.008],
      },
      {
        hip: V(0.18, 0.12, -0.04),
        joints: [V(0.12, -0.03, -0.02), V(0.19, -0.06, -0.06)],
        radii: [0.026, 0.026, 0.018],
      },
      {
        hip: V(0.16, 0.12, -0.2),
        joints: [V(0.12, -0.03, -0.06), V(0.18, -0.06, -0.13)],
        radii: [0.026, 0.026, 0.018],
      },
    ],
    amber
  );
  // Flat paddles, fringed at the edge.
  legs.slice(2).forEach((leg, i) => {
    const s = leg.side;
    const isBack = i > 1;
    const blade = new THREE.Group();
    const at = isBack
      ? V(0.225 * s, -0.066, -0.18)
      : V(0.25 * s, -0.066, -0.09);
    const flat = ball([0.085, 0.011, 0.05], at, amber);
    flat.rotation.y = s * (isBack ? 0.7 : 0.45);
    blade.add(flat);
    for (let j = 0; j < 7; j += 1) {
      const u = (j - 3) / 3;
      const a = V(at[0] + u * 0.06 * s, at[1], at[2] - u * 0.035 - 0.03);
      blade.add(
        limb([a, V(a[0] + 0.022 * s, a[1], a[2] - 0.05)], [0.006, 0.002], amber)
      );
    }
    leg.pivot.add(fuse(blade));
  });
  return assemble({
    body: [
      ball([0.255, 0.09, 0.39], [0, 0.155, -0.05], under),
      back,
      face,
      mouth,
      looks,
      both((s) =>
        curl(
          [
            V(0.12 * s, 0.195, 0.37),
            V(0.17 * s, 0.2, 0.41),
            V(0.2 * s, 0.195, 0.41),
          ],
          0.018,
          0.011,
          amber
        )
      ),
      bubble,
    ],
    legs,
    anchors: {
      eye: [0.11, 0.31, 0.37],
      bubble: [0, 0.2, -0.5],
      paddle: [0.46, 0.08, -0.18],
    },
    tick: (t, motion) => {
      const kick = 0.12 + motion.walk;
      legs.slice(2).forEach((leg, i) => {
        leg.pivot.rotation.y =
          Math.sin(t * 17 + (i > 1 ? 1.3 : 0)) * 0.42 * leg.side * kick;
      });
      bubble.scale.setScalar(0.078 + Math.sin(t * 2.1) * 0.004);
    },
  });
}

// ---------------------------------------------------------- water boatman

export function waterboatman(): BugModel {
  const tan = shell("#d9b064", { roughness: 0.4, clearcoat: 0.6 });
  const silver = shell("#eef4f2", { metalness: 0.45, roughness: 0.2 });
  const back: Painter = (g, w, h) => {
    g.fillStyle = "#4d3a20";
    g.fillRect(0, 0, w, h);
    // Pale squiggles, like ripples of light on the mud.
    g.strokeStyle = "rgba(222,190,112,0.85)";
    g.lineCap = "round";
    const rand = rng(19);
    for (let i = 0; i < 34; i += 1) {
      const y = h * (0.02 + i * 0.029);
      g.lineWidth = 2.5 + rand() * 2.5;
      let x = w * rand() * 0.06;
      while (x < w) {
        const long = w * (0.06 + rand() * 0.12);
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + long / 2,
          y + (rand() - 0.5) * 16,
          x + long,
          y + (rand() - 0.5) * 7
        );
        g.stroke();
        x += long + w * (0.02 + rand() * 0.04);
      }
    }
    // One wing lies over the other.
    g.strokeStyle = "rgba(28,18,8,0.9)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.0);
    g.lineTo(w * 0.5, h * 0.3);
    g.quadraticCurveTo(w * 0.52, h * 0.6, w * 0.76, h * 0.98);
    g.moveTo(w * 0.4, 0);
    g.lineTo(w * 0.5, h * 0.12);
    g.lineTo(w * 0.6, 0);
    g.stroke();
  };
  const neck = painted(
    [0.205, 0.085, 0.105],
    [0, 0.205, 0.2],
    shell("#ffffff", {
      roughness: 0.3,
      map: paint(256, (g, w, h) => {
        g.fillStyle = "#3d2c17";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#e8c674";
        for (let i = 0; i < 7; i += 1)
          g.fillRect(0, h * (0.06 + i * 0.135), w, h * 0.055);
      }),
    })
  );
  const legs = legPairs(
    [
      {
        hip: V(0.1, 0.15, 0.27),
        joints: [V(0.07, -0.03, 0.09), V(0.02, -0.085, 0.15)],
        radii: [0.026, 0.03, 0.022],
      },
      {
        hip: V(0.14, 0.13, 0.12),
        joints: [
          V(0.17, 0.0, 0.03),
          V(0.29, -0.08, 0.1),
          V(0.34, -0.122, 0.15),
        ],
        radii: [0.018, 0.016, 0.011, 0.006],
      },
      {
        hip: V(0.15, 0.14, -0.0),
        joints: [V(0.17, 0.02, 0.02), V(0.36, 0.01, 0.0), V(0.58, -0.02, -0.1)],
        radii: [0.034, 0.032, 0.03, 0.014],
      },
    ],
    tan
  );
  legs.slice(4).forEach((leg) => {
    const s = leg.side;
    const fringe = new THREE.Group();
    for (let i = 0; i < 20; i += 1) {
      const u = i / 19;
      const x = 0.34 + u * 0.25;
      const z = -u * 0.105;
      for (const way of [1, -1]) {
        const long =
          (way === -1 ? 0.13 : 0.06) * (0.7 + 0.5 * Math.sin(Math.PI * u));
        fringe.add(
          limb(
            [
              V(x * s, 0.008 - u * 0.025, z),
              V((x + 0.055) * s, 0.0 - u * 0.025, z + way * long),
            ],
            [0.0055, 0.002],
            tan
          )
        );
      }
    }
    leg.pivot.add(fuse(fringe));
  });
  return assemble({
    body: [
      ball([0.185, 0.085, 0.39], [0, 0.15, -0.09], silver),
      painted(
        [0.2, 0.1, 0.4],
        [0, 0.18, -0.13],
        shell("#ffffff", { map: paint(512, back), roughness: 0.32 }),
        0.1
      ),
      neck,
      painted([0.195, 0.1, 0.085], [0, 0.185, 0.31], tan),
      both((s) =>
        ball(
          [0.012, 0.03, 0.01],
          [0.03 * s, 0.17, 0.392],
          shell("#a9773a"),
          true
        )
      ),
      eyes(
        [0.07, 0.066, 0.058],
        [0.14, 0.215, 0.335],
        new THREE.MeshPhysicalMaterial({
          color: "#5a1710",
          roughness: 0.12,
          clearcoat: 1,
        })
      ),
    ],
    legs,
    anchors: {
      oar: [0.6, 0.16, -0.08],
      scoop: [0.13, 0.08, 0.42],
      wing: [0.08, 0.28, -0.2],
    },
    tick: (t, motion) => {
      // Both oars together: a quick pull, then a slow reach.
      const beat = (t * 1.35) % 1;
      const pull =
        beat < 0.3
          ? Math.cos((beat / 0.3) * Math.PI)
          : -Math.cos(((beat - 0.3) / 0.7) * Math.PI);
      for (const leg of legs.slice(4)) {
        leg.pivot.rotation.y = -pull * (0.2 + 0.4 * motion.walk) * leg.side;
        leg.pivot.rotation.z = 0;
      }
      for (const leg of legs.slice(0, 2))
        leg.pivot.rotation.x = Math.sin(t * 6 + leg.side) * 0.12;
    },
  });
}

// -------------------------------------------------------- baby dragonfly

export function dragonflynymph(): BugModel {
  const mottled = (seed: number, isRinged = false) =>
    shell("#ffffff", {
      roughness: 0.5,
      clearcoat: 0.5,
      map: paint(256, (g, w, h) => {
        speckle("#8d9147", "rgba(70,72,28,0.4)", 260, seed)(g, w, h);
        speckleOver(g, w, h, "rgba(205,205,130,0.5)", 160, seed + 1);
        if (!isRinged) return;
        g.fillStyle = "rgba(66,58,26,0.85)";
        g.fillRect(0, h * 0.68, w, h * 0.18);
        for (const s of [-1, 1]) {
          g.beginPath();
          g.ellipse(w * (0.5 + s * 0.2), h * 0.42, w * 0.08, h * 0.26, 0, 0, 7);
          g.fill();
        }
        g.fillStyle = "rgba(222,214,140,0.9)";
        g.fillRect(w * 0.47, 0, w * 0.06, h * 0.72);
      }),
    });
  const skin = mottled(5);
  const ring = mottled(9, true);
  const plain = shell("#7d7f3d", { roughness: 0.5, clearcoat: 0.4 });
  const horn = shell("#5a4a22", { roughness: 0.4 });
  // A chain of rings, so its tummy can puff and sway.
  const tummy = new THREE.Group();
  tummy.position.set(0, 0.235, 0.0);
  const links: THREE.Group[] = [];
  let parent: THREE.Object3D = tummy;
  const widths = [0.105, 0.122, 0.134, 0.14, 0.138, 0.128, 0.11, 0.088, 0.064];
  widths.forEach((w, i) => {
    const link = new THREE.Group();
    if (i > 0) link.position.z = -0.066;
    link.add(painted([w, w * 0.64, 0.05], [0, 0, 0], ring));
    if (i > 3 && i < 8)
      link.add(
        both((s) =>
          limb(
            [V(w * 0.86 * s, -0.01, 0), V((w + 0.022) * s, -0.012, -0.05)],
            [0.013, 0.002],
            horn
          )
        )
      );
    parent.add(link);
    parent = link;
    links.push(link);
  });
  links[8].add(
    ...[-1, 0, 1].map((s) =>
      limb(
        [
          V(s * 0.03, s === 0 ? 0.02 : -0.005, -0.03),
          V(s * 0.05, s === 0 ? 0.03 : -0.01, -0.13),
        ],
        [0.018, 0.002],
        horn
      )
    )
  );
  // Four little wing buds, lying along its back.
  const buds = both((s) => {
    const g = new THREE.Group();
    const pad = shell("#ffffff", {
      roughness: 0.42,
      map: paint(128, (c, w, h) => {
        c.fillStyle = "#a99a4e";
        c.fillRect(0, 0, w, h);
        c.strokeStyle = "rgba(70,55,20,0.75)";
        c.lineWidth = 3;
        for (let i = 1; i < 7; i += 1) {
          c.beginPath();
          c.moveTo((w * i) / 7, 0);
          c.lineTo((w * (i + 1.5)) / 10, h);
          c.stroke();
        }
      }),
    });
    for (const [x, y, z, long] of [
      [0.052, 0.335, 0.0, 0.165],
      [0.088, 0.312, -0.015, 0.16],
    ]) {
      const bud = painted([0.043, 0.014, long], [x * s, y, z], pad, -0.15);
      bud.rotation.set(-0.12, -0.13 * s, -0.4 * s);
      g.add(bud);
    }
    return g;
  });
  const head = new THREE.Group();
  head.position.set(0, 0.25, 0.32);
  // The folded lip: a scoop on an arm, tucked under its chin.
  const lip = new THREE.Group();
  lip.position.set(0, -0.075, -0.01);
  const arm = new THREE.Group();
  arm.add(
    limb([V(0, 0, 0), V(0, -0.012, 0.09)], [0.026, 0.034], plain),
    painted([0.068, 0.024, 0.055], [0, -0.008, 0.115], shell("#b8a65a"), 0.2),
    both((s) =>
      curl(
        [
          V(0.055 * s, 0, 0.14),
          V(0.048 * s, 0.012, 0.18),
          V(0.01 * s, 0.014, 0.185),
        ],
        0.012,
        0.004,
        horn
      )
    )
  );
  lip.add(arm);
  head.add(
    painted([0.155, 0.08, 0.095], [0, 0, 0.02], skin),
    ball([0.075, 0.045, 0.05], [0, -0.012, 0.095], plain),
    eyes(
      [0.074, 0.07, 0.078],
      [0.118, 0.028, 0.055],
      new THREE.MeshPhysicalMaterial({
        color: "#2b3316",
        roughness: 0.1,
        clearcoat: 1,
      })
    ),
    both((s) =>
      limb(
        [
          V(0.045 * s, 0.03, 0.11),
          V(0.075 * s, 0.06, 0.18),
          V(0.1 * s, 0.05, 0.23),
        ],
        [0.009, 0.007, 0.004],
        horn
      )
    ),
    lip
  );
  const legMat = shell("#ffffff", {
    roughness: 0.5,
    clearcoat: 0.3,
    map: paint(64, (g, w, h) => {
      g.fillStyle = "#a5a052";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#5b5326";
      g.fillRect(0, h * 0.3, w, h * 0.16);
      g.fillRect(0, h * 0.68, w, h * 0.16);
    }),
  });
  const legs = legPairs(
    legsAt(0.21, 0.09, 0.023, 0.1, [
      [0.22, 0.28, 0.24],
      [0.15, 0.36, 0.04],
      [0.07, 0.37, -0.24],
    ]),
    legMat
  );
  return assemble({
    body: [
      tummy,
      painted([0.125, 0.1, 0.12], [0, 0.245, 0.09], skin),
      painted([0.095, 0.075, 0.075], [0, 0.25, 0.215], skin),
      buds,
      head,
    ],
    legs,
    anchors: {
      tail: [0, 0.27, -0.6],
      pads: [0.09, 0.36, -0.07],
      lip: [0.02, 0.16, 0.47],
    },
    tick: (t, motion) => {
      // In and out goes the water.
      const puff = Math.sin(t * 3.2);
      links.forEach((link, i) => {
        link.rotation.y =
          Math.sin(t * 1.5 - i * 0.45) * (0.02 + motion.walk * 0.05);
        link.rotation.x = i === 0 ? 0 : -0.012 + puff * 0.006;
      });
      tummy.scale.set(1 + puff * 0.025, 1 + puff * 0.04, 1);
      head.rotation.y = Math.sin(t * 0.8) * 0.14;
      // The lip pops out and back, now and then.
      const pop = Math.max(0, Math.sin(t * 0.9 + 3.6)) ** 24;
      arm.position.z = pop * 0.13;
    },
  });
}

// --------------------------------------------------------- water scorpion

export function waterscorpion(): BugModel {
  const brown = shell("#8d6238", { roughness: 0.55, clearcoat: 0.35 });
  const dark = shell("#4b3120", { roughness: 0.5, clearcoat: 0.35 });
  const red = shell("#b2502c", { roughness: 0.5 });
  const bark =
    (base: string, seed: number, over?: Painter): Painter =>
    (g, w, h) => {
      speckle(base, "rgba(48,28,14,0.4)", 520, seed)(g, w, h);
      const rand = rng(seed + 40);
      for (let i = 0; i < 26; i += 1) {
        g.fillStyle = i % 2 ? "rgba(206,160,98,0.3)" : "rgba(56,34,18,0.32)";
        g.beginPath();
        g.ellipse(
          rand() * w,
          rand() * h,
          w * (0.03 + rand() * 0.08),
          h * (0.02 + rand() * 0.05),
          rand() * 3,
          0,
          7
        );
        g.fill();
      }
      speckleOver(g, w, h, "rgba(226,184,124,0.6)", 300, seed + 1);
      over?.(g, w, h);
    };
  const back = painted(
    [0.2, 0.058, 0.36],
    [0, 0.135, -0.15],
    shell("#ffffff", {
      roughness: 0.55,
      clearcoat: 0.35,
      map: paint(
        512,
        bark("#a07445", 3, (g, w, h) => {
          // Folded wings, with veins like an old leaf's.
          g.strokeStyle = "rgba(42,24,12,0.85)";
          g.lineCap = "round";
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(w * 0.36, 0);
          g.lineTo(w * 0.5, h * 0.24);
          g.lineTo(w * 0.64, 0);
          g.moveTo(w * 0.5, h * 0.24);
          g.quadraticCurveTo(w * 0.52, h * 0.6, w * 0.7, h * 0.95);
          g.moveTo(w * 0.5, h * 0.42);
          g.lineTo(w * 0.32, h * 0.92);
          g.stroke();
          g.lineWidth = 2.6;
          for (const s of [-1, 1])
            for (let i = 0; i < 6; i += 1) {
              g.beginPath();
              g.moveTo(w * (0.5 + s * 0.05), h * (0.28 + i * 0.1));
              g.quadraticCurveTo(
                w * (0.5 + s * 0.2),
                h * (0.33 + i * 0.1),
                w * (0.5 + s * 0.42),
                h * (0.42 + i * 0.1)
              );
              g.stroke();
            }
        })
      ),
    }),
    0.04
  );
  const snorkel = new THREE.Group();
  snorkel.position.set(0, 0.135, -0.48);
  snorkel.add(
    both((s) =>
      curl(
        [
          V(0.011 * s, 0, 0.02),
          V(0.01 * s, 0.03, -0.2),
          V(0.007 * s, 0.1, -0.42),
        ],
        0.012,
        0.007,
        dark
      )
    )
  );
  const arms = ([1, -1] as const).map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(0.085 * s, 0.125, 0.33);
    const upper = limb(
      [
        V(0, 0, 0),
        V(0.07 * s, 0.012, 0.05),
        V(0.16 * s, 0.025, 0.17),
        V(0.17 * s, 0.03, 0.25),
      ],
      [0.028, 0.042, 0.046, 0.028],
      brown
    );
    const lower = new THREE.Group();
    lower.position.set(0.17 * s, 0.03, 0.255);
    lower.add(
      curl(
        [
          V(0, 0, 0),
          V(-0.06 * s, 0.01, 0.06),
          V(-0.14 * s, 0.01, 0.045),
          V(-0.185 * s, 0.008, -0.01),
        ],
        0.024,
        0.005,
        dark
      )
    );
    pivot.add(upper, lower);
    return { pivot, upper, lower, side: s };
  });
  const legs = legPairs(
    legsAt(0.12, 0.13, 0.017, 0.065, [
      [0.12, 0.34, 0.08],
      [0.0, 0.36, -0.2],
    ]),
    brown
  );
  return assemble({
    body: [
      ball([0.205, 0.035, 0.365], [0, 0.118, -0.15], red),
      back,
      painted(
        [0.155, 0.062, 0.115],
        [0, 0.145, 0.24],
        shell("#ffffff", {
          roughness: 0.6,
          clearcoat: 0.3,
          map: paint(256, bark("#8a623a", 8)),
        }),
        -0.2
      ),
      painted([0.068, 0.05, 0.065], [0, 0.145, 0.365], brown),
      eyes(0.032, [0.062, 0.16, 0.385]),
      limb([V(0, 0.13, 0.42), V(0, 0.095, 0.47)], [0.018, 0.007], dark),
      snorkel,
      ...arms.map((arm) => arm.pivot),
    ],
    legs,
    counted: [...arms.map((arm) => arm.upper), ...legs.map((leg) => leg.mesh)],
    anchors: {
      snorkel: [0, 0.23, -0.82],
      arms: [0.24, 0.21, 0.54],
      back: [0.07, 0.2, -0.16],
    },
    tick: (t, motion) => {
      snorkel.rotation.x = Math.sin(t * 0.9) * 0.06;
      snorkel.rotation.y = Math.sin(t * 0.7) * 0.05;
      // Its arms open a little and close again, very slowly.
      const open = 0.5 + 0.5 * Math.sin(t * 0.8);
      for (const { pivot, lower, side } of arms) {
        pivot.rotation.y = side * (0.05 * Math.sin(t * 0.6) - motion.shy * 0.3);
        lower.rotation.y = side * (0.1 + open * 0.45) * (1 - motion.shy);
      }
    },
  });
}

// ------------------------------------------------------------- springtail

export function springtail(): BugModel {
  const plum = "#7a2f5c";
  const gold = shell("#f3c766", { roughness: 0.4, clearcoat: 0.5 });
  const pale = shell("#f9e2a6", { roughness: 0.45, clearcoat: 0.4 });
  const mauve = shell("#9a5078", { roughness: 0.45, clearcoat: 0.4 });
  const jelly = (painter: Painter) =>
    shell("#ffffff", {
      roughness: 0.34,
      clearcoat: 0.7,
      map: paint(512, painter),
    });
  const pattern: Painter = (g, w, h) => {
    const c = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h / 2, w * 0.6);
    c.addColorStop(0, "#ffe08a");
    c.addColorStop(1, "#eeb04c");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = plum;
    const blob = (x: number, y: number, rx: number, ry: number, a = 0) => {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(w * (0.5 + s * x), h * y, w * rx, h * ry, s * a, 0, 7);
        g.fill();
      }
    };
    // Blotches either side, and a dark patch at the back, as on a real one.
    blob(0.13, 0.22, 0.045, 0.075, 0.3);
    blob(0.27, 0.32, 0.05, 0.11, 0.35);
    blob(0.13, 0.45, 0.05, 0.085, -0.2);
    blob(0.32, 0.56, 0.04, 0.1, 0.1);
    blob(0.18, 0.67, 0.055, 0.06, 0.4);
    blob(0.4, 0.4, 0.025, 0.12, 0.1);
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.84, w * 0.13, h * 0.06, 0, 0, 7);
    g.fill();
    g.fillRect(w * 0.47, h * 0.74, w * 0.06, h * 0.1);
  };
  const body = painted(
    [0.29, 0.275, 0.33],
    [0, 0.42, -0.14],
    jelly(pattern),
    -0.08
  );
  const head = new THREE.Group();
  head.position.set(0, 0.43, 0.27);
  const feelers = ([1, -1] as const).map((s) => {
    const feeler = new THREE.Group();
    feeler.position.set(0.075 * s, 0.13, 0.09);
    const parts = new THREE.Group();
    parts.add(
      limb(
        [V(0, 0, 0), V(0.05 * s, 0.09, 0.03), V(0.13 * s, 0.2, 0.05)],
        [0.02, 0.019, 0.017],
        gold
      ),
      limb(
        [
          V(0.13 * s, 0.2, 0.05),
          V(0.2 * s, 0.17, 0.17),
          V(0.24 * s, 0.11, 0.28),
        ],
        [0.018, 0.015, 0.008],
        mauve
      )
    );
    feeler.add(fuse(parts));
    return feeler;
  });
  head.add(
    painted(
      [0.185, 0.175, 0.15],
      [0, 0, 0],
      jelly((g, w, h) => {
        g.fillStyle = "#ffd980";
        g.fillRect(0, 0, w, h);
        g.fillStyle = plum;
        g.beginPath();
        g.ellipse(w * 0.5, h * 0.3, w * 0.05, h * 0.13, 0, 0, 7);
        g.fill();
      })
    ),
    // Each eye is a dark patch.
    eyes([0.05, 0.058, 0.045], [0.118, 0.055, 0.098]),
    ball([0.062, 0.05, 0.05], [0, -0.085, 0.112], pale),
    ball([0.02, 0.012, 0.012], [0, -0.085, 0.16], mauve, true),
    ...feelers
  );
  // The spring: a fork hinged at the back, folded forward underneath.
  const spring = new THREE.Group();
  spring.position.set(0, 0.19, -0.3);
  const fork = new THREE.Group();
  fork.add(
    limb([V(0, 0, 0), V(0, -0.075, 0.09)], [0.036, 0.033], mauve),
    both((s) =>
      limb(
        [
          V(0.016 * s, -0.075, 0.09),
          V(0.05 * s, -0.088, 0.23),
          V(0.036 * s, -0.08, 0.37),
        ],
        [0.023, 0.018, 0.008],
        mauve
      )
    )
  );
  spring.add(fuse(fork));
  const legs = legPairs(
    legsAt(0.22, 0.12, 0.024, 0.025, [
      [0.17, 0.21, 0.13],
      [0.07, 0.25, 0.0],
      [-0.04, 0.24, -0.13],
    ]),
    gold
  );
  return assemble({
    body: [
      body,
      ball([0.17, 0.12, 0.2], [0, 0.26, 0.02], pale),
      ball([0.09, 0.085, 0.08], [0, 0.41, -0.46], gold),
      // The sticky tube on its tummy.
      limb([V(0, 0.18, 0.11), V(0, 0.1, 0.125)], [0.036, 0.03], pale),
      hairs(
        70,
        0.0045,
        (_i, rand, root, way) => {
          const a = rand() * Math.PI * 2;
          const k = Math.sqrt(rand()) * 0.95;
          const x = Math.cos(a) * k;
          const z = Math.sin(a) * k;
          const y = Math.sqrt(1 - x * x - z * z);
          const f = 1 - 0.08 * z;
          root.set(x * 0.285 * f, 0.42 + y * 0.27 * f, -0.14 + z * 0.33);
          way.set(x, y, z - 0.35);
          return { length: 0.045 + rand() * 0.03, color: "#fff1c9" };
        },
        23
      ),
      head,
      spring,
    ],
    legs,
    anchors: {
      spring: [0.05, 0.13, -0.14],
      antenna: [0.21, 0.76, 0.42],
      tube: [0.03, 0.12, 0.14],
    },
    tick: (t, motion) => {
      feelers.forEach((feeler, i) => {
        feeler.rotation.x = Math.sin(t * 2.3 + i * 1.9) * 0.16;
        feeler.rotation.z = Math.sin(t * 1.7 + i) * 0.08;
      });
      head.rotation.z = Math.sin(t * 0.9) * 0.09;
      head.rotation.y = Math.sin(t * 0.6) * 0.12;
      // Startled: the spring is let go, and swings out behind.
      spring.rotation.x =
        motion.shy * 2.1 + Math.max(0, Math.sin(t * 1.2)) ** 30 * 0.12;
    },
  });
}
