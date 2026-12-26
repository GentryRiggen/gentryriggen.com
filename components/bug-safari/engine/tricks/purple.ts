/**
 * Magic Purple Light: a desert night and an ultraviolet torch. Scorpions
 * really do glow blue-green under one; so do some stones, and white socks.
 * Keep the light on the scorpion for a moment; left in the dark, it creeps
 * off to another stone.
 */
import * as THREE from "three";
import { DRAWN } from "../explore";
import { rock } from "../habitats";
import { ball, curl, fuse, matte, paint, rng, shell, type Vec } from "../kit";
import { scorpionGlow } from "../models/desert";
import type { PointerInfo } from "../stage";
import type { Actor, MakeTrick } from "./base";
import { sock } from "./shake";

const RADIUS = 1.4;
/** The pool of light sits above the finger. */
const AHEAD = 0.8;
const HOLD = 1.5;

/** What every glowing thing asks: where is the light? */
const torch = { value: new THREE.Vector3(0, 0, RADIUS) };

/** Lets a material shine only where the purple light falls on it. */
function onlyInLight(material: THREE.Material, always = { value: 0 }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.torch = torch;
    shader.uniforms.always = always;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPlace;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vPlace;\nuniform vec3 torch;\nuniform float always;"
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance *= max(always, 1.0 - smoothstep(torch.z * 0.5, torch.z, distance(vPlace.xz, torch.xy)));`
      );
  };
  return material;
}

const glowing = (color: string, power = 0.9) =>
  onlyInLight(
    matte("#5a5560", {
      emissive: color,
      emissiveIntensity: power,
      roughness: 0.5,
    })
  );

// -------------------------------------------------------- what else glows

type Decoy = "orange" | "green" | "pink" | "teal" | "sock" | "lace" | "star";

const DECOY_SAYS: Record<Decoy, string> = {
  orange: "That stone glows orange! Some stones really do that.",
  green: "A green glow! It's a stone, not a scorpion.",
  pink: "Ooh, a pink stone! Pretty, but no legs.",
  teal: "Nearly! It's the right colour, but stones have no pincers.",
  sock: "A lost sock! White socks glow in purple light, too.",
  lace: "It's long and wiggly... it's a shoelace!",
  star: "A glow-in-the-dark star! Did it fall off the sky?",
};

const STONES: Partial<Record<Decoy, string>> = {
  orange: "#ff6a1c",
  green: "#5cff3a",
  pink: "#ff4f9a",
  teal: "#25e6c4",
};

function mineral(color: string, seed: number): THREE.Group {
  const group = new THREE.Group();
  const size = 0.3 + (seed % 5) * 0.035;
  const stone = rock([size * 1.25, size * 0.85, size], "#7a6a62", seed);
  const material = stone.material as THREE.MeshStandardMaterial;
  material.emissive.set(color);
  material.emissiveIntensity = 1;
  // Veins and patches of it, as in the real thing.
  material.emissiveMap = paint(128, (g, w, h) => {
    g.fillStyle = "#0a0a0a";
    g.fillRect(0, 0, w, h);
    const rand = rng(seed);
    for (let i = 0; i < 26; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 6 + rand() * 17;
      const c = g.createRadialGradient(x, y, r * 0.4, x, y, r);
      c.addColorStop(0, "#ffffff");
      c.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = c;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  onlyInLight(material);
  group.add(stone);
  const crystal = onlyInLight(
    shell("#6d625e", {
      emissive: color,
      emissiveIntensity: 0.8,
      flatShading: true,
      roughness: 0.2,
    })
  );
  const rand = rng(seed + 4);
  for (let i = 0; i < 4; i += 1) {
    const tall = 0.2 + rand() * 0.2;
    const one = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.07, tall, 6),
      crystal
    );
    one.position.set(
      (rand() - 0.5) * size * 1.4,
      size * 0.75,
      (rand() - 0.5) * size
    );
    one.rotation.set((rand() - 0.5) * 1.2, 0, (rand() - 0.5) * 1.2);
    one.castShadow = true;
    group.add(one);
  }
  return group;
}

function shoelace(): THREE.Group {
  const group = new THREE.Group();
  const points: Vec[] = [];
  for (let i = 0; i <= 40; i += 1) {
    const u = i / 40;
    // One loop in the middle, like handwriting.
    points.push([
      -0.75 + u * 1.5 - Math.sin(u * Math.PI * 2) * 0.32,
      0.06 + (i > 22 ? 0.05 : 0),
      Math.sin(u * Math.PI * 3) * 0.26,
    ]);
  }
  group.add(curl(points, 0.05, 0.05, glowing("#dfe9ff", 0.85), 90));
  for (const p of [points[0], points[40]])
    group.add(ball([0.1, 0.035, 0.035], p, matte("#8a8f98"), true));
  return group;
}

function star(): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const r = i % 2 ? 0.17 : 0.38;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelSize: 0.035,
      bevelThickness: 0.03,
      bevelSegments: 3,
    }),
    glowing("#d6ff52", 0.95)
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.05;
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}

function makeDecoy(kind: Decoy, seed: number): THREE.Group {
  const color = STONES[kind];
  if (color) return mineral(color, seed);
  if (kind === "lace") return shoelace();
  if (kind === "star") return star();
  const one = sock();
  one.traverse((node) => {
    const material = (node as THREE.Mesh).material as
      THREE.MeshStandardMaterial | undefined;
    if (!material) return;
    material.color.set("#77788a");
    material.emissive.set("#cfdcff");
    material.emissiveIntensity = 0.8;
    onlyInLight(material);
  });
  one.rotation.set(-Math.PI / 2, 0, 0);
  one.position.y = 0.15;
  const lying = new THREE.Group();
  lying.add(one);
  return lying;
}

/** A chunky torch, its glass pointing along +Z. */
function flashlight(): THREE.Group {
  const group = new THREE.Group();
  const turned = (points: [number, number][], material: THREE.Material) => {
    const mesh = new THREE.Mesh(
      new THREE.LatheGeometry(
        points.map(([r, z]) => new THREE.Vector2(r, z)),
        36
      ),
      material
    );
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  const body = new THREE.MeshStandardMaterial({
    color: "#4a3f78",
    emissive: "#2a2150",
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });
  const band = new THREE.MeshStandardMaterial({
    color: "#f2b632",
    emissive: "#f2b632",
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  group.add(
    turned(
      [
        [0, -1.9],
        [0.2, -1.88],
        [0.25, -1.8],
        [0.25, -0.55],
        [0.44, -0.12],
        [0.46, 0.1],
        [0.4, 0.12],
      ],
      body
    ),
    turned(
      [
        [0.47, -0.08],
        [0.49, 0],
        [0.47, 0.08],
      ],
      band
    ),
    turned(
      [
        [0.26, -0.8],
        [0.275, -0.74],
        [0.26, -0.68],
      ],
      band
    ),
    ball([0.08, 0.05, 0.13], [0, 0.26, -1.15], band)
  );
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 36),
    new THREE.MeshBasicMaterial({ color: "#b98cff" })
  );
  glass.position.z = 0.1;
  group.add(glass);
  return group;
}

/** Rocks to creep under: x, z, how big, and a seed for its shape. */
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [-2.9, -1.7, 0.95, 3],
  [-0.7, -2.2, 0.75, 7],
  [1.9, -1.9, 1.05, 5],
  [3.3, -0.2, 0.8, 9],
  [0.9, 0.05, 0.7, 12],
  [-1.7, 0.2, 0.85, 15],
  [-3.4, 1.05, 0.7, 18],
  [2.1, 1.65, 0.75, 22],
  [-0.5, 1.8, 0.62, 26],
];

export const purple: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  world.setView({
    from: [0, 7.2, 8.4],
    at: [0, 0.2, 0.05],
    half: 3.9,
    tall: { from: [0, 9.6, 8.6], at: [0, 0.2, 0.5], half: 2.75 },
    low: { from: [0, 8, 7.8], at: [0, 0.2, -0.75], half: 3.9 },
  });
  world.dim(0.5, "#2038d0");
  world.mow([-4.6, 4.8], [-3.1, 6]);
  world.noHides();

  const stones = new THREE.Group();
  for (const [x, z, size, seed] of ROCKS) {
    const one = rock([size * 0.95, size * 0.62, size * 0.72], "#a3745a", seed);
    one.position.set(x, 0, z);
    one.rotation.y = seed;
    stones.add(one);
  }
  const rand = rng(61);
  for (let i = 0; i < 26; i += 1) {
    const s = 0.06 + rand() * 0.1;
    const pebble = rock([s * 1.3, s, s], "#96684e", i);
    pebble.position.set((rand() - 0.5) * 8.4, 0.02, -2.8 + rand() * 5.6);
    stones.add(pebble);
  }
  // Each has its own material; one is enough for them all.
  const [first] = stones.children as THREE.Mesh[];
  for (const child of stones.children) {
    const mesh = child as THREE.Mesh;
    if (mesh === first) continue;
    (mesh.material as THREE.Material).dispose();
    mesh.material = first.material;
  }
  scene.add(fuse(stones));

  const beam = new THREE.SpotLight("#5a22ff", 100, 16, 0.24, 0.85, 1.4);
  beam.castShadow = true;
  beam.shadow.mapSize.set(1024, 1024);
  beam.shadow.bias = -0.002;
  beam.shadow.radius = 4;
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({
      map: paint(256, (g, w, h) => {
        const c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        c.addColorStop(0, "rgba(150,90,255,0.85)");
        c.addColorStop(0.55, "rgba(110,50,240,0.5)");
        c.addColorStop(1, "rgba(80,20,220,0)");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
      }),
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      fog: false,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.06;
  pool.renderOrder = 1;
  const lampBody = flashlight();
  scene.add(beam, beam.target, pool, lampBody);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: paint(128, (g, w, h) => {
        const c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        c.addColorStop(0, "rgba(70,255,220,0.7)");
        c.addColorStop(1, "rgba(30,200,255,0)");
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
      }),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
  );
  halo.renderOrder = 2;
  const STEPS = 72;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.02, 1.12, STEPS, 1, Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: "#9dfff0",
      transparent: true,
      opacity: 0.9,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 11;
  ring.geometry.setDrawRange(0, 0);
  scene.add(halo, ring);

  const goal = new THREE.Vector3(0, 0, 0.9);
  const spot = goal.clone();
  let actor: Actor | null = null;
  let shine = { value: 0 };
  let home = -1;
  const den = new THREE.Vector3();
  const here = new THREE.Vector3();
  /** Tail to the stone, pincers out. */
  let outward = 0;
  let turn = 0;
  let isWalking = false;
  let lit = 0;
  let dark = 0;
  let looked = 0;
  let isFound = false;
  let hasHinted = false;
  let decoys: {
    kind: Decoy;
    node: THREE.Group;
    seen: number;
    isTold: boolean;
  }[] = [];

  const edge = () => {
    const { width, height } = world.size();
    if (width / height < 0.8) return { x: 2.35, back: -2.4, front: 2.1 };
    return { x: 3.5, back: height < 480 ? -1.4 : -2.2, front: 1.9 };
  };
  const isInView = (x: number, z: number) => {
    const e = edge();
    return Math.abs(x) <= e.x && z >= e.back && z <= e.front;
  };

  /** Beside another stone, tail to it or half under it. */
  const pickDen = () => {
    const seen = ROCKS.map((_, i) => i).filter(
      (i) => i !== home && isInView(ROCKS[i][0], ROCKS[i][1])
    );
    const away = seen.filter(
      (i) =>
        // Never just where the light already is.
        Math.hypot(ROCKS[i][0] - goal.x, ROCKS[i][1] - goal.z) > RADIUS * 1.3
    );
    const fits = away.length > 0 ? away : seen;
    home = fits[Math.floor(Math.random() * fits.length)];
    const [x, z, size] = ROCKS[home];
    // Round the front or the sides: behind, nobody could see it at all.
    let a = (Math.random() - 0.5) * 2.7;
    // By the edge of the picture, on the side that's in it.
    if (Math.abs(x) > edge().x - 1) a = -Math.sign(x) * Math.abs(a);
    const out = size * (0.8 - world.hard() * 0.16);
    outward = a + (Math.random() - 0.5) * 0.8;
    den.set(x + Math.sin(a) * out * 1.05, 0.03, z + Math.cos(a) * out * 0.85);
  };

  const placeDecoys = () => {
    for (const { node } of decoys) scene.remove(node);
    const stonesOf: Decoy[] = ["orange", "green", "pink"];
    const lost: Decoy[] = ["sock", "lace", "star"];
    const mix = <T>(list: T[]) => list.sort(() => Math.random() - 0.5);
    const hard = world.hard();
    const kinds: Decoy[] = [
      ...mix(stonesOf).slice(0, 2 + Math.round(hard)),
      ...mix(lost).slice(0, Math.random() < 0.65 ? 1 : 0),
      ...(hard > 0.4 ? (["teal"] as const) : []),
      ...(hard > 0.8 ? (["orange", "green"] as const) : []),
    ];
    const taken = [
      den.clone(),
      ...ROCKS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    ];
    const e = edge();
    decoys = kinds.map((kind) => {
      const node = makeDecoy(kind, 1 + Math.floor(Math.random() * 60));
      const best = new THREE.Vector3();
      let most = -1;
      for (let i = 0; i < 30; i += 1) {
        const x = (Math.random() * 2 - 1) * e.x;
        const z = e.back + Math.random() * (e.front - e.back);
        const room = Math.min(
          ...taken.map((p) => Math.hypot(p.x - x, p.z - z))
        );
        if (room <= most) continue;
        most = room;
        best.set(x, 0, z);
      }
      taken.push(best);
      node.position.copy(best);
      node.rotation.y = (Math.random() - 0.5) * 1.6;
      scene.add(node);
      return { kind, node, seen: 0, isTold: false };
    });
  };

  const next = () => {
    if (actor) world.removeBug(actor);
    shine = { value: 0 };
    const mine = shine;
    const id = world.nextBug();
    actor = world.addBug(id, DRAWN[id] * (0.8 - world.hard() * 0.14), () => {
      const model = scorpionGlow();
      model.root.traverse((node) => {
        const material = (node as THREE.Mesh).material as THREE.Material;
        if (!material) return;
        // By night, without the light, it is as brown as the stones.
        const skin = material as THREE.MeshStandardMaterial;
        if (skin.emissive?.getHex()) skin.color.set("#7c5440");
        onlyInLight(material, mine);
      });
      return model;
    });
    pickDen();
    here.copy(den);
    turn = outward;
    lit = 0;
    dark = 0;
    looked = 0;
    isFound = false;
    hasHinted = false;
    isWalking = false;
    placeDecoys();
  };

  let isSet = false;

  const follow = (p: PointerInfo) => {
    const to = world.onGround(p, 0);
    if (!to) return;
    const e = edge();
    goal.set(
      THREE.MathUtils.clamp(to.x, -e.x - 0.4, e.x + 0.4),
      0,
      THREE.MathUtils.clamp(to.z - AHEAD, e.back - 0.4, e.front + 0.5)
    );
  };

  const creep = (dt: number, isLit: boolean) => {
    if (!actor) return;
    const hard = world.hard();
    dark = isLit ? 0 : dark + dt;
    if (!isWalking && dark > 6.5 - hard * 3) {
      dark = 0;
      isWalking = true;
      pickDen();
    }
    // An old hand has to follow it: it won't sit still in the light.
    if (!isWalking && isLit && hard > 0.35 && lit > 0.35 && lit < 0.4) {
      isWalking = true;
      pickDen();
    }
    const way = den.clone().sub(here).setY(0);
    const far = way.length();
    if (far < 0.08) isWalking = false;
    actor.want.walk = isWalking ? 1 : 0;
    if (isWalking) {
      const face = Math.atan2(way.x, way.z) - turn;
      turn += Math.atan2(Math.sin(face), Math.cos(face)) * Math.min(1, dt * 5);
      here.addScaledVector(
        way.normalize(),
        Math.min(far, dt * (isLit ? 0.55 + hard * 0.35 : 1.15))
      );
    } else {
      const face = outward - turn;
      turn += Math.atan2(Math.sin(face), Math.cos(face)) * Math.min(1, dt * 3);
    }
    actor.want.shy = isLit && !isWalking ? 0.8 : 0;
    actor.holder.position.copy(here);
    actor.holder.rotation.y = turn;
  };

  return {
    next,
    update(dt, t) {
      // The first round waits to know how wide the screen is.
      if (!isSet) {
        isSet = true;
        next();
      }
      looked += dt;
      spot.lerp(goal, Math.min(1, dt * 14));
      const breath = world.isReduced ? 1 : 1 + Math.sin(t * 2.3) * 0.015;
      torch.value.set(spot.x, spot.z, RADIUS * breath);
      pool.position.x = spot.x;
      pool.position.z = spot.z;
      pool.scale.setScalar(RADIUS * 1.12 * breath);
      beam.target.position.copy(spot);
      beam.position.set(spot.x * 0.75 + 0.5, 5.4, spot.z + 2.1);

      const { width, height } = world.size();
      const isTall = width / height < 0.8;
      const isLow = height < 480;
      lampBody.position.set(
        (isTall ? 1 : 1.7) + spot.x * 0.35,
        1.5,
        (isTall ? 5.1 : isLow ? 2.9 : 3.9) + spot.z * 0.12
      );
      lampBody.lookAt(spot.x, 0, spot.z);

      if (!actor) return;
      if (actor.isCaught) {
        shine.value = Math.min(1, shine.value + dt * 4);
        halo.material.opacity *= 1 - Math.min(1, dt * 5);
        ring.visible = false;
        return;
      }
      const far = Math.hypot(here.x - spot.x, here.z - spot.z);
      const isLit = far < RADIUS * 0.72;
      creep(dt, isLit);
      const before = Math.floor((lit / HOLD) * 3);
      lit = THREE.MathUtils.clamp(lit + (isLit ? dt : -dt * 0.7), 0, HOLD);
      if (isLit && !isFound) {
        isFound = true;
        world.sound("star");
        world.say("It's glowing! A scorpion! Keep the light on it.");
      }
      if (Math.floor((lit / HOLD) * 3) > before) world.sound("tap");
      const glow = 1 - THREE.MathUtils.smoothstep(far, RADIUS * 0.4, RADIUS);
      halo.position.set(here.x, 0.35, here.z);
      halo.scale.setScalar(2.9);
      halo.material.opacity = glow * (0.4 + (lit / HOLD) * 0.4);
      ring.visible = lit > 0.05;
      ring.position.set(here.x, 0.1, here.z);
      ring.geometry.setDrawRange(0, Math.round((lit / HOLD) * STEPS) * 6);

      for (const decoy of decoys) {
        const p = decoy.node.position;
        const isSeen =
          !isLit && Math.hypot(p.x - spot.x, p.z - spot.z) < RADIUS * 0.6;
        decoy.seen = isSeen ? decoy.seen + dt : 0;
        if (decoy.seen > 0.7 && !decoy.isTold) {
          decoy.isTold = true;
          sparkles.burst(p.clone().setY(0.4), 6, 0.7);
          world.sound(
            decoy.kind === "sock" || decoy.kind === "lace" ? "boing" : "poke"
          );
          world.say(DECOY_SAYS[decoy.kind]);
        }
      }
      if (looked > 13 && !isFound && !hasHinted) {
        hasHinted = true;
        world.say("Scorpions love to tuck in beside a stone. Look there!");
      }
      if (lit >= HOLD) {
        world.sound("help");
        world.catchBug(actor);
      }
    },
    down: follow,
    move: follow,
    targets() {
      const under = (name: string, p: THREE.Vector3) => ({
        name,
        ...world.onScreen(new THREE.Vector3(p.x, 0, p.z + AHEAD)),
      });
      if (!actor || actor.isCaught) return [];
      return [
        under("bug", here),
        ...decoys.map(({ kind, node }) => under(kind, node.position)),
      ];
    },
    win() {
      if (!isSet) {
        isSet = true;
        next();
      }
      if (actor) world.catchBug(actor);
    },
  };
};
