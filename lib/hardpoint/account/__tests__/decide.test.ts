import { SAVE_SCHEMA, emptySave, withFirstFaction } from "../../save";
import { catchUpSeason } from "../../seasons/catchUp";
import { SEASON_RULES } from "../../seasons/seasons";
import { duelsText, NO_DUELS, parseDuels } from "../../duel/record";
import { BUILD, type CloudSave, type Kept } from "../cloud";
import { decide, isSameSave, readText, withMyChoices } from "../decide";

const NOW = Date.UTC(2026, 11, 16, 12);
const played = withFirstFaction(emptySave(), "quiet", () => 0.5);
const game = (wins: number, patch: object = {}): Kept => ({
  save: JSON.stringify({
    ...played,
    stats: { ...played.stats, wins },
    ...patch,
  }),
  duels: "{}",
});
const fresh: Kept = { save: JSON.stringify(emptySave()), duels: "{}" };
const online = (kept: Kept, rev: number): CloudSave => ({
  ...kept,
  rev,
  build: BUILD,
  wrote: "",
  at: null,
});
const first = { rev: 0, base: null };

it("starts an account off with the game here, if there is one", () => {
  expect(decide(game(1), "none", first, NOW)).toEqual({ to: "put", rev: 1 });
  expect(decide(fresh, "none", first, NOW)).toEqual({ to: "rest" });
});

it("gives a new device the account's game without asking", () => {
  expect(decide(fresh, online(game(3), 4), first, NOW).to).toBe("take");
  expect(decide(game(3), online(game(3), 4), first, NOW).to).toBe("take");
  expect(decide(game(1), online(fresh, 4), first, NOW)).toEqual({
    to: "put",
    rev: 5,
  });
  expect(decide(game(1), online(game(3), 4), first, NOW).to).toBe("ask");
});

it("sends what changed here, and takes what changed there", () => {
  const common = { rev: 4, base: game(1) };
  expect(decide(game(1), online(game(1), 4), common, NOW).to).toBe("rest");
  expect(decide(game(2), online(game(1), 4), common, NOW)).toEqual({
    to: "put",
    rev: 5,
  });
  expect(decide(game(1), online(game(2), 5), common, NOW).to).toBe("take");
  expect(decide(game(2), online(game(3), 5), common, NOW).to).toBe("ask");
  expect(decide(game(1), "none", common, NOW).to).toBe("gone");
});

it("doesn't ask over a setting, or over starting over elsewhere", () => {
  const common = { rev: 4, base: game(1) };
  const quick = game(1, {
    settings: { isQuickEnemy: true, seenHowTo: true, isChatterOn: false },
  });
  expect(decide(quick, online(game(2), 5), common, NOW).to).toBe("take");
  expect(decide(game(1), online(fresh, 5), common, NOW).to).toBe("take");
});

it("sends starting over to the other devices", () => {
  const common = { rev: 4, base: game(1), hasStartedOver: true };
  expect(decide(fresh, online(game(1), 4), common, NOW)).toEqual({
    to: "put",
    rev: 5,
  });
  expect(decide(fresh, online(game(2), 5), common, NOW).to).toBe("ask");
});

it("brings the game back when it went missing here", () => {
  const common = { rev: 4, base: game(1) };
  expect(decide(fresh, online(game(1), 4), common, NOW).to).toBe("take");
  expect(decide(fresh, online(game(2), 5), common, NOW).to).toBe("take");
  const unreadable = { ...fresh, save: "{" };
  expect(decide(unreadable, online(game(1), 4), common, NOW).to).toBe("take");
});

it("asks before what's left of a damaged game goes up", () => {
  const common = { rev: 4, base: game(5), isDamaged: true };
  expect(decide(game(1), online(game(5), 4), common, NOW).to).toBe("ask");
  expect(decide(game(5), online(game(5), 4), common, NOW).to).toBe("rest");
});

