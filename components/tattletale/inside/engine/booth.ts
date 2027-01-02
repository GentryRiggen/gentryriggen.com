import {
  Color,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  Vector3,
  WebGLRenderTarget,
  type Material,
  type Object3D,
  type WebGLRenderer,
} from "three";
import { fitOf, type Fit } from "@/lib/tattletale/inside/belong";
import {
  markOf,
  paintOf,
  standsOut,
  labOf,
  YOU,
  type Shot,
} from "@/lib/tattletale/inside/mark";
import { spiesFor } from "@/lib/tattletale/inside/photo";
import { middleOf, offGaze } from "@/lib/tattletale/inside/sight";
import { reachOf, tallOf } from "@/lib/tattletale/inside/solid";
import type { Gaze, Mark, Spy, Thing } from "@/lib/tattletale/inside/types";
import { aim, fovFor } from "./dark";
import { SEE_THROUGH, shoot, type Shown } from "./look";
import { asScreen } from "./portraits";
import type { Stage } from "./Stage";

/**
 * Gran's camera. It looks at you from where a seeker really stands, small and
 * off the screen, and reads the dots; then it takes the one to keep.
 */

const SMALL = 176;
const WIDE = 1200;
const TALL = 900;
/** The big one again, small, to draw round you in it. */
const TRACE = 4;
const KEPT = 520;

/** A picture with you in it, and where you are in that. */
export interface Exposure {
  /** To look at, and a small one to keep. */
  picture: string;
  small: string;
  /** Round you in it: dots of a picture `trace.w` wide. */
  trace: { w: number; h: number; edge: number[]; hard: number[] };
  /** Where you are in it, 0 to 1. */
  box: { x: number; y: number; w: number; h: number } | null;
}

export interface Photo extends Exposure {
  mark: Mark;
  fit: Fit;
  /** Your colour, and the colour round you. */
  paint: readonly [string, string];
  /** What looking cost, in milliseconds. */
  took: number;
}

const flats = new Map<number, MeshBasicMaterial>();
/** One plain colour that is a number. */
function flat(id: number): MeshBasicMaterial {
  let m = flats.get(id);
  if (!m) {
    m = new MeshBasicMaterial({
      color: new Color().setRGB(id / 255, 0, 0),
      toneMapped: false,
      fog: false,
    });
    flats.set(id, m);
  }
  return m;
}

const clear = new Color();

export class Booth {
  private readonly look = asScreen(
    new WebGLRenderTarget(SMALL, SMALL, { samples: 4 })
  );
  private readonly tell = new WebGLRenderTarget(SMALL, SMALL);
  private readonly camera = new PerspectiveCamera(30, 1, 0.05, 30);
  /** How far off whoever it is about. */
  private far = 2;

  constructor(private readonly stage: Stage) {}

  private get gl(): WebGLRenderer {
    return this.stage.gl;
  }

  private dots(
    target: WebGLRenderTarget,
    camera: PerspectiveCamera,
    as: Shown["as"] | "numbers"
  ): Uint8Array {
    const { gl } = this;
    const { scene, look } = this.stage;
    if (as === "numbers") {
      gl.setRenderTarget(target);
      gl.clear();
      gl.render(scene, camera);
    } else shoot(look, gl, scene, camera, target, { as, focus: this.far });
    gl.setRenderTarget(target);
    const { width: w, height: h } = target;
    const out = new Uint8Array(w * h * 4);
    gl.readRenderTargetPixels(target, 0, 0, w, h, out);
    return out;
  }

  /** Everything in one plain colour each, for as long as that takes. */
  private asNumbers<T>(isOnlyYou: boolean, draw: () => T): T {
    const { stage } = this;
    const was: [Mesh, Material | Material[]][] = [];
    const away: Object3D[] = [];
    const hide = (o: Object3D) => {
      if (!o.visible) return;
      o.visible = false;
      away.push(o);
    };
    const paint = (m: Mesh, id: number) => {
      was.push([m, m.material]);
      m.material = flat(id);
    };
    let n = 0;
    for (const [key, s] of stage.things.all) {
      hide(s.blot);
      if (key === (this.it ?? stage.key)) paint(s.mesh, YOU);
      else if (isOnlyYou) hide(s.root);
      else {
        n += 1;
        paint(s.mesh, n);
      }
    }
    if (isOnlyYou) hide(stage.look.group);
    else
      stage.look.group.traverse((o) => {
        if (o.userData[SEE_THROUGH]) hide(o);
        else if (o instanceof Mesh) paint(o, 0);
        else if (o instanceof Points) hide(o);
      });
    const { shadowMap } = this.gl;
    const hasShadow = shadowMap.enabled;
    shadowMap.enabled = false;
    try {
      return draw();
    } finally {
      shadowMap.enabled = hasShadow;
      for (const [m, material] of was) m.material = material;
      for (const o of away) o.visible = true;
    }
  }

