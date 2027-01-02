import {
  ACESFilmicToneMapping,
  Color,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type MeshBasicMaterial,
} from "three";
import { Hand } from "@/lib/tattletale/inside/hand";
import { spiesFor } from "@/lib/tattletale/inside/photo";
import { goneFor, wrap } from "@/lib/tattletale/inside/place";
import { roomOf } from "@/lib/tattletale/inside/rooms";
import {
  partsOf,
  reachOf,
  tallOf,
  type Ray,
} from "@/lib/tattletale/inside/solid";
import type { Pose, Room, Spy } from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/types";
import { Pace } from "../../engine/pace";
import type { Look, MakeLook } from "./look";
import { Orbit } from "./orbit";
import type { Play } from "./play";
import { ghostOf, Things, type Standing } from "./things";

/**
 * The room, drawn. It holds the camera and the thing that you are; what is so
 * is the round's business (`Play`), and what there is to press is React's.
 */

export type Mode = "place" | "peek" | "still" | "watch";

/** What it tells the screen about, for a sound or a word. */
export type Moment =
  | { what: "land"; ground: string; hard: number }
  | { what: "slide"; speed: number }
  | { what: "click" }
  | { what: "stuck" };

/** As far as you may be from the middle before the picture comes after you. */
const ROAM = { x: 0.5, y: 0.42 };
const RUNGS = [2, 1.6, 1.25, 1];

const v = new Vector3();

