import { type End, GuestRoom } from "./guest";
import { canConnect, type Link, PeerLink } from "./link";
import { MakerRoom } from "./maker";
import { type Knock, MeetingPlace, type SeatNo } from "./meet";
import { DIGITS, isWayBack, newNumber } from "./number";
import { HELLO_MS, MAKER, type Room, WAIT_MS } from "./room";
import { type Keys, newKeys, seal, unseal } from "./seal";
import type { Netted, PlayerId } from "./types";

/**
 * From "Play together" to a round and back: the one thing the screens talk to.
 * It finds the others, holds the wires, lets those who drop out in again, and
 * says at every moment where this device is.
 */

/** Why it came to nothing, or stopped. Each has words of its own. */
export type Trouble =
  /** Nobody is waiting at that number. */
  | "nobody"
  /** Somebody is, and they never answered. */
  | "silent"
  /** No internet: nothing we asked for came back. */
  | "offline"
  /** There is internet, and the site's database or sign-in said no. */
  | "shut"
  /** Found each other, but no way through between the two networks. */
  | "blocked"
  /** One of them has an older game. */
  | "old"
  /** Three are in already, or they have begun. */
  | "full"
  /** This browser can't do it at all. */
  | "cannot"
  /** The maker went home. */
  | "bye"
  /** The maker was lost, and didn't come back. */
  | "lost"
  /** Nobody came for so long that the number was taken down. */
  | "slept";

export type Where =
  | { at: "front"; trouble: Trouble | null }
  /**
   * People are coming in by the number, once it is up; until then there is
   * none. `isNew`: the one before ran out.
   */
  | { at: "making"; number: string; isUp: boolean; isNew: boolean }
  | { at: "joining"; isLooking: boolean; trouble: Trouble | null }
  /** In, as a guest or as the maker of a game under way. */
  | { at: "in" }
  /** A guest whose wire is gone, finding the way in again. */
  | { at: "back" };

export interface Now {
  where: Where;
  me: PlayerId;
  room: Room | null;
  isMakerAway: boolean;
  /** Somebody just went home. */
  left: PlayerId | null;
  /** What the maker should know of, with the game still there. */
  note: "old" | "offline" | "shut" | null;
}

/** Between looks at the door: at first, and when it has been a while. */
const LOOK_MS = 550;
const LATER_MS = 1600;
const SOON = 60_000;
/** A number is good for this long; the rules have ten minutes. */
const DOOR_MS = 9 * 60_000;
/** Then another takes its place, this many in all. */
const DOORS = 3;
/** So many at one door, and it is somebody playing with the knocker. */
const KNOCKS = 12;
/** First words kept for a wire that nobody has taken yet. */
const EARLY = 8;
const ANSWER_MS = 20_000;
/** Pictures are drawn again this long after we said we were put down. */
const WOKEN_MS = 1000;
/** After the last of what it has to clear away. */
const TIDY_MS = 5000;
/** Put away for so long, nobody new is let in. */
const PUT_AWAY_MS = 30_000;
/** A timer so much later than it was due: everything stood still meanwhile. */
const STOOD_MS = 3000;

/** So that a page that is loaded again finds its way back. */
export const KEPT_KEY = "tattletale:together";
const KEPT_MS = WAIT_MS;

/** After `ms` of being awake: a page that was frozen has the time again. */
function later(ms: number, run: () => void): void {
  const from = Date.now();
  setTimeout(() => {
    if (Date.now() - from > ms + STOOD_MS) later(ms, run);
    else run();
  }, ms);
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

interface Kept {
  back: string;
  at: number;
}
const storage = (): Storage | null => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};
function readKept(): string | null {
  try {
    const v = JSON.parse(storage()?.getItem(KEPT_KEY) ?? "null") as Kept | null;
    return v && isWayBack(v.back) && Math.abs(Date.now() - v.at) < KEPT_MS
      ? v.back
      : null;
  } catch {
    return null;
  }
}
function keep(back: string | null): void {
  try {
    if (back === null) storage()?.removeItem(KEPT_KEY);
    else storage()?.setItem(KEPT_KEY, JSON.stringify({ back, at: Date.now() }));
  } catch {
    // Then a page loaded again starts at the front.
  }
}

