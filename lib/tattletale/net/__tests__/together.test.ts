import type { Link } from "../link";
import type { Knock } from "../meet";
import { SPEAKS } from "../room";
import { KEPT_KEY, Together } from "../together";
import { TOY } from "../toy";

/**
 * The whole table, with the wires, the sealing and the database played by the
 * test: what the maker's iPad does when strangers and brothers knock.
 */

interface FakePeer extends Link {
  shut: boolean;
  said: string[];
  open(is: boolean): void;
}
const peers: FakePeer[] = [];
const at = {
  open: [] as string[],
  closed: [] as string[],
  knocks: new Map<string, Knock[]>(),
  game: "none" as "none" | { host: string; key: string },
  left: 0,
  isOffline: false,
  isReached: false,
  /** Seats that were cleared. */
  cleared: [] as string[],
  /** What the maker said to a knock. */
  said: "answer" as string | null | "gone",
  /** Wires take as long as the test says: `open` of a FakePeer. */
  isSlow: false,
  knocked: 0,
};

jest.mock("../link", () => ({
  canConnect: () => true,
  PeerLink: class {
    shut = false;
    said: string[] = [];
    isOpen = true;
    open: (is: boolean) => void = () => {};
    opened = new Promise<boolean>((done) => (this.open = done));
    onSure = () => {};
    onQuick = () => {};
    onLost = () => {};
    constructor() {
      peers.push(this as never);
      if (!at.isSlow) this.open(true);
    }
    sure(text: string) {
      if (!this.shut) this.said.push(text);
    }
    quick() {}
    offer = () => Promise.resolve("offer");
    answer = () => Promise.resolve("answer");
    accept = () => Promise.resolve(true);
    close() {
      this.shut = true;
      this.open(false);
    }
  },
}));
jest.mock("../seal", () => ({
  newKeys: () => Promise.resolve({ shown: "k", kept: {} }),
  seal: (text: string) => Promise.resolve(text),
  unseal: (text: string) => Promise.resolve(text),
}));
jest.mock("../meet", () => ({
  MeetingPlace: class {
    get isReached() {
      return at.isReached;
    }
    ready = () => Promise.resolve(true);
    open = (id: string) => {
      if (at.isOffline) return Promise.resolve("error");
      at.open.push(id);
      return Promise.resolve("ok");
    };
    close = (id: string) => {
      at.closed.push(id);
      return Promise.resolve();
    };
    knocks = (id: string) => Promise.resolve(at.knocks.get(id) ?? []);
    answer = () => Promise.resolve(true);
    answered = () => Promise.resolve(at.said);
    clearSeat = (id: string, seat: number) => {
      at.cleared.push(`${id}/${seat}`);
      return Promise.resolve();
    };
    look = () => Promise.resolve(at.game);
    knock = () => {
      at.knocked += 1;
      return Promise.resolve(1);
    };
    leave = () => {
      at.left += 1;
      return Promise.resolve();
    };
  },
}));
jest.mock("../number", () => {
  const real = jest.requireActual("../number");
  let n = 0;
  const backs = () => (n += 1).toString(16).padStart(64, "0");
  const numbers = ["123456", "234567", "345678", "456789", "567891", "678912"];
  return {
    ...real,
    newWayBack: backs,
    newNumber: () => numbers[n++ % numbers.length],
  };
});

