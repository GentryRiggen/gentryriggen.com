import { GRANS_HOUSE } from "@/lib/tattletale/house/gran";
import { newMemory } from "@/lib/tattletale/memory";
import { newQuiet, wobbleAt } from "@/lib/tattletale/quiet";
import { newRound, step } from "@/lib/tattletale/round";
import type { Command, Round } from "@/lib/tattletale/types";
import { Hands } from "../hands";

const STEP = 1 / 30;
type Args = ConstructorParameters<typeof Hands>;

/** You behind something, with a cup to keep level. */
function withCup(seed: number, hard: number): Round {
  const r = newRound(GRANS_HOUSE, 6, seed, newMemory(), "hiding");
  const spot = GRANS_HOUSE.spots[0];
  r.phase = "hunt";
  r.kid.at = { ...r.kid.at, f: spot.f, x: spot.x };
  r.kid.spot = spot.id;
  r.gran.doing = { do: "stare", left: 99, key: -9 };
  do r.kid.quiet = newQuiet(r.kid.luck, "breathe", hard);
  while (r.kid.quiet.id !== "balance");
  return r;
}

/** Plays it with the arrows, and holds on to one a second too long. */
function lean(hz: number, seed: number) {
  const r = withCup(seed, 0.85);
  let queue: Command[] = [];
  const hands = new Hands(
    {} as Args[0],
    {} as Args[1],
    () => r,
    (c) => void queue.push(c),
    () => {},
    () => false
  );
  hands.way = "hide";
  let how = "";
  let due = 0;
  let at = 0;
  let walked = false;
  for (let i = 0; i < hz * 8; i += 1) {
    const q = r.kid.quiet;
    if (q?.id === "balance") {
      const to = -wobbleAt(q);
      hands.key("ArrowRight", to > at);
      hands.key("ArrowLeft", to <= at);
    }
    hands.tick(1 / hz);
    for (const c of queue) if (c.do === "lean") at = c.to;
    if (!q) walked ||= queue.some((c) => c.do === "stick");
    due += 1 / hz;
    while (due >= STEP) {
      due -= STEP;
      // She is right there the whole time.
      r.kid.alone = 0;
      step(r, queue);
      queue = [];
      for (const e of r.events)
        if (e.is === "phew" || e.is === "titter") how = how || e.is;
    }
    if (how && !r.kid.quiet && i > hz * 6) break;
  }
  return { how, walked };
}

test.each([30, 60, 120])("the cup is as easy to keep level at %i Hz", (hz) => {
  const all = Array.from({ length: 12 }, (_, i) => lean(hz, i + 1));
  expect(all.filter((o) => o.how === "phew").length).toBeGreaterThanOrEqual(11);
  // Still leaning as it ends is not walking out from behind the sofa.
  expect(all.some((o) => o.walked)).toBe(false);
});

it("counts a key that was down and up between two pictures", () => {
  const r = newRound(GRANS_HOUSE, 1, 3, newMemory());
  const sent: Command[] = [];
  const hands = new Hands(
    {} as Args[0],
    {} as Args[1],
    () => r,
    (c) => void sent.push(c),
    () => {},
    () => false
  );
  hands.way = "hide";
  hands.key("ArrowRight", true);
  hands.key("ArrowRight", false);
  hands.tick(STEP);
  hands.tick(STEP);
  hands.tick(STEP);
  expect(sent.map((c) => c.do === "stick" && c.x)).toEqual([1, 0]);
});
