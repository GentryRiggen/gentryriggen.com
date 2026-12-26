/** Hoppers, mantises, ants, spiders, the snail and the rest. */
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
  EYE_BLACK,
  type BugModel,
  type Leg,
  type LegSpec,
  type Painter,
  type Vec,
} from "../kit";

const V = (x: number, y: number, z: number): Vec => [x, y, z];

const speckle = (
  base: string,
  specks: string,
  n: number,
  seed = 2
): Painter => {
  return (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const rand = rng(seed);
    g.fillStyle = specks;
    for (let i = 0; i < n; i += 1) {
      const r = 1 + rand() * 3;
      g.fillRect(rand() * w, rand() * h, r, r);
    }
  };
};

/** The shared build of the grasshopper and the cricket. */
function hopper(o: {
  body: string;
  dark: string;
  wing: Painter;
  legSpot: string;
  headRound: number;
  antennaLength: number;
  eye: THREE.Material;
  stripe?: string;
  tails: boolean;
  anchors: Record<string, Vec>;
}): BugModel {
  const skin = shell(o.body, { roughness: 0.55, clearcoat: 0.35 });
  const trim = matte(o.dark, { roughness: 0.6 });
  const belly = matte("#ffffff", {
    roughness: 0.6,
    map: paint(
      128,
      (g, w, h) => {
        g.fillStyle = o.body;
        g.fillRect(0, 0, w, h);
        g.fillStyle = o.dark;
        for (let i = 0; i < 9; i += 1) g.fillRect(0, (h * i) / 9, w, h * 0.02);
      },
      256
    ),
  });
  const legs = legPairs(
    [
      {
        hip: V(0.08, 0.2, 0.26),
        joints: [
          V(0.13, 0.05, 0.07),
          V(0.18, -0.13, 0.12),
          V(0.21, -0.19, 0.17),
        ],
        radii: [0.022, 0.018, 0.012, 0.009],
      },
      {
        hip: V(0.09, 0.19, 0.13),
        joints: [
          V(0.15, 0.05, -0.02),
          V(0.2, -0.13, -0.05),
          V(0.24, -0.18, -0.06),
        ],
        radii: [0.022, 0.018, 0.012, 0.009],
      },
      {
        hip: V(0.1, 0.22, 0.02),
        joints: [
          V(0.1, 0.13, -0.16),
          V(0.13, 0.27, -0.34),
          V(0.17, 0.0, -0.44),
          V(0.19, -0.2, -0.54),
          V(0.2, -0.21, -0.43),
        ],
        radii: [0.05, 0.066, 0.024, 0.016, 0.013, 0.008],
      },
    ],
    skin
  );
  legs.slice(4).forEach((leg) => {
    leg.pivot.add(
      ball([0.026, 0.026, 0.026], [0.13 * leg.side, 0.27, -0.34], trim, true)
    );
  });
  const pronotum = painted(
    [0.115, 0.13, 0.13],
    [0, 0.27, 0.22],
    o.stripe
      ? shell("#ffffff", {
          roughness: 0.55,
          clearcoat: 0.35,
          map: paint(128, (g, w, h) => {
            g.fillStyle = o.body;
            g.fillRect(0, 0, w, h);
            g.fillStyle = o.stripe as string;
            g.fillRect(w * 0.16, 0, w * 0.07, h);
            g.fillRect(w * 0.77, 0, w * 0.07, h);
          }),
        })
      : skin
  );
  return assemble({
    body: [
      painted([0.1, 0.105, 0.36], [0, 0.22, -0.14], belly, 0.25),
      pronotum,
      ball(
        [0.095 * o.headRound, 0.12, 0.085 * o.headRound],
        [0, 0.26, 0.37],
        skin
      ),
      ball([0.055, 0.05, 0.04], [0, 0.18, 0.41], trim, true),
      eyes([0.032, 0.05, 0.036], [0.078 * o.headRound, 0.3, 0.4], o.eye),
      both((s) =>
        curl(
          [
            V(0.03 * s, 0.35, 0.43),
            V(0.09 * s, 0.46, 0.43 + o.antennaLength * 0.4),
            V(0.16 * s, 0.42, 0.43 + o.antennaLength),
          ],
          0.008,
          0.004,
          trim
        )
      ),
      ...(o.tails
        ? [
            both((s) =>
              limb(
                [V(0.04 * s, 0.22, -0.46), V(0.1 * s, 0.25, -0.62)],
                [0.012, 0.003],
                trim
              )
            ),
          ]
        : []),
    ],
    wings: wingPair({
      hinge: [0.045, 0.375, 0.14],
      outline: (s) => {
        s.moveTo(0, 0.04);
        s.bezierCurveTo(0.2, 0.09, 0.5, 0.08, 0.66, 0.0);
        s.bezierCurveTo(0.68, -0.06, 0.4, -0.12, 0, -0.06);
      },
      painter: o.wing,
      material: { roughness: 0.5 },
      rest: -0.06,
      fold: 1.5,
      roll: 0.75,
      mid: 0.5,
      flap: 0.6,
      speed: 12,
      textureSize: 256,
    }),
    legs,
    anchors: o.anchors,
    tick: (t) => {
      const twitch = Math.max(0, Math.sin(t * 0.8) - 0.9) * 6;
      pronotum.rotation.y = Math.sin(t * 40) * 0.01 * twitch;
    },
  });
}

export function grasshopper(): BugModel {
  return hopper({
    body: "#6fae2b",
    dark: "#3f6b17",
    stripe: "#d9e27a",
    wing: (g, w, h) => {
      veined("#86b13d", "rgba(60,90,20,0.8)")(g, w, h);
    },
    legSpot: "#c4452a",
    headRound: 1,
    antennaLength: 0.24,
    eye: new THREE.MeshPhysicalMaterial({ ...EYE_BLACK, color: "#5a2d14" }),
    tails: false,
    anchors: {
      legs: [0.24, 0.46, -0.3],
      eye: [0.1, 0.34, 0.42],
      mouth: [0.02, 0.17, 0.46],
    },
  });
}

export function cricket(): BugModel {
  return hopper({
    body: "#2b1a12",
    dark: "#120a07",
    wing: (g, w, h) => {
      veined("#5a3820", "rgba(20,10,5,0.9)")(g, w, h);
    },
    legSpot: "#5a3820",
    headRound: 1.18,
    antennaLength: 0.62,
    eye: new THREE.MeshPhysicalMaterial({ ...EYE_BLACK, color: "#241208" }),
    tails: true,
    anchors: {
      ear: [0.22, 0.22, 0.34],
      wing: [0.05, 0.4, -0.1],
      antenna: [0.14, 0.46, 0.8],
    },
  });
}

interface MantisLook {
  body: string;
  legs: THREE.Material;
  eye: THREE.MeshPhysicalMaterialParameters;
  eyeShape: Vec;
  petals: boolean;
  wing: Painter;
  anchors: Record<string, Vec>;
}

