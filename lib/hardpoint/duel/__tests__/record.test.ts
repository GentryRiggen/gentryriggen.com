import { mulberry32 } from "../../battle/rng";
import { emptySave, withFirstFaction } from "../../save";
import { commanderMove, matchCommander } from "../../match";
import { sharpnessAt } from "../../ranked/ranks";
import type { DuelFoe } from "../deck";
import { HOUSE_PILOTS, houseFoe } from "../house";
import { duelFoeOf, duelMatch, duelNote, finishDuel } from "../match";
import {
  NO_DUELS,
  duelsText,
  parseDuels,
  startSharing,
  startedOver,
  stopSharing,
  stranded,
  withDuel,
  withNews,
} from "../record";
import { TEST_DECK } from "../testing";

const ID = "a".repeat(64);
const FOE: DuelFoe = { ...TEST_DECK, id: ID };
const DAY = 86_400_000;

describe("what the device keeps", () => {
  it("comes back as it was", () => {
    const duels = {
      ...startSharing(NO_DUELS, mulberry32(4)),
      isUp: true,
      pushed: "{}",
      foe: { seed: 7, foe: FOE },
      fought: [ID],
      record: { won: 2, lost: 1 },
    };
    const back = parseDuels(duelsText(duels));
    expect({ ...back, foe: null }).toEqual({ ...duels, foe: null });
    expect(back.foe?.foe.id).toBe(ID);
    expect([...back.foe!.foe.cards].sort()).toEqual([...FOE.cards].sort());
  });

  it.each([
    null,
    "",
    "nonsense",
    "null",
    "[]",
    "12",
    '{"foe":{"seed":1,"id":null,"deck":{"faction":"pirates"}}}',
    '{"record":{"won":-4,"lost":"x"},"paid":7,"fought":[1,"x"],"roll":-1}',
    '{"isSharing":true}',
    '{"isSharing":true,"callsign":99999}',
  ])("reads %s as nothing", (raw) => {
    expect(parseDuels(raw)).toEqual(NO_DUELS);
  });

  it("shares nothing until it is told to", () => {
    expect(NO_DUELS.isSharing).toBe(false);
    expect(stopSharing(NO_DUELS).isSharing).toBe(false);
  });

  it("keeps the callsign and spot across off and on", () => {
    const on = startSharing(NO_DUELS, mulberry32(1));
    const again = startSharing(stopSharing(on), mulberry32(2));
    expect([again.callsign, again.roll]).toEqual([on.callsign, on.roll]);
  });

  it("starts over with only the deck still to take down", () => {
    const up = { isUp: true, deckId: ID, pushedDay: 100 };
    const shared = { ...startSharing(NO_DUELS, mulberry32(1)), ...up };
    expect(startedOver(shared)).toEqual({
      ...NO_DUELS,
      ...up,
      isLeaving: true,
    });
    expect(startedOver(NO_DUELS)).toEqual(NO_DUELS);
  });

  it("knows how long a deck it can't delete any more stays up", () => {
    const on = startSharing(NO_DUELS, mulberry32(1));
    const up = { ...on, isUp: true, deckId: ID, pushed: "{}", pushedDay: 100 };
    expect(stranded(up, 110)).toEqual({ ...on, strandedUntil: 130 });
    // Never known to have gone up: counted from today.
    expect(stranded({ ...up, pushedDay: 0 }, 110).strandedUntil).toBe(140);
    // Starting over doesn't make it go away.
    expect(startedOver(stranded(up, 110))).toEqual({
      ...NO_DUELS,
      strandedUntil: 130,
    });
  });

  it("adds up results, and what is new of them", () => {
    const once = withNews(NO_DUELS, { held: 2, lost: 1 });
    const twice = withNews(
      { ...once, news: NO_DUELS.news },
      { held: 1, lost: 0 }
    );
    expect(twice.defended).toEqual({ held: 3, lost: 1 });
    expect(twice.news).toEqual({ held: 1, lost: 0 });
  });
});

describe("Scrap", () => {
  it("is paid for a win, three times a day, never with the clock back", () => {
    let duels = NO_DUELS;
    const fight = (isWin: boolean, day: number) => {
      const done = withDuel(duels, isWin, day);
      duels = done.duels;
      return done.scrap;
    };
    expect([1, 1, 1, 1].map((d) => fight(true, d))).toEqual([1, 1, 1, 0]);
    expect(fight(false, 2)).toBe(0);
    expect(fight(true, 2)).toBe(1);
    expect(fight(true, 1)).toBe(0);
    expect([2, 2, 2].map((d) => fight(true, d))).toEqual([1, 1, 0]);
  });
});

describe("a duel", () => {
  const save = withFirstFaction(emptySave(), "quiet", mulberry32(1));
  const start = (foe: DuelFoe) => {
    const match = duelMatch(9, "quiet", save.decks[0].cards, "quiet", foe);
    return {
      save: { ...save, match },
      duels: { ...NO_DUELS, foe: { seed: match.battle.seed, foe } },
    };
  };

  it("fights their own deck, as sharply as their rank", () => {
    const { save: s } = start(FOE);
    const sharp = sharpnessAt(FOE.rank);
    expect(s.match.decks.enemy).toEqual(FOE.cards);
    expect(s.match.battle.sides.enemy.walker).toBe(sharp.walkerHull);
    expect(matchCommander(s.match).noise).toBe(sharp.noise);
    expect(matchCommander(s.match).faction).toBe(FOE.faction);
  });

  it("starts and moves for every house pilot at every rank", () => {
    for (const p of HOUSE_PILOTS)
      for (const rank of [0, 5, 9]) {
        const { match } = start(houseFoe(p, rank)).save;
        const battle = { ...match.battle, active: "enemy" as const };
        expect(commanderMove(battle, sharpnessAt(rank))).toBeDefined();
      }
  });

  it("counts nowhere near the ladder or the commanders", () => {
    const { save: s, duels } = start(FOE);
    const done = finishDuel(s, duels, true, 5 * DAY)!;
    expect(done.scrap).toBe(1);
    expect(done.save.match).toBeNull();
    expect(done.save.vs).toEqual(s.vs);
    expect(done.save.rivals).toEqual(s.rivals);
    expect(done.save.career.ladders).toEqual(s.career.ladders);
    expect(done.save.seasons).toEqual(s.seasons);
    expect(done.save.stats.wins).toBe(s.stats.wins + 1);
    expect(done.save.trees.quiet.scrap).toBe(s.trees.quiet.scrap + 1);
    expect(done.duels.foe).toBeNull();
    expect(done.duels.fought).toEqual([ID]);
  });

  it("is only the battle it was started for", () => {
    const { save: s, duels } = start(FOE);
    expect(duelFoeOf(s.match, duels)).toEqual(FOE);
    expect(duelFoeOf(s.match, NO_DUELS)).toBeNull();
    expect(duelFoeOf(null, duels)).toBeNull();
    expect(duelFoeOf({ ...s.match, mode: "ranked" }, duels)).toBeNull();
    expect(finishDuel(s, NO_DUELS, true, 0)).toBeNull();
  });

  it("says whose deck it is", () => {
    expect(duelNote(FOE)).toMatch(/another player/i);
    expect(duelNote({ ...FOE, id: null })).toMatch(/house deck/i);
  });
});
