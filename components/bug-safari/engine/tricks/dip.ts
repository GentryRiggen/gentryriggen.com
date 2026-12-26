/**
 * Pond Dip: slide the net through the dark shapes under the water, and it
 * tips what it found into a white tray. Pebbles and weed lie still; what
 * wriggles is alive, and some are very good at pretending.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bark, broadLeaf, rock } from "../habitats";
import { ball, curl, fuse, limb, matte, paint, rng, type Vec } from "../kit";
import { DRAWN } from "../explore";
import type { PointerInfo } from "../stage";
import type { Actor, MakeTrick, View } from "./base";
import { boot } from "./stomp";

const WATER = -0.09;
const DECK = 0.2;
const TRAY = new THREE.Vector3(0.35, DECK, 4.35);
const TRAY_X = 2.55;
const TRAY_Z = 1.5;
const FLOOR = DECK + 0.1;
/** Where the net waits, its rim on the water. */
const REST = new THREE.Vector3(1.5, WATER + 0.12, 0.6);

const POND_VIEW: View = {
  from: [0.2, 7.2, 7.8],
  at: [0.2, 0, -0.15],
  half: 3.9,
  tall: { from: [0.2, 9.5, 8.6], at: [0.2, 0, 0.1], half: 2.75 },
  low: { from: [0.2, 7.6, 7], at: [0.2, 0, -1], half: 3.9 },
};
const TRAY_VIEW: View = {
  from: [TRAY.x, 7.1, TRAY.z + 4.6],
  at: [TRAY.x, DECK, TRAY.z - 0.15],
  half: 3.1,
  tall: {
    from: [TRAY.x, 9, TRAY.z + 4.2],
    at: [TRAY.x, DECK, TRAY.z - 0.7],
    half: 2.95,
  },
  low: {
    from: [TRAY.x, 9.4, TRAY.z + 4.6],
    at: [TRAY.x, DECK, TRAY.z - 0.75],
    half: 3.1,
  },
};

// ------------------------------------------------------------- the props

function deck(): THREE.Group {
  const group = new THREE.Group();
  const woods = ["#c39a68", "#b58a58", "#cba575"].map((light, i) =>
    bark(40 + i, light, "#8a6238")
  );
  for (let i = 0; i < 14; i += 1) {
    const plank = new THREE.Mesh(
      new RoundedBoxGeometry(9.4, 0.16, 0.62, 3, 0.05),
      woods[i % 3]
    );
    plank.position.set((i % 2) * 0.12, DECK - 0.08, 2.02 + i * 0.66);
    group.add(plank);
  }
  for (const x of [-4.1, 4.3])
    group.add(
      limb(
        [
          [x, -1, 1.85],
          [x, 0.75, 1.85],
        ],
        [0.17, 0.16],
        woods[1]
      )
    );
  return fuse(group);
}

/** The edge of a box with round corners, seen from above. */
function roundRect(x: number, z: number, r: number): THREE.Vector2[] {
  const out: THREE.Vector2[] = [];
  const corners = [
    [x - r, z - r, 0],
    [r - x, z - r, 1],
    [r - x, r - z, 2],
    [x - r, r - z, 3],
  ];
  for (const [cx, cz, quarter] of corners)
    for (let i = 0; i <= 8; i += 1) {
      const a = ((quarter + i / 8) * Math.PI) / 2;
      out.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r));
    }
  return out;
}

