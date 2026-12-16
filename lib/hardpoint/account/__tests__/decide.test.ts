import { SAVE_SCHEMA, emptySave, withFirstFaction } from "../../save";
import { catchUpSeason } from "../../seasons/catchUp";
import { SEASON_RULES } from "../../seasons/seasons";
import type { CloudSave, Kept } from "../cloud";
import { decide, isSameSave } from "../decide";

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
  const common = { rev: 4, base: game(1) };
  expect(decide(fresh, online(game(1), 4), common, NOW)).toEqual({
    to: "put",
    rev: 5,
  });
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
