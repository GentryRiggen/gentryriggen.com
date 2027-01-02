import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  GreaterDepth,
  Group,
  Mesh,
  MeshBasicMaterial,
  MultiplyBlending,
  NotEqualStencilFunc,
  PlaneGeometry,
  ReplaceStencilOp,
  type BufferGeometry,
  type Material,
} from "three";
import { tallOf, reachOf } from "@/lib/tattletale/inside/solid";
import { SIZE, type Indoor } from "@/lib/tattletale/inside/sizes";
import type { Pose, Thing } from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/types";
import { MODELS } from "../../models/things";
import type { Look } from "./look";
import { MINE } from "./over";

/** The things in the room, and you among them: each a mesh that stands. */

const shapes = new Map<KindId, BufferGeometry>();
export function shapeOf(kind: KindId): BufferGeometry {
  let g = shapes.get(kind);
  if (!g) {
    g = MODELS[kind]().craft.done();
    shapes.set(kind, g);
  }
  return g;
}
export const sizeOf = (kind: KindId): number => SIZE[kind as Indoor] ?? 0.7;

/** Soft and dark, for under everything. */
function blotTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 64, 64);
  const r = g.createRadialGradient(32, 32, 6, 32, 32, 32);
  r.addColorStop(0, "rgba(58,40,34,1)");
  r.addColorStop(0.45, "rgba(96,76,66,.72)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = "srgb";
  return t;
}

const away = (m: Material | Material[]): void => {
  for (const one of Array.isArray(m) ? m : [m]) one.dispose();
};

export class Standing {
  readonly root = new Group();
  readonly mesh: Mesh<BufferGeometry, Material | Material[]>;
  readonly blot: Mesh;
  kind: KindId;
  private stood = "";
  private isMade = false;

  constructor(
    private readonly look: Look,
    kind: KindId,
    blot: Material,
    flat: PlaneGeometry
  ) {
    this.kind = kind;
    this.mesh = new Mesh<BufferGeometry, Material | Material[]>();
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.blot = new Mesh(flat, blot);
    this.blot.rotation.x = -Math.PI / 2;
    this.blot.position.y = 0.0015;
    this.blot.renderOrder = 1;
    this.root.add(this.mesh, this.blot);
    this.shape();
  }

  private shape(): void {
    const { mesh, look, kind } = this;
    const own = look.thing?.(kind);
    if (own) {
      away(mesh.material);
      mesh.geometry = own.geometry;
      mesh.material = own.material;
      mesh.scale.copy(own.scale);
    } else {
      // The same stuff, whatever it is now.
      if (!this.isMade) mesh.material = look.stuff();
      mesh.geometry = shapeOf(kind);
      mesh.scale.setScalar(sizeOf(kind));
    }
    this.isMade = true;
    const { hx, hz } = reachOf(this.kind);
    const low = Math.min(hx, hz);
    this.blot.scale.set((hx + low * 0.35) * 2.1, (hz + low * 0.35) * 2.1, 1);
  }

  be(kind: KindId): void {
    if (kind === this.kind) return;
    this.kind = kind;
    this.stood = "";
    this.shape();
  }

  /** Put there: true if that is somewhere new. */
  put(at: Pose): boolean {
    this.root.position.set(at.x, at.y, at.z);
    this.root.rotation.y = at.turn;
    return this.light(at);
  }

  light(at: Pose): boolean {
    const now = `${at.x.toFixed(3)} ${at.y} ${at.z.toFixed(3)} ${at.turn.toFixed(3)}`;
    if (now === this.stood) return false;
    this.stood = now;
    this.look.stand?.(this.mesh.material, at, tallOf(this.kind));
    return true;
  }

  dispose(): void {
    away(this.mesh.material);
  }
}

export class Things {
  readonly group = new Group();
  readonly all = new Map<number, Standing>();
  private readonly blot = new MeshBasicMaterial({
    map: blotTexture(),
    blending: MultiplyBlending,
    premultipliedAlpha: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });
  private readonly flat = new PlaneGeometry(1, 1);

  constructor(private readonly look: Look) {}

  /** As it is now; `mine` is moved by whoever holds it. True if it changed. */
  sync(things: readonly Thing[], mine: number | null): boolean {
    let isNew = false;
    const gone = new Set(this.all.keys());
    for (const t of things) {
      gone.delete(t.key);
      let s = this.all.get(t.key);
      if (!s) {
        s = new Standing(this.look, t.kind, this.blot, this.flat);
        this.all.set(t.key, s);
        this.group.add(s.root);
        isNew = true;
      }
      if (t.key === mine) continue;
      s.be(t.kind);
      isNew = s.put(t.pose) || isNew;
    }
    for (const key of gone) {
      const s = this.all.get(key)!;
      this.group.remove(s.root);
      s.dispose();
      this.all.delete(key);
      isNew = true;
    }
    return isNew;
  }

  /** One that stands nowhere: for whoever isn't a thing. */
  spare(kind: KindId): Standing {
    return new Standing(this.look, kind, this.blot, this.flat);
  }
  /** The soft dark under somebody. */
  shade(wide: number): Mesh {
    const m = new Mesh(this.flat, this.blot);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.002;
    m.scale.set(wide, wide, 1);
    m.renderOrder = 1;
    return m;
  }

  dispose(): void {
    for (const s of this.all.values()) s.dispose();
    this.blot.map?.dispose();
    this.blot.dispose();
    this.flat.dispose();
  }
}

/**
 * You, where something is in front of you: a pale shape, so that you never
 * lose yourself behind the sofa. Only you see it, and never in a photo.
 */
export function ghostOf(of: Standing): Mesh<BufferGeometry, MeshBasicMaterial> {
  const m = new Mesh(
    of.mesh.geometry,
    new MeshBasicMaterial({
      color: new Color("#ffe2a6").multiplyScalar(0.34),
      depthFunc: GreaterDepth,
      depthWrite: false,
      blending: AdditiveBlending,
      // Before you yourself, or you would be behind your own front.
      transparent: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -30,
      toneMapped: false,
      // Once for each dot, however many sides of it are behind each other.
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: NotEqualStencilFunc,
      stencilZPass: ReplaceStencilOp,
    })
  );
  m.scale.copy(of.mesh.scale);
  m.renderOrder = 9;
  m.layers.set(MINE);
  of.mesh.renderOrder = 10;
  return m;
}

/**
 * Where you can be seen, marked and not drawn: for a picture that has you in
 * it already, so that the pale shape keeps off your own front.
 */
export function plainSightOf(ghost: Mesh): Mesh {
  const m = new Mesh(
    ghost.geometry,
    new MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -30,
      stencilWrite: true,
      stencilRef: 1,
      stencilZPass: ReplaceStencilOp,
    })
  );
  m.renderOrder = 8;
  m.layers.set(MINE);
  m.visible = false;
  ghost.add(m);
  return m;
}
