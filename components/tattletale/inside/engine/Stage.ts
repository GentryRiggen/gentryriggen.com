import {
  Color,
  Mesh,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type DepthTexture,
  type Material,
  type MeshBasicMaterial,
} from "three";
import { Hand } from "@/lib/tattletale/inside/hand";
import { spiesFor } from "@/lib/tattletale/inside/photo";
import { goneFor, sameRoom, wrap } from "@/lib/tattletale/inside/place";
import { placeOf } from "@/lib/tattletale/inside/places";
import {
  isClear,
  partsOf,
  reachOf,
  tallOf,
  type Ray,
} from "@/lib/tattletale/inside/solid";
import type {
  Gaze,
  Pose,
  Room,
  Seen,
  Spy,
  Thing,
} from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/inside/types";
import { aheadOf, hitAt } from "@/lib/tattletale/inside/solid";
import { lookedAt } from "@/lib/tattletale/inside/beside";
import { HALF_TALL, middleOf } from "@/lib/tattletale/inside/sight";
import { Pace } from "../../engine/pace";
import { aim, Dark, fovFor } from "./dark";
import { Glimpse } from "./glimpse";
import { Pin } from "./pin";
import { Walker } from "./walker";
import type { Extras, PlaceLook, SeekerBody } from "../places/types";
import type { Look, Shown } from "./look";
import { Orbit } from "./orbit";
import type { Play } from "./play";
import { MINE, Over } from "./over";
import { ghostOf, plainSightOf, Things, type Standing } from "./things";

/**
 * The room, drawn. It holds the camera and the thing that you are; what is so
 * is the round's business (`Play`), and what there is to press is React's.
 */

export type Mode = "place" | "peek" | "still" | "watch";
/**
 * Out, where all of the place is seen cut open, or in the room that you are
 * in: close to yourself while you fit in, and after that through your eyes.
 */
export type View = "out" | "eyes";

export interface Takes {
  /** So far from where it was put down, and where that was. */
  drag(dx: number, dy: number, x0: number, y0: number): void;
  drop(): void;
  tap(x: number, y: number): void;
}

/** What it tells the screen about, for a sound or a word. */
export type Moment =
  | { what: "land"; ground: string; hard: number }
  | { what: "slide"; speed: number }
  | { what: "click" }
  | { what: "stuck" }
  /** You look round. */
  | { what: "look" }
  /** In or out: by a tap, by two fingers, or because the screen said so. */
  | { what: "view"; view: View }
  /** Somebody who seeks is off to there, or can't get there. */
  | { what: "go"; isOk: boolean };

/** As far as you may be from the middle before the picture comes after you. */
const ROAM = { x: 0.5, y: 0.42 };
/** How close you first are to yourself, in the room. */
const CLOSE = { turn: -0.3, tilt: 0.56, far: 2.7 };
/** Further off than this isn't close: it isn't how you come back. */
const NEAR = 3.6;
/** Out at this much of the way home, and in again at this much. */
const LEAVE = 0.58;
const ENTER = 0.76;
/** Through your eyes: so far together, and you are out. */
const PINCH = 1.22;
const PINCH_MS = 700;
/** Fingers that rest so long begin another. */
const SPENT_MS = 220;
const RUNGS = [2, 1.6, 1.25, 1];

/** Where on you it is asked whether you can be seen: across, and up. */
const LOOKS = [
  [0, 0.5],
  [-1, 0.5],
  [1, 0.5],
  [0, 0.12],
  [0, 0.9],
] as const;

/** As wide as a thing sees, up and down, in degrees. */
const THING_FOV = 64;
/** Metres: what is sharp when nothing near is looked at. */
const FAR_SHARP = 3.2;

const v = new Vector3();

/** The other camera: where it is, what it looks at, and how wide. */
interface Lens {
  at: Vector3;
  look: Vector3;
  fov: number;
}

