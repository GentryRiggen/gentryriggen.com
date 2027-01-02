import {
  Color,
  DirectionalLight,
  FrontSide,
  Group,
  MathUtils,
  Mesh,
  type Object3D,
  Scene,
  type BufferGeometry,
  type DataArrayTexture,
  type IUniform,
  type ShaderMaterial,
  type Vector4,
} from "three";
import { aimOf } from "@/lib/tattletale/gran/aim";
import { BALL } from "@/lib/tattletale/kid";
import { KINDS } from "@/lib/tattletale/kinds";
import { roomAt } from "@/lib/tattletale/house/space";
import type {
  House,
  KindId,
  Own,
  Round,
  RoundEvent,
  Seat,
  Spill,
  SpotKind,
} from "@/lib/tattletale/types";
import {
  ball,
  block,
  clay,
  Craft,
  felt,
  paint,
  rod,
  wood,
} from "../craft/mesh";
import { drawPrints } from "../craft/prints";
import { egg, limb, melt, sculpt } from "../craft/sculpt";
import {
  buildGlows,
  buildHalo,
  buildMotes,
  buildSky,
  buildSmoke,
  buildSnow,
} from "../craft/sky";
import {
  edgeOf,
  LAMPS,
  makeSet,
  printTexture,
  stuffOf,
  type Set3,
} from "../craft/stuff";
import {
  Bits,
  buildBall,
  buildMouse,
  buildPrint,
  buildSpill,
} from "../models/bits";
import { buildCurtain, buildDoor, buildKettle } from "../models/house";
import { buildCover } from "../models/covers";
import type { Live } from "../models/boat/live";
import { type Dress, dressOf } from "../models/dress";
import { MODELS, type Model } from "../models/things";
import { ThoughtCloud } from "./bubble";
import { Cast, TWOS } from "./cast";
import type { Eye } from "./eye";
import type { Mode } from "./Game";
import {
  floorY,
  FRONT,
  TALL,
  thingPoint,
  youPoint,
  Z_WALK,
  Z_WALL,
} from "./layout";
import { KidPuppet, waiting } from "../puppets/kid";
import { Weather } from "./weather";

/** The film set: the house, what is in it, everybody, and the light. */

/** How much lamplight hangs in the air. */
const AIR = 0.017;

/** The lens the dots in the air were measured with. */
const LENS = Math.tan((19 * Math.PI) / 360);

const grey = new Color();
/** What she is after. */
const HERS = new Color("#ff8158");

type Stuffed = Mesh<BufferGeometry, ShaderMaterial>;

/** In CSS pixels: as far down as the signs and words at the top go. */
const OVERHEAD = 66;

/** These are rocked, and the others pulled aside. */
const STANDS: ReadonlySet<SpotKind> = new Set([
  "screen",
  "sacks",
  "armchair",
  "den",
  "theatre",
  "counter",
]);

interface Veil {
  id: string;
  kind: SpotKind;
  x: number;
  mesh: Stuffed;
  /** How far it is pulled aside or stirred. */
  stir: number;
}

export class Look {
  readonly scene = new Scene();
  readonly set: Set3;
  private readonly dress: Dress;
  private readonly prints: DataArrayTexture;
  private readonly models = new Map<
    KindId,
    { geometry: BufferGeometry; model: Omit<Model, "craft"> }
  >();
  private readonly icons = new Map<string, BufferGeometry>();
  private readonly moving = new Group();
  readonly things = new Map<number, Stuffed>();
  /** The world that the house stands in. */
  private readonly outside: Stuffed;
  readonly weather: Weather;
  /** What moves by itself, out of doors. */
  private readonly live: Live;
  private readonly dots: IUniform = { value: 1 };
  private tall = 1;
  private aside = 0;
  /** The front part of each room, which slides out once you go in. */
  private readonly fores: Stuffed[];
  /** What has backs, which are only drawn from inside a room. */
  private readonly set3: Stuffed[] = [];
  /** How far the picture leans, in radians. */
  lean = 0;
  private readonly motes: ReturnType<typeof buildMotes>;
  /** Gran's lantern: the room it lights, and how far up it is turned. */
  private readonly hers = { room: -1, power: 0 };
  /** Dust, and light hanging in the air. */
  isRich = true;
  readonly key = new DirectionalLight("#ffffff", 1);
  readonly cast: Cast;
  readonly bits: Bits;
  readonly cloud: ThoughtCloud;
  private readonly doors: { mesh: Stuffed; open: number; at: number }[] = [];
  private readonly veils: Veil[] = [];
  private readonly clock = {
    hour: new Group(),
    minute: new Group(),
    bob: new Group(),
  };
  private readonly home: Stuffed[] = [];
  private readonly kettle = { group: new Group(), lid: new Group() };
  private readonly halo = buildHalo(new Color("#ffb64a"), 3.4);
  private readonly feet = new Group();
  private readonly footprints: Partial<Record<Spill["kind"], Stuffed>> = {};
  private readonly spills: Record<Spill["kind"], Stuffed>;
  private readonly mouse: Stuffed;
  private readonly ball: Stuffed;
  private mouseSquash = 0;
  private tick = -1;
  private time = 0;
  /** The line of light round whatever she is about to touch. */
  private edge: Stuffed | null = null;
  private lit: Stuffed[] = [];
  private isShown = false;
  private isIn = false;
  /** What it would look like there: see-through, and true to size. */
  ghost: { kind: Own; seat: Seat } | null = null;
  private seen: { kind: Own; mesh: Object3D; made: Stuffed[] } | null = null;
  /** Poses so far: the film's own count of pictures. */
  frame = 0;

