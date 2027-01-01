import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, Mesh,
  MeshStandardMaterial, Scene, Sprite, SpriteMaterial, type Object3D,
} from "three";
import { KINDS } from "@/lib/tattletale/kinds";
import type { KindId, Round } from "@/lib/tattletale/types";
import { BACK, bodyPoint, floorY, FRONT, linkPoint, TALL, thingPoint } from "./layout";

const EMOJI: Record<KindId, string> = {
  chair: "🪑", lamp: "💡", teapot: "🫖", umbrellas: "☂️", plant: "🪴", teddy: "🧸", stool: "🪵", bin: "🗑️",
  clock: "⏰", books: "📚", duck: "🦆", cushion: "🟪", vase: "🏺", boots: "👢", pumpkin: "🎃", cello: "🎻",
  hatstand: "🎩", globe: "🌍", can: "🚿", dummy: "👗", horse: "🐴", gramophone: "📯", wool: "🧶", broom: "🧹",
};
export const emojiOf = (k: KindId) => EMOJI[k];
const sprite = (text: string) => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.font = "96px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 64, 70);
  return new Sprite(new SpriteMaterial({ map: new CanvasTexture(c) }));
};
const box = (w: number, h: number, d: number, color: string) =>
  new Mesh(new BoxGeometry(w, h, d).translate(0, h / 2, 0), new MeshStandardMaterial({ color }));

/** The rules, in boxes: for trying them out. */
export class Grey {
  readonly scene = new Scene();
  private readonly moving = new Group();
  private things = new Map<number, Object3D>();
  private kid = new Group();
  private gran = new Group();
  private dog = new Group();
  private guise: { kind: KindId; o: Object3D } | null = null;
  private doors: Mesh[] = [];
  private prints = new Group();
  private extra = new Group();

