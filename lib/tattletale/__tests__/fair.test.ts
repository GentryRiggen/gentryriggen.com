import { decide } from "../gran/decide";
import { stock } from "../gran/clues";
import { granView } from "../gran/view";
import { GRANS_HOUSE } from "../house/gran";
import { roomAt } from "../house/space";
import { newMemory } from "../memory";
import { newRound, step } from "../round";
import { clever, swapper } from "../testing/bots";
import type { Round } from "../types";

const at = (r: Round) => roomAt(r.house, r.gran.at).id;

/** Plays until she has walked about a little. */
function begun(seed: number): Round {
  const r = newRound(GRANS_HOUSE, 4, seed, newMemory());
  const bot = clever();
  while (r.hunted < 9 && r.phase !== "over") step(r, bot(r, { s: seed }));
  return r;
}

const copy = (r: Round): Round => JSON.parse(JSON.stringify(r)) as Round;

test("she decides the same whatever goes on where she can't see", () => {
  let tried = 0;
  for (let seed = 1; seed < 40; seed += 1) {
    const a = begun(seed);
    if (a.phase === "over") continue;
    const b = copy(a);
    const here = at(a);
    // Somewhere else everything is upside down, and you are another thing.
    for (const t of b.things)
      if (roomAt(b.house, t).id !== here) {
        const was = roomAt(b.house, t).id;
        t.x += 0.7;
        if (roomAt(b.house, t).id !== was) t.x -= 0.7;
        t.isTouched = true;
      }
    if (roomAt(b.house, b.kid.at).id !== here) {
      b.kid.as = "cello";
      b.pocket = [];
    }
    for (const d of b.doors) {
      const door = b.house.doors.find((o) => o.id === d.id)!;
      if (door.f !== b.gran.at.f) d.isOpen = true;
    }
    const been = { hasChecked: false, hasUsed: false, sinceUse: 20 };
    const [va, vb] = [granView(a), granView(b)];
    expect(stock(vb)).toEqual(stock(va));
    expect(decide(vb, { s: 9 }, been)).toEqual(decide(va, { s: 9 }, been));
    tried += 1;
  }
  expect(tried).toBeGreaterThan(20);
});

test("nothing in what she sees says which thing is you", () => {
  const r = begun(3);
  for (const t of granView(r).things)
    expect(Object.keys(t).sort()).toEqual([
      "f",
      "isLit",
      "isUp",
      "key",
      "kind",
      "spot",
      "x",
    ]);
});

test("the same seed and the same fingers make the same round", () => {
  const play = () => {
    const r = newRound(GRANS_HOUSE, 5, 77, newMemory());
    const bot = swapper()();
    const rng = { s: 4 };
    while (r.phase !== "over") step(r, bot(r, rng));
    return JSON.stringify(r);
  };
  expect(play()).toBe(play());
});