/** White enamel with a blue lip, and a finger of pond water in it. */
function tray(): THREE.Group {
  const group = new THREE.Group();
  const white = matte("#fbfaf3", { roughness: 0.28, side: THREE.DoubleSide });
  const inside = roundRect(TRAY_X, TRAY_Z, 0.42);
  const floor = new THREE.Mesh(
    new THREE.ExtrudeGeometry(new THREE.Shape(inside), {
      depth: 0.08,
      bevelEnabled: false,
    }),
    white
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  // The walls lean out a little.
  const pos: number[] = [];
  const index: number[] = [];
  const top = roundRect(TRAY_X + 0.16, TRAY_Z + 0.16, 0.5);
  inside.forEach((p, i) => {
    pos.push(p.x, 0.02, p.y, top[i].x, 0.52, top[i].y);
    const a = i * 2;
    const b = ((i + 1) % inside.length) * 2;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  });
  const walls = new THREE.BufferGeometry();
  walls.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  walls.setIndex(index);
  walls.computeVertexNormals();
  const wall = new THREE.Mesh(walls, white);
  wall.castShadow = true;
  wall.receiveShadow = true;
  const lip = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        top.map((p) => new THREE.Vector3(p.x, 0.52, p.y)),
        true,
        "centripetal"
      ),
      140,
      0.055,
      10,
      true
    ),
    matte("#2f6fb0", { roughness: 0.25 })
  );
  lip.castShadow = true;
  const water = new THREE.Mesh(
    new THREE.ShapeGeometry(
      new THREE.Shape(roundRect(TRAY_X + 0.06, TRAY_Z + 0.06, 0.44))
    ),
    new THREE.MeshPhysicalMaterial({
      color: "#a9dfe0",
      roughness: 0.04,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.26;
  group.add(floor, wall, lip, water);
  return group;
}

/** A round pond net on a very long stick. Its rim is about its middle. */
function pondNet() {
  const group = new THREE.Group();
  const head = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.05, 10, 56),
    matte("#e8642c", { roughness: 0.3 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  const bag = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.02, -0.92],
        [0.28, -0.88],
        [0.5, -0.7],
        [0.66, -0.4],
        [0.78, 0],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      40
    ),
    matte("#ffffff", {
      side: THREE.DoubleSide,
      alphaTest: 0.35,
      map: paint(512, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.strokeStyle = "#f7f4e4";
        g.lineWidth = 5;
        for (let i = 0; i <= 32; i += 1) {
          g.beginPath();
          g.moveTo((i / 32) * w, 0);
          g.lineTo((i / 32) * w, h);
          g.moveTo(0, (i / 32) * h);
          g.lineTo(w, (i / 32) * h);
          g.stroke();
        }
      }),
    })
  );
  bag.castShadow = true;
  const lump = ball(
    [0.36, 0.28, 0.36],
    [0, -0.66, 0],
    matte("#4d6b34", { roughness: 0.6 })
  );
  lump.visible = false;
  head.add(rim, bag, lump);
  const pole = limb(
    [
      [0.3, 0, 0.7],
      [0.75, 0.75, 1.9],
      [3.9, 5.4, 9.4],
    ],
    [0.06, 0.075, 0.085],
    matte("#d9a45c", { roughness: 0.5 })
  );
  group.add(head, pole);
  return { group, head, lump };
}

// ------------------------------------------------ what comes out of a pond

type Junk = "pebble" | "weed" | "leaf" | "twig" | "shell" | "duck" | "boot";

const JUNK_SAYS: Record<Junk, string> = {
  pebble: "A pebble. It's the best in the world at lying still!",
  weed: "Pondweed! Lots of bugs like to hide in it.",
  leaf: "Just an old leaf. Or is it? Yes. Just a leaf!",
  twig: "Only a twig. Look for a wriggle!",
  shell: "An empty snail shell. Nobody's home!",
  duck: "Quack! Who left a rubber duck in the pond?",
  boot: "A boot?! Somebody hopped home with one wet sock!",
};

function snailShell(): THREE.Group {
  const group = new THREE.Group();
  const points: Vec[] = [];
  for (let i = 0; i <= 26; i += 1) {
    const u = i / 26;
    const a = u * Math.PI * 4.6;
    const r = 0.3 * (1 - u) + 0.015;
    points.push([Math.cos(a) * r, 0.14 + u * 0.16, Math.sin(a) * r]);
  }
  group.add(
    curl(points, 0.15, 0.035, matte("#c99a5e", { roughness: 0.3 }), 70)
  );
  return group;
}

