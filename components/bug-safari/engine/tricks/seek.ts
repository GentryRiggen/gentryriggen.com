/**
 * Which One's Alive? A close-up packed with look-alikes: dead leaves, green
 * leaves, thorns, twigs or orchids, and one of them is somebody holding very
 * still. It can't hold still for ever: a leg shifts, a wing opens a crack.
 * The look-alikes borrow the bug's own colours, so only watching tells.
 */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import { bark, broadLeaf, viewOf } from "../habitats";
import {
  ball,
  disposeTree,
  limb,
  matte,
  paint,
  rng,
  shell,
  type BugModel,
  type Vec,
} from "../kit";
import { buildBug } from "../models";
import type { PointerInfo } from "../stage";
import { frameOf, freeOf, type Actor, type MakeTrick } from "./base";
import { frog } from "./frog";

const MID_Y = 4.6;
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** Where one look-alike sits. */
interface Slot {
  x: number;
  y: number;
  row: number;
  col: number;
  rand: () => number;
}

interface Item {
  node: THREE.Object3D;
  actor: Actor | null;
  at: THREE.Vector3;
  /** Its middle on the picture, for a finger. */
  middle: THREE.Vector3;
  rest: THREE.Quaternion;
  phase: number;
  wobble: number;
  taps: number;
}

/** How a thing sits in its slot. */
interface Sit {
  /** From its own directions to the picture's. */
  turn: THREE.Quaternion;
  /** Moved by this first, in its own size. */
  off: Vec;
  /** The slot's own lean. */
  lean: THREE.Quaternion;
  at: Vec;
  scale: number;
}

interface Kind {
  /** Room for one, across and up. */
  room: [number, number];
  hello: string;
  wrong: readonly string[];
  /** The branches or vines everything hangs on. */
  hold: (rows: Slot[][], wide: number) => THREE.Object3D[];
  /** One maker for all the look-alikes of a round. */
  copies: (donor: BugModel) => (slot: Slot) => THREE.Object3D;
  sit: (slot: Slot) => Sit;
  middle: Vec;
  /** Where everything that isn't the disguise is tucked in to. */
  tuck: Vec;
  /** How much still shows when it holds as still as it can. */
  shows: number;
  /** How far it sinks when it is tucked in. */
  sink?: number;
  /** It sits in a copy of its own, a bit smaller than life. */
  inCopy?: number;
}

const about = (axis: THREE.Vector3, angle: number) =>
  new THREE.Quaternion().setFromAxisAngle(axis, angle);
const basis = (x: Vec, y: Vec, z: Vec) =>
  new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(...x),
      new THREE.Vector3(...y),
      new THREE.Vector3(...z)
    )
  );
const pick = <T>(list: readonly T[], k: number): T =>
  list[Math.floor(k * list.length) % list.length];

/** The biggest painted part of a bug: its leaf of a back, its thorn. */
function mainPart(model: BugModel): THREE.Mesh {
  let best: THREE.Mesh | null = null;
  let most = 0;
  model.root.updateMatrixWorld(true);
  model.root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const { map } = mesh.material as THREE.MeshStandardMaterial;
    const count = map ? mesh.geometry.attributes.position.count : 0;
    if (count <= most) return;
    most = count;
    best = mesh;
  });
  return best as unknown as THREE.Mesh;
}

/** The same paint, a little redder, paler or darker. */
function tints(material: THREE.Material, shades: readonly string[]) {
  return shades.map((shade) => {
    const one = material.clone() as THREE.MeshStandardMaterial;
    one.color.set(shade);
    one.side = THREE.DoubleSide;
    return one;
  });
}

const shaded = (mesh: THREE.Mesh) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

/** A boughs' wavy line through a row, a bit past the picture's edges. */
const bough =
  (material: () => THREE.Material, thick: number, dy: number, z: number) =>
  (rows: Slot[][], wide: number) => {
    const wood = material();
    return rows.map((row, r) => {
      const points: Vec[] = [];
      for (let i = 0; i <= 26; i += 1) {
        const x = (i / 26 - 0.5) * (wide * 2 + 9);
        points.push([x, row[0].y + dy + wave(x, r), z]);
      }
      return limb(
        points,
        points.map((_, i) => thick * (1.15 - i * 0.015)),
        wood
      );
    });
  };
