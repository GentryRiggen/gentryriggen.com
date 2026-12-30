/** The page `tides-out-model-shots.mjs` photographs. */
import {
  ACESFilmicToneMapping,
  BoxGeometry,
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
  Vector3,
  WebGLRenderer,
} from "three";
import * as models from "@/components/tides-out/engine/models/index";
import type { Model } from "@/components/tides-out/engine/models/kit";
import { BuggyView } from "@/components/shipwreck/unplug/BuggyView";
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

const KINDS: Record<string, Record<string, () => Model>> = {
  landmark: models.buildLandmark,
  prop: models.buildProp,
  topper: models.buildTopper,
  driver: models.buildDriver,
  item: models.buildItem,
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
    from ? 1 : views || (kind === "landmark" ? 4 : kind === "prop" ? 2 : 3);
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
    const key = `${kind}:${id}`;
    if (made?.key !== key) {
      const t0 = performance.now();
      const model = KINDS[kind][id]();
      const ms = performance.now() - t0;
      made = { key, model };
      const count = (g?: Model["glow"]) => (g ? g.index!.count / 3 : 0);
      model.body.computeBoundingBox();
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
