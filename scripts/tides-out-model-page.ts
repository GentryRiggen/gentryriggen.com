/** The page `tides-out-model-shots.mjs` photographs. */
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Sphere,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import * as models from "@/components/tides-out/engine/models/index";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Model } from "@/components/tides-out/engine/models/kit";
import { CAR_SPECS, PAINT } from "@/components/tides-out/engine/cars/index";
import type { CarSpec } from "@/components/tides-out/engine/cars/index";
import { CAR_PIECES } from "@/components/tides-out/engine/cars/earned/pieces";
import * as parts from "@/components/tides-out/engine/parts/index";
import * as ship from "@/components/tides-out/engine/titanic/models";
import { PART_IDS } from "@/lib/tides-out/titanic/parts";
import * as toys from "@/components/tides-out/engine/toys/index";
import { BuggyView } from "@/components/shipwreck/unplug/BuggyView";
import { Painter } from "@/components/shipwreck/bath/paint";
import { duckGeometry } from "@/components/shipwreck/scene/toys/toyGeometry";
import {
  FOOTPRINTS,
  SEA_LANDMARKS,
  type LandmarkId,
} from "@/lib/tides-out/landmarks";

interface Order {
  wanted: string[];
  /** No names on it. */
  isPlain: boolean;
  views: number;
  cols: number;
  size: number;
  solids: boolean;
  eye: At | "";
  look: At;
}
type At = [number, number, number];

/** What the garage would do to the three paint colours, more or less. */
let coat = 0;
const COATS = [
  [0xd8262c, 0xfff2d6],
  [0x1583c9, 0xffc72e],
  [0x2f9e5b, 0xf6ecd4],
];
function painted<T extends { body: BufferGeometry }>(m: T): T {
  const c = m.body.getAttribute("color");
  const swap = [
    [PAINT.main, COATS[coat % COATS.length][0]],
    [PAINT.trim, COATS[coat % COATS.length][1]],
    [PAINT.glass, 0x18242e],
  ].map(([a, b]) => [new Color(a), new Color(b)]);
  for (let i = 0; i < c.count; i += 1)
    for (const [a, b] of swap)
      if (
        Math.abs(c.getX(i) - a.r) +
          Math.abs(c.getY(i) - a.g) +
          Math.abs(c.getZ(i) - a.b) <
        0.02
      )
        c.setXYZ(i, b.r, b.g, b.b);
  return m;
}
const wear = (color: number, g: BufferGeometry) => {
  const p = new Painter();
  p.add(g, color);
  const out = p.geometry();
  const n = out.getAttribute("position").count;
  return out.setIndex(Array.from({ length: n }, (_, i) => i));
};
const plain = (g: BufferGeometry) => {
  for (const name of Object.keys(g.attributes))
    if (!["position", "normal", "color"].includes(name))
      g.deleteAttribute(name);
  return g;
};
/** A car with wheels on, a duck in it, its lamps lit. */
function wholeCar(spec: CarSpec): Model {
  const { body, glow, lamps } = spec.build();
  if (!coat)
    console.log(
      `${spec.id} alone: ${body.index!.count / 3} + ${glow ? glow.index!.count / 3 : 0}`
    );
  const solid = [body];
  const lit = [glow, lamps].filter((g) => g !== undefined);
  for (const w of spec.wheels) {
    const tyre =
      parts.buildWheel.beach?.().body ??
      wear(0x222528, new CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2));
    solid.push(tyre.scale(w.r, w.r, w.w).translate(w.x, w.r, w.z));
  }
  // Its moving parts, as they are half way through a stride.
  for (const { at, build, move } of spec.movers ?? []) {
    const o = new Group();
    const m = build();
    move(o, { t: 1.2, beat: 0.1, going: 1, isAir: false, isOn: false });
    o.position.x += at[0];
    o.position.y += at[1];
    o.position.z += at[2];
    o.updateMatrix();
    if (Math.abs(o.matrix.determinant()) < 1e-6) continue;
    if (m.body) solid.push(m.body.applyMatrix4(o.matrix));
    if (m.glow) lit.push(m.glow.applyMatrix4(o.matrix));
  }
  const duck = models.buildDriver.duck();
  const place = (g: BufferGeometry) =>
    g
      .scale(spec.seat.size, spec.seat.size, spec.seat.size)
      .translate(...spec.seat.at);
  solid.push(place(duck.body));
  if (duck.glow) lit.push(place(duck.glow));
  for (const l of spec.lamps)
    lit.push(
      wear(0xfff2c2, new SphereGeometry(l.r, 14, 10)).translate(...l.at)
    );
  for (const b of spec.beacons ?? [])
    lit.push(wear(b.color, new SphereGeometry(0.4, 12, 8)).translate(...b.at));
  return {
    body: painted({ body: mergeGeometries(solid.map(plain)) }).body,
    glow: lit.length ? mergeGeometries(lit.map(plain)) : undefined,
  };
}
const all = (
  from: Record<string, (() => parts.PartModel) | undefined>
): Record<string, () => Model> =>
  Object.fromEntries(
    Object.entries(from).map(([id, make]) => [
      id,
      () => {
        const m = painted(make!());
        if (!m.spin) return m;
        const spin = painted({ body: m.spin.body.translate(...m.spin.at) });
        return {
          body: mergeGeometries([plain(m.body), plain(spin.body)]),
          glow: m.glow,
        };
      },
    ])
  );