  private aimAt(spy: Spy, at: Vector3, wide: number): number {
    const { camera } = this;
    camera.position.set(spy.x, spy.y, spy.z);
    const far = camera.position.distanceTo(at);
    camera.fov = (2 * Math.atan(wide / 2 / far) * 180) / Math.PI;
    camera.aspect = 1;
    camera.updateProjectionMatrix();
    camera.lookAt(at);
    camera.updateMatrixWorld();
    return far;
  }

  /** What the photo says, and nothing kept: for the mark alone. */
  read(): { mark: Mark; fit: Fit; spy: Spy | null; took: number } {
    const began = performance.now();
    const { stage } = this;
    const things = stage.nowThings();
    const me = things.find((t) => t.key === stage.key)!;
    const spies = spiesFor(stage.room, things, stage.key).slice(0, 3);
    const mid = middleOf(me);
    const at = new Vector3(mid.x, mid.y, mid.z);
    const { hx, hz } = reachOf(me.kind);
    const size = Math.max(hx * 2, hz * 2, tallOf(me.kind));
    const wide = Math.max(1.1, size * 2.6);
    const shots: Shot[] = [];
    this.quietly(() => {
      for (const { spy } of spies) {
        const far = this.aimAt(spy, at, wide);
        this.far = far;
        const picture = this.dots(this.look, this.camera, "count");
        const whose = this.asNumbers(false, () =>
          this.dots(this.tell, this.camera, "numbers")
        );
        const alone = this.asNumbers(true, () =>
          this.dots(this.tell, this.camera, "numbers")
        );
        let whole = 0;
        for (let i = 0; i < alone.length; i += 4)
          if (alone[i] === YOU) whole += 1;
        shots.push({
          w: SMALL,
          h: SMALL,
          picture,
          whose,
          whole,
          wide: size / far,
        });
      }
    });
    const fit = fitOf(stage.room, things, me);
    const { mark, best } = markOf(shots, fit);
    return {
      mark,
      fit,
      spy: spies[best]?.spy ?? null,
      took: performance.now() - began,
    };
  }

  /** As a seeker would see it: every wall there, and no pale shape of you. */
  private quietly(draw: () => void): void {
    const { stage, gl } = this;
    const { ghost, figure } = stage;
    const wasThere = ghost.visible;
    const wasIn = figure.root.visible;
    ghost.visible = false;
    figure.root.visible = false;
    stage.hidePin();
    stage.look.open(new Set());
    const shadows = gl.shadowMap.needsUpdate;
    gl.getClearColor(clear);
    gl.setClearColor(0, 1);
    draw();
    gl.setRenderTarget(null);
    gl.setClearColor(clear, 1);
    gl.shadowMap.needsUpdate = shadows && gl.shadowMap.needsUpdate;
    ghost.visible = wasThere;
    figure.root.visible = wasIn;
    stage.stale();
  }

  take(): Photo {
    const { mark, fit, spy, took } = this.read();
    const { stage } = this;
    const things = stage.nowThings();
    const me = things.find((t) => t.key === stage.key)!;
    const mid = middleOf(me);
    const { camera } = this;
    const from = spy ?? stage.room.spies[0];
    camera.position.set(from.x, from.y, from.z);
    const far = Math.hypot(mid.x - from.x, mid.y - from.y, mid.z - from.z);
    // As wide as a room is, and you off to one side: you have to look.
    this.far = far;
    const wide = Math.max(1.5, Math.min(2.5, 1.1 + far * 0.4));
    const aside = (Math.sin(mid.x * 17 + mid.z * 29) > 0 ? 1 : -1) * 0.17;
    const turn = Math.atan2(mid.x - from.x, mid.z - from.z);
    const off = (aside * wide * (WIDE / TALL)) / far;
    camera.fov = (2 * Math.atan(wide / 2 / far) * 180) / Math.PI;
    camera.aspect = WIDE / TALL;
    camera.updateProjectionMatrix();
    camera.lookAt(
      from.x + Math.sin(turn + off) * far,
      mid.y + wide * 0.06,
      from.z + Math.cos(turn + off) * far
    );
    camera.updateMatrixWorld();
    const { shot, ...rest } = this.expose();
    return { ...rest, mark, fit, paint: paintOf(shot), took };
  }

