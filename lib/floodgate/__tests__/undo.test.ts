import { indexAt } from "../grid";
import { putItBack, newSessionOf, takeBoon } from "../session";
import { heightAt, underOf } from "../sim";
import { STUFF, type Session, type Valley } from "../types";
import { MOST_UNDOS } from "../undo";
import { EARTH, HAD, madeUp } from "./fixtures";
import { Player } from "./player";

/** Level earth, with a band of rock from x 3 to 17, and no river. */
const banded: Partial<Valley> = {
  sources: [],
  shape: (x) => {
    const isRock = x > 3 && x < 17;
    return {
      ground: 4,
      bed: -8,
      hard: isRock ? 0.93 : 0.6,
      stuff: isRock ? STUFF.rock : STUFF.grass,
    };
  },
};
const open = (more: Partial<Valley> = banded, mode: "play" | "hold" = "play") =>
  new Player(newSessionOf(madeUp(more), mode, HAD));

/** Everything that says what the ground is. */
const landOf = ({ field }: Session) => {
  const u = underOf(field);
  const lists = [field.ground, field.stuff, field.hard, u.nat, u.firm];
  return [...lists, u.firmStuff, u.firmHard].map((list) => list.slice());
};
/** Cells that are not as they were. Banks go on settling a little further off. */
const unlike = (s: Session, was: ReturnType<typeof landOf>): number => {
  const now = landOf(s);
  let count = 0;
  was[0].forEach((_, i) => {
    if (was.some((list, k) => Math.abs(list[i] - now[k][i]) > 0.01)) count++;
  });
  return count;
};

describe("rock", () => {
  test("a swipe from earth into rock stops at its face and goes on behind", () => {
    const p = open();
    p.stroke("dig", [
      [-20, 0],
      [35, 0],
    ]);
    const { field } = p.s;
    expect(heightAt(field, -5, 0)).toBeLessThan(2.4);
    expect(heightAt(field, 25, 0)).toBeLessThan(2.4);
    for (const x of [4.5, 10, 15.5])
      expect(heightAt(field, x, 0)).toBeGreaterThan(3.85);
    expect(p.count("too-hard")).toBe(1);
  });

  test("however often, a spade only scratches it; a blast breaks it", () => {
    const p = open();
    for (let i = 0; i < 6; i++)
      p.stroke("dig", [
        [8, 0],
        [12, 0],
      ]);
    expect(heightAt(p.s.field, 10, 0)).toBeGreaterThan(3.85);
    expect(p.count("too-hard")).toBeGreaterThan(0);
    // A scratch is nothing to take back.
    expect(p.s.undos).toBe(0);
    p.blast(10, 0);
    expect(heightAt(p.s.field, 10, 0)).toBeLessThan(1);
  });

  test("a stone wall stands up to a spade, earth piled on rock doesn't", () => {
    const p = open();
    p.stroke("stone", [
      [-20, 0],
      [-10, 0],
    ]);
    const wall = heightAt(p.s.field, -15, 0);
    p.stroke("dig", [
      [-15, -8],
      [-15, 8],
    ]);
    expect(heightAt(p.s.field, -15, 0)).toBeGreaterThan(wall - 0.1);
    p.stroke("pile", [
      [7, 20],
      [13, 20],
    ]);
    expect(heightAt(p.s.field, 10, 20)).toBeGreaterThan(5);
    p.stroke("dig", [
      [7, 20],
      [13, 20],
    ]);
    expect(heightAt(p.s.field, 10, 20)).toBeLessThan(4.1);
  });
});

