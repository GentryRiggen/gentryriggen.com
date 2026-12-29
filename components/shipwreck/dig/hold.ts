import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  Vector3,
  type IUniform,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { isDecoy, type DigHold, type DigThing } from "@/lib/shipwreck/dig/dig";
import {
  createEarth,
  heightAt,
  scoop,
  settleEarth,
  type Earth,
} from "@/lib/shipwreck/dig/earth";
import { hash, noise, smooth } from "../scene/arabia/noise";
import { createEarthMesh } from "./earthMesh";
import { BIGGER, straw, treasure, TREASURE_IDS } from "./treasures";

/**
 * Down in one of her holds (README, "The dig"): a box of mud between her
 * ribs to scoop through by hand, a barrel and a crate to break open, and
 * the things themselves, muddy until they are washed.
 */
const HALF = { x: 2.9, z: 2.0 } as const;
const DEEP = 0.56;
export const HAND = { r: 0.3, deep: 0.085 } as const;
/** Things that would stand up lie down in the mud. */
const LIES: ReadonlySet<string> = new Set([
  "pickles",
  "perfume",
  "doll",
  "boots",
]);

/** The mud on a find: worn away by washing (\`uMud\`, 1 to 0). */
export const MUDDY_GLSL = {
  vertexPars: "varying vec3 vMudP;",
  vertex: "vMudP = position;",
  fragmentPars: /* glsl */ `
    uniform float uMud;
    varying vec3 vMudP;
    float mudHash(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float mudNoise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(mudHash(i), mudHash(i + vec3(1.0, 0.0, 0.0)), f.x),
                     mix(mudHash(i + vec3(0.0, 1.0, 0.0)), mudHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
                 mix(mix(mudHash(i + vec3(0.0, 0.0, 1.0)), mudHash(i + vec3(1.0, 0.0, 1.0)), f.x),
                     mix(mudHash(i + vec3(0.0, 1.0, 1.0)), mudHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
    }
  `,
  color: /* glsl */ `
    {
      float n = mudNoise(vMudP * 26.0) * 0.7 + mudNoise(vMudP * 71.0) * 0.3;
      float on = smoothstep(-0.05, 0.05, uMud * 1.25 - 0.12 - n * 0.85);
      vec3 mud = vec3(0.15, 0.092, 0.05) * (0.65 + 0.8 * n);
      diffuseColor.rgb = mix(diffuseColor.rgb, mud, on);
    }
  `,
} as const;

function muddy(mud: IUniform<number>): MeshPhongMaterial {
  const m = new MeshPhongMaterial({
    vertexColors: true,
    shininess: 46,
    specular: new Color(0x3a3a3a),
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uMud = mud;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${MUDDY_GLSL.vertexPars}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${MUDDY_GLSL.vertex}`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${MUDDY_GLSL.fragmentPars}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${MUDDY_GLSL.color}`
      );
  };
  m.customProgramCacheKey = () => "arabia-muddy";
  return m;
}

/** Where the barrel and the crate stand. */
export const BOXES = {
  barrel: { x: -2.05, z: -1.42, y: 0.52 },
  crate: { x: 2.05, z: -1.4, y: 0.42 },
} as const;

export interface Hold {
  group: Group;
  earth: Earth;
  items: Map<string, Mesh>;
  /** Both boxes, to tap. */
  boxes: Record<"barrel" | "crate", Group>;
  setHold(hold: DigHold): void;
  /** Its thickness lying in the mud (m). */
  thick(id: string): number;
  wide(id: string): number;
  /** Its turn and place while it lies there. */
  lay(thing: DigThing, mesh: Mesh, up: number): void;
  /** One scoop by hand; how much came out. */
  dig(x: number, z: number): number;
  /** The share of a thing's top that shows (0 to 1). */
  bare(thing: DigThing): number;
  clear(k: number): void;
  /** A box's lid: 0 shut to 1 off. */
  open(kind: "barrel" | "crate", k: number): void;
  heldMud: IUniform<number>;
  /** Puts the item in our hand's own material, or back in the mud's. */
  hold(id: string | null): void;
  clean: MeshPhongMaterial;
  update(): void;
  dispose(): void;
}

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);

function mudTop(x: number, z: number): number {
  // Flat where we dig, piled against her sides.
  const side = smooth((Math.abs(x) - 1.9) / 1.0);
  const back = smooth((-z - 1.1) / 0.9);
  const lump =
    0.09 * (noise(x * 1.7 + 5, z * 1.7) - 0.5) +
    0.04 * (noise(x * 5, z * 5) - 0.5);
  return lump + 0.16 * Math.max(side, back);
}