function mantisLike(o: MantisLook): BugModel {
  const skin = shell(o.body, { roughness: 0.55, clearcoat: 0.3 });
  const neckLength = o.petals ? 0.2 : 0.4;
  const front = new THREE.Group();
  front.position.set(0, 0.36, 0.02);
  front.rotation.x = o.petals ? -0.75 : -0.95;
  // The long neck (the thorax), grown along +z and tipped up.
  front.add(
    ball([0.042, 0.042, neckLength * 0.56], [0, 0, neckLength * 0.45], skin),
    ball([0.06, 0.05, 0.08], [0, 0, neckLength * 0.8], skin)
  );
  const head = new THREE.Group();
  head.position.set(0, 0.02, neckLength + 0.06);
  // Undo the tip so the face looks ahead.
  const faceTilt = -front.rotation.x * 0.8;
  head.add(
    painted([0.1, 0.05, 0.055], [0, 0.02, 0.02], skin, 0),
    ball([0.035, 0.06, 0.035], [0, -0.035, 0.045], skin, true),
    eyes(
      o.eyeShape,
      [0.088, 0.04, 0.03],
      new THREE.MeshPhysicalMaterial({ ...EYE_BLACK, ...o.eye })
    ),
    both((s) =>
      curl(
        [
          V(0.02 * s, 0.06, 0.04),
          V(0.06 * s, 0.17, 0.13),
          V(0.13 * s, 0.22, 0.26),
        ],
        0.006,
        0.003,
        skin
      )
    )
  );
  front.add(head);
  // The folded arms: up from the chest, back down, with little spines.
  const arms: THREE.Group[] = [1, -1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(0.05 * s, -0.03, neckLength * 0.78);
    arm.add(
      limb(
        [
          V(0, 0, 0),
          V(0.05 * s, -0.17, -0.02),
          V(0.045 * s, -0.12, 0.24),
          V(0.035 * s, -0.2, 0.04),
        ],
        [0.024, 0.026, 0.03, 0.01],
        skin
      )
    );
    for (let i = 0; i < 6; i += 1) {
      const z = 0.03 + i * 0.03;
      arm.add(
        limb(
          [V(0.047 * s, -0.16 + i * 0.006, z), V(0.043 * s, -0.19, z + 0.015)],
          [0.006, 0.001],
          skin
        )
      );
    }
    if (o.petals) {
      arm.add(ball([0.012, 0.06, 0.09], [0.055 * s, -0.17, 0.08], skin));
    }
    front.add(arm);
    return arm;
  });
  const specs: LegSpec[] = [0.03, -0.09].map((z, i) => ({
    hip: V(0.045, 0.32, z),
    joints: [
      V(0.2, 0.08, i === 0 ? 0.1 : -0.12),
      V(0.32, -0.28, i === 0 ? 0.2 : -0.26),
      V(0.37, -0.315, i === 0 ? 0.24 : -0.3),
    ],
    radii: [0.016, 0.013, 0.01, 0.007],
  }));
  const legs: Leg[] = legPairs(specs, o.legs);
  if (o.petals) {
    // Flat lobes that make each leg a petal.
    const petal = matte("#ffffff", {
      side: THREE.DoubleSide,
      map: paint(128, (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w, h);
        c.addColorStop(0, "#fff7fa");
        c.addColorStop(1, "#f29cc0");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
      }),
    });
    legs.forEach((leg, i) => {
      const lobe = painted([0.14, 0.012, 0.1], [0, 0, 0], petal);
      const back = i < 2 ? 0.05 : -0.06;
      lobe.position.set(0.11 * leg.side, 0.045, back);
      lobe.rotation.set(i < 2 ? 0.7 : -0.7, 0, 0.42 * leg.side);
      leg.pivot.add(lobe);
    });
  }
  const model = assemble({
    body: [
      painted(
        [o.petals ? 0.11 : 0.085, 0.085, o.petals ? 0.2 : 0.3],
        [0, 0.33, o.petals ? -0.22 : -0.26],
        skin,
        -0.12
      ),
      front,
    ],
    wings: wingPair({
      hinge: [0.03, 0.43, 0.0],
      outline: (s) => {
        s.moveTo(0, 0.03);
        s.bezierCurveTo(0.2, 0.14, 0.5, 0.13, 0.62, 0.0);
        s.bezierCurveTo(0.55, -0.08, 0.3, -0.1, 0, -0.05);
      },
      painter: o.wing,
      rest: -0.02,
      fold: 1.5,
      roll: 0.45,
      mid: 0.5,
      flap: 0.6,
      speed: 9,
      textureSize: 256,
    }),
    legs,
    anchors: o.anchors,
    tick: (t, motion) => {
      head.rotation.set(
        faceTilt + Math.sin(t * 0.7) * 0.08,
        Math.sin(t * 0.45) * 0.65,
        Math.sin(t * 0.8) * 0.12
      );
      front.rotation.y = Math.sin(t * 1.1) * 0.05;
      arms.forEach((arm, i) => {
        arm.rotation.x = Math.sin(t * 1.6 + i) * 0.06 - motion.shy * 0.5;
      });
    },
  });
  // The folded arms are its front legs: six in all.
  model.counted = [
    ...arms.map((arm) => arm.children[0] as THREE.Mesh),
    ...legs.map((leg) => leg.mesh),
  ];
  return model;
}

export function mantis(): BugModel {
  return mantisLike({
    body: "#7fbf3f",
    legs: shell("#6ba833", { roughness: 0.55, clearcoat: 0.3 }),
    eye: { color: "#b9d96a", roughness: 0.2 },
    eyeShape: [0.034, 0.042, 0.036],
    petals: false,
    wing: (g, w, h) => veined("#8ccb4a", "rgba(60,110,30,0.6)")(g, w, h),
    anchors: {
      arms: [0.1, 0.62, 0.4],
      eye: [0.1, 0.76, 0.3],
      wing: [0.05, 0.42, -0.35],
    },
  });
}

export function orchidmantis(): BugModel {
  return mantisLike({
    body: "#fbe4ee",
    legs: shell("#f7bfd6", { roughness: 0.6, clearcoat: 0.2 }),
    eye: { color: "#b56c9a", roughness: 0.2 },
    eyeShape: [0.03, 0.062, 0.032],
    petals: true,
    wing: (g, w, h) => {
      const c = g.createLinearGradient(0, 0, w, 0);
      c.addColorStop(0, "#ffffff");
      c.addColorStop(1, "#f6a9c9");
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
    },
    anchors: {
      legs: [0.2, 0.42, -0.16],
      eye: [0.1, 0.62, 0.3],
      arms: [0.08, 0.44, 0.34],
    },
  });
}