/** A door left open at `id`: whoever knocks gets a wire of their own. */
class Door {
  /** Nobody new. */
  private isFull = false;
  private knocked = 0;
  /** Half way in, and where they knocked. */
  private readonly coming = new Map<PeerLink, SeatNo>();
  private readonly all: Promise<void>[] = [];
  private readonly seen = new Map<SeatNo, string>();
  constructor(
    private readonly place: MeetingPlace,
    readonly id: string,
    private readonly keys: Keys,
    private readonly onLink: (link: Link) => void
  ) {}

  /** Until nobody new may knock: it is shut, used up, or it has been long. */
  async watch(forMs: number): Promise<void> {
    const from = Date.now();
    while (!this.isFull && Date.now() - from < forMs) {
      for (const knock of (await this.place.knocks(this.id)) ?? []) {
        if (this.isFull) break;
        if (this.seen.get(knock.seat) === knock.key) continue;
        this.seen.set(knock.seat, knock.key);
        this.knocked += 1;
        this.all.push(this.let(knock));
        if (this.knocked >= KNOCKS) this.fill();
      }
      if (!this.isFull)
        await wait(Date.now() - from < SOON ? LOOK_MS : LATER_MS);
    }
    this.fill();
  }

  /** When the last of those half way in is in, or isn't coming. */
  async done(): Promise<void> {
    await Promise.all(this.all);
  }

  private async let({ seat, key, offer }: Knock): Promise<void> {
    const { place, id, keys } = this;
    const link = new PeerLink();
    this.coming.set(link, seat);
    // Its first word may come before anybody has asked for it.
    const early: string[] = [];
    link.onSure = (text) => {
      if (early.length < EARLY) early.push(text);
    };
    const words = await unseal(offer, keys, key, id, "offer");
    const answer = words && (await link.answer(words));
    const isSaid =
      answer &&
      (await place.answer(
        id,
        seat,
        await seal(answer, keys, key, id, "answer")
      ));
    const isOpen = Boolean(isSaid) && (await link.opened);
    // Shut meanwhile, and all of this cleared away with it.
    if (!this.coming.delete(link)) return;
    // Either way nobody needs what is written there any more.
    void place.clearSeat(id, seat);
    if (!isOpen) return link.close();
    this.onLink(link);
    for (const text of early) link.onSure(text);
  }

  /** Nobody else may knock; those half way are still let in. */
  private fill(): void {
    if (this.isFull) return;
    this.isFull = true;
    void this.place.close(this.id);
  }

  /** And not even those. */
  shut(): void {
    this.fill();
    for (const [link, seat] of this.coming) {
      link.close();
      void this.place.clearSeat(this.id, seat);
    }
    this.coming.clear();
  }
}

/** Why nothing came of asking: no internet, or a no from the other end. */
const unreached = (place: MeetingPlace): "offline" | "shut" =>
  place.isReached ? "shut" : "offline";

/** Knocks at `id`, and waits to be let in. */
async function goIn(
  place: MeetingPlace,
  id: string,
  ready: Promise<{ link: PeerLink; offer: string; keys: Keys }>,
  /** False once they think better of it, and then `link` is shut as well. */
  isWanted: () => boolean
): Promise<PeerLink | Trouble> {
  const [game, mine] = await Promise.all([place.look(id), ready]);
  const { link, offer, keys } = mine;
  const no = (why: Trouble) => {
    link.close();
    return why;
  };
  if (!isWanted() || game === "none") return no("nobody");
  if (game === "error") return no(unreached(place));
  const seat = await place.knock(
    id,
    game,
    keys.shown,
    await seal(offer, keys, game.key, id, "offer")
  );
  if (seat === "full") return no("full");
  if (seat === "error") return no(unreached(place));
  const from = Date.now();
  let why: Trouble = "silent";
  while (isWanted() && Date.now() - from < ANSWER_MS) {
    await wait(280);
    if (!isWanted()) break;
    const box = await place.answered(id, seat);
    if (box === "gone") break;
    if (box === null) continue;
    const answer = await unseal(box, keys, game.key, id, "answer");
    if (answer && (await link.accept(answer))) {
      if (await link.opened) {
        void place.clearSeat(id, seat);
        return link;
      }
      why = "blocked";
    }
    break;
  }
  void place.clearSeat(id, seat);
  return no(why);
}

/** Everything of ours that the other side needs, made ahead of time. */
async function prepare() {
  const link = new PeerLink();
  const [offer, keys] = await Promise.all([link.offer(), newKeys()]);
  return { link, offer, keys };
}

