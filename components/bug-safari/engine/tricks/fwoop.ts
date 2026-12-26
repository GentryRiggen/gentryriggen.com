/**
 * Fwoop!: a pooter, the bug scientist's bug sucker. Hold a finger down and
 * the tube's end follows it, pulling in crumbs and fluff; stay by a tiny bug
 * for a moment and it whizzes round the bendy tube into the jar.
 */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import { DRAWN } from "../explore";
import { bark, broadLeaf } from "../habitats";
import { ball, fuse, limb, matte, paint, rng, shell } from "../kit";
import type { PointerInfo } from "../stage";
import type { Actor, MakeTrick } from "./base";

const TOP = 0.9;
/** The tube's end is this far above the finger, so it can be seen. */
const AHEAD = 0.85;
const NEAR = 0.68;
const TUBE = 0.105;
const SMALL = 0.8;

/** The top of the log: a gentle hump that falls away behind. */
const barkY = (x: number, z: number) =>
  TOP -
  (z - 0.6) ** 2 * 0.022 -
  Math.max(0, -1.9 - z) ** 2 * 0.55 +
  Math.sin(x * 1.1 + z * 0.7) * 0.025;

// ------------------------------------------------------------- the props

function barkTop(): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(20, 11, 120, 90);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, 2);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ridge =
      Math.abs(Math.sin(z * 5.1 + Math.sin(x * 0.8) * 0.9)) ** 6 * -0.05 +
      Math.sin(x * 6 + z * 11) * 0.007;
    pos.setY(i, barkY(x, z) + ridge - 0.02);
    // The grain runs along the log.
    uv.setXY(i, z * 0.3, x * 0.14);
  }
  geometry.computeVertexNormals();
  const material = bark(71, "#7d6a5a", "#40322a");
  if (material.map) {
    material.map.wrapS = THREE.MirroredRepeatWrapping;
    material.map.wrapT = THREE.MirroredRepeatWrapping;
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

function toadstool(tall: number, color: string): THREE.Group {
  const group = new THREE.Group();
  const cap = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, 0.36],
        [0.2, 0.33],
        [0.36, 0.2],
        [0.42, 0.04],
        [0.39, 0],
        [0.2, 0.06],
        [0.06, 0.06],
      ].map(([x, y]) => new THREE.Vector2(x * tall, y * tall)),
      28
    ),
    shell(color, { roughness: 0.4, clearcoat: 0.4, side: THREE.DoubleSide })
  );
  cap.position.y = tall * 0.62;
  cap.castShadow = true;
  group.add(
    cap,
    limb(
      [
        [0, -0.1, 0],
        [0.03 * tall, tall * 0.4, 0],
        [0, tall * 0.72, 0],
      ],
      [0.09 * tall, 0.07 * tall, 0.06 * tall],
      matte("#f1e2c4")
    )
  );
  return group;
}