export function strider(): BugModel {
  const brown = matte("#3b2c1f", { roughness: 0.55 });
  const legs = legPairs(
    [
      {
        hip: V(0.035, 0.16, 0.2),
        joints: [V(0.07, -0.02, 0.09), V(0.08, -0.145, 0.17)],
        radii: [0.014, 0.012, 0.008],
      },
      {
        hip: V(0.05, 0.16, 0.06),
        joints: [V(0.32, 0.12, 0.2), V(0.62, -0.14, 0.42), V(0.7, -0.15, 0.48)],
        radii: [0.014, 0.011, 0.008, 0.006],
      },
      {
        hip: V(0.05, 0.16, 0.0),
        joints: [
          V(0.3, 0.1, -0.24),
          V(0.52, -0.14, -0.52),
          V(0.57, -0.15, -0.6),
        ],
        radii: [0.014, 0.011, 0.008, 0.006],
      },
    ],
    brown
  );
  return assemble({
    body: [
      painted(
        [0.062, 0.05, 0.3],
        [0, 0.17, -0.04],
        matte("#ffffff", {
          roughness: 0.5,
          map: paint(64, (g, w, h) => {
            g.fillStyle = "#4b3a2a";
            g.fillRect(0, 0, w, h);
            g.fillStyle = "#c9b58e";
            g.fillRect(0, 0, w * 0.14, h);
            g.fillRect(w * 0.86, 0, w * 0.14, h);
            g.fillStyle = "#241a12";
            for (let i = 0; i < 7; i += 1)
              g.fillRect(w * 0.14, h * (0.45 + i * 0.075), w * 0.72, 2);
          }),
        })
      ),
      ball([0.045, 0.04, 0.05], [0, 0.175, 0.29], brown, true),
      eyes(0.028, [0.045, 0.185, 0.29]),
      both((s) =>
        limb(
          [
            V(0.02 * s, 0.18, 0.33),
            V(0.06 * s, 0.22, 0.44),
            V(0.1 * s, 0.17, 0.52),
          ],
          [0.007, 0.007, 0.006],
          brown
        )
      ),
    ],
    legs,
    anchors: {
      foot: [0.68, 0.03, 0.5],
      middle: [0.38, 0.3, 0.28],
      front: [0.11, 0.1, 0.35],
    },
    tick: (t, motion) => {
      // The middle legs row together.
      for (const leg of legs.slice(2, 4)) {
        leg.pivot.rotation.y = Math.sin(t * 6) * 0.35 * motion.walk * leg.side;
        leg.pivot.rotation.z = 0;
      }
    },
  });
}

export function caddisfly(): BugModel {
  const stones = new THREE.Group();
  const rand = rng(21);
  const colors = [
    "#a58d6c",
    "#7d7467",
    "#c9b48c",
    "#5f6a63",
    "#94614a",
    "#d8cdb4",
    "#6f8290",
  ];
  const mats = colors.map((c) =>
    matte(c, { roughness: 0.6, flatShading: true })
  );
  const rock = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 150; i += 1) {
    const t = i / 150;
    const a = i * 2.399963;
    const r = 0.1 + 0.045 * t;
    const size = 0.024 + rand() * 0.024;
    const stone = new THREE.Mesh(rock, mats[Math.floor(rand() * mats.length)]);
    stone.position.set(
      Math.cos(a) * r,
      0.15 + Math.sin(a) * r,
      -0.5 + t * 0.72
    );
    stone.scale.set(
      size * (0.8 + rand() * 0.6),
      size,
      size * (0.8 + rand() * 0.6)
    );
    stone.rotation.set(rand() * 6, rand() * 6, rand() * 6);
    stone.castShadow = true;
    stones.add(stone);
  }
  stones.add(ball([0.11, 0.11, 0.38], [0, 0.15, -0.16], matte("#4c4132")));
  const skin = matte("#cbb27a", { roughness: 0.6 });
  const dark = shell("#5a3a1c", { roughness: 0.4 });
  const front = new THREE.Group();
  front.add(
    ball([0.08, 0.075, 0.1], [0, 0.14, 0.24], skin),
    ball([0.075, 0.07, 0.07], [0, 0.145, 0.34], dark),
    ball([0.062, 0.062, 0.06], [0, 0.145, 0.44], dark),
    eyes(0.017, [0.05, 0.165, 0.465])
  );
  const legs = legPairs(
    [0.38, 0.33, 0.28].map((z, i) => ({
      hip: V(0.05, 0.11, z),
      joints: [
        V(0.09, 0.0, [0.09, 0.05, 0.02][i]),
        V(0.13, -0.1, [0.17, 0.09, 0.02][i]),
      ],
      radii: [0.016, 0.013, 0.007],
    })),
    dark
  );
  const model = assemble({
    body: [fuse(stones), front],
    legs,
    anchors: {
      house: [0.08, 0.32, -0.15],
      head: [0.03, 0.22, 0.45],
      foot: [0.19, 0.04, 0.48],
    },
    tick: (t, motion) => {
      const tuck =
        motion.shy * 0.3 + Math.max(0, Math.sin(t * 0.9) - 0.85) * 0.6;
      front.position.z = -tuck;
      for (const leg of legs) leg.pivot.children[0].position.z = -tuck;
    },
  });
  return model;
}

export function pillbug(): BugModel {
  const plate = shell("#ffffff", {
    roughness: 0.42,
    clearcoat: 0.6,
    map: paint(128, (g, w, h) => {
      speckle("#59606b", "rgba(190,195,205,0.35)", 120)(g, w, h);
      g.fillStyle = "rgba(20,22,28,0.55)";
      g.fillRect(0, h * 0.66, w, h * 0.34);
      g.fillStyle = "rgba(205,212,222,0.5)";
      g.fillRect(0, h * 0.3, w, h * 0.05);
    }),
  });
  const dark = matte("#474c55");
  // Plates in a chain, so the whole bug can curl into a ball.
  const COUNT = 11;
  const links: THREE.Group[] = [];
  const chain = new THREE.Group();
  let parent: THREE.Object3D = chain;
  for (let i = 0; i < COUNT; i += 1) {
    const link = new THREE.Group();
    const t = i / (COUNT - 1);
    const width = 0.2 * Math.sqrt(1 - ((t - 0.47) * 1.62) ** 2) + 0.055;
    const geometry = new THREE.SphereGeometry(
      1,
      24,
      12,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.56
    );
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let v = 0; v < pos.count; v += 1) {
      uv.setXY(v, 0.5 + pos.getX(v) / 2, 0.5 + pos.getZ(v) / 2);
    }
    const mesh = new THREE.Mesh(geometry, plate);
    mesh.scale.set(width, width * 0.8, 0.088);
    mesh.position.y = -0.03;
    mesh.rotation.x = 0.16;
    mesh.castShadow = true;
    link.add(mesh);
    link.position.z = i === 0 ? 0.4 : -0.077;
    if (i === 0) link.position.y = 0.09;
    parent.add(link);
    parent = link;
    links.push(link);
  }
  const head = new THREE.Group();
  head.add(
    ball([0.085, 0.062, 0.05], [0, 0.025, 0.055], dark, true),
    eyes(0.016, [0.062, 0.055, 0.075]),
    both((s) =>
      limb(
        [
          V(0.045 * s, 0.03, 0.09),
          V(0.11 * s, 0.06, 0.16),
          V(0.13 * s, -0.03, 0.25),
        ],
        [0.012, 0.011, 0.007],
        dark
      )
    )
  );
  links[0].add(head);
  const legMat = matte("#8d8677");
  const legs: Leg[] = [];
  for (let i = 1; i <= 7; i += 1) {
    for (const side of [1, -1] as const) {
      const pivot = new THREE.Group();
      pivot.position.set(0.09 * side, -0.01, 0);
      const mesh = limb(
        [V(0, 0, 0), V(0.08 * side, -0.02, 0), V(0.115 * side, -0.082, 0.02)],
        [0.012, 0.01, 0.005],
        legMat
      );
      pivot.add(mesh);
      links[i].add(pivot);
      legs.push({
        pivot,
        side,
        phase: (i * 0.17 + (side === 1 ? 0 : 0.5)) % 1,
        mesh,
      });
    }
  }
  const model = assemble({
    body: [chain],
    anchors: {
      armor: [0.08, 0.26, 0.02],
      legs: [0.21, 0.03, 0.05],
      antenna: [0.13, 0.1, 0.64],
    },
    tick: (_t, motion) => {
      const k = motion.shy;
      links.forEach((link, i) => {
        if (i > 0) link.rotation.x = -0.6 * k;
      });
      chain.position.set(0, 0.24 * k, 0);
      head.rotation.x = k * 0.9;
      head.scale.setScalar(1 - k * 0.5);
      for (const leg of legs) leg.pivot.scale.setScalar(1 - k * 0.7);
    },
  });
  // The legs ride on the plates, not on the root.
  model.legs = legs;
  return model;
}

