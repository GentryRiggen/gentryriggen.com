import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type BufferGeometry,
  type ShaderMaterial,
} from "three";
import type { Bubble, KindId } from "@/lib/tattletale/types";
import { KINDS } from "@/lib/tattletale/kinds";
import { Craft, paper } from "../craft/mesh";
import { egg, melt, sculpt } from "../craft/sculpt";
import { OVER } from "../craft/stuff";

/**
 * What Gran is thinking, on a cloud cut out of paper over her head: the thing
 * itself, very small, and a mark beside it. No words to read.
 */

export interface Props {
  thing(kind: KindId): Mesh<BufferGeometry, ShaderMaterial>;
  piece(craft: Craft): Mesh<BufferGeometry, ShaderMaterial>;
  /** Small models for what is not a thing: prints, a dog, a door, curtains. */
  icon(name: string): Mesh<BufferGeometry, ShaderMaterial> | null;
}

const INK = "#2f1d18";
let ink = "Georgia, serif";
/** The letters she thinks in. */
export const setInk = (family: string): void => {
  ink = family;
};
const SHEET = new PlaneGeometry(0.42, 0.42);
const marks = new Map<string, MeshBasicMaterial>();

/** A mark in ink: letters in the game's own hand. */
function mark(text: string, color = INK): Mesh {
  const key = text + color;
  let m = marks.get(key);
  if (!m) {
    const c = document.createElement("canvas");
    c.width = 128 * Math.max(1, text.length * 0.72);
    c.height = 128;
    const g = c.getContext("2d")!;
    const family = ink;
    g.fillStyle = color;
    g.strokeStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (text === "→" || text === "←" || text === "↔") {
      g.lineWidth = 15;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(22, 66);
      g.lineTo(106, 62);
      if (text !== "←") {
        g.moveTo(80, 34);
        g.lineTo(108, 62);
        g.lineTo(82, 94);
      }
      if (text !== "→") {
        g.moveTo(48, 36);
        g.lineTo(20, 66);
        g.lineTo(50, 94);
      }
      g.stroke();
    } else if (text === "×") {
      g.lineWidth = 17;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(28, 28);
      g.lineTo(100, 100);
      g.moveTo(100, 26);
      g.lineTo(28, 102);
      g.stroke();
    } else if (text === "↻") {
      g.lineWidth = 14;
      g.lineCap = "round";
      g.beginPath();
      g.arc(64, 66, 36, -0.9, 4.2);
      g.stroke();
      g.beginPath();
      g.moveTo(34, 14);
      g.lineTo(44, 38);
      g.lineTo(18, 46);
      g.stroke();
    } else if (text === ")))") {
      g.lineWidth = 13;
      g.lineCap = "round";
      for (const r of [22, 48, 74]) {
        g.beginPath();
        g.arc(c.width * 0.2, 64, r, -0.75, 0.75);
        g.stroke();
      }
    } else {
      g.font = `900 104px ${family}`;
      g.fillText(text, c.width / 2, 70);
    }
    const t = new CanvasTexture(c);
    t.colorSpace = "srgb";
    t.anisotropy = 4;
    m = new MeshBasicMaterial({
      map: t,
      ...OVER,
      toneMapped: false,
    });
    m.userData.w = c.width / 128;
    marks.set(key, m);
  }
  const w = m.userData.w as number;
  const o = new Mesh(SHEET, m);
  o.scale.set(w, 1, 1);
  o.userData.wide = 0.3 * w;
  o.renderOrder = 6;
  return o;
}

const ICON: Partial<Record<Bubble["clue"], string>> = {
  prints: "prints",
  dog: "dog",
  door: "door",
  feet: "prints",
};

export class ThoughtCloud {
  readonly group = new Group();
  private readonly inside = new Group();
  /** What the small things are made of, this time. */
  private readonly lent: ShaderMaterial[] = [];
  private readonly cloud: Mesh;
  private readonly dots: Mesh;
  private now = "";
  private pop = 0;
  /** Bigger on a small screen, or it can't be read. */
  size = 1;
  private wide = 1;

