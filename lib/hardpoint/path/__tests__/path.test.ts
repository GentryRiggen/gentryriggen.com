import { mulberry32 } from "../../battle/rng";
import { applyRanked } from "../../ranked/career";
import { RANK, TOP_RANK, type RankedState, starsFor } from "../../ranked/ranks";
import { type SaveData, emptySave, withFirstFaction } from "../../save";
import { veteranSave } from "../../testing/saves";
import { PATH_WINDOW, type Path, pathOf } from "../path";

/** A Brass player who picked their faction, training as given. */
function brass(cleared = 0, skipped = false): SaveData {
  const save = withFirstFaction(emptySave(), "brass", () => 0.1);
  return { ...save, drills: { cleared, skipped } };
}

/** A graduated Brass player, the Brass ladder as given. */
function ranked(ladder: Partial<RankedState> = {}): SaveData {
  const save = brass(6);
  return {
    ...save,
    career: {
      ...save.career,
      bag: ["rattlers", "quiet", "overwatch", "brass"],
      ladders: {
        ...save.career.ladders,
        brass: { ...save.career.ladders.brass, ...ladder },
      },
    },
  };
}

/** The save after one ranked battle as Brass. */
function afterBattle(save: SaveData, isWin: boolean): SaveData {
  const { career } = applyRanked(
    save.career,
    "brass",
    isWin,
    save.vs,
    mulberry32(1)
  );
  return { ...save, career };
}

const marker = (path: Path) => path.nodes[path.at];
const byId = (path: Path, id: string) => path.nodes.find((n) => n.id === id);

describe("the path in training", () => {
  it("a fresh save: six drills, the marker on the first, Graduation last", () => {
    const path = pathOf(brass());
    expect(path.stretch).toBe("training");
    expect(path.nodes.map((n) => n.label)).toEqual([
      "Teeth",
      "Open Door",
      "The Wall",
      "Ghosts",
      "The Bluff",
      "Graduation",
    ]);
    expect(path.nodes.map((n) => n.kind)).toEqual([
      "drill",
      "drill",
      "drill",
      "drill",
      "drill",
      "graduation",
    ]);
    expect(path.at).toBe(0);
    expect(path.nodes.map((n) => n.state)).toEqual([
      "current",
      "ahead",
      "ahead",
      "ahead",
      "ahead",
      "ahead",
    ]);
    // Teeth is Varga's: she guards the way to node 1.
    expect(path.nodes[1].commander).toBe("varga");
    expect(path.nodes.filter((n) => n.commander)).toHaveLength(1);
    expect(path.faction).toBe("brass");
  });

  it("two drills won: the marker on the third, the first two done", () => {
    const path = pathOf(brass(2));
    expect(path.at).toBe(2);
    expect(marker(path).label).toBe("The Wall");
    expect(path.nodes.slice(0, 2).every((n) => n.state === "done")).toBe(true);
    // The Wall is Rook's.
    expect(path.nodes[3].commander).toBe("rook");
  });

  it("at Graduation the nemesis's lieutenant stands on the marker's node", () => {
    const path = pathOf(brass(5));
    expect(path.at).toBe(5);
    expect(marker(path).kind).toBe("graduation");
    // Brass's nemesis is Overwatch: Harrow.
    expect(marker(path).commander).toBe("harrow");
  });
});

