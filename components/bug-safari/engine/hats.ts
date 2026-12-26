/**
 * Tiny hats. Each one is modelled about one unit wide with its brim at y = 0,
 * and sits wherever the top of the bug's head turns out to be.
 */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import type { HatId } from "@/lib/bug-safari/hats";
import {
  ball,
  disposeTree,
  limb,
  matte,
  paint,
  shell,
  type BugModel,
  type Vec,
} from "./kit";
import { flower } from "./habitats";

export interface Hat {
  node: THREE.Group;
  tick?: (t: number) => void;
}

const turned = (
  points: [number, number][],
  material: THREE.Material,
  around = 40
) => {
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(
      points.map(([x, y]) => new THREE.Vector2(x, y)),
      around
    ),
    material
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};
const both = { side: THREE.DoubleSide } as const;
const group = (...parts: THREE.Object3D[]) => {
  const g = new THREE.Group();
  g.add(...parts);
  return g;
};

const HATS: Readonly<Record<HatId, () => Hat>> = {
  party: () => ({
    node: group(
      turned(
        [
          [0.42, 0],
          [0.02, 1.15],
        ],
        matte("#ffffff", {
          ...both,
          roughness: 0.5,
          map: paint(256, (g, w, h) => {
            ["#ef5b74", "#f2b632", "#4aa8e0", "#5fae3a"].forEach((c, i) => {
              g.fillStyle = c;
              g.fillRect(0, (i * h) / 4, w, h / 4 + 1);
            });
            g.fillStyle = "#fffdf3";
            for (let i = 0; i < 40; i += 1) {
              g.beginPath();
              g.arc((i * 97) % w, (i * 61) % h, 7, 0, 7);
              g.fill();
            }
          }),
        })
      ),
      ball(0.15, [0, 1.17, 0], matte("#fff3d6", { roughness: 1 })),
      ball([0.44, 0.05, 0.44], [0, 0.02, 0], matte("#fff3d6"))
    ),
  }),
  top: () => ({
    node: group(
      turned(
        [
          [0.001, 0.92],
          [0.45, 0.92],
          [0.4, 0.45],
          [0.38, 0.05],
          [0.68, 0.03],
          [0.72, 0.08],
          [0.68, 0],
          [0.3, 0],
        ],
        matte("#22252c", { ...both, roughness: 0.35 })
      ),
      turned(
        [
          [0.392, 0.08],
          [0.4, 0.26],
        ],
        matte("#cf4257", both)
      )
    ),
  }),
  crown: () => {
    const gold = matte("#f6c437", {
      ...both,
      metalness: 0.85,
      roughness: 0.22,
    });
    const g = group(
      turned(
        [
          [0.44, 0],
          [0.47, 0.3],
        ],
        gold
      ),
      ball([0.47, 0.05, 0.47], [0, 0, 0], gold)
    );
    const gems = [
      "#cf4257",
      "#3f8fd6",
      "#4caf50",
      "#a35bd0",
      "#cf4257",
      "#3f8fd6",
    ];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), gold);
      spike.position.set(Math.sin(a) * 0.45, 0.42, Math.cos(a) * 0.45);
      spike.rotation.y = a;
      spike.castShadow = true;
      g.add(
        spike,
        ball(0.055, [Math.sin(a) * 0.45, 0.66, Math.cos(a) * 0.45], gold),
        ball(
          0.075,
          [Math.sin(a) * 0.47, 0.17, Math.cos(a) * 0.47],
          shell(gems[i], { roughness: 0.1 })
        )
      );
    }
    return { node: g };
  },
  cowboy: () => {
    const felt = matte("#a8713d", { ...both, roughness: 0.9 });
    const brim = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), felt);
    brim.rotation.x = -Math.PI / 2;
    const pos = brim.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1)
      pos.setZ(i, Math.abs(pos.getX(i)) ** 2.4 * 0.45);
    brim.geometry.computeVertexNormals();
    brim.castShadow = true;
    return {
      node: group(
        brim,
        ball([0.42, 0.52, 0.5], [0, 0.1, 0], felt),
        ball(
          [0.13, 0.1, 0.42],
          [0, 0.6, 0],
          matte("#8a5a2c", { roughness: 1 })
        ),
        turned(
          [
            [0.445, 0.05],
            [0.43, 0.2],
          ],
          matte("#5b3517", both)
        )
      ),
    };
  },
  propeller: () => {
    const blades = new THREE.Group();
    blades.position.y = 0.62;
    blades.add(
      ball([0.42, 0.02, 0.09], [0.3, 0, 0], matte("#cf4257")),
      ball([0.42, 0.02, 0.09], [-0.3, 0, 0], matte("#4aa8e0")),
      ball(0.07, [0, 0, 0], matte("#f2b632"))
    );
    const cap = new THREE.Group();
    ["#ef5b74", "#f2b632", "#4aa8e0", "#5fae3a"].forEach((c, i) => {
      const slice = new THREE.Mesh(
        new THREE.SphereGeometry(
          0.48,
          12,
          16,
          (i * Math.PI) / 2,
          Math.PI / 2,
          0,
          Math.PI / 2
        ),
        matte(c, both)
      );
      slice.castShadow = true;
      cap.add(slice);
    });
    return {
      node: group(
        cap,
        ball([0.34, 0.035, 0.3], [0, 0.02, 0.42], matte("#cf4257")),
        limb(
          [
            [0, 0.44, 0],
            [0, 0.62, 0],
          ],
          [0.025, 0.025],
          matte("#d9dee2")
        ),
        blades
      ),
      tick: (t) => {
        blades.rotation.y = t * 9;
      },
    };
  },
  wizard: () => {
    const cloth = matte("#4b3a9c", { ...both, roughness: 0.8 });
    const g = group(
      turned(
        [
          [0.82, 0.02],
          [0.42, 0.05],
          [0.32, 0.45],
        ],
        cloth
      ),
      limb(
        [
          [0, 0.4, 0],
          [0, 0.8, 0],
          [0.12, 1.15, 0],
          [0.36, 1.3, 0],
        ],
        [0.33, 0.2, 0.11, 0.02],
        cloth
      )
    );
    const star = matte("#ffd84a", {
      emissive: "#c98a00",
      emissiveIntensity: 0.4,
    });
    for (let i = 0; i < 7; i += 1) {
      const a = i * 0.95;
      const y = 0.16 + (i % 4) * 0.13;
      const r = 0.41 - y * 0.22;
      g.add(ball(0.045, [Math.sin(a) * r, y, Math.cos(a) * r], star));
    }
    return { node: g };
  },
  pirate: () => {
    const black = matte("#22252c", { ...both, roughness: 0.7 });
    const flap = (z: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.95, 0.18);
      shape.quadraticCurveTo(-0.5, 0.75, 0, 0.78);
      shape.quadraticCurveTo(0.5, 0.75, 0.95, 0.18);
      shape.quadraticCurveTo(0.5, -0.05, 0, -0.04);
      shape.quadraticCurveTo(-0.5, -0.05, -0.95, 0.18);
      const mesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.05,
          bevelSize: 0.03,
          bevelThickness: 0.03,
        }),
        black
      );
      mesh.position.z = z;
      mesh.rotation.x = z > 0 ? -0.18 : 0.18;
      mesh.castShadow = true;
      return mesh;
    };
    const bone = matte("#fffdf3");
    const cross = (s: number) =>
      limb(
        [
          [-0.2 * s, 0.16, 0.43],
          [0.2 * s, 0.32, 0.39],
        ],
        [0.03, 0.03],
        bone
      );
    // A smiling bug, not a skull.
    return {
      node: group(
        flap(0.28),
        flap(-0.33),
        ball([0.42, 0.42, 0.34], [0, 0.05, 0], black),
        cross(1),
        cross(-1),
        ball([0.14, 0.13, 0.06], [0, 0.42, 0.38], bone),
        ball(0.028, [-0.05, 0.44, 0.43], matte("#22252c")),
        ball(0.028, [0.05, 0.44, 0.43], matte("#22252c"))
      ),
    };
  },
  chef: () => {
    const white = matte("#fffdf6", { roughness: 0.9 });
    const g = group(
      turned(
        [
          [0.42, 0],
          [0.4, 0.42],
        ],
        matte("#fffdf6", both)
      ),
      ball([0.44, 0.36, 0.44], [0, 0.68, 0], white)
    );
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      g.add(ball(0.26, [Math.sin(a) * 0.36, 0.64, Math.cos(a) * 0.36], white));
    }
    return { node: g };
  },
  bow: () => {
    const silk = shell("#ef5b9c", { roughness: 0.35 });
    const side = (s: number) => [
      ball([0.34, 0.25, 0.13], [0.36 * s, 0.2, 0], silk),
      ball([0.16, 0.1, 0.05], [0.42 * s, 0.2, 0.12], matte("#c93a78")),
    ];
    const g = group(
      ...side(1),
      ...side(-1),
      ball([0.12, 0.14, 0.15], [0, 0.18, 0.02], silk)
    );
    return { node: g };
  },
  flower: () => {
    const f = flower("daisy", 0.12, 2);
    f.group.scale.setScalar(1.5);
    f.group.rotation.x = 0.35;
    const g = group(f.group);
    return { node: g };
  },
  helmet: () => {
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#dff6ff",
      transparent: true,
      opacity: 0.25,
      roughness: 0.02,
      clearcoat: 1,
      depthWrite: false,
    });
    const dome = ball(0.85, [0, -0.22, 0], glass);
    dome.castShadow = false;
    dome.renderOrder = 4;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.09, 12, 40),
      matte("#e9edf0", { metalness: 0.3, roughness: 0.3 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.76;
    return {
      node: group(
        dome,
        ring,
        limb(
          [
            [0.5, 0.42, 0],
            [0.62, 0.85, 0],
          ],
          [0.025, 0.02],
          matte("#e9edf0")
        ),
        ball(
          0.07,
          [0.63, 0.9, 0],
          matte("#cf4257", { emissive: "#cf4257", emissiveIntensity: 0.6 })
        )
      ),
    };
  },
  duck: () => {
    const yellow = shell("#ffd21f", { roughness: 0.3 });
    const eye = shell("#17181c", { roughness: 0.1 });
    const beak: Vec = [0.13, 0.05, 0.13];
    return {
      node: group(
        ball([0.42, 0.28, 0.52], [0, 0.24, 0], yellow),
        ball([0.14, 0.16, 0.16], [0, 0.44, -0.46], yellow),
        ball(0.27, [0, 0.66, 0.26], yellow),
        ball(beak, [0, 0.62, 0.55], matte("#f08a24", { roughness: 0.4 })),
        ball(0.045, [0.13, 0.74, 0.47], eye),
        ball(0.045, [-0.13, 0.74, 0.47], eye),
        ball([0.1, 0.15, 0.26], [0.4, 0.3, -0.02], yellow),
        ball([0.1, 0.15, 0.26], [-0.4, 0.3, -0.02], yellow)
      ),
    };
  },
};