export function holdEarth(): Earth {
  return createEarth({
    halfX: HALF.x,
    halfZ: HALF.z,
    step: 0.055,
    top: mudTop,
    floor: (x, z) => {
      const edge = Math.max(
        smooth((Math.abs(x) - 1.85) / 0.35),
        smooth((-z - 1.0) / 0.3),
        smooth((z - 1.35) / 0.35)
      );
      return mudTop(x, z) - DEEP * (1 - edge);
    },
  });
}

/** Her side timbers behind the mud, and the deck beams over it. */
function room(): Painter {
  const p = new Painter();
  const PLANKS = [0x5b4128, 0x4d361f, 0x674a2d, 0x443019];
  for (let k = 0; k < 24; k += 1) {
    const y = -0.2 + k * 0.36;
    const out = 0.05 * k;
    p.add(box(7.4, 0.345, 0.08), PLANKS[Math.floor(hash(k, 1) * 4)], [
      0.05 * (hash(k, 2) - 0.5),
      y,
      -2.12 - out,
    ]);
    for (const s of [-1, 1])
      p.add(box(0.08, 0.345, 14), PLANKS[Math.floor(hash(k, 3 + s) * 4)], [
        s * (3.05 + out * 0.5),
        y,
        4.8,
      ]);
  }
  for (let i = 0; i < 7; i += 1) {
    const x = -2.7 + i * 0.9;
    p.add(
      box(0.2, 9, 0.24),
      0x3c2917,
      [x, 4.08, -2.4],
      [1, 1, 1],
      [-0.13, 0, 0]
    );
    for (let k = 0; k < 6; k += 1)
      p.add(
        new CylinderGeometry(0.025, 0.025, 0.03, 8),
        0x23201d,
        [x, 0.1 + k * 0.5, -1.9 - 0.13 * (0.1 + k * 0.5)],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      );
  }
  // More freight behind, half in the mud.
  const barrelAt = (x: number, y: number, z: number, lie: boolean) => {
    const turn: [number, number, number] = lie
      ? [Math.PI / 2, 0, hash(x, 4)]
      : [0.05, 0, 0.08];
    p.add(barrelBody(), 0x6a4a2a, [x, y, z], [0.85, 0.85, 0.85], turn);
    const end = new Vector3(0, 0.3, 0).applyEuler(new Euler(...turn));
    p.add(
      new CylinderGeometry(0.262, 0.262, 0.03, 18),
      0x553a20,
      [x + end.x, y + end.y, z + end.z],
      [1, 1, 1],
      turn
    );
    for (const h of [-0.24, 0, 0.24]) {
      const at = new Vector3(0, h, 0).applyEuler(new Euler(...turn));
      const r = h ? 0.295 : 0.31;
      p.add(
        new CylinderGeometry(r, r, 0.045, 20, 1, true),
        0x3a2f29,
        [x + at.x, y + at.y, z + at.z],
        [1, 1, 1],
        turn
      );
    }
  };
  barrelAt(-0.95, 0.3, -1.78, false);
  barrelAt(-0.2, 0.26, -1.72, true);
  p.add(
    box(0.8, 0.55, 0.5),
    0x8b6839,
    [0.85, 0.3, -1.76],
    [1, 1, 1],
    [0, 0.12, 0.05]
  );
  p.add(
    box(0.82, 0.07, 0.52),
    0x6b4d28,
    [0.85, 0.36, -1.755],
    [1, 1, 1],
    [0, 0.12, 0.05]
  );
  return p;
}

