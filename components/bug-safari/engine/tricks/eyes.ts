/**
 * Eyes in the Dark: a flashlight, and somebody looking back. The light comes
 * from beside your own eyes, as it must for eyes to shine: a wolf spider's
 * green, a moth's like embers. Hold it still and whoever it is comes clear;
 * jerk it and they are off to another hiding place. Dewdrops glint too, but
 * white, and only while the light is to one side of them. When everybody has
 * been found, a lost firefly (its light is its own) is led home, and the
 * flashlight goes off, because fireflies like the dark.
 */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import { DRAWN } from "../explore";
import { bark, broadLeaf, rock } from "../habitats";
import { limb, matte, paint, rng, type Vec } from "../kit";
import type { PointerInfo } from "../stage";
import { frameOf, type Actor, type MakeTrick } from "./base";
import { frog } from "./frog";

/** The pool of light sits this far above the finger, in pixels. */
const ABOVE = 46;
/** Where the finger's place in the world is read off: an upright plane. */
const PLANE = 0.3;
const HIDES = 13;

type Ground = "grass" | "bark" | "leaves" | "log" | "stone";
type Guest = "wolfspider" | "elephanthawkmoth" | "frog";

interface Spot {
  at: THREE.Vector3;
  turn: THREE.Quaternion;
  ground: Ground;
}

/** How each one's eyes shine: colour, how far apart, how big. */
const SHINE: Record<
  Guest,
  { rgb: string; apart: number; size: number; first: string }
> = {
  wolfspider: {
    rgb: "90,255,170",
    apart: 1.7,
    size: 0.46,
    first:
      "Green sparkles! Those are eyes, looking at you. Hold your light still.",
  },
  elephanthawkmoth: {
    rgb: "255,120,60",
    apart: 1.35,
    size: 0.5,
    first: "Two eyes like tiny embers! Hold your light still. Who is it?",
  },
  frog: {
    rgb: "215,255,110",
    apart: 1,
    size: 0.58,
    first: "Ooh, two big round eyes! Hold your light still. Who is it?",
  },
};

const WHERE: Record<Ground, string> = {
  grass: "Try the tall grass. Slowly, slowly!",
  bark: "Try the big tree. Look all the way up the bark!",
  leaves: "Try the big leaves. Somebody may be sitting on one!",
  log: "Try the old log. Look all along it!",
  stone: "Try beside the stone. Somebody may be sitting there!",
};

const FLED = [
  "Whoosh! That was too fast, and it ran off to hide. Move like a snail!",
  "Oops, it scuttled away! Move your light slowly, slowly.",
];
const DODGED = [
  "Sneaky! It slipped away. Where did it go?",
  "Hey, it has gone to a new hiding place! Can you find it again?",
];
const DEW = [
  "Only a dewdrop! It twinkles, then goes out. Real eyes keep on shining.",
  "Another dewdrop. Tricky! Point right at it, and the sparkle is gone.",
];

interface Resident {
  guest: Guest;
  actor: Actor | null;
  body: THREE.Object3D;
  /** The right half's eyes, in the body's own directions; both are drawn. */
  eyeAt: readonly { at: Vec; size: number }[];
  glints: THREE.Sprite[];
  /** What casts its shadow, once it is there to cast one. */
  solid: THREE.Object3D[];
  /** 0 only eyes, 1 all of it can be seen. */
  seen: { value: number };
  hide: number;
  from: THREE.Vector3;
  turnFrom: THREE.Quaternion;
  /** 0 to 1 on its way to its hiding place, 1 when it is there. */
  going: number;
  held: number;
  lit: number;
  dark: number;
  fled: number;
  hasDodged: boolean;
  isNoticed: boolean;
}

interface Drop {
  glint: THREE.Sprite;
  bead: THREE.Mesh;
  at: THREE.Vector3;
  /** The side the light must be on for it to twinkle. */
  side: THREE.Vector2;
  stared: number;
  isTold: boolean;
}

/** Everybody's last places, so nobody is there again the next time. */
let lastHides: number[] = [];

const dot = (rgb: string, heart: string) =>
  paint(128, (g, w, h) => {
    const c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    c.addColorStop(0, heart);
    c.addColorStop(0.13, heart);
    c.addColorStop(0.24, `rgba(${rgb},0.75)`);
    c.addColorStop(0.5, `rgba(${rgb},0.2)`);
    c.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
  });

/** A white four-pointed twinkle, not round like an eye. */
const twinkle = () =>
  paint(128, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.fillStyle = "#ffffff";
    g.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 ? w * 0.05 : w * 0.46;
      g.lineTo(
        Math.cos((i / 8) * Math.PI * 2) * r,
        Math.sin((i / 8) * Math.PI * 2) * r
      );
    }
    g.fill();
  });

const glowing = (map: THREE.Texture, order = 8) => {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
  );
  sprite.renderOrder = order;
  return sprite;
};