function duck(): THREE.Group {
  const group = new THREE.Group();
  const yellow = matte("#ffd02e", { roughness: 0.22 });
  const beak = matte("#f0772b", { roughness: 0.3 });
  const eye = matte("#1a1714", { roughness: 0.1 });
  const tail = ball([0.14, 0.09, 0.2], [0, 0.42, -0.46], yellow);
  tail.rotation.x = 0.7;
  group.add(
    ball([0.4, 0.3, 0.5], [0, 0.26, 0], yellow),
    ball(0.28, [0, 0.72, 0.24], yellow),
    ball([0.13, 0.045, 0.14], [0, 0.68, 0.53], beak),
    ball([0.1, 0.17, 0.27], [0.36, 0.34, -0.04], yellow),
    ball([0.1, 0.17, 0.27], [-0.36, 0.34, -0.04], yellow),
    tail
  );
  for (const s of [1, -1])
    group.add(ball(0.045, [0.12 * s, 0.8, 0.46], eye, true));
  return fuse(group);
}

function pondweed(seed: number): THREE.Group {
  const group = new THREE.Group();
  const rand = rng(seed);
  const green = matte(["#4f9a34", "#6fae3c", "#3c8442"][seed % 3], {
    roughness: 0.4,
  });
  for (let i = 0; i < 6; i += 1) {
    const a = rand() * 6.3;
    const bend = (rand() - 0.5) * 1.4;
    const far = 0.36 + rand() * 0.28;
    group.add(
      curl(
        [0, 0.33, 0.66, 1].map((u): Vec => [
          Math.cos(a + bend * u) * far * u,
          0.05 + Math.sin(u * 3) * 0.08,
          Math.sin(a + bend * u) * far * u,
        ]),
        0.075,
        0.02,
        green,
        10
      )
    );
  }
  return fuse(group);
}

const PEBBLES = ["#9b9385", "#b9a78b", "#7f8790", "#c0a08a"];
const LEAVES = [
  ["#a8713a", "#6d4524"],
  ["#8b7a3a", "#5b4a22"],
  ["#7a4a2a", "#4e3019"],
];

function makeJunk(kind: Junk, seed: number): THREE.Object3D {
  const k = 0.95 + ((seed * 37) % 10) / 24;
  if (kind === "duck") return duck();
  if (kind === "boot") {
    const shoe = boot();
    shoe.scale.setScalar(0.72);
    shoe.rotation.x = -Math.PI / 2 + 0.25;
    shoe.position.y = 0.2;
    const lying = new THREE.Group();
    lying.add(shoe);
    return lying;
  }
  if (kind === "shell") return snailShell();
  if (kind === "weed") return pondweed(seed);
  if (kind === "leaf") {
    const [from, to] = LEAVES[seed % LEAVES.length];
    const holder = new THREE.Group();
    const leaf = broadLeaf(0.95 * k, 0.42 * k, from, to);
    leaf.scale.y = 0.45;
    holder.add(leaf);
    return holder;
  }
  if (kind === "twig")
    return limb(
      [
        [-0.42 * k, 0.05, 0.05],
        [-0.1, 0.09, -0.03],
        [0.2, 0.06, 0.04],
        [0.46 * k, 0.1, -0.02],
      ],
      [0.045, 0.05, 0.04, 0.02],
      matte("#6b4a2c", { roughness: 0.9 })
    );
  return rock(
    [0.23 * k, 0.17 * k, 0.2 * k],
    PEBBLES[seed % PEBBLES.length],
    seed
  );
}

// ------------------------------------------- the shapes under the water

type Dark = "alive" | "weed" | "leaf" | "odd";