const letGo = (ready: ReturnType<typeof prepare> | null): void =>
  void ready?.then(({ link }) => link.close()).catch(() => {});

const FRONT: Where = { at: "front", trouble: null };

export class Together<State, Input, View> {
  now: Now = {
    where: FRONT,
    me: MAKER,
    room: null,
    isMakerAway: false,
    left: null,
    note: null,
  };
  /** Another one after each account. */
  private place = new MeetingPlace();
  /** The account goes as soon as nobody is being looked for. */
  private tidying: ReturnType<typeof setTimeout> | undefined;
  private maker: MakerRoom<State, Input, View> | null = null;
  private guest: GuestRoom<State, Input, View> | null = null;
  private door: Door | null = null;
  /** Used up, with somebody still half way in. */
  private readonly full = new Set<Door>();
  /** The number was shut because nobody was looking at this page. */
  private isPutAway = false;
  /** By the way back they are for; null while one is being opened. */
  private readonly backDoors = new Map<string, Door | null>();
  /** Which number is the latest: one that comes later is not wanted. */
  private hung = 0;
  private ready: ReturnType<typeof prepare> | null = null;
  /** The same, once it is being used. */
  private trying: ReturnType<typeof prepare> | null = null;
  private readonly listeners = new Set<() => void>();
  /** Which visit this is: what was asked for in another comes too late. */
  private visit = 0;
  private keptAt = 0;
  private asleepAt: number | null = null;

  constructor(private readonly game: Netted<State, Input, View>) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  snapshot = (): Now => this.now;

  private set(change: Partial<Now>): void {
    this.now = { ...this.now, ...change };
    for (const l of this.listeners) l();
  }

  get view(): View | null {
    return (this.maker ?? this.guest)?.view ?? null;
  }

  /** For every picture drawn, and for every one that isn't. */
  frame(dt: number, take: () => Input): void {
    // Said to be going, and still here: nothing is drawn for a page that isn't.
    if (this.asleepAt !== null && Date.now() - this.asleepAt > WOKEN_MS)
      this.sleep(false);
    (this.maker ?? this.guest)?.frame(dt, take);
    // A page can go without a word: it must know the way from a moment ago.
    if (!this.guest || Date.now() - this.keptAt < 5000) return;
    this.keptAt = Date.now();
    keep(this.guest.wayBack);
  }

  // ---- Making

  async make(): Promise<void> {
    if (!canConnect()) return this.fail("cannot");
    const visit = this.restart();
    // A game that was left can't say anything to the next one.
    const ours = <A extends unknown[]>(run: (...args: A) => void) => {
      return (...args: A) => {
        if (visit === this.visit) run(...args);
      };
    };
    const maker = (this.maker = new MakerRoom(this.game, {
      onRoom: ours(() => {
        const { room } = maker;
        const is = this.now.room?.players.length ?? 0;
        this.set({ room, ...(room.players.length > is && { left: null }) });
      }),
      onMissing: ours((back: string) => void this.leaveOpen(back)),
      onSettled: ours((back: string) => {
        this.backDoors.get(back)?.shut();
        this.backDoors.delete(back);
        this.tidySoon();
      }),
      onLeft: ours((player: PlayerId) => this.set({ left: player })),
      onOld: ours(() => this.set({ note: "old" })),
    }));
    this.set({ me: MAKER, room: maker.room });
    await this.hang();
  }

  /** Another number for the same game: for whoever is late, or was lost. */
  async openAgain(): Promise<void> {
    const { maker } = this;
    if (!maker || this.door) return;
    maker.gather();
    if (maker.room.stage === "lobby") await this.hang();
  }

  /** Hangs a number up, and another when that one is used up. */
  private async hang(isAnother = false): Promise<void> {
    const { visit, maker } = this;
    const mine = (this.hung += 1);
    const isWanted = () =>
      visit === this.visit &&
      mine === this.hung &&
      maker?.room.stage === "lobby";
    for (let n = 0; n < DOORS && maker; n += 1) {
      const hanging = { at: "making", isNew: isAnother || n > 0 } as const;
      this.set({
        where: { ...hanging, number: "", isUp: false },
        left: null,
        note: null,
      });
      const door = await this.openOne(maker, visit);
      if (!isWanted()) return door?.shut();
      if (!door) return this.noNumber(unreached(this.place));
      this.door = door;
      this.set({ where: { ...hanging, number: door.id, isUp: true } });
      await door.watch(DOOR_MS);
      if (!isWanted() || this.door !== door) return;
      this.door = null;
      this.full.add(door);
      void door.done().then(() => {
        if (this.full.delete(door)) this.tidySoon();
      });
    }
    this.noNumber("slept");
  }