/** What grows on an old log, kept to its edges. */
function garden(): THREE.Group {
  const group = new THREE.Group();
  const rand = rng(83);
  const greens = ["#6f9638", "#86a947", "#567d33"].map((c) =>
    matte(c, { roughness: 1 })
  );
  const tuftShape = new THREE.IcosahedronGeometry(1, 1);
  const cushion = (x: number, z: number, size: number) => {
    for (let i = 0; i < 74; i += 1) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 74) * size;
      const s = (0.12 + rand() * 0.09) * size;
      const tuft = new THREE.Mesh(tuftShape, greens[i % 3]);
      tuft.scale.set(s * 1.2, s, s * 1.2);
      tuft.position.set(
        x + Math.cos(a) * r,
        barkY(x, z) + (1 - (r / size) ** 2) * size * 0.28,
        z + Math.sin(a) * r * 0.75
      );
      group.add(tuft);
    }
  };
  cushion(-4.4, -1.5, 1.25);
  cushion(4.7, -1.3, 1.1);
  cushion(-4.7, 1.7, 0.95);
  cushion(0.7, -2.35, 0.8);
  cushion(5, 1.1, 0.8);
  cushion(-3.6, 4.3, 1);
  for (const [x, z, tall, color] of [
    [-3.4, -1.95, 1.05, "#e0762e"],
    [-2.85, -2.2, 0.75, "#e8893c"],
    [3.6, -2.05, 0.9, "#d8452f"],
    [2.95, -2.3, 0.6, "#d8452f"],
  ] as [number, number, number, string][]) {
    const one = toadstool(tall, color);
    one.position.set(x, barkY(x, z), z);
    one.rotation.z = -x * 0.03;
    group.add(one);
  }
  // Pale lichen, in flat frills.
  const lichen = matte("#b9cbb2", { roughness: 1 });
  for (let i = 0; i < 26; i += 1) {
    const x = [-2.6, 2.9, 0.3][i % 3] + (rand() - 0.5) * 1.2;
    const z = [0.9, 0.1, 2.9][i % 3] + (rand() - 0.5) * 0.9;
    const s = 0.08 + rand() * 0.13;
    group.add(ball([s, 0.022, s], [x, barkY(x, z), z], lichen, true));
  }
  const out = fuse(group);
  const browns = [
    broadLeaf(1.2, 0.75, "#cf8436", "#9a4f1e"),
    broadLeaf(1, 0.6, "#b8622c", "#7d3d1a"),
  ];
  [
    [-2.2, -1.5, 0.6],
    [2.3, -1.4, 2.1],
    [-3.5, 0.3, 4.4],
    [3.9, 0.2, 1],
    [-1.4, 3.4, 5.2],
    [0.4, 4.4, 1.7],
    [-3.1, 2.7, 3],
  ].forEach(([x, z, turn], i) => {
    const leaf = browns[i % 2].clone();
    leaf.position.set(x, barkY(x, z) - 0.06, z);
    leaf.rotation.y = turn;
    leaf.scale.y = 0.7;
    out.add(leaf);
  });
  return out;
}

function pooterJar() {
  const group = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#dff6fb",
    transparent: true,
    opacity: 0.26,
    roughness: 0.03,
    clearcoat: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, 0.04],
        [0.66, 0.04],
        [0.72, 0.1],
        [0.72, 1.05],
        [0.66, 1.2],
        [0.55, 1.26],
        [0.55, 1.36],
        [0.59, 1.38],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      44
    ),
    glass
  );
  body.renderOrder = 6;
  const cork = matte("#c79a62", { roughness: 1 });
  const lid = new THREE.Group();
  lid.add(
    ball([0.72, 0.03, 0.72], [0, 0.03, 0], matte("#cfeaf0", { roughness: 0.2 }))
  );
  const plug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.54, 0.32, 40),
    cork
  );
  plug.position.y = 1.4;
  plug.castShadow = true;
  lid.add(plug);
  // A bit of tape with a bug drawn on it.
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.735, 0.735, 0.44, 24, 1, true, -0.62, 1.24),
    matte("#ffffff", {
      map: paint(
        256,
        (g, w, h) => {
          g.fillStyle = "#fff6df";
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "#26331f";
          g.fillStyle = "#e8642c";
          g.lineWidth = 7;
          g.lineCap = "round";
          for (const s of [-1, 1])
            for (const dx of [-24, 0, 24]) {
              g.beginPath();
              g.moveTo(w / 2 + dx, h / 2);
              g.lineTo(w / 2 + dx * 1.7, h / 2 + s * 44);
              g.stroke();
            }
          g.beginPath();
          g.ellipse(w / 2, h / 2, 46, 28, 0, 0, 7);
          g.fill();
          g.stroke();
          g.beginPath();
          g.arc(w / 2 + 52, h / 2, 15, 0, 7);
          g.fillStyle = "#26331f";
          g.fill();
        },
        128
      ),
      roughness: 0.9,
    })
  );
  label.position.y = 0.42;
  label.renderOrder = 7;
  group.add(fuse(lid), body, label);
  return group;
}