export class Stage {
  readonly gl: WebGLRenderer;
  readonly scene = new Scene();
  readonly room: Room;
  readonly look: Look;
  readonly things: Things;
  readonly orbit: Orbit;
  readonly peek = new PerspectiveCamera(46, 1, 0.05, 40);
  readonly hand: Hand;
  readonly me: Standing;
  readonly ghost: Mesh<BufferGeometry, MeshBasicMaterial>;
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
    readonly play: Play,
    readonly key: number,
    make: MakeLook
  ) {
    this.gl = new WebGLRenderer({
      canvas,
      antialias: true,
      // For the pale shape of you behind things: see ghostOf.
      stencil: true,
      powerPreference: "high-performance",
    });
    this.gl.toneMapping = ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.gl.setClearColor(new Color("#0c0f19"));
    this.room = roomOf(play.seen.room);
    this.look = make(this.room, this.gl);
    this.things = new Things(this.look);
    this.orbit = new Orbit(this.room);
    this.scene.add(this.look.group, this.things.group);
    this.things.sync(play.seen.things, null);
    this.me = this.things.all.get(key)!;
    this.ghost = ghostOf(this.me);
    this.me.root.add(this.ghost);
    const mine = play.seen.things.find((t) => t.key === key)!;
    this.hand = new Hand(this.room, mine.kind, mine.pose);
    this.others();
    this.arrive();
    this.gl.shadowMap.needsUpdate = true;
  }

  private others(): void {
    this.hand.others = this.play.seen.things.flatMap((t) =>
      t.key === this.key ? [] : partsOf(t.kind, t.pose)
    );
  }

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
    const { hx, hz } = reachOf(this.hand.kind);
    this.orbit.size(Math.max(hx, hz, tallOf(this.hand.kind) / 2) * 0.9);
  }

  private middle(): Vector3 {
    const { pose, kind } = this.hand;
    return v.set(pose.x, pose.y + tallOf(kind) * 0.5, pose.z);
  }

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.gl.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, RUNGS[this.rung])
    );
    this.gl.setSize(w, h, false);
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
    this.ghost.geometry = this.me.mesh.geometry;
    this.ghost.scale.copy(this.me.mesh.scale);
    this.seen.squash = 1;
    this.measure();
    this.arrived();
  }

  /** Where the middle of your foot is on the screen. */
  private footAt(): { x: number; y: number } {
    const { pose } = this.hand;
    v.set(pose.x, pose.y, pose.z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }

  drag(dx: number, dy: number): void {
    if (this.mode !== "place" && this.mode !== "peek") return;
    if (!this.held) {
      this.held = { ...this.footAt(), dx: 0, dy: 0 };
      this.before = { ...this.hand.pose };
    }
    this.held.dx = dx;
    this.held.dy = dy;
    this.point();
  }
  private before = { x: 0, y: 0, z: 0, turn: 0, on: "" };

  drop(isUndone: boolean): void {
    if (!this.held) return;
    this.held = null;
    if (isUndone) this.hand.pose = this.before;
    this.arrived();
  }

  /** The finger, from wherever the camera is now. */
  private point(): void {
    const { held } = this;
    if (!held) return;
    const x = ((held.x + held.dx) / this.w) * 2 - 1;
    const y = 1 - ((held.y + held.dy) / this.h) * 2;
    const { camera } = this;
    v.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    const ray: Ray = {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      dx: v.x,
      dy: v.y,
      dz: v.z,
    };
    this.hand.drag(ray, this.gone);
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
    this.me.light(this.hand.pose);
    this.gl.shadowMap.needsUpdate = true;
    this.arrived();
  }

  // ---- The camera

  look2(dx: number, dy: number, twist: number, times: number): void {
    if (this.mode === "peek") {
      if (this.peekAt)
        this.peekAt.zoom = Math.max(
          0.14,
          Math.min(1.3, this.peekAt.zoom * times)
        );
    } else {
      this.orbit.by(-dx * 0.0062 - twist, dy * 0.0055);
      if (times !== 1) this.orbit.zoom(times);
    }
    this.isStale = true;
  }

  setMode(mode: Mode): void {
    if (mode === this.mode) return;
    this.held = null;
    this.mode = mode;
    if (mode === "peek") {
      const [best] = spiesFor(this.room, this.nowThings(), this.key);
      this.peekAt = best ? { spy: best.spy, zoom: 1 } : null;
    } else this.peekAt = null;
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
    if (isNews && this.things.sync(this.play.seen.things, this.key)) {
      this.others();
      this.gl.shadowMap.needsUpdate = true;
      this.isStale = true;
    }
    if (this.steer.x || this.steer.y) {
      if (!this.held) this.held = { ...this.footAt(), dx: 0, dy: 0 };
      const fast = Math.min(this.w, this.h) * 0.42 * dt;
      this.held.dx += this.steer.x * fast;
      this.held.dy += this.steer.y * fast;
      this.point();
    }
    const isOnTheWay = this.settleDown(dt);
    const isTurning = this.follow(dt);
    const isPeeking = this.peekCamera(dt);
    if (!isOnTheWay && !isTurning && !isPeeking && !this.isStale) return;
    this.isStale = false;
    this.draw();
    const down = this.pace.frame(dt);
    if (down && this.rung < RUNGS.length - 1) {
      this.rung = Math.min(RUNGS.length - 1, this.rung + down);
      this.resize(this.w, this.h);
    }
  }

  draw(): void {
    const { camera } = this;
    this.cut();
    this.ghost.visible = this.mode === "place" || this.mode === "watch";
    this.gl.render(this.scene, camera);
    this.drawn += 1;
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
      if (me.light(pose)) this.gl.shadowMap.needsUpdate = true;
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
    me.light({
      ...pose,
      x: seen.at.x,
      y: seen.at.y,
      z: seen.at.z,
      turn: seen.turn,
    });
    this.gl.shadowMap.needsUpdate = true;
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
        orbit.update(dt);
        this.point();
        return true;
      }
      return orbit.update(dt);
    }
    if (gap > 0.0008) orbit.focus.lerp(to, 1 - Math.exp(-dt * 5.5));
    return orbit.update(dt) || gap > 0.0008;
  }

  private readonly from = {
    at: new Vector3(),
    look: new Vector3(),
    fov: 40,
  };

  /** Flies to where a seeker would stand, and back again. */
  private peekCamera(dt: number): boolean {
    const { peekAt, peek, orbit, from } = this;
    const was = this.peeking;
    const to = peekAt ? 1 : 0;
    if (was === 0 && to === 0) return false;
    if (was === 0) {
      from.at.copy(orbit.camera.position);
      from.look.copy(orbit.focus);
    }
    const step = this.isCalm ? 1 : dt / 0.42;
    this.peeking = to ? Math.min(1, was + step) : Math.max(0, was - step);
    const k = this.peeking * this.peeking * (3 - 2 * this.peeking);
    if (peekAt) this.lastSpy = peekAt;
    const spy = this.lastSpy!;
    if (!to) {
      from.at.copy(orbit.camera.position);
      from.look.copy(orbit.focus);
    }
    const mid = this.middle().clone();
    // Not right in the middle: it is for you to find yourself.
    if (!this.held || this.peeking < 1) this.peekLook.copy(mid);
    peek.position
      .set(spy.spy.x, spy.spy.y, spy.spy.z)
      .lerpVectors(from.at, peek.position.clone(), k);
    const look = from.look.clone().lerp(this.peekLook, k);
    peek.fov = orbit.camera.fov + (46 * spy.zoom - orbit.camera.fov) * k;
    peek.near = 0.05;
    peek.updateProjectionMatrix();
    peek.lookAt(look);
    peek.updateMatrixWorld();
    return this.peeking !== was || this.isStale || to === 1;
  }
  private readonly peekLook = new Vector3();
  private lastSpy: { spy: Spy; zoom: number } | null = null;

  stale(): void {
    this.isStale = true;
  }

  dispose(): void {
    this.things.dispose();
    this.ghost.material.dispose();
    this.look.dispose();
    this.gl.dispose();
  }
}
