import { PCFShadowMap, WebGLRenderer } from "three";
import { gapTo } from "@/lib/tattletale/gran/view";
import { freeSeat, isHid } from "@/lib/tattletale/kid";
import { newRound, step, TICKS } from "@/lib/tattletale/round";
import { KINDS } from "@/lib/tattletale/kinds";
import { seatOfYou } from "@/lib/tattletale/seat";
import { tell, type Beat } from "@/lib/tattletale/story";
import { roomAt } from "@/lib/tattletale/house/space";
import { heelOf } from "@/lib/tattletale/swell";
import type {
  Command,
  House,
  Memory,
  Own,
  Room,
  Round,
  RoundEvent,
  Sort,
} from "@/lib/tattletale/types";
import type { Waits } from "../lessons";
import { Album } from "./album";
import { Eye, HOUSE, type Shot } from "./eye";
import { Hands, type Hit, type Way } from "./hands";
import { floorY, kidPoint, STOREY, Z_WALK, type Vec } from "./layout";
import { Look } from "./look";
import { type Guest, Nook, peekAt } from "./nook";
import { Pace } from "./pace";
import { pictureOf } from "./picture";
import { Post } from "./post";
import { Show } from "./show";
import { Reel, Tale } from "./tale";

/** "plan" is a round that hasn't begun: you look, and no clock runs. */
export type Mode = "show" | "plan" | "play" | "end" | "tell" | "rest";

export interface Host {
  /** What just happened in a round that is being played. */
  onEvents(events: readonly RoundEvent[], r: Round): void;
  /** The same, in a round that is being told. */
  onTold(events: readonly RoundEvent[], r: Round): void;
  onFrame(g: Game, dt: number): void;
  onHeld(beat: Beat, index: number): void;
  /** Tapped while looking round: what is it? */
  onLook(hit: Hit): void;
  /** Looking, or hiding, from now on. */
  onWay(way: Way): void;
  onReady(): void;
  /** The picture goes into the room you are in, or out of it. */
  onInto(isIn: boolean): void;
}

/** The edges of the screen that the title has something on, in CSS pixels. */
interface Kept {
  top: number;
  bottom: number;
  left: number;
}

/** One of the ten at the end of a finger. */
interface Held {
  kind: Own;
  px: number;
  py: number;
  lift: number;
}

/** As near as this to the edge, and the picture moves on. */
const EDGE = 54;

/**
 * As a device falls behind: dots to a pixel, and how the picture is finished.
 * The dark the lamps leave goes first, then the softness, then the dots.
 */
/** Dots in a picture, at most: an iPad mini's. Each is kept many times over, and
 * a browser that runs out of room closes the page. */
const MOST = 3.4e6;
/** Milliseconds a picture is held, at least, while nothing is being moved. */
const HOLD = 24;
/** And how long after the last move it is still again. */
const SETTLE = 140;

/** Until the title has been measured. */
const AT_FIRST: Kept = { top: 108, bottom: 236, left: 0 };

const RUNGS = [
  { dots: 2, is: "rich" },
  { dots: 1.6, is: "rich" },
  { dots: 1.6, is: "fair" },
  { dots: 1.3, is: "plain" },
  { dots: 1, is: "plain" },
] as const;

/** After a nudge the picture stays close for as long as this. */
const CLOSE = 2.4;
/** Held on for longer, you are going somewhere, and not placing yourself. */
const GOING = 1.3;
/** She looked right at you, and walks on: a moment to enjoy that. */
const TREAT = 1.5;
const SLOW = 0.35;

/** In a room the lens is as soft as with this much in the picture. */
const ROOM_LENS = 13;
/** Pinched until no more than this is in the picture, you go in. */
const NEAR = 2.7;
/** From the whole house into a room, or back out, in seconds. */
const SWOOP = 0.9;

/** What she does with her nose right up to something. */
const CLOSE_BY: ReadonlySet<string> = new Set(["eye", "lean", "poke", "oops"]);

/** How far the picture leans on the longest roll: about a degree and a half. */
const LEAN = 0.026;