describe("the path on the ladder", () => {
  it("graduated Recruit: Graduation behind, Upgrades dimmed ahead", () => {
    const path = pathOf(ranked());
    expect(path.stretch).toBe("ranked");
    expect(path.nodes[0]).toMatchObject({
      id: "drill-5",
      kind: "graduation",
      state: "done",
    });
    expect(marker(path)).toMatchObject({
      kind: "rank",
      rank: RANK.recruit,
      label: "Recruit",
      state: "current",
    });
    // Three star slots, then the Upgrades sign, then Private.
    const after = path.nodes.slice(path.at + 1, path.at + 6);
    expect(after.map((n) => n.kind)).toEqual([
      "star",
      "star",
      "star",
      "landmark",
      "rank",
    ]);
    expect(after[3]).toMatchObject({
      label: "Upgrades",
      unlock: "scrap",
      state: "ahead",
    });
    expect(after[4]).toMatchObject({ label: "Private", rank: RANK.private });
    // The next ranked foe (the bag's Rattlers at Recruit: Brix) stands on
    // the next node.
    expect(after[0].commander).toBe("brix");
  });

  it("skipped training starts straight on the ladder", () => {
    const path = pathOf({ ...ranked(), drills: { cleared: 0, skipped: true } });
    expect(path.nodes[0]).toMatchObject({ kind: "rank", label: "Recruit" });
    expect(path.at).toBe(0);
    expect(path.nodes.some((n) => n.kind === "graduation")).toBe(false);
  });

  it("a Corporal with a Workshop has passed Decks; Seasons waits", () => {
    const save = ranked({ rank: RANK.corporal, stars: 1, bestRank: 2 });
    const path = pathOf({
      ...save,
      career: { ...save.career, workshop: ["brass"] },
    });
    expect(byId(path, "landmark-decks")).toMatchObject({
      label: "Decks & Practice",
      state: "done",
    });
    expect(byId(path, "landmark-seasons")?.state).toBe("ahead");
    expect(byId(path, "landmark-factions")).toMatchObject({
      label: "A new faction",
      state: "ahead",
    });
  });

  it("an unlock earned elsewhere is lit even ahead of the marker", () => {
    // Another ladder reached Private: Scrap is open on this one too.
    const save = ranked();
    const path = pathOf({
      ...save,
      career: {
        ...save.career,
        ladders: {
          ...save.career.ladders,
          rattlers: { ...save.career.ladders.rattlers, bestRank: 1 },
        },
      },
    });
    expect(byId(path, "landmark-scrap")?.state).toBe("done");
  });

  it("a star won moves the marker one node on", () => {
    const before = ranked({ stars: 1 });
    const from = pathOf(before);
    const to = pathOf(afterBattle(before, true));
    expect(to.at).toBe(from.at + 1);
    expect(marker(to).id).toBe(from.nodes[from.at + 1].id);
  });

  it("higher up the window slides, but the marker still lands one node on", () => {
    const before = ranked({ rank: RANK.lieutenant, stars: 1, bestRank: 4 });
    const from = pathOf(before);
    const to = pathOf(afterBattle(before, true));
    expect(marker(to).id).toBe(from.nodes[from.at + 1].id);
    // The node it left is still on the strip, done.
    expect(byId(to, marker(from).id)?.state).toBe("done");
  });

  it("a promotion passes the landmark to the rank's node", () => {
    const before = ranked({ stars: 3 });
    const from = pathOf(before);
    const to = pathOf(afterBattle(before, true));
    expect(marker(to)).toMatchObject({ kind: "rank", rank: RANK.private });
    // Past the Upgrades sign: two nodes on.
    expect(marker(to).id).toBe(from.nodes[from.at + 2].id);
    expect(byId(to, "landmark-scrap")?.state).toBe("done");
  });

  it("a star lost moves the marker back one node", () => {
    const before = ranked({ rank: RANK.private, stars: 2, bestRank: 1 });
    const from = pathOf(before);
    const to = pathOf(afterBattle(before, false));
    expect(marker(to).id).toBe(from.nodes[from.at - 1].id);
  });

  it("a demotion drops back below the rank's node", () => {
    const before = ranked({ rank: RANK.private, stars: 0, bestRank: 1 });
    const to = pathOf(afterBattle(before, false));
    expect(marker(to)).toMatchObject({
      kind: "star",
      rank: RANK.recruit,
      label: "Recruit, star 2",
    });
  });

  it("a loss held by a floor leaves the marker where it was", () => {
    const before = ranked();
    expect(marker(pathOf(afterBattle(before, false))).id).toBe(
      marker(pathOf(before)).id
    );
  });

  it("plays the faction you play now (the selected starter)", () => {
    const save = veteranSave();
    const path = pathOf({ ...save, selectedDeck: "quiet" });
    expect(path.faction).toBe("quiet");
  });

  it("the window stays in bounds on every rung of the ladder", () => {
    const most = PATH_WINDOW.behind + PATH_WINDOW.ahead + 1;
    for (let rank = 0; rank <= TOP_RANK; rank += 1) {
      for (let stars = 0; stars <= starsFor(rank); stars += 1) {
        const path = pathOf(ranked({ rank, stars, bestRank: rank }));
        expect(path.at).toBeGreaterThanOrEqual(0);
        expect(path.at).toBeLessThan(path.nodes.length);
        expect(path.nodes.length).toBe(most);
        expect(marker(path).state).toBe("current");
        expect(path.nodes.filter((n) => n.state === "current")).toHaveLength(1);
      }
    }
  });
});
