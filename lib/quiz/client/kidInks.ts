import type { Kid, KidColor } from "../api";
import { inkOf } from "../inks";
import type { QuizApi } from "./api";

// Which ink each child has picked on this iPad. It changes at once, whatever
// the function says to it, and is told again later if it wasn't heard.

const KEY = "quiz:inks:v1";

interface Picked {
  color: KidColor;
  /** The function has it, so from now on it knows best. */
  isSent: boolean;
}
type ByKid = Record<string, Picked | undefined>;

/** Where it is kept: on the iPad, or for the grown-up's practice nowhere. */
export interface Keep {
  read(): ByKid;
  write(byKid: ByKid): void;
}

export function inMemory(): Keep {
  let kept: ByKid = {};
  return {
    read: () => kept,
    write: (byKid) => {
      kept = byKid;
    },
  };
}

export function onThisIPad(): Keep {
  const spare = inMemory();
  return {
    read() {
      try {
        const kept: unknown = JSON.parse(
          window.localStorage.getItem(KEY) ?? "null"
        );
        return kept && typeof kept === "object"
          ? (kept as ByKid)
          : spare.read();
      } catch {
        return spare.read();
      }
    },
    write(byKid) {
      spare.write(byKid);
      try {
        window.localStorage.setItem(KEY, JSON.stringify(byKid));
      } catch {
        // The other one has it, until the page is closed.
      }
    },
  };
}

export interface KidInks {
  /** Never offered one on this iPad. */
  isNew(kidId: string): boolean;
  /** The child in the ink they picked here, if the function hasn't heard. */
  dress(kid: Kid): Kid;
  pick(kidId: string, color: KidColor): void;
  /** The iPad isn't this family's any more. */
  forget(): void;
}

export function createKidInks(
  api: Pick<QuizApi, "color">,
  keep: Keep
): KidInks {
  /** Told again once for each opening of the page, and no more. */
  const told = new Set<string>();

  async function tell(kidId: string, color: KidColor) {
    told.add(kidId);
    const reply = await api.color(kidId, color);
    const all = keep.read();
    if (!reply.ok || all[kidId]?.color !== color) return;
    keep.write({ ...all, [kidId]: { color, isSent: true } });
  }

  return {
    isNew: (kidId) => !keep.read()[kidId],
    dress(kid) {
      const picked = keep.read()[kid.id];
      if (!picked || picked.isSent) return { ...kid, color: inkOf(kid.color) };
      const color = inkOf(picked.color);
      if (!told.has(kid.id)) void tell(kid.id, color);
      return { ...kid, color };
    },
    pick(kidId, color) {
      keep.write({ ...keep.read(), [kidId]: { color, isSent: false } });
      void tell(kidId, color);
    },
    forget: () => keep.write({}),
  };
}
