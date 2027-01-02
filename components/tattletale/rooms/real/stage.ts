import * as THREE from "three";
import { loadRoom, type RoomAssets } from "./assets";
import { LAMPS, MOON, Shadows } from "./lamps";
import { Post } from "./post";
import {
  cutFragment,
  dustFragment,
  dustVertex,
  emberFragment,
  flameFragment,
  flameVertex,
  fragment,
  glowFragment,
  steamFragment,
  SPARKS,
  vertex,
} from "./shaders";
import { Walk } from "./walk";

export type CameraName = "doorway" | "lamp" | "shelf" | "outside";

/** What comes away to look in from outside, as named in room.py. */
export type Part =
  | "room"
  | "ceiling"
  | "wall_n"
  | "wall_e"
  | "wall_s"
  | "wall_w"
  | "hall_n"
  | "hall_s"
  | "hall_w"
  | "outside";
const OPENED: Part[] = ["ceiling", "wall_s", "hall_s"];
const FILL: [number, number, number] = [0.17, 0.155, 0.165];

interface Look {
  color?: [number, number, number];
  map?: string;
  normal?: string;
  orm?: string;
  rough?: number;
  roughMul?: number;
  metal?: number;
  bump?: number;
  repeat?: [number, number];
  sheen?: boolean;
  cutout?: boolean;
  double?: boolean;
  /** Too rough to mirror anything: cheaper to draw. */
  matte?: boolean;
}

/** What each surface is made of. Names come from room.py. */
const LOOKS: Record<string, Look> = {
  atlas: {
    map: "atlas_color",
    normal: "atlas_normal",
    orm: "atlas_orm",
    roughMul: 0.9,
    double: true,
  },
  cutout: { map: "cutout_color", rough: 0.5, cutout: true, double: true },
  floor: {
    map: "floor_color",
    normal: "floor_normal",
    orm: "floor_orm",
    roughMul: 0.82,
    bump: 0.9,
  },
  walnut: {
    map: "walnut_color",
    orm: "walnut_orm",
    roughMul: 0.72,
  },
  paper: {
    map: "wallpaper_color",
    normal: "plaster_normal",
    rough: 0.66,
    repeat: [0.37, 0.37],
    bump: 1.1,
    matte: true,
  },
  paint: {
    color: [0.205, 0.225, 0.155],
    rough: 0.36,
    normal: "plaster_normal",
    repeat: [1.3, 1.3],
    bump: 0.7,
  },
  plaster: {
    color: [0.62, 0.56, 0.45],
    rough: 0.85,
    normal: "plaster_normal",
    bump: 1.2,
    matte: true,
  },
  brick: {
    map: "brick_color",
    normal: "brick_normal",
    rough: 0.9,
    bump: 1.3,
    matte: true,
  },
  rug: {
    map: "rug_color",
    normal: "carpet_normal",
    rough: 0.95,
    repeat: [4, 6],
    bump: 0.9,
    matte: true,
    sheen: true,
  },
  velvet: {
    color: [0.25, 0.035, 0.028],
    normal: "velvet_normal",
    rough: 0.86,
    bump: 0.7,
    matte: true,
    sheen: true,
    double: true,
  },
  linen: {
    color: [0.72, 0.62, 0.46],
    normal: "linen_normal",
    rough: 0.9,
    double: true,
  },
  books: {
    map: "books_color",
    normal: "linen_normal",
    rough: 0.55,
    repeat: [9, 3],
    bump: 0.5,
    double: true,
  },
  granny: {
    map: "granny_color",
    normal: "granny_normal",
    rough: 0.95,
    matte: true,
    bump: 1.2,
    sheen: true,
    double: true,
  },
  brass: { color: [0.78, 0.53, 0.23], metal: 1, rough: 0.27 },
  iron: { color: [0.03, 0.028, 0.026], metal: 0.5, rough: 0.42 },
  tile: { color: [0.016, 0.085, 0.062], rough: 0.07 },
  slate: { color: [0.045, 0.045, 0.048], rough: 0.24 },
  log: {
    color: [0.045, 0.027, 0.018],
    rough: 0.95,
    normal: "brick_normal",
    repeat: [3, 3],
    bump: 1.5,
  },
};

