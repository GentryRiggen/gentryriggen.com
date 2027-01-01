import { gapTo } from "@/lib/tattletale/gran/view";
import { newMemory } from "@/lib/tattletale/memory";
import { newRound, step } from "@/lib/tattletale/round";
import type { Command, House, KindId, Round } from "@/lib/tattletale/types";

/** Behind the title: somebody is a chair, and Gran is about. */

const AS: readonly KindId[] = [
  "chair",
  "teddy",
  "hatstand",
  "lamp",
  "stool",
  "cello",
  "horse",
];

export class Show {
  round: Round;
  private n = 0;
  private isOn = false;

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
    const want = AS[this.n % AS.length];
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
    const sent: Command[] = [];
    const wants: boolean =
      gapTo(r) < 3 &&
      r.kid.giggle > (this.isOn ? 0.15 : 0.4) &&
      r.kid.breath > (this.isOn ? 0.05 : 0.5);
    if (wants !== this.isOn) {
      this.isOn = wants;
      sent.push({ do: "hold", isOn: wants });
    }
    step(r, sent);
    if (r.phase !== "over" && !r.wasFound) return false;
    this.round = this.deal();
    this.isOn = false;
    return true;
  }
}
