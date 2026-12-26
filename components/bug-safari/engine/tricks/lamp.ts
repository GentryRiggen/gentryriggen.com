/**
 * Moth Night: a white sheet on a line, a lamp, and patience. Moths come
 * spiralling out of the dark, dance about and settle; only one that has
 * settled can be said hello to. Tap too much and they all flutter off for a
 * bit. The big ones come last.
 */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import { DRAWN } from "../explore";
import { bark } from "../habitats";
import { ball, curl, fuse, limb, matte, paint, rng } from "../kit";
import type { Actor, MakeTrick } from "./base";

const SHEET_X = 2.45;
const SHEET_Y = 3.1;
const FOOT = 0.42;
const SHEET_Z = -1;
const MIDDLE = new THREE.Vector3(0, FOOT + SHEET_Y / 2, SHEET_Z);
const LAMP = new THREE.Vector3(1.95, 0, 1.9);
const FLAME = LAMP.clone().add(new THREE.Vector3(0, 1.02, 0));
const OUT = new THREE.Vector3(0, 0, 1);

const fold = (x: number, y: number) =>
  Math.sin(x * 4.1 + Math.sin(y * 1.3) * 0.5) * 0.05 * (0.5 + y / SHEET_Y) +
  Math.sin(x * 9.3 + y) * 0.012;

// ------------------------------------------------------------- the props

function line(): THREE.Group {
  const group = new THREE.Group();
  const wood = bark(52, "#a98660", "#604629");
  const rope = matte("#e8dcc0", { roughness: 1 });
  const peg = matte("#e0a75e", { roughness: 0.7 });
  for (const s of [1, -1])
    group.add(
      limb(
        [
          [s * 2.78, -0.2, SHEET_Z],
          [s * 2.72, FOOT + SHEET_Y + 0.5, SHEET_Z],
        ],
        [0.1, 0.075],
        wood
      )
    );
  const top = FOOT + SHEET_Y + 0.14;
  group.add(
    curl(
      [
        [-2.74, top + 0.1, SHEET_Z],
        [0, top - 0.06, SHEET_Z],
        [2.74, top + 0.1, SHEET_Z],
      ],
      0.025,
      0.025,
      rope,
      40
    )
  );
  for (let i = 0; i < 5; i += 1) {
    const x = -2.25 + i * 1.125;
    const y = top - 0.06 + (x / 2.74) ** 2 * 0.16;
    for (const s of [1, -1]) {
      const half = ball([0.035, 0.14, 0.03], [x, y, SHEET_Z + s * 0.045], peg);
      half.rotation.x = s * 0.14;
      group.add(half);
    }
  }
  return fuse(group);
}

function sheet(): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(SHEET_X * 2, SHEET_Y, 90, 30);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i) + SHEET_Y / 2;
    const isUp = y / SHEET_Y;
    // It hangs from its pegs, and the hem swings free.
    const sag =
      -Math.abs(Math.sin(((x + 2.25) / 1.125) * Math.PI)) * 0.08 * isUp ** 6 +
      ((x / 2.74) ** 2 * 0.16 - 0.03) * isUp ** 2 +
      Math.sin(x * 2.3) * 0.035 * (1 - isUp);
    pos.setXYZ(i, x, pos.getY(i) + sag, fold(x, y));
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    matte("#e9e6de", { roughness: 1, side: THREE.DoubleSide })
  );
  mesh.position.copy(MIDDLE);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** An old camping lantern, on a stump. */