  private async openOne(
    maker: MakerRoom<State, Input, View>,
    visit: number
  ): Promise<Door | null> {
    const keys = await newKeys();
    for (let tries = 0; tries < 3; tries += 1) {
      const number = newNumber();
      const is = await this.place.open(number, keys.shown);
      if (is === "error") return null;
      if (is === "ok")
        return new Door(this.place, number, keys, (link) => {
          if (visit !== this.visit) return link.close();
          maker.welcome(link);
          // By a timer as well: nothing is drawn while nobody looks.
          later(HELLO_MS, () => maker.hurry(link));
        });
    }
    return null;
  }

  /** Nobody else can come in; whoever is in already can still play. */
  private noNumber(why: "offline" | "shut" | "slept"): void {
    if (this.maker?.room.players.length === 1) return this.fail(why);
    this.set({
      where: { at: "in" },
      note: why === "slept" ? null : why,
    });
    this.tidySoon();
  }

  /** Nobody looks at this page: it lets nobody new in meanwhile. */
  private putAway(): void {
    if (this.now.where.at !== "making") return;
    this.isPutAway = true;
    // And not one that is only now being hung up either.
    this.hung += 1;
    this.shutDoors();
    this.set({ where: { at: "making", number: "", isUp: false, isNew: true } });
  }

  private shutDoors(): void {
    this.door?.shut();
    this.door = null;
    for (const d of this.full) d.shut();
    this.full.clear();
  }

  /** Somebody dropped out: a door only they know of. */
  private async leaveOpen(back: string): Promise<void> {
    const { visit, maker } = this;
    this.backDoors.set(back, null);
    const keys = await newKeys();
    const isWanted = () =>
      visit === this.visit && maker?.isAwaited(back) === true;
    while (isWanted()) {
      if ((await this.place.open(back, keys.shown)) === "ok") break;
      await wait(1000);
    }
    if (!isWanted()) return void this.place.close(back);
    const door = new Door(this.place, back, keys, (link) =>
      visit === this.visit ? maker?.welcomeBack(back, link) : link.close()
    );
    this.backDoors.set(back, door);
    await door.watch(WAIT_MS);
    await door.done();
    if (visit !== this.visit || this.backDoors.get(back) !== door) return;
    this.backDoors.delete(back);
    this.tidySoon();
  }

  seek(player: PlayerId): void {
    this.maker?.seek(player);
  }

  /** The maker's Start, or anybody's Again. */
  start(): void {
    this.set({ left: null, note: null });
    if (this.guest) return this.guest.again();
    this.maker?.start();
    if (this.maker?.room.stage !== "round") return;
    // Nobody new from here on.
    this.shutDoors();
    this.set({ where: { at: "in" } });
    this.tidySoon();
  }

  /** The room is on the screen here, for this round. */
  drawn(): void {
    (this.maker ?? this.guest)?.drawn();
  }

  stopWaiting(): void {
    if (this.maker) this.maker.stopWaiting();
    else this.toFront("lost");
  }

  // ---- Joining

  /** The keys are up. Everything that can be done before the last one is. */
  join(): void {
    if (!canConnect()) return this.fail("cannot");
    this.restart();
    this.set({ where: { at: "joining", isLooking: false, trouble: null } });
    void this.place.ready();
    this.ready = prepare();
  }

  async find(number: string): Promise<void> {
    if (this.now.where.at !== "joining" || number.length !== DIGITS) return;
    const { visit } = this;
    this.set({ where: { at: "joining", isLooking: true, trouble: null } });
    const link = await this.tryIn(number);
    if (visit !== this.visit) {
      if (typeof link === "object") link.close();
      return;
    }
    if (typeof link === "string") {
      this.set({ where: { at: "joining", isLooking: false, trouble: link } });
      // Ready for the next try.
      this.ready = prepare();
      return;
    }
    this.sit(link, null);
  }

  private async tryIn(id: string): Promise<PeerLink | Trouble> {
    const { visit } = this;
    const ready = this.ready ?? prepare();
    this.ready = null;
    this.trying = ready;
    try {
      const isWanted = () => visit === this.visit;
      return await goIn(this.place, id, ready, isWanted);
    } catch {
      // Not even an offer: it has nothing to do with the network.
      letGo(ready);
      return "cannot";
    } finally {
      if (this.trying === ready) this.trying = null;
    }
  }