const MINUTE = 60_000;
const hi = JSON.stringify({ t: "hi", v: SPEAKS });
const pass = (ms: number) => jest.advanceTimersByTimeAsync(ms);
let nth = 0;
/** Somebody at the door of `id`; the wire the maker's side has with them. */
async function knock(id: string, seat: 1 | 2 | 3 = 1): Promise<FakePeer> {
  const was = peers.length;
  at.knocks.set(id, [{ seat, key: `k${(nth += 1)}`, offer: "offer" }]);
  await pass(1700);
  expect(peers.length).toBe(was + 1);
  return peers[was];
}
const game = () => new Together(TOY);
type Table = ReturnType<typeof game>;
/** As the screen does, for so long. */
async function frames(table: Table, ms: number): Promise<void> {
  for (let t = 0; t < ms; t += 50) {
    await pass(50);
    table.frame(0.05, () => TOY.idle);
    if (table.view) table.drawn();
  }
}

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ["performance"] });
  // One clock for both.
  const from = Date.now();
  jest
    .spyOn(performance, "now")
    .mockImplementation(() => 1000 + Date.now() - from);
  peers.length = at.open.length = at.closed.length = 0;
  at.knocks.clear();
  at.game = "none";
  at.left = 0;
  at.isOffline = at.isReached = at.isSlow = false;
  at.cleared.length = at.knocked = 0;
  at.said = "answer";
  window.sessionStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function made(): Promise<Table> {
  const table = game();
  void table.make();
  expect(table.now.where).toMatchObject({ number: "", isUp: false });
  await pass(10);
  expect(table.now.where).toMatchObject({ at: "making", isUp: true });
  return table;
}
const numberOf = ({ now }: Table) =>
  now.where.at === "making" ? now.where.number : "";

describe("the number", () => {
  it("isn't shown before anybody could find it", async () => {
    const table = await made();
    expect(at.open).toEqual([numberOf(table)]);
  });

  it("is replaced when it runs out, and then it is left at that", async () => {
    const table = await made();
    const first = numberOf(table);
    await pass(9.1 * MINUTE);
    expect(table.now.where).toMatchObject({ isUp: true, isNew: true });
    expect(numberOf(table)).not.toBe(first);
    expect(at.closed).toContain(first);
    await pass(18.2 * MINUTE);
    expect(table.now.where).toEqual({ at: "front", trouble: "slept" });
  });

  it("is replaced for those who are in, and they can play all the same", async () => {
    const table = await made();
    (await knock(numberOf(table))).onSure(hi);
    at.knocks.clear();
    await pass(28 * MINUTE);
    expect(table.now.room?.players).toEqual([0, 1]);
    expect(table.now.where).toEqual({ at: "in" });
  });

  it("is taken down for another after a dozen knocks", async () => {
    const table = await made();
    const first = numberOf(table);
    for (let i = 0; i < 12; i += 1) await knock(first);
    await pass(2000);
    expect(numberOf(table)).not.toBe(first);
    const was = peers.length;
    at.knocks.set(first, [{ seat: 1, key: "more", offer: "offer" }]);
    await pass(5000);
    expect(peers.length).toBe(was);
  });

  it("can be asked for again when everybody else has gone", async () => {
    const table = await made();
    const blue = await knock(numberOf(table));
    blue.onSure(hi);
    table.start();
    await frames(table, 500);
    blue.onSure('{"t":"bye"}');
    expect(table.now).toMatchObject({
      where: { at: "in" },
      left: 1,
      room: { players: [0], stage: "lobby" },
    });
    at.knocks.clear();
    void table.openAgain();
    await pass(10);
    expect(table.now).toMatchObject({
      where: { at: "making", isUp: true },
      left: null,
    });
    (await knock(numberOf(table))).onSure(hi);
    expect(table.now.room?.players).toEqual([0, 1]);
  });

  it("says so when there can't be one", async () => {
    const table = await made();
    const [blue, yellow] = [
      await knock(numberOf(table)),
      await knock(numberOf(table), 2),
    ];
    blue.onSure(hi);
    yellow.onSure(hi);
    at.knocks.clear();
    table.start();
    await frames(table, 300);
    // Blue was not looking: the round goes on. Red was, and is the maker.
    blue.onSure('{"t":"bye"}');
    yellow.onSure('{"t":"bye"}');
    at.isOffline = true;
    void table.openAgain();
    await pass(10);
    expect(table.now.where).toEqual({ at: "front", trouble: "offline" });
  });
});

