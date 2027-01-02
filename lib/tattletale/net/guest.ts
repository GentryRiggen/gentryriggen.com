import type { Link } from "./link";
import { heard, patched, runsOf, slim } from "./pack";
import { isWayBack } from "./pictures";
import {
  ASLEEP_MS,
  BEAT_MS,
  GAP_MS,
  KEEP,
  MAKER,
  MOST_STEPS,
  PROTOCOL,
  readRoom,
  type Room,
  SILENT_MS,
} from "./room";
import {
  DT,
  type Json,
  type Netted,
  PLAYER_IDS,
  type PlayerId,
  TICKS,
} from "./types";

/**
 * Any other device: it sends what its player does, and draws what it is told.
 * Its own player moves at once, by the same rules the maker plays by, and is
 * put right gently when the maker's word comes. Everybody else is drawn a
 * tenth of a second ago, between two things that are known.
 */

/** bye: they went home. old, full: we can't come in. */
export type End = "bye" | "old" | "full";

export interface GuestHooks {
  onRoom(): void;
  /** The wire is gone. `back` is the way in again, if we ever were in. */
  onMissing(back: string | null): void;
  onEnd(why: End): void;
}

/** Ticks behind what was last told that the others are drawn. */
const LATE = 6;
/** The most that a shaky network may add to that. */
const LATER = 9;
/** Farther from where the maker has us than this, and it is no slip. */
const JUMP = 0.6;
/** What is sent again until it is known to have come. */
const AGAIN = 60;

interface Snap<View> {
  tick: number;
  view: View;
}

export class GuestRoom<State, Input, View> {
  me: PlayerId = 1;
  room: Room | null = null;
  view: View | null = null;
  /** The maker has put theirs down for a moment. */
  isMakerAway = false;
  private back: string | null;
  private link: Link | null = null;
  private snaps: Snap<View>[] = [];
  private own: View | null = null;
  /** What was done and isn't known to have been played, oldest first. */
  private done: Input[] = [];
  private seq = 0;
  private acked = -1;
  private playing = 0;
  private late = 0;
  private over = 0;
  private sentAt = 0;
  private heardAt: number;
  private at: number;

  constructor(
    private readonly game: Netted<State, Input, View>,
    private readonly hooks: GuestHooks,
    private readonly now: () => number = () => performance.now(),
    back: string | null = null
  ) {
    this.back = back;
    this.at = this.heardAt = now();
  }

  /** A wire that is open, the first or a new one. */
  join(link: Link): void {
    this.link?.close();
    this.link = link;
    this.isMakerAway = false;
    this.forget();
    this.at = this.heardAt = this.now();
    link.onSure = (text) => this.hear(heard(text));
    link.onQuick = (text) => this.hearQuick(heard(text));
    link.onLost = () => this.miss();
    link.sure(JSON.stringify({ t: "hi", v: PROTOCOL }));
  }

  private forget(): void {
    this.snaps = [];
    this.own = null;
    this.done = [];
    this.acked = this.seq - 1;
  }

  private miss(): void {
    if (!this.link) return;
    this.link.close();
    this.link = null;
    this.hooks.onMissing(this.back);
  }

  private end(why: End): void {
    this.link?.close();
    this.link = null;
    this.hooks.onEnd(why);
  }

  private hear(word: { [key: string]: Json } | null): void {
    if (!word) return;
    this.heardAt = this.now();
    if (word.t === "bye" || word.t === "old" || word.t === "full")
      this.end(word.t);
    else if (word.t === "away" || word.t === "here") {
      this.isMakerAway = word.t === "away";
      this.hooks.onRoom();
    } else if (word.t === "in") {
      if (!PLAYER_IDS.includes(word.you as PlayerId) || word.you === MAKER)
        return;
      this.me = word.you as PlayerId;
      if (isWayBack(word.back)) this.back = word.back;
    } else if (word.t === "room") {
      const room = readRoom(word.room);
      if (!room) return;
      if (room.round !== this.room?.round) {
        this.forget();
        this.view = null;
      }
      this.room = room;
      this.hooks.onRoom();
    } else if (word.t === "last" && word.n === this.room?.round) {
      const { view } = word;
      if (!this.game.isView(view)) return;
      this.forget();
      this.view = view;
      this.hooks.onRoom();
    }
  }

