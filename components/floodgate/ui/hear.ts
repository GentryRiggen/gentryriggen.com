import type { FloodSound, LineId } from "../audio/useFloodSound";
import { isFirst } from "../options";
import type { Session, SessionEvent } from "@/lib/floodgate/types";

/** No line of its kind again for this long (ms). */
const QUIET = { burst: 25_000, edge: 30_000, hint: 45_000 } as const;
/** A leak isn't worth a word. */
const BIG_BURST = 0.35;

/** Turns what happens in a valley into sounds and lines. */
export class Ear {
  private readonly saidAt: Partial<Record<keyof typeof QUIET, number>> = {};

  constructor(private readonly a: FloodSound) {}

  private nowAndThen(kind: keyof typeof QUIET, line: LineId): void {
    const now = performance.now();
    if (now - (this.saidAt[kind] ?? -Infinity) < QUIET[kind]) return;
    this.saidAt[kind] = now;
    this.a.say(line);
  }

  hear(e: SessionEvent, s: Session, tool: "pile" | "stone"): void {
    const { a } = this;
    switch (e.kind) {
      case "dug":
        a.play("dig");
        break;
      case "piled":
        a.play(tool);
        break;
      case "boom":
        a.play("boom");
        break;
      case "burst":
        a.play("burst", e.size);
        if (e.size > BIG_BURST) this.nowAndThen("burst", "burst-1");
        break;
      case "steam":
        a.play("steam");
        if (isFirst("lava")) a.say("lava-water");
        break;
      case "afloat":
        a.play("splash", 0.35);
        break;
      case "splash":
        a.play(
          e.thing === "duck"
            ? "quack"
            : e.thing === "piano"
              ? "piano"
              : e.thing === "beachball"
                ? "plop"
                : "splash"
        );
        break;
      case "over-the-edge":
        a.play("gone");
        this.nowAndThen("edge", "edge-1");
        break;
      case "no-earth":
        a.play("no-earth");
        a.say("no-earth");
        break;
      case "wave":
        a.play("wave", e.size);
        break;
      case "goal":
        a.play("goal");
        // The last one is told by the whole valley waking.
        if (s.goals.some((g) => !g.isDone)) a.say("done-1");
        break;
      case "awake":
        a.play("awake");
        a.say(`awake-${s.valley.id}`);
        break;
      case "find":
        a.play("find");
        a.say(`find-${e.find.id}`);
        break;
      case "flood":
        a.play("gate-up", 1);
        if (isFirst("flood")) a.say("first-flood");
        break;
      case "held":
        a.play("held");
        a.say("held-1");
        break;
      case "hold-over":
        a.play("over");
        break;
    }
  }

  /** Nothing has been woken for a while: say what is still thirsty. */
  hint(s: Session): void {
    const next = s.goals.find((g) => !g.isDone);
    if (next) this.nowAndThen("hint", `thirsty-${next.goal.drawn}`);
  }
}

/** How much lava is about, 0 to 1, from a look at one cell in many. */
export function lavaIn(s: Session): number {
  if (!s.valley.sources.some((one) => one.kind === "lava")) return 0;
  const { lava } = s.field;
  let wet = 0;
  for (let i = 0; i < lava.length; i += 97) if (lava[i] > 0.05) wet += 1;
  return Math.min(1, wet / 24);
}