describe("a stranger with a wire", () => {
  it("who is silent has nothing to say to the next game", async () => {
    const table = await made();
    const lurker = await knock(numberOf(table));
    table.leave();
    expect(lurker.shut).toBe(true);
    const front = table.now;
    lurker.onSure(hi);
    lurker.onSure('{"t":"away"}');
    expect(table.now).toBe(front);
    at.knocks.clear();
    void table.make();
    await pass(10);
    const next = table.now;
    lurker.onSure(hi);
    lurker.onQuick("{}");
    lurker.onLost();
    expect(table.now).toBe(next);
  });

  it("who had a hat has nothing to say to it either", async () => {
    const table = await made();
    const blue = await knock(numberOf(table));
    blue.onSure(hi);
    table.leave();
    at.knocks.clear();
    void table.make();
    await pass(10);
    const next = table.now;
    for (const text of ['{"t":"away"}', '{"t":"gone"}', '{"t":"bye"}', hi])
      blue.onSure(text);
    blue.onLost();
    expect(table.now).toBe(next);
    expect(next.room?.players).toEqual([0]);
  });

  it("who is still coming in when it starts is too late", async () => {
    const table = await made();
    const number = numberOf(table);
    (await knock(number)).onSure(hi);
    const late = await knock(number, 2);
    table.start();
    expect(late.shut).toBe(true);
    late.onSure(hi);
    expect(table.now.room?.players).toEqual([0, 1]);
  });
});

describe("another app in front", () => {
  it("ends nothing for the maker's game, and it goes on by itself", async () => {
    const table = await made();
    const blue = await knock(numberOf(table));
    blue.onSure(hi);
    table.start();
    await frames(table, 300);
    table.going();
    expect(blue.said.at(-1)).toBe('{"t":"away"}');
    expect(blue.said.join()).not.toContain("bye");
    expect(blue.shut).toBe(false);
    await pass(4000);
    await frames(table, 300);
    expect(blue.said.join()).toContain('{"t":"here"}');
    expect(table.now.room).toMatchObject({ players: [0, 1], stage: "round" });
  });

  it("only makes a guest find the way back, and it knows the way", async () => {
    at.game = { host: "red", key: "k" };
    const table = game();
    table.join();
    void table.find("482915");
    await pass(400);
    const red = peers.at(-1)!;
    const back = "ab".repeat(32);
    const room = {
      players: [0, 1],
      missing: [],
      loading: [],
      seeker: 0,
      stage: "lobby",
      round: 0,
    };
    red.onSure(JSON.stringify({ t: "in", you: 1, back }));
    red.onSure(JSON.stringify({ t: "room", room }));
    expect(table.now).toMatchObject({ where: { at: "in" }, me: 1 });
    table.going();
    expect(red.said.at(-1)).toBe('{"t":"gone"}');
    expect(table.now.where).toEqual({ at: "in" });
    expect(window.sessionStorage.getItem(KEPT_KEY)).toContain(back);
    // The maker shuts that wire, and we are in again by another.
    red.onLost();
    expect(table.now.where).toEqual({ at: "back" });
    await pass(400);
    expect(peers.at(-1)).not.toBe(red);
    expect(peers.at(-1)!.said).toEqual([hi]);
  });
});

describe("the account", () => {
  it("goes as soon as nobody is being looked for", async () => {
    const table = await made();
    await pass(6000);
    expect(at.left).toBe(0);
    const blue = await knock(numberOf(table));
    blue.onSure(hi);
    table.start();
    await frames(table, 5200);
    expect(at.left).toBe(1);
    // A door for one who dropped out is somebody being looked for.
    blue.onLost();
    await pass(8000);
    expect(at.left).toBe(1);
    table.stopWaiting();
    await pass(5200);
    expect(at.left).toBe(2);
  });
});

