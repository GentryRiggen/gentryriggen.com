import { type End, GuestRoom } from "./guest";
import { canConnect, type Link, PeerLink } from "./link";
import { MakerRoom } from "./maker";
import { type Knock, MeetingPlace, type SeatNo } from "./meet";
import { DIGITS, isWayBack, newNumber } from "./number";
import { MAKER, type Room, WAIT_MS } from "./room";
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
  /** No internet, or the site's database didn't answer. */
  | "offline"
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
  | "lost";

export type Where =
  | { at: "front"; trouble: Trouble | null }
  /** The number is up, and people are coming in. */
  | { at: "making"; number: string; isUp: boolean }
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
}

/** Between looks at the door: at first, and when it has been a while. */
const LOOK_MS = 550;
const LATER_MS = 1600;
const SOON = 60_000;
/** A game that nobody has come to is taken down; the rules have ten minutes. */
const DOOR_MS = 9 * 60_000;
const ANSWER_MS = 20_000;
/** After the last of what it has to clear away. */
const TIDY_MS = 5000;

/** So that a page that is loaded again finds its way back. */
export const KEPT_KEY = "tattletale:together";
const KEPT_MS = WAIT_MS;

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
  private isShut = false;
  private readonly seen = new Map<SeatNo, string>();
  constructor(
    private readonly place: MeetingPlace,
    readonly id: string,
    private readonly keys: Keys,
    private readonly onLink: (link: Link) => void
  ) {}

  async watch(forMs: number): Promise<void> {
    const from = Date.now();
    while (!this.isShut && Date.now() - from < forMs) {
      for (const knock of (await this.place.knocks(this.id)) ?? [])
        if (!this.isShut && this.seen.get(knock.seat) !== knock.key) {
          this.seen.set(knock.seat, knock.key);
          void this.let(knock);
        }
      await wait(Date.now() - from < SOON ? LOOK_MS : LATER_MS);
    }
    this.shut();
  }

  private async let({ seat, key, offer }: Knock): Promise<void> {
    const { place, id, keys } = this;
    const link = new PeerLink();
    // Its first word may come before anybody has asked for it.
    const early: string[] = [];
    link.onSure = (text) => void early.push(text);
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
    // Either way nobody needs what is written there any more.
    void place.clearSeat(id, seat);
    if (!isOpen || this.isShut) {
      link.close();
      return;
    }
    this.onLink(link);
    for (const text of early) link.onSure(text);
  }

  /** Nobody else comes in; those half way do not either. */
  shut(): void {
    if (this.isShut) return;
    this.isShut = true;
    void this.place.close(this.id);
  }
}

/** Knocks at `id`, and waits to be let in. */
async function goIn(
  place: MeetingPlace,
  id: string,
  ready: Promise<{ link: PeerLink; offer: string; keys: Keys }>
): Promise<PeerLink | Trouble> {
  const [game, mine] = await Promise.all([place.look(id), ready]);
  const { link, offer, keys } = mine;
  const no = (why: Trouble) => {
    link.close();
    return why;
  };
  if (game === "none") return no("nobody");
  if (game === "error") return no("offline");
  const seat = await place.knock(
    id,
    game,
    keys.shown,
    await seal(offer, keys, game.key, id, "offer")
  );
  if (seat === "full") return no("full");
  if (seat === "error") return no("offline");
  const from = Date.now();
  let why: Trouble = "blocked";
  while (Date.now() - from < ANSWER_MS) {
    await wait(280);
    const box = await place.answered(id, seat);
    if (box === "gone") break;
    if (box === null) continue;
    const answer = await unseal(box, keys, game.key, id, "answer");
    if (answer && (await link.accept(answer)) && (await link.opened)) {
      void place.clearSeat(id, seat);
      return link;
    }
    break;
  }
  if (Date.now() - from >= ANSWER_MS) why = "nobody";
  void place.clearSeat(id, seat);
  return no(why);
}

/** Everything of ours that the other side needs, made ahead of time. */
async function prepare() {
  const link = new PeerLink();
  const [offer, keys] = await Promise.all([link.offer(), newKeys()]);
  return { link, offer, keys };
}

const FRONT: Where = { at: "front", trouble: null };