export interface Stats {
  draws: number;
  triangles: number;
  fps: number;
  ms: number;
  scale: number;
  textureMb: number;
  targetMb: number;
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.03, 24);
  readonly walk: Walk;
  readonly things = new Map<string, THREE.Object3D>();
  /** The room in pieces: each can be hidden with everything that hangs on it. */
  readonly parts = new Map<Part, THREE.Object3D[]>();
  private scene = new THREE.Scene();
  private casters = new THREE.Scene();
  private shadows = new Shadows();
  private post: Post;
  private assets!: RoomAssets;
  private shared: Record<string, THREE.IUniform> = {};
  private raf = 0;
  private last = 0;
  private time = 0;
  private scale = 1;
  private slow = 0;
  /** Lets go of the soft far blur before it lets go of sharpness. */
  private isPlain = false;
  private frames: number[] = [];
  private gone = false;
  private focus = 3;
  /** Held still for pictures: no flicker, no grain change. */
  frozen = false;
  stats: Stats = {
    draws: 0,
    triangles: 0,
    fps: 0,
    ms: 0,
    scale: 1,
    textureMb: 0,
    targetMb: 0,
  };

  constructor(
    private canvas: HTMLCanvasElement,
    private still: boolean
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.info.autoReset = false;
    this.renderer.setClearColor(0x000000, 1);
    this.walk = new Walk(this.camera, canvas);
    const glow = (i: number, k: number) => ({
      at: new THREE.Vector3(...LAMPS[i].at),
      color: new THREE.Color().setRGB(...LAMPS[i].color).multiplyScalar(k),
    });
    this.post = new Post(
      this.renderer,
      [
        glow(0, 0.0026),
        glow(1, 0.0016),
        glow(5, 0.0009),
        glow(6, 0.0009),
        glow(3, 0.0016),
      ],
      MOON
    );
    this.post.exposure = 3.6;
  }

  async load(onProgress: (share: number) => void) {
    const a = (this.assets = await loadRoom(this.renderer, onProgress));
    if (this.gone) return;
    const h = a.env.height;
    const mip = Math.log2(h) - 2;
    const v = (x: number[]) =>
      new THREE.Vector3(...(x as [number, number, number]));
    this.shared = {
      uCubeUv: {
        value: new THREE.Vector3(1 / (3 * Math.max(2 ** mip, 112)), 1 / h, mip),
      },
      uEnv: { value: a.env.texture },
      uEnvAt: { value: v(a.info.env.at) },
      uBoxLo: { value: v(a.info.env.lo) },
      uBoxHi: { value: v(a.info.env.hi) },
      uEnvSh: { value: [a.envSh[0], a.envSh[0], a.envSh[0], a.envSh[0]] },
      uRange: { value: new THREE.Vector2(a.info.range, a.info.fire) },
      uLight: { value: a.light },
      uAirR: { value: a.air[0] },
      uAirG: { value: a.air[1] },
      uAirB: { value: a.air[2] },
      uAirF: { value: a.air[3] },
      uAirL: { value: a.air[4] },
      uAirLo: { value: v(a.info.grid.lo) },
      uAirHi: { value: v(a.info.grid.hi) },
      uAirN: { value: v(a.info.grid.n) },
      uFlicker: { value: 1 },
      uFireTint: { value: new THREE.Color().setRGB(2.06, 0.74, 0.185) },
      uShadowM: { value: this.shadows.matrices },
      uShadowAt: { value: this.shadows.at },
      uShadowPower: { value: this.shadows.power },
      uShadow: { value: this.shadows.target.depthTexture },
      uStill: { value: this.shadows.still.depthTexture },
      uGain: { value: 1 },
      uSparks: {
        value: [...Array(SPARKS).keys()].map((i) => {
          // Fewer lights than there are, each as bright as the ones it stands for.
          const all = a.info.sparks;
          const p = all[Math.floor((i * all.length) / SPARKS)];
          const w = (0.34 / (4 * Math.PI)) * Math.max(1, all.length / SPARKS);
          return p
            ? new THREE.Vector4(...p, w * 0.8)
            : new THREE.Vector4(0, 0, 0, 0);
        }),
      },
      uFill: { value: new THREE.Color(0, 0, 0) },
      uPx: { value: 1000 },
      uTime: { value: 0 },
    };
    const cache = new Map<string, THREE.Material>();
    const dress = (o: THREE.Object3D, lit: "MAP" | "VERTEX" | "AIR") => {
      o.traverse((c) => {
        const m = c as THREE.Mesh;
        if (!m.isMesh) return;
        const name = (m.material as THREE.Material).name
          .replace(/^[xv][ _]/, "")
          .replace(/\.\d+$/, "");
        const key = `${name}:${lit}`;
        let mat = cache.get(key);
        if (!mat) {
          mat = this.material(name, lit);
          cache.set(key, mat);
        }
        m.material = mat;
        if (name === "night") this.garden.push(m);
      });
    };
    for (const o of [...a.room.children]) {
      const [kind, part] = o.name.split("__") as [string, Part];
      dress(o, kind === "map" ? "MAP" : "VERTEX");
      this.scene.add(o);
      this.parts.set(part, [...(this.parts.get(part) ?? []), o]);
    }
    for (const o of [...a.things.children]) {
      const name = (o.userData.thing as string) ?? o.name;
      dress(o, "AIR");
      this.things.set(name, o);
      this.scene.add(o);
    }
    this.fire();
    this.dust();
    this.scene.traverse((o) => {
      o.updateMatrixWorld();
      o.matrixAutoUpdate = false;
    });
    this.keepDark();
    this.resize();
    this.look("doorway");
    this.stats.textureMb = a.bytes / 1e6;
  }

  private material(
    name: string,
    lit: "MAP" | "VERTEX" | "AIR"
  ): THREE.Material {
    const { tex } = this.assets;
    const s = this.shared;
    if (
      name === "shade" ||
      name === "globe" ||
      name === "night" ||
      name === "fairy"
    ) {
      const defines: Record<string, string> = {};
      const tint: Record<string, [number, number, number]> = {
        shade: [1, 0.5, 0.2],
        globe: [1, 0.78, 0.56],
        night: [0.5, 0.72, 1],
        fairy: [1, 0.55, 0.2],
      };
      const map =
        name === "globe"
          ? tex.atlas_color
          : name === "night"
            ? tex.garden_color
            : null;
      if (map) defines.HAS_MAP = "";
      if (name === "shade") defines.SHADE = "";
      return new THREE.ShaderMaterial({
        name,
        defines,
        vertexShader: vertex,
        fragmentShader: glowFragment,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: map },
          uColor: {
            value: new THREE.Color().setRGB(...tint[name]),
          },
          uPower: {
            value: { shade: 1.25, globe: 2.4, night: 0.52, fairy: 9 }[name],
          },
          uBulbs: {
            value: [
              new THREE.Vector4(5.5, 1.41, 4.6, 0.2),
              new THREE.Vector4(2.45, 1.965, 0.5, 0.07),
              new THREE.Vector4(3.75, 1.965, 0.5, 0.07),
            ],
          },
        },
      });
    }
    if (name === "cut")
      return new THREE.ShaderMaterial({
        name,
        vertexShader: vertex,
        fragmentShader: cutFragment,
      });
    if (name === "pane")
      return new THREE.ShaderMaterial({
        name,
        vertexShader: vertex,
        fragmentShader: glowFragment,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color().setRGB(0.09, 0.17, 0.36) },
          uPower: { value: 0.5 },
        },
      });
    if (name === "ember")
      return new THREE.ShaderMaterial({
        name,
        vertexShader: vertex,
        fragmentShader: emberFragment,
        uniforms: { uTime: s.uTime, uFlicker: s.uFlicker },
      });
    const k = LOOKS[name] ?? {};
    const defines: Record<string, string> = { [`LIT_${lit}`]: "" };
    if (k.map) defines.HAS_MAP = "";
    if (k.normal) defines.HAS_NORMAL = "";
    if (k.orm) defines.HAS_ORM = "";
    if (k.sheen) defines.SHEEN = "";
    if (k.matte) defines.MATTE = "";
    if (k.cutout) defines.CUTOUT = "";
    return new THREE.ShaderMaterial({
      name,
      defines,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: k.double ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: {
        ...s,
        uColor: { value: new THREE.Color().setRGB(...(k.color ?? [1, 1, 1])) },
        uMap: { value: k.map ? tex[k.map] : null },
        uNormal: { value: k.normal ? tex[k.normal] : null },
        uOrm: { value: k.orm ? tex[k.orm] : null },
        uRough: { value: k.rough ?? 0.6 },
        uRoughMul: { value: k.roughMul ?? 1 },
        uMetal: { value: k.metal ?? 0 },
        uBump: { value: k.bump ?? 1 },
        uBumpRepeat: { value: new THREE.Vector2(...(k.repeat ?? [1, 1])) },
      },
    });
  }

  private garden: THREE.Object3D[] = [];

  private dust() {
    const n = 190;
    const at = new Float32Array(n * 3),
      seed = new Float32Array(n);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      // Spread along the moonbeam, from the window down to the rug.
      const t = r() * 4.6;
      at[i * 3] = 5.9 - t;
      at[i * 3 + 1] = Math.max(0.1, 0.8 + r() * 1.5 - t * 0.62);
      at[i * 3 + 2] = 2.0 + r() * 1.15 + t * 0.2;
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(at, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    const p = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        vertexShader: dustVertex,
        fragmentShader: dustFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        uniforms: {
          uTime: this.shared.uTime,
          uPx: this.shared.uPx,
          uMoonDir: { value: MOON },
        },
      })
    );
    p.frustumCulled = false;
    this.scene.add(p);
  }

  private fire() {
    const geo = new THREE.PlaneGeometry(1, 1);
    const cup = this.things.get("teacup");
    if (cup) {
      const box = new THREE.Box3().setFromObject(cup);
      const mid = box.getCenter(new THREE.Vector3());
      const steam = new THREE.Mesh(
        geo,
        new THREE.ShaderMaterial({
          vertexShader: flameVertex,
          fragmentShader: steamFragment,
          transparent: true,
          depthWrite: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneFactor,
          uniforms: {
            uTime: this.shared.uTime,
            uAt: { value: new THREE.Vector3(mid.x, box.max.y - 0.015, mid.z) },
            uSize: { value: new THREE.Vector2(0.17, 0.3) },
          },
        })
      );
      steam.frustumCulled = false;
      this.scene.add(steam);
    }
    for (const [x, z, w, h, seed] of [
      [3.05, 0.2, 0.3, 0.27, 0.2],
      [3.17, 0.24, 0.24, 0.2, 0.7],
      [2.99, 0.25, 0.2, 0.17, 1.3],
    ]) {
      const m = new THREE.Mesh(
        geo,
        new THREE.ShaderMaterial({
          vertexShader: flameVertex,
          fragmentShader: flameFragment,
          transparent: true,
          depthWrite: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneFactor,
          uniforms: {
            uTime: this.shared.uTime,
            uFlicker: this.shared.uFlicker,
            uSeed: { value: seed },
            uAt: { value: new THREE.Vector3(x, 0.155, z) },
            uSize: { value: new THREE.Vector2(w, h) },
          },
        })
      );
      m.frustumCulled = false;
      this.scene.add(m);
    }
  }

  /** Draws, once, where the room's own walls and furniture stop each lamp. */
  private keepDark() {
    const lot = [...this.parts.values()]
      .flat()
      .filter((o) => !o.name.startsWith("glow") && o.visible);
    const back = lot.map((o) => [o, o.parent!] as const);
    for (const o of lot) this.casters.add(o);
    this.shadows.render(this.renderer, this.casters, this.shadows.still);
    for (const [o, p] of back) p.add(o);
  }

  /** Stands at one of the three fixed places. */
  look(name: CameraName) {
    const c = this.assets.info.cameras[name];
    const isOutside = name === "outside";
    this.show(isOutside ? OPENED : []);
    this.walk.place(
      c.at,
      c.to,
      isOutside ? this.wide(c.fov) : c.fov,
      isOutside ? "outside" : name === "shelf" ? "close" : "walk"
    );
    this.focus = Math.hypot(...c.at.map((x, i) => x - c.to[i]));
  }

  /** On a narrow screen the whole house still fits across. */
  private wide(fov: number): number {
    const half = Math.tan((fov * Math.PI) / 360);
    const need = half * Math.max(1, 1.5 / this.camera.aspect);
    return (Math.atan(need) * 360) / Math.PI;
  }

  /** Takes these parts of the house away and puts all the others back. */
  show(without: Part[]) {
    const isOpen = without.length > 0;
    for (const [part, list] of this.parts)
      for (const o of list)
        o.visible = part === "outside" ? isOpen : !without.includes(part);
    for (const o of this.garden) o.visible = !isOpen;
    // With the front gone, a little of the night's own light comes in there.
    this.shared.uFill.value.setRGB(...(isOpen ? FILL : [0, 0, 0]));
    this.renderer.setClearColor(isOpen ? 0x07090f : 0x000000, 1);
  }

  /** After moving something by hand. */
  moved(o: THREE.Object3D) {
    o.updateMatrix();
    o.updateMatrixWorld(true);
    this.shadows.stale = true;
  }

  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    // A tablet starts with fewer dots; under this much grain nobody misses them.
    const isHeld = window.matchMedia("(pointer: coarse)").matches;
    const most = Math.sqrt((isHeld ? 1.3e6 : 1.75e6) / (w * h));
    const dpr = Math.min(window.devicePixelRatio || 1, most) * this.scale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.post.setSize(s.x, s.y);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.shared.uPx) this.shared.uPx.value = s.y;
    this.stats.scale = dpr;
    this.stats.targetMb = this.post.bytes / 1e6;
  }

  start() {
    this.last = performance.now();
    const tick = (now: number) => {
      if (this.gone) return;
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.pace(dt);
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  /** Draws fewer dots when the device can't keep up. */
  private pace(dt: number) {
    this.frames.push(dt);
    if (this.frames.length < 60) return;
    const mean = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
    this.frames = [];
    this.stats.fps = 1 / mean;
    this.slow = mean > 1 / 50 ? this.slow + 1 : 0;
    if (this.slow < 2 || this.frozen) return;
    this.slow = 0;
    if (!this.isPlain) this.isPlain = true;
    else if (this.scale > 0.6) {
      this.scale *= 0.87;
      this.resize();
    }
  }

  frame(dt: number) {
    const t0 = performance.now();
    if (!this.frozen) this.time += dt;
    const t = this.time;
    const s = this.shared;
    s.uTime.value = t;
    const calm = this.still ? 0.25 : 1;
    s.uFlicker.value =
      1 +
      calm *
        (0.1 * Math.sin(t * 7.3 + 2 * Math.sin(t * 2.1)) +
          0.07 * Math.sin(t * 13.7 + Math.sin(t * 5)) +
          0.08 * Math.sin(t * 1.9));
    this.walk.step(dt);
    this.camera.updateMatrixWorld();
    const r = this.renderer;
    if (this.shadows.stale) {
      const back: [THREE.Object3D, THREE.Object3D][] = [];
      for (const o of this.things.values()) {
        back.push([o, o.parent!]);
        this.casters.add(o);
      }
      this.shadows.render(r, this.casters);
      for (const [o, p] of back) p.add(o);
    }
    r.info.reset();
    const how = this.walk.mode;
    this.post.exposure = how === "close" ? 2.9 : 3.6;
    this.post.render(this.scene, this.camera, t, {
      focus:
        how === "walk"
          ? 3.2
          : how === "close"
            ? this.focus
            : this.walk.distance,
      blur:
        how === "close"
          ? 1.5
          : how === "outside"
            ? 1.1
            : this.isPlain
              ? 0
              : 0.2,
      near: how === "walk" ? 0.3 : 1,
    });
    this.stats.draws = r.info.render.calls;
    this.stats.triangles = r.info.render.triangles;
    this.stats.ms = performance.now() - t0;
  }

  dispose() {
    this.gone = true;
    this.stop();
    this.walk.dispose();
    this.post.dispose();
    this.shadows.dispose();
    if (this.assets) {
      for (const t of [...Object.values(this.assets.tex), ...this.assets.air])
        t.dispose();
      this.assets.env.dispose();
    }
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    this.renderer.dispose();
  }
}
