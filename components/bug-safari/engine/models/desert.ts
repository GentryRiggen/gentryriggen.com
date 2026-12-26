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
  type Leg,
  type LegSpec,
  type Painter,
  type Vec,
} from "../kit";
import { ladybug } from "./beetles";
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
export function dungbeetle(): BugModel {
  return ladybug();
}
export function jewelbeetle(): BugModel {
  return ladybug();
}
export function whirligig(): BugModel {
  return ladybug();
}
export function waterboatman(): BugModel {
  return ladybug();
}
export function dragonflynymph(): BugModel {
  return ladybug();
}
export function waterscorpion(): BugModel {
  return ladybug();
}
export function springtail(): BugModel {
  return ladybug();
}
