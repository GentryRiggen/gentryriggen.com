import {
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  NeutralToneMapping,
  OrthographicCamera,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
  type Object3D,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import type { TitanicModel } from "@/components/shipwreck/model/shipModel";
import { filamentOf } from "@/lib/shipwreck/bath/filaments";
import { PRINT_CM, printScale } from "@/lib/shipwreck/bath/tub";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { ShipStyle } from "@/lib/shipwreck/style";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { BathCat } from "../bathCat";
import { BathChest, BathDiver, BathShark, createCaptainHat } from "../bathToys";
import {
  createPrintUniforms,
  createWaterUniforms,
  setFilament,
  type PrintUniforms,
} from "../look";
import { buildPrinted } from "../printed";
import { createDuck, createIceCube, disposeProps } from "../props";

/**
 * The 2D bath's pictures (1.95), made the way the old consoles' were: the
 * real models photographed from the side, a turn at a time, then cut down to
 * chunky pixels with a dark line round them. So every ship, paint and
 * plastic has them, and nothing is drawn by hand.
 */
export interface Sprite {
  canvas: HTMLCanvasElement;
  /** The model's origin in it (px). */
  ox: number;
  oy: number;
  /** Its pixels (RGBA), for what a finger touches. */
  data: Uint8ClampedArray;
}

/** Turns drawn of her rolling over. */
export const ROLLS = 36;
/** Photographed this many times bigger, then cut down. */
const FINE = 3;
const EDGE = [22, 30, 52] as const;

/** Fewer of the fine pixels than this in a chunky one and it is empty: low,
 *  so a mast thinner than a pixel still stands. */
const LEAST = 2;

/** Cuts the fine picture (bottom row first, as WebGL has it) down to `w` by
 *  `h` chunky pixels, each the colour of what is in it. */
function cutDown(fine: Uint8Array, w: number, h: number): ImageData {
  const image = new ImageData(w, h);
  const d = image.data;
  const row = w * FINE * 4;
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      let n = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let fy = 0; fy < FINE; fy += 1)
        for (let fx = 0; fx < FINE; fx += 1) {
          const p = ((h - 1 - y) * FINE + fy) * row + (x * FINE + fx) * 4;
          const a = fine[p + 3];
          if (a < 60) continue;
          n += 1;
          // (Its colours come multiplied by how solid it is.)
          r += (fine[p] * 255) / a;
          g += (fine[p + 1] * 255) / a;
          b += (fine[p + 2] * 255) / a;
        }
      if (n < LEAST) continue;
      const p = (y * w + x) * 4;
      d[p] = r / n;
      d[p + 1] = g / n;
      d[p + 2] = b / n;
      d[p + 3] = 255;
    }
  return image;
}

/** Fewer, stronger colours, and an ink line round the outside. */
function crisp(image: ImageData, isGhostly: boolean): void {
  const { data: d, width: w, height: h } = image;
  const solid = new Uint8Array(w * h);
  const step = 255 / 14;
  for (let i = 0; i < w * h; i += 1) {
    const p = i * 4;
    if (d[p + 3] === 0) {
      continue;
    }
    solid[i] = 1;
    const g = 0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2];
    for (let c = 0; c < 3; c += 1)
      d[p + c] = Math.round((g + (d[p + c] - g) * 1.22) / step) * step;
    d[p + 3] = isGhostly ? 205 : 255;
  }
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (solid[i]) continue;
      if (
        (x > 0 && solid[i - 1]) ||
        (x < w - 1 && solid[i + 1]) ||
        (y > 0 && solid[i - w]) ||
        (y < h - 1 && solid[i + w])
      ) {
        const p = i * 4;
        d[p] = EDGE[0];
        d[p + 1] = EDGE[1];
        d[p + 2] = EDGE[2];
        d[p + 3] = 255;
      }
    }
}

interface Frame {
  /** What it shows, about the object's origin (its own units). */
  left: number;
  right: number;
  bottom: number;
  top: number;
}

export type ToyId =
  "duck" | "hat" | "ice" | "shark" | "chest" | "diver" | "cat";

/** The photo studio: one small WebGL canvas nobody sees. */
export class Studio {
  private readonly gl: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  private readonly stand = new Group();
  private readonly env: Texture;
  private readonly water = createWaterUniforms();
  /** The browser took its context away: throw it out and make another. */
  isLost = false;