/** A garden snail's flat coil; `spire` is how far the point sticks out. */
function coiled(spire: number): THREE.BufferGeometry {
  // The shell is one tube, growing as it winds outwards.
  const TURNS = 3.1;
  const RINGS = 150;
  const SIDES = 18;
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= RINGS; i += 1) {
    const t = i / RINGS;
    const a = t * TURNS * Math.PI * 2;
    const r = 0.012 + 0.2 * t ** 1.5;
    const tube = 0.02 + 0.135 * t ** 1.45;
    const lean = spire * (1 - t) ** 1.2;
    for (let j = 0; j <= SIDES; j += 1) {
      const b = (j / SIDES) * Math.PI * 2;
      const out = r + Math.cos(b) * tube;
      pos.push(
        lean + Math.sin(b) * tube * 0.95,
        -Math.cos(a) * out,
        Math.sin(a) * out
      );
      uv.push(j / SIDES, t);
    }
  }
  for (let i = 0; i < RINGS; i += 1)
    for (let j = 0; j < SIDES; j += 1) {
      const a = i * (SIDES + 1) + j;
      const b = a + SIDES + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A sea snail's shell: a fat cone of coils ending in a wide mouth. It comes
 * placed for a crab to wear: the mouth at the origin facing forward, the
 * coils over the back, the point up, back and to one side.
 */
function seaShell(): THREE.BufferGeometry {
  const TURNS = 4.6;
  const RINGS = 230;
  const SIDES = 28;
  const forward = new THREE.Vector3(0, 0.32, 0.95).normalize();
  const spire = new THREE.Vector3(-0.62, 0.78, -0.5);
  spire.addScaledVector(forward, -spire.dot(forward)).normalize();
  const out = new THREE.Vector3().crossVectors(forward, spire);
  if (out.y > 0) out.negate();
  const mouth = new THREE.Vector3();
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const at = new THREE.Vector3();
  const side = new THREE.Vector3();
  const p = new THREE.Vector3();
  const place = (t: number) => {
    const a = (t - 1) * TURNS * Math.PI * 2;
    // Each coil is nearly twice the one before.
    const g = 1.92 ** (TURNS * (t - 1));
    side
      .copy(out)
      .multiplyScalar(Math.cos(a))
      .addScaledVector(forward, Math.sin(a));
    at.copy(side)
      .multiplyScalar(0.165 * g)
      .addScaledVector(spire, 0.62 * (1 - g));
    return { a, g };
  };
  place(1);
  mouth.copy(at);
  for (let i = 0; i <= RINGS; i += 1) {
    const t = i / RINGS;
    const { a, g } = place(t);
    // The lip flares a little where the crab comes out.
    const lip = 1 + 0.16 * THREE.MathUtils.smoothstep(t, 0.965, 1);
    const ridge = 1 + 0.018 * Math.sin(a * 13);
    for (let j = 0; j <= SIDES; j += 1) {
      const b = (j / SIDES) * Math.PI * 2;
      // Blunt knobs along the shoulder of each coil.
      const shoulder = Math.exp(-(((b - 0.9) / 0.34) ** 2));
      const knob = 1 + shoulder * (0.07 + 0.09 * Math.max(0, Math.sin(a * 5)));
      const r = 0.205 * g * lip * ridge * knob;
      p.copy(at)
        .addScaledVector(side, Math.cos(b) * r)
        .addScaledVector(spire, Math.sin(b) * r * 1.12)
        .sub(mouth);
      pos.push(p.x, p.y, p.z);
      uv.push(j / SIDES, t);
    }
  }
  for (let i = 0; i < RINGS; i += 1)
    for (let j = 0; j < SIDES; j += 1) {
      const a = i * (SIDES + 1) + j;
      const b = a + SIDES + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function hermitcrab(): BugModel {
  const skin = shell("#ffffff", {
    roughness: 0.45,
    clearcoat: 0.4,
    map: paint(128, speckle("#d9572f", "rgba(255,214,170,0.75)", 260, 5)),
  });
  const purple = shell("#ffffff", {
    roughness: 0.4,
    clearcoat: 0.5,
    map: paint(128, speckle("#8a5bb0", "rgba(240,225,255,0.6)", 160, 9)),
  });
  // The borrowed house: an empty sea snail's shell, carried behind.
  const house = new THREE.Mesh(
    seaShell(),
    shell("#ffffff", {
      side: THREE.DoubleSide,
      roughness: 0.42,
      clearcoat: 0.35,
      map: paint(
        256,
        (g, w, h) => {
          g.fillStyle = "#efd9b4";
          g.fillRect(0, 0, w, h);
          // Bands that wind with the coils, broken into flecks.
          const rand = rng(16);
          for (const [x, wide, color] of [
            [0.04, 0.07, "164,84,44"],
            [0.2, 0.05, "196,120,66"],
            [0.34, 0.09, "150,74,40"],
            [0.86, 0.06, "184,104,58"],
          ] as const)
            for (let y = 0; y < h; y += 7) {
              g.fillStyle = `rgba(${color},${0.35 + rand() * 0.5})`;
              g.fillRect(
                w * (x + (rand() - 0.5) * 0.025),
                y,
                w * wide * (0.6 + rand() * 0.6),
                3 + rand() * 6
              );
            }
          for (let i = 0; i < 260; i += 1) {
            g.fillStyle = `rgba(120,66,34,${0.05 + rand() * 0.12})`;
            g.fillRect(0, rand() * h, w, 1 + rand() * 2.5);
          }
        },
        2048
      ),
    })
  );
  house.castShadow = true;
  house.receiveShadow = true;
  const carried = new THREE.Group();
  carried.add(house);
  carried.position.set(0, 0.27, 0.1);
  // Its soft back end, going into the mouth of the shell.
  const tail = matte("#dd7a55", { roughness: 0.5 });
  const back = new THREE.Group();
  back.add(
    ball([0.1, 0.085, 0.17], [0, -0.045, 0.02], tail),
    ball([0.13, 0.12, 0.14], [0.01, -0.02, -0.12], tail)
  );
  carried.add(back);

  const front = new THREE.Group();
  front.position.set(0, 0.2, 0.2);
  front.add(
    painted([0.12, 0.09, 0.2], [0, 0.02, 0.02], skin, 0.15),
    both((s) =>
      curl(
        [
          V(0.03 * s, 0.05, 0.17),
          V(0.045 * s, 0.13, 0.22),
          V(0.05 * s, 0.19, 0.24),
        ],
        0.016,
        0.013,
        skin
      )
    ),
    both((s) =>
      ball(
        0.028,
        [0.051 * s, 0.205, 0.245],
        new THREE.MeshPhysicalMaterial(EYE_BLACK),
        true
      )
    ),
    both((s) =>
      ball(
        0.008,
        [0.06 * s, 0.216, 0.268],
        new THREE.MeshBasicMaterial({ color: "#fff" }),
        true
      )
    )
  );
  const feelers = both((s) =>
    curl(
      [V(0.06 * s, 0.03, 0.17), V(0.13 * s, 0.14, 0.36), V(0.2 * s, 0.1, 0.56)],
      0.009,
      0.003,
      skin
    )
  );
  front.add(feelers);

  // The left claw is the big one: it's the front door.
  const claws = ([1, -1] as const).map((s) => {
    const k = s === 1 ? 1.25 : 0.85;
    const mat = s === 1 ? purple : skin;
    const claw = new THREE.Group();
    const hand = ball(
      [0.075 * k, 0.065 * k, 0.11 * k],
      [0.07 * s, -0.05, 0.27],
      mat
    );
    const top = ball(
      [0.03 * k, 0.026 * k, 0.085 * k],
      [0.1 * s, -0.025, 0.27 + 0.14 * k],
      mat
    );
    top.rotation.y = -0.25 * s;
    const under = ball(
      [0.026 * k, 0.022 * k, 0.07 * k],
      [0.035 * s, -0.06, 0.27 + 0.13 * k],
      mat
    );
    under.rotation.y = 0.3 * s;
    claw.add(
      limb(
        [V(0, 0, 0), V(0.09 * s, -0.02, 0.1), V(0.075 * s, -0.05, 0.22)],
        [0.036, 0.042, 0.04],
        mat
      ),
      hand,
      top,
      under
    );
    const arm = new THREE.Group();
    arm.position.set(0.08 * s, -0.01, 0.1);
    arm.add(fuse(claw));
    front.add(arm);
    return arm;
  });

  const legs = legPairs(
    [0.24, 0.12].map((z, i) => ({
      hip: V(0.09, 0.19, z),
      joints: [
        V(0.17, 0.09, i ? -0.02 : 0.08),
        V(0.31, -0.06, i ? -0.03 : 0.15),
        V(0.37, -0.185, i ? 0 : 0.2),
      ],
      radii: [0.034, 0.03, 0.022, 0.006],
    })),
    skin
  );
  const model = assemble({
    body: [carried, front],
    legs,
    anchors: {
      shell: [0.1, 0.6, -0.06],
      claw: [0.2, 0.2, 0.62],
      eye: [0.05, 0.42, 0.46],
    },
    tick: (t, motion) => {
      // Scared: everything slips back into the shell, big claw last.
      const k = motion.shy;
      front.position.z = 0.2 - k * 0.2;
      front.position.y = 0.2 + k * 0.05;
      front.scale.setScalar(1 - k * 0.5);
      back.scale.setScalar(1 - k * 0.45);
      back.position.z = -0.1 * k;
      for (const leg of legs) leg.pivot.scale.setScalar(1 - k * 0.75);
      carried.position.y =
        0.27 - k * 0.03 + Math.sin(t * 5) * 0.012 * motion.walk;
      carried.rotation.z = Math.sin(t * 2.6) * 0.05 * motion.walk;
      feelers.rotation.x = Math.sin(t * 3.1) * 0.1;
      claws.forEach((claw, i) => {
        claw.rotation.y = Math.sin(t * 1.3 + i * 2) * 0.12;
        claw.rotation.x = Math.sin(t * 1.7 + i) * 0.07;
      });
    },
  });
  model.counted = [
    ...claws.map((claw) => claw.children[0].children[0] as THREE.Mesh),
    ...legs.map((leg) => leg.mesh),
  ];
  return model;
}

export function snail(): BugModel {
  const skin = matte("#ffffff", {
    roughness: 0.35,
    map: paint(128, speckle("#b99a6b", "rgba(100,76,44,0.55)", 700, 8)),
  });
  const geometry = coiled(0.13);
  const house = new THREE.Mesh(
    geometry,
    shell("#ffffff", {
      side: THREE.DoubleSide,
      roughness: 0.4,
      map: paint(
        128,
        (g, w, h) => {
          const c = g.createLinearGradient(0, h, 0, 0);
          c.addColorStop(0, "#6d3f1c");
          c.addColorStop(1, "#d9a55c");
          g.fillStyle = c;
          g.fillRect(0, 0, w, h);
          g.fillStyle = "rgba(92,48,18,0.75)";
          g.fillRect(w * 0.1, 0, w * 0.1, h);
          g.fillRect(w * 0.3, 0, w * 0.07, h);
          g.fillRect(w * 0.62, 0, w * 0.1, h);
          const rand = rng(6);
          for (let i = 0; i < 110; i += 1) {
            g.fillStyle = `rgba(70,34,10,${0.08 + rand() * 0.22})`;
            g.fillRect(0, rand() * h, w, 2 + rand() * 4);
          }
        },
        1024
      ),
    })
  );
  house.castShadow = true;
  house.receiveShadow = true;
  house.position.set(-0.04, 0.4, -0.1);
  house.rotation.x = -0.5;
  const foot = painted([0.13, 0.075, 0.5], [0, 0.05, 0.0], skin, 0.06);
  const neck = curl(
    [V(0, 0.07, -0.12), V(0, 0.08, 0.12), V(0, 0.13, 0.34), V(0, 0.2, 0.5)],
    0.1,
    0.085,
    skin
  );
  const head = new THREE.Group();
  head.position.set(0, 0.2, 0.5);
  head.add(ball([0.09, 0.085, 0.1], [0, 0, 0.02], skin));
  const stalks = [1, -1].map((s) => {
    const stalk = new THREE.Group();
    stalk.position.set(0.045 * s, 0.05, 0.05);
    stalk.add(
      curl(
        [V(0, 0, 0), V(0.03 * s, 0.13, 0.06), V(0.06 * s, 0.25, 0.1)],
        0.024,
        0.016,
        skin
      ),
      ball(
        0.03,
        [0.062 * s, 0.265, 0.105],
        new THREE.MeshPhysicalMaterial(EYE_BLACK),
        true
      ),
      ball(
        0.009,
        [0.075 * s, 0.285, 0.124],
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
        [V(0.035 * s, -0.03, 0.09), V(0.06 * s, -0.05, 0.17)],
        0.016,
        0.012,
        skin
      )
    )
  );
  return assemble({
    body: [foot, neck, house, head],
    anchors: {
      eye: [0.11, 0.52, 0.66],
      shell: [0.15, 0.5, -0.12],
      foot: [0.13, 0.05, 0.05],
    },
    tick: (t, motion) => {
      const stretch = Math.sin(t * 2.2) * 0.04 * motion.walk;
      foot.scale.set(1 - stretch, 1, 1 + stretch);
      house.position.y = 0.4 + Math.sin(t * 2.2) * 0.012 * motion.walk;
      head.rotation.y = Math.sin(t * 0.6) * 0.3;
      stalks.forEach((stalk, i) => {
        const pull = Math.max(0, Math.sin(t * 0.7 + i * 2.4) - 0.8) * 3.4;
        stalk.scale.setScalar(
          Math.max(0.18, 1 - pull * 0.6 - motion.shy * 0.8)
        );
        stalk.rotation.x = Math.sin(t * 1.1 + i) * 0.16;
      });
    },
  });
}

function eightLegs(
  y: number,
  x: number,
  reach: number,
  thick: number,
  lift: number
): LegSpec[] {
  const angles = [1.05, 0.38, -0.35, -1.0];
  const lengths = [1.05, 0.85, 0.85, 1.1];
  return angles.map((a, i) => {
    const r = reach * lengths[i];
    const c = Math.cos(a);
    const s = Math.sin(a);
    return {
      hip: V(x * (0.7 + 0.3 * c), y, 0.1 + s * 0.11),
      joints: [
        V(c * r * 0.42, lift, s * r * 0.42),
        V(c * r * 0.74, -y * 0.35, s * r * 0.74),
        V(c * r, -y + thick * 0.3, s * r),
      ],
      radii: [thick * 1.1, thick, thick * 0.75, thick * 0.42],
    };
  });
}

export function jumpingspider(): BugModel {
  const fur = matte("#1f1c1e", { roughness: 1 });
  const legMat = matte("#ffffff", { roughness: 0.95, color: "#3a3436" });
  const jaws = shell("#1fae7d", {
    metalness: 0.6,
    roughness: 0.22,
    iridescence: 1,
  });
  const legs = legPairs(eightLegs(0.17, 0.15, 0.42, 0.036, 0.1), legMat);
  // White cuffs on the legs.
  legs.forEach((leg, i) => {
    const a = [1.05, 0.38, -0.35, -1.0][Math.floor(i / 2)];
    const r = 0.42 * [1.05, 0.85, 0.85, 1.1][Math.floor(i / 2)] * 0.8;
    const cuff = fuzz(
      [0.034, 0.034, 0.034],
      [Math.cos(a) * r * leg.side, -0.09, Math.sin(a) * r],
      60,
      0.03,
      () => "#efe9e0",
      i + 1,
      0.005
    );
    leg.pivot.add(cuff);
  });
  const palps = both((s) => {
    const g = new THREE.Group();
    g.add(
      limb(
        [
          V(0.09 * s, 0.17, 0.36),
          V(0.11 * s, 0.13, 0.46),
          V(0.07 * s, 0.07, 0.5),
        ],
        [0.02, 0.022, 0.018],
        legMat
      ),
      fuzz(
        [0.022, 0.03, 0.022],
        [0.08 * s, 0.09, 0.495],
        50,
        0.03,
        () => "#f3eee6",
        9,
        0.004
      )
    );
    return g;
  });
  const front = new THREE.Group();
  const eyeMat = new THREE.MeshPhysicalMaterial(EYE_BLACK);
  front.add(
    ball([0.17, 0.15, 0.2], [0, 0.24, 0.17], fur),
    fuzz(
      [0.165, 0.145, 0.195],
      [0, 0.24, 0.17],
      1100,
      0.045,
      (x, y, z) =>
        z > 0.75 && y > 0.32
          ? "#e8792c"
          : Math.abs(x) > 0.8
            ? "#8b8580"
            : "#2a2628",
      11
    ),
    // The two great front eyes, two beside them, and four more behind.
    eyes(0.056, [0.058, 0.265, 0.345], eyeMat),
    eyes(0.03, [0.128, 0.29, 0.305], eyeMat),
    eyes(0.014, [0.135, 0.335, 0.21], eyeMat),
    eyes(0.026, [0.125, 0.345, 0.1], eyeMat),
    both((s) => ball([0.034, 0.062, 0.034], [0.036 * s, 0.155, 0.36], jaws))
  );
  return assemble({
    body: [
      ball([0.17, 0.155, 0.22], [0, 0.23, -0.2], fur),
      fuzz(
        [0.165, 0.15, 0.215],
        [0, 0.23, -0.2],
        1700,
        0.055,
        (x, y, z) => {
          const middle = Math.hypot(x, (z + 0.05) * 1.3) < 0.34 && y > 0;
          const side =
            y > 0 &&
            (Math.hypot(Math.abs(x) - 0.5, z + 0.55) < 0.2 ||
              (z > 0.72 && z < 0.9));
          return middle || side ? "#fff4e2" : "#221e20";
        },
        12
      ),
      front,
      palps,
    ],
    legs,
    anchors: {
      eye: [0.06, 0.3, 0.4],
      mouth: [0.03, 0.13, 0.4],
      legs: [0.24, 0.29, 0.36],
    },
    tick: (t, motion) => {
      front.rotation.y = Math.sin(t * 0.8) * 0.18;
      front.rotation.z = Math.sin(t * 1.3) * 0.08;
      palps.position.y = Math.abs(Math.sin(t * 5)) * 0.018;
      // A wave hello with the front legs, now and then.
      const wave =
        Math.max(0, Math.sin(t * 0.5) - 0.75) * 4 * (1 - motion.walk);
      for (const leg of legs.slice(0, 2)) {
        leg.pivot.rotation.z += wave * 0.9 * leg.side;
      }
    },
  });
}

export function orbweaver(): BugModel {
  const legMat = matte("#ffffff", {
    roughness: 0.8,
    map: paint(
      16,
      (g, w, h) => {
        for (let i = 0; i < 4; i += 1) {
          g.fillStyle = i % 2 ? "#5b2f14" : "#dfa85c";
          g.fillRect(0, (h * i) / 4, w, h / 4 + 1);
        }
      },
      64
    ),
  });
  const back: Painter = (g, w, h) => {
    const c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6);
    c.addColorStop(0, "#e59a3a");
    c.addColorStop(1, "#9a4e1a");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#6b3110";
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.95);
    for (const s of [1, -1]) {
      const at = (y: number, x: number) => g.lineTo(w * (0.5 + s * x), h * y);
      const rows = [
        [0.82, 0.12],
        [0.72, 0.09],
        [0.6, 0.19],
        [0.5, 0.14],
        [0.36, 0.27],
        [0.22, 0.2],
      ];
      for (const [y, x] of s === 1 ? rows : [...rows].reverse()) at(y, x);
    }
    g.fill();
    g.fillStyle = "#fff3d0";
    for (const [x, y, r] of [
      [0.5, 0.26, 0.035],
      [0.5, 0.4, 0.03],
      [0.5, 0.53, 0.026],
      [0.38, 0.33, 0.026],
      [0.62, 0.33, 0.026],
      [0.43, 0.63, 0.02],
      [0.57, 0.63, 0.02],
    ]) {
      g.beginPath();
      g.ellipse(w * x, h * y, w * r, h * r * 1.4, 0, 0, 7);
      g.fill();
    }
  };
  const tan = matte("#a9672c", { roughness: 0.9 });
  return assemble({
    body: [
      painted(
        [0.23, 0.21, 0.26],
        [0, 0.27, -0.2],
        matte("#ffffff", { roughness: 0.6, map: paint(512, back) }),
        0.12
      ),
      fuzz(
        [0.22, 0.2, 0.25],
        [0, 0.27, -0.2],
        420,
        0.045,
        () => "#f0c890",
        4,
        0.0035
      ),
      ball([0.105, 0.085, 0.14], [0, 0.21, 0.14], tan),
      fuzz(
        [0.1, 0.08, 0.135],
        [0, 0.21, 0.14],
        300,
        0.035,
        () => "#e8bd84",
        5,
        0.0035
      ),
      eyes(0.016, [0.022, 0.265, 0.265]),
      eyes(0.013, [0.024, 0.235, 0.275]),
      eyes(0.012, [0.062, 0.25, 0.25]),
      eyes(0.012, [0.064, 0.228, 0.252]),
      both((s) =>
        limb(
          [
            V(0.05 * s, 0.17, 0.25),
            V(0.08 * s, 0.19, 0.33),
            V(0.06 * s, 0.13, 0.39),
          ],
          [0.016, 0.015, 0.011],
          tan
        )
      ),
    ],
    legs: legPairs(eightLegs(0.2, 0.1, 0.62, 0.024, 0.2), legMat),
    anchors: {
      body: [0.08, 0.5, -0.2],
      legs: [0.22, 0.42, 0.43],
      eye: [0.02, 0.28, 0.29],
    },
  });
}

export function stickinsect(): BugModel {
  const bark = matte("#ffffff", {
    roughness: 0.9,
    map: paint(
      64,
      (g, w, h) => {
        speckle("#8a6b42", "rgba(60,42,22,0.6)", 900, 3)(g, w, h);
        g.fillStyle = "rgba(120,140,70,0.35)";
        for (let i = 0; i < 6; i += 1) g.fillRect(0, h * (i / 6), w, h * 0.05);
      },
      512
    ),
  });
  const spine: Vec[] = [
    V(0, 0.3, 0.4),
    V(0, 0.31, 0.28),
    V(0, 0.3, 0.1),
    V(0, 0.3, -0.08),
    V(0, 0.29, -0.24),
    V(0, 0.28, -0.4),
    V(0, 0.27, -0.52),
  ];
  const swayer = new THREE.Group();
  swayer.add(
    limb(spine, [0.024, 0.026, 0.028, 0.026, 0.024, 0.02, 0.012], bark),
    ball([0.03, 0.028, 0.05], [0, 0.3, 0.45], bark),
    eyes(0.013, [0.025, 0.312, 0.465]),
    both((s) =>
      curl(
        [
          V(0.012 * s, 0.31, 0.49),
          V(0.05 * s, 0.35, 0.66),
          V(0.1 * s, 0.34, 0.86),
        ],
        0.007,
        0.003,
        bark
      )
    ),
    ...[
      [0.02, 0.32, 0.2],
      [-0.022, 0.31, 0.0],
      [0.018, 0.31, -0.3],
    ].map((p) => ball([0.014, 0.014, 0.018], p as unknown as Vec, bark, true))
  );
  return assemble({
    body: [swayer],
    legs: legPairs(
      [
        {
          hip: V(0.02, 0.3, 0.36),
          joints: [
            V(0.12, 0.08, 0.2),
            V(0.24, -0.16, 0.36),
            V(0.27, -0.295, 0.42),
          ],
          radii: [0.014, 0.012, 0.009, 0.006],
        },
        {
          hip: V(0.022, 0.3, 0.12),
          joints: [
            V(0.24, 0.12, 0.04),
            V(0.4, -0.18, 0.08),
            V(0.44, -0.295, 0.09),
          ],
          radii: [0.014, 0.012, 0.009, 0.006],
        },
        {
          hip: V(0.022, 0.3, -0.06),
          joints: [
            V(0.24, 0.12, -0.16),
            V(0.4, -0.18, -0.32),
            V(0.44, -0.295, -0.36),
          ],
          radii: [0.014, 0.012, 0.009, 0.006],
        },
      ],
      bark
    ),
    anchors: {
      body: [0.02, 0.35, -0.25],
      legs: [0.26, 0.4, -0.02],
      head: [0.02, 0.36, 0.47],
    },
    tick: (t) => {
      swayer.rotation.z = Math.sin(t * 1.7) * 0.07;
      swayer.position.x = Math.sin(t * 1.7) * 0.02;
    },
  });
}

export function cicada(): BugModel {
  const back = shell("#ffffff", {
    roughness: 0.4,
    clearcoat: 0.6,
    map: paint(256, (g, w, h) => {
      g.fillStyle = "#1f2a1c";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#6fa04a";
      g.beginPath();
      g.ellipse(w * 0.3, h * 0.45, w * 0.1, h * 0.3, 0.3, 0, 7);
      g.ellipse(w * 0.7, h * 0.45, w * 0.1, h * 0.3, -0.3, 0, 7);
      g.fill();
      g.fillRect(0, h * 0.86, w, h * 0.06);
    }),
  });
  const belly = shell("#ffffff", {
    roughness: 0.45,
    clearcoat: 0.5,
    map: paint(128, (g, w, h) => {
      g.fillStyle = "#23261d";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#8a9a5a";
      for (let i = 0; i < 8; i += 1) g.fillRect(0, h * (i / 8), w, h * 0.018);
    }),
  });
  const dark = shell("#2a3320", { roughness: 0.5 });
  const wing = (length: number, z: number, y: number, fold: number) =>
    wingPair({
      hinge: [0.12, y, z],
      outline: (s) => {
        s.moveTo(0, 0.03);
        s.bezierCurveTo(length * 0.3, 0.16, length * 0.8, 0.13, length, -0.03);
        s.bezierCurveTo(length * 0.95, -0.16, length * 0.4, -0.18, 0, -0.06);
      },
      painter: (g, w, h) => {
        veined("rgba(240,245,230,0.42)", "rgba(70,100,40,0.95)")(g, w, h);
        g.strokeStyle = "#7da24a";
        g.lineWidth = h * 0.05;
        g.beginPath();
        g.moveTo(0, h * 0.35);
        g.bezierCurveTo(w * 0.3, 0, w * 0.8, h * 0.02, w, h * 0.42);
        g.stroke();
      },
      material: { roughness: 0.06, iridescence: 0.7 },
      rest: -0.1,
      fold,
      roll: 0.7,
      mid: 0.2,
      flap: 0.6,
      speed: 15,
    });
  const belly3 = painted([0.17, 0.14, 0.28], [0, 0.2, -0.17], belly, 0.3);
  return assemble({
    body: [
      belly3,
      painted([0.2, 0.15, 0.2], [0, 0.24, 0.14], back),
      painted([0.2, 0.1, 0.075], [0, 0.23, 0.34], back),
      ball([0.07, 0.07, 0.05], [0, 0.19, 0.4], dark, true),
      eyes(
        [0.05, 0.05, 0.05],
        [0.19, 0.25, 0.35],
        new THREE.MeshPhysicalMaterial({ ...EYE_BLACK, color: "#a5301e" })
      ),
      ...[
        [0, 0.335, 0.35],
        [0.028, 0.325, 0.33],
        [-0.028, 0.325, 0.33],
      ].map((p) =>
        ball(
          0.012,
          p as unknown as Vec,
          shell("#e0402a", { roughness: 0.1 }),
          true
        )
      ),
      both((s) =>
        limb(
          [V(0.06 * s, 0.25, 0.41), V(0.1 * s, 0.29, 0.5)],
          [0.007, 0.002],
          dark
        )
      ),
    ],
    wings: [...wing(0.82, 0.2, 0.36, 1.36), ...wing(0.5, 0.1, 0.33, 1.3)],
    legs: legPairs(
      [0.24, 0.12, 0.0].map((z, i) => ({
        hip: V(0.1, 0.14, z),
        joints: [
          V(0.13, 0.01, [0.09, 0.02, -0.06][i]),
          V(0.19, -0.125, [0.13, 0.03, -0.1][i]),
        ],
        radii: [0.022, 0.018, 0.009],
      })),
      dark
    ),
    anchors: {
      eye: [0.2, 0.31, 0.36],
      wing: [0.26, 0.26, -0.4],
      body: [0.17, 0.2, -0.02],
    },
    tick: (t) => {
      const sing = Math.sin(t * 0.9) > 0.4 ? 1 : 0;
      belly3.scale.x = 1 + Math.sin(t * 60) * 0.012 * sing;
    },
  });
}

export function leafcutter(): BugModel {
  const skin = matte("#ffffff", {
    roughness: 0.55,
    map: paint(64, speckle("#a8481e", "rgba(80,25,8,0.4)", 150, 4)),
  });
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.34, 0.02, 0.5, 0.3, 0.36, 0.56);
  leafShape.bezierCurveTo(0.24, 0.66, 0.1, 0.56, -0.02, 0.62);
  leafShape.bezierCurveTo(-0.26, 0.64, -0.4, 0.4, -0.3, 0.2);
  leafShape.bezierCurveTo(-0.22, 0.06, -0.1, 0.0, 0, 0);
  const leafGeometry = new THREE.ShapeGeometry(leafShape, 20);
  const p = leafGeometry.attributes.position;
  const uv = leafGeometry.attributes.uv;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    uv.setXY(i, x + 0.5, y / 0.66);
    p.setZ(i, Math.sin(x * 5) * 0.03 + y * y * 0.1);
  }
  leafGeometry.computeVertexNormals();
  const leaf = new THREE.Mesh(
    leafGeometry,
    matte("#ffffff", {
      side: THREE.DoubleSide,
      roughness: 0.6,
      map: paint(256, (g, w, h) => {
        const c = g.createLinearGradient(0, 0, w, h);
        c.addColorStop(0, "#7cc142");
        c.addColorStop(1, "#4a9a2c");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(215,240,150,0.8)";
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(w * 0.5, h);
        g.lineTo(w * 0.45, 0);
        g.stroke();
        g.lineWidth = 2.5;
        for (let i = 1; i < 7; i += 1)
          for (const s of [1, -1]) {
            g.beginPath();
            g.moveTo(w * 0.49, h * (1 - i / 7));
            g.lineTo(w * (0.49 + s * 0.4), h * (0.82 - i / 7));
            g.stroke();
          }
      }),
    })
  );
  leaf.castShadow = true;
  leaf.position.set(0, 0.3, 0.47);
  leaf.rotation.set(-0.5, 0.5, 0);
  const spines = [
    [0.05, 0.34, 0.1],
    [0.05, 0.33, 0.0],
    [0.04, 0.3, -0.08],
  ].flatMap(([x, y, z]) =>
    [1, -1].map((s) =>
      limb(
        [V(x * s, y - 0.03, z), V(x * 1.5 * s, y + 0.045, z - 0.02)],
        [0.014, 0.002],
        skin
      )
    )
  );
  return assemble({
    body: [
      painted([0.12, 0.11, 0.16], [0, 0.26, -0.34], skin),
      ball(0.04, [0, 0.24, -0.17], skin, true),
      ball([0.07, 0.07, 0.13], [0, 0.28, 0.02], skin),
      ...spines,
      both((s) => ball([0.085, 0.09, 0.1], [0.05 * s, 0.31, 0.28], skin)),
      eyes(0.018, [0.115, 0.32, 0.33]),
      both((s) =>
        curl(
          [
            V(0.04 * s, 0.27, 0.36),
            V(0.09 * s, 0.26, 0.45),
            V(0.015 * s, 0.27, 0.5),
          ],
          0.022,
          0.008,
          shell("#5a1f0c")
        )
      ),
      both((s) =>
        limb(
          [
            V(0.05 * s, 0.35, 0.36),
            V(0.17 * s, 0.44, 0.42),
            V(0.2 * s, 0.36, 0.6),
          ],
          [0.01, 0.01, 0.012],
          skin
        )
      ),
      leaf,
    ],
    legs: legPairs(
      [0.1, 0.02, -0.06].map((z, i) => ({
        hip: V(0.05, 0.25, z),
        joints: [
          V(0.17, 0.09, [0.13, 0.0, -0.13][i]),
          V(0.28, -0.13, [0.24, 0.0, -0.26][i]),
          V(0.32, -0.245, [0.29, 0.0, -0.33][i]),
        ],
        radii: [0.018, 0.015, 0.01, 0.006],
      })),
      skin
    ),
    anchors: {
      leaf: [0.05, 0.75, 0.32],
      jaws: [0.05, 0.25, 0.48],
      antenna: [0.2, 0.42, 0.52],
    },
    tick: (t) => {
      leaf.rotation.z = Math.sin(t * 1.9) * 0.08;
    },
  });
}