/** The Titanic in the yard with `n` parts on. */
function halfBuilt(n: number, isLit = false): Model {
  const { body, steps } = ship.plating();
  const ids = Array.from(body.index!.array).slice(0, steps[n]);
  body.setIndex(ids);
  const on = ship.mounted(PART_IDS.slice(0, n), (id) =>
    ship.PART_LOOKS[id].build()
  );
  const under = isLit
    ? ship.WHEELS_AT.map(([x, , z]) =>
        ship
          .shipWheel()
          .body.scale(ship.WHEEL_R, ship.WHEEL_R, 3.4)
          .translate(x, ship.WHEEL_R - 1.4, z)
      )
    : [ship.trestles().body];
  return {
    body: mergeGeometries(
      [ship.skeleton().body, body, ...under, ...(on ? [on] : [])].map(plain)
    ),
    glow: isLit ? ship.lights() : undefined,
  };
}

const KINDS: Record<string, Record<string, () => Model>> = {
  car: Object.fromEntries(
    Object.entries(CAR_SPECS).map(([id, spec]) => [id, () => wholeCar(spec!)])
  ),
  /** The cars to find, in bits: `piece:chariot3`. */
  piece: Object.fromEntries(
    Object.entries(CAR_PIECES).flatMap(([id, five]) =>
      five.map((build, i) => [`${id}${i}`, build])
    )
  ),
  wheel: all(parts.buildWheel),
  back: all(parts.buildBack),
  nose: all(parts.buildNose),
  who: all(parts.buildWho),
  toy: all(toys.buildToy),
  fun: all(toys.buildFun),
  landmark: models.buildLandmark,
  prop: models.buildProp,
  topper: models.buildTopper,
  driver: models.buildDriver,
  item: models.buildItem,
  part: Object.fromEntries(
    PART_IDS.map((id) => [id, () => ({ body: ship.PART_LOOKS[id].build() })])
  ),
  ship: {
    n0: () => halfBuilt(0),
    n4: () => halfBuilt(4),
    n8: () => halfBuilt(8),
    n12: () => halfBuilt(12),
    lit: () => halfBuilt(12, true),
  },
  yard: {
    tower: () => ship.craneTower({ x: 0, z: 25, r: 13 }),
    jib: ship.jib,
    hook: ship.hook,
    hat: ship.hardHat,
    wheel: ship.shipWheel,
  },
};

const SKY: Record<string, [sky: number, sun: number, floor: number]> = {
  coral: [0xf0cfae, 0xffd6a4, 0x8a6f4c],
  wrecks: [0xdcc0ae, 0xffcf9e, 0x6c6050],
  smokers: [0xa0706c, 0xffb88c, 0x453c3e],
  ice: [0xd6e2f0, 0xffe6c8, 0xb4c6d0],
  trench: [0x4a5c86, 0xc4d2ff, 0x343e50],
};

