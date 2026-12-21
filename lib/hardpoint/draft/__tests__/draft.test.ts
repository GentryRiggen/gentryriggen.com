import {
  DECK_RULES,
  costOf,
  isArsenal,
  isInPool,
  isOrder,
} from "../../battle/cards";
import { commanderById } from "../../commander/commanders";
import { FACTION_IDS } from "../../battle/factions";
import { mulberry32 } from "../../battle/rng";
import type { CardId, FactionId } from "../../battle/types";
import { deckProblems } from "../../deck/rules";
import { RANK, sharpnessAt } from "../../ranked/ranks";
import { parseSaveSalvaging, SAVE_SCHEMA, type SaveData } from "../../save";
import { veteranSave } from "../../testing/saves";
import { ARSENAL_IDS } from "../../tree/catalog";
import { withBattle } from "../../retry";
import { draftNeeds, offerFor } from "../offers";
import {
  DRAFT_RANKS,
  draftFoe,
  draftMatch,
  finishDraftMatch,
  retireRun,
  seenResult,
  startRun,
  takeCard,
} from "../run";
import {
  DRAFT,
  type DraftRun,
  NO_DRAFT,
  draftScrap,
  parseDraft,
} from "../state";

/** A whole draft by a picker that takes at random. */
function drafted(faction: FactionId, seed: number): DraftRun {
  const random = mulberry32(seed * 31 + 7);
  const run: DraftRun = { seed, faction, picks: [], wins: 0, losses: 0 };
  while (run.picks.length < DRAFT.picks) {
    const offer = offerFor(run);
    run.picks = [...run.picks, offer[Math.floor(random() * offer.length)]];
  }
  return run;
}

/** A save in the middle of a run with its deck drafted. */
function fighting(patch: Partial<DraftRun> = {}): SaveData {
  const save = veteranSave();
  return {
    ...save,
    scrap: 10,
    draft: { ...NO_DRAFT, run: { ...drafted("brass", 5), ...patch } },
  };
}

/** `save` with its run's next battle in progress. */
function inBattle(save: SaveData): SaveData {
  const run = save.draft.run!;
  const match = draftMatch(run)!;
  return { ...save, match: withBattle(match, match.battle) };
}

describe("the Scrapyard's offers", () => {
  it("offers three different cards of the pool, each with a copy to spare", () => {
    for (const faction of FACTION_IDS) {
      for (let seed = 1; seed <= 60; seed += 1) {
        const random = mulberry32(seed);
        const run: DraftRun = { seed, faction, picks: [], wins: 0, losses: 0 };
        while (run.picks.length < DRAFT.picks) {
          const offer = offerFor(run);
          expect(offer).toHaveLength(DRAFT.offerSize);
          expect(new Set(offer).size).toBe(offer.length);
          for (const id of offer) {
            expect(isInPool(id, faction)).toBe(true);
            expect(run.picks.filter((c) => c === id).length).toBeLessThan(
              DECK_RULES.maxCopies
            );
          }
          run.picks.push(offer[Math.floor(random() * offer.length)]);
        }
        expect(offerFor(run)).toEqual([]);
      }
    }
  });

  it("drafts a legal deck with enough mechs, however you pick", () => {
    for (const faction of FACTION_IDS) {
      for (let seed = 1; seed <= 300; seed += 1) {
        const { picks } = drafted(faction, seed);
        expect(deckProblems(picks, faction, ARSENAL_IDS)).toEqual([]);
        expect(
          picks.filter((id) => !isOrder(id)).length
        ).toBeGreaterThanOrEqual(DRAFT.minMechs);
      }
    }
  });

  it("holds up even for a picker who always takes orders when it can", () => {
    for (const faction of FACTION_IDS) {
      for (let seed = 1; seed <= 50; seed += 1) {
        const run: DraftRun = { seed, faction, picks: [], wins: 0, losses: 0 };
        while (run.picks.length < DRAFT.picks) {
          const offer = offerFor(run);
          run.picks.push(offer.find(isOrder) ?? offer[offer.length - 1]);
        }
        expect(draftNeeds(run.picks).mechs).toBe(0);
        expect(deckProblems(run.picks, faction, ARSENAL_IDS)).toEqual([]);
      }
    }
  });

  it("offers a cheap card until the deck has six, orders-first picker included", () => {
    for (const faction of FACTION_IDS) {
      for (let seed = 1; seed <= 50; seed += 1) {
        const run: DraftRun = { seed, faction, picks: [], wins: 0, losses: 0 };
        while (run.picks.length < DRAFT.picks) {
          const offer = offerFor(run);
          if (draftNeeds(run.picks).cheap > 0) {
            expect(offer.some((id) => costOf(id) <= DRAFT.cheapCost)).toBe(
              true
            );
          }
          // Orders first, then the dearest: the worst for both rules.
          const pick =
            offer.find(isOrder) ??
            [...offer].sort((a, b) => costOf(b) - costOf(a))[0];
          run.picks.push(pick);
        }
        expect(draftNeeds(run.picks)).toEqual({ mechs: 0, cheap: 0 });
      }
    }
  });

  it("is the same three after a reload", () => {
    const run: DraftRun = {
      seed: 99,
      faction: "quiet",
      picks: ["decoy", "stalker"],
      wins: 0,
      losses: 0,
    };
    expect(offerFor({ ...run })).toEqual(
      offerFor(JSON.parse(JSON.stringify(run)))
    );
  });

  it("offers special cards, but rarely", () => {
    let special = 0;
    let offered = 0;
    for (let seed = 1; seed <= 200; seed += 1) {
      const offer = offerFor({ seed, faction: "brass", picks: [] });
      offered += offer.length;
      special += offer.filter(isArsenal).length;
    }
    expect(special).toBeGreaterThan(0);
    // 2 of brass's 14 cards are special: well under 2/14 of what's offered.
    expect(special / offered).toBeLessThan(0.08);
  });
});