  constructor() {
    this.gl = new WebGLRenderer({
      antialias: false,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    this.gl.toneMapping = NeutralToneMapping;
    this.gl.setPixelRatio(1);
    this.gl.setClearColor(0, 0);
    this.gl.domElement.addEventListener("webglcontextlost", () => {
      this.isLost = true;
    });
    const pmrem = new PMREMGenerator(this.gl);
    const room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.5;
    const sun = new DirectionalLight(0xfff1dc, 2.4);
    sun.position.set(-30, 80, 70);
    this.scene.add(
      sun,
      new HemisphereLight(0xffffff, 0x9fc9cc, 0.9),
      this.stand
    );
    // Never under this water: the 2D bath lays its own over them.
    this.water.uLevel.value = -1e6;
  }

  /** One picture of `object`, `scale` px to its unit. */
  shoot(object: Object3D, f: Frame, scale: number, isGhostly = false): Sprite {
    // A clear pixel all round, for the edge.
    const ox = Math.ceil(-f.left * scale) + 2;
    const oy = Math.ceil(f.top * scale) + 2;
    const w = Math.max(4, ox + Math.ceil(f.right * scale) + 2);
    const h = Math.max(4, oy + Math.ceil(-f.bottom * scale) + 2);
    const { gl, camera, scene, stand } = this;
    stand.clear();
    stand.add(object);
    gl.setSize(w * FINE, h * FINE, false);
    Object.assign(camera, {
      left: -ox / scale,
      right: (w - ox) / scale,
      top: oy / scale,
      bottom: (oy - h) / scale,
    });
    camera.position.set(0, 0, 2000);
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
    stand.clear();
    const fine = new Uint8Array(w * h * FINE * FINE * 4);
    const raw = gl.getContext();
    raw.readPixels(0, 0, w * FINE, h * FINE, raw.RGBA, raw.UNSIGNED_BYTE, fine);
    const image = cutDown(fine, w, h);
    crisp(image, isGhostly);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.putImageData(image, 0, 0);
    return { canvas, ox, oy, data: image.data };
  }

  /** The bath's other toys, a few pictures each, `px` to the cm. */
  toys(px: number): Record<ToyId, Sprite[]> {
    const { water } = this;
    const shot = (
      o: Object3D,
      [left, right, bottom, top]: [number, number, number, number],
      scale = px,
      isGhostly = false
    ) => {
      o.position.set(0, 0, 0);
      return this.shoot(o, { left, right, bottom, top }, scale, isGhostly);
    };
    const duck = createDuck(water);
    const hat = createCaptainHat(water);
    const ice = createIceCube(water);
    const shark = new BathShark(water);
    const chest = new BathChest(water);
    const diver = new BathDiver(water);
    const cat = new BathCat();
    const out: Record<ToyId, Sprite[]> = {
      duck: [shot(duck, [-8.5, 8, -3, 9.5])],
      hat: [],
      ice: [shot(ice, [-3.2, 3.2, -3, 3], px, true)],
      shark: [],
      chest: [],
      diver: [],
      cat: [],
    };
    duck.add(hat);
    out.hat.push(shot(duck, [-8.5, 8, -3, 14]));
    const far = new Vector3(0, 0, 0);
    for (let i = 0; i < 6; i += 1) {
      // Its tail swings across: seen from the side it grows and shrinks.
      shark.step(0.001, (i / 6) * ((Math.PI * 2) / 6), 0, false, far);
      shark.root.rotation.set(0, 0.32, 0);
      out.shark.push(shot(shark.root, [-9.5, 7.5, -4, 5.5]));
    }
    for (let i = 0; i < 5; i += 1) {
      chest.root.rotation.set(0.16, 0.22, 0);
      out.chest.push(shot(chest.root, [-5, 5, -1.5, 9.5]));
      if (i === 0) chest.open = 9;
      for (let k = 0; k < 2; k += 1) chest.step(0.06);
    }
    for (let i = 0; i < 4; i += 1) {
      diver.wave = i === 0 ? 0 : 9;
      for (let k = 0; k < 40; k += 1)
        diver.step(0.05, 1 + (i / 3) * ((Math.PI * 2) / 11));
      diver.root.rotation.set(0, 0, 0);
      out.diver.push(shot(diver.root, [-3.4, 5.4, -0.3, 11.5]));
    }
    // The cat: seven of her tail, then a fright, then stroked.
    const catFrame: [number, number, number, number] = [-8.5, 11.5, -9.5, 25];
    const look = new Vector3(14, 6, 40);
    const catPx = px * 0.56;
    for (let k = 0; k < 40; k += 1) cat.step(0.05, look);
    const idle = () => {
      cat.root.rotation.set(0, 0, 0);
      out.cat.push(shot(cat.root, catFrame, catPx));
    };
    for (let i = 0; i < 7; i += 1) {
      for (let k = 0; k < 10; k += 1) cat.step((Math.PI * 2) / 1.9 / 70, look);
      idle();
    }
    cat.startle();
    for (let k = 0; k < 6; k += 1) cat.step(0.05, look);
    idle();
    for (let k = 0; k < 20; k += 1) cat.step(0.05, look);
    cat.stroke();
    for (let k = 0; k < 12; k += 1) cat.step(0.05, look);
    idle();
    for (const o of [duck, ice, shark.root, chest.root, diver.root, cat.root])
      disposeProps(o);
    cat.dispose();
    return out;
  }

  shipPrint(spec: ShipSpec, filament: string): PrintUniforms {
    const top = Math.max(spec.depth, ...spec.superstructure.map((b) => b.topZ));
    const print = createPrintUniforms(spec.loa, top * 1.25);
    setFilament(print, filamentOf(filament));
    return print;
  }

  build(
    spec: ShipSpec,
    breakX: number | null,
    print: PrintUniforms,
    livery?: string,
    style?: ShipStyle
  ): TitanicModel {
    return buildPrinted(spec, breakX, livery, style, print, this.water);
  }

  /** 0 for the glow in the dark, else 1. */
  setDay(day: number): void {
    this.water.uDay.value = day;
    this.scene.environmentIntensity = day > 0.5 ? 0.5 : 0.16;
  }

  dispose(): void {
    this.env.dispose();
    this.gl.dispose();
    this.gl.forceContextLoss();
  }
}

const REST: Omit<BodyPose, "roll"> = {
  part: "whole",
  x: 0,
  y: 0,
  z: 0,
  pitch: 0,
  yaw: 0,
};

/** Her pictures: each part at each turn, taken the first time it is needed. */
export class ShipSprites {
  /** Half her length, her height over her keel and her reach round it when
   *  she rolls, spars and all (cm). */
  readonly half: number;
  readonly tall: number;
  /** Pixels to the cm. */
  private px = 0;
  private readonly frame: Frame;
  private readonly print: PrintUniforms;
  private readonly whole: TitanicModel;
  private split: TitanicModel | null = null;
  private readonly shots = new Map<string, Sprite>();

  constructor(
    private readonly studio: Studio,
    readonly spec: ShipSpec,
    filament: string,
    private readonly livery?: string,
    private readonly style?: ShipStyle
  ) {
    this.print = studio.shipPrint(spec, filament);
    this.whole = studio.build(spec, null, this.print, livery, style);
    const box = new Box3().setFromObject(this.whole.handles.root);
    const reach = Math.hypot(
      Math.max(box.max.y, -box.min.y),
      Math.max(box.max.z, -box.min.z)
    );
    const k = printScale(spec.loa);
    this.half = Math.max(PRINT_CM / 2, box.max.x * k, -box.min.x * k);
    this.tall = box.max.y * k;
    this.frame = {
      left: box.min.x,
      right: box.max.x,
      bottom: -reach,
      top: reach,
    };
  }

  /** How big she is drawn. */
  setScale(px: number): void {
    if (px === this.px) return;
    this.px = px;
    this.shots.clear();
  }

  setFilament(id: string): void {
    setFilament(this.print, filamentOf(id));
    this.shots.clear();
  }

  /** Her two halves, once it is known where she snaps. */
  breakAt(x: number): void {
    if (this.split?.handles.breakX === x) return;
    this.split?.dispose();
    this.split = this.studio.build(
      this.spec,
      x,
      this.print,
      this.livery,
      this.style
    );
    for (const key of [...this.shots.keys()])
      if (!key.startsWith("whole")) this.shots.delete(key);
  }

  show(part: BodyPose["part"], turn: number): Sprite {
    const key = `${part}:${turn}`;
    const had = this.shots.get(key);
    if (had) return had;
    const model = part === "whole" || !this.split ? this.whole : this.split;
    const { root, whole, bow, stern } = model.handles;
    const pose: BodyPose = {
      ...REST,
      roll: (turn / ROLLS) * Math.PI * 2,
    };
    if (model === this.whole) applyBodyPose(whole, pose);
    else {
      applyBodyPose(bow, pose);
      applyBodyPose(stern, pose);
      bow.visible = part === "bow";
      stern.visible = part === "stern";
    }
    const shot = this.studio.shoot(
      root,
      this.frame,
      this.px * printScale(this.spec.loa)
    );
    this.shots.set(key, shot);
    return shot;
  }

  dispose(): void {
    this.whole.dispose();
    this.split?.dispose();
    this.shots.clear();
  }
}