  constructor() {
    this.scene.background = new Color("#101a30");
    this.scene.add(new AmbientLight("#fff", 1.4));
    const sun = new DirectionalLight("#fff", 1.6);
    sun.position.set(-4, 8, 12);
    this.scene.add(sun, this.moving, this.prints, this.extra);
  }
  prop(kind: KindId): Object3D {
    const k = KINDS[kind];
    const g = new Group();
    g.add(box(k.half * 2, k.tall, 0.35, "#b9905f"));
    const s = sprite(EMOJI[kind]);
    s.scale.setScalar(Math.max(0.5, k.half * 2)); s.position.set(0, k.tall * 0.6, 0.3);
    g.add(s);
    return g;
  }
  open(r: Round): void {
    this.moving.clear(); this.things.clear(); this.prints.clear(); this.extra.clear(); this.doors = [];
    const tints = ["#6b4a3a", "#8a7a4a", "#5f3b46", "#3f5a52", "#4a6a7a", "#5b4a6a", "#6a4a5a", "#4a5f7a", "#54483c"];
    r.house.rooms.forEach((o, i) => {
      const w = o.x1 - o.x0;
      const wall = box(w - 0.06, TALL, 0.1, tints[i]); wall.position.set((o.x0 + o.x1) / 2, floorY(o.f), BACK);
      const slab = box(w, 0.18, FRONT - BACK, "#3a2c22"); slab.position.set((o.x0 + o.x1) / 2, floorY(o.f) - 0.18, (FRONT + BACK) / 2);
      this.extra.add(wall, slab);
    });
    for (const s of r.house.surfaces) { const t = box(s.x1 - s.x0, s.y, 0.6, "#70543a"); t.position.set((s.x0 + s.x1) / 2, floorY(s.f), -1.05); this.extra.add(t); }
    for (const s of r.house.spots) { const t = box(0.8, s.kind === "bed" ? 0.4 : s.kind === "sofa" ? 0.9 : 1.8, 0.1, "#a33b52"); t.position.set(s.x, floorY(s.f), -0.7); this.extra.add(t); }
    for (const l of r.house.links) for (let i = 0; i <= 12; i += 1) {
      const v = linkPoint(l, i / 12, { x: 0, y: 0, z: 0 });
      const t = box(0.2, 0.08, 0.5, l.kind === "slide" ? "#d9b23c" : l.kind === "secret" ? "#111" : "#a98a62");
      t.position.set(v.x, v.y - 0.08, v.z - (l.kind === "secret" ? 0.6 : 0)); if (l.kind !== "secret") this.extra.add(t);
    }
    for (const s of r.spills) { const t = box(0.5, 0.02, 0.5, s.kind === "mud" ? "#3b2413" : "#fff"); t.position.set(s.x, floorY(s.f), 0.5); this.extra.add(t); }
    const clock = box(0.55, 2.1, 0.3, "#d8b15a"); clock.position.set(r.house.clock.x, floorY(0), -1.1); this.extra.add(clock);
    const toy = sprite("🐭"); toy.scale.setScalar(0.35); toy.position.set(r.toy.x, floorY(r.toy.f) + 0.18, 0.3); this.extra.add(toy);
    r.house.doors.forEach((d) => { const m = box(0.08, 1.95, 1.1, "#c9c0a8"); m.position.set(d.x, floorY(d.f), 0); this.doors.push(m); this.extra.add(m); });
    for (const t of r.things) { const o = this.prop(t.kind); this.things.set(t.key, o); this.moving.add(o); }
    this.kid = new Group(); this.kid.add(box(0.42, 0.75, 0.3, "#f2c230")); const head = box(0.4, 0.36, 0.34, "#f0c8a0"); head.position.y = 0.75; this.kid.add(head);
    this.gran = new Group(); this.gran.add(box(0.7, 1.15, 0.5, "#8a3b7a")); const gh = box(0.5, 0.45, 0.45, "#e8c0a0"); gh.position.y = 1.15; const nose = box(0.16, 0.12, 0.12, "#d88"); nose.position.set(0.3, 1.3, 0); this.gran.add(gh, nose);
    this.dog = new Group(); const ds = sprite("🐕"); ds.scale.setScalar(0.7); ds.position.y = 0.35; this.dog.add(ds);
    this.moving.add(this.kid, this.gran, this.dog);
    if (r.ball) { const b = sprite("🎾"); b.scale.setScalar(0.3); b.name = "ball"; this.moving.add(b); }
    this.guise = null;
  }
  sync(r: Round, time: number): void {
    const v = { x: 0, y: 0, z: 0 };
    for (const t of r.things) { const o = this.things.get(t.key)!; thingPoint(r.house, t.kind, t, v); o.position.set(v.x, v.y, v.z); (o.children[1] as Sprite).material.opacity = KINDS[t.kind].isLight && !t.isLit ? 0.35 : 1; }
    const { kid, gran } = r;
    if (this.guise && this.guise.kind !== kid.as) { this.moving.remove(this.guise.o); this.guise = null; }
    if (kid.as && !this.guise) { const o = this.prop(kid.as); this.guise = { kind: kid.as, o }; this.moving.add(o); if (KINDS[kid.as].isLight) (o.children[1] as Sprite).material.opacity = 0.35; }
    this.kid.visible = !kid.as && !kid.spot;
    bodyPoint(r.house, kid.at, v); this.kid.position.set(v.x, v.y + (kid.isMoving ? Math.abs(Math.sin(time * 12)) * 0.08 : 0), v.z); this.kid.rotation.y = kid.at.face * 0.5;
    if (this.guise) { thingPoint(r.house, kid.as, kid.at, v); const sh = kid.giggle * 0.05; this.guise.o.position.set(v.x + Math.sin(time * 50) * sh, v.y + (kid.isMoving ? Math.abs(Math.sin(time * 14)) * 0.1 : 0), v.z); this.guise.o.rotation.z = Math.sin(time * 14) * (kid.isMoving ? 0.1 : 0); }
    bodyPoint(r.house, gran.at, v); this.gran.position.set(v.x, v.y, v.z); this.gran.rotation.y = gran.at.face > 0 ? 0 : Math.PI;
    const d = gran.doing; this.gran.rotation.z = d.do === "lean" ? -0.25 * gran.at.face : 0; this.gran.scale.y = d.do === "use" ? 0.85 + Math.sin(time * 6) * 0.05 : d.do === "gasp" ? 1.15 : 1;
    this.dog.visible = Boolean(r.dog); if (r.dog) { bodyPoint(r.house, r.dog.at, v); this.dog.position.set(v.x, v.y, v.z + 0.1); this.dog.rotation.z = 0; this.dog.scale.setScalar(r.dog.isWagging ? 1 + Math.sin(time * 20) * 0.08 : 1); }
    const ball = this.moving.getObjectByName("ball"); if (ball && r.ball) ball.position.set(r.ball.x, floorY(r.ball.f) + 0.15, 0.1);
    r.doors.forEach((s, i) => { this.doors[i].scale.z = s.isOpen || s.swing > 0 ? 0.15 : 1; this.doors[i].position.z = s.isOpen || s.swing > 0 ? -1.2 : 0; });
    while (this.prints.children.length < r.prints.length) { const p = r.prints[this.prints.children.length]; const m = box(0.16, 0.02, 0.1, p.kind === "mud" ? "#3b2413" : "#fff"); m.position.set(p.x, floorY(p.f) + 0.01, 0.5); this.prints.add(m); }
  }
}