const wave = (x: number, row: number) =>
  Math.sin(x * 0.75 + row * 2.1) * 0.13 + Math.sin(x * 2.2 + row) * 0.035;

const KINDS: Partial<Record<BugId, Kind>> = {
  deadleafbutterfly: {
    room: [1.18, 1.75],
    hello: "Dead leaves everywhere! But one of them is a butterfly. Watch!",
    wrong: [
      "Just a leaf! A very good one.",
      "Crunch! That one's a real old leaf.",
      "A leaf! It fell for its own trick. Keep watching!",
    ],
    hold: bough(() => bark(5, "#9a7850", "#5a4024"), 0.075, 0.03, -0.06),
    copies: (donor) => {
      // Two wings of the butterfly itself, seen from outside: one leaf.
      const [fore, hind] = [donor.wings[0], donor.wings[2]].map((wing) => {
        const mesh = wing.pivot.children[1] as THREE.Mesh;
        mesh.updateWorldMatrix(true, false);
        const geometry = mesh.geometry.clone();
        geometry.applyMatrix4(
          donor.root.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
        );
        geometry.computeVertexNormals();
        return {
          geometry,
          paints: tints(mesh.material as THREE.Material, [
            "#ffffff",
            "#ffe9cc",
            "#f3d2ae",
            "#fff6e8",
          ]),
        };
      });
      return ({ rand }) => {
        const leaf = new THREE.Group();
        const n = Math.floor(rand() * 4);
        for (const wing of [fore, hind])
          leaf.add(shaded(new THREE.Mesh(wing.geometry, wing.paints[n])));
        leaf.scale.set(1, 0.9 + rand() * 0.2, 0.94 + rand() * 0.12);
        return leaf;
      };
    },
    sit: ({ x, y, row, rand }) => {
      const side = rand() < 0.5 ? 1 : -1;
      return {
        // Side on, tail up: the stalk is its tail.
        turn: basis([0, 0, side], [-side, 0, 0], [0, -1, 0]),
        off: [0, -0.36, 0.7],
        lean: about(Z, side * 0.62 + (rand() - 0.5) * 0.5).multiply(
          about(new THREE.Vector3(0, 1, 0), (rand() - 0.5) * 0.7)
        ),
        at: [x, y + wave(x, row), 0.06 + rand() * 0.12],
        scale: 1.02 + rand() * 0.14,
      };
    },
    middle: [0, -0.62, 0],
    tuck: [0, 0.44, -0.12],
    shows: 0.12,
  },
  leafinsect: {
    room: [1.12, 1.55],
    hello: "So many green leaves! One of them has legs. Can you find it?",
    wrong: [
      "Just a leaf! A very good one.",
      "That leaf is only a leaf. It's happy that way!",
      "Leafy, but not alive with legs! Try another.",
    ],
    hold: bough(() => matte("#7ba63a", { roughness: 0.6 }), 0.055, 0.02, -0.12),
    copies: (donor) => {
      const main = mainPart(donor);
      const whole = main.geometry.clone();
      whole.applyMatrix4(
        donor.root.matrixWorld.clone().invert().multiply(main.matrixWorld)
      );
      const plain = leafShape();
      const paints = tints(main.material as THREE.Material, [
        "#ffffff",
        "#eef7d2",
        "#ffeeb4",
        "#dff0c4",
      ]);
      const stalk = matte("#86ac35", { roughness: 0.7 });
      return ({ rand }) => {
        const leaf = new THREE.Group();
        leaf.add(
          shaded(
            new THREE.Mesh(
              rand() < 0.55 ? whole : plain,
              paints[Math.floor(rand() * 4)]
            )
          ),
          limb(
            [
              [0, 0.19, -0.6],
              [0, 0.21, -0.78],
            ],
            [0.02, 0.016],
            stalk
          )
        );
        leaf.scale.set(0.95 + rand() * 0.2, 1, 0.92 + rand() * 0.2);
        return leaf;
      };
    },
    sit: ({ x, y, row, rand }) => ({
      turn: about(X, Math.PI / 2),
      off: [0, -0.1, 0.74],
      lean: about(Z, (rand() - 0.5) * 1.5).multiply(
        about(new THREE.Vector3(0, 1, 0), (rand() - 0.5) * 0.7)
      ),
      at: [x, y + wave(x, row), rand() * 0.16],
      scale: 1.22 + rand() * 0.16,
    }),
    middle: [0, -0.66, 0],
    tuck: [0, 0.17, -0.12],
    shows: 0.08,
  },
  thornbug: {
    room: [1.2, 1.7],
    hello: "Ooh, a pointy stem! One of these thorns isn't a thorn.",
    wrong: [
      "Just a thorn! A very pointy one.",
      "That thorn is a thorn. It takes its job seriously!",
      "Boop! Only a thorn. One of the others has a face.",
    ],
    hold: bough(() => matte("#7ea83c", { roughness: 0.5 }), 0.2, -0.18, 0),
    copies: (donor) => {
      const main = mainPart(donor);
      const thorn = main.geometry.clone();
      thorn.applyMatrix4(
        donor.root.matrixWorld.clone().invert().multiply(main.matrixWorld)
      );
      const paints = tints(main.material as THREE.Material, [
        "#ffffff",
        "#fff0dc",
        "#e9f5d2",
      ]);
      return ({ rand }) => {
        const one = shaded(
          new THREE.Mesh(thorn, paints[Math.floor(rand() * 3)])
        );
        one.position.y = -0.13;
        const holder = new THREE.Group();
        holder.add(one);
        holder.scale.set(1, 0.9 + rand() * 0.25, 1);
        return holder;
      };
    },
    sit: ({ x, y, row, rand }) => {
      // On top of the stem, on its front, or hanging under it.
      const round = pick([0.15, 0.5, 0.85, 0.35], rand());
      const isAlong = rand() < 0.5 ? 1 : -1;
      return {
        turn: about(
          new THREE.Vector3(0, 1, 0),
          isAlong * (Math.PI / 2) + (rand() - 0.5) * 0.9
        ),
        off: [0, 0, 0],
        lean: about(X, round),
        at: [
          x,
          y - 0.18 + wave(x, row) + Math.cos(round) * 0.185,
          Math.sin(round) * 0.185,
        ],
        scale: 1.06 + rand() * 0.22,
      };
    },
    middle: [0, 0.5, 0.2],
    tuck: [0, 0.36, 0.0],
    shows: 0.1,
    sink: 0.13,
  },
  stickinsect: {
    room: [1.35, 2.05],
    hello: "Twigs, twigs, twigs! One of these twigs can walk away.",
    wrong: [
      "Just a twig! It's very good at being a twig.",
      "Snap! No, that one's only a stick.",
      "A twig, and a proud one. Watch for a leg that moves!",
    ],
    hold: bough(() => bark(5, "#8a6b42", "#4d3520"), 0.13, -0.06, -0.12),
    copies: (donor) => {
      const main = mainPart(donor);
      const skin = main.material as THREE.MeshStandardMaterial;
      const paints = tints(skin, ["#ffffff", "#f2e6d2", "#fff4e0"]);
      const leafy = matte("#8fbf45", { roughness: 0.6 });
      return ({ rand }) => {
        const twig = new THREE.Group();
        const material = paints[Math.floor(rand() * 3)];
        const bend = (rand() - 0.5) * 0.12;
        const spine: Vec[] = [];
        for (let i = 0; i <= 6; i += 1)
          spine.push([
            Math.sin(i * 0.9 + rand()) * 0.012 + bend * Math.sin(i / 2),
            0.3,
            -0.52 + i * 0.17,
          ]);
        twig.add(
          limb(spine, [0.032, 0.028, 0.028, 0.026, 0.026, 0.02, 0.01], material)
        );
        // Side twigs, about where somebody else has legs.
        for (const [z, reach] of [
          [0.34, 0.4],
          [0.12, 0.3],
          [-0.08, 0.05],
          [-0.3, 0.2],
        ])
          for (const s of [1, -1]) {
            if (rand() < 0.36) continue;
            const long = 0.24 + rand() * 0.24;
            twig.add(
              limb(
                [
                  [bend * 0.5, 0.3, z],
                  [s * long * 0.55, 0.36, z + reach * 0.45],
                  [s * long, 0.26, z + reach * (0.8 + rand() * 0.5)],
                ],
                [0.015, 0.012, 0.006],
                material
              )
            );
          }
        // A new leaf or two on some of them.
        if (rand() < 0.45) {
          const bud = ball([0.05, 0.02, 0.1], [bend, 0.33, 0.56], leafy, true);
          bud.rotation.y = rand() - 0.5;
          twig.add(bud);
        }
        return twig;
      };
    },
    sit: ({ x, y, row, rand }) => ({
      turn: basis([-1, 0, 0], [0, 0, 1], [0, 1, 0]),
      off: [0, -0.3, 0.52],
      lean: about(Z, (rand() - 0.5) * 0.9),
      at: [x, y + wave(x, row), 0.1 + rand() * 0.18],
      scale: 1.42 + rand() * 0.22,
    }),
    middle: [0, 0.75, 0],
    tuck: [0, 0.3, 0.1],
    shows: 0.42,
  },
  orchidmantis: {
    room: [1.25, 1.55],
    hello: "What pretty orchids! One flower is looking back at you.",
    wrong: [
      "Just a flower! Mmm, smells lovely.",
      "That's a real orchid. It says thank you for the tickle!",
      "Only petals there. One of the others has eyes!",
    ],
    hold: bough(() => matte("#4d9a40", { roughness: 0.6 }), 0.05, 0, -0.16),
    copies: () => {
      const petal = petalPaint("#ffffff", "#f59cc4", "#e0609a");
      const blush = petalPaint("#fde3ee", "#f28dba", "#d9508e");
      const lip = shell("#f7bfd6", { roughness: 0.5, clearcoat: 0.3 });
      const spot = shell("#d8448a", { roughness: 0.4 });
      const heart = matte("#ffd35c", { roughness: 0.6 });
      const wide = petalShape(0.46, 0.3);
      const thin = petalShape(0.5, 0.17);
      return ({ rand }) => {
        const bloom = new THREE.Group();
        // Three narrow sepals behind, two broad petals, and a lip.
        for (const a of [0, 2.25, -2.25]) {
          const one = shaded(new THREE.Mesh(thin, blush));
          one.rotation.y = a;
          bloom.add(one);
        }
        for (const s of [1, -1]) {
          const one = shaded(new THREE.Mesh(wide, petal));
          one.rotation.y = s * (1.25 + rand() * 0.15);
          one.position.y = 0.04;
          bloom.add(one);
        }
        bloom.add(
          ball([0.085, 0.07, 0.13], [0, 0.1, 0.12], lip, true),
          ball([0.12, 0.05, 0.06], [0, 0.09, 0.02], lip, true),
          ball([0.045, 0.06, 0.045], [0, 0.12, -0.06], spot, true),
          ball(0.03, [0, 0.16, 0.0], heart, true)
        );
        const holder = new THREE.Group();
        // Its face to the picture.
        bloom.rotation.set(1.2, (rand() - 0.5) * 0.9, 0);
        bloom.position.y = 0.5;
        holder.add(bloom);
        return holder;
      };
    },
    sit: ({ x, y, row, rand }) => ({
      turn: about(new THREE.Vector3(0, 1, 0), (rand() - 0.5) * 1.7),
      off: [0, 0, 0],
      lean: about(Z, (rand() - 0.5) * 0.35),
      at: [x, y - 0.1 + wave(x, row), 0.1 + rand() * 0.15],
      scale: 1.08 + rand() * 0.16,
    }),
    middle: [0, 0.5, 0.1],
    tuck: [0, 0.2, 0],
    shows: 0.5,
    inCopy: 0.66,
  },
};

