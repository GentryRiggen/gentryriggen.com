import { newDesign, type PlaneDesign } from "../build/design";
import { commit, historyOf, redo, undo } from "../build/history";

const at = (n: number): PlaneDesign => newDesign("a", `v${n}`, n);

describe("history", () => {
  it("commit then undo then redo restores exact designs", () => {
    const a = at(1);
    const b = at(2);
    const h = commit(historyOf(a), b);
    expect(h.present).toBe(b);
    const u = undo(h);
    expect(u.present).toBe(a);
    expect(u.future).toEqual([b]);
    expect(redo(u).present).toBe(b);
    expect(redo(u).future).toEqual([]);
  });

  it("commit after undo clears the future", () => {
    let h = historyOf(at(1));
    h = commit(h, at(2));
    h = commit(h, at(3));
    h = undo(h);
    h = commit(h, at(4));
    expect(h.future).toEqual([]);
    expect(h.present.name).toBe("v4");
    expect(h.past.map((d) => d.name)).toEqual(["v1", "v2"]);
  });

  it("does nothing at the ends", () => {
    const h = historyOf(at(1));
    expect(undo(h)).toBe(h);
    expect(redo(h)).toBe(h);
  });

  it("caps the past at 100", () => {
    let h = historyOf(at(0));
    for (let i = 1; i <= 150; i++) h = commit(h, at(i));
    expect(h.past).toHaveLength(100);
    expect(h.past[0].name).toBe("v50");
    expect(h.present.name).toBe("v150");
  });
});
