import {
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Filament } from "@/lib/shipwreck/bath/filaments";
import { miniShip, Painter, painted } from "./paint";

/** A print takes this long by itself (s), and this long when hurried. */
const PRINT_S = 48;
const HURRY_S = 2.4;
/** The finished ship stays this long. */
const SHOW_S = 3.4;
const BED_Y = 3.6;
const SHIP_TALL = 5.2;

/**
 * The 3D printer on the shelf: prints a little liner over and over, layer
 * by layer, in the plastic picked for the toy. 24 cm wide, on its feet at
 * the origin.
 */
export class BathPrinter {
  readonly root = new Group();
  private readonly gantry = new Group();
  private readonly nozzle: Mesh;
  private readonly ship: Mesh;
  private readonly spool: Mesh;
  private readonly plastic: MeshStandardMaterial;
  private readonly cut = { uPrinted: { value: 0 }, uRainbow: { value: 0 } };
  private done = 0.35;
  private show = 0;
  private isHurried = false;
  private time = 0;

  constructor() {
    this.root.name = "bath-printer";
    const box = (w: number, h: number, d: number) =>
      new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.22);
    const shell = painted(0.4);
    const frame = new Painter()
      .add(box(23, 2.6, 13), 0x2f3a46, [0, 1.3, 0])
      .add(box(17.5, 0.6, 9), 0x59d0c4, [0, 3.2, 0])
      .add(box(1.7, 22, 2.2), 0xff7a3c, [-10.4, 13, -3.4])
      .add(box(1.7, 22, 2.2), 0xff7a3c, [10.4, 13, -3.4])
      .add(box(23, 2, 2.6), 0xff7a3c, [0, 24, -3.4])
      // Its little screen, pleased with itself.
      .add(box(5, 2, 0.8), 0x101820, [-6.8, 1.6, 6.5])
      .add(box(0.5, 0.7, 0.3), 0x7dffb0, [-7.8, 1.9, 6.95])
      .add(box(0.5, 0.7, 0.3), 0x7dffb0, [-5.8, 1.9, 6.95])
      .add(box(1.5, 0.3, 0.3), 0x7dffb0, [-6.8, 1.1, 6.95])
      .add(
        new CylinderGeometry(1, 1, 1, 18),
        0xffd13b,
        [7, 1.6, 6.5],
        [0.9, 0.7, 0.9],
        [Math.PI / 2, 0, 0]
      )
      .add(box(1, 3.5, 1), 0x2f3a46, [5.4, 26.4, -3.4]);
    this.root.add(frame.mesh(shell));
    this.gantry.add(
      new Painter()
        .add(box(20, 0.9, 1.1), 0xd8dfe4, [0, 0, -2.6])
        .mesh(painted(0.25, undefined, 0.7))
    );
    this.nozzle = new Painter()
      .add(box(3.2, 3.6, 3.6), 0x2f3a46, [0, 0.7, -0.6])
      .add(box(2.2, 1.2, 0.4), 0x59d0c4, [0, 1.2, 1.35])
      .add(new CylinderGeometry(0.7, 0.16, 1.3, 14), 0xe0a53a, [0, -1.6, 0])
      .mesh(shell);
    this.gantry.add(this.nozzle);
    this.root.add(this.gantry);

    this.plastic = new MeshStandardMaterial({ roughness: 0.45 });
    this.plastic.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.cut);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvUp = position.y;"
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vUp;\nuniform float uPrinted;\nuniform float uRainbow;"
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
if (vUp > uPrinted) discard;
vec3 bow = 0.5 + 0.5 * cos(6.283 * (vUp / 5.2 + vec3(0.0, 0.33, 0.67)));
diffuseColor.rgb = mix(diffuseColor.rgb, bow, uRainbow);
diffuseColor.rgb *= 0.86 + 0.14 * sin(vUp * 38.0);`
        );
    };
    this.plastic.customProgramCacheKey = () => "shipwreck-bath-mini";
    const mini = miniShip(new Painter(), 0xffffff, 0xffffff, 0xffffff);
    this.ship = new Mesh(mini.geometry(), this.plastic);
    this.ship.castShadow = true;
    this.ship.position.y = BED_Y;
    this.root.add(this.ship);

    this.spool = new Mesh(
      new TorusGeometry(2.3, 1, 12, 28),
      new MeshStandardMaterial({ roughness: 0.5 })
    );
    this.spool.castShadow = true;
    this.spool.position.set(5.4, 28.4, -3.4);
    this.root.add(this.spool);
  }

  setFilament(f: Filament): void {
    // Her own colours are not one plastic: the printer has orange in.
    const color = new Color(f.color ?? 0xff8a2b);
    this.plastic.color.copy(color);
    (this.spool.material as MeshStandardMaterial).color.copy(color);
    this.cut.uRainbow.value = f.look === "rainbow" ? 1 : 0;
  }

  /** The rest of this print at once; a finished one starts the next. */
  hurry(): void {
    if (this.show > 0) this.show = 0.01;
    this.isHurried = true;
  }

  /** True in the frame a print is finished. */
  step(dt: number): boolean {
    this.time += dt;
    const { ship } = this;
    let isNew = false;
    if (this.show > 0) {
      this.show -= dt;
      const u = 1 - this.show / SHOW_S;
      // Off the bed, a twirl for everyone, and away.
      ship.position.y = BED_Y + 4 * Math.sin(Math.min(1, u * 1.3) * Math.PI);
      ship.rotation.y = u * Math.PI * 4;
      ship.scale.setScalar(Math.max(0.001, Math.min(1, this.show * 3)));
      if (this.show <= 0) {
        this.done = 0;
        ship.position.y = BED_Y;
        ship.rotation.y = 0;
        ship.scale.setScalar(1);
      }
    } else {
      this.done += dt / (this.isHurried ? HURRY_S : PRINT_S);
      if (this.done >= 1) {
        this.done = 1;
        this.show = SHOW_S;
        this.isHurried = false;
        isNew = true;
      }
    }
    const tall = this.done * SHIP_TALL;
    this.cut.uPrinted.value = this.show > 0 ? 99 : tall;
    this.gantry.position.y = BED_Y + 2.3 + (this.show > 0 ? 9 : tall);
    const speed = this.isHurried ? 26 : 3.2;
    const reach = 7.2 * (1 - 0.45 * this.done);
    this.nozzle.position.x =
      this.show > 0 ? -8 : reach * Math.sin(this.time * speed);
    this.spool.rotation.z -= dt * (this.show > 0 ? 0 : speed * 0.3);
    return isNew;
  }
}