/** Pale at the heart, pinker to the tip, with fine veins. */
function petalPaint(from: string, to: string, vein: string) {
  return shell("#ffffff", {
    roughness: 0.55,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
    map: paint(256, (g, w, h) => {
      const c = g.createLinearGradient(0, h, 0, 0);
      c.addColorStop(0, "#f7a9cb");
      c.addColorStop(0.18, from);
      c.addColorStop(0.6, from);
      c.addColorStop(1, to);
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = vein;
      g.globalAlpha = 0.4;
      g.lineWidth = 2;
      for (let i = -5; i <= 5; i += 1) {
        g.beginPath();
        g.moveTo(w * (0.5 + i * 0.02), h);
        g.quadraticCurveTo(
          w * (0.5 + i * 0.09),
          h * 0.5,
          w * (0.5 + i * 0.075),
          h * (0.1 + Math.abs(i) * 0.03)
        );
        g.stroke();
      }
    }),
  });
}

/** A petal from its root along +z, cupped a little. */
function petalShape(length: number, half: number): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(1, 1, 10, 12);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i) * 2;
    const v = pos.getY(i) + 0.5;
    const w = half * Math.sin(Math.PI * (0.05 + v * 0.93)) ** 0.62;
    pos.setXYZ(i, -u * w, v * v * 0.1 - u * u * 0.05, v * length);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A plain leaf that takes the leaf insect's own paint. */