  private sit(link: Link, back: string | null): void {
    const { visit } = this;
    const guest = (this.guest ??= new GuestRoom<State, Input, View>(
      this.game,
      {
        onRoom: () => {
          if (visit !== this.visit) return;
          const { room, me, isMakerAway } = guest;
          this.set({ where: { at: "in" }, room, me, isMakerAway });
          keep(guest.wayBack);
        },
        onMissing: (way) => {
          if (visit === this.visit) void this.findWayBack(way);
        },
        onEnd: (why: End) => {
          if (visit === this.visit) this.toFront(why);
        },
      },
      undefined,
      back
    ));
    guest.join(link);
    this.tidySoon();
  }

  /** The wire broke: in again by our own door, for as long as they wait. */
  private async findWayBack(back: string | null): Promise<void> {
    const { visit } = this;
    if (!back) return this.toFront("lost");
    this.set({ where: { at: "back" } });
    keep(back);
    const until = Date.now() + WAIT_MS;
    while (visit === this.visit && Date.now() < until) {
      const link = await this.tryIn(back);
      if (visit !== this.visit) {
        if (typeof link === "object") link.close();
        return;
      }
      if (typeof link === "object") return this.sit(link, back);
      await wait(700);
    }
    if (visit === this.visit) this.toFront("lost");
  }

  /** A page that was in a game a moment ago. */
  resume(): void {
    const back = readKept();
    if (!back || !canConnect() || this.now.where.at !== "front") return;
    this.restart();
    void this.findWayBack(back);
  }

  // ---- Away, and out

  sleep(isAsleep: boolean): void {
    const at = (this.asleepAt = isAsleep ? Date.now() : null);
    (this.maker ?? this.guest)?.sleep(isAsleep);
    if (isAsleep && this.guest) keep(this.guest.wayBack);
    if (!this.maker) return;
    if (isAsleep)
      later(PUT_AWAY_MS, () => void (this.asleepAt === at && this.putAway()));
    else if (this.isPutAway) {
      this.isPutAway = false;
      if (this.now.where.at === "making") void this.hang(true);
    }
  }

  private restart(): number {
    this.clear();
    this.set({
      left: null,
      note: null,
      isMakerAway: false,
      room: null,
      me: MAKER,
    });
    return this.visit;
  }

  private clear(): void {
    this.visit += 1;
    this.isPutAway = false;
    this.shutDoors();
    for (const d of this.backDoors.values()) d?.shut();
    this.backDoors.clear();
    letGo(this.ready);
    letGo(this.trying);
    this.ready = this.trying = null;
    this.maker?.leave();
    this.guest?.leave();
    this.maker = this.guest = null;
    this.tidySoon();
  }

  /**
   * Once nobody is being looked for the account is no use, and it is deleted,
   * a while after the last of what it has to clear away.
   */
  private tidySoon(): void {
    clearTimeout(this.tidying);
    this.tidying = setTimeout(() => {
      const { at } = this.now.where;
      const isMeeting =
        at === "making" ||
        at === "joining" ||
        at === "back" ||
        this.backDoors.size > 0 ||
        this.full.size > 0;
      if (isMeeting) return;
      const old = this.place;
      this.place = new MeetingPlace();
      void old.leave();
    }, TIDY_MS);
  }

  private fail(why: Trouble): void {
    this.toFront(why);
  }

  private toFront(trouble: Trouble | null): void {
    this.clear();
    keep(null);
    this.set({
      where: { at: "front", trouble },
      room: null,
      left: null,
      note: null,
    });
  }

  /** Home. */
  leave(): void {
    this.toFront(null);
  }

  /**
   * The page may be going for good or only for a moment, and nobody can tell:
   * iOS may say so when another app is opened. So nothing ends here. A guest
   * says it is gone, and finds its own way back; the maker says it is away,
   * and if it never comes back, the others stop waiting by themselves.
   */
  going(): void {
    if (this.guest) {
      keep(this.guest.wayBack);
      this.guest.going();
    } else if (this.maker) this.sleep(true);
  }

  /** The screens are gone. */
  close(): void {
    this.going();
    this.clear();
    this.set({
      where: FRONT,
      room: null,
      left: null,
      note: null,
      isMakerAway: false,
    });
  }
}