function shoot({
  wanted,
  views,
  cols,
  size,
  solids,
  isPlain,
  eye: from,
  look,
}: Order) {
  const jobs = wanted.flatMap((w) => {
    const [kind, id] = w.split(":");
    return id ? [[kind, id]] : Object.keys(KINDS[kind]).map((i) => [kind, i]);
  });
  const canvas = document.querySelector("canvas")!;
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setScissorTest(true);
  const each = (kind: string) =>
    from
      ? 1
      : views ||
        (kind === "landmark" ? 4 : kind === "prop" || kind === "toy" ? 2 : 3);
  const shots = jobs.flatMap(([kind, id]) =>
    Array.from({ length: each(kind) }, (_, view) => ({ kind, id, view }))
  );
  const wide = cols || (jobs[0][0] === "landmark" ? 4 : 6);
  const tall = Math.round(size * 0.72);
  const rows = Math.ceil(shots.length / wide);
  renderer.setSize(wide * size, rows * tall);

  const paint = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
  });
  const lit = new MeshBasicMaterial({ vertexColors: true });
  const buggy = new BuggyView(
    { ramps: [], pearls: [] },
    () => 0,
    duckGeometry(),
    new MeshStandardMaterial({ color: 0xffc62a, roughness: 0.4 })
  );
  buggy.group.children.forEach((c, i) => (c.visible = i === 0));

  let made: { key: string; model: Model } | null = null;
  shots.forEach(({ kind, id, view }, i) => {
    const key = `${kind}:${id}${kind === "car" ? view : ""}`;
    coat = view;
    if (made?.key !== key) {
      const t0 = performance.now();
      const model = KINDS[kind][id]();
      // A toy's middle is at 0, 0, 0, and so is a wheel's: stand it up.
      if (kind === "toy" || kind === "wheel") {
        model.body.computeBoundingBox();
        const up = -model.body.boundingBox!.min.y;
        model.body.translate(0, up, 0);
        model.glow?.translate(0, up, 0);
      }
      const ms = performance.now() - t0;
      made = { key, model };
      const count = (g?: Model["glow"]) => (g ? g.index!.count / 3 : 0);
      model.body.computeBoundingBox();
      model.body.computeBoundingSphere();
      const b = model.body.boundingBox!;
      const f = (v: Vector3) =>
        v
          .toArray()
          .map((x) => x.toFixed(1))
          .join(" ");
      console.log(
        `${key}  ${count(model.body)} + ${count(model.glow)} tris  ${ms.toFixed(0)}ms  [${f(b.min)}] to [${f(b.max)}]`
      );
    }
    const { model } = made;
    const sea =
      Object.entries(SEA_LANDMARKS).find(([, l]) =>
        (l as readonly string[]).includes(id)
      )?.[0] ??
      (/glow|bone|tubeworm|lamp|ufo/.test(id)
        ? "trench"
        : /ice|snow|mammoth|penguin/.test(id)
          ? "ice"
          : /basalt|ember|sulphur|obsidian|dragon/.test(id)
            ? "smokers"
            : "coral");
    const [sky, sun, floor] = SKY[sea];
    const scene = new Scene();
    scene.background = new Color(sky);
    scene.fog = new Fog(sky, 160, 900);
    const ball = (model.body.boundingSphere ?? new Sphere()).clone();
    const big = kind === "landmark";
    const R = Math.max(1, ball.radius);
    const light = new DirectionalLight(sun, sea === "trench" ? 2 : 3.4);
    light.position.set(0.55 * R, 0.62 * R, 0.85 * R).multiplyScalar(2.4);
    light.position.add(ball.center);
    light.target.position.copy(ball.center);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, {
      left: -R * 1.4,
      right: R * 1.4,
      top: R * 1.4,
      bottom: -R * 1.4,
      near: 0.1,
      far: R * 6,
    });
    light.shadow.bias = -0.0008;
    light.shadow.normalBias = 0.04 * Math.min(1, R / 8);
    scene.add(light, light.target);
    scene.add(new HemisphereLight(sky, floor, sea === "trench" ? 1.6 : 1.5));
    const ground = new Mesh(
      new PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ color: floor, roughness: 0.7 })
    );
    ground.receiveShadow = true;
    scene.add(ground);
    const body = new Mesh(model.body, paint);
    body.castShadow = true;
    body.receiveShadow = true;
    scene.add(body);
    if (model.glow) scene.add(new Mesh(model.glow, lit));
    if (big) {
      const g = new Group();
      const f = FOOTPRINTS[id as LandmarkId];
      g.add(buggy.group);
      buggy.group.position.set(view === 3 ? f.r + 24 : f.r + 6, 0, 0);
      buggy.group.rotation.y = Math.PI;
      if (solids) {
        const wire = (color: number) =>
          new MeshBasicMaterial({ color, wireframe: true });
        for (const s of f.solids) {
          const m = new Mesh(
            new CylinderGeometry(s.r, s.r, s.h, 12),
            wire(0xff2020)
          );
          m.position.set(s.x, s.h / 2, s.z);
          g.add(m);
        }
        for (const r of f.ramps) {
          const n = 12;
          for (let k = 0; k < n; k += 1) {
            const u = (k + 0.5) / n;
            const y = (r.base ?? 0) + r.high * (0.55 * u * u + 0.45 * u);
            const m = new Mesh(
              new BoxGeometry(r.long / n, 0.1, r.wide),
              wire(0x20ff60)
            );
            const at = (u - 0.5) * r.long;
            m.position.set(
              r.x + Math.cos(r.yaw) * at,
              y,
              r.z + Math.sin(r.yaw) * at
            );
            m.rotation.y = -r.yaw;
            g.add(m);
          }
        }
      }
      scene.add(g);
    }
    const eye = new PerspectiveCamera(big ? 40 : 30, size / tall, 0.1, 4000);
    const c = ball.center;
    if (big && view === 3) {
      // Behind the buggy, as the player comes to it.
      const f = FOOTPRINTS[id as LandmarkId];
      eye.fov = 55;
      eye.position.set(f.r + 24 + 21, 9.5, 0);
      eye.lookAt(0, 8, 0);
    } else {
      const [a, up] = [
        [0.7, 0.32],
        [Math.PI / 2, 0.16],
        [-2.3, 0.4],
        [0, 0.2],
      ][view];
      const far = R / Math.sin((eye.fov * Math.PI) / 360) / (big ? 1.25 : 1.1);
      eye.position
        .set(
          Math.cos(a) * Math.cos(up),
          Math.sin(up),
          Math.sin(a) * Math.cos(up)
        )
        .multiplyScalar(far)
        .add(c);
      eye.position.y = Math.max(eye.position.y, 0.4 * R * 0.3);
      eye.lookAt(c);
    }
    if (from) {
      eye.position.set(...from);
      eye.lookAt(...look);
    }
    eye.updateProjectionMatrix();
    const x = (i % wide) * size;
    const y = (rows - 1 - Math.floor(i / wide)) * tall;
    renderer.setViewport(x, y, size, tall);
    renderer.setScissor(x, y, size, tall);
    renderer.render(scene, eye);
    light.dispose();
  });

  // The names, drawn on a picture of what was drawn.
  const flat = document.createElement("canvas");
  flat.width = canvas.width;
  flat.height = canvas.height;
  const p = flat.getContext("2d")!;
  p.drawImage(canvas, 0, 0);
  if (isPlain) shots.length = 0;
  p.font = "600 15px system-ui";
  shots.forEach(({ id, view }, i) => {
    if (view) return;
    const x = (i % wide) * size;
    const y = Math.floor(i / wide) * tall;
    p.fillStyle = "#0008";
    p.fillRect(x, y, p.measureText(id).width + 16, 24);
    p.fillStyle = "#fff";
    p.fillText(id, x + 8, y + 17);
  });
  canvas.replaceWith(flat);
  renderer.dispose();
  return { w: flat.width, h: flat.height };
}

Object.assign(window, { shoot });
