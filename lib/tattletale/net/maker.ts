import type { Link } from "./link";
import { type Patch, diff, Flood, heard, inputsOf, slim } from "./pack";
import { newWayBack } from "./number";
import {
  ASLEEP_MS,
  AWAY_COSTS,
  BEAT_MS,
  BUSY_MS,
  GAP_MS,
  HELLO_MS,
  KEEP,
  LOAD_MS,
  LOST_COSTS,
  MAKER,
  MOST_STEPS,
  nextSeeker,
  PATIENCE,
  type Room,
  SILENT_MS,
  snapEvery,
  SPEAKS,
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
  /** Put down on purpose, and when. */
  awayAt: number | null;
  /** It has the room on the screen, and no more to fetch or unpack. */
  isDrawn: boolean;
  flood: Flood;
  /** When it went missing. */
  lostAt: number | null;
  /** How much it has held the others up since the round began. */
  held: number;
}

export interface MakerHooks {
  /** Something in `room` is new. */
  onRoom(): void;
  /** One of ours has lost their wire: leave the door at `back` open. */
  onMissing(back: string): void;
  /** And won't be coming, or is in again: the door can shut. */
  onSettled(back: string): void;
  /** Left, or was waited for long enough. */
  onLeft(player: PlayerId): void;
  /** Somebody with another release of the game was turned away. */
  onOld(): void;
}

/** More steps behind than this, and those with nothing done in them go. */
const BEHIND = 8;
/** A moment for the last word to get out. */
const LAST_MS = 150;

function turnAway(link: Link, why: "old" | "full" | "bye"): void {
  link.onSure = link.onQuick = () => {};
  link.onLost = () => {};
  link.sure(JSON.stringify({ t: why }));
  setTimeout(() => link.close(), LAST_MS);
}

export class MakerRoom<State, Input, View> {
  readonly me = MAKER;
  room: Room = {
    players: [MAKER],
    seeker: MAKER,
    stage: "lobby",
    round: 0,
    missing: [],
    loading: [],
  };
  view: View | null = null;
  private state: State | null = null;
  private readonly seats = new Map<PlayerId, Seat<Input>>();
  /** Wires that haven't said who they are, and since when. */
  private readonly callers = new Map<Link, number>();
  /** Lost in the lobby: their way back, the hat they had, and `held`. */
  private readonly strays = new Map<
    string,
    { player: PlayerId; held: number }
  >();
  private hasLeft = false;
  /** This device is put down. */
  private isAsleep = false;
  /** When the clock began to wait for pictures. */
  private loadAt = 0;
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

  /** Somebody new, by the number. They are in once they have said hello. */
  welcome(link: Link): void {
    this.meet(link, null);
  }

  /** Somebody by a door that only one of ours was told of. */
  welcomeBack(back: string, link: Link): void {
    this.meet(link, back);
  }

  /** Whether that door is still worth keeping open. */
  isAwaited(back: string): boolean {
    return (
      this.strays.has(back) ||
      [...this.seats.values()].some((s) => s.back === back && s.lostAt !== null)
    );
  }

  private meet(link: Link, back: string | null): void {
    if (this.hasLeft) return link.close();
    this.callers.set(link, this.now());
    link.onQuick = () => {};
    link.onLost = () => void this.callers.delete(link);
    link.onSure = (text) => {
      // Shut already: it was too long about it, or we have begun or gone.
      if (!this.callers.delete(link)) return;
      const word = heard(text);
      if (word?.t !== "hi") return link.close();
      if (word.v !== SPEAKS) {
        this.hooks.onOld();
        return turnAway(link, "old");
      }
      for (const [player, seat] of this.seats)
        if (seat.back === back) return this.sitBack(player, seat, link);
      const { stage, players } = this.room;
      const was = back === null ? undefined : this.strays.get(back);
      const free = [was?.player, ...PLAYER_IDS].find(
        (p) => p !== undefined && p !== MAKER && !players.includes(p)
      );
      if (stage !== "lobby" || free === undefined)
        return turnAway(link, "full");
      if (back !== null) this.settle(back);
      this.sit(free, link, was?.held);
    };
  }

  /** That one has had time enough to say who it is. */
  hurry(link: Link): void {
    if (this.callers.delete(link)) link.close();
  }

  private fresh(link: Link) {
    return {
      link,
      queue: [],
      next: null,
      last: this.game.idle,
      told: new Map(),
      base: -1,
      heardAt: this.now(),
      awayAt: null,
      lostAt: null,
      isDrawn: this.room.stage !== "round",
      flood: new Flood(),
    };
  }

