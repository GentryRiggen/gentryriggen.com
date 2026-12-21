import {
  SAVE_KEY,
  emptySave,
  loadSave,
  loadSaveChecked,
  parseSave,
  writeSave,
} from "../save";
import { newDesign, swapCockpit } from "../build/design";
import { PARTS } from "../parts/catalog";
import { unlockedParts } from "../progress/unlocks";
import { acquire, heldByOther, release, LOCK_STALE_MS } from "../tabLock";

class MemStorage {
  data = new Map<string, string>();
  fail = false;
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.fail) throw new Error("full");
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
  get length() {
    return this.data.size;
  }
  key(i: number) {
    return [...this.data.keys()][i] ?? null;
  }
  clear() {
    this.data.clear();
  }
}
const mem = () => new MemStorage() as unknown as Storage & MemStorage;

describe("save", () => {
  it("round trips", () => {
    const s = emptySave(5);
    s.settings.sound = false;
    const r = parseSave(JSON.stringify(s), 5);
    expect(r.salvaged).toBe(false);
    expect(r.data).toEqual(s);
  });

  it("null gives an empty save with the starter", () => {
    const r = parseSave(null, 7);
    expect(r.salvaged).toBe(false);
    expect(r.data.planes).toHaveLength(1);
    expect(r.data.planes[0].name).toBe("Starter");
    expect(r.data.current).toBe(r.data.planes[0].id);
  });

  it("garbage is salvaged to an empty save and backed up", () => {
    const st = mem();
    st.setItem(SAVE_KEY, "{nope");
    const data = loadSave(st, 99);
    expect(data.planes).toHaveLength(1);
    expect(st.data.get("wingworks:backup:99")).toBe("{nope");
    expect(st.data.get(SAVE_KEY)).toBe("{nope"); // never wiped
  });

  it("a damaged save that cannot be backed up is not writable", () => {
    const st = mem();
    st.setItem(SAVE_KEY, "{nope");
    st.fail = true;
    expect(loadSaveChecked(st, 5).writable).toBe(false);
    st.fail = false;
    expect(loadSaveChecked(st, 6).writable).toBe(true);
  });

  it("an unreadable storage is not writable", () => {
    const st = {
      getItem() {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    expect(loadSaveChecked(st, 5).writable).toBe(false);
  });

  it("keeps only the newest 3 backups", () => {
    const st = mem();
    for (let i = 1; i <= 5; i++) {
      st.setItem(SAVE_KEY, `bad${i}`);
      loadSave(st, i);
    }
    const keys = [...st.data.keys()].filter((k) => k.includes("backup"));
    expect(keys.sort()).toEqual([
      "wingworks:backup:3",
      "wingworks:backup:4",
      "wingworks:backup:5",
    ]);
  });

  it("an unknown part keeps the rest of the plane", () => {
    const s = emptySave(1);
    const p = s.planes[0];
    const wing = p.parts.find((x) => x.part === "wing-small")!;
    const raw = JSON.parse(JSON.stringify(s));
    raw.planes[0].parts.find((x: { uid: string }) => x.uid === wing.uid).part =
      "ufo-drive";
    const r = parseSave(JSON.stringify(raw), 1);
    expect(r.salvaged).toBe(true);
    const kept = r.data.planes[0].parts;
    expect(kept.some((x) => (x.part as string) === "ufo-drive")).toBe(false);
    expect(kept.some((x) => x.uid === wing.uid)).toBe(false);
    expect(kept.some((x) => x.part === "propeller")).toBe(true);
    expect(
      kept.every((x) => !x.twin || kept.some((y) => y.uid === x.twin))
    ).toBe(true);
  });

  it.each(["constructor", "toString", "__proto__", "hasOwnProperty"])(
    "a part named %s (an object's own name, not a part) is dropped",
    (odd) => {
      const raw = JSON.parse(JSON.stringify(emptySave(1)));
      const prop = raw.planes[0].parts.find(
        (x: { part: string }) => x.part === "propeller"
      );
      prop.part = odd;
      const r = parseSave(JSON.stringify(raw), 1);
      expect(r.salvaged).toBe(true);
      const kept = r.data.planes[0].parts;
      expect(kept.some((x) => (x.part as string) === odd)).toBe(false);
      expect(kept.some((x) => x.uid === prop.uid)).toBe(false);
      expect(kept.some((x) => x.part === "cockpit")).toBe(true);
    }
  );

  it("drops the subtree of an unknown part", () => {
    const raw = JSON.parse(JSON.stringify(emptySave(1)));
    const cone = raw.planes[0].parts.find(
      (x: { part: string }) => x.part === "tail-cone"
    );
    cone.part = "mystery";
    const r = parseSave(JSON.stringify(raw), 1);
    const kept = r.data.planes[0].parts;
    expect(kept.some((x) => x.part === "tail-fin")).toBe(false);
    expect(kept.some((x) => x.part === "tailplane")).toBe(false);
    expect(kept.some((x) => x.part === "cockpit")).toBe(true);
  });

  it("drops a plane with no root", () => {
    const raw = JSON.parse(JSON.stringify(emptySave(1)));
    raw.planes.push({ ...raw.planes[0], id: "b", parts: [] });
    raw.current = "b";
    const r = parseSave(JSON.stringify(raw), 1);
    expect(r.data.planes.map((p) => p.id)).toEqual([raw.planes[0].id]);
    expect(r.data.current).toBe(raw.planes[0].id);
    expect(r.salvaged).toBe(true);
  });

  it("cuts a 40 character name to 24", () => {
    const raw = JSON.parse(JSON.stringify(emptySave(1)));
    raw.planes[0].name = "x".repeat(40);
    const r = parseSave(JSON.stringify(raw), 1);
    expect(r.data.planes[0].name).toBe("x".repeat(24));
  });

  it("writeSave returns false instead of throwing", () => {
    const st = mem();
    expect(writeSave(st, emptySave(1))).toBe(true);
    st.fail = true;
    expect(writeSave(st, emptySave(1))).toBe(false);
  });
});

describe("tab lock", () => {
  it("another tab's fresh lock blocks, a stale one does not", () => {
    const st = mem();
    expect(acquire(st, "a", 1000)).toBe(true);
    expect(heldByOther(st, "b", 1500)).toBe(true);
    expect(acquire(st, "b", 1500)).toBe(false);
    expect(acquire(st, "b", 1000 + LOCK_STALE_MS + 1)).toBe(true);
    expect(acquire(st, "a", 1600, true)).toBe(true);
    release(st, "a");
    expect(heldByOther(st, "b", 1700)).toBe(false);
  });
});

describe("save with the 0.2 parts", () => {
  it("round trips a plane holding every new part id", () => {
    const swapped = swapCockpit(newDesign("big", "Big", 1), "cockpit-big", 1);
    if (!swapped.ok) throw new Error(swapped.reason);
    let n = 0;
    const parts = [...swapped.design.parts];
    // Not a buildable plane: ids and parent links are all validation reads.
    for (const id of Object.keys(PARTS)) {
      if (id === "cockpit" || id === "cockpit-big") continue;
      parts.push({
        uid: `u${++n}`,
        part: id as (typeof parts)[number]["part"],
        parent: "root",
        socket: "top",
        pose: 0,
      });
    }
    const s = emptySave(5);
    s.planes = [{ ...swapped.design, parts }];
    s.current = "big";
    const r = parseSave(JSON.stringify(s), 5);
    expect(r.salvaged).toBe(false);
    expect(r.data.planes[0].parts).toEqual(parts);
    expect(r.data.planes[0].parts[0].part).toBe("cockpit-big");
  });
});

describe("save schema 2", () => {
  const v1 = (extra: Record<string, unknown> = {}) => {
    const d = newDesign("p1", "Jet", 1);
    const parts = [
      ...d.parts,
      { uid: "a", part: "jet", parent: "root", socket: "x", pose: 0 },
      { uid: "b", part: "balloon", parent: "root", socket: "y", pose: 0 },
      { uid: "c", part: "wing-small", parent: "root", socket: "z", pose: 0 },
    ];
    return JSON.stringify({
      schema: 1,
      settings: { sound: true, mirror: true },
      planes: [{ ...d, parts }],
      current: "p1",
      ...extra,
    });
  };

  it("migrates a 0.3 save", () => {
    const { data } = parseSave(v1(), 5);
    expect(data.schema).toBe(2);
    expect([...data.extraParts].sort()).toEqual(["balloon", "jet"]);
    expect(data.stars).toEqual({});
    expect(data.found).toEqual([]);
    expect(data.shownStars).toBe(0);
    expect(data.planes[0].parts.map((p) => p.part)).toEqual(
      expect.arrayContaining(["jet", "balloon", "wing-small"])
    );
    expect(data.planes[0].parts).toHaveLength(4);
    expect(unlockedParts(0, data.extraParts).has("jet")).toBe(true);
  });

  const two = (p: Record<string, unknown>) =>
    parseSave(
      JSON.stringify({ ...JSON.parse(JSON.stringify(emptySave(1))), ...p }),
      1
    ).data;

  it("drops unknown ids", () => {
    const d = two({
      stars: { nope: 2, apples: 1 },
      found: ["nope", "wreck"],
      extraParts: ["nope", "jet"],
    });
    expect(d.stars).toEqual({ apples: 1 });
    expect(d.found).toEqual(["wreck"]);
    expect(d.extraParts).toEqual(["jet"]);
  });

  it("clamps stars", () => {
    const d = two({ stars: { apples: 7, glass: 0, heavy: "x" } });
    expect(d.stars).toEqual({ apples: 3 });
  });

  it("round-trips", () => {
    const s = {
      ...emptySave(1),
      stars: { apples: 2 as const },
      found: ["wreck" as const],
      extraParts: ["jet" as const],
      shownStars: 3,
    };
    expect(parseSave(JSON.stringify(s), 1).data).toEqual(s);
  });

  it("damaged progress keeps the planes", () => {
    const base = emptySave(1);
    const r = parseSave(JSON.stringify({ ...base, stars: "garbage" }), 1);
    expect(r.data.stars).toEqual({});
    expect(r.data.planes).toEqual(base.planes);
    expect(r.salvaged).toBe(true);
  });
});