const FACES = [
  "head",
  "eye",
  "ear",
  "snout",
  "jaws",
  "mouth",
  "antenna",
  "tongue",
];

/** Where feeling for it isn't enough: further back, and how wide. */
const FITS: Partial<Record<BugId, { back: number; width: number }>> = {
  monarch: { back: -0.05, width: 0.32 },
  morpho: { back: -0.05, width: 0.32 },
  stagbeetle: { back: 0.14, width: 0.38 },
  dragonfly: { back: 0.05, width: 0.26 },
  globeskimmer: { back: 0.05, width: 0.26 },
  damselfly: { back: 0.05, width: 0.24 },
};

/** Finds the top of the head: down from above, where the face is. */
export function headOf(
  bug: BugModel,
  id: BugId
): { at: THREE.Vector3; width: number } {
  bug.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(bug.root);
  const local = bug.root.matrixWorld.clone().invert();
  const face = FACES.map((name) => bug.anchors[name]).find(Boolean);
  const at = (face?.clone() ?? new THREE.Vector3(0, 0.3, 0.3)).applyMatrix4(
    bug.root.matrixWorld
  );
  at.z -= FITS[id]?.back ?? 0;
  const ray = new THREE.Raycaster();
  // A firefly's glow is a sprite, which only a camera can be asked about.
  const solid: THREE.Object3D[] = [];
  bug.root.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) solid.push(node);
  });
  const down = (x: number, z: number) => {
    ray.set(
      new THREE.Vector3(x, box.max.y + 1, z),
      new THREE.Vector3(0, -1, 0)
    );
    return ray.intersectObjects(solid, false)[0]?.point ?? null;
  };
  const mid = bug.root.getWorldPosition(new THREE.Vector3()).x;
  let top = down(mid, at.z);
  // An eye out to the side has its head a little behind.
  for (let i = 1; i < 5 && !top; i += 1) top = down(mid, at.z - i * 0.06);
  const spot = top ?? at.setX(mid);
  let width = 0.1;
  for (let i = 1; i < 9; i += 1) {
    const x = i * 0.05;
    const p = down(mid + x, spot.z);
    if (!p || p.y < spot.y - 0.3) break;
    width = x;
  }
  const scale = bug.root.getWorldScale(new THREE.Vector3()).x;
  return {
    at: spot.clone().applyMatrix4(local),
    width:
      FITS[id]?.width ?? Math.min(0.44, Math.max(0.3, (width * 2) / scale)),
  };
}

export function createHat(id: HatId): Hat {
  return HATS[id]();
}

export const disposeHat = (hat: Hat) => disposeTree(hat.node);