  private hearQuick(word: { [key: string]: Json } | null): void {
    if (!word) return;
    this.heardAt = this.now();
    const { s: tick, b: base, a: acked, p } = word;
    if (word.n !== this.room?.round || this.room?.stage !== "round") return;
    if (typeof tick !== "number" || typeof acked !== "number") return;
    const newest = this.snaps[this.snaps.length - 1];
    if (newest && tick <= newest.tick) return;
    const from = this.snaps.find((s) => s.tick === base);
    if (!from && base !== -1) return;
    let view: Json;
    try {
      view = patched((from?.view ?? null) as Json, p);
    } catch {
      return;
    }
    if (!this.game.isView(view)) return;
    if (!newest) this.playing = tick - LATE;
    this.snaps.push({ tick, view });
    if (this.snaps.length > KEEP / 3) this.snaps.shift();
    // How far off it came from when it was due, a little at a time.
    const off = Math.abs(tick - LATE - this.late - this.playing);
    this.late += (Math.min(LATER, off) - this.late) * 0.05;
    this.settle(view, acked);
  }

  /** The maker's word on where we are, and what we have done since on top. */
  private settle(told: View, acked: number): void {
    while (this.done.length && this.acked < acked) {
      this.done.shift();
      this.acked += 1;
    }
    const right = slim(told) as View;
    for (const input of this.done) this.game.predict(right, this.me, input, DT);
    if (this.own === null) {
      this.own = right;
      return;
    }
    const near = slim(this.own) as View;
    const off = this.game.carry(right, near, this.me);
    this.own = off > JUMP ? right : this.game.blend(this.own, right, 0.25);
  }

  /** As in MakerRoom. */
  frame(dt: number, take: () => Input): void {
    const now = this.now();
    if (now - this.at > GAP_MS) this.heardAt = now;
    this.at = now;
    const { link, room } = this;
    if (!link) return;
    if (now - this.heardAt > (this.isMakerAway ? ASLEEP_MS : SILENT_MS))
      return this.miss();
    const isOn =
      room?.stage === "round" && room.missing.length === 0 && !this.isMakerAway;
    if (isOn && this.own) this.play(dt, take);
    if (now - this.sentAt < (isOn ? 1000 / 31 : BEAT_MS)) return;
    this.sentAt = now;
    const some = this.done.slice(0, AGAIN);
    link.quick(
      JSON.stringify({
        g: this.snaps[this.snaps.length - 1]?.tick,
        ...(isOn && some.length
          ? {
              n: room.round,
              i: this.acked + 1,
              r: runsOf(some as unknown as Json[]),
            }
          : {}),
      })
    );
  }

  private play(dt: number, take: () => Input): void {
    this.over = Math.min(this.over + dt * TICKS, MOST_STEPS);
    while (this.over >= 1) {
      this.over -= 1;
      // So far behind that there is no use in running on.
      if (this.done.length >= KEEP) break;
      const input = slim(take()) as Input;
      this.done.push(input);
      this.seq += 1;
      this.game.predict(this.own!, this.me, input, DT);
    }
    const last = this.snaps[this.snaps.length - 1];
    const due = last.tick - LATE - this.late;
    const off = due - this.playing;
    // A little faster or slower is never seen; a jump is for when it's hopeless.
    if (Math.abs(off) > TICKS / 2) this.playing = due;
    else
      this.playing +=
        dt * TICKS * (1 + Math.max(-0.12, Math.min(0.12, off * 0.04)));
    let i = this.snaps.length - 1;
    while (i > 0 && this.snaps[i - 1].tick >= this.playing) i -= 1;
    const b = this.snaps[i];
    const a = this.snaps[i - 1] ?? b;
    const k =
      a === b ? 1 : Math.max(0, (this.playing - a.tick) / (b.tick - a.tick));
    const view = this.game.blend(a.view, b.view, Math.min(1, k));
    this.game.carry(this.own!, view, this.me);
    this.view = view;
  }

  again(): void {
    this.link?.sure('{"t":"again"}');
  }

  sleep(isAsleep: boolean): void {
    this.link?.sure(isAsleep ? '{"t":"away"}' : '{"t":"here"}');
  }

  /** `isForGood`: no; the page is only going, and may be back. */
  leave(isForGood: boolean): void {
    const { link } = this;
    if (!link) return;
    this.link = null;
    link.sure(isForGood ? '{"t":"bye"}' : '{"t":"gone"}');
    link.onLost = () => {};
    setTimeout(() => link.close(), 150);
  }
}