  private sit(player: PlayerId, link: Link, held = 0): void {
    const seat = { ...this.fresh(link), back: newWayBack(), saidAt: 0, held };
    this.seats.set(player, seat);
    this.wire(player, seat, link);
    this.set({
      players: [...this.room.players, player].sort((a, b) => a - b),
    });
  }

  private sitBack(player: PlayerId, seat: Seat<Input>, link: Link): void {
    seat.link?.close();
    Object.assign(seat, this.fresh(link));
    this.wire(player, seat, link);
    this.hooks.onSettled(seat.back);
    const { missing, loading, stage } = this.room;
    if (stage === "round" && loading.length === 0) this.loadAt = this.now();
    this.set({
      missing: missing.filter((p) => p !== player),
      // It may be a page that was loaded again, with nothing to show yet.
      ...(stage === "round" && !loading.includes(player)
        ? { loading: [...loading, player] }
        : {}),
    });
    this.tellAll(player);
  }

  private wire(player: PlayerId, seat: Seat<Input>, link: Link): void {
    const unless = (isSure: boolean, hear: (text: string) => void) => {
      return (text: string) => {
        if (seat.link !== link) return;
        if (seat.flood.hears(text, isSure, this.now())) this.drop(player);
        else hear(text);
      };
    };
    link.onSure = unless(true, (text) => this.hear(player, heard(text)));
    link.onQuick = unless(false, (text) => this.hearQuick(seat, text));
    link.onLost = () => {
      if (seat.link === link) this.miss(player);
    };
    link.sure(JSON.stringify({ t: "in", you: player, back: seat.back }));
    if (this.isAsleep) link.sure('{"t":"away"}');
  }

  /** True: that was once too often, and they are out. */
  private tries(player: PlayerId, seat: Seat<Input>, costs: number): boolean {
    seat.held += costs;
    if (seat.held < PATIENCE) return false;
    this.drop(player);
    return true;
  }

  private miss(player: PlayerId): void {
    const seat = this.seats.get(player);
    if (!seat || seat.lostAt !== null) return;
    seat.link?.close();
    seat.link = null;
    // Put down first, and then lost: that is one time and not two.
    const costs = LOST_COSTS - (seat.awayAt === null ? 0 : AWAY_COSTS);
    if (this.tries(player, seat, costs)) return;
    seat.lostAt = this.now();
    this.hooks.onMissing(seat.back);
    if (this.room.stage === "lobby") return this.stray(player, seat);
    this.set({ missing: [...new Set([...this.room.missing, player])] });
  }

  /** Nobody waits in the lobby: the hat goes at once, and the door stays. */
  private stray(player: PlayerId, seat: Seat<Input>): void {
    this.strays.set(seat.back, { player, held: seat.held });
    this.remove(player);
  }

  private settle(back: string): void {
    this.strays.delete(back);
    this.hooks.onSettled(back);
  }

  private drop(player: PlayerId): void {
    const seat = this.seats.get(player);
    if (!seat) return;
    this.settle(seat.back);
    this.remove(player);
  }

  private remove(player: PlayerId): void {
    const seat = this.seats.get(player);
    if (!seat) return;
    this.seats.delete(player);
    seat.link?.close();
    seat.link = null;
    const { room } = this;
    const players = room.players.filter((p) => p !== player);
    // Nobody left to look, or nobody left to look for.
    const isSpoilt =
      room.stage === "round" && (player === room.seeker || players.length < 2);
    if (isSpoilt) this.view = this.state = null;
    const isLobby = isSpoilt || (room.stage === "over" && players.length < 2);
    this.set({
      players,
      missing: room.missing.filter((p) => p !== player),
      loading: isLobby ? [] : room.loading.filter((p) => p !== player),
      ...(isLobby ? { stage: "lobby" } : {}),
      ...(player === room.seeker && (isSpoilt || room.stage === "lobby")
        ? { seeker: nextSeeker(players, player) }
        : {}),
    });
    this.hooks.onLeft(player);
    if (isLobby) this.noneMissing();
  }

  private noneMissing(): void {
    for (const [p, seat] of [...this.seats])
      if (seat.lostAt !== null) this.stray(p, seat);
  }

  /** Enough waiting: on without whoever is missing, or still has no room. */
  stopWaiting(): void {
    const { missing, loading } = this.room;
    const late = missing.length ? missing : loading.filter((p) => p !== MAKER);
    for (const p of [...late]) this.drop(p);
  }

  /** Back to the hats after a round, so that somebody new can come in. */
  gather(): void {
    const { stage, players, seeker } = this.room;
    if (stage !== "over") return;
    this.view = this.state = null;
    this.set({
      stage: "lobby",
      loading: [],
      seeker: nextSeeker(players, seeker),
    });
    this.noneMissing();
  }

