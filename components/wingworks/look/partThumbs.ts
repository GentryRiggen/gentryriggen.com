// Pictures of the real parts (for the tray) and of whole planes (for the
// My Planes shelf), rendered on the device with an offscreen WebGLRenderer
// and kept in memory: nothing is stored or downloaded.
import {
  AmbientLight,
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
  ACESFilmicToneMapping,
  SRGBColorSpace,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import { PART_IDS } from "@/lib/wingworks/parts/catalog";
import type { PartId } from "@/lib/wingworks/parts/types";
import { materialFor } from "./materials";
import { partPieces } from "./partShapes";

const parts = new Map<PartId, string>();
/**
 * Parts whose own picture failed to render: not tried again. (A studio that
 * could not be made marks nothing: that may pass.)
 */
const failed = new Set<PartId>();
const planes = new WeakMap<PlaneDesign, string>();
const listeners = new Set<() => void>();
let version = 0;

function changed(): void {
  version += 1;
  listeners.forEach((fn) => fn());
}

/** Goes up each time new pictures are ready (for useSyncExternalStore). */
export function thumbsVersion(): number {
  return version;
}

/** The part's picture, if made yet. */
export function partThumb(id: PartId): string | null {
  return parts.get(id) ?? null;
}

/** The plane's picture, if made yet. */
export function planeThumb(d: PlaneDesign): string | null {
  return planes.get(d) ?? null;
}

/** Called whenever new pictures are ready. */
export function onThumbs(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function partGroup(id: PartId, mirrored = false): Group {
  const g = new Group();
  for (const p of partPieces(id)) {
    if (p.blur) continue;
    const m = new Mesh(p.geometry, materialFor(p.paint, "normal"));
    g.add(m);
  }
  if (mirrored) g.scale.z = -1;
  return g;
}

function planeGroup(d: PlaneDesign): Group {
  const root = new Group();
  for (const r of layout(d.parts)) {
    const holder = new Group();
    holder.position.set(r.pos.x, r.pos.y, r.pos.z);
    holder.quaternion.set(r.rot.x, r.rot.y, r.rot.z, r.rot.w);
    holder.add(partGroup(r.placed.part, r.mirrored));
    root.add(holder);
  }
  return root;
}

interface Studio {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  dispose(): void;
}

function studio(size: number): Studio | null {
  if (typeof document === "undefined") return null;
  let renderer: WebGLRenderer;
  try {
    const canvas = document.createElement("canvas");
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
  } catch {
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.35;
  scene.add(new HemisphereLight("#dbe8f5", "#8d8170", 0.6));
  scene.add(new AmbientLight("#ffffff", 0.05));
  const key = new DirectionalLight("#fff1d6", 2.2);
  key.position.set(2, 6, 5);
  scene.add(key);
  const rim = new DirectionalLight("#d9ebff", 0.8);
  rim.position.set(-5, 2, -4);
  scene.add(rim);
  const camera = new PerspectiveCamera(28, 1, 0.05, 200);
  return {
    renderer,
    scene,
    camera,
    dispose() {
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

const VIEW = new Vector3(0.62, 0.48, 0.62).normalize();

/** Up to ~3000 world-space points on `obj`'s surface, for framing. */
function pointsOf(obj: Group): Vector3[] {
  const out: Vector3[] = [];
  let total = 0;
  obj.traverse((o) => {
    if (o instanceof Mesh && o.visible) {
      total += o.geometry.getAttribute("position")?.count ?? 0;
    }
  });
  const stride = Math.max(1, Math.floor(total / 3000));
  obj.traverse((o) => {
    if (!(o instanceof Mesh) || !o.visible) return;
    const pos = o.geometry.getAttribute("position");
    if (!pos) return;
    for (let i = 0; i < pos.count; i += stride) {
      out.push(
        new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(
          o.matrixWorld
        )
      );
    }
  });
  return out;
}

/** Frames `obj` from `view` so its real outline fills the picture. */
function shoot(s: Studio, obj: Group, view = VIEW): string {
  s.scene.add(obj);
  obj.updateMatrixWorld(true);
  const box = new Box3().setFromObject(obj);
  const centre = box.getBoundingSphere(new Sphere()).center;
  const radius = box.getBoundingSphere(new Sphere()).radius;
  const points = pointsOf(obj);
  let dist = radius / Math.sin((s.camera.fov * Math.PI) / 360);
  const p = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  for (let pass = 0; pass < 4; pass++) {
    s.camera.position.copy(centre).addScaledVector(view, dist);
    s.camera.lookAt(centre);
    s.camera.updateMatrixWorld();
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const q of points) {
      p.copy(q).project(s.camera);
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    if (!Number.isFinite(x0)) break;
    // Slide the aim so the outline sits in the middle, then pull in.
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    right.setFromMatrixColumn(s.camera.matrixWorld, 0);
    up.setFromMatrixColumn(s.camera.matrixWorld, 1);
    centre
      .addScaledVector(right, ((x0 + x1) / 2) * dist * tan)
      .addScaledVector(up, ((y0 + y1) / 2) * dist * tan);
    const extent = Math.max(x1 - x0, y1 - y0) / 2;
    dist *= Math.max(0.2, extent / 0.84);
  }
  s.camera.position.copy(centre).addScaledVector(view, dist);
  s.camera.lookAt(centre);
  s.renderer.render(s.scene, s.camera);
  const url = s.renderer.domElement.toDataURL("image/png");
  s.scene.remove(obj);
  return url;
}

const FROM_ABOVE = new Vector3(-0.45, 0.85, 0.28).normalize();
const FROM_SIDE = new Vector3(0.5, 0.3, 0.81).normalize();
const PROP_FRONT = new Vector3(0.9, 0.25, 0.36).normalize();
const WHEELS = new Vector3(0.75, 0.25, 0.6).normalize();

/**
 * Views that show each part best (a wing from above, a fin from the side,
 * the biplane from ahead so both panels and their struts show). The shot
 * frames each picture by its real outline, so long, tall and wide parts
 * all fill their tile.
 */
const PART_VIEW: Partial<Record<PartId, Vector3>> = {
  "wing-small": FROM_ABOVE,
  "wing-big": FROM_ABOVE,
  "wing-delta": FROM_ABOVE,
  "wing-biplane": new Vector3(0.55, 0.3, 0.78).normalize(),
  tailplane: FROM_ABOVE,
  "tail-fin": FROM_SIDE,
  "fin-big": FROM_SIDE,
  propeller: PROP_FRONT,
  "twin-prop": new Vector3(0.8, 0.3, 0.52).normalize(),
  jet: new Vector3(0.78, 0.3, 0.55).normalize(),
  "wheels-small": WHEELS,
  "wheels-big": WHEELS,
  skid: new Vector3(0.35, 0.3, 0.89).normalize(),
};

/**
 * Renders the pictures of these parts, the ones not made yet (a part's
 * picture is made once per page). Only the open tray group asks, so the
 * rest of the catalogue costs nothing until it is looked at.
 */
export function requestPartThumbs(ids: readonly PartId[]): void {
  const todo = ids.filter((id) => !parts.has(id) && !failed.has(id));
  if (todo.length === 0) return;
  // No studio (WebGL refused, maybe only for now): nothing is marked, so a
  // later request (the next tab tap) tries again.
  const s = studio(192);
  if (!s) return;
  for (const id of todo) {
    try {
      parts.set(id, shoot(s, partGroup(id), PART_VIEW[id]));
    } catch {
      // A picture that fails leaves the tile's caption.
      failed.add(id);
    }
  }
  s.dispose();
  changed();
}

/** Renders every part's picture (once per page; safe to call often). */
export function makePartThumbs(): Promise<void> {
  requestPartThumbs(PART_IDS);
  return Promise.resolve();
}

/** Renders pictures of these planes (once per design object). */
export function makePlaneThumbs(designs: readonly PlaneDesign[]): void {
  const todo = designs.filter((d) => !planes.has(d));
  if (todo.length === 0) return;
  const s = studio(320);
  if (!s) return;
  for (const d of todo) {
    try {
      planes.set(
        d,
        shoot(s, planeGroup(d), new Vector3(0.55, 0.5, 0.67).normalize())
      );
    } catch {
      // No picture: the card shows its name.
    }
  }
  s.dispose();
  changed();
}
