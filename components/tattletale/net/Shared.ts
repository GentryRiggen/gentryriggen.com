import { STEP } from "@/lib/tattletale/inside/session";
import type { Input, Seen } from "@/lib/tattletale/inside/types";
import type { InsideState } from "@/lib/tattletale/net/inside";
import type { Together } from "@/lib/tattletale/net/together";
import type { Play } from "../inside/engine/play";

/**
 * A round that is run on the maker's iPad, for the same screens that play one
 * here (`Solo`). Whoever keeps the time gives `take` to `table.frame`; the
 * stage asks `tick` if there is anything new, and it is never in the way of
 * the other. Made anew for every round.
 */
export class Shared implements Play {
  seen: Seen;
  private mine: Input = {};
  private late = 0;

  /** Only once there is a view: `room.stage` is "round", and `view` is there. */
  constructor(private readonly table: Together<InsideState, Input, Seen>) {
    if (!table.view) throw new Error("no round");
    this.seen = table.view;
  }

  send(input: Input): void {
    Object.assign(this.mine, input);
  }

  /** Once the room is on the screen: the clock waits for it (LOAD_MS). */
  drawn(): void {
    this.table.drawn();
  }

  /** What is done in the next step. */
  take = (): Input => {
    const now = this.mine;
    const { turn, walk, isNoisy } = now;
    // Held down until let go of; everything else is done once.
    this.mine = {
      ...(turn !== undefined && { turn }),
      ...(walk !== undefined && { walk }),
      ...(isNoisy && { isNoisy: false }),
    };
    return now;
  };

  /** It is a little newer in every picture, and worth a look once a step. */
  tick(dt: number): boolean {
    const { view } = this.table;
    if (!view || view === this.seen) return false;
    const isOther = view.phase !== this.seen.phase;
    this.seen = view;
    this.late += dt;
    if (this.late < STEP && !isOther) return false;
    this.late = 0;
    return true;
  }
}