  constructor(readonly house: House) {
    const dress = dressOf(house);
    this.dress = dress;
    this.weather = new Weather(dress.skies);
    this.prints = printTexture((dress.prints ?? drawPrints)());
    const air = this.weather.uniforms;
    this.set = makeSet(house, this.prints, air, dress.cut, dress.pools);
    this.live = dress.live
      ? dress.live({
          piece: (c, as) => this.piece(c, as),
          air,
          scale: this.dots,
          set: this.set.uniforms,
        })
      : this.garden(dress, air);
    this.scene.add(this.live.group, this.moving, this.feet);
    this.motes = buildMotes(
      house.rooms.map((room) => {
        const p = dress.pendants[room.id];
        return [p.x, floorY(room.f) + TALL - p.drop - 0.3, 0.3] as const;
      }),
      air,
      this.dots
    );
    this.scene.add(this.motes.points);
    this.outside = this.piece(dress.outside(), "set");
    const { solid, soft, fores } = dress.build(house);
    this.fores = fores.map((c) => {
      const m = new Mesh(c.done(0.002), stuffOf(this.set, { isFore: true }));
      m.visible = false;
      m.receiveShadow = true;
      return m;
    });
    this.scene.add(
      this.piece(solid, "set"),
      this.piece(soft, "cloth"),
      ...this.fores,
      this.outside
    );
    this.bits = new Bits(stuffOf(this.set));
    this.cast = new Cast(house, {
      make: (c) => this.piece(c),
      thing: (k) => this.thing(k),
      model: (k) => this.model(k),
      things: this.things,
      bits: this.bits,
    });
    this.cloud = new ThoughtCloud({
      thing: (k) => this.thing(k),
      piece: (c) => this.piece(c),
      icon: (n) => this.icon(n),
    });
    this.scene.add(this.cast.group, this.bits.group, this.cloud.group);
    this.mouse = this.piece(buildMouse());
    this.ball = this.piece(buildBall());
    this.spills = {
      mud: this.piece(buildSpill("mud")),
      flour: this.piece(buildSpill("flour")),
      water: this.piece(buildSpill("water")),
    };
    this.scene.add(this.mouse, this.ball, ...Object.values(this.spills));
    this.fit();
    const k = this.key;
    k.position.set(9.1 - 13, 4.5 + 19, 20);
    k.target.position.set(9.1, 4.2, 0);
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    Object.assign(k.shadow.camera, {
      left: -14,
      right: 14,
      top: 9,
      bottom: -9,
      near: 4,
      far: 52,
    });
    k.shadow.bias = -0.0006;
    k.shadow.normalBias = 0.02;
    k.shadow.radius = 3;
    this.scene.add(k, k.target);
  }

  /** Gran's sky, and the snow. */
  private garden(dress: Dress, air: Readonly<Record<string, IUniform>>): Live {
    const group = new Group();
    const snow = buildSnow(1100, air);
    snow.uniforms.uScale = this.dots;
    (snow.points.material as ShaderMaterial).uniforms.uScale = this.dots;
    group.add(
      buildSky(air),
      buildSmoke(dress.pots, air, this.dots),
      buildGlows(dress.glows, air, this.dots),
      snow.points
    );
    return {
      group,
      step: () => {},
      swung: () => 0,
      goPlain: () => snow.points.geometry.setDrawRange(0, 420),
    };
  }

