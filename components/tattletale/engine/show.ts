import { QUICK, quietly } from "@/lib/tattletale/fingers";
import { newMemory } from "@/lib/tattletale/memory";
import { newRound, step } from "@/lib/tattletale/round";
import type { House, KindId, Round } from "@/lib/tattletale/types";

/** Behind the title: somebody is a chair, and Gran is about. */

const AS: readonly KindId[] = [
  "chair",
  "teddy",
  "hatstand",
  "lamp",
  "stool",
  "cello",
  "horse",
  "pelican",
  "deckchair",
  "accordion",
];

export class Show {
  round: Round;
  private n = 0;
  private readonly quiet = quietly(QUICK);
  private readonly rng = { s: 7 };

  constructor(
    private readonly house: House,
    seed: number
  ) {
    this.n = seed;
    this.round = this.deal();
  }

  /** The counting is over before the curtain goes up. */
  private deal(): Round {
    this.n += 1;
    const r = newRound(this.house, 1, this.n * 7919, newMemory());
    const there = AS.filter((k) => r.things.some((o) => o.kind === k));
    const want = there[this.n % there.length];
    const t = r.things.find((o) => o.kind === want) ?? r.things[0];
    r.pocket[0] = { kind: t.kind, isUsed: false };
    const at = { f: t.f, x: t.x + 0.9, y: 0.1 };
    step(r, [{ do: "be", kind: t.kind, at, isRun: true }]);
    for (let i = 0; i < 2400 && r.phase === "count"; i += 1) step(r);
    for (let i = 0; i < 90; i += 1) step(r);
    return r;
  }

  /** A step; true when it is another round. */
  step(): boolean {
    const r = this.round;
    step(r, this.quiet(r, this.rng));
    if (r.phase !== "over" && !r.wasFound) return false;
    this.round = this.deal();
    return true;
  }
}