const ALONG = 44;
const ROUND = 10;

/** A clear bendy tube that is bent anew every frame, bulges and all. */
function hose(material: THREE.Material) {
  const geometry = new THREE.BufferGeometry();
  const count = (ALONG + 1) * (ROUND + 1);
  const pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const nor = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const index: number[] = [];
  for (let i = 0; i < ALONG; i += 1)
    for (let j = 0; j < ROUND; j += 1) {
      const a = i * (ROUND + 1) + j;
      const b = a + ROUND + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  geometry.setAttribute("position", pos);
  geometry.setAttribute("normal", nor);
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.renderOrder = 8;
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 5 }, () => new THREE.Vector3())
  );
  const at = new THREE.Vector3();
  const way = new THREE.Vector3();
  const side = new THREE.Vector3();
  const other = new THREE.Vector3();
  const bend = (points: THREE.Vector3[], bulge: number | null) => {
    curve.points.forEach((p, i) => p.copy(points[i]));
    for (let i = 0; i <= ALONG; i += 1) {
      const u = i / ALONG;
      curve.getPoint(u, at);
      curve.getTangent(u, way);
      side.set(0, 0, 1).cross(way).normalize();
      other.crossVectors(way, side);
      const fat =
        bulge === null ? 1 : 1 + 1.5 * Math.exp(-(((u - bulge) / 0.055) ** 2));
      for (let j = 0; j <= ROUND; j += 1) {
        const a = (j / ROUND) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const nx = side.x * c + other.x * s;
        const ny = side.y * c + other.y * s;
        const nz = side.z * c + other.z * s;
        const k = i * (ROUND + 1) + j;
        const r = TUBE * fat;
        pos.setXYZ(k, at.x + nx * r, at.y + ny * r, at.z + nz * r);
        nor.setXYZ(k, nx, ny, nz);
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  };
  return { mesh, bend, curve };
}

// ------------------------------------------------------- silly surprises

type Silly = "button" | "bean" | "fluff";

const SILLY_SAYS: Record<Silly, string> = {
  button: "POP! A button! Whose coat is that from?",
  bean: "POP! A jelly bean! Bugs don't need those. Do you?",
  fluff: "POP! A big ball of pocket fluff! Ha!",
};

function sillyThing(kind: Silly): THREE.Group {
  const group = new THREE.Group();
  if (kind === "button") {
    const blue = matte("#3f8fd6", { roughness: 0.25 });
    const disc = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          [0, 0.05],
          [0.2, 0.05],
          [0.23, 0.1],
          [0.3, 0.1],
          [0.32, 0.05],
          [0.3, 0],
          [0, 0],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        32
      ),
      blue
    );
    disc.castShadow = true;
    group.add(disc);
    const hole = matte("#1c3f63");
    for (let i = 0; i < 4; i += 1)
      group.add(
        ball(
          [0.04, 0.012, 0.04],
          [
            Math.cos(i * 1.571 + 0.785) * 0.09,
            0.052,
            Math.sin(i * 1.571 + 0.785) * 0.09,
          ],
          hole,
          true
        )
      );
  } else if (kind === "bean") {
    const red = shell("#e23b6d", { roughness: 0.2 });
    group.add(
      limb(
        [
          [-0.15, 0.14, 0],
          [-0.06, 0.13, 0.05],
          [0.06, 0.13, 0.05],
          [0.15, 0.14, 0],
        ],
        [0.125, 0.135, 0.135, 0.125],
        red
      )
    );
  } else {
    const wool = ["#8fb2cf", "#a7c3da", "#7a9dbd"].map((c) =>
      matte(c, { roughness: 1 })
    );
    const rand = rng(5);
    for (let i = 0; i < 34; i += 1) {
      const y = 1 - 2 * ((i + 0.5) / 34);
      const r = Math.sqrt(1 - y * y);
      const s = 0.07 + rand() * 0.05;
      group.add(
        ball(
          s,
          [
            Math.cos(i * 2.4) * r * 0.17,
            0.2 + y * 0.15,
            Math.sin(i * 2.4) * r * 0.17,
          ],
          wool[i % 3],
          true
        )
      );
    }
  }
  return fuse(group);
}