  /** What is part of the house, and moves. */
  private fit(): void {
    for (const d of this.house.doors) {
      const mesh = this.piece(this.dress.door(d.f));
      mesh.position.set(d.x, floorY(d.f) + 0.01, 0.01);
      this.scene.add(mesh);
      this.doors.push({ mesh, open: 0, at: this.dress.opens[d.id] ?? 0.62 });
    }
    for (const s of this.house.spots) {
      const y = floorY(s.f);
      const c = this.dress.cover(s);
      if (!c) continue;
      const m = this.piece(c.craft, "cloth");
      const x = s.x + c.at[0];
      m.position.set(x, y + c.at[1], c.at[2]);
      this.scene.add(m);
      this.veils.push({
        id: s.id,
        kind: s.kind,
        x,
        mesh: m,
        stir: 0,
      });
    }
    const { clock } = this.house;
    const at = (p: readonly [number, number, number]) =>
      [clock.x + p[0], floorY(clock.f) + p[1], p[2]] as const;
    for (const { craft, at: p, as } of this.dress.home()) {
      const mesh = this.piece(craft);
      // Whatever lights up when you may run home.
      if (as === "body" || (as === "bob" && this.house.home === "bell"))
        this.home.push(mesh);
      const o = as === "body" ? mesh : this.clock[as];
      if (o !== mesh) o.add(mesh);
      o.position.set(...at(p));
      this.scene.add(o);
    }
    this.halo.position.set(...at(this.dress.halo));
    this.scene.add(this.halo);
    const k = buildKettle();
    this.kettle.group.add(this.piece(k.body));
    this.kettle.lid.add(this.piece(k.lid));
    this.kettle.lid.position.y = 0.2;
    this.kettle.group.add(this.kettle.lid);
    const { kettle } = this.dress;
    this.kettle.group.position.set(
      kettle.x,
      floorY(kettle.f) + kettle.y,
      Z_WALL
    );
    this.scene.add(this.kettle.group);
  }