  private set(change: Partial<Room>): void {
    this.room = { ...this.room, ...change };
    const text = JSON.stringify({ t: "room", room: this.room });
    for (const { link } of this.seats.values()) link?.sure(text);
    this.hooks.onRoom();
  }

  /** That one has drawn the room: one fewer for the clock to wait for. */
  private up(player: PlayerId): void {
    const { loading } = this.room;
    if (loading.includes(player))
      this.set({ loading: loading.filter((p) => p !== player) });
  }

  /** And so has this device. */
  drawn(): void {
    this.up(MAKER);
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
      const isAway = word.t === "away";
      if (isAway === (seat.awayAt !== null)) return;
      if (isAway && this.tries(player, seat, AWAY_COSTS)) return;
      seat.awayAt = isAway ? this.now() : null;
      const others = this.room.missing.filter((p) => p !== player);
      this.set({ missing: isAway ? [...others, player] : others });
    } else if (word.t === "ready" && word.n === this.room.round) {
      seat.isDrawn = true;
      this.up(player);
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
    // A wire was held up, and it all came at once: one step for two, until it
    // is made up. Nothing that was done is lost by it, only some of the way.
    while (seat.queue.length > BEHIND) {
      const both = this.game.merge(seat.queue[0], seat.queue[1]);
      if (both === null) break;
      seat.queue.splice(0, 2, both);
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
    const { players, stage, seeker } = this.room;
    if (stage === "round" || players.length < 2) return;
    // Nobody comes in from here on but those who were in.
    for (const link of this.callers.keys()) link.close();
    this.callers.clear();
    for (const back of [...this.strays.keys()]) this.settle(back);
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
        isDrawn: false,
        held: 0,
      });
    this.over = 0;
    this.loadAt = this.now();
    this.set({
      stage: "round",
      seeker: looks,
      round: this.room.round + 1,
      loading: players,
    });
    // Something to draw, before the clock starts.
    for (const p of this.seats.keys()) this.tellAll(p);
  }

  /**
   * Once for every picture drawn. `take` is asked for what the maker does, once
   * for each step.
   */
  frame(dt: number, take: () => Input): void {
    const now = this.now();
    // Asleep ourselves: nobody has been silent, we weren't listening.
    if (now - this.at > GAP_MS) {
      for (const seat of this.seats.values()) {
        seat.heardAt = now;
        if (seat.awayAt !== null) seat.awayAt = now;
      }
      for (const link of this.callers.keys()) this.callers.set(link, now);
    }
    this.at = now;
    for (const [link, since] of [...this.callers])
      if (now - since > HELLO_MS) {
        this.callers.delete(link);
        link.close();
      }
    for (const [player, seat] of [...this.seats]) {
      if (seat.lostAt !== null) {
        if (now - seat.lostAt > WAIT_MS) this.drop(player);
      } else if (
        // Away is away, however often its wire says that it still works.
        seat.awayAt !== null
          ? now - seat.awayAt > ASLEEP_MS
          : now - seat.heardAt > (seat.isDrawn ? SILENT_MS : BUSY_MS)
      )
        this.miss(player);
    }
    const { loading } = this.room;
    // Long enough. But not without ourselves: nothing runs without us.
    if (loading.some((p) => p !== MAKER) && now - this.loadAt > LOAD_MS)
      this.set({ loading: loading.filter((p) => p === MAKER) });
    const { stage, missing } = this.room;
    if (stage === "round" && !missing.length && !this.room.loading.length)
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
        for (const p of this.seats.keys()) this.tellAll(p);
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

  /** The whole of it: how it begins and how it ended can't be lost. */
  private tellAll(player: PlayerId): void {
    if (this.state === null) return;
    this.seats.get(player)?.link?.sure(
      JSON.stringify({
        t: "view",
        n: this.room.round,
        view: slim(this.game.seenBy(this.state, player)),
      })
    );
  }

  // ---- Coming and going

  /** This device is put down, or picked up again. */
  sleep(isAsleep: boolean): void {
    this.isAsleep = isAsleep;
    for (const { link } of this.seats.values())
      link?.sure(isAsleep ? '{"t":"away"}' : '{"t":"here"}');
  }

  leave(): void {
    this.hasLeft = true;
    for (const link of this.callers.keys()) link.close();
    this.callers.clear();
    for (const { link } of this.seats.values()) if (link) turnAway(link, "bye");
    this.seats.clear();
    this.strays.clear();
  }
}
