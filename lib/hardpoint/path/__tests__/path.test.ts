import { mulberry32 } from "../../battle/rng";
import { NO_DRILLS, SKIPPED_DRILLS } from "../../drills/progress";
import { applyRanked } from "../../ranked/career";
import { RANK, TOP_RANK, type RankedState, starsFor } from "../../ranked/ranks";
import { type SaveData, emptySave, withFirstFaction } from "../../save";
import { veteranSave } from "../../testing/saves";
import { PATH_WINDOW, type Path, pathOf } from "../path";

/** A Brass player who picked their faction, training as given. */
function brass(cleared = 0, skipped = false): SaveData {
  const save = withFirstFaction(emptySave(), "brass", () => 0.1);
  return { ...save, drills: { ...NO_DRILLS, cleared, skipped } };
}

/** A graduated Brass player, the Brass ladder as given. */
function ranked(ladder: Partial<RankedState> = {}): SaveData {
  const save = brass(5);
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
  it("a fresh save: three fights a lesson, Graduation last", () => {
    const path = pathOf(brass());
    expect(path.stretch).toBe("training");
    expect(
      path.nodes.filter((n) => n.kind !== "star").map((n) => n.label)
    ).toEqual(["The Rush", "The Wall", "The Bluff", "Ghosts", "Sworn In"]);
    expect(path.nodes.slice(0, 4).map((n) => [n.kind, n.number])).toEqual([
      ["drill", 1],
      ["star", undefined],
      ["star", undefined],
      ["drill", 2],
    ]);
    expect(path.nodes).toHaveLength(14);
    expect(path.at).toBe(0);
    expect(path.nodes.slice(1).every((n) => n.state === "ahead")).toBe(true);
    // The Rush is Brix's: their portrait guards the way to its rematch.
    expect(path.nodes[1].commander).toBe("brix");
    expect(path.nodes.filter((n) => n.commander)).toHaveLength(1);
    expect(path.faction).toBe("brass");
  });

  it("a lesson's fights move the marker along it", () => {
    const save = brass(1);
    const path = pathOf({
      ...save,
      drills: { ...save.drills, stage: "twist" },
    });
    expect(marker(path)).toMatchObject({
      id: "drill-1-twist",
      label: "The Wall, new plan",
      state: "current",
    });
    expect(path.nodes.slice(0, 5).every((n) => n.state === "done")).toBe(true);
    // Rook's last fight, on the way to the next lesson.
    expect(path.nodes[6]).toMatchObject({ id: "drill-2", commander: "rook" });
  });

  it("at Graduation the nemesis's lieutenant stands on the marker's node", () => {
    const path = pathOf(brass(4));
    expect(path.at).toBe(13);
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
      id: "drill-4",
      kind: "graduation",
      state: "done",
    });
    expect(marker(path)).toMatchObject({
      kind: "rank",
      rank: RANK.recruit,
      label: "Recruit",
      hardpoint: "The salt farm",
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
    expect(after[4]).toMatchObject({
      label: "Private",
      rank: RANK.private,
      hardpoint: "Millbrook Well",
    });
    // The next ranked foe (the bag's Rattlers at Recruit: Ratchet, the
    // newer face) stands on the next node.
    expect(after[0].commander).toBe("ratchet");
  });

  it("skipped training starts straight on the ladder", () => {
    const path = pathOf({ ...ranked(), drills: SKIPPED_DRILLS });
    expect(path.nodes[0]).toMatchObject({ kind: "rank", label: "Recruit" });
    expect(path.at).toBe(0);
    expect(path.nodes.some((n) => n.kind === "graduation")).toBe(false);
  });

  it("a Corporal has passed Decks; Seasons waits", () => {
    const save = ranked({ rank: RANK.corporal, stars: 1, bestRank: 2 });
    const path = pathOf(save);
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
