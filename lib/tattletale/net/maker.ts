import type { Link } from "./link";
import { type Patch, diff, heard, inputsOf, slim } from "./pack";
import { newWayBack } from "./pictures";
import {
  ASLEEP_MS,
  BEAT_MS,
  GAP_MS,
  KEEP,
  MAKER,
  MOST_STEPS,
  nextSeeker,
  PROTOCOL,
  type Room,
  SILENT_MS,
  snapEvery,
  WAIT_MS,
} from "./room";
import { type Json, type Netted, PLAYER_IDS, type PlayerId } from "./types";

/**
 * The device that made the game runs it. The others send what they do; it
 * plays it, and tells each what that one may see and nothing more.
 */

interface Seat<Input> {
  link: Link | null;
  /** Its own way back in. */
  back: string;
  /** What it did and hasn't been played yet, and the number of the first. */
  queue: Input[];
  next: number | null;
  last: Input;
  /** What it was told, by tick, until it says it has one. */
  told: Map<number, Json>;
  base: number;
  heardAt: number;
  saidAt: number;
  isAsleep: boolean;
  /** When it went missing. */
  lostAt: number | null;
}

export interface MakerHooks {
  /** Something in `room` is new. */
  onRoom(): void;
  /** That one's wire is gone: leave the door at `back` open. */
  onMissing(player: PlayerId, back: string): void;
  /** And won't be coming, or is in again: the door can shut. */
  onSettled(player: PlayerId): void;
  /** Left, or was waited for long enough. */
  onLeft(player: PlayerId): void;
}

/** More steps behind than this, and those with nothing in them are let go. */
const BEHIND = 8;

export class MakerRoom<State, Input, View> {
  readonly me = MAKER;
  room: Room = {
    players: [MAKER],
    seeker: MAKER,
    stage: "lobby",
    round: 0,
    missing: [],
  };
  view: View | null = null;
  private state: State | null = null;
  private readonly seats = new Map<PlayerId, Seat<Input>>();
  private tick = 0;
  private over = 0;
  private at: number;
  private readonly every: number;
  /** What the maker sees: after the last step, and the one before. */
  private last: View | null = null;
  private was: View | null = null;

  constructor(
    private readonly game: Netted<State, Input, View>,
    private readonly hooks: MakerHooks,
    private readonly now: () => number = () => performance.now(),
    private readonly seed: () => number = () =>
      crypto.getRandomValues(new Uint32Array(1))[0] | 0
  ) {
    this.at = now();
    this.every = snapEvery(game.ticks);
  }

  // ---- Who is in

  /** Somebody new. They are in once they have said hello. */
  welcome(link: Link): void {
    let player: PlayerId | null = null;
    link.onSure = (text) => {
      const word = heard(text);
      if (player !== null) return this.hear(player, word);
      if (word?.t !== "hi") return;
      if (word.v !== PROTOCOL) return link.sure('{"t":"old"}');
      const free = PLAYER_IDS.find(
        (p) => p !== MAKER && !this.room.players.includes(p)
      );
      if (free === undefined || this.room.stage === "round")
        return link.sure('{"t":"full"}');
      player = free;
      const seat: Seat<Input> = {
        link,
        back: newWayBack(),
        queue: [],
        next: null,
        last: this.game.idle,
        told: new Map(),
        base: -1,
        heardAt: this.now(),
        saidAt: 0,
        isAsleep: false,
        lostAt: null,
      };
      this.seats.set(free, seat);
      this.wire(free, seat, link);
      this.set({
        players: [...this.room.players, free].sort((a, b) => a - b),
      });
    };
  }

  /** One of ours, back by their own door. */
  welcomeBack(player: PlayerId, link: Link): void {
    link.onSure = (text) => {
      const seat = this.seats.get(player);
      const word = heard(text);
      if (word?.t !== "hi" || word.v !== PROTOCOL || !seat) return;
      seat.link?.close();
      Object.assign(seat, {
        link,
        queue: [],
        next: null,
        last: this.game.idle,
        told: new Map(),
        base: -1,
        heardAt: this.now(),
        isAsleep: false,
        lostAt: null,
      });
      this.wire(player, seat, link);
      this.hooks.onSettled(player);
      this.set({ missing: this.room.missing.filter((p) => p !== player) });
      if (this.room.stage === "over") this.tellLast(player);
    };
  }

