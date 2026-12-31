import {
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  type ShaderMaterial,
  type Vector3,
} from "three";
import type { EarnedId } from "@/lib/tides-out/far/places";
import type { PiecePut } from "@/lib/tides-out/far/pieces";
import type { World } from "@/lib/tides-out/world";
import { beamMaterial } from "./air";
import { CAR_PIECES } from "./cars/earned/pieces";
import type { Specks } from "./fx";
import type { Stock } from "./stock";

/** How far off a piece is still drawn, and its light. */
const SEEN = 260;
const LIT = 900;
/** The light's own colour, one for each car. */
const LIGHT: Readonly<Record<EarnedId, number>> = {
  boneshaker: 0xff7a2c,
  chariot: 0x3ff0d8,
  jumpjet: 0x5aa8ff,
  nugget: 0xffc62c,
  kingcrab: 0xff5a5a,
};

/** The pieces of the cars to find: each turns slowly under a tall light. */
export class PiecesView {
  readonly group = new Group();
  private readonly all: {
    put: PiecePut;
    body: Group;
    light: Mesh;
    m: ShaderMaterial;
    foot: number;
  }[];
  private readonly column = new CylinderGeometry(4.5, 3.4, 120, 20, 1, true);

  constructor(
    world: World,
    stock: Stock,
    private readonly specks: Specks
  ) {
    this.column.translate(0, 60, 0);
    this.all = (world.open?.pieces ?? []).map((put) => {
      const foot = world.ground(put.x, put.z);
      const model = stock.get(`piece-${put.car}-${put.i}`, () =>
        CAR_PIECES[put.car][put.i]()
      );
      const body = new Group();
      const mesh = new Mesh(model.body, stock.shiny);
      mesh.castShadow = true;
      body.add(mesh);
      if (model.glow) body.add(new Mesh(model.glow, stock.glow));
      const m = beamMaterial(new Color(LIGHT[put.car]));
      const light = new Mesh(this.column, m);
      light.position.set(put.x, foot, put.z);
      light.renderOrder = 5;
      this.group.add(body, light);
      return { put, body, light, m, foot };
    });
  }

  update(
    dt: number,
    t: number,
    left: readonly PiecePut[],
    eye: Vector3,
    isShown: boolean
  ): void {
    this.group.visible = isShown;
    if (!isShown) return;
    for (const p of this.all) {
      const { x, z } = p.put;
      const far = Math.hypot(x - eye.x, z - eye.z);
      const isHere = left.includes(p.put);
      p.light.visible = isHere && far < LIT;
      p.body.visible = isHere && far < SEEN;
      if (p.light.visible) p.m.uniforms.uTime.value = t;
      if (!p.body.visible) continue;
      p.body.position.set(x, p.foot + 1.6 + 0.6 * Math.sin(t * 2 + x), z);
      p.body.rotation.y = t * 0.9 + z;
      if (far < 140 && Math.random() < dt * 5)
        this.specks.add({
          kind: "star",
          x: x + (Math.random() - 0.5) * 9,
          y: p.foot + 1 + 8 * Math.random(),
          z: z + (Math.random() - 0.5) * 9,
          vy: 2,
          size: 3,
          life: 0.8,
          color: p.m.uniforms.uColor.value as Color,
        });
    }
  }

  dispose(): void {
    this.column.dispose();
    for (const p of this.all) p.m.dispose();
  }
}