function lantern() {
  const group = new THREE.Group();
  const still = new THREE.Group();
  const red = matte("#cf3f3a", { roughness: 0.3, metalness: 0.1 });
  const steel = matte("#cfd4d8", { roughness: 0.3, metalness: 0.7 });
  const turned = (points: [number, number][], material: THREE.Material) => {
    const mesh = new THREE.Mesh(
      new THREE.LatheGeometry(
        points.map(([x, y]) => new THREE.Vector2(x, y)),
        36
      ),
      material
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  still.add(
    turned(
      [
        [0, 0.5],
        [0.5, 0.5],
        [0.54, 0.46],
        [0.56, 0.1],
        [0.68, -0.1],
      ],
      bark(57, "#9a7650", "#5a4024")
    ),
    ball([0.5, 0.03, 0.5], [0, 0.5, 0], matte("#d8b27c", { roughness: 0.9 })),
    turned(
      [
        [0, 0.52],
        [0.34, 0.52],
        [0.37, 0.56],
        [0.36, 0.68],
        [0.24, 0.76],
        [0.2, 0.8],
      ],
      red
    ),
    turned(
      [
        [0.24, 1.24],
        [0.33, 1.27],
        [0.3, 1.34],
        [0.17, 1.46],
        [0.08, 1.48],
        [0.07, 1.55],
        [0, 1.56],
      ],
      red
    )
  );
  for (let i = 0; i < 4; i += 1) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const x = Math.cos(a) * 0.3;
    const z = Math.sin(a) * 0.3;
    still.add(
      limb(
        [
          [x, 0.7, z],
          [x, 1.27, z],
        ],
        [0.016, 0.016],
        steel
      )
    );
  }
  still.add(
    curl(
      [
        [-0.34, 1.26, 0],
        [-0.32, 1.72, 0],
        [0, 1.92, 0],
        [0.32, 1.72, 0],
        [0.34, 1.26, 0],
      ],
      0.02,
      0.02,
      steel,
      30
    )
  );
  const glass = new THREE.MeshStandardMaterial({
    color: "#efe6cf",
    roughness: 0.15,
    emissive: "#ffc766",
    emissiveIntensity: 0,
  });
  const globe = ball([0.24, 0.26, 0.24], [0, 1.02, 0], glass);
  globe.castShadow = false;
  group.add(fuse(still), globe);
  return { group, glass };
}

const softDot = (inner: string) =>
  paint(128, (g, w, h) => {
    const c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    c.addColorStop(0, inner);
    c.addColorStop(0.3, "rgba(255,205,120,0.35)");
    c.addColorStop(1, "rgba(255,190,90,0)");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
  });

/** The light you can see in the air, from the lamp to the sheet. */
function beam(): THREE.Mesh {
  const way = MIDDLE.clone().sub(FLAME);
  const long = way.length();
  const geometry = new THREE.CylinderGeometry(1.9, 0.14, long, 48, 1, true);
  geometry.translate(0, long / 2, 0);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: "#ffd68a",
      map: paint(64, (g, w, h) => {
        const c = g.createLinearGradient(0, 0, 0, h);
        c.addColorStop(0, "#000000");
        c.addColorStop(1, "#ffffff");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
      }),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  mesh.position.copy(FLAME);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    way.normalize()
  );
  mesh.renderOrder = 6;
  return mesh;
}

/** A plump owl, for peeping over the top of the sheet. */
function owl() {
  const group = new THREE.Group();
  const still = new THREE.Group();
  const brown = matte("#8a6a4c", { roughness: 1 });
  const cream = matte("#ecd9b4", { roughness: 1 });
  still.add(
    ball([0.52, 0.5, 0.42], [0, 0.1, 0], brown),
    ball([0.55, 0.6, 0.42], [0, -0.55, -0.02], brown),
    ball([0.24, 0.25, 0.1], [0.2, 0.12, 0.34], cream),
    ball([0.24, 0.25, 0.1], [-0.2, 0.12, 0.34], cream),
    ball([0.05, 0.09, 0.09], [0, -0.03, 0.46], matte("#f0a03a"))
  );
  for (const s of [1, -1]) {
    const tuft = ball([0.08, 0.2, 0.08], [0.34 * s, 0.52, 0], brown);
    tuft.rotation.z = -0.5 * s;
    still.add(tuft);
  }
  const eyes = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: "#ffc93a",
    emissive: "#ffb01f",
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const dark = matte("#14110f", { roughness: 0.1 });
  const spark = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  for (const s of [1, -1])
    eyes.add(
      ball([0.16, 0.16, 0.06], [0.2 * s, 0, 0], gold),
      ball([0.09, 0.1, 0.05], [0.19 * s, 0, 0.035], dark),
      ball(0.025, [0.19 * s + 0.035, 0.04, 0.085], spark, true)
    );
  const pair = fuse(eyes);
  pair.position.set(0, 0.13, 0.41);
  group.add(fuse(still), pair);
  return { group, eyes: pair };
}