/** What the second review (2027-01-02) could still do. */
describe("somebody half way in", () => {
  it("is let in, though junk has used the number up meanwhile", async () => {
    const table = await made();
    const first = numberOf(table);
    at.isSlow = true;
    const brother = await knock(first);
    at.isSlow = false;
    for (let i = 0; i < 11; i += 1) await knock(first, 2);
    await pass(2000);
    expect(numberOf(table)).not.toBe(first);
    expect(at.closed).toContain(first);
    expect(brother.shut).toBe(false);
    brother.open(true);
    await pass(10);
    brother.onSure(hi);
    expect(table.now.room?.players).toEqual([0, 1]);
  });

  it("is shut out at Start, and their seat cleared before the account goes", async () => {
    const table = await made();
    const number = numberOf(table);
    (await knock(number)).onSure(hi);
    at.isSlow = true;
    const late = await knock(number, 2);
    expect(at.cleared).not.toContain(`${number}/2`);
    table.start();
    expect(late.shut).toBe(true);
    expect(at.cleared).toContain(`${number}/2`);
    expect(at.left).toBe(0);
  });

  it("who thinks better of it clears the seat at once", async () => {
    at.game = { host: "red", key: "k" };
    at.said = null;
    const table = game();
    table.join();
    void table.find("482915");
    await pass(1000);
    expect(at.knocked).toBe(1);
    table.leave();
    await pass(400);
    expect(at.cleared).toEqual(["482915/1"]);
    expect(peers.at(-1)!.shut).toBe(true);
    expect(at.left).toBe(0);
  });

  it("or whose wire won't open, too", async () => {
    at.game = { host: "red", key: "k" };
    at.isSlow = true;
    const table = game();
    table.join();
    void table.find("482915");
    await pass(1000);
    table.leave();
    await pass(400);
    expect(at.cleared).toEqual(["482915/1"]);
  });

  it("or who hasn't knocked yet never does", async () => {
    at.game = { host: "red", key: "k" };
    const table = game();
    table.join();
    void table.find("482915");
    table.leave();
    await pass(1000);
    expect(at.knocked).toBe(0);
  });
});

describe("a maker's page that is put away", () => {
  it("stops answering after half a minute, and has a new number after", async () => {
    const table = await made();
    const number = numberOf(table);
    table.sleep(true);
    await pass(25_000);
    expect(at.closed).toEqual([]);
    await pass(7000);
    expect(at.closed).toEqual([number]);
    const was = peers.length;
    at.knocks.set(number, [{ seat: 1, key: "late", offer: "offer" }]);
    await pass(8 * MINUTE);
    expect(peers.length).toBe(was);
    at.knocks.clear();
    table.sleep(false);
    await pass(10);
    expect(table.now.where).toMatchObject({ isUp: true, isNew: true });
    expect(numberOf(table)).not.toBe(number);
  });

  it("keeps its number when it is back before that", async () => {
    const table = await made();
    const number = numberOf(table);
    table.sleep(true);
    await pass(20_000);
    table.sleep(false);
    await pass(40_000);
    expect(numberOf(table)).toBe(number);
    expect(at.closed).toEqual([]);
  });

  it("shuts a wire that says nothing, with nothing drawn", async () => {
    const table = await made();
    table.sleep(true);
    const lurker = await knock(numberOf(table));
    await pass(7000);
    expect(lurker.shut).toBe(true);
    lurker.onSure(hi);
    expect(table.now.room?.players).toEqual([0]);
  });
});

describe("what went wrong", () => {
  const find = async () => {
    const table = game();
    table.join();
    void table.find("482915");
    await pass(21_000);
    const { where } = table.now;
    return where.at === "joining" ? where.trouble : where.at;
  };
  it("is told apart: nobody, no answer, no way through, no internet, us", async () => {
    expect(await find()).toBe("nobody");
    at.game = { host: "red", key: "k" };
    at.said = null;
    expect(await find()).toBe("silent");
    at.said = "gone";
    expect(await find()).toBe("silent");
    at.said = "answer";
    at.isSlow = true;
    const table = game();
    table.join();
    void table.find("482915");
    await pass(1000);
    peers.at(-1)!.open(false);
    await pass(300);
    expect(table.now.where).toMatchObject({ trouble: "blocked" });
    at.isOffline = true;
    void table.make();
    await pass(10);
    expect(table.now.where).toEqual({ at: "front", trouble: "offline" });
    at.isReached = true;
    void table.make();
    await pass(10);
    expect(table.now.where).toEqual({ at: "front", trouble: "shut" });
  });
});