const STAVE = 0x7d5832;
function barrelBody(): CylinderGeometry {
  const g = new CylinderGeometry(0.3, 0.3, 0.78, 18, 6, true);
  const at = g.getAttribute("position");
  for (let i = 0; i < at.count; i += 1) {
    const y = at.getY(i) / 0.39;
    const k = 1 + 0.2 * (1 - y * y);
    at.setX(i, at.getX(i) * k);
    at.setZ(i, at.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function barrel(): { body: Painter; lid: Painter } {
  const body = new Painter();
  body.add(barrelBody(), STAVE);
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2;
    body.add(
      box(0.012, 0.74, 0.012),
      0x4e3419,
      [0.345 * Math.cos(a), 0, 0.345 * Math.sin(a)],
      [1, 0.75, 1]
    );
  }
  for (const [y, r] of [
    [-0.31, 0.327],
    [-0.13, 0.355],
    [0.13, 0.355],
    [0.31, 0.327],
  ])
    body.add(new CylinderGeometry(r, r, 0.05, 24, 1, true), 0x3a2f29, [
      0,
      y,
      0,
    ]);
  body.add(new CylinderGeometry(0.28, 0.28, 0.02, 18), 0x3a2814, [0, 0.12, 0]);
  const lid = new Painter();
  for (let i = -2; i <= 2; i += 1) {
    const w = 2 * Math.sqrt(0.3 ** 2 - (i * 0.115) ** 2);
    lid.add(box(w, 0.035, 0.108), i % 2 ? 0x8c6539 : 0x9b7243, [
      0,
      0,
      i * 0.115,
    ]);
  }
  return { body, lid };
}

function crate(): { body: Painter; lid: Painter } {
  const body = new Painter();
  const [w, h, d] = [0.95, 0.62, 0.68];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k += 1) {
      const y = -h / 2 + 0.08 + k * 0.155;
      const c = k % 2 ? 0x9a7441 : 0x8a6636;
      body.add(box(w, 0.145, 0.03), c, [0, y, (s * d) / 2]);
      body.add(box(0.03, 0.145, d), c, [(s * w) / 2, y, 0]);
    }
    for (const x of [-1, 1])
      body.add(box(0.09, h, 0.05), 0x6d4e27, [
        x * (w / 2 - 0.06),
        0,
        s * (d / 2 + 0.02),
      ]);
  }
  body.add(box(w - 0.04, 0.03, d - 0.04), 0x4c3519, [0, -0.02, 0]);
  const lid = new Painter();
  for (let i = 0; i < 4; i += 1)
    lid.add(box(w + 0.05, 0.035, d / 4 - 0.012), i % 2 ? 0xa57d48 : 0x94703d, [
      0,
      0,
      -d / 2 + (d / 4) * (i + 0.5),
    ]);
  for (const s of [-1, 1])
    lid.add(box(0.09, 0.03, d + 0.02), 0x6d4e27, [s * 0.34, 0.03, 0]);
  return { body, lid };
}