function batShadow() {
  const group = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({
    color: "#2a1c10",
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const body = new THREE.Shape();
  body.absellipse(0, 0, 0.13, 0.26, 0, Math.PI * 2);
  const ears = new THREE.Shape();
  ears.moveTo(-0.12, 0.16);
  ears.lineTo(-0.11, 0.42);
  ears.lineTo(0, 0.25);
  ears.lineTo(0.11, 0.42);
  ears.lineTo(0.12, 0.16);
  group.add(
    new THREE.Mesh(new THREE.ShapeGeometry(body, 20), dark),
    new THREE.Mesh(new THREE.ShapeGeometry(ears), dark)
  );
  const wing = new THREE.Shape();
  wing.moveTo(0.08, 0.14);
  wing.quadraticCurveTo(0.4, 0.5, 0.62, 0.36);
  wing.quadraticCurveTo(0.95, 0.3, 1.1, -0.1);
  wing.quadraticCurveTo(0.9, 0.02, 0.78, -0.14);
  wing.quadraticCurveTo(0.6, 0.02, 0.45, -0.16);
  wing.quadraticCurveTo(0.28, 0, 0.08, -0.14);
  const wings = [1, -1].map((s) => {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(wing, 14), dark);
    mesh.scale.x = s;
    group.add(mesh);
    return mesh;
  });
  dark.side = THREE.DoubleSide;
  group.traverse((node) => {
    node.renderOrder = 4;
  });
  group.visible = false;
  return { group, wings };
}

const COATS = ["#a58a68", "#c4b092", "#8c7a6c", "#b89a62", "#9c8f86"];

/** Soft bands and one small spot, tinted by each moth's own brown. */
function wingPattern(seed: number): THREE.Texture {
  const map = paint(128, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    const rand = rng(seed);
    for (const [x, wide, tone] of [
      [0.28, 5, "rgba(70,45,25,0.55)"],
      [0.5, 9, "rgba(255,240,205,0.9)"],
      [0.6, 6, "rgba(70,45,25,0.6)"],
      [0.88, 14, "rgba(80,55,35,0.45)"],
    ] as const) {
      g.strokeStyle = tone;
      g.lineWidth = wide * (0.7 + rand() * 0.6);
      g.beginPath();
      for (let k = 0; k <= 16; k += 1)
        g.lineTo(w * x + (k % 2 ? 4 : -4) + (k / 16) * 8, (h * k) / 16);
      g.stroke();
    }
    g.fillStyle = "#3c2716";
    g.beginPath();
    g.arc(w * 0.43, h * 0.3, 6 + rand() * 3, 0, 7);
    g.fill();
  });
  // The wing's shape lays it out in units; this fits it to one wing.
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.85, 1.5);
  map.offset.set(0, 0.52);
  return map;
}

/** Any little brown moth: two wings and a furry middle. */
function plainMoth(seed: number, materials: THREE.Material[]) {
  const node = new THREE.Group();
  const coat = materials[seed % materials.length];
  const shape = new THREE.Shape();
  shape.moveTo(0.02, 0.16);
  shape.quadraticCurveTo(0.3, 0.3, 0.52, 0.12);
  shape.quadraticCurveTo(0.46, -0.06, 0.3, -0.1);
  shape.quadraticCurveTo(0.4, -0.26, 0.2, -0.34);
  shape.quadraticCurveTo(0.06, -0.3, 0.02, -0.1);
  const wings = [1, -1].map((s) => {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8), coat);
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.x = s;
    mesh.castShadow = true;
    pivot.position.y = 0.07;
    pivot.add(mesh);
    node.add(pivot);
    return pivot;
  });
  const body = new THREE.Group();
  body.add(
    ball([0.065, 0.06, 0.2], [0, 0.07, -0.06], coat, true),
    ball(0.07, [0, 0.08, 0.14], coat, true)
  );
  node.add(fuse(body));
  node.scale.setScalar(0.64 + (seed % 4) * 0.08);
  return { node, wings };
}

// -------------------------------------------------------------- the night

interface Visitor {
  node: THREE.Object3D;
  actor: Actor | null;
  wings: THREE.Object3D[];
  /** Coming, about to land, at rest, or off into the dark. */
  is: "fly" | "land" | "sit" | "gone";
  wait: number;
  age: number;
  /** How long it dances before it settles. */
  dance: number;
  spin: number;
  start: number;
  spot: THREE.Vector3;
  turn: number;
  sit: number;
  open: number;
}

