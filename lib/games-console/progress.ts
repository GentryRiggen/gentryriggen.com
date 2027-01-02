/**
 * What this device's player has done in each game, read from the game's own
 * save through the game's own parser. Read only: nothing here writes, and
 * nothing leaves the device. Each parser is its own chunk, loaded only when
 * that game has been played here.
 */
import { lazyProgress, type Figure, type ProgressSource } from "./figures";

export type { Figure } from "./figures";

export const PROGRESS: Readonly<Record<string, ProgressSource>> = {
  shipwreck: lazyProgress("shipwreck:v1", async () => {
    const { parseSaveSalvaging, SAVE_SHIP_IDS, foundOf, stickersOf } =
      await import("@/lib/shipwreck/save");
    return (read) => {
      const save = parseSaveSalvaging(JSON.parse(read()))?.save;
      if (!save) return [];
      return [
        {
          value: save.sunk?.length ?? 0,
          of: SAVE_SHIP_IDS.length,
          label: "ships sunk",
        },
        { value: stickersOf(save).length, label: "stickers", one: "sticker" },
        {
          value: SAVE_SHIP_IDS.reduce((n, s) => n + foundOf(save, s).length, 0),
          label: "finds on the sea bed",
          one: "find on the sea bed",
        },
      ];
    };
  }),
  "ship-builder": lazyProgress(
    ["ship-builder:autosave", "ship-builder:ships"],
    async () => {
      const [{ parseShipList }, { parseChallenges, CHALLENGES_KEY }, stars] =
        await Promise.all([
          import("@/lib/ship-builder/persist/parseStored"),
          import("@/lib/ship-builder/persist/challenges"),
          import("@/lib/ship-builder/challenges/progress"),
        ]);
      return (read) => [
        {
          value: parseShipList(JSON.parse(read("ship-builder:ships") || "[]"))
            .length,
          label: "ships in the yard",
          one: "ship in the yard",
        },
        {
          value: stars.totalStars(
            parseChallenges(read(CHALLENGES_KEY) || null)
          ),
          label: "challenge stars",
          one: "challenge star",
        },
      ];
    }
  ),
  "plane-builder": lazyProgress("plane-builder:save", async () => {
    const [{ parseSave }, { LEVEL_ORDER }] = await Promise.all([
      import("@/lib/plane-builder/persist/schema"),
      import("@/lib/plane-builder/levels"),
    ]);
    return (read) => {
      const p = parseSave(JSON.parse(read()));
      if (!p) return [];
      return [
        {
          value: p.unlocked.length,
          of: LEVEL_ORDER.length,
          label: "worlds open",
        },
        { value: Math.floor(p.lifetimeDistance / 1000), label: "km flown" },
        { value: p.prestige.level, label: "prestiges", one: "prestige" },
      ];
    };
  }),
  "planet-smasher": lazyProgress("planet-smasher:progress:v1", async () => {
    const [{ loadProgress }, { TROPHIES }] = await Promise.all([
      import("@/lib/planet-smasher/progress"),
      import("@/lib/planet-smasher/trophies"),
    ]);
    return (read) => {
      const p = loadProgress({ getItem: (key) => read(key) || null });
      return [
        {
          value: p.stats.planetsEnded,
          label: "planets ended",
          one: "planet ended",
        },
        { value: p.trophies.length, of: TROPHIES.length, label: "trophies" },
        { value: p.points, label: "stars", one: "star" },
      ];
    };
  }),
  hardpoint: lazyProgress("hardpoint:v1", async () => {
    const [{ parseSaveSalvaging }, { bestRankOverall }, { rankName }] =
      await Promise.all([
        import("@/lib/hardpoint/save"),
        import("@/lib/hardpoint/ranked/career"),
        import("@/lib/hardpoint/ranked/ranks"),
      ]);
    return (read) => {
      const save = parseSaveSalvaging(JSON.parse(read()))?.save;
      if (!save || save.stats.wins + save.stats.losses === 0) return [];
      return [
        {
          value: save.stats.wins,
          of: save.stats.wins + save.stats.losses,
          label: "battles won",
        },
        { value: rankName(bestRankOverall(save.career)), label: "best rank" },
      ];
    };
  }),
  wingworks: lazyProgress("wingworks:v1", async () => {
    const [{ parseSave }, { JOB_IDS }, { DISCOVERY_IDS }] = await Promise.all([
      import("@/lib/wingworks/save"),
      import("@/lib/wingworks/jobs/jobs"),
      import("@/lib/wingworks/progress/discovery"),
    ]);
    return (read) => {
      const { data } = parseSave(read(), 0);
      return [
        {
          value: data.planes.length,
          label: "planes built",
          one: "plane built",
        },
        {
          value: Object.keys(data.stars).length,
          of: JOB_IDS.length,
          label: "deliveries",
        },
        {
          value: data.found.length,
          of: DISCOVERY_IDS.length,
          label: "discoveries",
        },
      ];
    };
  }),
  "bug-safari": lazyProgress("bug-safari:v2", async () => {
    const [{ parseSave }, { kindsMet, helpsDone }, { ALL_BUGS }] =
      await Promise.all([
        import("@/lib/bug-safari/save"),
        import("@/lib/bug-safari/progress"),
        import("@/lib/bug-safari/bugs"),
      ]);
    return (read) => {
      const p = parseSave(read());
      if (!p) return [];
      return [
        { value: kindsMet(p), of: ALL_BUGS.length, label: "bugs met" },
        { value: helpsDone(p), label: "bugs helped", one: "bug helped" },
        { value: p.raised, label: "babies raised", one: "baby raised" },
      ];
    };
  }),
  "tides-out": lazyProgress("tides-out:v1", async () => {
    const [{ parseSave }, { SECRET_IDS }] = await Promise.all([
      import("@/lib/tides-out/save"),
      import("@/lib/tides-out/ids"),
    ]);
    return (read) => {
      const p = parseSave(read());
      if (!p) return [];
      return [
        { value: Object.keys(p.lands).length, label: "flags", one: "flag" },
        {
          value: p.secrets.length,
          of: SECRET_IDS.length,
          label: "secrets found",
        },
        { value: p.flips, label: "somersaults", one: "somersault" },
      ];
    };
  }),
  tattletale: lazyProgress("tattletale:v1", async () => {
    const [{ parseSave }, { HOUSE_IDS }, score, { NIGHTS }] = await Promise.all(
      [
        import("@/lib/tattletale/save"),
        import("@/lib/tattletale/house"),
        import("@/lib/tattletale/score"),
        import("@/lib/tattletale/nights"),
      ]
    );
    const nights = NIGHTS.length * HOUSE_IDS.length;
    return (read) => {
      const save = parseSave(read());
      if (!save) return [];
      return [
        {
          value: score.nightsMarked(save),
          of: nights,
          label: "nights with a mark",
        },
        {
          value: score.marksWon(save),
          of: nights * score.MARKS_A_NIGHT,
          label: "marks won",
        },
        {
          value: save.rounds,
          label: "rounds of hide and seek",
          one: "round of hide and seek",
        },
      ];
    };
  }),
  floodgate: lazyProgress("floodgate:v1", async () => {
    const [{ parseSave }, { goalsIn }, types, { DARE_IDS }] = await Promise.all(
      [
        import("@/lib/floodgate/save"),
        import("@/lib/floodgate/progress"),
        import("@/lib/floodgate/types"),
        import("@/lib/floodgate/dareIds"),
      ]
    );
    return (read) => {
      const p = parseSave(read());
      if (!p) return [];
      return [
        {
          value: Object.keys(p.towns).length,
          label: "towns looked after",
          one: "town looked after",
        },
        {
          value: types.VALLEY_IDS.reduce((n, v) => n + goalsIn(p, v).length, 0),
          label: "goals done",
          one: "goal done",
        },
        {
          value: Object.keys(p.dares).length,
          of: DARE_IDS.length,
          label: "dares done",
        },
        {
          value: p.finds.length,
          of: types.FIND_IDS.length,
          label: "things dug up",
        },
      ];
    };
  }),
};

/** The figures worth showing: none that are still nothing. */
export async function progressOf(
  id: string,
  storage: Pick<Storage, "getItem">
): Promise<Figure[]> {
  return (await PROGRESS[id]?.figures(storage)) ?? [];
}

/** Whether this device holds a save of the game. */
export function hasSave(
  id: string,
  storage: Pick<Storage, "getItem">
): boolean {
  return (PROGRESS[id]?.keys ?? []).some((k) => storage.getItem(k) !== null);
}