  piece(craft: Craft, as: "thing" | "set" | "cloth" = "thing"): Stuffed {
    const m = new Mesh(
      craft.done(as === "thing" ? 0.002 : 0.006, as === "set"),
      stuffOf(this.set, { isDouble: as === "cloth" })
    );
    if (as === "set") {
      m.material.shadowSide = FrontSide;
      this.set3.push(m);
    }
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  private icon(name: string): Stuffed | null {
    let g = this.icons.get(name);
    if (!g) {
      const c = new Craft();
      if (name === "prints")
        // The soles of two small boots, as they'd be seen from above.
        c.add(
          sculpt(
            melt(
              0.004,
              ...[
                [-0.15, 0.13],
                [0.13, 0.33],
              ].flatMap(([x, y]) => [
                egg(x + 0.06, y, 0, 0.13, 0.085, 0.03),
                egg(x - 0.13, y, 0, 0.065, 0.065, 0.03),
              ])
            ),
            [-0.42, 0, -0.05, 0.42, 0.5, 0.05],
            0.017
          ),
          "#4a3428",
          clay
        );
      else if (name === "door") c.take(buildDoor(0), { at: [-0.5, 0, 0] });
      else if (name === "dog") {
        const coat = "#c98a4a";
        c.add(
          sculpt(
            melt(
              0.03,
              limb(-0.2, 0.24, 0, 0.085, 0.14, 0.25, 0, 0.09),
              limb(0.15, 0.27, 0, 0.07, 0.25, 0.39, 0, 0.065),
              egg(0.27, 0.4, 0, 0.085, 0.075, 0.07),
              egg(0.37, 0.375, 0, 0.06, 0.04, 0.045),
              limb(-0.2, 0.2, 0, 0.04, -0.21, 0.04, 0, 0.034),
              limb(0.13, 0.2, 0, 0.04, 0.13, 0.04, 0, 0.034),
              limb(-0.27, 0.27, 0, 0.028, -0.36, 0.42, 0, 0.018)
            ),
            [-0.42, -0.02, -0.12, 0.46, 0.5, 0.12],
            0.019
          ),
          coat,
          felt
        )
          .add(
            sculpt(
              egg(0.2, 0.35, 0.09, 0.05, 0.095, 0.03),
              [0.1, 0.2, 0.03, 0.3, 0.48, 0.14],
              0.014
            ),
            "#8a4f27",
            felt
          )
          .add(ball(0.022, 10), "#1c1310", paint, { at: [0.43, 0.385, 0] })
          .add(ball(0.014, 10), "#1c1310", paint, { at: [0.3, 0.42, 0.068] });
      } else {
        const v = buildCurtain(name) ?? buildCover(name as SpotKind);
        if (v) c.take(v.craft);
        else if (name === "table") {
          c.add(block(1, 0.07, 0.5, 0.02), "#a8683a", wood, {
            at: [0, 1.1, 0],
          });
          for (const x of [-0.4, 0.4])
            c.add(rod(0.05, 0.035, 1.1, 8), "#8a5230", wood, { at: [x, 0, 0] });
        } else if (name === "sofa")
          c.take(MODELS.cushion().craft, { size: 3.4 });
      }
      g = c.done(0);
      this.icons.set(name, g);
    }
    return new Mesh(g, stuffOf(this.set, { isDouble: true }));
  }

  model(kind: KindId) {
    let o = this.models.get(kind);
    if (!o) {
      const { craft, ...rest } = MODELS[kind]();
      o = { geometry: craft.done(0.004), model: rest };
      this.models.set(kind, o);
    }
    return o;
  }

  thing(kind: KindId): Mesh<BufferGeometry, ShaderMaterial> {
    const m = new Mesh(this.model(kind).geometry, stuffOf(this.set));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  open(r: Round): void {
    for (const o of this.things.values()) o.material.dispose();
    this.edge?.material.dispose();
    this.edge = null;
    this.lit = [];
    this.moving.clear();
    this.things.clear();
    this.feet.clear();
    this.bits.clear();
    for (const t of r.things) {
      const o = this.thing(t.kind);
      this.things.set(t.key, o);
      this.moving.add(o);
    }
    for (const kind of ["mud", "flour", "water"] as const) {
      const at = r.spills.find((o) => o.kind === kind);
      this.spills[kind].visible = Boolean(at);
      if (at) this.spills[kind].position.set(at.x, floorY(at.f) + 0.025, 0.5);
    }
    this.cast.open(r);
    this.tick = -1;
  }

  /** What is seen of what just happened. */
  hear(events: readonly RoundEvent[], r: Round): void {
    const { bits, time } = this;
    const at = (
      p: { f: number; x: number },
      y = 0.1,
      z = Z_WALK
    ): [number, number, number] => [p.x, floorY(p.f) + y, z];
    for (const e of events) {
      if (e.is === "fold") {
        this.cast.fold(time);
        bits.send("snips", at(r.kid.at, 0.5, 0.1), 12, 1.5, time, 0.6);
      } else if (e.is === "pass") {
        this.cast.cheer(time);
      } else if (e.is === "lift" || e.is === "put")
        bits.send("dust", at(e.at, 0.1), 3, 0.5, time, 0.5);
      else if (e.is === "splat") bits.send("dust", at(e.at), 5, 0.6, time, 0.6);
      else if (e.is === "step" && e.gait === "run")
        bits.send("dust", at(e.at, 0.05), 1, 0.3, time, 0.45, 0.8);
      else if (e.is === "gasp" || e.is === "tag")
        bits.send("star", at(e.at, 0.9), 8, 1.9, time, 0.7);
      else if (e.is === "slide")
        bits.send("star", at(e.at, 0.3), 3, 1, time, 0.6);
      else if (e.is === "squeak") this.mouseSquash = 1;
      else if (e.is === "over" && e.how !== "caught")
        bits.send("snips", at(r.kid.at, 1.1), 26, 2.6, time, 1.5, 1.2);
    }
  }

  private light(r: Round): void {
    const doing = r.gran.doing;
    const fiddled = doing.do === "use" ? doing.key : -1;
    const at = this.set.uniforms.uLampAt.value as Vector4[];
    const color = this.set.uniforms.uLampColor.value as Color[];
    const bounce = this.set.uniforms.uBounce.value as Color[];
    this.house.rooms.forEach((room, i) => {
      const p = this.dress.pendants[room.id];
      const big = Math.max(0.75, Math.min(1.25, (room.x1 - room.x0) / 5));
      at[i * LAMPS].set(
        p.x + this.live.swung(room.id),
        floorY(room.f) + TALL - p.drop - 0.25,
        0.35,
        0.36 / big
      );
      color[i * LAMPS]
        .set(p.color)
        .multiplyScalar(1.25 * big * this.weather.flicker);
      let power = 0.55;
      let j = 1;
      const more = this.dress.lanterns[room.id];
      if (more) {
        at[i * LAMPS + j].set(more.x, more.y, more.z, 0.42);
        color[i * LAMPS + j]
          .set(more.color)
          .multiplyScalar(more.much * this.weather.flicker);
        power += more.much * 0.3;
        j += 1;
      }
      for (const t of r.things) {
        if (
          !KINDS[t.kind].isLight ||
          !t.isLit ||
          t.f !== room.f ||
          t.x < room.x0 ||
          t.x > room.x1 ||
          j >= LAMPS
        )
          continue;
        at[i * LAMPS + j].set(t.x, floorY(t.f) + 1.3, 0.25, 0.55);
        const shake =
          fiddled === t.key && this.cast.flicker < 0
            ? 0.05
            : this.weather.flicker;
        color[i * LAMPS + j].set("#ffa552").multiplyScalar(0.9 * shake);
        power += 0.35;
        j += 1;
      }
      for (; j < LAMPS; j += 1) color[i * LAMPS + j].setScalar(0);
      bounce[i]
        .set(this.dress.bounce[room.id])
        .lerp(grey.set("#a5978a"), 0.35)
        .multiplyScalar(power * 0.66);
    });
  }

  /** It is at her waist, and only ever lights the room she is in. */
  private lantern(r: Round, dt: number): void {
    const { hers } = this;
    const at = this.set.uniforms.uHers.value as Vector4;
    const room = this.house.rooms.indexOf(roomAt(this.house, r.gran.at));
    // From one room to the next it goes behind the wall, and comes up again.
    const isHere = room === hers.room;
    hers.power += ((isHere ? 1 : 0) - hers.power) * (1 - Math.exp(-dt * 14));
    if (!isHere && hers.power < 0.06) hers.room = room;
    const p = this.cast.gran.lanternAt();
    at.set(
      p.x,
      p.y,
      p.z + 0.1,
      hers.power * 0.34 * (1 - (1 - this.weather.flicker) * 2)
    );
    this.set.uniforms.uHersRoom.value = hers.room;
  }

  /** What there is to see of it. */
  get view(): Dress["view"] {
    return this.dress.view;
  }

  /** The boat leans, and the sea stays level. */
  level(eye: Eye): void {
    this.lean = eye.lean;
  }

  /** What the picture is for, just now. */
  mood(mode: Mode): void {
    this.cast.isWaiting = mode === "plan";
    this.isShown = mode === "play";
  }

  /**
   * What she is about to touch, in time to do something about it. Nothing else
   * is ever lit: what could be something, and where, is for you to see.
   */
  private rim(r: Round, time: number, eye: Eye): void {
    const aim = this.isShown ? aimOf(r) : null;
    for (const m of this.lit) m.material.uniforms.uOutline.value = 0;
    this.lit = [];
    if (this.edge) this.edge.visible = false;
    if (aim === null) return;
    const veil = this.veils.find((o) => o.id === aim);
    const thing =
      aim === r.things.length
        ? this.cast.body
        : typeof aim === "number"
          ? this.things.get(aim)
          : null;
    for (const m of [thing, veil?.mesh]) {
      if (!m) continue;
      m.material.uniforms.uMix.value = HERS;
      m.material.uniforms.uOutline.value = 1.25 + Math.sin(time * 7) * 0.35;
      this.lit.push(m);
    }
    if (!thing) return;
    this.edge ??= new Mesh(thing.geometry, edgeOf(HERS));
    const { edge } = this;
    if (edge.parent !== thing) {
      thing.add(edge);
      edge.geometry = thing.geometry;
    }
    edge.visible = true;
    edge.material.uniforms.uWide.value = 1.7 / eye.scale;
    edge.material.uniforms.uPower.value = 0.75 + Math.sin(time * 7) * 0.25;
  }

  private one(kind: KindId) {
    const mesh = this.thing(kind);
    return { mesh, made: [mesh] };
  }

  /** Another you, standing as you stand. */
  you(): { mesh: Object3D; made: Stuffed[] } {
    const made: Stuffed[] = [];
    const puppet = new KidPuppet((c) => {
      const m = this.piece(c);
      made.push(m);
      return m;
    });
    puppet.pose(waiting());
    return { mesh: puppet.root, made };
  }

  private haunt(r: Round, time: number): void {
    const { ghost } = this;
    if (this.seen && this.seen.kind !== ghost?.kind) {
      this.scene.remove(this.seen.mesh);
      for (const m of this.seen.made) m.material.dispose();
      this.seen = null;
    }
    if (!ghost) return;
    if (!this.seen) {
      const { mesh, made } =
        ghost.kind === "me" ? this.you() : this.one(ghost.kind);
      for (const m of made) {
        m.castShadow = false;
        m.material.uniforms.uSee.value = 1;
        m.material.uniforms.uLift.value = 1;
      }
      this.seen = { kind: ghost.kind, mesh, made };
      this.scene.add(mesh);
    }
    const spot =
      ghost.kind === "me" &&
      r.house.spots.find((s) => s.id === ghost.seat.spot);
    const v = { x: 0, y: 0, z: 0 };
    if (spot) youPoint(spot, v);
    else thingPoint(r.house, ghost.seat, v);
    // Before what will hide it, or there would be nothing to see of it.
    if (ghost.seat.spot) v.z = Math.max(v.z, -0.5);
    const { mesh } = this.seen;
    mesh.position.set(v.x, v.y, v.z);
    mesh.rotation.z = Math.sin(time * 3) * 0.02;
  }

  /** In your arms: hugged if it is small, over your hat if it isn't. */
  private carry(r: Round, time: number): void {
    const { carrying: key, at } = r.kid;
    if (key === null) return;
    const o = key === BALL ? this.ball : this.things.get(key);
    if (!o) return;
    const thing = r.things.find((t) => t.key === key);
    const kind = thing ? KINDS[thing.kind] : null;
    const p = this.cast.kid.root.position;
    const sway = Math.sin(time * 2.3) * 0.05;
    if (!kind || kind.size === "small") {
      o.position.set(p.x + at.face * 0.2, p.y + 0.3, p.z + 0.16);
      o.rotation.set(0, 0, sway);
    } else if (kind.tall > 1.3) {
      // The long way round: it would never go through a door standing up.
      const turn = at.face * (Math.PI / 2 - 0.12) + sway;
      o.rotation.set(0, 0, turn);
      o.position.set(
        p.x + Math.sin(turn) * kind.tall * 0.5,
        p.y + 1.24 + kind.half * 0.5,
        p.z
      );
    } else {
      o.position.set(p.x, p.y + 1.06, p.z);
      o.rotation.set(0, 0, sway * 1.6);
    }
  }

  /** Each picture: places every time, poses on twos. */
  sync(r: Round, time: number, dt: number, eye: Eye): boolean {
    this.time = time;
    this.weather.step(time, dt, TWOS);
    this.live.step({
      time,
      dt,
      night: this.weather.night,
      isNow: this.weather.isNew,
      lean: this.lean,
      isCalm: this.weather.isCalm,
    });
    this.weather.isNew = false;
    this.cast.place(r, 1 - Math.exp(-dt * 22));
    const tick = Math.floor(time * TWOS);
    const isPose = tick !== this.tick;
    if (isPose) {
      this.tick = tick;
      this.frame += 1;
      this.pose(r, time);
      this.rim(r, time, eye);
    }
    this.carry(r, time);
    this.haunt(r, time);
    this.lantern(r, dt);
    const air = this.set.uniforms.uAir;
    air.value +=
      ((this.isRich ? AIR : 0) - air.value) * (1 - Math.exp(-dt * 3));
    this.motes.power.value = this.weather.isCalm ? 0 : air.value / AIR;
    const g = this.cast.gran.root.position;
    const size = eye.isInside ? 0.62 : Math.max(0.78, 74 / eye.scale / 0.62);
    const { cloud } = this;
    cloud.group.position.set(
      Math.max(0.9, Math.min(17.4, g.x + this.cast.gran.root.scale.x * 0.16)),
      g.y + 1.66 + 0.5 * size,
      // Before every eave and awning, or they would cut it in two.
      1.9
    );
    cloud.size = size;
    cloud.group.rotation.y = 0;
    if (eye.isInside) this.beside(eye);
    return isPose;
  }

  /** In a room with her: by her head, under the ceiling, turned to you. */
  private beside(eye: Eye): void {
    const g = this.cast.gran.root.position;
    const { group, half } = this.cloud;
    const turn = eye.turn;
    // On whichever side of her there is more room for it.
    const isRight = eye.toScreen(g.x, g.y + 1.5, g.z).x < eye.width * 0.56;
    // A phone held upright has none beside her: over her head, then.
    const isNarrow = eye.aspect < 0.8;
    const wide = isNarrow ? 0.22 : Math.min(0.95, half + 0.42);
    const want = wide * (isRight ? 1 : -1);
    this.aside += (want - this.aside) * 0.12;
    const { aside } = this;
    group.position.set(
      g.x + Math.cos(turn) * aside,
      g.y + (isNarrow ? 2.28 : 1.72),
      g.z - Math.sin(turn) * aside
    );
    group.rotation.y = turn;
    this.intoPicture(eye);
  }

  /**
   * All of the cloud is in the picture, clear of the signs and the words along
   * its top, and no bigger than it has to be when she is close.
   */
  private intoPicture(eye: Eye): void {
    const { cloud } = this;
    const { group } = cloud;
    const { x, y, z } = group.position;
    const k = eye.scaleAt(group.position);
    cloud.size = Math.min(
      cloud.size,
      (eye.height * 0.26) / (0.9 * k),
      (cloud.size * eye.width * 0.29) / (cloud.half * k)
    );
    const limit = (v: number, most: number) =>
      Math.max(-most, Math.min(most, v));
    const top = eye.toScreen(x, y + 0.46 * cloud.size, z).y;
    if (top < OVERHEAD) group.position.y -= limit((OVERHEAD - top) / k, 1.1);
    // The way out of the room is up there on the left of a phone held upright.
    const left = eye.width < 640 && eye.aspect < 1 ? 94 : 8;
    const wide = cloud.half * k;
    const at = eye.toScreen(x, y, z).x;
    const to = Math.max(left + wide, Math.min(eye.width - wide - 8, at));
    const by = limit((to - at) / k, 0.7);
    group.position.x += Math.cos(eye.turn) * by;
    group.position.z -= Math.sin(eye.turn) * by;
  }

  /** What the camera is in decides what there is to draw. */
  seenFrom(eye: Eye): void {
    const { uniforms } = this.set;
    (uniforms.uWay.value as Vector4).copy(eye.way);
    // Dots in the air are so many pixels wide, however wide the lens is.
    this.dots.value =
      (this.tall * LENS) / Math.tan((eye.camera.fov * Math.PI) / 360);
    const isIn = eye.depth > 0;
    if (isIn !== this.isIn) {
      this.isIn = isIn;
      for (const { geometry: o } of this.set3)
        o.setDrawRange(0, isIn ? Infinity : (o.userData.fronts as number));
    }
    // Its front part slides out to meet you, and is all there when you are.
    const k = MathUtils.smoothstep(eye.depth, 0.25, 0.9);
    this.fores.forEach((m, i) => {
      m.visible = k > 0 && this.house.rooms[i] === eye.inRoom;
      if (!m.visible) return;
      m.scale.z = k;
      m.position.z = (1 - k) * (FRONT - 0.1);
    });
    this.outside.visible = eye.depth < 0.97;
    // Once all of the picture is in the room, nothing before it is.
    uniforms.uInside.value = eye.depth > 0.97 ? 1 : 0;
  }

  private pose(r: Round, time: number): void {
    const v = { x: 0, y: 0, z: 0 };
    for (const t of r.things) {
      const o = this.things.get(t.key)!;
      thingPoint(r.house, t, v);
      o.position.set(v.x, v.y, v.z);
      if (KINDS[t.kind].isLight)
        o.material.uniforms.uGlowUp.value = t.isLit ? 1 : 0.07;
    }
    this.cast.step(r, time);
    this.cloud.step(r.gran.bubble, 1);
    this.bits.step(time);
    this.light(r);

    r.doors.forEach((d, i) => {
      const o = this.doors[i];
      const to = d.isOpen || d.swing > 0 ? 1 : 0;
      o.open += (to - o.open) * 0.5;
      o.mesh.rotation.y = -Math.PI / 2 + o.open * (Math.PI / 2 + o.at);
    });
    for (const c of this.veils) {
      const isIn = r.kid.spot === c.id;
      const isChecked =
        r.gran.doing.do === "check" && r.gran.doing.spot === c.id;
      c.stir += ((isChecked ? 1 : isIn ? 0.25 : 0) - c.stir) * 0.4;
      if (STANDS.has(c.kind))
        c.mesh.rotation.y =
          c.stir * 0.18 +
          Math.sin(time * 40) * 0.01 * (isIn ? r.kid.giggle : 0);
      else {
        // Pulled to one side, from the rail.
        const shake = isIn ? Math.sin(time * 50) * r.kid.giggle * 0.03 : 0;
        const pull = isChecked ? c.stir * 0.62 : 0;
        c.mesh.scale.x = 1 - pull + shake + Math.sin(time * 1.1 + c.x) * 0.012;
        c.mesh.position.x = c.x - pull * 0.42;
      }
    }

    // The clock says how long there is: midnight is tea time.
    const left =
      r.phase === "count" ? 1 : Math.max(0, 1 - r.hunted / r.night.hunt);
    this.clock.minute.rotation.z =
      left * Math.PI * 0.82 + Math.sin(time * TWOS) * 0.01;
    this.clock.hour.rotation.z = left * 0.35;
    this.clock.bob.rotation.z = Math.sin(time * 3.4) * 0.13;
    const lit = r.isClockLit && !r.ending ? 1 : 0;
    for (const { material } of this.home) {
      material.uniforms.uLift.value = lit * (0.3 + Math.sin(time * 5) * 0.2);
      // Gold at its edges: on a pale wall, lighter alone is only paler.
      material.uniforms.uOutline.value = lit * (1.3 + Math.sin(time * 5) * 0.4);
    }
    this.halo.visible = lit > 0;
    (this.halo.material as ShaderMaterial).uniforms.uPower.value =
      0.55 + Math.sin(time * 5) * 0.2;

    // And the kettle says it too, louder and louder.
    const { kettle } = this.dress;
    const boil = r.phase === "count" ? 0 : Math.pow(1 - left, 2);
    this.kettle.group.rotation.z = Math.sin(time * 47) * boil * 0.05;
    this.kettle.lid.position.y =
      0.2 + Math.abs(Math.sin(time * 31)) * boil * 0.05;
    this.kettle.lid.rotation.z = Math.sin(time * 37) * boil * 0.2;
    if (boil > 0.12 && Math.random() < 0.15 + boil)
      this.bits.send(
        "steam",
        [kettle.x + 0.24, floorY(kettle.f) + kettle.y + 0.215, Z_WALL],
        1,
        0.3,
        time,
        0.8,
        0.5 + boil
      );
    this.mouseSquash *= 0.6;
    this.mouse.position.set(r.toy.x, floorY(r.toy.f), 0.12);
    this.mouse.scale.set(
      1 + this.mouseSquash * 0.3,
      1 - this.mouseSquash * 0.6,
      1 + this.mouseSquash * 0.3
    );
    this.ball.visible = Boolean(r.ball);
    if (r.ball) {
      this.ball.position.set(r.ball.x, floorY(r.ball.f), 0.1);
      this.ball.rotation.z = -r.ball.x * 9;
    }
    // Running back, the floor is clean again.
    while (this.feet.children.length > r.prints.length)
      this.feet.remove(this.feet.children[this.feet.children.length - 1]);
    while (this.feet.children.length < r.prints.length) {
      const p = r.prints[this.feet.children.length];
      const first = (this.footprints[p.kind] ??= this.piece(
        buildPrint(p.kind)
      ));
      const m = new Mesh(first.geometry, first.material);
      m.receiveShadow = true;
      m.position.set(
        p.x,
        floorY(p.f) + 0.022,
        0.5 + (this.feet.children.length % 2 ? 0.07 : -0.07)
      );
      if (p.face < 0) m.rotation.y = Math.PI;
      this.feet.add(m);
    }
  }

  resize(h: number, ratio: number): void {
    this.tall = h * ratio;
  }

  /** A device that can't keep up: coarser shadows, and less snow. */
  goPlain(): void {
    this.isRich = false;
    const { shadow } = this.key;
    shadow.mapSize.set(1024, 1024);
    shadow.map?.dispose();
    shadow.map = null;
    this.live.goPlain();
  }

  dispose(): void {
    this.prints.dispose();
    this.key.shadow.map?.dispose();
    for (const { geometry } of this.models.values()) geometry.dispose();
    for (const g of this.icons.values()) g.dispose();
    this.scene.traverse((o) => {
      const { geometry, material } = o as Partial<Mesh>;
      geometry?.dispose();
      for (const m of [material ?? []].flat()) m.dispose();
    });
  }
}