  /** What they saw, those eyes: for the nearest that anybody came. */
  from(eye: Gaze): Exposure {
    const { camera } = this;
    camera.fov = fovFor(WIDE / TALL);
    camera.aspect = WIDE / TALL;
    // Turned to you a little, if they only saw you out of a corner.
    const { stage } = this;
    const me = stage.nowThings().find((t) => t.key === stage.key)!;
    const off = offGaze(eye, middleOf(me));
    this.far = off.gap;
    const over = (v: number, most: number) =>
      Math.sign(v) * Math.max(0, Math.abs(v) - most);
    aim(camera, {
      ...eye,
      turn: eye.turn + over(off.across, 0.28),
      tilt: eye.tilt + over(off.up, 0.16),
    });
    const { shot, ...rest } = this.expose();
    void shot;
    return rest;
  }

  /** That one, whoever it was, from the best place to see it. */
  of(thing: Thing): Exposure {
    const { stage } = this;
    const { seen } = stage.play;
    const mid = middleOf(thing);
    const spy =
      spiesFor(stage.room, seen.things, thing.key)[0]?.spy ??
      stage.room.spies[0];
    const gap = Math.hypot(mid.x - spy.x, mid.z - spy.z);
    this.far = gap;
    const { camera } = this;
    camera.fov = Math.min(56, (2 * Math.atan(0.85 / gap) * 180) / Math.PI);
    camera.aspect = WIDE / TALL;
    aim(camera, {
      x: spy.x,
      y: spy.y,
      z: spy.z,
      turn: Math.atan2(mid.x - spy.x, mid.z - spy.z),
      tilt: Math.atan2(mid.y - spy.y, gap),
    });
    this.it = thing.key;
    const { shot, ...rest } = this.expose();
    void shot;
    this.it = null;
    return rest;
  }
  /** Who is meant, if it isn't you. */
  private it: number | null = null;

  private expose(): Exposure & { shot: Shot } {
    const { camera } = this;
    const big = asScreen(new WebGLRenderTarget(WIDE, TALL, { samples: 4 }));
    const [w, h] = [WIDE / TRACE, TALL / TRACE];
    const little = asScreen(new WebGLRenderTarget(w, h, { samples: 4 }));
    const tell = new WebGLRenderTarget(w, h);
    let dots: Uint8Array = new Uint8Array();
    let picture: Uint8Array = new Uint8Array();
    let whose: Uint8Array = new Uint8Array();
    this.quietly(() => {
      dots = this.dots(big, camera, "photo");
      picture = this.dots(little, camera, "count");
      whose = this.asNumbers(false, () => this.dots(tell, camera, "numbers"));
    });
    big.dispose();
    little.dispose();
    tell.dispose();
    const shot: Shot = { w, h, picture, whose, whole: 1, wide: 1 };
    const stands = standsOut(shot, labOf(picture), YOU);
    const edge: number[] = [];
    let [x0, x1, y0, y1] = [w, -1, h, -1];
    for (let i = 0; i < w * h; i += 1) {
      if (whose[i * 4] !== YOU) continue;
      const x = i % w;
      const y = (i / w) | 0;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      const isIn = (a: number, b: number) =>
        a >= 0 && b >= 0 && a < w && b < h && whose[(b * w + a) * 4] === YOU;
      if (
        !isIn(x - 1, y) ||
        !isIn(x + 1, y) ||
        !isIn(x, y - 1) ||
        !isIn(x, y + 1)
      )
        edge.push(i);
    }
    const [whole, small] = develop(dots, WIDE, TALL);
    return {
      shot,
      picture: whole,
      small,
      trace: {
        w,
        h,
        edge,
        hard: stands ? stands.edge.slice(0, stands.edge.length * 0.5) : [],
      },
      box:
        x1 < 0
          ? null
          : {
              x: x0 / w,
              y: 1 - (y1 + 1) / h,
              w: (x1 + 1 - x0) / w,
              h: (y1 + 1 - y0) / h,
            },
    };
  }

  dispose(): void {
    this.look.dispose();
    this.tell.dispose();
  }
}

/** Dots to a print: a flash in the middle, dark corners, and a little warm. */
function develop(
  dots: Uint8Array,
  w: number,
  h: number
): [whole: string, small: string] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const image = g.createImageData(w, h);
  for (let y = 0; y < h; y += 1)
    image.data.set(
      dots.subarray((h - 1 - y) * w * 4, (h - y) * w * 4),
      y * w * 4
    );
  g.putImageData(image, 0, 0);
  const shade = g.createRadialGradient(
    w / 2,
    h / 2,
    h * 0.38,
    w / 2,
    h / 2,
    h * 0.86
  );
  shade.addColorStop(0, "rgba(255,226,180,.05)");
  shade.addColorStop(1, "rgba(24,10,20,.5)");
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  const s = document.createElement("canvas");
  s.width = KEPT;
  s.height = (KEPT * h) / w;
  s.getContext("2d")!.drawImage(c, 0, 0, s.width, s.height);
  return [c.toDataURL("image/jpeg", 0.88), s.toDataURL("image/jpeg", 0.78)];
}