it("leaves a game alone that a newer build has written", () => {
  const newer = { ...online(game(1), 5), build: BUILD + 1 };
  const common = { rev: 4, base: game(1) };
  expect(decide(game(1), newer, common, NOW).to).toBe("update");
  expect(decide(fresh, newer, first, NOW).to).toBe("update");
});

it("doesn't ask because a card or a season's end was shown here", () => {
  const common = { rev: 4, base: game(1) };
  const { seasons } = JSON.parse(game(1).save);
  const shown = game(1, {
    seasons: { ...seasons, seen: 1 },
    unlocksSeen: ["seasons"],
    declinedRev: 7,
  });
  expect(decide(shown, online(game(2), 5), common, NOW).to).toBe("take");
});

it("lets a choice about sharing made here stand", () => {
  const base = duelsText({ ...NO_DUELS, isSharing: true, callsign: 3 });
  const off = duelsText({ ...NO_DUELS, isSharing: false, callsign: 3 });
  const theirs = duelsText({
    ...parseDuels(base),
    record: { won: 4, lost: 1 },
  });
  expect(withMyChoices(theirs, base, base)).toBe(theirs);
  const kept = parseDuels(withMyChoices(theirs, off, base));
  expect(kept.isSharing).toBe(false);
  expect(kept.record.won).toBe(4);
});

it("sees a season turning over as no change", () => {
  const later = NOW + 2 * SEASON_RULES.lengthDays * 86_400_000;
  const before = game(1).save;
  const after = JSON.stringify(catchUpSeason(JSON.parse(before), later));
  expect(after).not.toBe(before);
  expect(isSameSave(before, after, later)).toBe(true);
});

it("leaves a newer Hardpoint's game alone", () => {
  const newer = online(game(1, { schema: SAVE_SCHEMA + 1 }), 9);
  expect(decide(game(5), newer, first, NOW).to).toBe("update");
  expect(decide(game(5), newer, { rev: 8, base: game(1) }, NOW).to).toBe(
    "update"
  );
});

describe("an older save in the account (0.60.0: one Scrap wallet)", () => {
  /** The same game as a 0.58 build kept it: C2 and a Workshop bought. */
  const old58 = (wins: number): Kept => {
    const { hasEarlyDecks, ...career } = played.career;
    const { scrap, ...rest } = played;
    expect([hasEarlyDecks, scrap]).toEqual([false, 0]);
    return {
      save: JSON.stringify({
        ...rest,
        schema: 21,
        stats: { ...played.stats, wins },
        career: { ...career, workshop: ["quiet"] },
        trees: {
          ...played.trees,
          quiet: { ...played.trees.quiet, scrap: 5, owned: ["clearance-2"] },
        },
      }),
      duels: "{}",
    };
  };
  const brought = (kept: Kept): Kept => ({
    ...kept,
    save: JSON.stringify(readText(kept.save, NOW)),
  });

  it("is the same game as its migrated copy: nothing to ask, no second refund", () => {
    const here = brought(old58(3));
    expect(JSON.parse(here.save).scrap).toBe(5 + 10 + 3);
    // A device that updated, its account still holding the old text.
    expect(decide(here, online(old58(3), 4), first, NOW).to).not.toBe("ask");
    const common = { rev: 4, base: old58(3) };
    expect(decide(here, online(old58(3), 4), common, NOW).to).not.toBe("ask");
    // Taken back down, the old text gives the same total.
    expect(JSON.parse(brought(old58(3)).save).scrap).toBe(18);
  });

  it("never adds two copies together: both played on, so it asks", () => {
    const spent = JSON.parse(brought(old58(4)).save);
    const here = { save: JSON.stringify({ ...spent, scrap: 1 }), duels: "{}" };
    const common = { rev: 4, base: old58(3) };
    expect(decide(here, online(old58(5), 5), common, NOW).to).toBe("ask");
  });
});
