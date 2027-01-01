import {
  afterRound,
  join,
  keepSave,
  loadSave,
  newSave,
  parseSave,
  SAVE_KEY,
} from "../save";
import { newMemory } from "../memory";

beforeEach(() => localStorage.clear());

const won = { never: true, fooled: false, home: false };

test("nothing there is a new game, and so is nonsense", () => {
  expect(loadSave(localStorage)).toEqual(newSave());
  localStorage.setItem(SAVE_KEY, "{nope");
  expect(loadSave(localStorage)).toEqual(newSave());
  expect(localStorage.getItem(`${SAVE_KEY}:backup`)).toBe("{nope");
});

test("what can't be read is left out, and the rest is kept", () => {
  const s = parseSave(
    JSON.stringify({
      v: 9,
      reached: 44,
      marks: { 2: { never: true, fooled: "x" }, 12: {} },
      memory: { trust: { many: 99 }, been: { chair: 1, spaceship: 2 } },
    })
  )!;
  expect(s.reached).toBe(6);
  expect(s.marks).toEqual({ 2: won });
  expect(s.memory.been).toEqual({ chair: 1 });
  expect(s.memory.trust.many).toBe(1.2);
});

test("a win opens the next night, a loss keeps what you have", () => {
  const a = afterRound(newSave(), 1, won, true, newMemory());
  expect(a.save.reached).toBe(2);
  expect(a.fresh.never).toBe(true);
  const b = afterRound(
    a.save,
    1,
    { never: false, fooled: true, home: false },
    false,
    newMemory()
  );
  expect(b.save.reached).toBe(2);
  expect(b.save.marks[1]).toEqual({ never: true, fooled: true, home: false });
  expect(b.fresh).toEqual({ never: false, fooled: true, home: false });
});

test("an old page never writes over a later version's save", () => {
  const later = JSON.stringify({ v: 99, rounds: 7, hats: ["bowler"] });
  localStorage.setItem(SAVE_KEY, later);
  expect(keepSave(localStorage, newSave()).rounds).toBe(7);
  expect(localStorage.getItem(SAVE_KEY)).toBe(later);
});

test("two tabs lose nothing", () => {
  const a = { ...newSave(), reached: 3, marks: { 1: won } };
  const b = { ...newSave(), reached: 2, marks: { 2: won } };
  expect(join(a, b).marks).toEqual({ 1: won, 2: won });
  keepSave(localStorage, a);
  expect(keepSave(localStorage, b).reached).toBe(3);
});

test("a save from before the ten things keeps every mark", () => {
  const old = {
    v: 1,
    reached: 4,
    marks: { 1: won, 3: { never: false, fooled: true, home: true } },
    memory: {
      trust: { many: 0.7 },
      been: { lamp: 2 },
      hid: { coats: 2 },
      knowsSecret: true,
    },
    rounds: 9,
  };
  const s = parseSave(JSON.stringify(old))!;
  expect(s.marks).toEqual(old.marks);
  expect(s).toMatchObject({ v: 1, reached: 4, rounds: 9 });
  expect(s.memory).toMatchObject({
    been: { lamp: 2 },
    // Where she looks is kept by place now, and the ten come fresh.
    hid: {},
    pocket: [],
    knowsSecret: true,
  });
});