test("sand is dug deeper than earth, and then runs back in", () => {
  const depth = (stuff: 0 | 1, wait: number) => {
    const p = open({
      sources: [],
      shape: () => ({ ground: 4, bed: -8, hard: 0.42, stuff }),
    });
    p.stroke("dig", [
      [-6, 0],
      [6, 0],
    ]).wait(wait);
    return 4 - heightAt(p.s.field, 0, 0);
  };
  expect(depth(STUFF.sand, 0)).toBeGreaterThan(depth(STUFF.earth, 0) + 0.5);
  expect(depth(STUFF.sand, 6)).toBeLessThan(depth(STUFF.sand, 0) - 0.4);
  // It is still a trench.
  expect(depth(STUFF.sand, 30)).toBeGreaterThan(1);
});

describe("undo", () => {
  test("takes back trench, wall and crater, one at a time", () => {
    const p = open();
    p.wait(0.1);
    const lands = [landOf(p.s)];
    p.stroke("dig", [
      [-40, 0],
      [0, 0],
    ]).wait(3);
    lands.push(landOf(p.s));
    p.stroke("stone", [
      [-20, -6],
      [-20, 6],
    ]).wait(3);
    lands.push(landOf(p.s));
    p.blast(-20, 0).wait(3);
    expect(p.s.undos).toBe(3);
    expect(unlike(p.s, lands[2])).toBeGreaterThan(400);
    for (const land of lands.reverse()) {
      expect(p.undo()).toBe(true);
      expect(unlike(p.s, land)).toBeLessThan(120);
      p.wait(0.1);
    }
    expect(p.count("undone")).toBe(3);
    expect(p.s.undos).toBe(0);
    expect(p.undo()).toBe(false);
  });

  test("goes back six swipes, and nothing after put it back", () => {
    const p = open();
    for (let i = 0; i < MOST_UNDOS + 3; i++)
      p.stroke("dig", [
        [-40, i * 5 - 20],
        [-30, i * 5 - 20],
      ]);
    expect(p.s.undos).toBe(MOST_UNDOS);
    for (let i = 0; i < MOST_UNDOS; i++) expect(p.undo()).toBe(true);
    expect(p.undo()).toBe(false);
    p.blast(0, 0);
    putItBack(p.s);
    expect(p.s.undos).toBe(0);
    expect(p.undo()).toBe(false);
  });

  test("a house that a blast brought down stands again; the water stays", () => {
    const p = open({ things: [{ kind: "house", x: 20, z: 0 }] });
    p.pull(1).wait(20);
    const { water } = p.s.field;
    p.blast(20, 2).wait(1);
    expect(p.s.things[0].state).toBe("loose");
    const wet = water.reduce((a, b) => a + b, 0);
    p.undo();
    p.wait(0.5);
    expect(p.s.things[0]).toMatchObject({ state: "fixed", x: 20, z: 0 });
    expect(water.reduce((a, b) => a + b, 0)).toBeGreaterThan(wet * 0.8);
  });

  test("gives the earth back in Hold it!, not once a flood has been", () => {
    const p = open(
      { ...banded, things: [{ kind: "house", x: 40, z: 0 }] },
      "hold"
    );
    const hold = p.s.hold!;
    p.stroke("stone", [
      [-20, 0],
      [-5, 0],
    ]);
    p.stroke("dig", [
      [-20, 20],
      [-5, 20],
    ]);
    p.blast(-30, 30);
    expect(hold.earthLeft).toBeLessThan(EARTH - 50);
    while (p.undo());
    expect(hold.earthLeft).toBeCloseTo(EARTH, 1);
    p.stroke("pile", [
      [-20, 0],
      [-5, 0],
    ]);
    p.letItCome().wait(20);
    expect(hold.held).toBe(1);
    takeBoon(p.s, hold.offer![0]);
    expect(p.undo()).toBe(false);
  });
});

test("a cell on the wall is stone after an undo of what lay on it", () => {
  const p = open();
  const line = [
    [-20, 0],
    [-10, 0],
  ] as const;
  p.stroke("stone", line).stroke("pile", line);
  const i = indexAt(-15, 0);
  expect(p.s.field.stuff[i]).toBe(STUFF.heap);
  p.undo();
  expect(p.s.field.stuff[i]).toBe(STUFF.stone);
});