describe("a Scrapyard run", () => {
  it("starts with a faction of yours only, and never over a run", () => {
    const save = veteranSave();
    const started = startRun(save, "quiet", 42);
    expect(started.draft.run).toMatchObject({ faction: "quiet", seed: 42 });
    expect(startRun(started, "brass", 1)).toBe(started);
    const locked = {
      ...save,
      career: { ...save.career, unlocked: ["brass" as FactionId] },
    };
    expect(startRun(locked, "quiet", 1)).toBe(locked);
  });

  it("takes only a card it offers", () => {
    const save = startRun(veteranSave(), "rattlers", 3);
    const offer = offerFor(save.draft.run!);
    const notOffered = (
      ["scout", "strider", "lancer", "militia"] as CardId[]
    ).find((id) => !offer.includes(id))!;
    expect(takeCard(save, notOffered, 0)).toBe(save);
    expect(takeCard(save, offer[0], 0).draft.run!.picks).toEqual([offer[0]]);
    // A second tap meant for the first pick takes nothing from the next.
    const once = takeCard(save, offer[0], 0);
    const next = offerFor(once.draft.run!);
    expect(takeCard(once, next[0], 0)).toBe(once);
    expect(takeCard(once, next[0], 1).draft.run!.picks).toHaveLength(2);
  });

  it("has no battle until the deck is drafted", () => {
    expect(
      draftMatch({ seed: 1, faction: "brass", picks: [], wins: 0, losses: 0 })
    ).toBeNull();
  });

  it("brings gentle opponents first and sharp ones last, never one faction twice running", () => {
    const run = fighting().draft.run!;
    const first = draftFoe(run);
    expect(first.rank).toBe(RANK.recruit);
    expect(first.sharpness.isSharp).toBe(false);
    const last = draftFoe({ ...run, wins: DRAFT.wins - 1 });
    expect(last.rank).toBe(RANK.general);
    expect(last.sharpness.isSharp).toBe(true);
    expect(DRAFT_RANKS).toHaveLength(DRAFT.wins);
    for (let seed = 1; seed <= 40; seed += 1) {
      let before: FactionId | null = null;
      for (let wins = 0; wins < DRAFT.wins; wins += 1) {
        for (let losses = 0; losses < DRAFT.losses; losses += 1) {
          const foe = draftFoe({ ...run, seed, wins, losses });
          expect(commanderById(foe.commander).faction).toBe(foe.faction);
        }
      }
      for (let fight = 0; fight < 9; fight += 1) {
        const foe = draftFoe({ ...run, seed, wins: fight, losses: 0 });
        if (fight < DRAFT.wins) expect(foe.faction).not.toBe(before);
        before = foe.faction;
      }
    }
  });

  it("plays the drafted deck against the opponent as sharp as the rank", () => {
    const run = fighting({ wins: 2 }).draft.run!;
    const match = draftMatch(run)!;
    expect(match.mode).toBe("draft");
    expect(match.decks.player).toEqual(run.picks);
    const foe = draftFoe(run);
    expect(match.commander).toBe(foe.commander);
    expect(match.noise).toBe(sharpnessAt(RANK.corporal).noise);
    expect(match.battle.sides.enemy.walkerMax).toBe(
      sharpnessAt(RANK.corporal).walkerHull
    );
    // The same battle until it is fought.
    expect(draftMatch(run)!.battle.seed).toBe(match.battle.seed);
    // Never a turn to go back to.
    expect(withBattle(match, match.battle).turns).toBeUndefined();
  });

  it("counts a battle on the run and nowhere else", () => {
    const save = inBattle(fighting({ wins: 1 }));
    const won = finishDraftMatch(save, true);
    expect(won.match).toBeNull();
    expect(won.draft.run).toMatchObject({ wins: 2, losses: 0 });
    expect(won.scrap).toBe(save.scrap);
    for (const key of [
      "vs",
      "rivals",
      "stats",
      "career",
      "contracts",
      "service",
      "seasons",
      "decks",
    ] as const) {
      expect(won[key]).toEqual(save[key]);
    }
    const lost = finishDraftMatch(save, false);
    expect(lost.draft.run).toMatchObject({ wins: 1, losses: 1 });
  });

  it("ends at the third loss and pays for the wins", () => {
    const save = inBattle(fighting({ wins: 4, losses: 2 }));
    const ended = finishDraftMatch(save, false);
    expect(ended.match).toBeNull();
    expect(ended.draft.run).toBeNull();
    expect(ended.scrap).toBe(save.scrap + 4);
    expect(ended.draft).toMatchObject({ best: 4, runs: 1 });
    expect(ended.draft.last).toMatchObject({
      wins: 4,
      losses: 3,
      scrap: 4,
      isRetired: false,
      isBest: true,
    });
    expect(seenResult(ended).draft.last).toBeNull();
  });

  it("ends at the seventh win with the full-run bonus", () => {
    const save = inBattle(fighting({ wins: 6, losses: 1 }));
    const ended = finishDraftMatch(save, true);
    expect(ended.scrap).toBe(save.scrap + 7 + DRAFT.fullRunBonus);
    expect(draftScrap(7)).toBe(12);
    expect(ended.draft.last).toMatchObject({ wins: 7, losses: 1 });
  });

  it("keeps the best run when a worse one ends", () => {
    const base = inBattle(fighting({ wins: 1, losses: 2 }));
    const save = { ...base, draft: { ...base.draft, best: 5, runs: 3 } };
    const ended = finishDraftMatch(save, false);
    expect(ended.draft).toMatchObject({ best: 5, runs: 4 });
    expect(ended.draft.last?.isBest).toBe(false);
  });

  it("only finishes a draft battle", () => {
    const save = fighting();
    expect(finishDraftMatch(save, true)).toBe(save);
  });

  it("retires a run between battles, paying for its wins", () => {
    const save = fighting({ wins: 3, losses: 1 });
    const retired = retireRun(save);
    expect(retired.draft.run).toBeNull();
    expect(retired.scrap).toBe(save.scrap + 3);
    expect(retired.draft.last).toMatchObject({ wins: 3, isRetired: true });
    const busy = inBattle(save);
    expect(retireRun(busy)).toBe(busy);
  });
});