  private wire(player: PlayerId, seat: Seat<Input>, link: Link): void {
    link.onSure = (text) => this.hear(player, heard(text));
    link.onQuick = (text) => this.hearQuick(seat, text);
    link.onLost = () => {
      if (seat.link === link) this.miss(player);
    };
    link.sure(JSON.stringify({ t: "in", you: player, back: seat.back }));
  }

  private miss(player: PlayerId): void {
    const seat = this.seats.get(player);
    if (!seat || seat.lostAt !== null) return;
    seat.link?.close();
    seat.link = null;
    seat.lostAt = this.now();
    this.hooks.onMissing(player, seat.back);
    this.set({ missing: [...new Set([...this.room.missing, player])] });
  }

  private drop(player: PlayerId): void {
    const seat = this.seats.get(player);
    if (!seat) return;
    this.seats.delete(player);
    seat.link?.close();
    const { room } = this;
    const players = room.players.filter((p) => p !== player);
    // Nobody left to look, or nobody left to look for.
    const isSpoilt =
      room.stage === "round" && (player === room.seeker || players.length < 2);
    if (isSpoilt) this.view = this.state = null;
    this.hooks.onSettled(player);
    this.set({
      players,
      missing: room.missing.filter((p) => p !== player),
      ...(isSpoilt || (room.stage === "over" && players.length < 2)
        ? { stage: "lobby" }
        : {}),
      ...(player === room.seeker && (isSpoilt || room.stage === "lobby")
        ? { seeker: nextSeeker(players, player) }
        : {}),
    });
    this.hooks.onLeft(player);
  }

  /** Enough waiting: on without whoever is missing. */
  stopWaiting(): void {
    for (const p of [...this.room.missing]) this.drop(p);
  }

  private set(change: Partial<Room>): void {
    this.room = { ...this.room, ...change };
    const text = JSON.stringify({ t: "room", room: this.room });
    for (const { link } of this.seats.values()) link?.sure(text);
    this.hooks.onRoom();
  }

  // ---- What they say

  private hear(player: PlayerId, word: { [key: string]: Json } | null): void {
    const seat = this.seats.get(player);
    if (!seat || !word) return;
    seat.heardAt = this.now();
    if (word.t === "bye") this.drop(player);
    // The page is going: perhaps only to come back.
    else if (word.t === "gone") this.miss(player);
    else if (word.t === "away" || word.t === "here") {
      seat.isAsleep = word.t === "away";
      const others = this.room.missing.filter((p) => p !== player);
      this.set({ missing: seat.isAsleep ? [...others, player] : others });
    } else if (word.t === "again" && this.room.stage === "over") this.start();
  }

  private hearQuick(seat: Seat<Input>, text: string): void {
    seat.heardAt = this.now();
    const word = heard(text);
    if (!word) return;
    if (typeof word.g === "number" && seat.told.has(word.g)) {
      seat.base = Math.max(seat.base, word.g);
      for (const t of seat.told.keys()) if (t < seat.base) seat.told.delete(t);
    }
    // What was done in another round is over with.
    const { i: first } = word;
    if (word.n !== this.room.round || typeof first !== "number") return;
    if (!Number.isSafeInteger(first) || first < 0) return;
    let seq = first;
    if (seat.next === null) seat.next = seq;
    for (const raw of inputsOf(word.r, KEEP)) {
      if (seq === seat.next + seat.queue.length && seat.queue.length < KEEP) {
        // Not one of ours? Then nothing was done; but the count must hold.
        seat.queue.push(this.game.readInput(raw) ?? this.game.idle);
      }
      seq += 1;
    }
    // So late that what came between is lost for good.
    if (first > seat.next + seat.queue.length) {
      seat.queue = [];
      seat.next = seq;
    }
  }

  private take(seat: Seat<Input>): Input {
    if (seat.next === null || seat.queue.length === 0)
      return this.game.still(seat.last);
    while (
      seat.queue.length > BEHIND &&
      JSON.stringify(this.game.still(seat.queue[0])) ===
        JSON.stringify(seat.queue[0])
    ) {
      seat.queue.shift();
      seat.next += 1;
    }
    seat.last = seat.queue.shift()!;
    seat.next += 1;
    return seat.last;
  }

  // ---- The round

  seek(player: PlayerId): void {
    if (this.room.stage === "lobby" && this.room.players.includes(player))
      this.set({ seeker: player });
  }

