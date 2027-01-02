import {
  BoxGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import {
  type Body,
  type Kind,
  ROOM,
  type Thing,
  type ToyView,
} from "@/lib/tattletale/net/toy";
import { PLAYER_IDS, type PlayerId } from "@/lib/tattletale/net/types";
import { MODELS } from "../../models/things";
import { HATS } from "../hats";

/**
 * The practice rooms, drawn plainly: to try two devices with, until the real
 * rooms are there. Whoever looks sees through their own eyes; whoever hides
 * sees everything from outside, through walls that only show their inside.
 */

/** Where the one who hides has put the camera. */
export interface Orbit {
  yaw: number;
  pitch: number;
  far: number;
}

const TALL = 2.7;
const EYES = 1.1;
const MOST = 2.6e6;

export class Stage {
  private readonly gl: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(60, 1, 0.05, 60);
  private readonly stuff = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.75,
    side: DoubleSide,
  });
  private readonly shapes = new Map<Kind, BufferGeometry>();
  private readonly things = new Map<number, { k: Kind; mesh: Mesh }>();
  private readonly people = new Map<PlayerId, Group>();
  private readonly made: { dispose(): void }[] = [this.stuff];
  private w = 0;
  private h = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.gl = new WebGLRenderer({ canvas, antialias: true });
    this.scene.background = new Color("#0b1638");
    this.scene.fog = new Fog("#0b1638", 9, 24);
    this.scene.add(new HemisphereLight("#9db4f2", "#4a2f22", 1.5));
    for (const [x, z, color, power] of [
      [1.7, 1.2, "#ffc27a", 15],
      [4.6, 3.7, "#ffae62", 17],
      [-1.6, 2.5, "#ffb97a", 12],
    ] as const) {
      const lamp = new PointLight(color, power, 9, 1.8);
      lamp.position.set(x, 2.1, z);
      this.scene.add(lamp);
    }
    this.build();
  }

  private plain(color: string, rough = 0.9): MeshStandardMaterial {
    const m = new MeshStandardMaterial({ color, roughness: rough });
    this.made.push(m);
    return m;
  }

  private build(): void {
    const { x0, x1, z0, z1, wall, d0, d1 } = ROOM;
    const add = (
      wide: number,
      tall: number,
      m: MeshStandardMaterial,
      at: [number, number, number],
      turn: [number, number, number]
    ) => {
      const g = new PlaneGeometry(wide, tall);
      this.made.push(g);
      const p = new Mesh(g, m);
      p.position.set(...at);
      p.rotation.set(...turn);
      this.scene.add(p);
    };
    const [deep, mid] = [z1 - z0, (z0 + z1) / 2];
    const planks = [this.plain("#8a5a3a"), this.plain("#7d5034")];
    for (let i = 0; i < 18; i += 1) {
      const w = (x1 - x0) / 18;
      add(
        w,
        deep,
        planks[i % 2],
        [x0 + (i + 0.5) * w, 0, mid],
        [-Math.PI / 2, 0, 0]
      );
    }
    const green = this.plain("#4d7a63");
    const red = this.plain("#9a5248");
    const cream = this.plain("#e8d6b0");
    const Y = TALL / 2;
    for (const [a, b, m] of [
      [x0, wall, red],
      [wall, x1, green],
    ] as const) {
      const [wide, x] = [b - a, (a + b) / 2];
      add(wide, TALL, m, [x, Y, z0], [0, 0, 0]);
      add(wide, TALL, m, [x, Y, z1], [0, Math.PI, 0]);
      add(wide, 0.14, cream, [x, 0.07, z0 + 0.01], [0, 0, 0]);
      add(wide, 0.14, cream, [x, 0.07, z1 - 0.01], [0, Math.PI, 0]);
      for (const [face, out] of [
        [Math.PI / 2, a + (a === wall ? 0.03 : 0)],
        [-Math.PI / 2, b - (b === wall ? 0.03 : 0)],
      ] as const) {
        const isMiddle = out > x0 + 0.1 && out < x1 - 0.1;
        if (!isMiddle) {
          add(deep, TALL, m, [out, Y, mid], [0, face, 0]);
          continue;
        }
        // With the doorway in it.
        add(d0 - z0, TALL, m, [out, Y, (z0 + d0) / 2], [0, face, 0]);
        add(z1 - d1, TALL, m, [out, Y, (d1 + z1) / 2], [0, face, 0]);
        add(d1 - d0, TALL - 2.1, m, [out, 2.4, (d0 + d1) / 2], [0, face, 0]);
      }
    }
    const post = new BoxGeometry(0.14, 2.1, 0.1);
    this.made.push(post);
    for (const z of [d0, d1]) {
      const p = new Mesh(post, cream);
      p.position.set(wall, 1.05, z);
      this.scene.add(p);
    }
  }

  private shape(k: Kind): BufferGeometry {
    let g = this.shapes.get(k);
    if (!g) {
      g = MODELS[k]().craft.done(0.004);
      this.shapes.set(k, g);
      this.made.push(g);
    }
    return g;
  }

  /**
   * All that a round may show, made and given to the screen before it begins:
   * a stumble half way would say that something new has come into view.
   */
  prepare(kinds: readonly Kind[]): void {
    for (const k of kinds) {
      const mesh = new Mesh(this.shape(k), this.stuff);
      mesh.position.set(2, 0, 2);
      this.scene.add(mesh);
      this.things.set(-2 - kinds.indexOf(k), { k, mesh });
    }
    this.gl.compile(this.scene, this.camera);
    this.camera.position.set(2, 1, 8);
    this.camera.lookAt(2, 0, 2);
    this.gl.render(this.scene, this.camera);
  }

  private person(p: PlayerId): Group {
    let g = this.people.get(p);
    if (g) return g;
    g = new Group();
    const part = (
      shape: BufferGeometry,
      color: string,
      at: [number, number, number]
    ) => {
      this.made.push(shape);
      const m = new Mesh(shape, this.plain(color, 0.8));
      m.position.set(...at);
      g!.add(m);
      return m;
    };
    const { color } = HATS[p];
    part(new SphereGeometry(0.24, 24, 18), color, [0, 0.3, 0]).scale.y = 1.25;
    part(new SphereGeometry(0.21, 24, 18), "#d49a6e", [0, 0.76, 0]);
    part(new ConeGeometry(0.2, 0.28, 24), color, [0, 1, 0]);
    const brim = part(
      new TorusGeometry(0.17, 0.045, 10, 24),
      "#fbf0d9",
      [0, 0.88, 0]
    );
    brim.rotation.x = Math.PI / 2;
    part(new SphereGeometry(0.07, 12, 10), "#fbf0d9", [0, 1.17, 0]);
    for (const x of [-0.075, 0.075])
      part(new SphereGeometry(0.028, 10, 8), "#20170f", [x, 0.77, -0.19]);
    this.people.set(p, g);
    this.scene.add(g);
    return g;
  }

  private stand(t: Thing): void {
    let o = this.things.get(t.id);
    if (!o || o.k !== t.k) {
      if (o) this.scene.remove(o.mesh);
      o = { k: t.k, mesh: new Mesh(this.shape(t.k), this.stuff) };
      this.things.set(t.id, o);
      this.scene.add(o.mesh);
    }
    o.mesh.position.set(t.x, 0, t.z);
    o.mesh.rotation.y = t.r;
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h || (w === this.w && h === this.h)) return;
    this.w = w;
    this.h = h;
    this.gl.setPixelRatio(
      Math.min(2, window.devicePixelRatio, Math.sqrt(MOST / (w * h)))
    );
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
  }

  draw(view: ToyView, me: PlayerId, orbit: Orbit): void {
    this.resize();
    const seen = new Set<number>();
    for (const x of view.things) {
      this.stand(x);
      seen.add(x.id);
      const isPoked = view.poke?.id === x.id && view.poke.age < 0.5;
      const mesh = this.things.get(x.id)!.mesh;
      mesh.rotation.z = isPoked ? Math.sin(view.poke!.age * 40) * 0.12 : 0;
    }
    for (const [id, { mesh }] of this.things)
      if (!seen.has(id)) {
        this.scene.remove(mesh);
        this.things.delete(id);
      }
    const isLooking = me === view.seeker && view.phase !== "over";
    for (const p of PLAYER_IDS) {
      const b = view.bodies[p];
      const isShown = b && b.as === null && !(isLooking && p === me);
      const g = this.people.get(p) ?? (isShown ? this.person(p) : null);
      if (!g) continue;
      g.visible = Boolean(isShown);
      if (!b) continue;
      g.position.set(b.x, 0, b.z);
      g.rotation.y = b.yaw;
    }
    const mine = view.bodies[me];
    if (mine) this.aim(mine, isLooking, orbit);
    this.gl.render(this.scene, this.camera);
  }

  private aim(b: Body, isLooking: boolean, o: Orbit): void {
    const { camera } = this;
    // A tall screen sees as much from side to side as a wide one does down.
    camera.fov = (isLooking ? 62 : 46) * (this.w < this.h ? 1.25 : 1);
    camera.updateProjectionMatrix();
    camera.rotation.order = "YXZ";
    if (isLooking) {
      camera.position.set(b.x, EYES, b.z);
      camera.rotation.set(b.pitch, b.yaw, 0);
      return;
    }
    const flat = Math.cos(o.pitch) * o.far;
    camera.position.set(
      b.x + Math.sin(o.yaw) * flat,
      0.5 + Math.sin(o.pitch) * o.far,
      b.z + Math.cos(o.yaw) * flat
    );
    camera.lookAt(b.x, 0.5, b.z);
  }

  dispose(): void {
    for (const m of this.made) m.dispose();
    this.gl.dispose();
  }
}
