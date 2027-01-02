import { BufferAttribute, CircleGeometry } from "three";
import {
  ball,
  block,
  brass,
  Craft,
  paint,
  paper,
  ring,
  rod,
  sheet,
  wood,
} from "../../craft/mesh";
import { BACK } from "../../engine/layout";
import { ownAt, OWN_SHEET, type OwnPicture } from "./prints";

/** The printed part, cut from the middle of its square; its foot at y 0. */
export function ownPicture(
  name: OwnPicture,
  w: number,
  h: number,
  isRound = false
): Craft {
  const { u, v, size } = ownAt(name);
  const k = Math.max(w, h);
  const g = isRound
    ? new CircleGeometry(w / 2, 30).translate(0, h / 2, 0)
    : sheet(w, h, 1, 1);
  const p = g.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 1) {
    uv[i * 2] = u + size * (0.5 + (p.getX(i) / k) * 0.97);
    uv[i * 2 + 1] = v + size * (0.5 - ((p.getY(i) - h / 2) / k) * 0.97);
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  return new Craft().add(g, "#ffffff", paper, { print: OWN_SHEET });
}

interface Hung {
  /** The middle of it. */
  x: number;
  y: number;
  w: number;
  h: number;
  of: OwnPicture;
  frame: "gilt" | "wood" | "rope" | "none";
  tilt?: number;
}

const FRAME = {
  gilt: { color: "#d8a94e", stuff: brass, wide: 0.055 },
  wood: { color: "#6e3a20", stuff: wood, wide: 0.045 },
  rope: { color: "#d9bf8c", stuff: paper, wide: 0.03 },
  none: { color: "#c04a38", stuff: paint, wide: 0 },
} as const;

/** On the wall, screwed down at the corners: it is a boat. */
export function hangOwn(onto: Craft, p: Hung): void {
  const { color, stuff, wide } = FRAME[p.frame];
  const c = new Craft();
  c.take(ownPicture(p.of, p.w, p.h), { at: [0, -p.h / 2, 0.012] });
  for (const s of wide ? [-1, 1] : []) {
    if (p.frame === "rope") {
      c.add(rod(wide, wide, p.w + wide * 2, 8), color, stuff, {
        at: [p.w / 2 + wide, (s * p.h) / 2, 0.01],
        turn: [0, 0, Math.PI / 2],
      });
      c.add(rod(wide, wide, p.h, 8), color, stuff, {
        at: [(s * p.w) / 2, -p.h / 2, 0.01],
      });
      continue;
    }
    c.add(block(p.w + wide * 2, wide, 0.045, 0.014), color, stuff, {
      at: [0, s * (p.h / 2 + wide / 2) - wide / 2, 0],
    });
    c.add(block(wide, p.h + wide, 0.045, 0.014), color, stuff, {
      at: [s * (p.w / 2 + wide / 2), -p.h / 2 - wide / 2, 0],
    });
  }
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const at = [
      sx * (p.w / 2 + (wide ? wide / 2 : -0.03)),
      sy * (p.h / 2 + (wide ? wide / 2 : -0.03)),
      0.03,
    ] as const;
    if (p.frame === "rope") c.add(ring(0.035, 0.014), color, stuff, { at });
    else
      c.add(ball(0.014, 7), wide ? "#8a5a2a" : color, wide ? brass : stuff, {
        at,
      });
  }
  onto.take(c, { at: [p.x, p.y, BACK + 0.045], turn: [0, 0, p.tilt ?? 0] });
}
