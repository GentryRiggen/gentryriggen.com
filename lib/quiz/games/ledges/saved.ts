import { mend, type Climber } from "./climber";

// Where each child's climbing is kept: on this iPad, by their id and nothing
// else about them. For the grown-up's practice it is kept nowhere.

const KEY = "quiz:ledges:v1";

export interface ClimbKeep {
  read(kidId: string): Climber;
  write(kidId: string, climber: Climber): void;
}

export function climbsInMemory(): ClimbKeep {
  const kept = new Map<string, Climber>();
  return {
    read: (kidId) => kept.get(kidId) ?? mend(null),
    write: (kidId, climber) => void kept.set(kidId, climber),
  };
}

export function climbsOnThisIPad(): ClimbKeep {
  /** What has been written since the page was opened, if the iPad keeps nothing. */
  const spare = climbsInMemory();
  const has = new Set<string>();

  /** All of them as they were kept. null: it can't be read, so leave it alone. */
  function readAll(): Record<string, unknown> | null {
    try {
      const kept: unknown = JSON.parse(
        window.localStorage.getItem(KEY) ?? "{}"
      );
      return kept && typeof kept === "object" && !Array.isArray(kept)
        ? (kept as Record<string, unknown>)
        : {};
    } catch (error) {
      // Spoilt is as good as empty. Not allowed to look is something else.
      return error instanceof SyntaxError ? {} : null;
    }
  }

  return {
    read(kidId) {
      const kept = readAll();
      if (!kept) return spare.read(kidId);
      const own = Object.prototype.hasOwnProperty.call(kept, kidId);
      return !own && has.has(kidId) ? spare.read(kidId) : mend(kept[kidId]);
    },
    write(kidId, climber) {
      spare.write(kidId, climber);
      has.add(kidId);
      const kept = readAll();
      if (!kept) return;
      // Another tab may have been higher.
      const best = Math.max(climber.best, mend(kept[kidId]).best);
      try {
        window.localStorage.setItem(
          KEY,
          JSON.stringify({ ...kept, [kidId]: { ...climber, best } })
        );
      } catch {
        // `spare` has it, until the page is closed.
      }
    },
  };
}