export function createHold(): Hold {
  const group = new Group();
  const paint = new MeshLambertMaterial({ vertexColors: true });
  const roomMesh = new Mesh(room().geometry(), paint);
  roomMesh.receiveShadow = true;
  roomMesh.castShadow = true;
  group.add(roomMesh);
  const earth = holdEarth();
  const dirt = createEarthMesh(earth, 1, 5.5, 0);
  // All of it is the river's dark mud.
  dirt.uniforms.uDeep.value = 1;
  dirt.uniforms.uWaterY.value = -0.62;
  dirt.mesh.position.y = 0;
  group.add(dirt.mesh);
  // The mud goes on under our feet.
  const feet = new Mesh(
    new PlaneGeometry(7.4, 10).rotateX(-Math.PI / 2),
    dirt.mesh.material
  );
  feet.position.set(0, -0.03, HALF.z + 4.95);
  feet.receiveShadow = true;
  group.add(feet);

  const strawM = new MeshLambertMaterial({ vertexColors: true });
  const boxes = {} as Hold["boxes"];
  const lids = {} as Record<"barrel" | "crate", Mesh>;
  const parts: Mesh[] = [];
  for (const [kind, made] of [
    ["barrel", barrel()],
    ["crate", crate()],
  ] as const) {
    const g = new Group();
    const body = new Mesh(made.body.geometry(), paint);
    const lid = new Mesh(made.lid.geometry(), paint);
    const hay = new Mesh(straw(70, kind === "barrel" ? 0.24 : 0.36), strawM);
    hay.position.y = kind === "barrel" ? 0.2 : 0.06;
    if (kind === "crate") hay.scale.z = 0.75;
    for (const m of [body, lid]) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    g.add(body, lid, hay);
    g.position.set(BOXES[kind].x, BOXES[kind].y, BOXES[kind].z);
    g.rotation.y = kind === "barrel" ? 0.4 : -0.28;
    boxes[kind] = g;
    lids[kind] = lid;
    parts.push(body, lid, hay);
    group.add(g);
  }

  const inMud: IUniform<number> = { value: 0.86 };
  const heldMud: IUniform<number> = { value: 1 };
  const mudM = muddy(inMud);
  const heldM = muddy(heldMud);
  const clean = muddy({ value: 0 });
  const items = new Map<string, Mesh>();
  const glass: Mesh[] = [];
  for (const id of TREASURE_IDS) {
    const t = treasure(id);
    const mesh = new Mesh(t.solid, mudM);
    mesh.name = id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    t.solid.computeBoundingBox();
    t.solid.computeBoundingSphere();
    if (t.glass) {
      const g = new Mesh(
        t.glass,
        new MeshPhongMaterial({
          color: t.glassColor,
          transparent: true,
          opacity: 0.3,
          shininess: 120,
          specular: new Color(0xffffff),
          depthWrite: false,
        })
      );
      g.renderOrder = 4;
      mesh.add(g);
      glass.push(g);
    }
    items.set(id, mesh);
    group.add(mesh);
  }
  const sizeOf = (id: string) => {
    const b = items.get(id)!.geometry.boundingBox!;
    const k = BIGGER[id];
    const lies = LIES.has(id);
    const [x, y, z] = [
      (b.max.x - b.min.x) * k,
      (b.max.y - b.min.y) * k,
      (b.max.z - b.min.z) * k,
    ];
    return lies
      ? { tall: z, wide: Math.max(x, y) }
      : { tall: y, wide: Math.max(x, z) };
  };

  const floorOf = (t: DigThing) => mudTop(t.x, t.z) - t.deep;

  return {
    group,
    earth,
    items,
    boxes,
    heldMud,
    clean,
    thick: (id) => sizeOf(id).tall,
    wide: (id) => sizeOf(id).wide,
    setHold: (hold) => {
      earth.heights.set(earth.tops);
      earth.rev += 1;
      const here = new Set(hold.things.map((t) => t.id));
      for (const [id, m] of items) {
        m.visible = here.has(id);
        m.material = mudM;
        m.castShadow = true;
      }
    },
    lay: (t, mesh, up) => {
      const b = mesh.geometry.boundingBox!;
      const k = BIGGER[t.id];
      mesh.scale.setScalar(k);
      if (t.hide !== "mud") {
        const at = BOXES[t.hide];
        mesh.rotation.set(LIES.has(t.id) ? -1.15 : -0.35, t.yaw * 0.25, 0);
        mesh.position.set(
          at.x + 0.02,
          at.y + (t.hide === "barrel" ? 0.24 : 0.12) + up,
          at.z + 0.08
        );
        return;
      }
      const top = floorOf(t);
      const { tall } = sizeOf(t.id);
      if (LIES.has(t.id)) {
        // On its back, its front up.
        mesh.rotation.set(-Math.PI / 2 + t.tip * 0.4, 0, t.yaw);
        const mid = ((b.max.y + b.min.y) / 2) * k;
        mesh.position.set(
          t.x + Math.sin(t.yaw) * mid,
          top - b.max.z * k + up,
          t.z + Math.cos(t.yaw) * mid
        );
        return;
      }
      mesh.rotation.set(t.tip * 0.6, t.yaw, t.tip * 0.7);
      mesh.position.set(t.x, top - tall - b.min.y * k + up, t.z);
    },
    dig: (x, z) => scoop(earth, x, z, HAND.r, HAND.deep),
    bare: (t) => {
      const top = floorOf(t);
      const { tall, wide } = sizeOf(t.id);
      const r = wide * 0.36;
      const under = top - Math.min(0.09, tall * 0.5);
      let n = 0;
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const d = i === 8 ? 0 : r;
        if (
          heightAt(earth, t.x + d * Math.cos(a), t.z + d * Math.sin(a)) < under
        )
          n += 1;
      }
      return n / 9;
    },
    clear: (k) => settleEarth(earth, k),
    open: (kind, k) => {
      const lid = lids[kind];
      const at = kind === "barrel" ? 0.35 : 0.325;
      const out = smooth(k);
      lid.position.set(
        out * (kind === "barrel" ? 0.44 : -0.62),
        at + 0.35 * Math.sin(Math.PI * out) - 0.42 * out * out,
        0.12 * out
      );
      lid.rotation.z = (kind === "barrel" ? -1 : 1) * 1.25 * out;
    },
    hold: (id) => {
      for (const [name, m] of items) {
        const isHeld = name === id;
        m.material = isHeld ? heldM : mudM;
        m.castShadow = !isHeld;
        for (const g of m.children as Mesh[]) {
          const gm = g.material as MeshPhongMaterial;
          gm.opacity = isHeld ? 0.3 : 0.16;
        }
      }
    },
    update: () => dirt.update(),
    dispose: () => {
      dirt.dispose();
      roomMesh.geometry.dispose();
      feet.geometry.dispose();
      for (const m of parts) m.geometry.dispose();
      for (const m of items.values()) m.geometry.dispose();
      for (const g of glass) {
        g.geometry.dispose();
        (g.material as MeshPhongMaterial).dispose();
      }
      for (const m of [paint, strawM, mudM, heldM, clean]) m.dispose();
    },
  };
}

/** Whether a thing is a find to wash, or only something in the way. */
export const isFind = (id: string) => id !== "empty" && !isDecoy(id);