function leafShape(): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(1, 1, 14, 30);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i) * 2;
    const v = pos.getY(i) + 0.5;
    const half = 0.3 * Math.sin(Math.PI * Math.min(1, 0.02 + v * 0.95)) ** 0.8;
    pos.setXYZ(
      i,
      -u * half,
      0.21 + 0.05 * (1 - u * u) + 0.05 * Math.sin(v * Math.PI),
      -0.66 + v * 1.0
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Tucks a bug in behind its disguise: legs, face and all shrink away to one
 * place and come out again when it moves (`show` 0 to 1).
 */
function tucker(actor: Actor, kind: Kind, isWinged: boolean) {
  const { model } = actor;
  const { root } = model;
  const kept = new Set<THREE.Object3D>();
  if (isWinged) for (const wing of model.wings) kept.add(wing.pivot);
  else if (!kind.inCopy) kept.add(mainPart(model));
  const to = new THREE.Vector3(...kind.tuck);
  const legs = new Set<THREE.Object3D>(model.legs.map((leg) => leg.pivot));
  const wings = new Set<THREE.Object3D>(model.wings.map((w) => w.pivot));
  const parts: { node: THREE.Group; to: THREE.Vector3 }[] = [];
  const place = new THREE.Matrix4();
  const visit = (node: THREE.Object3D) => {
    if (kept.has(node) || legs.has(node)) return;
    const mesh = node as THREE.Mesh;
    const isPart =
      mesh.isMesh || (node as THREE.Sprite).isSprite || wings.has(node);
    if (!isPart) {
      for (const child of [...node.children]) visit(child);
      return;
    }
    const parent = node.parent as THREE.Object3D;
    const wrap = new THREE.Group();
    parent.add(wrap);
    wrap.add(node);
    parts.push({
      node: wrap,
      to: parent.worldToLocal(to.clone().applyMatrix4(place)),
    });
  };
  actor.holder.updateMatrixWorld(true);
  place.copy(root.matrixWorld);
  for (const child of [...root.children]) visit(child);
  return (show: number) => {
    const s = Math.max(0.02, show);
    for (const { node, to: at } of parts) {
      node.scale.setScalar(s);
      node.position.copy(at).multiplyScalar(1 - s);
    }
    for (const leg of model.legs) leg.pivot.scale.setScalar(s);
  };
}

export const seek: MakeTrick = (world) => {
  const { scene, sparkles } = world;

  // The jungle behind, far out of focus, as in a photo taken from close by.
  const far = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 25),
    new THREE.MeshBasicMaterial({
      map: viewOf("jungle"),
      fog: false,
      toneMapped: false,
      color: "#b9cfae",
    })
  );
  far.position.set(0, MID_Y, -3);
  // Only its light is wanted from the place itself.
  for (const child of world.habitat.group.children)
    if (!(child as THREE.Light).isLight) child.visible = false;
  scene.add(far);

  // Big leaves at the edges, to look through.
  const edge = new THREE.Group();
  const dark = [
    broadLeaf(3.4, 1.7, "#3d9a48", "#17603a"),
    broadLeaf(3, 1.4, "#58b04a", "#22733a"),
  ];
  const rand0 = rng(4);
  const frame: { node: THREE.Object3D; phase: number; x: number; y: number }[] =
    [];
  for (let i = 0; i < 16; i += 1) {
    const holder = new THREE.Group();
    const leaf = dark[i % 2].clone();
    leaf.rotation.x = Math.PI / 2 - 0.25;
    leaf.position.y = 1.5;
    holder.add(leaf);
    frame.push({
      node: holder,
      phase: rand0() * 6,
      // Round the picture: -1 to 1 across and up.
      x: Math.cos((i / 16) * Math.PI * 2 + 0.2),
      y: Math.sin((i / 16) * Math.PI * 2 + 0.2),
    });
    edge.add(holder);
  }
  scene.add(edge);

  const drops: { node: THREE.Mesh; speed: number }[] = [];
  const dew = shell("#dff4ff", {
    roughness: 0.02,
    transparent: true,
    opacity: 0.7,
  });
  const peeper = frog();
  peeper.root.visible = false;
  scene.add(peeper.root);
  let peep = 9;
  let frogIn = 3 + Math.floor(Math.random() * 4);

  let set: THREE.Group | null = null;
  let kind: Kind | null = null;
  let items: Item[] = [];
  let region = { w: 6, h: 4 };
  let gap = 0;
  let twitch = 9;
  let style = 0;
  let misses = 0;
  let show = 0;
  /** A butterfly shows nothing at all until it opens its wings. */
  let isLeafy = false;
  let tuckIn: ((show: number) => void) | null = null;
  let sunk: { root: THREE.Object3D; from: THREE.Vector3; by: number } | null =
    null;
  let lastLine = "";

  const frameUp = () => {
    world.setView(
      frameOf(world, {
        at: [0, MID_Y, 0],
        w: region.w,
        h: region.h,
        toward: [0, 0.06, 1],
      })
    );
    const { width, height } = world.size();
    const wide = region.w / 2 + 1.1;
    const tall = wide * Math.max(0.72, height / width);
    for (const f of frame) {
      f.node.position.set(f.x * wide * 1.25, MID_Y + f.y * tall * 1.2, -1.5);
      f.node.rotation.z = Math.atan2(f.y, f.x) + Math.PI / 2 + f.phase * 0.06;
    }
  };

  const clear = () => {
    for (const item of items) if (item.actor) world.removeBug(item.actor);
    items = [];
    if (set) {
      scene.remove(set);
      disposeTree(set);
    }
    set = null;
  };

  const build = () => {
    clear();
    const id = world.nextBug();
    const k = KINDS[id] as Kind;
    kind = k;
    const [roomW, roomH] = k.room;
    const { width, height } = world.size();
    const { top, bottom } = freeOf(world);
    const aspect = width / Math.max(120, height - top - bottom);
    const count = 9 + Math.round(world.hard() * 9);
    const cols = THREE.MathUtils.clamp(
      Math.round(Math.sqrt((count * aspect * roomH) / roomW)),
      3,
      9
    );
    const rowCount = Math.max(2, Math.round(count / cols));
    region = { w: cols * roomW + 1.0, h: rowCount * roomH + 0.1 };
    frameUp();

    const rows: Slot[][] = [];
    for (let r = 0; r < rowCount; r += 1) {
      const row: Slot[] = [];
      for (let c = 0; c < cols; c += 1)
        row.push({
          x:
            (c - (cols - 1) / 2) * roomW +
            (Math.random() - 0.5) * roomW * 0.22 +
            (r % 2 ? 0.12 : -0.12),
          y: MID_Y + (rowCount / 2 - r) * roomH - 0.1,
          row: r,
          col: c,
          rand: Math.random,
        });
      rows.push(row);
    }
    // What stands up on its branch needs the branch lower down.
    if (k.middle[1] > 0)
      for (const row of rows) for (const s of row) s.y -= roomH * 0.78;

    const group = new THREE.Group();
    set = group;
    group.add(...k.hold(rows, region.w / 2));
    const donor = buildBug(id);
    donor.root.updateMatrixWorld(true);
    const copy = k.copies(donor);
    const slots = rows.flat();
    const home = Math.floor(Math.random() * slots.length);
    items = slots.map((slot, i) => {
      const sit = k.sit(slot);
      const actor = i === home ? world.addBug(id) : null;
      const node = actor?.holder ?? new THREE.Group();
      const body = actor?.model.root ?? copy(slot);
      if (!actor) {
        const holder = new THREE.Group();
        holder.add(body);
        node.add(holder);
        group.add(node);
      }
      const inner = actor ? body : (node.children[0] as THREE.Object3D);
      inner.scale.setScalar(sit.scale * (actor ? (k.inCopy ?? 1) : 1));
      inner.quaternion.copy(sit.turn);
      inner.position
        .set(...sit.off)
        .multiplyScalar(inner.scale.x)
        .applyQuaternion(sit.turn);
      if (actor && k.inCopy) {
        // Its own flower, that it is a part of.
        const own = copy(slot);
        own.scale.setScalar(sit.scale);
        own.position.set(0, 0, 0);
        const seat = new THREE.Group();
        seat.add(own);
        seat.position.set(...sit.at);
        seat.quaternion.copy(sit.lean);
        group.add(seat);
        inner.quaternion.identity();
        inner.position.set(0, 0.16 * sit.scale, 0.2 * sit.scale);
      }
      node.position.set(...sit.at);
      node.quaternion.copy(sit.lean);
      return {
        node,
        actor,
        at: node.position.clone(),
        middle: new THREE.Vector3(...k.middle)
          .applyQuaternion(sit.lean)
          .add(node.position),
        rest: sit.lean.clone(),
        phase: Math.random() * 6,
        wobble: 0,
        taps: 0,
      };
    });
    const mine = items[home].actor as Actor;
    isLeafy = id === "deadleafbutterfly";
    tuckIn = tucker(mine, k, isLeafy);
    const { root } = mine.model;
    sunk = {
      root,
      from: root.position.clone(),
      by: (k.sink ?? 0) * root.scale.x,
    };
    show = 1;
    // What the copies borrowed they own now; the rest of the donor goes.
    const kept = new Set<unknown>();
    group.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh)
        kept.add((mesh.material as THREE.MeshStandardMaterial).map);
    });
    donor.root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as THREE.MeshStandardMaterial;
      if (kept.has(material.map)) material.map = null;
    });
    donor.dispose();
    scene.add(group);
    misses = 0;
    gap = 1.6;
    twitch = 9;
  };

  const next = () => {
    build();
    if (kind) world.say(kind.hello);
  };

  const hardness = () => Math.min(1, world.hard() * 3);

  const wait = () =>
    Math.max(1.1, 2.6 + world.hard() * 3.4 - misses * 0.55) *
    (0.8 + Math.random() * 0.5);

  const found = (item: Item) => {
    const { actor } = item;
    if (!actor || actor.isCaught) return;
    // It lets go: from here on it stands by itself.
    const { root } = actor.model;
    tuckIn?.(1);
    tuckIn = null;
    actor.holder.updateMatrixWorld(true);
    root.getWorldPosition(actor.holder.position);
    actor.holder.quaternion.multiply(root.quaternion);
    root.position.set(0, 0, 0);
    root.quaternion.identity();
    items = items.filter((i) => i !== item);
    actor.want.fly = actor.model.wings.length ? 1 : 0;
    world.catchBug(actor);
  };

  const wrong = (item: Item) => {
    item.wobble = 1;
    item.taps += 1;
    misses += 1;
    const drop = ball([0.07, 0.09, 0.07], [0, 0, 0], dew);
    drop.position.copy(item.middle);
    drop.position.z += 0.3;
    drop.castShadow = false;
    scene.add(drop);
    drops.push({ node: drop, speed: 0 });
    // It gives itself away a little sooner every time.
    gap = Math.min(gap, 1.3);
    frogIn -= 1;
    if (frogIn === 0) {
      frogIn = 9 + Math.floor(Math.random() * 6);
      peep = 0;
      peeper.root.position.copy(item.middle).add(new THREE.Vector3(0, -0.3, 0));
      world.sound("croak");
      world.say("Ribbit! There was a FROG behind that one! Not a bug.");
      return;
    }
    world.sound(misses % 2 ? "poke" : "boing");
    const lines = (kind as Kind).wrong.filter((line) => line !== lastLine);
    lastLine =
      misses === 4
        ? "Hold still and watch them all. Somebody is about to wiggle!"
        : pick(lines, Math.random());
    world.say(lastLine);
  };

  const nearest = (p: PointerInfo): Item | null => {
    let best: Item | null = null;
    let least = Infinity;
    for (const item of items) {
      const s = world.onScreen(item.middle);
      // A little kinder where the bug really is.
      const d = Math.hypot(s.x - p.x, s.y - p.y) * (item.actor ? 0.85 : 1);
      if (d < least) {
        least = d;
        best = item;
      }
    }
    const { width } = world.size();
    const reach = Math.max(44, (0.85 / region.w) * width);
    return least < reach ? best : null;
  };

  const e = new THREE.Euler();
  const q = new THREE.Quaternion();

  return {
    next,
    resize() {
      if (set) frameUp();
      else build();
    },
    update(dt, t) {
      for (const f of frame)
        f.node.children[0].rotation.z = Math.sin(t * 0.8 + f.phase) * 0.05;
      twitch += dt;
      gap -= dt;
      const long = style === 1 ? 1.5 : 1;
      if (gap <= 0) {
        gap = wait();
        twitch = 0;
        style = Math.floor(Math.random() * 3);
      }
      const isOn = twitch < long;
      const swell = isOn ? Math.sin((twitch / long) * Math.PI) : 0;
      for (const item of items) {
        item.wobble = Math.max(0, item.wobble - dt * 1.1);
        // Everything rocks in the same breeze.
        const breeze = Math.sin(t * 1.25 - item.at.x * 0.55) * 0.035;
        const shake =
          Math.sin(item.wobble * 22) *
          item.wobble *
          (world.isReduced ? 0.12 : 0.34);
        let z = breeze + shake;
        const { actor } = item;
        if (actor && !actor.isCaught) {
          // It creeps, sways the wrong way, or lets a wing slip open.
          const more = 1 + Math.min(1, misses * 0.18);
          actor.want.walk = isOn && style !== 1 ? 0.55 * more : 0;
          actor.want.fly =
            isOn && style === 2 && actor.id === "deadleafbutterfly"
              ? 0.3 * more
              : 0;
          z += swell * (style === 1 ? -0.2 : 0.06) * more;
        }
        e.set(Math.sin(t * 0.9 + item.phase) * 0.03, 0, z);
        item.node.quaternion.copy(item.rest).multiply(q.setFromEuler(e));
      }
      for (let i = drops.length - 1; i >= 0; i -= 1) {
        const d = drops[i];
        d.speed += dt * 7;
        d.node.position.y -= d.speed * dt;
        d.node.scale.y = 0.09 + d.speed * 0.015;
        if (d.node.position.y > MID_Y - region.h) continue;
        scene.remove(d.node);
        drops.splice(i, 1);
      }
      peep += dt;
      peeper.root.visible = peep < 2.6;
      if (peeper.root.visible) {
        const up = Math.min(1, peep * 5, (2.6 - peep) * 5);
        peeper.root.scale.setScalar(Math.max(0.01, up * 0.95));
        peeper.root.position.z = 0.5;
        peeper.root.rotation.z = Math.sin(peep * 3) * 0.08;
        peeper.face(
          Math.abs(peep - 1.3) < 0.1 ? 1 : 0,
          Math.max(0, Math.sin(peep * 11)) * (peep < 0.6 ? 1 : 0)
        );
      }
    },
    late(dt) {
      if (!tuckIn || !kind || !sunk) return;
      const isOut = twitch < (style === 1 ? 1.5 : 1) * 0.8;
      // The first few times it isn't very good at this yet.
      const bold = isLeafy ? 0 : 0.4 * (1 - hardness());
      const shy = kind.shows + (1 - kind.shows) * bold;
      const goal = isOut ? 0.75 + 0.25 * (1 - world.hard()) : shy;
      show += (goal - show) * Math.min(1, dt * (isOut ? 8 : 5));
      tuckIn(show);
      sunk.root.position.copy(sunk.from);
      sunk.root.position.y -= sunk.by * (1 - show);
    },
    down(p) {
      const item = nearest(p);
      if (!item) return;
      sparkles.burst(item.middle.clone().setZ(0.7), 5, 0.6);
      if (item.actor) found(item);
      else wrong(item);
    },
    targets: () =>
      [...items]
        .sort((a, b) => Number(!a.actor) - Number(!b.actor))
        .map((item) => ({
          name: item.actor ? "bug" : "copy",
          ...world.onScreen(item.middle),
        })),
    win() {
      if (!items.some((item) => item.actor)) build();
      const item = items.find((one) => one.actor);
      if (item) found(item);
    },
  };
};
