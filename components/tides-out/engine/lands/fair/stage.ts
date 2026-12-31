import {
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  type Material,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { DARK } from "@/lib/tides-out/lands/fair/place";
import type { Extra, LandModel, Stuff } from "../types";
import { Bulbs, Glass, LAID, MAINS, poolStuff } from "./night";

/** One thing, and itself again upside down in the wet. */
export class Pair {
  readonly real = new Group();
  readonly wet: Group | null;
  constructor(
    private readonly stage: Stage,
    into: { real: Object3D; wet: Object3D | null },
    isWet = true
  ) {
    into.real.add(this.real);
    this.wet = isWet && into.wet ? new Group() : null;
    if (this.wet) into.wet!.add(this.wet);
  }
  put(x: number, y: number, z: number, yaw = 0): this {
    return this.each((o) => {
      o.position.set(x, y, z);
      o.rotation.set(0, -yaw, 0);
    });
  }
  each(f: (o: Group) => void): this {
    f(this.real);
    if (this.wet) f(this.wet);
    return this;
  }
  pair(isWet = true): Pair {
    return new Pair(this.stage, this, isWet);
  }
  /** `isBoth`: its lit side is worth seeing in the wet as well. */
  model(m: LandModel, stuff: Stuff = "satin", isBoth = true): this {
    const { stock } = this.stage;
    this.mesh(m.body, stock[stuff], isBoth, true);
    if (m.glow) this.mesh(m.glow, stock.glow, true, false);
    return this;
  }
  mesh(g: BufferGeometry, m: Material, isBoth = true, hasShadow = false): Mesh {
    this.stage.keep(g);
    const a = new Mesh(g, m);
    a.castShadow = hasShadow;
    a.receiveShadow = hasShadow;
    this.real.add(a);
    if (this.wet && isBoth) {
      const b = new Mesh(g, m);
      this.wet.add(b);
    }
    return a;
  }
  bulbs(b: Bulbs): this {
    if (b.count === 0) return this;
    const g = this.stage.keep(b.geometry());
    const { glass } = this.stage;
    this.real.add(glass.points(g));
    this.wet?.add(glass.points(g, true));
    return this;
  }
}

/** What every one of the fair's scenes is set on. */
export class Stage extends Pair {
  private readonly bin: { dispose(): void }[] = [];
  readonly glass: Glass;
  private readonly bright: Color;
  constructor(
    readonly o: Extra,
    isWet = true
  ) {
    const under = new Group();
    under.scale.y = -1;
    if (isWet) o.into.add(under);
    // `this.stage` is itself: nothing is asked of it until it is made.
    const self: { s?: Stage } = {};
    super(
      new Proxy({} as Stage, {
        get: (_, k) => (self.s as unknown as Record<PropertyKey, unknown>)[k],
      }),
      { real: o.into, wet: isWet ? under : null }
    );
    self.s = this;
    this.glass = new Glass();
    this.bright = this.stock.glow.color.clone();
    this.keep(this.glass);
    // The land's own ground, and the wet beneath it, in the right order.
    if (LAID.ground) LAID.ground.needsUpdate = true;
  }
  get stock() {
    return this.o.stock;
  }
  keep<T extends { dispose(): void }>(x: T): T {
    this.bin.push(x);
    return x;
  }
  /** Wet tarmac, where a level has no ground of its own. */
  tarmac(long: number, wide: number, x = 0, y = 0, z = 0): Mesh {
    const g = this.keep(new PlaneGeometry(long, wide).rotateX(-Math.PI / 2));
    const m = new Mesh(g, LAID.ground!);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.o.into.add(m);
    return m;
  }
  /** Light lying on the ground under what gives it: x, y, z, how far. */
  pools(
    list: readonly (readonly [number, number, number, number, number?])[],
    into = this.o.into as Object3D
  ): void {
    const g = this.keep(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
    const m = this.keep(poolStuff());
    const mesh = this.keep(new InstancedMesh(g, m, list.length));
    const at = new Matrix4();
    const hue = new Color();
    list.forEach(([x, y, z, r, hex = 0xff9a48], i) => {
      at.makeScale(r, 1, r).setPosition(x, y + 0.05, z);
      mesh.setMatrixAt(i, at);
      mesh.setColorAt(i, hue.set(hex));
    });
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    into.add(mesh);
  }
  /** Every frame, before anything else: is the plug in? */
  mains(dark: number): void {
    MAINS.uDark.value = dark;
    const gone = dark - DARK.out;
    const on = dark < 0 ? 1 : gone < 0 ? 0 : gone < 0.7 ? (gone * 14) % 1 : 1;
    this.stock.glow.color.copy(this.bright).multiplyScalar(on * 0.98 + 0.02);
    const { renderer } = this.o;
    MAINS.uDot.value = renderer.domElement.height * 1.07;
  }
  dispose(): void {
    this.stock.glow.color.copy(this.bright);
    MAINS.uDark.value = -1;
    for (const x of this.bin) x.dispose();
  }
}
export type Eye = PerspectiveCamera;

/** Letters, in light bulbs: each five across and seven down. */
const LETTERS: Record<string, string> = {
  F: "11111100001000011110100001000010000",
  U: "10001100011000110001100011000101110",
  N: "10001110011010110011100011000110001",
  A: "01110100011000111111100011000110001",
  I: "11111001000010000100001000010011111",
  R: "11110100011000111110101001001010001",
};
/** Along z, the right way round from -x. */
export function letters(
  b: Bulbs,
  word: string,
  [x, y, z]: readonly [number, number, number],
  step: number,
  hues: readonly number[]
): void {
  const long = word.length * 6 - 1;
  [...word].forEach((l, i) => {
    [...(LETTERS[l] ?? "")].forEach((on, k) => {
      if (on !== "1") return;
      const u = i * 6 + (k % 5) - (long - 1) / 2;
      b.add(
        x,
        y - Math.floor(k / 5) * step,
        z + u * step,
        hues[i % hues.length],
        step * 0.55
      );
    });
  });
}
