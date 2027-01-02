import {
  afterRound,
  join,
  keepSave,
  loadSave,
  newSave,
  parseSave,
  SAVE_KEY,
} from "../save";
import { HOUSE_IDS } from "../house";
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
  expect(s.houses.gran.reached).toBe(6);
  expect(s.houses.gran.marks).toEqual({ 2: won });
  expect(s.houses.gran.memory.been).toEqual({ chair: 1 });
  expect(s.houses.gran.memory.trust.many).toBe(1.2);
});

test("a win opens the next night, a loss keeps what you have", () => {
  const a = afterRound(newSave(), "boat", 1, won, true, newMemory());
  expect(a.save.houses.boat.reached).toBe(2);
  expect(a.save).toMatchObject({ house: "boat", rounds: 1 });
  // And nothing of it in the other one.
  expect(a.save.houses.gran).toEqual(newSave().houses.gran);
  expect(a.fresh.never).toBe(true);
  const b = afterRound(
    a.save,
    "boat",
    1,
    { never: false, fooled: true, home: false },
    false,
    newMemory()
  );
  expect(b.save.houses.boat.reached).toBe(2);
  expect(b.save.houses.boat.marks[1]).toEqual({
    never: true,
    fooled: true,
    home: false,
  });
  expect(b.fresh).toEqual({ never: false, fooled: true, home: false });
});

test("an old page never writes over a later version's save", () => {
  const later = JSON.stringify({ v: 99, rounds: 7, hats: ["bowler"] });
  localStorage.setItem(SAVE_KEY, later);
  expect(keepSave(localStorage, newSave()).rounds).toBe(7);
  expect(localStorage.getItem(SAVE_KEY)).toBe(later);
});

test("two tabs lose nothing", () => {
  const fresh = newSave();
  for (const id of HOUSE_IDS) {
    localStorage.clear();
    const at = (reached: number, night: number) => ({
      ...fresh,
      houses: {
        ...fresh.houses,
        [id]: { ...fresh.houses[id], reached, marks: { [night]: won } },
      },
    });
    const [a, b] = [at(3, 1), at(2, 2)];
    expect(join(a, b).houses[id].marks).toEqual({ 1: won, 2: won });
    keepSave(localStorage, a);
    expect(keepSave(localStorage, b).houses[id].reached).toBe(3);
  }
});

test("a save from before the boat keeps every mark, at Gran's", () => {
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
  expect(s).toMatchObject({ v: 2, house: "gran", rounds: 9 });
  expect(s.houses.boat).toEqual(newSave().houses.boat);
  expect(s.houses.gran).toMatchObject({ reached: 4, rounds: 9 });
  expect(s.houses.gran.marks).toEqual(old.marks);
  // And once more, as it is written now.
  expect(parseSave(JSON.stringify(s))).toEqual(s);
  expect(s.houses.gran.memory).toMatchObject({
    been: { lamp: 2 },
    // Where she looks is kept by place now, and the ten come fresh.
    hid: {},
    pocket: [],
    knowsSecret: true,
  });
});