export const lamp: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  world.setView({
    from: [0.1, 2.5, 8.1],
    at: [0.1, 2.12, SHEET_Z],
    half: 3.3,
    tall: { from: [0, 3.1, 10], at: [0, 2.35, SHEET_Z], half: 2.95 },
    low: { from: [0, 3, 10], at: [0, 2.62, SHEET_Z], half: 3.5 },
  });
  world.mow([-3, 3.2], [-1.6, 2.6]);
  // No spider's web or hiding place where the sheet hangs.
  for (const child of world.habitat.group.children) {
    let hasWeb = false;
    child.traverse((node) => {
      if ((node as THREE.LineSegments).isLineSegments) hasWeb = true;
    });
    if (hasWeb) child.visible = false;
  }
  world.noHides();

  const cloth = sheet();
  const { group: lampPost, glass } = lantern();
  lampPost.position.copy(LAMP);
  const cone = beam();
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: softDot("rgba(255,244,205,1)"),
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    })
  );
  halo.position.copy(FLAME);
  halo.scale.setScalar(3.4);
  halo.renderOrder = 7;
  const glow = new THREE.SpotLight("#ffcf85", 0, 14, 0.92, 0.75, 1.1);
  // From a little in front of the glass, so the lamp is in nobody's way.
  glow.position.copy(FLAME).add(new THREE.Vector3(-0.5, 0.5, 0.9));
  glow.target.position.copy(MIDDLE);
  glow.castShadow = true;
  glow.shadow.mapSize.set(1024, 1024);
  glow.shadow.bias = -0.002;
  glow.shadow.radius = 5;
  const near = new THREE.PointLight("#ffbf66", 0, 6, 1.6);
  near.position.copy(FLAME).add(new THREE.Vector3(0, 0.2, 0.5));
  const { group: friend, eyes } = owl();
  friend.position.set(-1, 0, SHEET_Z - 0.78);
  friend.visible = false;
  const { group: bat, wings: batWings } = batShadow();
  scene.add(
    line(),
    cloth,
    lampPost,
    cone,
    halo,
    glow,
    glow.target,
    near,
    friend,
    bat
  );

  // Specks that spin round any light on a summer night.
  const SPECKS = 34;
  const speckAt = new Float32Array(SPECKS * 3);
  const speckShape = new THREE.BufferGeometry();
  speckShape.setAttribute("position", new THREE.BufferAttribute(speckAt, 3));
  const speckLook = new THREE.PointsMaterial({
    color: "#fff0c4",
    size: 0.07,
    map: softDot("#ffffff"),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const specks = new THREE.Points(speckShape, speckLook);
  specks.frustumCulled = false;
  specks.renderOrder = 7;
  scene.add(specks);

  const coats = COATS.map((color, i) =>
    matte(color, {
      side: THREE.DoubleSide,
      roughness: 1,
      map: wingPattern(i + 1),
    })
  );

  let isOn = false;
  let power = 0;
  let fuss = 0;
  let visitors: Visitor[] = [];
  let special: BugId = world.nextBug();
  let owlTime = -1;
  let batTime = -1;
  let surpriseIn = 2;
  let hasSaidLanded = false;

  /** Somewhere on the sheet with room round it. */
  const roomOnSheet = (gap: number, x = SHEET_X - 0.65) => {
    const at = new THREE.Vector3();
    const best = new THREE.Vector3(0, 2, 0);
    let most = -9;
    // On a phone on its side, the words cover the top.
    const isLow = world.size().height < 480;
    for (let i = 0; i < 40; i += 1) {
      at.set(
        (Math.random() * 2 - 1) * x,
        FOOT + 0.75 + Math.random() * (SHEET_Y - (isLow ? 2.05 : 1.4)),
        0
      );
      // The lamp stands before that corner.
      if (at.x > 0.75 && at.y < 1.8) continue;
      // The most room there is, and more beside somebody special.
      const room = Math.min(
        9,
        ...visitors.map(
          (v) =>
            Math.hypot(v.spot.x - at.x, v.spot.y - at.y) - (v.actor ? 0.4 : 0)
        )
      );
      if (room > most) {
        most = room;
        best.copy(at);
      }
      if (room > gap) break;
    }
    at.copy(best);
    at.z = SHEET_Z + fold(at.x, at.y - FOOT) + 0.05;
    return at;
  };

  const invite = (actor: Actor | null, wait: number) => {
    const seed = Math.floor(Math.random() * 99);
    const plain = actor ? null : plainMoth(seed, coats);
    const node = actor?.holder ?? (plain?.node as THREE.Object3D);
    if (!actor) scene.add(node);
    const isBig = actor?.id === "atlasmoth" || actor?.id === "lunamoth";
    const hard = world.hard();
    const start = Math.random() * Math.PI * 2;
    node.position.set(Math.cos(start) * 7, 2.5 + Math.sin(start) * 4, 2);
    node.visible = false;
    visitors.push({
      node,
      actor,
      wings: plain?.wings ?? [],
      is: "fly",
      wait,
      age: 0,
      dance: (isBig ? 4.6 : 2.6) + Math.random() * 1.6 + hard,
      spin: (Math.random() < 0.5 ? -1 : 1) * (isBig ? 1.3 : 2.1 + hard * 0.7),
      start,
      spot: roomOnSheet(isBig ? 1.3 : 0.8, isBig ? 1.1 : undefined),
      turn: (Math.random() - 0.5) * 1.5,
      sit: 0,
      open: 1,
    });
  };

  const sendHome = (v: Visitor) => {
    if (v.actor) world.removeBug(v.actor);
    else {
      scene.remove(v.node);
      v.node.traverse((node) => {
        const { geometry } = node as THREE.Mesh;
        // The kit's ball is shared; only what was cut here goes.
        if (geometry?.type === "ShapeGeometry") geometry.dispose();
      });
    }
  };

  const next = () => {
    visitors.forEach(sendHome);
    visitors = [];
    isOn = false;
    fuss = 0;
    owlTime = -1;
    batTime = -1;
    friend.visible = false;
    bat.visible = false;
    special = world.nextBug();
    world.say("The lamp's gone out. Tap it on again!");
  };

  const turnOn = () => {
    isOn = true;
    hasSaidLanded = false;
    world.sound("click");
    sparkles.burst(FLAME.clone(), 10, 0.7);
    world.say("Shh... wait. Here they come, out of the dark!");
    const hard = world.hard();
    const isBig = special === "atlasmoth";
    const plain = 2 + Math.round(hard * 4);
    const actor = world.addBug(special, DRAWN[special] * (1 - hard * 0.14));
    invite(actor, isBig ? 5 : 1.4 + Math.random() * (2.5 + hard * 2));
    for (let i = 0; i < plain; i += 1)
      invite(null, 0.3 + i * 0.8 + Math.random());
    if (isBig)
      world.after(5.2, () => {
        if (isOn && special === "atlasmoth" && !actor.isCaught)
          world.say("Ooh! Something BIG is coming...");
      });
    surpriseIn -= 1;
    if (surpriseIn <= 0) {
      surpriseIn = 2 + Math.floor(Math.random() * 2);
      const isOwl = Math.random() < 0.5;
      world.after(2.5 + Math.random() * 2, () => {
        if (!isOn) return;
        if (isOwl) {
          owlTime = 0;
          friend.position.x = -1.6 + Math.random() * 2.4;
          world.sound("hoot");
          world.say("Hoo hoo! Somebody else wants to look too!");
        } else {
          batTime = 0;
          world.sound("flutter");
          world.say("Whoosh! A bat's shadow. Bats like the night, too!");
        }
      });
    }
  };

  /** Up and round again, then back for another try. */
  const danceAway = (v: Visitor) => {
    v.is = "fly";
    v.start = Math.atan2(v.node.position.y - 2.2, v.node.position.x);
    v.age = 0;
    v.dance = 2.2 + Math.random() * 1.4;
    v.wait = 0;
    v.spot = roomOnSheet(0.85, v.actor?.id === "atlasmoth" ? 1.1 : undefined);
    v.turn = (Math.random() - 0.5) * 1.5;
  };

  const shoo = () => {
    fuss = 0;
    world.sound("flutter");
    world.say("Oh! Too much tapping. Shh... keep still, and they'll be back.");
    for (const v of visitors) {
      if (v.wait > 0) continue;
      v.is = "gone";
      v.age = 0;
      v.start = Math.atan2(v.node.position.y - 2.2, v.node.position.x);
    }
  };

  const face = new THREE.Matrix4();
  const wanted = new THREE.Quaternion();
  const turnTo = (
    node: THREE.Object3D,
    ahead: THREE.Vector3,
    back: THREE.Vector3,
    k: number
  ) => {
    const right = back.clone().cross(ahead).normalize();
    if (right.lengthSq() < 0.5) return;
    const up = ahead.clone().cross(right).normalize();
    wanted.setFromRotationMatrix(
      face.makeBasis(right, up, right.clone().cross(up))
    );
    node.quaternion.slerp(wanted, k);
  };

  const fly = (v: Visitor, dt: number, t: number) => {
    const { node, actor } = v;
    if (actor?.isCaught) return;
    if (v.wait > 0) {
      v.wait -= dt;
      return;
    }
    node.visible = true;
    v.age += dt;
    const old = node.position.clone();
    const isFlying = v.is !== "sit";
    if (actor) actor.want.fly = isFlying ? 1 : 0;
    if (v.is === "fly" || v.is === "gone") {
      const part = Math.min(1, v.age / v.dance);
      // Wide out of the dark, closer and closer round the light.
      const wide =
        v.is === "gone"
          ? 1.5 + v.age * 4.5
          : THREE.MathUtils.lerp(
              4.6,
              actor ? 1 : 1.5,
              Math.sin((part * Math.PI) / 2)
            );
      const a = v.start + v.spin * v.age;
      const goal = new THREE.Vector3(
        Math.cos(a) * wide,
        2.15 + Math.sin(a) * wide * 0.5 + Math.sin(t * 5.3 + v.start) * 0.14,
        0.55 + Math.sin(a * 0.7 + v.start) * 0.5
      );
      node.position.lerp(goal, Math.min(1, dt * 3.4));
      if (v.is === "gone" && v.age > 3.1) danceAway(v);
      else if (v.is === "fly" && v.age > v.dance) {
        v.is = "land";
        v.age = 0;
      }
    } else if (v.is === "land") {
      node.position.lerp(v.spot, Math.min(1, dt * 4.5));
      if (node.position.distanceTo(v.spot) < 0.06) {
        v.is = "sit";
        v.sit = actor
          ? 7.5 - world.hard() * 3 + Math.random() * 2
          : 5 + Math.random() * 9;
        node.position.copy(v.spot);
        if (actor) {
          world.sound("plip");
          if (!hasSaidLanded && world.hard() < 0.6) {
            hasSaidLanded = true;
            world.say("It has landed! Now, one gentle tap.");
          }
        }
      }
    } else {
      v.sit -= dt;
      if (v.sit <= 0) {
        danceAway(v);
        if (actor) world.sound("flutter");
      }
    }
    const flat = Math.min(1, dt * 7);
    const ahead = new THREE.Vector3(Math.sin(v.turn), Math.cos(v.turn), 0);
    if (v.is === "fly" || v.is === "gone") {
      const way = node.position.clone().sub(old);
      way.z *= 0.3;
      if (way.length() > dt * 0.2) ahead.copy(way.normalize());
    }
    turnTo(
      node,
      ahead,
      isFlying ? new THREE.Vector3(0, 0.55, 0.85).normalize() : OUT,
      flat
    );
    const beat = isFlying
      ? Math.sin(t * 34 + v.start * 3) * 0.95
      : 0.1 + Math.sin(t * 1.4 + v.start) * 0.06;
    v.wings.forEach((wing, i) => {
      wing.rotation.z = (i ? -1 : 1) * beat;
    });
  };

  const close = (at: THREE.Vector3, p: { x: number; y: number }) => {
    const s = world.onScreen(at);
    return Math.hypot(s.x - p.x, s.y - p.y);
  };
  const finger = () => {
    const { width, height } = world.size();
    return Math.max(46, Math.min(width, height) * 0.1);
  };

  return {
    next,
    update(dt, t) {
      fuss = Math.max(0, fuss - dt * 0.4);
      power += ((isOn ? 1 : 0) - power) * Math.min(1, dt * (isOn ? 3.2 : 6));
      const waver = world.isReduced ? 1 : 1 + Math.sin(t * 7.3) * 0.015;
      const lit = power * waver;
      world.dim(0.62 - power * 0.12);
      glass.emissiveIntensity = 0.12 + lit * 2.4;
      glow.intensity = lit * 19;
      near.intensity = lit * 6;
      halo.material.opacity = lit * 0.85 + (1 - power) * 0.08;
      (cone.material as THREE.MeshBasicMaterial).opacity = lit * 0.17;
      cloth.rotation.x = Math.sin(t * 0.9) * 0.006;
      speckLook.opacity = lit * 0.85;
      for (let i = 0; i < SPECKS; i += 1) {
        const r = 0.35 + (((i * 7) % 10) / 10) * 1.05;
        const a = t * (0.9 + (i % 5) * 0.35) * (i % 2 ? 1 : -1) + i * 2.4;
        speckAt[i * 3] = FLAME.x + Math.cos(a) * r;
        speckAt[i * 3 + 1] =
          FLAME.y + 0.3 + Math.sin(a * 1.3 + i) * r * 0.75 + (i % 3) * 0.12;
        speckAt[i * 3 + 2] = FLAME.z + Math.sin(a) * r * 0.6;
      }
      speckShape.attributes.position.needsUpdate = true;

      for (const v of visitors) fly(v, dt, t);

      if (owlTime >= 0) {
        owlTime += dt;
        friend.visible = true;
        const up =
          THREE.MathUtils.smoothstep(owlTime, 0, 0.8) *
          (1 - THREE.MathUtils.smoothstep(owlTime, 6, 6.7));
        friend.position.y = FOOT + SHEET_Y - 0.75 + up * 1.02;
        friend.rotation.z =
          Math.sin(t * 0.8) * 0.12 +
          THREE.MathUtils.smoothstep(Math.sin(t * 0.55), 0.6, 0.9) * 0.4;
        eyes.scale.y = Math.sin(t * 1.9) > 0.93 ? 0.1 : 1;
        if (owlTime > 7) {
          owlTime = -1;
          friend.visible = false;
        }
      }
      if (batTime >= 0) {
        batTime += dt;
        const k = batTime / 3.2;
        bat.visible = k < 1;
        bat.position.set(
          -3.1 + k * 6.2,
          2.3 + Math.sin(k * 7) * 0.45,
          SHEET_Z + 0.1
        );
        bat.rotation.z = Math.cos(k * 7) * 0.25;
        batWings.forEach((wing) => {
          wing.scale.y = 0.75 + Math.sin(t * 13) * 0.45;
        });
        // Only where the sheet is there to show it.
        const edge = SHEET_X - Math.abs(bat.position.x);
        bat.scale.x = THREE.MathUtils.clamp(edge / 0.95, 0.001, 1);
        if (k >= 1) batTime = -1;
      }
    },
    down(p) {
      const isLamp = close(FLAME, p) < finger() * 1.5;
      if (!isOn) {
        if (isLamp) turnOn();
        else {
          world.sound("poke");
          world.say("It's so dark! Tap the lamp to turn it on.");
        }
        return;
      }
      const reach = finger();
      let best: Visitor | null = null;
      let least = Infinity;
      for (const v of visitors) {
        if (v.wait > 0 || v.is === "gone") continue;
        const isBig = v.actor?.id === "atlasmoth" || v.actor?.id === "lunamoth";
        const d = close(v.node.position, p) / (isBig ? 1.6 : v.actor ? 1.2 : 1);
        if (d < reach && d < least) {
          least = d;
          best = v;
        }
      }
      if (best?.actor && best.is === "sit") {
        world.catchBug(best.actor);
        return;
      }
      if (owlTime > 0.6 && owlTime < 6 && close(friend.position, p) < reach) {
        owlTime = 6;
        world.sound("hoot");
        sparkles.burst(friend.position.clone(), 8, 0.8);
        return;
      }
      if (!best && isLamp) {
        world.sound("click");
        world.say("Leave the lamp on. They love it!");
        return;
      }
      fuss += 1;
      if (fuss > 3.4) {
        shoo();
        return;
      }
      const at = world.onWall(p, SHEET_Z + 0.4);
      if (at) sparkles.burst(at, 5, 0.6);
      if (!best) {
        world.sound("poke");
        return;
      }
      const wasSitting = best.is === "sit";
      danceAway(best);
      world.sound("flutter");
      world.say(
        best.actor
          ? "Whoops, still dancing! Wait until it lands."
          : wasSitting
            ? "Just a little brown moth. Is there somebody special?"
            : "Shh... let them land first."
      );
    },
    targets() {
      if (!isOn) return [{ name: "lamp", ...world.onScreen(FLAME) }];
      const v = visitors.find((x) => x.actor);
      if (!v || v.wait > 0 || v.is === "gone") return [];
      return v.is === "sit"
        ? [{ name: "bug", ...world.onScreen(v.node.position) }]
        : [];
    },
    win() {
      if (!isOn) turnOn();
      const v = visitors.find((x) => x.actor);
      if (!v?.actor) return;
      v.wait = 0;
      v.node.visible = true;
      v.node.position.copy(v.spot);
      world.catchBug(v.actor);
    },
  };
};
