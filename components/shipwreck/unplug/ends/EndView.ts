import {
  Box3,
  Color,
  FogExp2,
  Raycaster,
  Vector2,
  Vector3,
  type DirectionalLight,
  type Group,
  type HemisphereLight,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
} from "three";
import {
  FLUSH_S,
  LAND_S,
  type EndId,
  type Stay,
} from "@/lib/shipwreck/unplug/ends";
import { createBath } from "./bath";
import {
  clamp01,
  ease,
  wobble,
  type Place,
  type Show,
  type Tools,
} from "./kit";
import { createLoo } from "./loo";
import { createLost } from "./lost";
import { createMoon } from "./moon";

/** The end of the pipe (1.100): the place, her in it, and where we look. */

const MAKE: Readonly<Record<EndId, (tools: Tools) => Place>> = {
  loo: createLoo,
  bath: createBath,
  moon: createMoon,
  lost: createLost,
};

export class EndView {
  readonly place: Place;
  private readonly show: Show;
  private readonly eye = new Vector3();
  private readonly look = new Vector3();
  private hasLanded = false;

  constructor(
    readonly id: EndId,
    tools: Tools,
    splash: Show["splash"]
  ) {
    this.place = MAKE[id](tools);
    this.show = {
      t: 0,
      dt: 0,
      calm: 1,
      since: () => 99,
      all: -1,
      flush: 0,
      splash,
    };
  }

  light(scene: Scene, sun: DirectionalLight, sky: HemisphereLight): void {
    const { place } = this;
    scene.background = new Color(place.sky);
    const fog = scene.fog as FogExp2;
    fog.color.setHex(place.sky);
    fog.density = place.haze;
    sun.color.setHex(place.sun.color);
    sun.intensity = place.sun.power;
    sun.target.position.set(0, 10, -10);
    sun.position
      .set(...place.sun.from)
      .normalize()
      .multiplyScalar(430)
      .add(sun.target.position);
    sky.color.setHex(place.light.sky);
    sky.groundColor.setHex(place.light.ground);
    sky.intensity = place.light.power;
  }

  /** `ship`: her root, afloat at y = 0 and about 100 long. */
  update(
    stay: Stay,
    dt: number,
    ship: Group,
    cam: PerspectiveCamera,
    isCalm: boolean
  ): void {
    const { place, show } = this;
    const { t } = stay;
    show.t = t;
    show.dt = dt;
    show.calm = isCalm ? 0.35 : 1;
    show.since = (id) => {
      const p = stay.poked.get(id);
      return p ? t - p.at : 99;
    };
    show.all = stay.allAt === null ? -1 : t - stay.allAt;
    show.flush =
      stay.flushAt === null ? 0 : clamp01((t - stay.flushAt) / FLUSH_S);
    place.update(show);

    // Out of the pipe, over and over, and in with a splash.
    const { size, from, at, yaw } = place.ship;
    const u = clamp01(t / LAND_S);
    const since = t - LAND_S;
    A.set(...from);
    B.set(...at);
    ship.position.lerpVectors(A, B, u);
    const lift = place.lift?.(show) ?? { up: 0, roll: 0 };
    let turn = yaw;
    let small = 1;
    if (u < 1) {
      ship.position.y += 70 * 4 * u * (1 - u);
      ship.rotation.set(
        isCalm ? 0 : (1 - u) * 7,
        yaw + (1 - u) * 4,
        (1 - u) * 1.4
      );
    } else {
      if (!this.hasLanded) {
        this.hasLanded = true;
        show.splash(at[0], 3, at[2], 46, 2.4);
      }
      ship.position.y +=
        lift.up - 9 * wobble(since, 6, 1.3) + 1.1 * Math.sin(t * 1.3);
      const f = show.flush;
      if (f > 0) {
        // Round and round, and away.
        const a = f * f * 26;
        const r = 26 * Math.sin(Math.min(1, f * 1.5) * Math.PI) * (1 - f * 0.4);
        ship.position.x = at[0] * (1 - f) + Math.cos(a) * r;
        ship.position.z = at[2] * (1 - f) + Math.sin(a) * r;
        ship.position.y -= 34 * ease((f - 0.35) / 0.6);
        turn -= a;
        small = 1 - 0.75 * ease((f - 0.45) / 0.55);
        show.splash(ship.position.x, 2, ship.position.z, 3, 1.3);
      }
      ship.rotation.set(
        0.035 * Math.sin(t * 1.1) + 0.16 * wobble(since, 7, 1.2) + lift.roll,
        turn + 0.06 * Math.sin(t * 0.35),
        0.02 * Math.sin(t * 0.9) + 0.09 * wobble(since, 6, 1.1)
      );
    }
    ship.scale.setScalar(size * small);
    ship.visible = show.flush < 0.97;

    const tall = Math.max(0, 1.35 - cam.aspect);
    this.look.set(...place.look);
    this.eye.set(...place.eye);
    const drift = isCalm ? 0 : 1;
    this.eye.x += drift * 12 * Math.sin(t * 0.21);
    this.eye.y += drift * 4 * Math.sin(t * 0.17);
    const near = 1 + tall * 1.15 - (isCalm ? 0 : 0.22 * (1 - ease(t / 3)));
    this.eye.sub(this.look).multiplyScalar(near).add(this.look);
    this.eye.y += tall * (place.rise ?? 0);
    // Shaken by the landing.
    if (!isCalm) this.eye.y += 3 * wobble(since, 30, 5);
    cam.up.set(0, 1, 0);
    cam.position.copy(this.eye);
    cam.lookAt(this.look);
    cam.fov = 48 + tall * 20;
    cam.updateProjectionMatrix();
  }

  /** Where a thing is on the screen, 0 to 1 each way. */
  spotOf(id: string, cam: PerspectiveCamera): [number, number] | null {
    const o = this.place.pokes[id];
    if (!o) return null;
    BOX.setFromObject(o).getCenter(A).project(cam);
    return A.z > 1 ? null : [(A.x + 1) / 2, (1 - A.y) / 2];
  }

  /** What is under a finger, or very near it. */
  pick(u: number, v: number, cam: PerspectiveCamera): string | null {
    RAY.setFromCamera(AT.set(u * 2 - 1, 1 - v * 2), cam);
    const ids = Object.keys(this.place.pokes);
    const hit = RAY.intersectObjects(
      ids.map((id) => this.place.pokes[id]),
      true
    )[0];
    let up: Object3D | null = hit?.object ?? null;
    while (up) {
      const id = ids.find((k) => this.place.pokes[k] === up);
      if (id) return id;
      up = up.parent;
    }
    let best: string | null = null;
    let least = 0.11;
    for (const id of ids) {
      const at = this.spotOf(id, cam);
      if (!at) continue;
      const d = Math.hypot((at[0] - u) * Math.min(1.4, cam.aspect), at[1] - v);
      if (d < least) {
        least = d;
        best = id;
      }
    }
    return best;
  }

  dispose(): void {
    this.place.dispose();
  }
}
const A = new Vector3();
const B = new Vector3();
const AT = new Vector2();
const BOX = new Box3();
const RAY = new Raycaster();