interface Runner {
  actor: Actor;
  at: THREE.Vector3;
  goal: THREE.Vector3;
  turn: number;
  wait: number;
  /** How long it has been in the wind, 0 to 1. */
  pull: number;
  /** Springs left, and the one it is in the middle of. */
  pings: number;
  crouch: number;
  hop: { from: THREE.Vector3; to: THREE.Vector3; part: number } | null;
}

/** Whatever is whizzing up the tube. */
interface Ride {
  node: THREE.Object3D;
  actor: Actor | null;
  silly: Silly | null;
  part: number;
  /** Where it jams, and for how long yet. */
  stuck: number;
}

export const fwoop: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  world.setView({
    from: [0, 7.1, 7.6],
    at: [0, 0.7, 0.55],
    half: 3.7,
    tall: { from: [0, 9.6, 8], at: [0, 0.7, 0.5], half: 2.55 },
    low: { from: [0, 8, 7.4], at: [0, 0.7, -0.7], half: 3.7 },
  });
  world.mow([-10, 10], [-3.1, 9]);
  world.noHides();
  scene.add(barkTop(), garden());

  const jar = pooterJar();
  const orange = matte("#ef7a2a", { roughness: 0.3 });
  const plastic = new THREE.MeshPhysicalMaterial({
    color: "#e6fbff",
    emissive: "#8fd8e6",
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.46,
    roughness: 0.08,
    clearcoat: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pipe = hose(plastic);
  const mouthpiece = hose(
    matte("#e8505a", { roughness: 0.3, side: THREE.DoubleSide })
  );
  const nozzle = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.19, -0.16],
        [0.21, -0.14],
        [0.14, 0.06],
        [0.14, 0.3],
        [0.11, 0.3],
        [0.11, 0.04],
        [0.17, -0.15],
        [0.19, -0.16],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      28
    ),
    orange
  );
  nozzle.castShadow = true;
  scene.add(jar, pipe.mesh, mouthpiece.mesh, nozzle);

  // Crumbs, moss and dust lying about, ready to be pulled in.
  const CRUMBS = 90;
  const crumbs = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    matte("#ffffff", { roughness: 1 }),
    CRUMBS
  );
  crumbs.castShadow = true;
  crumbs.frustumCulled = false;
  const tones = ["#d9b98a", "#a7c25a", "#7d5a38", "#e9dcc0", "#c98a4a"];
  const bits = Array.from({ length: CRUMBS }, (_, i) => {
    crumbs.setColorAt(i, new THREE.Color(tones[i % tones.length]));
    return {
      at: new THREE.Vector3(),
      size: 0.03 + ((i * 13) % 10) * 0.0055,
      flat: i % 3 === 0 ? 0.35 : 0.9,
      /** Being pulled in, 0 to 1; below 0 it is gone for a bit. */
      gone: 0,
    };
  });
  scene.add(crumbs);

  const breeze = new THREE.Mesh(
    new THREE.RingGeometry(0.93, 1, 48),
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  breeze.rotation.x = -Math.PI / 2;
  breeze.renderOrder = 4;
  scene.add(breeze);

  let isHeld = false;
  let left = 0;
  let puffIn = 0;
  let isReady = true;
  let sillyIn = 2;
  let hasSaidPing = false;
  let hasSaidNear = false;
  let ride: Ride | null = null;
  let runners: Runner[] = [];
  let toy: {
    node: THREE.Group;
    kind: Silly;
    at: THREE.Vector3;
    pull: number;
  } | null = null;
  let inJar: THREE.Object3D | null = null;
  const spot = new THREE.Vector3(1.2, TOP, 1);
  const goal = spot.clone();
  const jarAt = new THREE.Vector3();

  const isTall = () => {
    const { width, height } = world.size();
    return width / height < 0.8;
  };
  const edge = () =>
    isTall()
      ? { x: 2.1, back: -1.7, front: 1.9 }
      : { x: 2.9, back: world.size().height < 480 ? -0.7 : -1.4, front: 1.5 };

  const somewhere = (out = new THREE.Vector3()) => {
    const e = edge();
    const x = (Math.random() * 2 - 1) * e.x;
    const z = e.back + Math.random() * (e.front - e.back);
    return out.set(x, barkY(x, z), z);
  };
  const keepIn = (at: THREE.Vector3) => {
    const e = edge();
    at.x = THREE.MathUtils.clamp(at.x, -e.x, e.x);
    at.z = THREE.MathUtils.clamp(at.z, e.back, e.front);
    at.y = barkY(at.x, at.z);
    return at;
  };
  for (const bit of bits) {
    bit.at.set((Math.random() * 2 - 1) * 3.6, 0, -1.7 + Math.random() * 4.4);
    bit.at.y = barkY(bit.at.x, bit.at.z);
  }

  const addRunner = () => {
    let id: BugId = world.nextBug();
    // Two of a kind would be one to choose from.
    for (let i = 0; i < 5; i += 1) {
      if (runners.every((r) => r.actor.id !== id)) break;
      id = world.nextBug();
    }
    const actor = world.addBug(id, DRAWN[id] * SMALL);
    const at = somewhere();
    // Out from an edge, from a different side each time.
    if (Math.random() < 0.7) at.x = (Math.random() < 0.5 ? -1 : 1) * 5.2;
    else if (world.size().height >= 480) at.z = -2.6;
    runners.push({
      actor,
      at,
      goal: somewhere(),
      turn: 0,
      wait: 0,
      pull: 0,
      pings: id === "springtail" ? 2 + Math.round(world.hard() * 2) : 0,
      crouch: 0,
      hop: null,
    });
  };

  const next = () => {
    isReady = true;
    ride = null;
    if (inJar) scene.remove(inJar);
    inJar = null;
    hasSaidNear = false;
    while (runners.length < 2) addRunner();
    sillyIn -= 1;
    if (sillyIn <= 0 && !toy) {
      sillyIn = 2 + Math.floor(Math.random() * 2);
      const kinds: Silly[] = ["button", "bean", "fluff"];
      const kind = kinds[Math.floor(Math.random() * 3)];
      const node = sillyThing(kind);
      const at = somewhere();
      node.position.copy(at);
      node.rotation.y = Math.random() * 6;
      scene.add(node);
      toy = { node, kind, at, pull: 0 };
    }
  };
  addRunner();
  addRunner();

  const board = (r: Runner) => {
    runners = runners.filter((x) => x !== r);
    isReady = false;
    ride = {
      node: r.actor.holder,
      actor: r.actor,
      silly: null,
      part: 0,
      stuck: 0,
    };
    world.sound("fwoop");
    world.say("Fwoop!");
  };

  const run = (r: Runner, isWindy: boolean, dt: number, t: number) => {
    const { actor, at } = r;
    if (actor.isCaught) return;
    const hard = world.hard();
    const { holder } = actor;
    if (r.hop) {
      const { hop } = r;
      hop.part = Math.min(1, hop.part + dt / 0.5);
      at.lerpVectors(hop.from, hop.to, hop.part);
      holder.position.copy(at);
      holder.position.y += Math.sin(hop.part * Math.PI) * 1.5;
      holder.rotation.set(-hop.part * Math.PI * 2, r.turn, 0, "YXZ");
      if (hop.part < 1) return;
      r.hop = null;
      r.wait = 0.5;
      holder.rotation.set(0, r.turn, 0);
      // Whoever waited where it lands has it.
      if (
        isWindy &&
        Math.hypot(at.x - spot.x, at.z - spot.z) < NEAR * 1.35 &&
        isReady
      )
        board(r);
      return;
    }
    const far = Math.hypot(at.x - spot.x, at.z - spot.z);
    const isNear = isWindy && far < NEAR;
    if (r.crouch > 0) {
      r.crouch -= dt;
      actor.want.shy = 1;
      holder.position.copy(at);
      holder.position.x += Math.sin(t * 60) * 0.03;
      holder.scale.set(1.08, 0.75, 1.08);
      if (r.crouch > 0) return;
      holder.scale.setScalar(1);
      actor.want.shy = 0;
      r.pings -= 1;
      r.pull = 0;
      const to = at
        .clone()
        .add(
          new THREE.Vector3(
            Math.sin(r.turn),
            0,
            Math.cos(r.turn)
          ).multiplyScalar(1.6)
        );
      r.hop = { from: at.clone(), to: keepIn(to), part: 0 };
      world.sound("boing");
      if (!hasSaidPing) {
        hasSaidPing = true;
        world.say("Ping! Springtails jump the way they face. Aim ahead!");
      }
      return;
    }
    if (isWindy && isReady && r.pings > 0 && far < 1.15) {
      // It faces into the middle, where there's room to land.
      const e = edge();
      const ahead = Math.abs(at.x + Math.sin(r.turn) * 1.6) > e.x;
      if (ahead) r.turn = Math.atan2(-at.x, 0.4 - at.z);
      holder.rotation.y = r.turn;
      r.crouch = 0.42 - hard * 0.14;
      return;
    }
    if (isNear && isReady) {
      if (!hasSaidNear) {
        hasSaidNear = true;
        world.say("Hold it there... hold it...");
      }
      r.pull += dt / (0.8 + hard * 0.45);
      actor.want.walk = 1;
      // Little legs going one way, and the wind the other.
      const strong = r.pull * 0.9 + 0.25;
      at.x += (spot.x - at.x) * dt * strong * 2;
      at.z += (spot.z - at.z) * dt * strong * 2;
      at.y = barkY(at.x, at.z);
      holder.position.copy(at);
      holder.position.x += Math.sin(t * 46) * 0.035 * r.pull;
      holder.position.y += r.pull * 0.16;
      const away = Math.atan2(at.x - spot.x, at.z - spot.z);
      holder.rotation.set(-0.3 * r.pull, far > 0.12 ? away : r.turn, 0, "YXZ");
      if (r.pull >= 1) board(r);
      return;
    }
    r.pull = Math.max(0, r.pull - dt * 1.4);
    r.wait -= dt;
    const way = r.goal.clone().sub(at).setY(0);
    const isScared = isWindy && far < 1.7;
    if (way.length() < 0.12) {
      somewhere(r.goal);
      r.wait = isScared ? 0 : 0.3 + Math.random() * (1.6 - hard);
    } else if (r.wait <= 0) {
      const speed = (0.75 + hard * 0.85) * (isScared ? 1.35 : 1);
      const turn = Math.atan2(way.x, way.z) - r.turn;
      r.turn +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6);
      at.x += Math.sin(r.turn) * speed * dt;
      at.z += Math.cos(r.turn) * speed * dt;
      actor.want.walk = 1;
    } else actor.want.walk = 0;
    at.y = barkY(at.x, at.z);
    holder.position.copy(at);
    holder.rotation.set(0, r.turn, 0);
  };

  const pullBits = (isWindy: boolean, dt: number, t: number) => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const mouth = nozzle.position;
    bits.forEach((bit, i) => {
      const far = Math.hypot(bit.at.x - spot.x, bit.at.z - spot.z);
      if (bit.gone < 0) {
        bit.gone += dt;
        if (bit.gone >= 0) {
          bit.gone = 0;
          somewhere(bit.at);
        }
      } else if (bit.gone > 0 || (isWindy && far < 1.05)) {
        bit.gone += dt * (bit.gone > 0 ? 3 : 1.05 - far);
        if (bit.gone >= 1) bit.gone = -3 - Math.random() * 5;
      }
      const k = Math.max(0, bit.gone);
      const at = bit.at.clone().lerp(mouth, k * k);
      const swirl = k * (1 - k) * 0.7;
      at.x += Math.cos(t * 14 + i) * swirl;
      at.z += Math.sin(t * 14 + i) * swirl;
      const size = bit.gone < 0 ? 0 : bit.size * (1 - k * 0.6);
      m.compose(
        at,
        q.setFromEuler(e.set(i + k * 9, i * 2, k * 7)),
        s.set(size, size * bit.flat, size)
      );
      crumbs.setMatrixAt(i, m);
    });
    crumbs.instanceMatrix.needsUpdate = true;
  };

  const travel = (dt: number, t: number) => {
    if (!ride) return null;
    const now = ride;
    if (now.actor?.isCaught) return null;
    if (now.stuck > 0) {
      now.stuck -= dt;
      if (now.stuck <= 0) {
        world.sound("pop");
        if (now.silly) world.say(SILLY_SAYS[now.silly]);
      }
      return now.part + Math.sin(t * 48) * 0.012;
    }
    const before = now.part;
    now.part += dt / (now.silly && before >= 0.45 ? 0.28 : 0.72);
    if (now.silly && before < 0.45 && now.part >= 0.45) {
      now.part = 0.45;
      now.stuck = 1.2;
      world.say("Uh-oh. Something's stuck...");
      world.sound("empty");
      return now.part;
    }
    if (now.part < 1) return now.part;
    // Into the jar.
    ride = null;
    now.node.scale.setScalar(now.silly ? 0.85 : 0.72);
    now.node.position.copy(jarAt).add(new THREE.Vector3(0, 0.1, 0.1));
    now.node.rotation.set(0, 0.4, 0);
    sparkles.burst(jarAt.clone().setY(TOP + 1), 12, 1);
    if (now.actor) {
      const { actor } = now;
      actor.want.walk = 1;
      world.after(0.75, () => {
        actor.holder.scale.setScalar(1);
        world.catchBug(actor);
      });
    } else {
      if (inJar) scene.remove(inJar);
      inJar = now.node;
      isReady = true;
    }
    return null;
  };

  const place = () => {
    if (isTall()) jarAt.set(1.3, 0, 3.85);
    else if (world.size().height < 480) jarAt.set(3.55, 0, 1.5);
    else jarAt.set(3, 0, 2.55);
    jarAt.y = barkY(jarAt.x, jarAt.z);
    jar.position.copy(jarAt);
  };

  const follow = (p: PointerInfo) => {
    const at = world.onGround(p, TOP);
    if (!at) return;
    goal.set(at.x, 0, at.z - AHEAD);
    keepIn(goal);
  };

  return {
    next,
    update(dt, t) {
      place();
      if (!isHeld) left -= dt;
      const isWindy = (isHeld || left > 0) && !ride && isReady;
      if (!isHeld && left < -1.2) {
        goal.set(jarAt.x - 1.9, 0, jarAt.z - 1.7);
        keepIn(goal);
      }
      spot.lerp(goal, Math.min(1, dt * (isHeld ? 15 : 5)));
      spot.y = barkY(spot.x, spot.z);

      const down = isWindy ? 0.3 : 0.62 + Math.sin(t * 1.8) * 0.05;
      nozzle.position.x = spot.x;
      nozzle.position.z = spot.z;
      nozzle.position.y +=
        (spot.y + down - nozzle.position.y) * Math.min(1, dt * 12);
      if (isWindy) nozzle.position.x += Math.sin(t * 70) * 0.012;

      const bulge = travel(dt, t);
      const tip = nozzle.position.clone();
      tip.y += 0.2;
      const cork = jarAt.clone();
      cork.y += 1.5;
      cork.x -= 0.24;
      const high = 2.9 + Math.sin(t * 1.3) * 0.05;
      pipe.bend(
        [
          tip,
          tip.clone().add(new THREE.Vector3(0.12, 0.85, -0.1)),
          tip
            .clone()
            .lerp(cork, 0.5)
            .setY(high)
            .add(new THREE.Vector3(0, 0, -0.35)),
          cork.clone().add(new THREE.Vector3(-0.16, 0.75, -0.05)),
          cork,
        ],
        bulge
      );
      const other = cork.clone().add(new THREE.Vector3(0.46, 0, 0.05));
      mouthpiece.bend(
        [0, 0.55, 0.95, 0.95, 0.5].map((y, i) =>
          other
            .clone()
            .add(new THREE.Vector3(i * i * 0.13, y, i * 0.3 + i * i * 0.05))
        ),
        null
      );
      if (ride && bulge !== null) {
        const u = THREE.MathUtils.clamp(bulge, 0, 1);
        pipe.curve.getPoint(u, ride.node.position);
        const s = ride.silly ? 0.62 : 0.46;
        ride.node.scale.setScalar(s);
        ride.node.position.y -= 0.12 * s;
        if (ride.stuck <= 0) ride.node.rotation.set(t * 13, t * 9, 0);
      }

      for (const r of [...runners]) run(r, isWindy, dt, t);
      pullBits(isWindy, dt, t);

      if (toy) {
        const far = Math.hypot(toy.at.x - spot.x, toy.at.z - spot.z);
        toy.pull = Math.max(
          0,
          toy.pull + (isWindy && far < 0.55 ? dt * 2.6 : -dt * 2)
        );
        toy.node.position.copy(toy.at);
        toy.node.position.y += toy.pull * 0.14;
        toy.node.rotation.z = Math.sin(t * 40) * 0.16 * toy.pull;
        if (toy.pull >= 1) {
          ride = {
            node: toy.node,
            actor: null,
            silly: toy.kind,
            part: 0,
            stuck: 0,
          };
          toy = null;
          isReady = false;
          world.sound("suck");
        }
      }

      puffIn -= dt;
      if (isWindy && puffIn <= 0) {
        puffIn = 0.42;
        world.sound("suck");
      }
      const wind = breeze.material as THREE.MeshBasicMaterial;
      const beat = (t * 1.9) % 1;
      wind.opacity = isWindy ? 0.55 * Math.sin(beat * Math.PI) : 0;
      breeze.position.set(spot.x, spot.y + 0.09, spot.z);
      breeze.scale.setScalar(1.05 - beat * 0.8);
    },
    down(p) {
      isHeld = true;
      left = 0;
      puffIn = 0;
      follow(p);
    },
    move(p) {
      if (isHeld) follow(p);
    },
    up() {
      isHeld = false;
      left = 0.35;
    },
    targets() {
      if (!isReady) return [];
      // Where the finger goes, a little below what it is after.
      const under = (name: string, spot: THREE.Vector3) => ({
        name,
        ...world.onScreen(new THREE.Vector3(spot.x, TOP, spot.z + AHEAD)),
      });
      return [
        ...runners.map((r) => under("bug", r.hop?.to ?? r.at)),
        ...(toy ? [under("silly", toy.at)] : []),
      ];
    },
    win() {
      const actor = ride?.actor ?? runners[0]?.actor;
      if (!actor) return;
      runners = runners.filter((r) => r.actor !== actor);
      ride = null;
      isReady = false;
      actor.holder.scale.setScalar(1);
      world.catchBug(actor);
    },
  };
};
