import {
  Color,
  Group,
  Mesh,
  PlaneGeometry,
  type ShaderMaterial,
} from "three";
import { ease, smooth } from "@/lib/tides-out/math";
import { beam } from "../models/kit";
import type { Specks } from "../fx";
import type { Stock } from "../stock";
import { fun, soft } from "../toys/bits";
import { ball, BRASS } from "../models/kit";
import { glowMaterial, plainGnome } from "./gear";

/**
 * Just a door, in a frame, on its own. It creaks open as she comes, there is
 * light behind it, and a gnome minds it.
 */
const WOOD = 0x9a4f22;
const FRAME = 0xfff3dc;
const [WIDE, HIGH] = [14.4, 17];

const frame = fun((s) => {
  for (const z of [-1, 1])
    s.add(soft(2.2, HIGH + 1.6, 1.7, 0.3), FRAME, [
      0,
      (HIGH + 1.6) / 2,
      z * (WIDE / 2 + 0.85),
    ]);
  s.add(soft(2.2, 1.8, WIDE + 3.4, 0.3), FRAME, [0, HIGH + 1.7, 0]);
  s.add(soft(3, 0.9, WIDE + 5, 0.25), 0xf2571a, [0, HIGH + 3, 0]);
  s.add(soft(6, 0.4, 11, 0.15), 0xb8322a, [-5, 0.15, 0]);
});
/** Hung on its hinge, at z = 0, and reaching to z = WIDE. */
const leaf = fun((s) => {
  s.add(soft(0.9, HIGH, WIDE - 0.2, 0.2), WOOD, [0, HIGH / 2 + 0.2, WIDE / 2]);
  for (const x of [-1, 1]) {
    for (const [y, h] of [
      [4.4, 5.6],
      [12.3, 6.8],
    ])
      for (const z of [3.8, 10.5])
        s.add(beam(0.35, h, 5, { worn: 0 }), 0x7c3b16, [x * 0.45, y, z]);
    s.add(ball(10, 7), BRASS, [x * 1, 7.7, WIDE - 1.5], 0.75);
  }
});

export class DoorView {
  readonly root = new Group();
  private readonly hinge = new Group();
  private readonly gnome = new Group();
  private readonly light: Mesh;
  private readonly m: ShaderMaterial;
  private open = 0;
  private spark = 0;
  /** A shut one only rattles. */
  isShut = false;

  constructor(
    stock: Stock,
    private readonly specks: Specks,
    private readonly at: { x: number; y: number; z: number; yaw: number },
    hex: number
  ) {
    const add = (key: string, make: ReturnType<typeof fun>, into: Group) => {
      const mesh = new Mesh(stock.get(key, make).body, stock.satin);
      mesh.castShadow = mesh.receiveShadow = true;
      into.add(mesh);
      return mesh;
    };
    add("land-frame", frame, this.root);
    add("land-leaf", leaf, this.hinge);
    this.hinge.position.set(-0.4, 0, -WIDE / 2);
    this.m = glowMaterial(hex);
    this.color = new Color(hex);
    this.light = new Mesh(
      new PlaneGeometry(WIDE, HIGH)
        .rotateY(-Math.PI / 2)
        .translate(0.5, HIGH / 2 + 0.2, 0),
      this.m
    );
    add("land-gnome", plainGnome, this.gnome);
    this.gnome.position.set(-5, 0, WIDE / 2 + 5);
    this.gnome.rotation.y = Math.PI + 0.35;
    this.gnome.scale.setScalar(1.35);
    this.root.add(this.hinge, this.light, this.gnome);
    this.root.position.set(at.x, at.y, at.z);
    this.root.rotation.y = -at.yaw;
  }
  private readonly color: Color;

  update(dt: number, t: number, x: number, z: number): void {
    const far = Math.hypot(x - this.at.x, z - this.at.z);
    this.root.visible = far < 420;
    if (!this.root.visible) return;
    const want = this.isShut ? 0 : 1 - smooth(26, 66, far);
    this.open += (want - this.open) * ease(3.2, dt);
    const rattle =
      this.isShut && far < 22 ? 0.04 * Math.abs(Math.sin(t * 22)) : 0;
    // Outwards, towards whoever comes.
    this.hinge.rotation.y = -(this.open * 2.05 + rattle);
    this.light.visible = this.open > 0.02;
    this.m.uniforms.uTime.value = t;
    // He bows her in.
    this.gnome.rotation.z = -0.5 * this.open * (0.5 + 0.5 * Math.sin(t * 5));
    this.gnome.position.y =
      far < 60 && !this.isShut ? Math.abs(Math.sin(t * 6)) * 0.8 : 0;
    this.spark -= dt;
    if (this.open < 0.3 || this.spark > 0) return;
    this.spark = 0.09;
    const c = Math.cos(this.at.yaw);
    const s = Math.sin(this.at.yaw);
    const w = (Math.random() - 0.5) * WIDE;
    this.specks.add({
      kind: "star",
      x: this.at.x - s * w,
      y: this.at.y + 1 + Math.random() * HIGH,
      z: this.at.z + c * w,
      vx: -c * 9,
      vz: -s * 9,
      vy: 2,
      size: 3,
      life: 0.9,
      color: this.color,
    });
  }

  dispose(): void {
    this.light.geometry.dispose();
    this.m.dispose();
  }
}