/** The loop: fingers in, steps of the round, a picture out. */
export class Game {
  readonly eye = new Eye();
  readonly hands: Hands;
  look: Look;
  private post: Post | null;
  private readonly pace = new Pace();
  private rung = 0;
  mode: Mode = "show";
  round: Round;
  private show: Show;
  private reel: Reel;
  tale: Tale | null = null;
  /** The round as it ended, while it is told. */
  private ended: Round | null = null;
  private queue: Command[] = [];
  private readonly gl: WebGLRenderer;
  private raf = 0;
  private last = 0;
  private over = 0;
  /** Where the player has put the picture; null: it goes where you go. */
  private free: Shot | null = null;
  /** It was moved by hand, so there is a way back to you. */
  isMoved = false;
  private held: Held | null = null;
  /** What you will be, and where, as soon as she counts. */
  wish: { kind: Own; f: number; x: number; y: number } | null = null;
  private coast = { x: 0, y: 0 };
  /** When you last nudged yourself along, and when she last let you be. */
  private nudged = -99;
  private treat = -99;
  /** Pictures of you with her right there, for afterwards. */
  private readonly album = new Album();
  private closeness = 0;
  private old = 0;
  private torch = 0;
  private isDirty = true;
  /** When the last picture was drawn, and whether there is a new pose since. */
  private drawn = 0;
  private hasPose = true;
  /** When anything last moved with a finger, or the camera; and if that is now. */
  private moved = 0;
  private isMoving = false;
  time = 0;
  isPaused = false;
  /**
   * Time stands still while you are shown how to keep quiet: all of it, or
   * until you play. Nothing is stepped, so the replay knows nothing of it.
   */
  waits: Waits | null = null;
  /** Less swinging about of the camera. */
  isCalm = false;
  /** How much of the screen the title has written on, in CSS pixels. */
  private kept: Kept | null = null;
  /** In the room you are in, instead of before the whole house. */
  isIn = false;
  private into = 0;
  private readonly nook: Nook;
  /** Where to look, for tests and for pictures. */
  watch: Shot | null = null;
  /** For tests: how fast time goes. */
  speed = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: Host,
    house: House
  ) {
    this.look = new Look(house);
    this.eye.view = this.look.view ?? HOUSE;
    this.reel = new Reel(house);
    this.nook = new Nook(house.rooms[0]);
    this.gl = new WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.post = Post.make(this.gl, this.look.set);
    this.hands = new Hands(
      this.eye,
      {
        pan: (dx, dy) => this.pan(dx, dy),
        zoom: (k, px, py) => this.zoom(k, px, py),
        fling: (x, y) => {
          this.coast = this.isCalm ? { x: 0, y: 0 } : { x, y };
          if (this.isIn) this.nook.settle();
        },
        enter: (px, py, hit) => this.enter(px, py, hit),
      },
      () => (this.isPlaying ? this.round : null),
      // Nothing is done before she counts.
      (c) => this.send(c),
      (hit) => this.host.onLook(hit),
      (does) => {
        if (does === "find") this.find();
        else if (does === "ready") {
          if (this.mode !== "plan") return false;
          this.host.onReady();
        } else if (this.mode === "play")
          this.setWay(this.hands.way === "look" ? "hide" : "look");
        return true;
      }
    );
    this.show = new Show(house, Math.floor(Math.random() * 50));
    this.round = this.show.round;
    this.look.open(this.round);
    this.resize();
    this.eye.cut(this.aim());
    this.raf = requestAnimationFrame(this.frame);
  }

  private send(c: Command): void {
    if (this.mode !== "play" || this.waits === "watch") return;
    if (this.waits === "press") {
      // Only playing it is playing it.
      const isPlay =
        c.do === "catch" ||
        (c.do === "hold" && c.isOn) ||
        (c.do === "lean" && c.to !== 0);
      if (!isPlay) return;
      this.waits = null;
    }
    this.queue.push(c);
  }

  /** Hold everything, and nobody's finger is down. */
  wait(how: Waits): void {
    this.queue = [{ do: "hold", isOn: false }];
    this.waits = how;
  }

  // ---- What is on

  get isPlaying(): boolean {
    return this.mode === "plan" || this.mode === "play";
  }

  /** The night outside is that one's: on the title too, as you choose. */
  night(n: number, isNow = false): void {
    this.look.weather.set(n, isNow);
  }

  get house(): House {
    return this.look.house;
  }

  /** Another of her houses, behind the title. */
  setHouse(house: House): void {
    if (house === this.house || this.mode !== "show") return;
    const old = this.look;
    this.look = new Look(house);
    this.eye.view = this.look.view ?? HOUSE;
    this.reel = new Reel(house);
    this.show = new Show(house, Math.floor(Math.random() * 50));
    this.round = this.show.round;
    this.look.open(this.round);
    this.over = 0;
    this.eye.lean = 0;
    // The lamplight is worked out from the set, and this is another.
    this.post?.dispose();
    this.post = Post.make(this.gl, this.look.set);
    const { is } = RUNGS[this.rung];
    if (is === "fair") this.post?.goFair();
    if (is === "plain") {
      this.post?.goPlain();
      this.look.goPlain();
    }
    old.dispose();
    this.pace.open();
    this.resize();
  }

  /** What the title needs for itself: the house stands in what is left. */
  keep(kept: Kept): void {
    const isFirst = this.kept === null;
    this.kept = kept;
    if (isFirst && this.mode === "show") this.eye.cut(this.aim());
    this.isDirty = true;
  }

  title(): void {
    this.cutOut();
    this.mode = "show";
    this.waits = null;
    this.tale = null;
    this.ended = null;
    this.look.cast.isTold = false;
    this.round = this.show.round;
    this.look.open(this.round);
    this.over = 0;
  }

  start(n: number, seed: number, memory: Memory, sort: Sort = "things"): void {
    this.cutOut();
    this.mode = "plan";
    this.hands.way = "look";
    this.hands.chosen = null;
    this.held = null;
    this.wish = null;
    this.tale = null;
    this.ended = null;
    this.look.cast.isTold = false;
    this.round = newRound(this.house, n, seed, memory, sort);
    this.reel = new Reel(this.house);
    this.queue = [];
    this.waits = null;
    this.nudged = -99;
    this.treat = -99;
    this.album.open();
    this.over = 0;
    this.look.open(this.round);
    this.pace.open();
    // Near enough to see who is who, and what there is to be.
    const { x } = this.round.house.start;
    this.free = this.eye.close(x + 0.9, 2.1);
    this.isMoved = false;
    this.coast = { x: 0, y: 0 };
  }

  /** You have a plan: she turns to the clock, and counts. */
  ready(): void {
    if (this.mode !== "plan") return;
    this.mode = "play";
    this.over = 0;
    const { wish } = this;
    // To where you said you would be.
    if (wish) this.hands.be(wish.kind, wish);
    this.wish = null;
    this.find();
    this.setWay("hide");
  }

  // ---- One of the ten, held over the house

  /** At the end of a finger, `lift` above it so that it can be seen. */
  hold(kind: Own, px: number, py: number, lift: number): void {
    this.held = { kind, px, py, lift };
  }

  /** Let go: be that, there. */
  letGo(isMeant: boolean): void {
    const { held } = this;
    this.held = null;
    if (!held || !isMeant || !this.isPlaying) return;
    const at = this.under(held);
    if (this.mode === "plan") this.wish = { kind: held.kind, ...at };
    else this.hands.be(held.kind, at);
  }

  private under(h: Held): { f: number; x: number; y: number } {
    const { f, x, y } = this.eye.toHouse(h.px, h.py - h.lift);
    return { f, x, y: Math.max(0, y - floorY(f)) };
  }

  /** What is seen of it: under the finger, or where you said. */
  private haunt(dt: number): void {
    const { held, wish, round: r } = this;
    this.look.ghost = null;
    if (!this.isPlaying) return;
    if (held) {
      // At the edge of the picture there is more house to come.
      const { width: w, height: h } = this.eye;
      const over = (v: number, most: number) =>
        v < EDGE ? EDGE - v : v > most - EDGE ? most - EDGE - v : 0;
      const dx = over(held.px, w);
      const dy = over(held.py, h * 1.1);
      if (dx || dy) this.pan(dx * 9 * dt, dy * 9 * dt);
    }
    const want = held ? { kind: held.kind, ...this.under(held) } : wish;
    if (want)
      this.look.ghost = {
        kind: want.kind,
        seat:
          want.kind === "me"
            ? seatOfYou(r.house, want.f, want.x)
            : freeSeat(r, want.kind, want.f, want.x, want.y),
      };
    else if (r.kid.errand.do === "be" && r.kid.legs.length > 0)
      this.look.ghost = r.kid.errand;
  }

  setWay(way: Way): void {
    if (this.hands.way === way) return;
    this.hands.way = way;
    this.host.onWay(way);
    if (this.isMoved || this.isIn) return;
    if (way === "hide") this.free = null;
    else {
      const { x, y } = this.eye.shot;
      const v = this.you();
      this.free = this.eye.close((x + v.x * 2) / 3, (y + v.y * 2) / 3);
    }
  }

  // ---- In, and out again

  /** A tap on the room you are in, or on yourself, and the picture goes in. */
  private enter(px: number, py: number, hit: Hit): void {
    const r = this.round;
    if (this.isIn) {
      // Through the doorway, and you aren't going there yourself: out.
      const { room } = this.nook;
      const isStill = this.hands.way === "look" || isHid(r);
      if (!isStill || hit.on !== "floor") return;
      const { x } = this.eye.toHouse(px, py);
      if (x < room.x0 - 0.1 || x > room.x1 + 0.1) this.goOut();
      return;
    }
    if (!this.isPlaying || r.ending || r.kid.at.link) return;
    const does = r.gran.doing.do;
    // With her at your heels a tap is where to run, and nothing else.
    if (does === "gasp" || does === "chase") return;
    if (hit.on === "clock" && r.isClockLit) return;
    // Stairs lead away from here; and while you look, things have names.
    if (hit.on === "link") return;
    if (this.hands.way === "look" && hit.on !== "floor" && hit.on !== "self")
      return;
    const room = roomAt(r.house, r.kid.at);
    const at = this.eye.toHouse(px, py);
    if (
      hit.on !== "self" &&
      (at.f !== room.f || at.x < room.x0 || at.x > room.x1)
    )
      return;
    this.goIn();
  }

  goIn(): void {
    const r = this.round;
    if (this.isIn || !this.isPlaying || r.kid.at.link) return;
    this.isIn = true;
    this.coast = { x: 0, y: 0 };
    const room = roomAt(r.house, r.kid.at);
    this.nook.low = this.eye.foot;
    this.nook.open(room, this.you(), this.guest(room), this.eye.aspect);
    this.host.onInto(true);
  }

  /** You are something in here, and she isn't: there is a look from the door. */
  get canPeek(): boolean {
    const r = this.round;
    return (
      this.isIn &&
      this.mode === "play" &&
      isHid(r) &&
      !r.ending &&
      this.guest(this.nook.room) === null
    );
  }

  get isPeeking(): boolean {
    return this.nook.isPeeking;
  }

  /** What she would see, as long as you hold it. It only shows. */
  peek(isOn: boolean): void {
    const { nook, round: r } = this;
    nook.peek(
      isOn && this.canPeek
        ? peekAt(r.house, nook.room, this.you(), r.gran.at.x)
        : null
    );
  }

  goOut(): void {
    if (!this.isIn) return;
    this.nook.peek(null);
    this.isIn = false;
    this.coast = { x: 0, y: 0 };
    this.find();
    this.host.onInto(false);
  }

  /** At once: what comes next is filmed from the front. */
  private cutOut(): void {
    this.isIn = false;
    this.into = 0;
    this.eye.enter(null, null, 0);
  }

  /** Gran, if she is in there with you. */
  private guest(room: Room): Guest {
    const { house, gran } = this.round;
    const { at } = gran;
    if (at.link || roomAt(house, at) !== room) return null;
    return { x: at.x, y: floorY(at.f), z: Z_WALK };
  }

  /** Each picture: where the camera is in there, or on its way. */
  private swoop(dt: number): void {
    const r = this.round;
    const { nook, eye } = this;
    const { at } = r.kid;
    const isHere = !at.link && roomAt(r.house, at) === nook.room;
    // Off to another room: you see where you are going.
    if (this.isIn && !isHere) this.goOut();
    const way = (this.isIn ? dt : -dt) / SWOOP;
    this.into = this.isCalm
      ? Number(this.isIn)
      : Math.max(0, Math.min(1, this.into + way));
    if (this.into <= 0) {
      eye.enter(null, null, 0);
      return;
    }
    const guest = this.guest(nook.room);
    if (nook.isPeeking && !this.canPeek) nook.peek(null);
    // With a hand on you it is you that moves, and not the picture.
    const you = this.hands.isPlacing ? null : this.you();
    if (isHere) nook.step(you, guest, dt, this.isCalm);
    eye.enter(nook.pose(eye.aspect), nook.room, this.into);
  }

  /** Back to you. */
  find(): void {
    if (this.isIn) {
      this.nook.middle();
      return;
    }
    this.isMoved = false;
    this.coast = { x: 0, y: 0 };
    const v = this.you();
    this.free =
      this.hands.way === "look" ? this.eye.close(v.x, v.y + 0.7) : null;
  }

  /** To somewhere in the house, as near as it is now. */
  lookTo(x: number, y: number): void {
    if (this.isIn) {
      const room = roomAt(this.round.house, this.round.gran.at);
      if (room === this.nook.room) {
        this.nook.face(x);
        return;
      }
      this.goOut();
    }
    this.isMoved = true;
    this.coast = { x: 0, y: 0 };
    this.free = this.eye.free({ x, y, tall: this.eye.shot.tall });
  }

  private pan(dx: number, dy: number): void {
    if (this.isIn) {
      const most = Math.min(this.eye.width, this.eye.height * 1.4);
      this.nook.turn(dx / most, dy / this.eye.height);
      return;
    }
    // On its way out, a finger still coming off the glass changes nothing.
    if (this.into > 0) return;
    const k = this.eye.scale;
    const { x, y, tall } = this.free ?? this.eye.shot;
    this.free = this.eye.free({ x: x - dx / k, y: y + dy / k, tall });
    this.isMoved = true;
    // Right under the finger, and not after it.
    this.eye.cut(this.free);
  }

  private zoom(k: number, px: number, py: number): void {
    if (this.isIn) {
      if (this.nook.pinch(k)) this.goOut();
      return;
    }
    if (this.into > 0) return;
    const { x, y, tall } = this.eye.shot;
    const to = this.eye.free({ x, y, tall: tall * k });
    // What is under the fingers stays there.
    const grew = to.tall / tall - 1;
    const ax = (px / this.eye.width - 0.5) * tall * this.eye.aspect;
    const ay = (0.5 - py / this.eye.height) * tall;
    this.free = this.eye.free({
      x: x - ax * grew,
      y: y - ay * grew,
      tall: to.tall,
    });
    this.isMoved = true;
    this.eye.cut(this.free);
    // Nearer and nearer to the room you are in: then in.
    if (k < 1 && to.tall < NEAR) {
      const { kid, house } = this.round;
      const room = roomAt(house, kid.at);
      const at = this.eye.toHouse(px, py);
      if (at.f === room.f && at.x > room.x0 && at.x < room.x1) this.goIn();
    }
  }

  private you(): Vec {
    const r = this.round;
    const v = { x: 0, y: 0, z: 0 };
    return kidPoint(r, v);
  }

  /** The round again. False when there is nothing to tell. */
  tell(): boolean {
    const tale = new Tale(this.reel, tell(this.round), this.round);
    if (!tale.next()) return false;
    this.cutOut();
    this.ended = this.round;
    this.tale = tale;
    this.mode = "tell";
    this.look.cast.isTold = true;
    return true;
  }

  /** The next moment; false when that was the last. */
  tellOn(): boolean {
    if (this.tale?.next()) return true;
    this.rest();
    return false;
  }

  /** As it ended, with nobody's hands on it. */
  rest(): void {
    this.cutOut();
    this.tale = null;
    this.mode = "rest";
    this.look.cast.isTold = false;
    if (!this.ended) return;
    this.round = this.ended;
    this.ended = null;
    this.look.open(this.round);
  }

  /** A little picture of one of her things, for the notebook. */
  picture(kind: Own): string {
    return pictureOf(this.gl, this.look, kind);
  }

  // ---- Every picture

  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) return;
    this.gl.setPixelRatio(
      Math.min(
        RUNGS[this.rung].dots,
        window.devicePixelRatio,
        Math.sqrt(MOST / (w * h))
      )
    );
    this.gl.setSize(w, h, false);
    this.post?.resize(this.canvas.width, this.canvas.height);
    this.look.resize(h, this.gl.getPixelRatio());
    // The canvas wears the screen's own inset as a margin that does nothing; the
    // buttons stand 12 off the edge as it is (SAFE_BOTTOM).
    const bar = parseFloat(getComputedStyle(this.canvas).scrollMarginBottom);
    this.eye.resize(w, h, Math.max(0, (bar || 0) - 12));
    this.isDirty = true;
  }

  private step(): void {
    if (this.mode === "show") {
      const isNew = this.show.step();
      this.round = this.show.round;
      if (isNew) this.look.open(this.round);
      else this.look.hear(this.round.events, this.round);
      return;
    }
    const r = this.round;
    if (this.mode !== "play" || r.phase === "over") return;
    const sent = this.queue;
    this.queue = [];
    this.reel.keep(r, sent);
    step(r, sent);
    if (r.ending) {
      this.mode = "end";
      this.hands.cancel();
    }
    if (r.events.length === 0) return;
    this.look.hear(r.events, r);
    for (const e of r.events) {
      if (e.is === "pass") this.treat = this.time;
      // She is right there: that is worth a picture.
      const isYou = "key" in e && e.key === r.things.length;
      if ((e.is === "eye" && isYou) || e.is === "pass")
        this.album.ask(r.tick / TICKS + (e.is === "eye" ? 0.5 : 0));
      else if (e.is === "poke" && e.target === r.things.length)
        this.album.ask(r.tick / TICKS + 0.1);
    }
    // Seen! Eyes front: the picture comes back to you, and a tap is a tap.
    if (r.events.some((e) => e.is === "gasp")) {
      this.isMoved = false;
      this.setWay("hide");
      this.find();
    }
    this.host.onEvents(r.events, r);
  }

  /** Two people on one floor, or the one that matters. */
  private both(r: Round, x: number, f: number, tall: number, up = 0.06): Shot {
    const { gran } = r;
    const isNear =
      gran.at.f === f && !gran.at.link && Math.abs(gran.at.x - x) < 6.5;
    const mid = isNear ? (gran.at.x + x) / 2 : x;
    const wide = (isNear ? Math.abs(gran.at.x - x) : 0) + 3.4;
    const size = Math.max(tall, wide / this.eye.aspect);
    // The words go under the picture, so what matters is a little above it.
    const y = floorY(f) + 1.25 - size * up;
    const shot = this.eye.within({ x: mid, y, tall: size });
    // How it went is written over the snow, and whoever it is about above it.
    return this.mode === "rest" || this.mode === "tell" ? { ...shot, y } : shot;
  }

  private aim(): Shot {
    const r = this.round;
    const { whole, aspect } = this.eye;
    if (this.mode === "show") {
      const { top, bottom, left } = this.kept ?? AT_FIRST;
      const { width: w, height: h, view } = this.eye;
      const room = Math.max(h / 4, h - top - bottom);
      // Held upright there isn't room for the house: after Gran, then, with
      // all three floors between the name and what is written.
      if (aspect < 1) {
        const tall = Math.max(7.6 / aspect, (3.15 * STOREY * h) / room);
        const { x } = this.eye.within({ x: r.gran.at.x, y: 0, tall });
        return { x: this.isCalm ? 9.1 : x, ...this.eye.over(tall, bottom) };
      }
      const sway = this.isCalm ? 0 : Math.sin(this.time * 0.13);
      const tall = Math.max(
        ((view.y1 - view.y0) * h) / room,
        ((view.x1 - view.x0) * h * 1.04) / (w - left)
      );
      const spare = Math.max(0, (room * tall) / h - (view.y1 - view.y0));
      const { y } = this.eye.over(tall, bottom);
      return {
        x: whole.x - ((left / 2) * tall) / h + sway * 0.25,
        y: y - spare / 2,
        tall,
      };
    }
    if (this.mode === "tell" && this.tale?.beat) {
      const t = this.tale;
      const { width: w, height: h } = this.eye;
      // Over what the house has to say about it.
      const under = w < 640 && h > w ? -0.03 : (h < 500 ? 88 : 150) / h / 2;
      const { at } = t.beat!;
      const tall = t.is === "back" ? 6.4 : t.is === "held" ? 4.3 : 4.9;
      return this.both(t.round, at.x, at.f, tall, under);
    }
    if (this.mode === "end" || this.mode === "rest")
      return this.both(
        r,
        r.kid.at.x,
        r.kid.at.f,
        this.mode === "end" ? 4.4 : 5.6,
        this.mode === "end" ? 0.06 : 0.24
      );
    if (this.free) return this.free;
    const v = this.you();
    if (this.isClose) return this.eye.near(v.x, v.y);
    // Bent over you, or over the one beside you: nothing else matters now.
    const isOver = isHid(r) && CLOSE_BY.has(r.gran.doing.do) && gapTo(r) < 2.3;
    if (isOver && !this.isCalm)
      return this.eye.about({
        ...this.both(r, r.kid.at.x, r.kid.at.f, 5, 0),
        y: floorY(r.kid.at.f) + 1.45,
      });
    return this.eye.play(v.x, v.y, this.isCalm ? 0 : this.closeness);
  }

  /** You are placing yourself, or she has just walked on. */
  private get isClose(): boolean {
    if (this.time - this.treat < TREAT) return !this.isCalm;
    const { round: r, time } = this;
    return (
      this.mode === "play" &&
      r.kid.as !== null &&
      time - this.nudged < CLOSE &&
      (r.phase === "count" || gapTo(r) > 4.5)
    );
  }

  /** As it looked when that happened. */
  photo(t: number): string | null {
    return this.album.near(t);
  }

  private readonly frame = (ms: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const gone = (ms - this.last) / 1000;
    const dt = Math.min(0.1, gone);
    this.last = ms;
    if (this.isPaused && !this.isDirty) return;
    const isDue = this.isDirty;
    this.isDirty = false;
    const down = this.pace.frame(gone);
    if (this.pace.isProbing) return;
    if (down > 0) this.ease(down);
    if (!this.isPaused) this.go(dt);
    const r = this.round;
    this.look.mood(this.mode);
    const { weather } = this.look;
    weather.isCalm = this.isCalm;
    // It snows as long as the round goes on.
    weather.fell(
      this.mode === "show"
        ? 0.03
        : 0.085 * Math.min(1, r.tick / TICKS / (r.night.count + r.night.hunt))
    );
    this.haunt(dt);
    this.swoop(dt);
    const isPose = this.look.sync(r, this.time, dt, this.eye);
    const swift =
      this.mode === "show" && this.eye.aspect < 1
        ? 0.7
        : this.isPlaying
          ? this.free
            ? 5
            : 2.6
          : this.mode === "tell"
            ? 3.4
            : 1.7;
    const lean = this.isCalm ? 0 : heelOf(r) * LEAN;
    this.eye.lean += (lean - this.eye.lean) * (1 - Math.exp(-dt * 5));
    this.eye.go(this.watch ?? this.aim(), dt, swift);
    this.look.seenFrom(this.eye);
    if (r.sea) this.look.level(this.eye);
    this.hasPose ||= isPose;
    // It is a film: with nothing moving under a finger, each picture of it is
    // held for a moment, and can be twice as rich for the same warm battery.
    if (this.held || this.hands.isDragging || this.eye.isMoving)
      this.moved = ms;
    this.isMoving = ms - this.moved < SETTLE;
    if (isDue || this.isMoving || ms - this.drawn > HOLD) {
      this.album.isCovered = gapTo(r) < 0.9;
      // Pictures for afterwards are all from the front, wherever you are.
      const isPhoto =
        this.into > 0 &&
        this.mode === "play" &&
        this.album.isDue(r.tick / TICKS);
      if (isPhoto) this.snap(r);
      this.draw(this.hasPose, (ms - this.drawn) / 1000);
      if (this.mode === "play") {
        const v = this.you();
        const half = r.kid.as ? KINDS[r.kid.as].tall / 2 : 0.5;
        const p = this.eye.toScreen(v.x, v.y + half, v.z);
        this.album.take(this.canvas, r.tick / TICKS, p, this.eye);
      }
      this.drawn = ms;
      this.hasPose = false;
    }
    this.host.onFrame(this, dt);
  };

  /** One picture from before the house, and the camera back where it was. */
  private snap(r: Round): void {
    const { eye, look } = this;
    const v = this.you();
    eye.enter(null, null, 0);
    eye.cut(eye.near(v.x, v.y));
    look.seenFrom(eye);
    this.draw(false, 0);
    const tall = r.kid.as ? KINDS[r.kid.as].tall : 1;
    const p = eye.toScreen(v.x, v.y + tall / 2, v.z);
    this.album.take(this.canvas, r.tick / TICKS, p, eye);
    eye.enter(this.nook.pose(eye.aspect), this.nook.room, this.into);
    eye.cut(this.aim());
    look.seenFrom(eye);
  }

  private go(dt: number): void {
    this.time += dt;
    if (this.mode === "tell" && this.tale) {
      const t = this.tale;
      const isHeld = t.frame(dt * this.speed, (events, r) => {
        this.look.hear(events, r);
        this.host.onTold(events, r);
      });
      this.round = t.round;
      if (isHeld) this.host.onHeld(t.beat!, t.index);
      return;
    }
    if (this.isPlaying) {
      this.hands.tick(dt);
      const { x, y } = this.coast;
      if (Math.hypot(x, y) > 12 && !this.hands.isDragging) {
        this.pan(x * dt, y * dt);
        const k = Math.exp(-dt * 4.2);
        this.coast = { x: x * k, y: y * k };
      }
    }
    if (this.mode === "play") {
      const r = this.round;
      const { push } = r.kid;
      if (push) this.nudged = push.secs < GOING ? this.time : -99;
      const isTense = r.phase === "hunt" && isHid(r) && gapTo(r) < 2.6;
      this.closeness +=
        ((isTense ? 1 : 0) - this.closeness) * (1 - Math.exp(-dt * 1.3));
    }
    if (this.waits) return;
    const isTreat = this.time - this.treat < TREAT * 0.7;
    this.over += dt * this.speed * (isTreat ? SLOW : 1) * TICKS;
    while (this.over >= 1) {
      this.over -= 1;
      this.step();
    }
  }

  /** The device can't keep up: fewer dots, then a plainer finish. */
  private ease(down: number): void {
    if (this.rung >= RUNGS.length - 1) return;
    this.rung = Math.min(RUNGS.length - 1, this.rung + down);
    const { is } = RUNGS[this.rung];
    if (is === "fair") this.post?.goFair();
    if (is === "plain") {
      this.post?.goPlain();
      this.look.goPlain();
    }
    this.resize();
  }

  private draw(isPose: boolean, dt: number): void {
    if (isPose) this.gl.shadowMap.needsUpdate = true;
    const { post, tale } = this;
    if (post) post.tall = this.eye.isInside ? ROOM_LENS : null;
    if (!post) {
      this.gl.render(this.look.scene, this.eye.camera);
      return;
    }
    const isTold = this.mode === "tell";
    this.old += ((isTold ? 1 : 0) - this.old) * (1 - Math.exp(-dt * 6));
    post.film(
      this.old < 0.01 ? 0 : this.old,
      // Nothing tears for somebody who asked for less of that.
      this.isCalm ? 0 : (tale?.rush ?? 0),
      this.look.frame
    );
    if (tale?.beat) this.shine(tale, dt);
    post.draw(this.gl, this.look.scene, this.eye.camera, this.isMoving);
  }

  /** The torch the house tells by: on what gave you away, and on her. */
  private shine(tale: Tale, dt: number): void {
    const { eye, post } = this;
    const spot = (x: number, y: number) => {
      const p = eye.toScreen(x, y, Z_WALK);
      return [p.x / eye.width, 1 - p.y / eye.height] as const;
    };
    const { at } = tale.beat!;
    const { gran } = tale.round;
    const isSeen = gran.at.f === at.f && !gran.at.link;
    // It is dark while it runs back; then the light comes up.
    const on = tale.is === "back" ? 0 : 1;
    this.torch += (on - this.torch) * (1 - Math.exp(-dt * 5));
    post!.shine(
      spot(at.x, floorY(at.f) + 0.6),
      spot(gran.at.x + 0.1, floorY(gran.at.f) + 1.3),
      (1.25 / eye.shot.tall) * (0.5 + 0.5 * this.torch),
      this.torch,
      isSeen ? this.torch * 0.8 : 0
    );
  }

  /** For tests: that many seconds, now. */
  skip(seconds: number): void {
    this.waits = null;
    for (let i = 0; i < seconds * TICKS && this.mode === "play"; i += 1)
      this.step();
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.post?.dispose();
    this.look.dispose();
    this.gl.dispose();
    // Two houses are one tap apart, and an iPad has no room for both. (Not
    // while the page is still up: then somebody draws on it again.)
    window.setTimeout(() => {
      if (!this.gl.domElement.isConnected) this.gl.forceContextLoss();
    });
  }
}