describe("the Scrapyard in the save", () => {
  it("survives a reload mid-draft and mid-battle", () => {
    const save = inBattle(fighting({ wins: 2, losses: 1 }));
    const back = parseSaveSalvaging(JSON.parse(JSON.stringify(save)))!;
    expect(back.skipped).toBe(0);
    expect(back.save.draft).toEqual(save.draft);
    expect(back.save.match?.mode).toBe("draft");
    expect(back.save.match?.turns).toBeUndefined();
    const half = startRun(veteranSave(), "overwatch", 8);
    const picked = takeCard(half, offerFor(half.draft.run!)[1], 0);
    const again = parseSaveSalvaging(JSON.parse(JSON.stringify(picked)))!;
    expect(again.save.draft).toEqual(picked.draft);
  });

  it("reads none from an older save", () => {
    const save = veteranSave();
    const raw = JSON.parse(JSON.stringify(save));
    delete raw.draft;
    raw.schema = 25;
    const back = parseSaveSalvaging(raw)!;
    expect(back.save.draft).toEqual(NO_DRAFT);
    expect(back.save.schema).toBe(SAVE_SCHEMA);
    expect(back.skipped).toBe(0);
  });

  it("says when a stored run was damaged, and keeps what it can", () => {
    const save = fighting({ wins: 3 });
    const raw = JSON.parse(JSON.stringify(save));
    raw.draft.run.wins = 9;
    const back = parseSaveSalvaging(raw)!;
    expect(back.skipped).toBe(1);
    expect(back.save.draft.run?.wins).toBe(DRAFT.wins - 1);
    expect(back.save.draft.run?.picks).toEqual(save.draft.run!.picks);
    raw.draft.run.faction = "nope";
    expect(parseSaveSalvaging(raw)!.skipped).toBe(1);
    raw.draft = "junk";
    expect(parseSaveSalvaging(raw)!.skipped).toBe(1);
    raw.draft = { run: null, best: 12, runs: 2, last: null };
    expect(parseSaveSalvaging(raw)!.skipped).toBe(1);
    raw.draft = { run: null, best: 3, runs: 2, last: { wins: 1 } };
    expect(parseSaveSalvaging(raw)!.skipped).toBe(1);
    raw.draft = { run: null, best: 3, runs: 2, last: null };
    expect(parseSaveSalvaging(raw)!.skipped).toBe(0);
  });

  it("salvages a damaged run field by field", () => {
    expect(parseDraft("junk")).toEqual(NO_DRAFT);
    const draft = parseDraft({
      run: {
        seed: 3,
        faction: "brass",
        picks: ["brawler", "brawler", "brawler", "scout", "nope", "mortar"],
        wins: 2.5,
        losses: -1,
      },
      best: 4,
      runs: 2,
      last: null,
    });
    expect(draft.run).toEqual({
      seed: 3,
      faction: "brass",
      picks: ["brawler", "brawler", "mortar"],
      wins: 0,
      losses: 0,
    });
    expect(draft.best).toBe(4);
    expect(parseDraft({ run: { faction: "nope", seed: 1 } }).run).toBeNull();
  });
});