export class Together<State, Input, View> {
  now: Now = {
    where: FRONT,
    me: MAKER,
    room: null,
    isMakerAway: false,
    left: null,
  };
  private readonly place = new MeetingPlace();
  /** The account is deleted a while after the last game, not between two. */
  private tidying: ReturnType<typeof setTimeout> | undefined;
  private maker: MakerRoom<State, Input, View> | null = null;
  private guest: GuestRoom<State, Input, View> | null = null;
  private door: Door | null = null;
  private readonly backDoors = new Map<PlayerId, Door>();
  private ready: ReturnType<typeof prepare> | null = null;
  private readonly listeners = new Set<() => void>();
  /** Which visit this is: what was asked for in another comes too late. */
  private visit = 0;
  private keptAt = 0;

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
    const maker = (this.maker = new MakerRoom(this.game, {
      onRoom: () => this.set({ room: maker.room }),
      onMissing: (player, back) => void this.leaveOpen(player, back),
      onSettled: (player) => {
        this.backDoors.get(player)?.shut();
        this.backDoors.delete(player);
      },
      onLeft: (player) => this.set({ left: player }),
    }));
    this.set({ me: MAKER, room: maker.room });
    const keys = newKeys();
    for (let tries = 0; tries < 3; tries += 1) {
      const number = newNumber();
      this.set({ where: { at: "making", number, isUp: false } });
      const [is, mine] = await Promise.all([
        keys.then((k) => this.place.open(number, k.shown)),
        keys,
      ]);
      if (visit !== this.visit)
        return void (is === "ok" && this.place.close(number));
      if (is === "taken") continue;
      if (is === "error") break;
      const door = (this.door = new Door(this.place, number, mine, (link) =>
        maker.welcome(link)
      ));
      this.set({ where: { at: "making", number, isUp: true } });
      await door.watch(DOOR_MS);
      // Nobody at all in all that time.
      if (visit === this.visit && maker.room.players.length === 1)
        this.toFront(null);
      return;
    }
    if (visit === this.visit) this.fail("offline");
  }

  /** Somebody dropped out: a door only they know of. */
  private async leaveOpen(player: PlayerId, back: string): Promise<void> {
    const { visit, maker } = this;
    const keys = await newKeys();
    const isWanted = () =>
      visit === this.visit && maker?.room.missing.includes(player);
    while (isWanted()) {
      if ((await this.place.open(back, keys.shown)) === "ok") break;
      await wait(1000);
    }
    if (!isWanted()) return void this.place.close(back);
    this.backDoors.get(player)?.shut();
    const door = new Door(this.place, back, keys, (link) =>
      maker?.welcomeBack(player, link)
    );
    this.backDoors.set(player, door);
    await door.watch(WAIT_MS);
  }

  seek(player: PlayerId): void {
    this.maker?.seek(player);
  }

  /** The maker's Start, or anybody's Again. */
  start(): void {
    this.set({ left: null });
    if (this.guest) return this.guest.again();
    this.maker?.start();
    if (this.maker?.room.stage !== "round") return;
    // Nobody new from here on.
    this.door?.shut();
    this.set({ where: { at: "in" } });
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
    const ready = this.ready ?? prepare();
    this.ready = null;
    try {
      return await goIn(this.place, id, ready);
    } catch {
      void ready.then(({ link }) => link.close()).catch(() => {});
      return "blocked";
    }
  }

  private sit(link: Link, back: string | null): void {
    const guest = (this.guest ??= new GuestRoom<State, Input, View>(
      this.game,
      {
        onRoom: () => {
          const { room, me, isMakerAway } = guest;
          this.set({ where: { at: "in" }, room, me, isMakerAway });
          keep(guest.wayBack);
        },
        onMissing: (way) => void this.findWayBack(way),
        onEnd: (why: End) => this.toFront(why),
      },
      undefined,
      back
    ));
    guest.join(link);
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
    (this.maker ?? this.guest)?.sleep(isAsleep);
    if (isAsleep && this.guest) keep(this.guest.wayBack);
  }

  private restart(): number {
    this.clear(true);
    clearTimeout(this.tidying);
    this.set({ left: null, isMakerAway: false, room: null, me: MAKER });
    return this.visit;
  }

  private clear(isForGood: boolean): void {
    this.visit += 1;
    this.door?.shut();
    this.door = null;
    for (const d of this.backDoors.values()) d.shut();
    this.backDoors.clear();
    void this.ready?.then(({ link }) => link.close()).catch(() => {});
    this.ready = null;
    this.maker?.leave();
    this.guest?.leave(isForGood);
    this.maker = this.guest = null;
    clearTimeout(this.tidying);
    this.tidying = setTimeout(() => void this.place.leave(), TIDY_MS);
  }

  private fail(why: Trouble): void {
    this.toFront(why);
  }

  private toFront(trouble: Trouble | null): void {
    this.clear(true);
    keep(null);
    this.set({ where: { at: "front", trouble }, room: null, left: null });
  }

  /** Home. */
  leave(): void {
    this.toFront(null);
  }

  /** The page is going away, and may be back. */
  goingAway(): void {
    if (this.guest) keep(this.guest.wayBack);
    this.clear(false);
    // Kept whole by the browser and shown again, it starts from here.
    this.set({ where: FRONT, room: null, left: null, isMakerAway: false });
  }
}