function darkShape(kind: Dark, material: THREE.Material) {
  const group = new THREE.Group();
  const flat = (shape: THREE.Shape, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 16), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 3;
    parent.add(mesh);
    return mesh;
  };
  const wag: THREE.Object3D[] = [];
  const oval = (x: number, y: number) => {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, x, y, 0, Math.PI * 2);
    return shape;
  };
  if (kind === "alive") {
    flat(oval(0.17, 0.32));
    for (const s of [1, -1]) {
      const oar = new THREE.Group();
      oar.position.set(0.12 * s, 0, 0);
      const blade = flat(oval(0.16, 0.035), oar);
      blade.position.x = 0.17 * s;
      wag.push(oar);
      group.add(oar);
    }
  } else if (kind === "weed") {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 20; i += 1) {
      const u = i / 20;
      const x = Math.sin(u * 9) * 0.12;
      shape[i ? "lineTo" : "moveTo"](x - 0.06, u - 0.5);
    }
    for (let i = 20; i >= 0; i -= 1) {
      const u = i / 20;
      shape.lineTo(Math.sin(u * 9) * 0.12 + 0.06, u - 0.5);
    }
    flat(shape);
  } else if (kind === "leaf") {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.42);
    shape.quadraticCurveTo(0.34, 0, 0, 0.42);
    shape.quadraticCurveTo(-0.34, 0, 0, -0.42);
    flat(shape);
  } else flat(oval(0.34, 0.42));
  return { group, wag };
}

interface Swimmer {
  kind: Dark;
  group: THREE.Group;
  wag: THREE.Object3D[];
  goal: THREE.Vector3;
  wait: number;
  seed: number;
  scared: number;
}

interface Thing {
  node: THREE.Object3D;
  junk: Junk | null;
  actor: Actor | null;
  spot: THREE.Vector3;
  turn: number;
  /** Seconds till it drops out of the net, then how far it has fallen. */
  wait: number;
  fall: number;
  hop: number;
  /** For a bug: until it moves again, and how long it wriggles. */
  still: number;
  wriggle: number;
}

