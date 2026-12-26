/** What is on the menu for Sniff and Snack, and next door's dog. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ball, both, curl, eyes, matte, paint, rng, shell } from "../kit";

const lathe = (points: [number, number][], material: THREE.Material) => {
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(
      points.map(([x, y]) => new THREE.Vector2(x, y)),
      40
    ),
    material
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

export function honey(): THREE.Group {
  const root = new THREE.Group();
  const gold = shell("#d97a08", {
    roughness: 0.1,
    emissive: "#a34a00",
    emissiveIntensity: 0.3,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#fff6e0",
    transparent: true,
    opacity: 0.28,
    roughness: 0.04,
    clearcoat: 1,
    depthWrite: false,
  });
  const wood = matte("#c98b4a", { roughness: 0.6 });
  const label = matte("#ffffff", {
    roughness: 0.8,
    map: paint(256, (g, w, h) => {
      g.fillStyle = "#fff6df";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#cf4257";
      g.lineWidth = 10;
      g.strokeRect(12, 12, w - 24, h - 24);
      // A round little bee.
      g.fillStyle = "rgba(150,200,235,0.9)";
      for (const x of [0.42, 0.58]) {
        g.beginPath();
        g.ellipse(w * x, h * 0.32, 24, 36, x < 0.5 ? -0.5 : 0.5, 0, 7);
        g.fill();
      }
      g.save();
      g.beginPath();
      g.ellipse(w / 2, h * 0.57, 62, 44, 0, 0, 7);
      g.clip();
      g.fillStyle = "#f7bb22";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#2a1c12";
      for (const x of [0.36, 0.5, 0.64]) g.fillRect(w * x - 9, 0, 18, h);
      g.restore();
    }),
  });
  const sticker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.385, 0.385, 0.3, 24, 1, true, -0.55, 1.1),
    label
  );
  sticker.position.y = 0.32;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.035, 10, 48),
    shell("#f3fbff", { roughness: 0.08 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.63;
  root.add(
    lathe(
      [
        [0, 0.02],
        [0.3, 0.02],
        [0.355, 0.1],
        [0.355, 0.46],
        [0.28, 0.56],
        [0, 0.57],
      ],
      gold
    ),
    lathe(
      [
        [0, 0],
        [0.31, 0],
        [0.38, 0.08],
        [0.38, 0.47],
        [0.3, 0.57],
        [0.3, 0.63],
      ],
      glass
    ),
    sticker,
    rim,
    // A big drip down the side.
    ball([0.07, 0.17, 0.05], [0.27, 0.54, 0.2], gold, true),
    ball([0.06, 0.07, 0.05], [0.3, 0.38, 0.24], gold, true)
  );
  const dipper = new THREE.Group();
  dipper.add(
    curl(
      [
        [0, 0, 0],
        [0, 0.35, 0],
        [0, 0.7, 0],
      ],
      0.03,
      0.035,
      wood
    )
  );
  for (let i = 0; i < 4; i += 1)
    dipper.add(
      ball(
        [
          0.12 - Math.abs(i - 1.5) * 0.02,
          0.032,
          0.12 - Math.abs(i - 1.5) * 0.02,
        ],
        [0, 0.52 + i * 0.065, 0],
        i < 2 ? wood : gold
      )
    );
  dipper.position.set(0.05, 0.36, 0);
  dipper.rotation.z = 0.3;
  root.add(dipper);
  return root;
}

export function banana(): THREE.Group {
  const root = new THREE.Group();
  const skin = shell("#ffffff", {
    roughness: 0.5,
    clearcoat: 0.3,
    map: paint(256, (g, w, h) => {
      g.fillStyle = "#f0c632";
      g.fillRect(0, 0, w, h);
      const rand = rng(8);
      for (let i = 0; i < 150; i += 1) {
        g.fillStyle = i % 3 ? "rgba(92,54,20,0.75)" : "rgba(150,96,34,0.5)";
        g.beginPath();
        const r = 2 + rand() ** 3 * 22;
        g.ellipse(rand() * w, rand() * h, r * 1.4, r, rand() * 3, 0, 7);
        g.fill();
      }
    }),
  });
  const dark = matte("#4a2f16", { roughness: 0.8 });
  const at = (a: number, r: number) =>
    [Math.cos(a) * r, 0.62 + Math.sin(a) * r, 0] as const;
  // A fat smile of a banana, pinched at both ends.
  const path = new THREE.CatmullRomCurve3(
    [3.35, 3.8, 4.3, 4.71, 5.15, 5.6, 6.05].map(
      (a) => new THREE.Vector3(...at(a, 0.48))
    )
  );
  const tube = new THREE.TubeGeometry(path, 30, 1, 14, false);
  const pos = tube.attributes.position;
  const middle = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let ring = 0; ring <= 30; ring += 1) {
    const k = ring / 30;
    path.getPointAt(k, middle);
    const fat = 0.035 + 0.115 * Math.sin(Math.PI * (0.06 + k * 0.88)) ** 0.6;
    for (let j = 0; j <= 14; j += 1) {
      const i = ring * 15 + j;
      v.fromBufferAttribute(pos, i).sub(middle).multiplyScalar(fat).add(middle);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  tube.computeVertexNormals();
  const body = new THREE.Mesh(tube, skin);
  body.castShadow = true;
  body.receiveShadow = true;
  const [ax, ay] = at(3.35, 0.48);
  const [bx, by] = at(6.05, 0.48);
  root.add(
    body,
    ball([0.05, 0.1, 0.05], [ax - 0.01, ay + 0.05, 0], dark),
    ball(0.05, [bx, by + 0.02, 0], dark, true)
  );
  root.rotation.set(-0.25, 0.25, 0.08);
  const holder = new THREE.Group();
  holder.add(root);
  return holder;
}

export function melon(): THREE.Group {
  const slice = new THREE.Group();
  const half = (r: number, d: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, d, 48, 1, false, Math.PI, Math.PI),
      material
    );
    // The flat side up.
    mesh.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const holder = new THREE.Group();
    holder.add(mesh);
    return holder;
  };
  const both2 = { side: THREE.DoubleSide };
  const red = shell("#f2483f", { roughness: 0.3, clearcoat: 0.6, ...both2 });
  slice.add(
    half(0.55, 0.24, shell("#2f8a3a", { roughness: 0.35, ...both2 })),
    half(0.52, 0.246, matte("#eef6cf", { roughness: 0.6, ...both2 })),
    half(0.475, 0.252, red)
  );
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.03, 0.25, 3), red);
  slice.add(top);
  const seed = shell("#23140e", { roughness: 0.2 });
  for (const [x, y] of [
    [-0.28, -0.1],
    [-0.1, -0.13],
    [0.09, -0.12],
    [0.28, -0.1],
    [-0.18, -0.27],
    [0.01, -0.31],
    [0.19, -0.27],
  ])
    for (const s of [1, -1])
      slice.add(ball([0.022, 0.035, 0.012], [x, y, 0.126 * s], seed, true));
  slice.position.y = 0.56;
  slice.rotation.set(-0.22, 0.2, 0.1);
  const root = new THREE.Group();
  root.add(slice);
  return root;
}

export function cheese(): THREE.Group {
  const root = new THREE.Group();
  const yellow = shell("#ffce4a", { roughness: 0.42, clearcoat: 0.35 });
  const deep = matte("#e09a22", { roughness: 0.7 });
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, -0.02);
  shape.quadraticCurveTo(0.36, -0.36, 0.42, -0.32);
  shape.quadraticCurveTo(0.56, 0, 0.42, 0.34);
  shape.quadraticCurveTo(0.36, 0.38, -0.5, 0.02);
  const wedge = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelSize: 0.035,
      bevelThickness: 0.035,
      bevelSegments: 4,
      curveSegments: 16,
    }),
    yellow
  );
  wedge.rotation.x = -Math.PI / 2;
  wedge.position.y = 0.05;
  wedge.castShadow = true;
  wedge.receiveShadow = true;
  root.add(wedge);
  for (const [x, y, r] of [
    [-0.05, 0.27, 0.07],
    [0.2, 0.17, 0.095],
    [0.02, 0.12, 0.04],
    [0.33, 0.33, 0.045],
    [-0.24, 0.17, 0.045],
  ]) {
    const z = 0.075 + (x + 0.5) * 0.335;
    const hole = ball([r, r, 0.025], [x, y, z], deep, true);
    hole.rotation.y = -0.33;
    root.add(hole);
  }
  for (const [x, z, r] of [
    [0.22, 0.05, 0.08],
    [-0.1, -0.02, 0.05],
    [0.3, -0.18, 0.045],
  ])
    root.add(ball([r, 0.02, r], [x, 0.442, z], deep, true));
  root.rotation.y = 0.12;
  const holder = new THREE.Group();
  holder.add(root);
  return holder;
}

/** Yes, really. It is very pleased with itself. */
export function poop(): THREE.Group {
  const root = new THREE.Group();
  const brown = shell("#7d4a24", { roughness: 0.38, clearcoat: 0.5 });
  const points: THREE.Vector3[] = [];
  const TURNS = 3.1;
  for (let i = 0; i <= 90; i += 1) {
    const k = i / 90;
    const a = k * TURNS * Math.PI * 2;
    const r = 0.25 * (1 - k) ** 0.85;
    points.push(
      new THREE.Vector3(Math.cos(a) * r, 0.12 + k * 0.5, Math.sin(a) * r)
    );
  }
  const path = new THREE.CatmullRomCurve3(points);
  const swirl = new THREE.TubeGeometry(path, 180, 1, 16, false);
  const pos = swirl.attributes.position;
  const middle = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let ring = 0; ring <= 180; ring += 1) {
    const k = ring / 180;
    path.getPointAt(k, middle);
    const fat = 0.15 * (1 - k) ** 0.55 + 0.012;
    for (let j = 0; j <= 16; j += 1) {
      const i = ring * 17 + j;
      v.fromBufferAttribute(pos, i).sub(middle).multiplyScalar(fat).add(middle);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  swirl.computeVertexNormals();
  const body = new THREE.Mesh(swirl, brown);
  body.castShadow = true;
  body.receiveShadow = true;
  const white = shell("#ffffff", { roughness: 0.2 });
  const pink = matte("#e8866a", { roughness: 0.9 });
  const smile = matte("#3a1d0c");
  root.add(
    body,
    ball([0.28, 0.13, 0.28], [0, 0.12, 0], brown),
    ball([0.22, 0.14, 0.22], [0, 0.28, 0], brown),
    ball(0.15, [0.3, 0.1, 0.02], brown),
    both((s) => {
      const side = new THREE.Group();
      side.add(
        ball([0.075, 0.09, 0.05], [0.095 * s, 0.32, 0.275], white, true),
        ball([0.045, 0.028, 0.02], [0.2 * s, 0.2, 0.33], pink, true)
      );
      return side;
    }),
    eyes([0.034, 0.045, 0.02], [0.088, 0.315, 0.318]),
    curl(
      [
        [-0.1, 0.19, 0.375],
        [-0.03, 0.145, 0.395],
        [0.05, 0.145, 0.395],
        [0.12, 0.2, 0.37],
      ],
      0.013,
      0.013,
      smile
    )
  );
  return root;
}

/** A flat dish with a raised rim: china, or silver for the grand one. */
export function dish(r: number, isSilver: boolean, rimColor = "#4aa8e0") {
  const root = new THREE.Group();
  const china = isSilver
    ? shell("#eef3f6", { metalness: 0.55, roughness: 0.2 })
    : shell("#fffaf0", { roughness: 0.2 });
  root.add(
    lathe(
      [
        [0, 0],
        [r * 0.62, 0],
        [r * 0.7, 0.03],
        [r * 0.96, 0.1],
        [r, 0.115],
        [r * 0.985, 0.13],
        [r * 0.72, 0.065],
        [0, 0.045],
      ],
      china
    )
  );
  if (!isSilver) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.86, r * 0.022, 8, 60),
      shell(rimColor, { roughness: 0.25 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.105;
    ring.scale.z = 0.6;
    root.add(ring);
  }
  return root;
}

/** The dog from next door: only his head ever comes into the picture. */
export function dog() {
  const root = new THREE.Group();
  const tan = matte("#c98a4b", { roughness: 0.95 });
  const white = matte("#fff4e2", { roughness: 0.95 });
  const ear = matte("#8a5529", { roughness: 0.95 });
  const nose = shell("#241a1c", { roughness: 0.2 });
  const pink = shell("#f08a94", { roughness: 0.4 });
  const tongue = ball([0.17, 0.05, 0.34], [0, -0.3, 0.72], pink);
  const jaw = ball([0.26, 0.13, 0.36], [0, -0.28, 0.5], white);
  const ears = [1, -1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(0.5 * s, 0.38, -0.12);
    hinge.add(ball([0.14, 0.46, 0.27], [0.12 * s, -0.38, 0], ear));
    root.add(hinge);
    return hinge;
  });
  root.add(
    ball([0.6, 0.58, 0.58], [0, 0.12, -0.1], tan),
    ball([0.13, 0.4, 0.3], [0, 0.32, 0.28], white),
    ball([0.33, 0.25, 0.42], [0, -0.1, 0.5], white),
    ball([0.14, 0.1, 0.1], [0, 0.04, 0.9], nose),
    ball([0.6, 0.55, 1.3], [0, -0.12, -1.2], tan),
    jaw,
    tongue,
    eyes([0.085, 0.1, 0.06], [0.24, 0.27, 0.42])
  );
  return { root, tongue, jaw, ears };
}