export class Stage {
  readonly gl: WebGLRenderer;
  readonly scene = new Scene();
  readonly room: Room;
  readonly look: Look;
  readonly things: Things;
  readonly orbit: Orbit;
  readonly peek = new PerspectiveCamera(46, 1, 0.05, 40);
  hand: Hand;
  me: Standing;
  /** Whoever seeks, in the room. */
  readonly figure: SeekerBody;
  /** What the place has of its own in the room. */
  private readonly extras: Extras | null;
  readonly glimpse = new Glimpse();
  /** Which one you are, while you watch. */
  private readonly pin = new Pin();
  /** Only what these eyes see is lit: for a seeker who looks from outside. */
  private readonly dark = new Dark();
  readonly ghost: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly over = new Over();
  private readonly plainSight: Mesh;
  /** The room has come. */
  isIn = false;
  /** The round whose first picture has been on the screen. */
  private shown: Play | null = null;
  mode: Mode = "place";
  onMoment: (m: Moment) => void = () => undefined;
  isCalm = false;
  private w = 1;
  private h = 1;
  /** Draw the next picture even if nothing moves. */
  private isStale = true;
  /** Where the finger began, and how far it has gone: null if it is up. */
  private held: { x: number; y: number; dx: number; dy: number } | null = null;
  /** How you look, on the way to where you are. */
  private readonly seen = {
    at: new Vector3(),
    turn: 0,
    hop: 0,
    hopFrom: 0,
    lean: new Vector3(),
    squash: 0,
    push: 0,
    on: "",
  };
  private gone = new Set<string>();
  private peekAt: { spy: Spy; zoom: number } | null = null;
  /** 0 your own camera, 1 the seeker's. */
  private peeking = 0;
  private readonly pace = new Pace();
  private rung = 0;
  /** Held keys or a stick, pushing the finger that isn't there. */
  readonly steer = { x: 0, y: 0 };
  drawn = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    public play: Play,
    made: PlaceLook
  ) {
    this.gl = new WebGLRenderer({
      canvas,
      powerPreference: "high-performance",
      ...made.look.gl,
    });
    this.gl.setClearColor(new Color("#0c0f19"));
    this.room = placeOf(play.seen.room).room;
    this.look = made.look.make(this.room, this.gl);
    this.things = new Things(this.room, this.look);
    this.orbit = new Orbit(this.room);
    this.bulky = {
      ...this.room,
      solids: this.room.solids.filter(
        (s) =>
          !s.isWall && s.y1 > 0.2 && Math.min(s.x1 - s.x0, s.z1 - s.z0) > 0.04
      ),
    };
    this.orbit.isBehind = (from) => this.isBehind(from);
    this.figure = made.seeker(
      this.look,
      play.seen.seekers[0]?.eye.y ?? 1.45,
      this.things.shade(0.85)
    );
    this.figure.root.visible = false;
    this.extras = made.extras?.(this.look) ?? null;
    if (this.extras) this.scene.add(this.extras.root);
    this.scene.add(
      this.look.group,
      this.things.group,
      this.figure.root,
      this.pin.mesh
    );
    const [any] = Object.keys(placeOf(this.room.id).kinds);
    this.me = this.things.spare(any);
    this.ghost = ghostOf(this.me);
    this.plainSight = plainSightOf(this.ghost);
    this.walker = new Walker(this.room);
    this.hand = new Hand(this.room, any, this.room.start);
    this.begin(play);
  }

  /** What you are, by its key; somebody who seeks is none of them. */
  get key(): number {
    const { player } = this.play.seen;
    return player.role === "hide" ? player.key : -1;
  }
  get isSeeker(): boolean {
    return this.play.seen.player.role === "seek";
  }

  /** Another round, in the same room. */
  begin(play: Play): void {
    this.play = play;
    const { seen } = play;
    this.ghost.removeFromParent();
    this.things.sync(seen.things, null);
    const mine = seen.things.find((t) => t.key === this.key);
    if (mine) {
      this.me = this.things.all.get(mine.key)!;
      this.me.mesh.renderOrder = 10;
      this.me.root.add(this.ghost);
      this.wear();
      this.hand = new Hand(this.room, mine.kind, mine.pose);
    }
    this.held = null;
    this.peekAt = null;
    this.peeking = 0;
    this.aimed = null;
    this.mode = this.isSeeker ? "watch" : "place";
    if (this.isSeeker)
      this.walker.stand(play.seen.seekers[this.seekerAt()].eye);
    this.figure.root.visible = false;
    this.others();
    this.arrive();
    this.regard = null;
    // All of it first; where you are is a tap away.
    this.close = { ...CLOSE };
    this.view = "out";
    this.goHome(true);
    this.orbit.update(1);
    this.isStale = true;
  }

  /** The pale shape is always the shape of you. */
  private wear(): void {
    const { ghost, me } = this;
    ghost.geometry = me.mesh.geometry;
    ghost.scale.copy(me.mesh.scale);
    this.plainSight.geometry = ghost.geometry;
  }

  private others(): void {
    this.hand.others = this.play.seen.things.flatMap((t) =>
      t.key === this.key ? [] : partsOf(this.room, t.kind, t.pose)
    );
  }

  /** Most of you is behind the furniture, from there. */
  private isBehind(from: Vector3): boolean {
    if (this.isSeeker || this.regard) return false;
    const { pose, kind } = this.hand;
    const { hx, hz } = reachOf(this.room, kind);
    const half = Math.max(hx, hz) * 0.8;
    const tall = tallOf(this.room, kind);
    const { focus, turn } = this.orbit;
    const [ax, az] = [Math.cos(turn) * half, -Math.sin(turn) * half];
    let hid = 0;
    for (const [side, up] of LOOKS) {
      const to = {
        x: focus.x + ax * side,
        y: pose.y + tall * up,
        z: focus.z + az * side,
      };
      if (!isClear(this.bulky, from, to, this.hand.others)) hid += 1;
    }
    return hid >= LOOKS.length - 1;
  }
  /** The room, as far as it can be in the way of a camera. */
  private readonly bulky: Room;

  /** At once, with no moving there. */
  private arrive(): void {
    const { pose } = this.hand;
    this.seen.at.set(pose.x, pose.y, pose.z);
    this.seen.turn = pose.turn;
    this.seen.on = pose.on;
    this.orbit.focus.copy(this.middle());
    this.measure();
    this.orbit.update(1);
  }

  private measure(): void {
    const { hx, hz } = reachOf(this.room, this.hand.kind);
    this.orbit.size(
      Math.max(hx, hz, tallOf(this.room, this.hand.kind) / 2) * 0.9
    );
  }

  private regard: Vector3 | null = null;
  /** In the room, but for once it isn't you that it is about. */
  show(at: { x: number; y: number; z: number }, from: Stage["close"]): void {
    this.regard = new Vector3(at.x, at.y, at.z);
    this.ghost.removeFromParent();
    this.close = { ...from };
    this.view = "out";
    this.setView("eyes");
  }

  private middle(): Vector3 {
    if (this.regard) return v.copy(this.regard);
    if (this.isSeeker) {
      const { x, z } = this.walker.eye;
      return v.set(x, 1, z);
    }
    const { pose, kind } = this.hand;
    return v.set(pose.x, pose.y + tallOf(this.room, kind) * 0.5, pose.z);
  }

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.gl.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, RUNGS[this.rung])
    );
    this.gl.setSize(w, h, false);
    const dots = this.gl.getPixelRatio();
    this.look.resize(Math.floor(w * dots), Math.floor(h * dots));
    this.orbit.resize(w, h);
    this.peek.aspect = w / h;
    this.peek.updateProjectionMatrix();
    this.isStale = true;
  }

  get camera(): PerspectiveCamera {
    return this.peeking > 0 ? this.peek : this.orbit.camera;
  }

  // ---- Your hands

  be(kind: KindId): void {
    if (!this.hand.be(kind)) return;
    this.play.send({ be: kind, stand: this.hand.pose });
    this.me.be(kind);
    this.wear();
    this.seen.squash = 1;
    this.measure();
    this.arrived();
  }

  /** Where the middle of your foot is on the screen. */
  footAt(): { x: number; y: number } {
    const { pose } = this.hand;
    v.set(pose.x, pose.y, pose.z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }

  /**
   * While somebody looks for you, in the room is close to yourself, and not
   * through your eyes: for a place where you go about.
   */
  private get isClose(): boolean {
    return this.orbit.isAhead;
  }
  private get hasEyes(): boolean {
    return this.mode === "watch" && !this.isClose;
  }

  /** A place's own hands for one finger, in place of these; two still turn. */
  private takes: Takes | null = null;

  /**
   * From here on a place has its own one finger, and in the room is close
   * behind yourself, like this, for all of the round; null gives it back.
   */
  lead(by: { takes: Takes; close: Stage["close"] } | null): void {
    this.orbit.isAhead = by !== null;
    this.takes = by?.takes ?? null;
    if (by) this.close = { ...by.close };
    // Behind something for most of the time, you are a hint of yourself.
    this.ghost.material.color.set("#ffe2a6").multiplyScalar(by ? 0.1 : 0.34);
  }

  drag(dx: number, dy: number, x0 = 0, y0 = 0): void {
    if (this.takes) {
      this.takes.drag(dx, dy, x0, y0);
      return;
    }
    // You can't be moved now: a finger looks round instead.
    if (this.mode === "watch") {
      this.look2(dx - this.looked.x, dy - this.looked.y, 0, 1);
      this.looked = { x: dx, y: dy };
      return;
    }
    if (this.mode !== "place" && this.mode !== "peek") return;
    if (!this.held) {
      this.held = { ...this.footAt(), dx: 0, dy: 0 };
      this.before = { ...this.hand.pose };
    }
    this.held.dx = dx;
    this.held.dy = dy;
    this.point();
  }
  private looked = { x: 0, y: 0 };
  private before = { x: 0, y: 0, z: 0, turn: 0, on: "" };

  drop(isUndone: boolean): void {
    this.takes?.drop();
    this.looked = { x: 0, y: 0 };
    if (!this.held) return;
    this.held = null;
    if (isUndone) this.hand.pose = this.before;
    this.arrived();
  }

  /** The finger, from wherever the camera is now. */
  private point(): void {
    const { held } = this;
    if (!held) return;
    this.hand.drag(this.rayAt(held.x + held.dx, held.y + held.dy), this.gone);
    this.play.send({ stand: this.hand.pose });
    this.isStale = true;
  }

  private arrived(): void {
    this.play.send({ stand: this.hand.pose });
    this.isStale = true;
  }

  /** A hair's breadth: across the screen, and into it. */
  nudge(x: number, y: number, far = 0.004): void {
    const { camera } = this;
    const turn = Math.atan2(
      camera.position.x - this.hand.pose.x,
      camera.position.z - this.hand.pose.z
    );
    const isMoved = this.hand.nudge(
      (Math.cos(turn) * x + Math.sin(turn) * y) * far,
      (-Math.sin(turn) * x + Math.cos(turn) * y) * far
    );
    this.onMoment({ what: isMoved ? "click" : "stuck" });
    this.arrived();
  }

  grip(isOn: boolean): void {
    this.hand.grip(isOn);
  }
  turnBy(by: number): void {
    this.hand.turnBy(by);
    this.arrived();
  }

  /** Put there and like that, at once: for a test, or a look at a place. */
  stand(kind: KindId, pose: Partial<Pose>): void {
    if (kind !== this.hand.kind) this.be(kind);
    this.hand.pose = { ...this.hand.pose, ...pose };
    this.arrive();
    this.seen.squash = 0;
    this.me.root.position.copy(this.seen.at);
    this.me.root.rotation.y = this.seen.turn;
    this.arrived();
  }

  // ---- A seeker's legs

  /** Where a seeker is off to, and which way they look. */
  readonly walker: Walker;

  /** What a poke would poke now: what they face, near enough to touch. */
  aimed: Thing | null = null;

  /** A touch means something: a room to go to, or somewhere to walk. */
  canTap(): boolean {
    return this.takes !== null || this.isSeeker || this.view === "out";
  }

  /** A finger on the picture: for whoever seeks, go there. */
  tap(x: number, y: number): void {
    if (this.takes) {
      this.takes.tap(x, y);
      return;
    }
    if (this.mode === "peek" || this.mode === "still") return;
    const isOut = this.view === "out";
    if (isOut && this.tapRoom(x, y) && !this.isSeeker) return;
    if (!this.isSeeker || this.play.seen.phase !== "seek") return;
    const isOk = this.walker.goTo(
      this.rayAt(x, y),
      this.play.seen.things,
      this.peeking > 0.5 ? null : this.gone,
      this.play.seen.lit
    );
    this.onMoment({ what: "go", isOk });
  }

  /**
   * From outside, a tap on a room. The one you are in: in you go, and it is
   * true. Another one: you are there, if you are still looking for a place.
   * (Whoever seeks walks there; and in their own they walk as they go in.)
   */
  tapRoom(x: number, y: number): boolean {
    if (this.view !== "out") return false;
    const ray = this.rayAt(x, y);
    const at = hitAt(this.room, ray, this.gone);
    if (!at) return false;
    if (
      sameRoom(this.room, at, this.isSeeker ? this.walker.eye : this.hand.pose)
    ) {
      this.setView("eyes");
      return true;
    }
    if (this.mode !== "place") return false;
    this.hand.drag(ray, this.gone);
    this.arrived();
    return false;
  }

  private rayAt(x: number, y: number): Ray {
    const { camera } = this;
    v.set((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    const at = camera.position;
    return { x: at.x, y: at.y, z: at.z, dx: v.x, dy: v.y, dz: v.z };
  }

  // ---- The camera

  /** Off to where all of it can be seen; you stay in the middle if near. */
  private goHome(isNow = false): void {
    const { far, tilt, turn } = this.orbit.home;
    const isOwn = this.room.view !== undefined;
    this.orbit.go({ far, tilt, ...(isOwn && { turn }) }, isNow);
  }

  look2(dx: number, dy: number, twist: number, zoom: number): void {
    // One pinch is once in or out: what is left of it comes to nothing.
    const isSpent =
      this.isSwung && performance.now() - this.pinchedAt < SPENT_MS;
    if (isSpent && zoom !== 1) this.pinchedAt = performance.now();
    if (!isSpent) this.isSwung = false;
    const times = isSpent ? 1 : zoom;
    if (Math.abs(dx) + Math.abs(dy) > 1 || Math.abs(times - 1) > 0.01)
      this.onMoment({ what: "look" });
    if (this.mode === "peek") {
      if (this.peekAt)
        this.peekAt.zoom = Math.max(
          0.14,
          Math.min(1.3, this.peekAt.zoom * times)
        );
    } else if (this.hasEyes && this.view === "eyes") {
      // What you look at follows the finger, as if you pulled the room.
      const k = (this.peek.fov / this.h) * (Math.PI / 180);
      if (this.isSeeker) {
        this.walker.look(dx * k * 1.25 + twist, dy * k * 1.25);
        return;
      }
      this.gaze.turn = wrap(this.gaze.turn + dx * k * 1.25 + twist);
      this.gaze.tilt = Math.max(
        -1.35,
        Math.min(1.35, this.gaze.tilt + dy * k * 1.25)
      );
      this.fov = Math.max(24, Math.min(THING_FOV, this.fov * times));
    } else {
      this.orbit.by(-dx * 0.0062 - twist, dy * 0.0055);
      if (times !== 1) this.orbit.zoom(times);
    }
    if (times !== 1) this.pinch(times);
    this.isStale = true;
  }

  /** Two fingers together take you out of the room, and apart they take you in. */
  private pinch(times: number): void {
    if (this.mode !== "place" && this.mode !== "watch") return;
    const now = performance.now();
    if (now - this.pinchedAt > PINCH_MS) this.pinched = 1;
    this.pinchedAt = now;
    this.pinched *= times;
    const { wanted, home } = this.orbit;
    const isEyes = this.hasEyes && this.view === "eyes";
    if (this.view === "out") {
      if (times < 1 && wanted.far < home.far * ENTER) this.swing("eyes");
    } else if (isEyes ? this.pinched > PINCH : wanted.far > home.far * LEAVE)
      this.swing("out");
  }
  private swing(to: View): void {
    this.isSwung = true;
    this.setView(to);
  }
  private isSwung = false;
  private pinched = 1;
  private pinchedAt = 0;
  /** How you last stood before yourself, for when you come in again. */
  close = { ...CLOSE };

  /** Out, or in the room: `setView` changes it. */
  view: View = "out";
  private readonly gaze = { turn: 0, tilt: 0 };
  private fov = THING_FOV;

  /**
   * In or out: the one way there is, for a tap, two fingers, the sign in the
   * corner or a key. It swoops; time goes on.
   */
  setView(view: View, isNow = false): void {
    const isNew = view !== this.view;
    const isHunt = this.hasEyes;
    if (isNew && view === "out" && !isHunt) {
      const { turn, tilt, far } = this.orbit.wanted;
      this.close = { turn, tilt, far: far < NEAR ? far : this.close.far };
    }
    this.view = view;
    this.fov = THING_FOV;
    this.pinched = 1;
    if (view === "eyes" && isHunt && isNew && !this.isSeeker) this.turnTo();
    if (view === "eyes" && !isHunt)
      this.orbit.go(this.close, isNow || this.isCalm);
    else this.goHome(isNow || this.isCalm);
    this.isStale = true;
    if (isNew) this.onMoment({ what: "view", view });
  }

  /** To begin with you look at whoever is coming. */
  private turnTo(): void {
    const at = this.eyesAt();
    const { eye } = this.play.seen.seekers[this.seekerAt()];
    this.gaze.turn = Math.atan2(eye.x - at.x, eye.z - at.z);
    this.gaze.tilt = Math.max(
      -0.3,
      Math.min(
        0.35,
        Math.atan2(0.9 - at.y, Math.hypot(eye.x - at.x, eye.z - at.z))
      )
    );
  }

  /** Where your eyes would be, if you were that. */
  private eyesAt(): Vector3 {
    const { pose, kind } = this.hand;
    return new Vector3(
      pose.x,
      pose.y + Math.max(0.07, tallOf(this.room, kind) * 0.72),
      pose.z
    );
  }

  /** Which of those who seek: you, if you are one. */
  private seekerAt(): number {
    const { seekers, me } = this.play.seen;
    const i = seekers.findIndex((k) => k.id === me);
    return Math.max(0, i);
  }

  setMode(mode: Mode): void {
    if (mode === this.mode) return;
    this.held = null;
    this.mode = mode;
    if (mode === "peek") {
      const [best] = spiesFor(this.room, this.nowThings(), this.key);
      this.peekAt = best ? { spy: best.spy, zoom: 1 } : null;
    } else this.peekAt = null;
    // Whatever you do next, out is out and in is in.
    if (mode === "watch") this.setView(this.view);
    this.isStale = true;
  }

  /** The things, with you where you are this moment. */
  nowThings() {
    return this.play.seen.things.map((t) =>
      t.key === this.key
        ? { ...t, kind: this.hand.kind, pose: this.hand.pose }
        : t
    );
  }

  // ---- Every frame

  /** Only what moved is drawn again: a room standing still costs nothing. */
  frame(dt: number): void {
    const isNews = this.play.tick(dt);
    const { seen } = this.play;
    if (isNews && this.things.sync(seen.things, this.key)) {
      this.others();
      this.isStale = true;
    }
    if (isNews && this.mode === "watch") this.follows(seen);
    if (this.isSeeker && seen.phase === "seek") {
      const { eye } = seen.seekers[this.seekerAt()];
      const isWalking = this.walker.update(dt, eye);
      this.play.send(this.walker.input);
      const from = this.walker.eye;
      const at = lookedAt(this.room, this.walker.eye, seen.things, seen.lit);
      // Poked already: then it isn't the next one along either, till they turn.
      this.aimed = at?.isCleared ? null : at;
      const mid = at && middleOf(this.room, at);
      const far = mid
        ? Math.hypot(mid.x - from.x, mid.y - from.y, mid.z - from.z)
        : aheadOf(this.room, from, FAR_SHARP);
      if (Math.abs(far - this.sharp) > 0.01) {
        this.sharp += (far - this.sharp) * (1 - Math.exp(-dt * 7));
        this.isStale = true;
      }
      if (isWalking || isNews) this.isStale = true;
    }
    if (this.seekers(seen, dt)) this.isStale = true;
    if (this.extras?.update(dt, seen)) this.isStale = true;
    if (this.mode === "watch") {
      if (this.isSeeker) this.walker.push(this.steer.x, -this.steer.y);
      else if (!this.takes && (this.steer.x || this.steer.y))
        this.look2(this.steer.x * -460 * dt, this.steer.y * -380 * dt, 0, 1);
    } else if (this.steer.x || this.steer.y) {
      if (!this.held) this.held = { ...this.footAt(), dx: 0, dy: 0 };
      const fast = Math.min(this.w, this.h) * 0.42 * dt;
      this.held.dx += this.steer.x * fast;
      this.held.dy += this.steer.y * fast;
      this.point();
    }
    const isOnTheWay = this.settleDown(dt);
    const isTurning = this.follow(dt);
    const isPeeking = this.peekCamera(dt);
    if (this.mode === "watch" && this.glimpse.update(dt)) {
      this.isGlimpse = true;
      this.isStale = true;
    }
    if (this.look.update(dt, this.isCalm)) this.isStale = true;
    if (!isOnTheWay && !isTurning && !isPeeking && !this.isStale) return;
    if (!this.isIn) return;
    this.isStale = false;
    this.draw();
    if (this.shown !== this.play) {
      this.shown = this.play;
      this.play.drawn?.();
    }
    const down = this.pace.frame(dt);
    if (down && this.rung < RUNGS.length - 1) {
      this.rung = Math.min(RUNGS.length - 1, this.rung + down);
      this.resize(this.w, this.h);
    }
  }

  /** While they seek you are where the round has you, however you turn. */
  private follows(seen: Seen): void {
    const mine = seen.things.find((t) => t.key === this.key);
    if (mine) this.hand.pose = { ...mine.pose };
  }

  /** Her window goes wherever that is on the page, until it is called off. */
  glimpseIn(el: HTMLElement): () => void {
    const { canvas, glimpse } = this;
    const fit = () => {
      const r = el.getBoundingClientRect();
      const on = canvas.getBoundingClientRect();
      glimpse.frame = {
        x: r.left - on.left,
        y: r.top - on.top,
        w: r.width,
        h: r.height,
      };
      this.isStale = true;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    watch.observe(canvas);
    return () => {
      watch.disconnect();
      glimpse.frame = null;
    };
  }

  isStaring = false;
  /** Whoever seeks, walking about. True if they look any different. */
  private seekers(seen: Seen, dt: number): boolean {
    const who = seen.seekers[this.seekerAt()];
    const isIn =
      who !== undefined &&
      (this.figure.isAlways === true ||
        (seen.phase !== "hide" && this.mode === "watch"));
    const { root } = this.figure;
    if (root.visible !== isIn) {
      root.visible = isIn;
      this.isStale = true;
    }
    if (!isIn) return false;
    const target = seen.things.find((t) => t.key === who.poking);
    const eye = this.isSeeker ? this.walker.eye : who.eye;
    return this.figure.update(dt, eye, {
      poke: target ? middleOf(this.room, target) : null,
      isStaring: this.isStaring,
      isCounting: seen.phase === "count",
      mood: this.play.doing,
    });
  }

  draw(): void {
    const { camera, gl, scene, look, ghost, figure, me } = this;
    const isOut = this.peeking < 0.5;
    const isHunt = this.mode === "watch";
    const { seen } = this.play;
    const who = seen.seekers[this.seekerAt()];
    const isIn = figure.root.visible;
    if (isHunt && who && this.glimpse.frame && this.isGlimpse) {
      this.isGlimpse = false;
      this.plain(() => this.glimpse.see(gl, scene, look, who.eye));
    }
    const isDark = this.isSeeker && seen.lit !== null && isOut;
    if (isDark) this.plain(() => this.dark.see(gl, scene, this.walker.eye));
    this.cut();
    this.pins(isOut && (isHunt || this.view === "out"));
    ghost.visible =
      !this.isSeeker && (this.mode === "place" || (isHunt && isOut));
    // Nobody sees the inside of their own head.
    me.mesh.visible = !(isHunt && this.peeking > 0.6 && !this.isSeeker);
    if (this.isSeeker && !isOut) figure.root.visible = false;
    look.draw(gl, scene, camera, null, this.how());
    if (look.depth) this.mine(look.depth, isDark);
    figure.root.visible = isIn;
    me.mesh.visible = true;
    if (isHunt) this.glimpse.draw(gl, this.w, this.h);
    this.drawn += 1;
  }

  /** What is only on your own screen, over a picture already drawn. */
  private mine(depth: DepthTexture, isDark: boolean): void {
    const { gl, scene, camera, over } = this;
    if (isDark) over.cover(gl, camera, depth, this.dark);
    over.lay(gl, depth);
    const was = gl.autoClear;
    gl.autoClear = false;
    camera.layers.set(MINE);
    gl.render(scene, camera);
    camera.layers.set(0);
    gl.autoClear = was;
  }

  private how(): Shown {
    if (this.peeking > 0.5)
      return {
        as: this.mode === "peek" ? "place" : "eyes",
        focus: this.mode === "peek" ? this.peekFar : this.sharp,
      };
    const { orbit } = this;
    return {
      as: this.view === "out" ? "house" : "place",
      focus: orbit.camera.position.distanceTo(orbit.focus),
    };
  }
  private peekFar = 2.5;
  /** How far off is sharpest to your own eyes: what you might poke, if any. */
  private sharp = FAR_SHARP;

  /** Over you, if you hide; over what you are about to poke, if you seek. */
  private pins(isOut: boolean): void {
    const { hand, aimed, pin, camera } = this;
    if (this.regard) {
      pin.point(null);
      return;
    }
    if (!this.isSeeker) {
      pin.point(isOut ? camera : null, hand.pose, tallOf(this.room, hand.kind));
      return;
    }
    const isOn = aimed !== null && this.play.seen.phase === "seek";
    if (!isOn) {
      pin.point(null);
      return;
    }
    let tall = tallOf(this.room, aimed.kind);
    if (!isOut) {
      // Never above what they see, however tall it is and near.
      const { x, y, z, tilt } = this.walker.eye;
      const gap = Math.hypot(aimed.pose.x - x, aimed.pose.z - z);
      const top = y + gap * Math.tan(Math.min(1.3, tilt + HALF_TALL * 0.5));
      tall = Math.max(0, Math.min(tall, top - aimed.pose.y - 0.05));
    }
    pin.point(camera, aimed.pose, tall);
  }

  /** The room with every wall in it, and nobody's own shape or figure. */
  private plain(draw: () => void): void {
    const { ghost, figure } = this;
    const was = figure.root.visible;
    ghost.visible = false;
    figure.root.visible = false;
    this.pin.point(null);
    this.look.open(new Set());
    draw();
    figure.root.visible = was;
  }
  private isGlimpse = false;
  hidePin(): void {
    this.pin.point(null);
  }

  /** Takes away the walls that you would look through. */
  private cut(): void {
    const { bounds: b } = this.room;
    const eye = this.orbit.camera.position;
    this.gone =
      this.peeking > 0 ? new Set() : goneFor(this.room, eye, this.hand.pose);
    if (this.peeking === 0) {
      if (eye.x < b.x0) this.gone.add("west");
      if (eye.x > b.x1) this.gone.add("east");
      if (eye.z < b.z0) this.gone.add("far");
      if (eye.z > b.z1) this.gone.add("near");
      if (eye.y > b.y1) this.gone.add("ceiling");
      // What is built on to a wall goes with it, or a finger lands on it.
      for (const s of this.room.solids)
        if (s.side && this.gone.has(s.side)) this.gone.add(s.id);
    }
    this.look.open(this.gone);
  }

  private settleDown(dt: number): boolean {
    const { seen, hand, me } = this;
    const { pose } = hand;
    const k = 1 - Math.exp(-dt * 26);
    if (pose.on !== seen.on) {
      // Up on to a shelf, or down from it: a little hop.
      seen.on = pose.on;
      seen.hop = 1;
      seen.hopFrom = Math.min(0.09, Math.abs(pose.y - seen.at.y) * 0.3);
    }
    const dx = pose.x - seen.at.x;
    const dy = pose.y - seen.at.y;
    const dz = pose.z - seen.at.z;
    const off = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
    const spin = wrap(pose.turn - seen.turn);
    const wasUp = seen.hop > 0;
    const isStill =
      off < 0.0002 &&
      Math.abs(spin) < 0.001 &&
      seen.hop === 0 &&
      seen.squash < 0.004 &&
      seen.lean.lengthSq() < 1e-5;
    if (isStill) {
      return false;
    }
    seen.at.set(seen.at.x + dx * k, seen.at.y + dy * k, seen.at.z + dz * k);
    seen.turn = wrap(seen.turn + spin * k);
    seen.hop = Math.max(0, seen.hop - dt / 0.17);
    if (wasUp && seen.hop === 0) {
      seen.squash = Math.min(1, 0.45 + seen.hopFrom * 6);
      this.onMoment({
        what: "land",
        ground: hand.ground,
        hard: seen.squash,
      });
    }
    seen.squash *= Math.exp(-dt * 11);
    // It leans back a little as it is pulled along, like anything would.
    const pull = this.held && !this.isCalm ? 1 : 0;
    const cap = (n: number) => Math.max(-0.16, Math.min(0.16, n));
    const to = new Vector3(cap(dz * -2.2) * pull, 0, cap(dx * 2.2) * pull);
    seen.lean.lerp(to, 1 - Math.exp(-dt * 14));
    const speed = off / Math.max(dt, 0.004);
    if (this.held && speed > 0.05)
      this.onMoment({ what: "slide", speed: speed * k });
    const up = Math.sin(seen.hop * Math.PI) * seen.hopFrom;
    me.root.position.set(seen.at.x, seen.at.y, seen.at.z);
    me.root.rotation.y = seen.turn;
    const lean = this.isCalm ? 0 : 1;
    // In its own directions, turned as it is.
    const cos = Math.cos(seen.turn);
    const sin = Math.sin(seen.turn);
    for (const m of [me.mesh, this.ghost]) {
      m.position.y = up;
      m.rotation.set(
        (seen.lean.x * cos - seen.lean.z * sin) * lean,
        0,
        (seen.lean.x * sin + seen.lean.z * cos) * lean
      );
      const s = m === me.mesh ? me.mesh.scale.x : m.scale.x;
      m.scale.y =
        s *
        (1 -
          (this.isCalm ? 0 : Math.sin(seen.squash * 9) * seen.squash * 0.09));
    }
    return true;
  }

  private follow(dt: number): boolean {
    const { orbit } = this;
    const to = this.middle().clone();
    const gap = to.distanceTo(orbit.focus);
    if (this.held && this.peeking === 0) {
      // While you drag, it waits until you are near the edge.
      const p = to.clone().project(orbit.camera);
      const over = Math.max(Math.abs(p.x) - ROAM.x, Math.abs(p.y) - ROAM.y, 0);
      if (over > 0) {
        orbit.focus.lerp(to, 1 - Math.exp(-dt * Math.min(5, over * 9)));
        orbit.update(dt, true);
        this.point();
        return true;
      }
      return orbit.update(dt, true);
    }
    if (gap > 0.0008) orbit.focus.lerp(to, 1 - Math.exp(-dt * 5.5));
    return orbit.update(dt) || gap > 0.0008;
  }

  /** The other camera there is now, if it is wanted. */
  private lens(): Lens | null {
    if (this.peekAt) {
      const { spy, zoom } = this.peekAt;
      // You stay where you are in it while you drag.
      if (!this.held || this.peeking < 1) this.peekLook.copy(this.middle());
      const from = new Vector3(spy.x, spy.y, spy.z);
      this.peekFar = from.distanceTo(this.peekLook);
      return {
        at: from,
        look: this.peekLook.clone(),
        fov: 46 * zoom,
      };
    }
    if (!this.hasEyes || this.view !== "eyes") return null;
    let gaze: Gaze;
    let fov = this.fov;
    if (this.isSeeker) {
      gaze = this.walker.eye;
      fov = fovFor(this.w / this.h);
    } else {
      const at = this.eyesAt();
      gaze = { x: at.x, y: at.y, z: at.z, ...this.gaze };
    }
    aim(this.peek, gaze);
    const at = this.peek.position.clone();
    return {
      at,
      look: this.peek.getWorldDirection(new Vector3()).add(at),
      fov: this.w < this.h && !this.isSeeker ? fov * 1.2 : fov,
    };
  }

  /** Flies to the other camera, and back again. */
  private peekCamera(dt: number): boolean {
    const { peek, orbit } = this;
    const was = this.peeking;
    const lens = this.lens();
    if (was === 0 && !lens) return false;
    if (lens) this.last = lens;
    const step = this.isCalm ? 1 : dt / 0.42;
    this.peeking = lens ? Math.min(1, was + step) : Math.max(0, was - step);
    const k = this.peeking * this.peeking * (3 - 2 * this.peeking);
    const to = this.last!;
    const far = orbit.camera.position.distanceTo(orbit.focus);
    // From straight ahead of each, so that it swings round on its way.
    const ahead = orbit.camera
      .getWorldDirection(new Vector3())
      .multiplyScalar(far)
      .add(orbit.camera.position);
    peek.position.lerpVectors(orbit.camera.position, to.at, k);
    peek.fov = orbit.camera.fov + (to.fov - orbit.camera.fov) * k;
    peek.near = 0.03;
    peek.updateProjectionMatrix();
    peek.lookAt(ahead.lerp(to.look, k));
    peek.updateMatrixWorld();
    return this.peeking !== was || this.isStale || this.peekAt !== null;
  }
  private readonly peekLook = new Vector3();
  private last: Lens | null = null;

  stale(): void {
    this.isStale = true;
  }

  dispose(): void {
    this.figure.dispose();
    this.extras?.dispose();
    this.glimpse.dispose();
    this.pin.dispose();
    this.over.dispose();
    (this.plainSight.material as Material).dispose();
    this.dark.dispose();
    this.things.dispose();
    this.ghost.material.dispose();
    this.look.dispose();
    this.gl.dispose();
    // Two houses are one tap apart, and an iPad has no room for both. (Not
    // while the page is still up: then somebody draws on it again.)
    window.setTimeout(() => {
      if (!this.gl.domElement.isConnected) this.gl.forceContextLoss();
    });
  }
}
