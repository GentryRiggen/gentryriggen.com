import { Color, Vector3 } from "three";
import type { TrailId } from "@/lib/tides-out/cars";
import type { Specks } from "./fx";

/** What she leaves behind her in the air. */

const HUE = new Color();
const AT = new Vector3();
const any = (list: readonly Color[]) =>
  list[Math.floor(Math.random() * list.length)];
const hex = (...list: number[]) => list.map((c) => new Color(c));
const FIRE = hex(0xffd23a, 0xff9a1f, 0xff5a1f, 0xff3010);
const BUBBLE = hex(0xe9fbff, 0xbdf0ff);
const STAR = hex(0xffe27a, 0xfff6d8, 0xffc642);
const HEART = hex(0xff4f8b, 0xff86b4, 0xe8204a);
const SLIME = hex(0x7ddc2a, 0x58b81a, 0xa6f04a);
const SNOW = hex(0xffffff, 0xdff2ff);
const PAPER = hex(0xfffdf6, 0xf3eee0);

/** Puffs a second, going along and flat out. */
const MANY: Readonly<Record<TrailId, readonly [number, number]>> = {
  fire: [16, 70],
  bubbles: [9, 34],
  stars: [10, 40],
  rainbow: [44, 74],
  hearts: [8, 30],
  slime: [14, 46],
  snow: [18, 60],
  paper: [8, 32],
};

export function puff(
  specks: Specks,
  id: TrailId,
  tail: (out: Vector3) => Vector3,
  v: { x: number; z: number },
  o: { dt: number; t: number; isFast: boolean; size: number }
): void {
  let n = MANY[id][o.isFast ? 1 : 0] * o.dt;
  n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  const jig = (k: number) => (Math.random() - 0.5) * k;
  for (let i = 0; i < n; i += 1) {
    const at = tail(AT);
    const k = o.size ** 0.7;
    const from = {
      x: at.x + jig(0.8 * k),
      y: at.y + jig(0.8 * k),
      z: at.z + jig(0.8 * k),
      vx: v.x * 0.25 + jig(5),
      vz: v.z * 0.25 + jig(5),
    };
    const big = (o.isFast ? 1.35 : 1) * k * (0.7 + 0.6 * Math.random());
    if (id === "fire")
      specks.add({
        ...from,
        kind: "blob",
        vy: 5 + 5 * Math.random(),
        size: 2.3 * big,
        life: 0.42,
        grow: -0.7,
        color: any(FIRE),
      });
    else if (id === "bubbles")
      specks.add({
        ...from,
        kind: "bubble",
        vy: 5 + 6 * Math.random(),
        size: 2 * big,
        life: 1.7,
        fall: -4,
        color: any(BUBBLE),
      });
    else if (id === "stars")
      specks.add({
        ...from,
        kind: "star",
        vy: 3 + 5 * Math.random(),
        size: 3.4 * big,
        life: 1,
        fall: 5,
        color: any(STAR),
      });
    else if (id === "rainbow")
      specks.add({
        ...from,
        x: at.x + (v.x * o.dt * i) / Math.max(1, n),
        z: at.z + (v.z * o.dt * i) / Math.max(1, n),
        vx: 0,
        vz: 0,
        kind: "blob",
        size: 2.6 * k,
        life: 1.35,
        color: HUE.setHSL((o.t * 0.7 + i * 0.02) % 1, 1, 0.55),
      });
    else if (id === "hearts")
      specks.add({
        ...from,
        kind: "heart",
        vy: 6 + 5 * Math.random(),
        size: 2.3 * big,
        life: 1.3,
        fall: -3,
        color: any(HEART),
      });
    else if (id === "slime")
      specks.add({
        ...from,
        kind: "drop",
        vy: 9 + 9 * Math.random(),
        size: 1.5 * big,
        life: 1.1,
        fall: 34,
        color: any(SLIME),
      });
    else if (id === "snow")
      specks.add({
        ...from,
        kind: "drop",
        vy: 4 + 4 * Math.random(),
        size: 1 * big,
        life: 1.5,
        fall: 7,
        color: any(SNOW),
      });
    else
      specks.add({
        ...from,
        kind: "paper",
        vy: 7 + 7 * Math.random(),
        size: 2 * big,
        life: 1.9,
        fall: 9,
        color: any(PAPER),
      });
  }
}