export const dip: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  world.setView(POND_VIEW);
  world.mow([-5.2, 5.4], [1.6, 12]);
  // The leaf that hides bugs on a walk would be under the deck.
  for (const hide of world.habitat.hides)
    if (Math.abs(hide.at.x) < 2) hide.root.visible = false;

  scene.add(deck());
  const dish = tray();
  dish.position.copy(TRAY);
  scene.add(dish);
  const { group: net, head, lump } = pondNet();
  net.position.copy(REST);
  scene.add(net);

  const murk = new THREE.MeshBasicMaterial({
    color: "#0c3238",
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const rings = Array.from({ length: 7 }, () => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1, 48),
      new THREE.MeshBasicMaterial({
        color: "#f2fffb",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 4;
    scene.add(ring);
    return { ring, life: 0, size: 1 };
  });
  const ripple = (at: THREE.Vector3, y: number, size: number) => {
    const free = rings.reduce((a, b) => (a.life < b.life ? a : b));
    free.life = 1;
    free.size = size;
    free.ring.position.set(at.x, y, at.z);
  };

  let state: "pond" | "tip" | "tray" | "back" = "pond";
  let clock = 0;
  let isHeld = false;
  let dipped = 0;
  let press = 0;
  let ringIn = 0;
  let oddIn = 2;
  let emptyDips = 0;
  let isNetNeeded = true;
  const goal = REST.clone();
  const found: Swimmer[] = [];
  let swimmers: Swimmer[] = [];
  let things: Thing[] = [];

  const reach = () => {
    const { width, height } = world.size();
    return width / height < 0.8 ? 2.2 : 3.5;
  };
  const somewhere = (out = new THREE.Vector3()) =>
    out.set(
      0.2 + (Math.random() * 2 - 1) * reach(),
      WATER + 0.02,
      -2 + Math.random() * 2.9
    );

  const addSwimmer = (kind: Dark) => {
    const { group, wag } = darkShape(kind, murk);
    somewhere(group.position);
    // Not all in one scoop.
    for (let i = 0; i < 12; i += 1) {
      if (
        swimmers.every(
          (s) => s.group.position.distanceTo(group.position) > 1.15
        )
      )
        break;
      somewhere(group.position);
    }
    group.rotation.y = Math.random() * 6.3;
    group.scale.setScalar(1.3);
    scene.add(group);
    swimmers.push({
      kind,
      group,
      wag,
      goal: group.position.clone(),
      wait: Math.random() * 1.4,
      seed: Math.random() * 9,
      scared: 0,
    });
  };
  const forget = (s: Swimmer) => {
    scene.remove(s.group);
    s.group.traverse((node) => (node as THREE.Mesh).geometry?.dispose());
  };

  const clearTray = () => {
    for (const thing of things) {
      if (thing.actor) world.removeBug(thing.actor);
      else scene.remove(thing.node);
    }
    things = [];
  };

  const fillPond = () => {
    for (const s of [...swimmers, ...found]) forget(s);
    swimmers = [];
    found.length = 0;
    const hard = world.hard();
    addSwimmer("alive");
    if (Math.random() < 0.35) addSwimmer("alive");
    addSwimmer("leaf");
    addSwimmer("weed");
    for (let i = 0; i < Math.round(hard * 3); i += 1)
      addSwimmer(i % 2 ? "leaf" : "weed");
    oddIn -= 1;
    if (oddIn <= 0) {
      oddIn = 3 + Math.floor(Math.random() * 3);
      addSwimmer("odd");
    }
  };

  const toPond = () => {
    state = "back";
    clock = 0;
    isHeld = false;
    dipped = 0;
    lump.visible = false;
    goal.copy(REST);
    world.setView(POND_VIEW, 0.9);
    fillPond();
  };

  const next = () => {
    clearTray();
    toPond();
  };
  fillPond();

  /** Everything the net found, and what always comes with it. */
  const tipOut = () => {
    state = "tip";
    clock = 0;
    isHeld = false;
    isNetNeeded = false;
    world.sound("lift");
    world.setView(TRAY_VIEW, 1.1);
    clearTray();
    const hard = world.hard();
    const junk: Junk[] = ["weed", "leaf", "pebble", "twig", "pebble"];
    const extra: Junk[] = ["shell", "leaf", "weed", "leaf", "twig", "pebble"];
    extra.sort(() => Math.random() - 0.5);
    junk.push(...extra.slice(0, 2 + Math.round(hard * 3)));
    let alive = 0;
    for (const s of found) {
      if (s.kind === "alive") alive += 1;
      else if (s.kind === "odd")
        junk.unshift(Math.random() < 0.6 ? "duck" : "boot");
    }
    const spots: THREE.Vector3[] = [];
    for (let i = 0; i < 12; i += 1)
      spots.push(
        new THREE.Vector3(
          TRAY.x + ((i % 4) - 1.5) * 1.14 + (Math.random() - 0.5) * 0.3,
          FLOOR,
          TRAY.z + (Math.floor(i / 4) - 1) * 0.86 + (Math.random() - 0.5) * 0.22
        )
      );
    spots.sort(() => Math.random() - 0.5);
    const put = (node: THREE.Object3D, kind: Junk | null, a: Actor | null) => {
      const spot = spots.pop() as THREE.Vector3;
      const isBig = kind === "duck" || kind === "boot";
      if (isBig) spot.z = TRAY.z - 0.75;
      node.visible = false;
      things.push({
        node,
        junk: kind,
        actor: a,
        spot,
        turn: isBig ? 0.5 : Math.random() * 6.3,
        wait: 0.75 + things.length * 0.06,
        fall: 0,
        hop: 0,
        still: 0.9 + hard * 2 + Math.random(),
        wriggle: 0,
      });
    };
    const ids = new Set<string>();
    for (let i = 0; i < alive; i += 1) {
      const id = world.nextBug();
      if (ids.has(id)) continue;
      ids.add(id);
      const a = world.addBug(id, DRAWN[id] * (0.92 - hard * 0.17));
      put(a.holder, null, a);
    }
    // Later on, something floats over whoever is hiding.
    const over = hard > 0.3 ? things.slice(0, 1 + Math.round(hard)) : [];
    for (const { spot } of over)
      spots.push(
        spot
          .clone()
          .add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.24, 0.1))
      );
    junk.slice(0, 10).forEach((kind) => {
      const node = makeJunk(kind, Math.floor(Math.random() * 900));
      scene.add(node);
      put(node, kind, null);
    });
    for (const s of found) forget(s);
    found.length = 0;
  };

  const isAnyoneIn = () => things.some((thing) => thing.actor);

  const letGo = () => {
    if (!isHeld) return;
    isHeld = false;
    if (found.length) {
      tipOut();
      return;
    }
    emptyDips += 1;
    goal.copy(REST);
    world.sound("plip");
    if (emptyDips % 3 === 1)
      world.say("Only water! Slide the net through the dark shapes.");
  };

  const swim = (s: Swimmer, dt: number, t: number) => {
    const { group, kind } = s;
    const hard = world.hard();
    s.wait -= dt;
    s.scared -= dt;
    const at = group.position;
    if (kind === "alive") {
      const away = at.clone().sub(net.position).setY(0);
      // It feels the net coming, but only so often.
      if (isHeld && away.length() < 1.7 && s.scared <= 0) {
        s.scared = 2.6 - hard * 1.2;
        away
          .normalize()
          .applyAxisAngle(
            new THREE.Vector3(0, 1, 0),
            (Math.random() - 0.5) * 1.6
          );
        s.goal.copy(at).addScaledVector(away, 0.9 + hard * 0.8);
        s.wait = 0.8;
      } else if (s.wait <= 0) {
        s.wait = 0.7 + Math.random() * (1.7 - hard * 0.7);
        somewhere(s.goal);
        // A dash, not a journey.
        s.goal.sub(at).clampLength(0, 1.9).add(at);
      }
      const way = s.goal.clone().sub(at).setY(0);
      const far = way.length();
      if (far > 0.05) {
        at.addScaledVector(way, Math.min(1, dt * (2.2 + hard * 1.4)));
        const face = Math.atan2(way.x, way.z);
        const turn = Math.atan2(
          Math.sin(face - group.rotation.y),
          Math.cos(face - group.rotation.y)
        );
        group.rotation.y += turn * Math.min(1, dt * 9);
      }
      const row = Math.sin(t * 15 + s.seed) * Math.min(1, far * 1.6) * 0.7;
      s.wag.forEach((oar, i) => {
        oar.rotation.y = (i ? -1 : 1) * (0.25 + row);
      });
    } else {
      at.x += Math.sin(t * 0.4 + s.seed) * dt * 0.12;
      at.z += Math.cos(t * 0.33 + s.seed) * dt * 0.07;
      group.rotation.y += Math.sin(t * 0.5 + s.seed) * dt * 0.25;
      const wave = 1 + Math.sin(t * 2.1 + s.seed) * 0.1;
      group.scale.set(1.3 * wave, 1, 1.3 * (2 - wave));
    }
    const r = reach();
    at.x = THREE.MathUtils.clamp(at.x, 0.2 - r, 0.2 + r);
    at.z = THREE.MathUtils.clamp(at.z, -2.4, 0.95);
  };

  const moveNet = (dt: number, t: number) => {
    const old = net.position.clone();
    let tip = 0;
    let to = goal;
    if (state === "tip" || state === "tray") {
      const over = new THREE.Vector3(TRAY.x, 2.1, TRAY.z - 0.7);
      const aside = new THREE.Vector3(TRAY.x + 4.4, 2.2, TRAY.z - 2.6);
      const isDone = state === "tray" || clock > 1.75;
      to = isDone ? aside : over;
      tip = isDone ? 0 : THREE.MathUtils.smoothstep(clock, 0.55, 0.85) * 2.1;
    }
    net.position.lerp(to, Math.min(1, dt * (state === "pond" ? 13 : 6)));
    if (state === "pond" && !isHeld)
      net.position.y += Math.sin(t * 1.7) * dt * 0.03;
    const vx = (net.position.x - old.x) / Math.max(dt, 0.001);
    const vz = (net.position.z - old.z) / Math.max(dt, 0.001);
    const isDown = state === "pond" && isHeld;
    const k = Math.min(1, dt * 9);
    // The mouth of the net leans into the way it is pulled.
    head.rotation.x +=
      ((isDown ? -0.35 : -0.12) +
        THREE.MathUtils.clamp(vz * 0.06, -0.4, 0.4) +
        tip -
        head.rotation.x) *
      k;
    head.rotation.z +=
      (THREE.MathUtils.clamp(-vx * 0.07, -0.6, 0.6) - head.rotation.z) * k;
    lump.visible =
      (found.length > 0 || state === "tip") && !(state === "tip" && clock > 1);
    if (!isDown) return;
    dipped += dt;
    ringIn -= dt * (1 + Math.hypot(vx, vz));
    if (ringIn <= 0) {
      ringIn = 0.9;
      ripple(net.position, WATER + 0.03, 1.15);
    }
    for (let i = swimmers.length - 1; i >= 0; i -= 1) {
      const s = swimmers[i];
      const d = Math.hypot(
        s.group.position.x - net.position.x,
        s.group.position.z - net.position.z
      );
      if (d > 0.72 || dipped < 0.08) continue;
      swimmers.splice(i, 1);
      s.group.visible = false;
      found.push(s);
      world.sound("plip");
      sparkles.burst(s.group.position.clone().setY(0.1), 8, 0.8);
      ripple(s.group.position, WATER + 0.03, 0.8);
      if (found.length === 1) world.say("Something's in the net! Now let go.");
    }
  };

  const moveThing = (thing: Thing, dt: number, t: number) => {
    const { node, actor, spot } = thing;
    if (actor?.isCaught) return;
    if (thing.wait > 0) {
      thing.wait -= dt;
      return;
    }
    if (thing.fall < 1) {
      node.visible = true;
      thing.fall = Math.min(1, thing.fall + dt * 2.6);
      const k = thing.fall;
      const from = new THREE.Vector3(TRAY.x, 2, TRAY.z - 0.85);
      node.position.lerpVectors(from, spot, k);
      node.position.y =
        from.y + (spot.y - from.y) * k * k + Math.sin(k * Math.PI) * 0.35;
      node.scale.setScalar(0.35 + 0.65 * k);
      node.rotation.set((1 - k) * 4, thing.turn, (1 - k) * 3);
      if (k === 1) {
        ripple(spot, TRAY.y + 0.28, 0.4);
        if (actor || Math.random() < 0.4) world.sound("plip");
      }
      return;
    }
    thing.hop = Math.max(0, thing.hop - dt * 2.4);
    node.position.y = spot.y + Math.sin(thing.hop * Math.PI) * 0.4;
    node.rotation.y = thing.turn + Math.sin(thing.hop * 12) * thing.hop * 0.4;
    if (!actor) return;
    if (thing.wriggle > 0) {
      thing.wriggle -= dt;
      actor.want.walk = 1;
      node.rotation.z = Math.sin(t * 17) * 0.06;
      thing.turn += Math.sin(t * 5) * dt * 1.5;
      const ahead = new THREE.Vector3(
        Math.sin(thing.turn),
        0,
        Math.cos(thing.turn)
      );
      spot.addScaledVector(ahead, dt * 0.45);
      const nx = THREE.MathUtils.clamp(spot.x, TRAY.x - 1.95, TRAY.x + 1.95);
      const nz = THREE.MathUtils.clamp(spot.z, TRAY.z - 0.95, TRAY.z + 0.95);
      if (nx !== spot.x || nz !== spot.z) thing.turn += dt * 5;
      spot.x = nx;
      spot.z = nz;
      node.position.x = nx;
      node.position.z = nz;
      return;
    }
    actor.want.walk = 0;
    node.rotation.z *= 1 - Math.min(1, dt * 8);
    thing.still -= dt;
    if (thing.still > 0) return;
    const hard = world.hard();
    // Long looks get more help.
    const patience = Math.min(1, clock / 16);
    thing.wriggle = 0.5 + (1 - hard) * 0.7 + patience * 0.4 + Math.random() / 3;
    thing.still =
      thing.wriggle + (0.7 + hard * 3 * (1 - patience)) * (0.7 + Math.random());
    ripple(spot, TRAY.y + 0.28, 0.75);
  };

  const place = (thing: Thing) =>
    world.onScreen(thing.node.position.clone().setY(FLOOR + 0.15));

  const poke = (p: PointerInfo) => {
    let best: Thing | null = null;
    let least = Infinity;
    for (const thing of things) {
      if (thing.fall < 1) continue;
      const s = place(thing);
      // A bug is an easier thing to touch than a pebble.
      const d = Math.hypot(s.x - p.x, s.y - p.y) * (thing.actor ? 0.7 : 1);
      if (d < least) {
        least = d;
        best = thing;
      }
    }
    const { width, height } = world.size();
    if (!best || least > Math.max(48, Math.min(width, height) * 0.09)) {
      const at = world.onGround(p, FLOOR);
      if (at) ripple(at, TRAY.y + 0.28, 0.5);
      world.sound("plip");
      return;
    }
    if (best.actor) {
      world.catchBug(best.actor);
      return;
    }
    best.hop = 1;
    const junk = best.junk as Junk;
    world.sound(
      junk === "duck" ? "squeak" : junk === "boot" ? "boing" : "poke"
    );
    world.say(JUNK_SAYS[junk]);
  };

  return {
    next,
    update(dt, t) {
      clock += dt;
      for (const s of swimmers) swim(s, dt, t);
      moveNet(dt, t);
      for (const thing of things) moveThing(thing, dt, t);
      for (const r of rings) {
        r.life = Math.max(0, r.life - dt * 1.3);
        (r.ring.material as THREE.MeshBasicMaterial).opacity = r.life * 0.6;
        r.ring.scale.setScalar(r.size * (0.45 + (1 - r.life) * 0.9));
      }
      if (state === "back" && clock > 0.5) {
        state = "pond";
        isNetNeeded = true;
      }
      if (state === "tip" && clock > 2.3) {
        state = "tray";
        clock = 0;
        const odd = things.find((x) => x.junk === "duck" || x.junk === "boot");
        if (odd) {
          odd.hop = 1;
          world.sound(odd.junk === "duck" ? "squeak" : "boing");
          world.say(JUNK_SAYS[odd.junk as Junk]);
        } else if (isAnyoneIn())
          world.say("What wriggles is alive! Watch, then tap the wriggler.");
      }
      if (state === "tray" && !isAnyoneIn() && clock > 2.4) {
        world.say("No wriggles. Back in it goes! Let's dip again.");
        world.sound("splash");
        next();
      }
    },
    down(p) {
      if (state === "tray") {
        poke(p);
        return;
      }
      if (state !== "pond" || !isNetNeeded) return;
      const at = world.onGround(p, WATER);
      if (!at) return;
      isHeld = true;
      press += 1;
      dipped = 0;
      world.sound("splash");
      goal.set(
        THREE.MathUtils.clamp(at.x, -4.6, 5),
        WATER - 0.02,
        THREE.MathUtils.clamp(at.z, -2.8, 1.1)
      );
      net.position.copy(goal).setY(0.8);
      ripple(goal, WATER + 0.03, 1.5);
    },
    move(p) {
      if (!isHeld) return;
      const at = world.onGround(p, WATER);
      if (at)
        goal.set(
          THREE.MathUtils.clamp(at.x, -4.6, 5),
          WATER - 0.02,
          THREE.MathUtils.clamp(at.z, -2.8, 1.1)
        );
    },
    up() {
      // A quick tap still dips, and stays down a moment.
      const more = 0.32 - dipped;
      const mine = press;
      if (isHeld && more > 0)
        world.after(more, () => {
          if (press === mine) letGo();
        });
      else letGo();
    },
    targets() {
      if (state === "tray")
        return things
          .filter((x) => x.fall === 1)
          .map((x) => ({ name: x.actor ? "bug" : "junk", ...place(x) }))
          .sort((a) => (a.name === "bug" ? -1 : 1));
      if (state !== "pond") return [];
      return [...swimmers]
        .sort((a) => (a.kind === "alive" ? -1 : 1))
        .map((s) => ({ name: s.kind, ...world.onScreen(s.group.position) }));
    },
    win() {
      const here = things.find((x) => x.actor)?.actor;
      if (here) {
        here.holder.visible = true;
        world.catchBug(here);
        return;
      }
      const a = world.addBug(world.nextBug());
      a.holder.position.copy(state === "tray" ? TRAY : net.position).y += 0.2;
      world.catchBug(a);
    },
  };
};