  start(): void {
    const { players, stage, seeker, missing } = this.room;
    if (stage === "round" || players.length < 2 || missing.length) return;
    const looks = stage === "over" ? nextSeeker(players, seeker) : seeker;
    this.state = this.game.newState(players, looks, this.seed());
    this.was = null;
    this.view = this.last = slim(this.game.seenBy(this.state, MAKER)) as View;
    for (const seat of this.seats.values())
      Object.assign(seat, {
        queue: [],
        next: null,
        last: this.game.idle,
        told: new Map(),
        base: -1,
      });
    this.over = 0;
    this.set({ stage: "round", seeker: looks, round: this.room.round + 1 });
  }

  /**
   * Once for every picture drawn. `take` is asked for what the maker does, once
   * for each step.
   */
  frame(dt: number, take: () => Input): void {
    const now = this.now();
    // Asleep ourselves: nobody has been silent, we weren't listening.
    if (now - this.at > GAP_MS)
      for (const seat of this.seats.values()) seat.heardAt = now;
    this.at = now;
    for (const [player, seat] of [...this.seats]) {
      if (seat.lostAt !== null) {
        if (now - seat.lostAt > WAIT_MS) this.drop(player);
      } else if (now - seat.heardAt > (seat.isAsleep ? ASLEEP_MS : SILENT_MS))
        this.miss(player);
    }
    if (this.room.stage === "round" && this.room.missing.length === 0)
      this.play(dt, take);
    for (const seat of this.seats.values())
      if (now - seat.saidAt > BEAT_MS) {
        seat.saidAt = now;
        seat.link?.quick("{}");
      }
  }

  private play(dt: number, take: () => Input): void {
    const { game, state } = this;
    if (state === null) return;
    this.over = Math.min(this.over + dt * game.ticks, MOST_STEPS);
    while (this.over >= 1) {
      this.over -= 1;
      this.tick += 1;
      const inputs = {} as Record<PlayerId, Input>;
      for (const p of PLAYER_IDS) {
        const seat = this.seats.get(p);
        inputs[p] = p === MAKER ? take() : seat ? this.take(seat) : game.idle;
      }
      game.step(state, inputs, 1 / game.ticks);
      if (this.tick % this.every === 0)
        for (const [p, seat] of this.seats) this.tell(p, seat, state);
      this.was = this.last;
      this.last = slim(game.seenBy(state, MAKER)) as View;
      if (game.isOver(this.last)) {
        this.view = this.last;
        this.over = 0;
        this.set({ stage: "over" });
        for (const p of this.seats.keys()) this.tellLast(p);
        return;
      }
    }
    // Screens are quicker than steps: somewhere between the last two.
    if (this.last)
      this.view = this.was
        ? game.blend(this.was, this.last, this.over)
        : this.last;
  }

  private tell(player: PlayerId, seat: Seat<Input>, state: State): void {
    if (!seat.link) return;
    const view = slim(this.game.seenBy(state, player));
    const base = seat.told.get(seat.base);
    const p: Patch | undefined = base === undefined ? [view] : diff(base, view);
    seat.link.quick(
      JSON.stringify({
        s: this.tick,
        n: this.room.round,
        b: base === undefined ? -1 : seat.base,
        a: seat.next === null ? -1 : seat.next - 1,
        p,
      })
    );
    seat.saidAt = this.now();
    seat.told.set(this.tick, view);
    // It has said nothing for so long that it may have none of these.
    if (seat.told.size > KEEP / 3) {
      seat.told.clear();
      seat.base = -1;
    }
  }

  /** How it ended can't be lost on the way. */
  private tellLast(player: PlayerId): void {
    if (this.state === null) return;
    this.seats.get(player)?.link?.sure(
      JSON.stringify({
        t: "last",
        n: this.room.round,
        view: slim(this.game.seenBy(this.state, player)),
      })
    );
  }

  // ---- Coming and going

  /** This device is put down, or picked up again. */
  sleep(isAsleep: boolean): void {
    for (const { link } of this.seats.values())
      link?.sure(isAsleep ? '{"t":"away"}' : '{"t":"here"}');
  }

  leave(): void {
    for (const { link } of this.seats.values()) {
      link?.sure('{"t":"bye"}');
      // A moment for the word to get out.
      if (link) setTimeout(() => link.close(), 150);
    }
    this.seats.clear();
  }
}