  constructor(private readonly props: Props) {
    const puff = melt(
      0.06,
      egg(0, 0, 0, 0.5, 0.32, 0.03),
      egg(-0.36, -0.06, 0, 0.26, 0.23, 0.03),
      egg(0.36, -0.05, 0, 0.27, 0.24, 0.03),
      egg(-0.17, 0.14, 0, 0.26, 0.24, 0.03),
      egg(0.2, 0.15, 0, 0.25, 0.22, 0.03)
    );
    this.cloud = props.piece(
      new Craft().add(
        sculpt(puff, [-0.7, -0.4, -0.06, 0.7, 0.45, 0.06], 0.026),
        "#fbf3df",
        paper
      )
    );
    this.dots = props.piece(
      new Craft()
        .add(
          sculpt(
            egg(0, 0, 0, 0.085, 0.07, 0.02),
            [-0.1, -0.1, -0.04, 0.1, 0.1, 0.04],
            0.016
          ),
          "#fbf3df",
          paper,
          { at: [0.1, -0.44, 0] }
        )
        .add(
          sculpt(
            egg(0, 0, 0, 0.05, 0.043, 0.02),
            [-0.1, -0.1, -0.04, 0.1, 0.1, 0.04],
            0.013
          ),
          "#fbf3df",
          paper,
          { at: [0.02, -0.57, 0] }
        )
    );
    for (const m of [this.cloud, this.dots]) {
      (
        m as Mesh<BufferGeometry, ShaderMaterial>
      ).material.uniforms.uLift.value = 1.25;
      m.castShadow = false;
      m.receiveShadow = false;
    }
    this.inside.position.z = 0.07;
    this.group.add(this.cloud, this.dots, this.inside);
    this.group.visible = false;
  }

  private build(b: Bubble): void {
    for (const m of this.lent) m.dispose();
    this.lent.length = 0;
    this.inside.clear();
    const row: { o: Mesh; w: number }[] = [];
    const put = (o: Mesh, w = (o.userData.wide as number | undefined) ?? 0.3) =>
      row.push({ o, w });
    const small = (
      o: Mesh<BufferGeometry, ShaderMaterial> | null,
      tall: number,
      half: number
    ) => {
      if (!o) return;
      this.lent.push(o.material);
      const s = Math.min(0.42 / tall, 0.25 / half);
      o.scale.set(s, s, s * 0.35);
      o.position.y = (-tall * s) / 2;
      // Its back stands on the cloud, or a chair's would sink into the paper.
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      o.position.z = -(o.geometry.boundingBox?.min.z ?? 0) * s * 0.35;
      o.castShadow = false;
      o.receiveShadow = false;
      o.material.uniforms.uLift.value = 1.15;
      const g = new Mesh();
      g.add(o);
      put(g, half * s * 2 + 0.06);
    };
    const thing = b.thing && KINDS[b.thing];
    if (b.clue === "many" && b.count) put(mark(String(b.count)));
    const icon = ICON[b.clue];
    if (icon)
      small(
        this.props.icon(icon),
        icon === "door" ? 2 : 0.5,
        icon === "door" ? 0.5 : 0.35
      );
    if (b.clue === "noise") put(mark(")))"));
    if (b.clue === "giggle") put(mark("hee!"));
    if (b.thing && thing) {
      small(this.props.thing(b.thing), thing.tall, thing.half);
      if (b.clue === "doubt") {
        const x = mark("×", "#b3322c");
        x.position.set(0, 0, 0.14);
        x.scale.setScalar(1.15);
        row[row.length - 1].o.add(x);
      }
    } else if (b.spot) small(this.props.icon(b.spot), 1.9, 0.5);
    const sign: Partial<Record<Bubble["clue"], string>> = {
      many: "?",
      wrong: "?",
      moved: "↔",
      again: "↻",
      place: "?",
      hunch: "?",
      aha: "!",
      oops: "…",
      huh: "?",
      lost: "?",
      feet: "!",
      sea: "≈?",
      stir: "!",
      doubt: b.thing ? "" : "×",
    };
    const s = sign[b.clue];
    if (s) put(mark(s, b.clue === "aha" ? "#b3322c" : INK));
    if (b.way) put(mark(b.way > 0 ? "→" : "←", "#b3322c"));
    const all = row.reduce((a, c) => a + c.w, 0) + (row.length - 1) * 0.04;
    let x = -all / 2;
    for (const c of row) {
      c.o.position.x = x + c.w / 2;
      x += c.w + 0.04;
      this.inside.add(c.o);
    }
    this.wide = Math.max(0.74, (all + 0.28) / 1.14);
    this.cloud.scale.set(this.wide, 1, 1);
  }

  /** Half as wide as the paper is now, for what has to go behind it. */
  get half(): number {
    return 0.64 * this.wide * this.size;
  }

  /** Each picture; `side` is where the dots lead. */
  step(b: Bubble | null, side: number): void {
    const show = b && b.clue !== "look" && b.clue !== "use" ? b : null;
    const key = show
      ? `${show.clue}${show.thing}${show.spot}${show.count}${show.way}${show.until}`
      : "";
    if (key !== this.now) {
      this.now = key;
      if (show) {
        this.build(show);
        this.pop = 0;
      }
    }
    this.pop = show
      ? Math.min(1, this.pop + 0.34)
      : Math.max(0, this.pop - 0.34);
    this.group.visible = this.pop > 0;
    const k = this.pop;
    this.group.scale.setScalar(
      this.size * (show ? (k < 0.9 ? 0.4 + k * 0.75 : 1) : k)
    );
    this.dots.scale.x = side;
    this.group.rotation.z = Math.sin(this.pop * 9) * 0.03;
  }
}
