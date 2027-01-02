import { BufferAttribute } from "three";
import { pictureAt, type PictureName } from "../craft/gallery";
import {
  ball,
  block,
  brass,
  Craft,
  paint,
  paper,
  ring,
  sheet,
  tube,
  wood,
  type Stuff,
} from "../craft/mesh";
import { galleryOf } from "../craft/prints";
import { BACK } from "../engine/layout";

/** Pictures on the walls, each in a frame of its own. */

interface Look {
  color: string;
  stuff: Stuff;
  /** How wide the frame is, and how wide the card inside it. */
  wide: number;
  card: number;
}

const FRAMES = {
  gilt: { color: "#d8a94e", stuff: brass, wide: 0.055, card: 0 },
  slim: { color: "#cfa14e", stuff: brass, wide: 0.028, card: 0.045 },
  oak: { color: "#a86a38", stuff: wood, wide: 0.05, card: 0.035 },
  dark: { color: "#4a2619", stuff: wood, wide: 0.05, card: 0.03 },
  blue: { color: "#3f7f9a", stuff: paint, wide: 0.04, card: 0 },
  /** Only pinned up: whoever drew it was in a hurry. */
  pinned: { color: "#c04a38", stuff: paint, wide: 0, card: 0 },
  red: { color: "#c04a38", stuff: paint, wide: 0.036, card: 0.03 },
} satisfies Record<string, Look>;

export type FrameName = keyof typeof FRAMES;

/** The printed part, cut to shape from the middle of its square. */
function print(w: number, h: number, name: PictureName) {
  const { u, v, size, sheet: page } = pictureAt(name);
  const k = Math.max(w, h);
  const g = sheet(w, h, 1, 1);
  const uv = new Float32Array(8);
  const p = g.getAttribute("position");
  for (let i = 0; i < 4; i += 1) {
    uv[i * 2] = u + size * (0.5 + (p.getX(i) / k) * 0.97);
    uv[i * 2 + 1] = v + size * (0.5 - ((p.getY(i) - h / 2) / k) * 0.97);
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  return { g, print: galleryOf(page) };
}

interface Hung {
  /** The middle of it. */
  x: number;
  y: number;
  w: number;
  h: number;
  of: PictureName;
  in: FrameName;
  isRound?: boolean;
  tilt?: number;
  /** Not on the wall but leaning somewhere. */
  z?: number;
}

/** Hangs it, a little crooked if it is that sort of picture. */
export function hang(onto: Craft, p: Hung): void {
  const { color, stuff, wide, card }: Look = FRAMES[p.in];
  const c = new Craft();
  const inner = print(p.w, p.h, p.of);
  if (p.isRound) {
    // The corners of the print are under the ring, which is cut to an oval.
    const uv = inner.g.getAttribute("uv");
    const [u0, u1] = [uv.getX(0), uv.getX(1)];
    const [v0, v1] = [uv.getY(0), uv.getY(2)];
    const g = ball(0.5, 30);
    const at = g.getAttribute("position");
    const to = g.getAttribute("uv");
    for (let i = 0; i < at.count; i += 1)
      to.setXY(
        i,
        u0 + (u1 - u0) * (at.getX(i) + 0.5),
        v0 + (v1 - v0) * (at.getY(i) + 0.5)
      );
    c.add(g, "#ffffff", paper, { size: [p.w, p.h, 0.02], print: inner.print });
    c.add(ring(0.5, wide / p.w), color, stuff, { size: [p.w, p.h, p.w * 0.8] });
  } else {
    c.add(inner.g, "#ffffff", paper, {
      at: [0, -p.h / 2, 0.012],
      print: inner.print,
    });
    const [ow, oh] = [p.w + card * 2, p.h + card * 2];
    if (card)
      c.add(block(ow, oh, 0.01, 0.001), "#efe4c8", paper, {
        at: [0, -oh / 2, 0.002],
      });
    if (!wide)
      for (const s of [-1, 1])
        c.add(ball(0.018, 8), color, stuff, {
          at: [s * (ow / 2 - 0.03), oh / 2 - 0.03, 0.02],
        });
    for (const s of wide ? [-1, 1] : []) {
      c.add(block(ow + wide * 2, wide, 0.045, 0.014), color, stuff, {
        at: [0, s * (oh / 2 + wide / 2) - wide / 2, 0],
      });
      c.add(block(wide, oh + wide, 0.045, 0.014), color, stuff, {
        at: [s * (ow / 2 + wide / 2), -oh / 2 - wide / 2, 0],
      });
    }
    // The cord it hangs by, where there is a nail.
    if (wide && p.z === undefined) {
      const top = oh / 2 + wide;
      c.add(
        tube(
          [
            [-ow * 0.3, top - 0.01, -0.012],
            [0, top + 0.1, -0.012],
            [ow * 0.3, top - 0.01, -0.012],
          ],
          0.005,
          2,
          4
        ),
        "#3a2a22",
        paper
      );
      c.add(ball(0.014, 7), "#cfa14e", brass, { at: [0, top + 0.1, 0] });
    }
  }
  onto.take(c, {
    at: [p.x, p.y, p.z ?? BACK + 0.045],
    turn: [0, 0, p.tilt ?? 0],
  });
}