/** Lets a whole body come out of the dark, grain by grain. */
function comeClear(root: THREE.Object3D, seen: { value: number }) {
  const done = new Set<THREE.Material>();
  root.traverse((node) => {
    const material = (node as THREE.Mesh).material as
      THREE.Material | undefined;
    if (!material || done.has(material) || (node as THREE.Sprite).isSprite)
      return;
    done.add(material);
    material.onBeforeCompile = (shader) => {
      shader.uniforms.seen = seen;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float seen;")
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
          if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) >= seen) discard;`
        );
    };
  });
}

/** A thick tuft of tall blades, all one thing to draw. */
function tuft(seed: number, material: THREE.Material): THREE.Mesh {
  const rand = rng(seed);
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < 64; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.42;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r * 0.6;
    const tall = 0.5 + rand() * 0.85;
    const lean = x * 0.9 + (rand() - 0.5) * 0.5;
    const wide = 0.022 + rand() * 0.02;
    c.set(["#4f8f52", "#6aa75a", "#3f7a4c", "#86b765"][i % 4]);
    const start = pos.length / 3;
    for (let k = 0; k <= 4; k += 1) {
      const u = k / 4;
      const half = wide * (1 - u * u);
      const px = x + lean * u * u;
      const pz = z + 0.15 * u * u;
      for (const s of [-1, 1]) {
        pos.push(px + s * half, tall * u, pz);
        nor.push(s * 0.35, 0.35, 0.87);
        const shade = 0.4 + u * 0.7;
        col.push(c.r * shade, c.g * shade, c.b * shade);
      }
      if (k < 4) {
        const j = start + k * 2;
        index.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const pick = <T>(list: readonly T[]): T =>
  list[Math.floor(Math.random() * list.length)];
const mix = <T>(list: readonly T[]): T[] =>
  list
    .map((item) => ({ item, by: Math.random() }))
    .sort((a, b) => a.by - b.by)
    .map(({ item }) => item);

export const eyes: MakeTrick = (world) => {
  const { scene, camera, sparkles } = world;
  const Y = new THREE.Vector3(0, 1, 0);

  // ------------------------------------------------------------ the night
  world.dim(0.1, "#8ea6ee");
  world.mow([-4.4, 4.4], [-2.6, 6]);
  world.noHides();
  for (const child of world.habitat.group.children) {
    let isGlitter = false;
    child.traverse((node) => {
      // The web's dew and the far sparks would look like somebody's eyes.
      if (
        (node as THREE.LineSegments).isLineSegments ||
        (node as THREE.Points).isPoints
      )
        isGlitter = true;
    });
    if (isGlitter) child.visible = false;
  }

  const wood = bark(23, "#93785c", "#4a3727");
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 1, 9, 36, 8),
    wood
  );
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  const log = limb(
    [
      [-1.5, 0.3, 0],
      [-0.4, 0.34, 0.05],
      [0.7, 0.32, 0],
      [1.5, 0.28, -0.05],
    ],
    [0.36, 0.38, 0.35, 0.3],
    bark(29, "#8b6d4e", "#46331f")
  );
  const stone = rock([0.62, 0.42, 0.45], "#8b94a0", 8, true);
  const blades = matte("#ffffff", {
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  const tufts = [3, 14, 25, 36].map((seed) => tuft(seed, blades));
  const stalk = matte("#5f8a48", { roughness: 0.8 });
  const leaves = [0, 1, 2].map((i) => {
    const node = new THREE.Group();
    const leaf = broadLeaf(1.75, 1.25, "#6db257", "#33803f");
    node.add(leaf);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 1, 8),
      stalk
    );
    stem.castShadow = true;
    scene.add(node, stem);
    return { node, stem, i };
  });
  scene.add(trunk, log, stone, ...tufts);

  // --------------------------------------------------------- the flashlight
  const beam = new THREE.SpotLight("#fff1d2", 0, 0, 0.12, 0.55, 0);
  beam.castShadow = true;
  beam.shadow.mapSize.set(1024, 1024);
  beam.shadow.bias = -0.002;
  beam.shadow.radius = 3;
  beam.shadow.camera.near = 1;
  beam.shadow.camera.far = 40;
  /** So that whoever is lifted up is seen, wherever the light points. */
  const face = new THREE.PointLight("#fff4e0", 0, 0, 0);
  const haze = glowing(dot("255,236,190", "rgba(255,236,190,0.75)"), 1);
  scene.add(beam, beam.target, face, haze);
  const STEPS = 72;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.69, STEPS, 1, Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: "#ffe9a8",
      transparent: true,
      opacity: 0.85,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    })
  );
  ring.renderOrder = 11;
  ring.visible = false;
  scene.add(ring);

  const maps = {
    wolfspider: dot(SHINE.wolfspider.rgb, "rgba(225,255,240,1)"),
    elephanthawkmoth: dot(SHINE.elephanthawkmoth.rgb, "rgba(255,226,190,1)"),
    frog: dot(SHINE.frog.rgb, "rgba(250,255,220,1)"),
    dew: twinkle(),
  };

  // ------------------------------------------------------ the hiding places
  let wide = 3.6;
  let isTall = false;
  let flip = Math.random() < 0.5 ? 1 : -1;
  let nudges = Array.from({ length: HIDES }, () => Math.random() - 0.5);
  let spots: Spot[] = [];

  const facing = (yaw: number) =>
    new THREE.Quaternion().setFromAxisAngle(Y, yaw);

  /** Puts the night together for this screen and this visit. */
  const layOut = () => {
    const x = (f: number) => f * wide * flip;
    const n = (i: number) => nudges[i];
    spots = [];
    const add = (
      ground: Ground,
      at: THREE.Vector3,
      turn: THREE.Quaternion = facing((Math.random() - 0.5) * 0.9)
    ) => spots.push({ ground, at, turn });

    const tree = new THREE.Vector3(x(0.82), 0, -1.5);
    trunk.position.set(tree.x, 4.2, tree.z);
    for (const [i, high] of (isTall
      ? [0.95, 2.35, 3.75]
      : [0.85, 1.75, 2.65]
    ).entries()) {
      // Round the side that faces the middle of the picture.
      const a = -flip * (0.15 + Math.abs(n(i)) * 0.7);
      const y = high + n(i) * 0.4;
      const r = 1 - ((y + 0.3) / 9) * 0.28 - 0.03;
      const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      // Head down, leaning, as a spider waits on a tree.
      const ahead = new THREE.Vector3(0, -1, 0).applyAxisAngle(out, n(i) * 1.6);
      const across = out.clone().cross(ahead);
      add(
        "bark",
        new THREE.Vector3(tree.x + out.x * r, y, tree.z + out.z * r),
        new THREE.Quaternion().setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(across, out, ahead)
        )
      );
    }

    for (const { node, stem, i } of leaves) {
      const at = new THREE.Vector3(
        x([-0.68, -0.4, -0.64][i]) + n(3 + i) * 0.25,
        (isTall ? [1.0, 2.1, 3.3] : [0.75, 1.6, 2.45])[i] + n(3 + i) * 0.2,
        [-0.2, -1.1, -1.5][i]
      );
      const tilt = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0.5, flip * (0.35 + n(3 + i) * 0.5), 0, "YXZ")
      );
      node.position.copy(at);
      node.quaternion.copy(tilt);
      stem.scale.y = at.y + 0.2;
      stem.position.set(at.x, at.y / 2 - 0.1, at.z - 0.35);
      add(
        "leaves",
        at.clone().add(new THREE.Vector3(0, 0.29, 0).applyQuaternion(tilt)),
        tilt.clone().multiply(facing(n(3 + i) * 0.9))
      );
    }

    tufts.forEach((mesh, i) => {
      const [f, z] = (
        [
          [-0.3, 0.9],
          [0.3, 1.25],
          [-0.04, -0.4],
          [0.62, 0.15],
        ] as const
      )[i];
      mesh.position.set(x(f) + n(6 + i) * 0.4, 0, z);
      mesh.scale.setScalar(1.05 + n(6 + i) * 0.3);
      mesh.rotation.y = n(6 + i) * 0.8;
      add("grass", new THREE.Vector3(mesh.position.x, 0.03, z + 0.24));
    });

    log.position.set(x(0.12), 0, -1.9);
    log.rotation.y = 0.12 * flip;
    log.scale.setScalar(isTall ? 0.8 : 1);
    for (const [k, i] of [
      [-0.95, 10],
      [0.75, 11],
    ]) {
      const s = log.scale.x;
      add(
        "log",
        new THREE.Vector3(
          log.position.x + (k + n(i) * 0.5) * s,
          0.67 * s,
          -1.85
        )
      );
    }

    stone.position.set(x(-0.62), -0.04, 0.75);
    add("stone", new THREE.Vector3(x(-0.62) + n(12) * 0.4, 0.03, 1.3));
  };

  // ------------------------------------------------------------- the beam
  const goal = new THREE.Vector3(0, 1.1, PLANE);
  const spot = goal.clone();
  const lastSpot = goal.clone();
  let radius = 1.15;
  /** How fast the light is going, in units a second, smoothed. */
  let pace = 0;
  let sincePress = 9;
  let isOff = false;
  let power = 0;
  let lift = 0;
  /** One is on its way up: nobody else can be caught meanwhile. */
  let isLifting = false;

  const follow = (p: PointerInfo) => {
    const to = world.onWall({ ...p, y: p.y - ABOVE }, PLANE);
    if (!to) return;
    goal.set(
      THREE.MathUtils.clamp(to.x, -wide - 0.5, wide + 0.5),
      THREE.MathUtils.clamp(to.y, -0.9, isTall ? 5.2 : 4),
      PLANE
    );
  };

  const shineTorch = (dt: number, t: number, isGentle: boolean) => {
    spot.lerp(goal, Math.min(1, dt * 13));
    const now = spot.distanceTo(lastSpot) / Math.max(dt, 1e-3);
    lastSpot.copy(spot);
    pace += (now - pace) * Math.min(1, dt * 8);
    sincePress += dt;
    const way = spot.clone().sub(camera.position);
    const far = way.length();
    // Beside the eyes: that's what makes other eyes shine back.
    beam.position.copy(camera.position).add(new THREE.Vector3(0.35, 0.3, 0));
    beam.target.position.copy(spot);
    beam.angle = Math.atan((radius * 1.12) / far);
    power += ((isOff ? 0 : isGentle ? 0.32 : 1) - power) * Math.min(1, dt * 5);
    beam.intensity = 7.5 * power;
    haze.position.copy(spot);
    haze.scale.setScalar(radius * 3.4);
    haze.material.opacity =
      0.055 * power * (world.isReduced ? 1 : 1 + Math.sin(t * 2.1) * 0.06);
    lift = THREE.MathUtils.clamp(
      lift + (isLifting ? dt * 1.6 : -dt * 1.6),
      0,
      1
    );
    face.position.copy(camera.position);
    face.intensity = lift * 2.6;
  };

  /** From the middle of the light, 1 being its edge, on the screen. */
  const fromLight = (at: THREE.Vector3) => {
    const a = world.onScreen(at);
    const b = world.onScreen(spot);
    const edge = world.onScreen(
      spot.clone().add(new THREE.Vector3(radius, 0, 0))
    );
    const r = Math.max(1, Math.abs(edge.x - b.x));
    return new THREE.Vector2((a.x - b.x) / r, (a.y - b.y) / r);
  };

  // -------------------------------------------------------- who is out here
  let residents: Resident[] = [];
  let drops: Drop[] = [];
  let part: "hunt" | "lost" | "home" | "over" = "hunt";
  let isSet = false;
  let visits = 0;
  let quiet = 0;
  let hints = 0;
  let dewTold = 0;
  let lastFled = 0;

  const eyesOf = (guest: Guest, actor: Actor | null) => {
    if (guest === "wolfspider")
      return [
        { at: [0.052, 0.292, 0.5] as Vec, size: 1 },
        { at: [0.085, 0.4, 0.4] as Vec, size: 0.6 },
      ];
    if (guest === "frog") return [{ at: [0.24, 0.56, 0.28] as Vec, size: 1 }];
    const eye = actor?.model.anchors.eye ?? new THREE.Vector3(0.1, 0.2, 0.4);
    return [{ at: [Math.abs(eye.x), eye.y, eye.z] as Vec, size: 1 }];
  };

  const addResident = (guest: Guest, hide: number) => {
    const actor =
      guest === "frog"
        ? null
        : world.addBug(
            guest,
            DRAWN[guest as BugId] * (guest === "wolfspider" ? 0.98 : 0.8)
          );
    let body: THREE.Object3D;
    if (actor) body = actor.holder;
    else {
      body = new THREE.Group();
      body.add(frog().root);
      body.scale.setScalar(0.95);
      scene.add(body);
    }
    const seen = { value: 0 };
    comeClear(body, seen);
    const solid: THREE.Object3D[] = [];
    body.traverse((node) => {
      if (node.castShadow) solid.push(node);
    });
    const eyeAt = eyesOf(guest, actor);
    const glints = eyeAt.flatMap(() => [1, -1].map(() => glowing(maps[guest])));
    scene.add(...glints);
    body.position.copy(spots[hide].at);
    body.quaternion.copy(spots[hide].turn);
    residents.push({
      guest,
      actor,
      body,
      eyeAt,
      glints,
      solid,
      seen,
      hide,
      from: body.position.clone(),
      turnFrom: body.quaternion.clone(),
      going: 1,
      held: 0,
      lit: 0,
      dark: 0,
      fled: 0,
      hasDodged: false,
      isNoticed: false,
    });
  };

  const forget = (r: Resident) => {
    residents = residents.filter((one) => one !== r);
    for (const glint of r.glints) {
      scene.remove(glint);
      // The picture is everybody's; only the paint is its own.
      glint.material.dispose();
    }
    if (!r.actor) {
      sparkles.burst(r.body.position.clone().setY(0.5), 8, 0.9);
      scene.remove(r.body);
    }
  };

  /** Empty places, far from the light, and never the ones just left. */
  const freeHides = (avoid: readonly number[]) => {
    const taken = residents.map((r) => r.hide);
    const free = spots.map((_, i) => i).filter((i) => !taken.includes(i));
    const fresh = free.filter((i) => !avoid.includes(i));
    const unlit = fresh.filter((i) => fromLight(spots[i].at).length() > 1.5);
    return mix(unlit.length ? unlit : fresh.length ? fresh : free);
  };

  const moveOn = (r: Resident) => {
    const [to] = freeHides([r.hide]);
    if (to === undefined) return;
    r.from.copy(r.body.position);
    r.turnFrom.copy(r.body.quaternion);
    r.hide = to;
    r.going = 0;
    r.lit = 0;
    r.dark = 0;
    r.held = 0;
  };

  const sprinkle = () => {
    for (const { glint, bead } of drops) {
      scene.remove(glint, bead);
      glint.material.dispose();
    }
    const many = 3 + Math.round(world.hard() * 5);
    drops = mix(spots)
      .slice(0, many)
      .map((near) => {
        const at = near.at.clone();
        const up = near.ground === "grass" ? 0.35 : 0.05;
        // A step aside, so a drop never sits on somebody's nose.
        at.x += (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.25);
        at.y += up + Math.random() * 0.25;
        at.z += 0.1;
        const bead = new THREE.Mesh(BEAD, bead0);
        bead.position.copy(at);
        const glint = glowing(maps.dew);
        glint.position.copy(at);
        const a = Math.random() * Math.PI * 2;
        scene.add(bead, glint);
        return {
          glint,
          bead,
          at,
          side: new THREE.Vector2(Math.cos(a), Math.sin(a)),
          stared: 0,
          isTold: false,
        };
      });
  };
  const BEAD = new THREE.SphereGeometry(0.035, 12, 9);
  const bead0 = matte("#dfeefc", { roughness: 0.05 });

  /** A new night: other places, other guests, another number of them. */
  const newNight = () => {
    visits += 1;
    part = "hunt";
    isOff = false;
    quiet = 0;
    hints = 0;
    flip = Math.random() < 0.5 ? 1 : -1;
    nudges = nudges.map(() => Math.random() - 0.5);
    layOut();
    const hard = world.hard();
    radius = (isTall ? 0.98 : 1.18) - hard * 0.2;
    const many =
      (hard === 0 ? 1 : 2) + Math.floor(Math.random() * (1.6 + hard * 1.4));
    // Whoever is still to be met comes first; after that, anybody.
    const isNew = world.starsOf("wolfspider") === 0;
    const guests: Guest[] = Array.from({ length: many }, (_, i) =>
      i === 0 && isNew
        ? "wolfspider"
        : Math.random() < 0.55
          ? "wolfspider"
          : "elephanthawkmoth"
    );
    // A frog's eyes shine too, and he turns up when he likes.
    if (hard > 0 && Math.random() < 0.4) guests.push("frog");
    const free = freeHides(lastHides);
    for (const guest of mix(guests)) {
      const fits = free.filter(
        (i) =>
          (guest !== "frog" || ["grass", "stone"].includes(spots[i].ground)) &&
          (guest !== "elephanthawkmoth" || spots[i].ground !== "stone") &&
          // The very first is somewhere easy: down in front.
          (hard > 0 || spots[i].at.y < 1.4)
      );
      // Two in one pool of light would be found as one.
      const alone = (i: number) =>
        residents.every(
          (r) =>
            fromLight(spots[i].at).distanceTo(fromLight(spots[r.hide].at)) > 1.7
        );
      const at = fits.find(alone) ?? fits[0] ?? free[0];
      free.splice(free.indexOf(at), 1);
      addResident(guest, at);
    }
    lastHides = residents.map((r) => r.hide);
    sprinkle();
  };

  const place = (r: Resident, dt: number) => {
    const to = spots[r.hide];
    if (r.going >= 1) {
      r.body.position.copy(to.at);
      r.body.quaternion.copy(to.turn);
      return;
    }
    const isMoth = r.guest === "elephanthawkmoth";
    r.going = Math.min(1, r.going + dt / (isMoth ? 1.5 : 1.05));
    const k = THREE.MathUtils.smoothstep(r.going, 0, 1);
    r.body.position.lerpVectors(r.from, to.at, k);
    r.body.position.y += Math.sin(k * Math.PI) * (isMoth ? 0.9 : 0.25);
    r.body.position.z += Math.sin(k * Math.PI) * 0.7;
    r.body.quaternion.slerpQuaternions(r.turnFrom, to.turn, k);
    if (r.actor) {
      r.actor.want.fly = isMoth && r.going < 0.94 ? 1 : 0;
      r.actor.want.walk = !isMoth && r.going < 1 ? 1 : 0;
    }
  };

  const middleOf = (r: Resident) => {
    r.body.updateMatrixWorld(true);
    const from = r.actor ? r.actor.model.root : r.body;
    const [{ at }] = r.eyeAt;
    return from.localToWorld(new THREE.Vector3(0, at[1], at[2]));
  };

  const found = (r: Resident) => {
    world.sound("help");
    if (r.actor) {
      const { actor } = r;
      forget(r);
      r.seen.value = 1;
      isLifting = true;
      world.catchBug(actor);
      return;
    }
    world.sound("croak");
    world.say("Ribbit! It's a frog! Frogs have shiny eyes at night, too.");
    r.held = -99;
    world.after(3.6, () => {
      forget(r);
      // A bug being looked at comes first: `next` sees to it afterwards.
      if (part === "hunt" && residents.length === 0 && !isLifting) getLost();
    });
  };

  const hunt = (dt: number, t: number) => {
    const hard = world.hard();
    const need = 1.35 + hard * 0.6;
    const isCalm = pace < 1.6;
    quiet += dt;
    let isRinged = false;
    for (const r of [...residents]) {
      place(r, dt);
      const middle = middleOf(r);
      const d = fromLight(middle).length();
      const bright = 1 - THREE.MathUtils.smoothstep(d, 0.72, 1.06);
      const isLit = d < 0.95;
      r.dark = isLit ? 0 : r.dark + dt;
      // It remembers the light for a moment after it is gone.
      if (isLit) r.lit += dt;
      else if (r.dark > 0.3) r.lit = 0;

      // The eyes: steady, for as long as the light is on them.
      const { apart, size, first } = SHINE[r.guest];
      const from = r.actor ? r.actor.model.root : r.body;
      const near = 1 + (apart - 1) * (1 - r.seen.value);
      r.eyeAt.forEach(({ at, size: k }, i) =>
        [1, -1].forEach((s, j) => {
          const glint = r.glints[i * 2 + j];
          glint.position.copy(
            from.localToWorld(new THREE.Vector3(at[0] * s * near, at[1], at[2]))
          );
          glint.scale.setScalar(size * k * (1 - hard * 0.2));
          glint.material.opacity = bright * (1 - r.seen.value * 0.35);
        })
      );
      if (r.held < 0) {
        r.seen.value = 1;
        continue;
      }

      // Too fast: it knew the light was on it, and then the light jumped.
      const isJerked =
        r.lit > 0.35 && sincePress > 0.4 && pace > 5.6 - hard * 2.2;
      const isShy = r.fled < (hard < 0.4 ? 1 : 3);
      if (isJerked && isShy && r.going >= 1 && !isLifting) {
        r.fled += 1;
        lastFled += 1;
        moveOn(r);
        world.sound("flutter");
        world.say(FLED[lastFled % 2]);
      } else if (isLit && r.going >= 1) {
        quiet = 0;
        if (!r.isNoticed && r.lit > 0.12) {
          r.isNoticed = true;
          world.sound("star");
          world.say(first);
        }
        const isSteady = d < 0.68 && isCalm && !isLifting;
        const before = Math.floor((r.held / need) * 3);
        if (isSteady) r.held = Math.min(need, r.held + dt);
        if (Math.floor((r.held / need) * 3) > before) world.sound("tap");
        // An old hand gets given the slip once, however still the light.
        const isSneaky = hard > 0.3 && !r.hasDodged && r.held > need * 0.62;
        if (isSneaky) {
          r.hasDodged = true;
          if (Math.random() < 0.25 + hard * 0.6) {
            moveOn(r);
            world.sound("flutter");
            world.say(pick(DODGED));
          }
        }
        if (r.held >= need) {
          found(r);
          continue;
        }
      } else {
        r.held = Math.max(0, r.held - dt * 0.5);
        // Left alone in the dark, it doesn't stay for ever.
        if (hard > 0.2 && r.going >= 1 && r.dark > 16 - hard * 8) moveOn(r);
      }
      const show = r.going < 1 && isLit ? 0.5 : (r.held / need) ** 1.4;
      r.seen.value += (show - r.seen.value) * Math.min(1, dt * 7);
      r.body.visible = r.seen.value > 0.02;
      // Half there, it would only be a black shape on the grass.
      for (const node of r.solid) node.castShadow = r.seen.value > 0.75;
      if (r.held > 0.08 && r.going >= 1 && !isRinged) {
        isRinged = true;
        ring.position.copy(middle);
        ring.quaternion.copy(camera.quaternion);
        ring.geometry.setDrawRange(0, Math.round((r.held / need) * STEPS) * 6);
      }
    }
    ring.visible = isRinged;

    for (const drop of drops) {
      const way = fromLight(drop.at);
      const d = way.length();
      // Only with the light well to one side; dead on, there is nothing.
      const aside = d > 0.01 ? way.dot(drop.side) / d : 0;
      const on =
        THREE.MathUtils.smoothstep(d, 0.22, 0.45) *
        (1 - THREE.MathUtils.smoothstep(d, 0.85, 1.05)) *
        THREE.MathUtils.smoothstep(aside, 0.1, 0.6);
      drop.glint.material.opacity = on;
      drop.glint.scale.setScalar(0.42);
      drop.glint.material.rotation = world.isReduced ? 0 : t * 0.4;
      const isStared = d < 0.3 && pace < 1.6;
      drop.stared = isStared ? drop.stared + dt : 0;
      const isAlone = residents.every((r) => r.lit === 0);
      if (drop.stared > 1 && !drop.isTold && isAlone && dewTold < 3) {
        drop.isTold = true;
        world.sound("plip");
        world.say(DEW[Math.min(1, dewTold)]);
        dewTold += 1;
      }
    }

    if (quiet > 15 + hints * 8 && hints < 3 && residents.length) {
      hints += 1;
      quiet = 0;
      world.say(WHERE[spots[residents[0].hide].ground]);
    }
  };

  // ------------------------------------------------------ the lost firefly
  const FRIENDS = 64;
  const places = new Float32Array(FRIENDS * 3);
  const shades = new Float32Array(FRIENDS * 3);
  const crowd = new THREE.Points(
    new THREE.BufferGeometry()
      .setAttribute("position", new THREE.BufferAttribute(places, 3))
      .setAttribute("color", new THREE.BufferAttribute(shades, 3)),
    new THREE.PointsMaterial({
      size: 0.85,
      map: dot("190,255,80", "rgba(248,255,205,1)"),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
  );
  crowd.frustumCulled = false;
  crowd.visible = false;
  const lantern = glowing(dot("190,255,80", "rgba(250,255,215,1)"));
  const own = new THREE.PointLight("#c8ff6a", 0, 4.5, 1.4);
  const meadow = new THREE.PointLight("#b9ff70", 0, 0, 0);
  meadow.position.set(0, 3, 3);
  scene.add(crowd, lantern, own, meadow);

  let fly: Actor | null = null;
  let tail: THREE.MeshStandardMaterial | null = null;
  let halo: THREE.Sprite | null = null;
  let clock = 0;
  let blink = 0;
  let alone = 0;
  let isFollowing = false;
  let hasFollowed = false;
  const where = new THREE.Vector3();
  const home = new THREE.Vector3();

  const getLost = () => {
    part = "lost";
    ring.visible = false;
    clock = 0;
    alone = 0;
    isFollowing = false;
    hasFollowed = false;
    for (const { glint } of drops) glint.material.opacity = 0;
    const side = goal.x > 0 ? -1 : 1;
    // It is on the far side from the light, and home is across from it.
    where.set(side * wide * 0.72, 0.7 + Math.random() * 0.5, PLANE);
    home.set(
      -side * wide * (0.5 + Math.random() * 0.25),
      (isTall ? 2.6 : 1.7) + Math.random() * 0.5,
      PLANE
    );
    fly = world.addBug("firefly", DRAWN.firefly * 0.85);
    fly.holder.position.copy(where);
    tail = null;
    halo = null;
    fly.model.root.traverse((node) => {
      const m = (node as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if ((node as THREE.Sprite).isSprite) halo = node as THREE.Sprite;
      else if (m?.emissive && m.emissive.getHex() !== 0) tail = m;
    });
    for (let i = 0; i < FRIENDS; i += 1) {
      // The first few wait at home; the rest are all over the night.
      const isHome = i < 6;
      const a = (i / 6) * Math.PI * 2;
      places.set(
        isHome
          ? [
              home.x + Math.cos(a) * 0.55,
              home.y + Math.sin(a) * 0.5,
              home.z - 0.3,
            ]
          : [
              (((i * 7) % 29) / 14 - 1) * wide + (Math.random() - 0.5) * 0.4,
              0.4 + Math.random() * (isTall ? 4.2 : 2.7),
              -1.4 + Math.random() * 2,
            ],
        i * 3
      );
    }
    shades.fill(0);
    crowd.geometry.attributes.position.needsUpdate = true;
    crowd.visible = true;
    world.sound("blink");
    world.say(
      "You found everybody! But look, a tiny blink. A lost firefly! Shine softly on it."
    );
  };

  const guide = (dt: number, t: number) => {
    if (!fly) return;
    clock += dt;
    const to = spot.clone();
    const far = to.distanceTo(where);
    const isNear = far < radius * 1.25;
    if (isNear && !hasFollowed) {
      hasFollowed = true;
      world.sound("star");
      world.say(
        "Its light is its own! It will follow yours. Lead it slowly to the other blinks."
      );
    }
    isFollowing = isNear && far > 0.1;
    if (isFollowing)
      where.addScaledVector(
        to.sub(where).normalize(),
        Math.min(far, dt * Math.min(1.55, far * 2.6))
      );
    // Left behind, it waits right there and goes on blinking.
    alone = isNear ? 0 : alone + dt;
    if (alone > 11) {
      alone = 0;
      world.say(
        hasFollowed
          ? "It's waiting for you. Go back with your light, then lead it slowly."
          : "Can you see the tiny blink? Bring your light to it."
      );
    }
    const bob = world.isReduced ? 0 : Math.sin(t * 2.6) * 0.07;
    fly.want.fly = hasFollowed ? 1 : 0;
    fly.holder.position.set(where.x, where.y + bob, where.z);
    const turn = home.x > where.x ? 0.9 : -0.9;
    fly.holder.rotation.y += (turn - fly.holder.rotation.y) * dt * 2;

    // A slow blink of its own, light or no light.
    blink = Math.max(0, Math.sin(t * 2.1)) ** 2;
    for (let i = 0; i < 6; i += 1) {
      const glow = Math.max(0, Math.sin(t * 1.5 + i * 1.05)) ** 4 * 0.75;
      shades.fill(glow, i * 3, i * 3 + 3);
    }
    crowd.geometry.attributes.color.needsUpdate = true;
    if (hasFollowed && where.distanceTo(home) < 0.62) {
      part = "home";
      clock = 0;
      isOff = true;
      world.sound("click");
      world.say(
        "Home! Now your light goes off. Fireflies like the dark. Watch!"
      );
    }
  };

  const together = (dt: number, t: number) => {
    if (!fly) return;
    const before = clock;
    clock += dt;
    where.lerp(home, Math.min(1, dt * 2));
    const bob = world.isReduced ? 0 : Math.sin(t * 2.6) * 0.07;
    fly.holder.position.set(where.x, where.y + bob, where.z);
    const START = 3.4;
    const isAfter = (at: number) => before < at && clock >= at;
    // One by one at first, then all of them as one.
    const swell =
      clock < START
        ? 0
        : world.isReduced
          ? Math.min(1, (clock - START) / 1.5)
          : 0.12 + 0.88 * (0.5 - Math.cos((clock - START) * 2.5) / 2);
    for (let i = 0; i < FRIENDS; i += 1) {
      const wakes = 0.8 + (i / FRIENDS) * 2;
      const own1 =
        clock > wakes && clock < START
          ? Math.sin(Math.min(1, (clock - wakes) / 0.7) * Math.PI) * 0.7
          : 0;
      shades.fill(Math.max(swell, own1), i * 3, i * 3 + 3);
    }
    crowd.geometry.attributes.color.needsUpdate = true;
    meadow.intensity = swell * 0.75;
    blink = clock < START ? 0.2 : swell;
    if (isAfter(START)) {
      world.sound("cheer");
      world.say("They all light up together! Welcome home, little firefly!");
    }
    if (isAfter(START + 7.2)) {
      const one = fly;
      fly = null;
      part = "over";
      isLifting = true;
      world.catchBug(one);
    }
  };

  const goHome = () => {
    if (fly) scene.remove(fly.holder);
    crowd.visible = false;
    meadow.intensity = 0;
    lantern.material.opacity = 0;
    own.intensity = 0;
  };

  return {
    next() {
      isLifting = false;
      if (part === "over") {
        goHome();
        newNight();
        world.say(
          visits % 2
            ? "Everybody has moved! Who is looking back at you this time?"
            : "A new night! They've all found new places to hide."
        );
        return;
      }
      if (residents.length === 0) {
        getLost();
        return;
      }
      quiet = 0;
      world.say(
        residents.length === 1
          ? "Somebody else is out there. One more pair of eyes!"
          : "There are more eyes out there. Keep looking!"
      );
    },
    resize() {
      const { width, height } = world.size();
      isTall = width / height < 0.85;
      wide = isTall ? 2.05 : 3.7;
      radius = (isTall ? 0.98 : 1.18) - world.hard() * 0.2;
      world.setView(
        frameOf(world, {
          at: [0, isTall ? 2.05 : 1.5, 0],
          w: wide * 2 + 0.7,
          h: isTall ? 5.6 : 4,
          toward: [0, isTall ? 0.3 : 0.26, 1],
        })
      );
      if (!isSet) {
        isSet = true;
        newNight();
        return;
      }
      layOut();
      if (part === "hunt") sprinkle();
    },
    update(dt, t) {
      shineTorch(dt, t, part === "lost");
      if (part === "hunt") hunt(dt, t);
      else if (part === "lost") guide(dt, t);
      else if (part === "home") together(dt, t);
      const isOut = part === "lost" || part === "home";
      // The light is in its tail, wherever that is now.
      const tip = fly
        ? fly.model.root.localToWorld(new THREE.Vector3(0, 0.14, -0.4))
        : where;
      lantern.position.copy(tip);
      lantern.scale.setScalar(1.15);
      lantern.material.opacity = isOut ? 0.12 + blink * 0.75 : 0;
      own.position.set(tip.x, tip.y, tip.z + 0.5);
      own.intensity = isOut ? 0.3 + blink * 4.5 : 0;
    },
    late() {
      if (tail) tail.emissiveIntensity = 0.2 + blink * 2.4;
      if (halo) halo.material.opacity = 0.05 + blink * 0.7;
    },
    down(p) {
      sincePress = 0;
      follow(p);
    },
    move: follow,
    targets() {
      const under = (name: string, at: THREE.Vector3) => {
        const { x, y } = world.onScreen(at);
        return { name, x, y: y + ABOVE };
      };
      if (part === "lost")
        return [under("firefly", where), under("home", home)];
      if (part !== "hunt") return [];
      return [
        ...residents.map((r) =>
          under(r.seen.value > 0.6 ? "bug" : r.guest, middleOf(r))
        ),
        ...drops.map(({ at }) => under("dew", at)),
      ];
    },
    win() {
      if (part === "lost") {
        hasFollowed = true;
        where.copy(home);
        return;
      }
      const r = residents.find((one) => one.actor);
      if (r && part === "hunt" && !isLifting) found(r);
    },
  };
};
