import {
  type DrillProgress,
  type LessonStage,
  NO_DRILLS,
  SKIPPED_DRILLS,
} from "@/lib/hardpoint/drills/progress";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type {
  BattleState,
  CardId,
  FactionId,
} from "@/lib/hardpoint/battle/types";
import {
  COMMANDER_IDS,
  type CommanderId,
} from "@/lib/hardpoint/commander/commanders";
import { IRON_LINE, RATTLE_RUSH } from "@/lib/hardpoint/deck/presets";
import type { RankedState } from "@/lib/hardpoint/ranked/ranks";
import {
  SAVE_KEY,
  SAVE_SCHEMA,
  emptySave,
  withFirstFaction,
  type SaveData,
} from "@/lib/hardpoint/save";
import { ORIGIN_REV } from "@/lib/hardpoint/walker/origin";
import { UNLOCK_ORDER } from "@/lib/hardpoint/unlocks";
import { EARLY_GAME_REV } from "@/lib/hardpoint/version";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import { PEER_LINES } from "@/lib/hardpoint/commander/peerLines";
import {
  resetHardpointClock,
  setHardpointNow,
} from "@/lib/hardpoint/seasons/clock";
import { DAY_MS, seasonStartMs } from "@/lib/hardpoint/seasons/seasons";
import { HEARTBEAT_MS, LOCK_KEY } from "@/lib/hardpoint/tabLock";
import mapSave from "@/lib/hardpoint/__tests__/fixtures/save-0.11.0-map.json";
import save140 from "@/lib/hardpoint/__tests__/fixtures/save-0.14.0-ranked.json";
import type { DuelFoe } from "@/lib/hardpoint/duel/deck";
import { DUELS_KEY, type Duels } from "@/lib/hardpoint/duel/record";
import { resetDuelStore } from "../duel/duelStore";
import Hardpoint from "../Hardpoint";
import { LOCK_CHECK_MS, resetHardpointSaveStore } from "../useHardpointSave";

let mockUpdateReady = false;
jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: () => ({ isUpdateReady: mockUpdateReady, update: () => {} }),
}));

interface Hooks {
  setUnlocksSeen: () => void;
  showTrophy: (id: CommanderId) => void;
  openHangar: () => void;
  pickFaction: (faction: FactionId) => void;
  startBattle: (
    seed: number,
    commander?: CommanderId,
    slot?: number,
    deck?: CardId[]
  ) => boolean;
  startRanked: (seed?: number) => boolean;
  setRanked: (patch: Partial<RankedState>, faction?: string) => void;
  defeatScene: () => void;
  winBattle: () => void;
  loseBattle: () => void;
  getState: () => BattleState | null;
  openSetup: () => void;
  setScrap: (scrap: number) => void;
  editDeck: (slot?: number) => void;
  getSave: () => SaveData;
  startDrill: (
    index?: number,
    seed?: number,
    isCard?: boolean,
    stage?: LessonStage
  ) => boolean;
  skipDrills: () => void;
  gloatScene: () => void;
  endSeason: () => unknown;
  openRanked: () => void;
  openDuels: () => void;
  startDuel: (seed?: number) => boolean;
  getDuels: () => { foe: DuelFoe | null; duels: Duels };
}

const hooks = () => (window as unknown as { __hardpoint: Hooks }).__hardpoint;

function stored() {
  return JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
}

/** A save that has already shown the How to play guide. */
function seenGuide(extra: Record<string, unknown> = {}) {
  const save = veteranSave();
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({
      ...save,
      settings: { ...save.settings, seenHowTo: true },
      ...extra,
    })
  );
}

beforeEach(() => {
  resetHardpointSaveStore();
  localStorage.clear();
  mockUpdateReady = false;
  // Day 2 of season 1, whatever the real date: no season ends mid-test.
  setHardpointNow(seasonStartMs(1) + DAY_MS);
});

afterAll(() => resetHardpointClock());

/** Another tab's fresh heartbeat. */
function otherTabLock() {
  localStorage.setItem(
    LOCK_KEY,
    JSON.stringify({ id: "other-tab", at: Date.now() })
  );
}

/** Title → Battle → pick `foe` → Fight → past the entrance. */
function fight(foe: CommanderId = "brix") {
  fireEvent.click(screen.getByTestId("hp-battle-open"));
  fireEvent.click(screen.getByTestId(`hp-setup-foe-${foe}`));
  fireEvent.click(screen.getByTestId("hp-fight"));
  fireEvent.click(screen.getByTestId("hp-entrance-go"));
}

describe("Hardpoint battles", () => {
  it("title → pick a deck and a commander → battle, saved as it goes", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-battle-open"));
    expect(screen.getByTestId("hp-fight")).toBeDisabled();
    expect(screen.getByTestId("hp-fight")).toHaveTextContent(
      "Pick an opponent"
    );
    // Every starter deck is ready, each in its faction.
    expect(screen.getByTestId("hp-setup-deck-2")).not.toBeDisabled();
    expect(screen.getByTestId("hp-setup-deck-1")).toHaveAttribute(
      "data-faction",
      "brass"
    );
    fireEvent.click(screen.getByTestId("hp-setup-deck-1"));
    fireEvent.click(screen.getByTestId("hp-setup-foe-harrow"));
    expect(screen.getByTestId("hp-fight")).toHaveTextContent("Fight Harrow");
    fireEvent.click(screen.getByTestId("hp-fight"));
    expect(screen.getByTestId("hp-entrance")).toHaveTextContent("Harrow");
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    const match = stored().match;
    expect(match).toMatchObject({
      commander: "harrow",
      slot: 1,
      mode: "practice",
    });
    expect(match.decks.player).toEqual(IRON_LINE.cards);
    expect(match.battle.sides.player.faction).toBe("brass");
    expect(match.battle.sides.enemy.faction).toBe("overwatch");
    expect(match.battle.sides.player.walker).toBe(16);
    expect(match.battle.sides.enemy.walker).toBe(16);
    expect(stored().selectedDeck).toBe(1);
  });

  it("Practice lists the commanders, then the leaders, each with their faction", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-battle-open"));
    const commanders = screen.getByTestId("hp-setup-commanders");
    const leaders = screen.getByTestId("hp-setup-leaders");
    for (const id of ["vane", "rattle", "wren", "pell"]) {
      expect(leaders).toContainElement(
        screen.getByTestId(`hp-setup-foe-${id}`)
      );
    }
    expect(commanders).toContainElement(
      screen.getByTestId("hp-setup-foe-brix")
    );
    expect(screen.getByTestId("hp-setup-foe-vane")).toHaveAttribute(
      "data-faction",
      "brass"
    );
    expect(screen.getByTestId("hp-setup-trait-vane")).toHaveTextContent(
      "Dug In"
    );
    expect(screen.getByTestId("hp-setup-trait-pell")).toHaveTextContent(
      "Watchtower"
    );
    // A smaller Walker is shown; a full one isn't mentioned.
    expect(screen.getByTestId("hp-setup-hull-brix")).toHaveTextContent(
      "Walker 11 hull"
    );
    expect(screen.queryByTestId("hp-setup-hull-vane")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-setup-foe-wren"));
    expect(screen.getByTestId("hp-fight")).toHaveTextContent("Fight Wren");
    fireEvent.click(screen.getByTestId("hp-fight"));
    expect(stored().match.commander).toBe("wren");
    expect(stored().match.battle.sides.enemy.faction).toBe("quiet");
  });

  it("a win is recorded for you, the commander and the deck; Play again", () => {
    seenGuide();
    render(<Hardpoint />);
    fight("okoro");
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-setup")).toBeInTheDocument();
    expect(screen.getByTestId("hp-fight")).toHaveTextContent("Play again");
    expect(screen.getByTestId("hp-setup-record-okoro")).toHaveTextContent(
      "You: 1–0"
    );
    const save = stored();
    expect(save.match).toBeNull();
    expect(save.stats).toMatchObject({ wins: 1, losses: 0 });
    expect(save.vs.okoro).toEqual({ won: 1, lost: 0 });
    expect(save.decks[0].record).toEqual({ won: 1, lost: 0 });
    fireEvent.click(screen.getByTestId("hp-fight"));
    expect(stored().match.commander).toBe("okoro");
  });

  it("a loss is recorded too", () => {
    seenGuide();
    render(<Hardpoint />);
    fight();
    act(() => hooks().loseBattle());
    const save = stored();
    expect(save.stats).toMatchObject({ wins: 0, losses: 1 });
    expect(save.vs.brix).toEqual({ won: 0, lost: 1 });
    expect(save.decks[0].record).toEqual({ won: 0, lost: 1 });
  });

  it("a battle in progress waits on the title: Continue resumes it, without the entrance", () => {
    seenGuide();
    const first = render(<Hardpoint />);
    fight("rook");
    const state = hooks().getState();
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-title")).toHaveTextContent("Rook");
    fireEvent.click(screen.getByTestId("hp-continue"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-entrance")).toBeNull();
    expect(hooks().getState()).toEqual(state);
  });

  it("giving up asks first, and counts as a loss", () => {
    seenGuide();
    const first = render(<Hardpoint />);
    fight();
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-forfeit"));
    fireEvent.click(screen.getByText("Keep fighting"));
    expect(stored().match).not.toBeNull();
    fireEvent.click(screen.getByTestId("hp-forfeit"));
    fireEvent.click(screen.getByText("Give up"));
    expect(stored().match).toBeNull();
    expect(stored().stats.losses).toBe(1);
    expect(screen.getByTestId("hp-battle-open")).toBeInTheDocument();
  });

  it.each(["ranked", "practice", "draft"] as const)(
    "a battle already won (%s) is collected from the title, not given up",
    (mode) => {
      seenGuide();
      const first = render(<Hardpoint />);
      fight();
      first.unmount();
      // Closed after the last blow, before the result was counted.
      const save = stored();
      const match = save.match!;
      const over = {
        ...save,
        match: {
          ...match,
          mode,
          battle: { ...match.battle, winner: "player" as const },
        },
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(over));
      resetHardpointSaveStore();
      render(<Hardpoint />);
      const button = screen.getByTestId("hp-forfeit");
      expect(button).toHaveTextContent("Collect the win");
      fireEvent.click(button);
      expect(screen.getByRole("alertdialog")).not.toHaveTextContent(/loss/);
      fireEvent.click(screen.getByTestId("hp-confirm"));
      expect(stored().match).toBeNull();
      expect(stored().stats.losses).toBe(0);
      if (mode !== "draft") expect(stored().stats.wins).toBe(1);
    }
  );

  it("a deck that breaks the rules can't be brought", () => {
    seenGuide({
      decks: [
        {
          name: "Short",
          faction: "rattlers",
          cards: RATTLE_RUSH.cards.slice(0, 10),
          record: { won: 0, lost: 0 },
        },
        {
          name: "Good",
          faction: "brass",
          cards: IRON_LINE.cards,
          record: { won: 0, lost: 0 },
        },
        {
          name: "Also short",
          faction: "quiet",
          cards: [],
          record: { won: 0, lost: 0 },
        },
      ],
      selectedDeck: 0,
    });
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-battle-open"));
    expect(screen.getByTestId("hp-setup-deck-0")).toBeDisabled();
    // Nothing is swapped in for it (0.61.0): a line says what is wrong.
    expect(screen.getByTestId("hp-deck-trouble")).toHaveTextContent(
      "Short can't play yet. Add 10 more cards. Or pick another deck."
    );
    expect(stored().selectedDeck).toBe(0);
    fireEvent.click(screen.getByTestId("hp-setup-foe-brix"));
    expect(screen.getByTestId("hp-fight")).toBeDisabled();
    let started = true;
    act(() => {
      started = hooks().startBattle(1, "brix", 0);
    });
    expect(started).toBe(false);
  });
});

/** Title → Play → past the matchup (0.32.0: no screen between them). */
function fightRanked() {
  fireEvent.click(screen.getByTestId("hp-play"));
  fireEvent.click(screen.getByTestId("hp-entrance-go"));
}

describe("Hardpoint ranked", () => {
  it("a new player is a Recruit facing Ratchet; a win earns a star", () => {
    seenGuide();
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-rank-open")).toHaveTextContent("Recruit");
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    expect(screen.getByTestId("hp-rank-name")).toHaveTextContent("Recruit");
    expect(screen.getByTestId("hp-rank-foe")).toHaveTextContent(
      "Corporal Ratchet"
    );
    expect(screen.getByTestId("hp-rank-foe-faction")).toHaveTextContent(
      "Red Rattlers"
    );
    expect(screen.getByTestId("hp-rank-foe")).toHaveTextContent(
      "Walker 11 hull"
    );
    fireEvent.click(screen.getByTestId("hp-rank-fight"));
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    expect(stored().match).toMatchObject({
      commander: "ratchet",
      mode: "ranked",
    });
    act(() => hooks().winBattle());
    // The path (0.25.0): the result above it, the marker a star on.
    expect(screen.getByTestId("hp-path")).toHaveAttribute(
      "data-at",
      "rank-0-star-1"
    );
    expect(screen.getByTestId("hp-path-title")).toHaveTextContent(
      "Star earned"
    );
    expect(screen.getByTestId("hp-path-marker")).toHaveAttribute(
      "data-faction",
      "rattlers"
    );
    expect(stored().career.ladders.rattlers).toMatchObject({
      rank: 0,
      stars: 1,
      streak: 1,
    });
    // Ranked as the Rattlers: no other ladder moved.
    expect(stored().career.ladders.brass.record).toEqual({ won: 0, lost: 0 });
    // Next battle does what Play does: straight to the next matchup.
    fireEvent.click(screen.getByTestId("hp-path-next"));
    expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    // Back leaves it unfought, nothing counted.
    fireEvent.click(screen.getByTestId("hp-entrance-back"));
    expect(stored().match).toBeNull();
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    expect(screen.getByTestId("hp-rank")).toBeInTheDocument();
    expect(screen.getByTestId("hp-stars")).toHaveAttribute("data-filled", "1");
    expect(screen.getByTestId("hp-rank-streak")).toHaveTextContent(
      "Win streak: 1"
    );
  });

  describe("a ranked win on the victory screen (0.59.0)", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      // Beaten before: a first win brings a trophy, and the path.
      seenGuide({
        vs: Object.fromEntries(
          COMMANDER_IDS.map((id) => [id, { won: 1, lost: 0 }])
        ),
      });
      render(<Hardpoint />);
    });
    afterEach(() => jest.useRealTimers());

    function winOnTheBoard() {
      fightRanked();
      act(() => hooks().defeatScene());
      act(() => {
        jest.advanceTimersByTime(3000);
      });
      act(() => {
        jest.advanceTimersByTime(10);
      });
      fireEvent.click(screen.getByTestId("hp-defeat-skip"));
    }

    it("shows the star, the Scrap and who is next, and goes straight on", () => {
      act(() => hooks().setRanked({ rank: 1, stars: 0 }));
      winOnTheBoard();
      const won = screen.getByTestId("hp-ranked-win");
      expect(won).toHaveTextContent("2 more to fill Private.");
      expect(screen.getByTestId("hp-ranked-win-scrap")).toHaveTextContent("+3");
      // The next special card, counting what this win pays (0.61.0).
      expect(screen.getByTestId("hp-next-upgrade")).toHaveTextContent(
        /^Next: .+ · 3 of 60 Scrap$/
      );
      const next = screen
        .getByTestId("hp-ranked-win-next")
        .getAttribute("data-commander");
      fireEvent.click(screen.getByTestId("hp-end-done"));
      // Counted once, and the next fight is the one it named.
      expect(stored().career.ladders.rattlers).toMatchObject({
        stars: 1,
        record: { won: 1, lost: 0 },
      });
      expect(stored().scrap).toBe(3);
      expect(stored().match).toMatchObject({ mode: "ranked", commander: next });
      expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    });

    it("Main menu counts it too", () => {
      act(() => hooks().setRanked({ rank: 1, stars: 0 }));
      winOnTheBoard();
      fireEvent.click(screen.getByTestId("hp-end-menu"));
      expect(screen.getByTestId("hp-title")).toBeInTheDocument();
      expect(stored().career.ladders.rattlers.stars).toBe(1);
      expect(stored().match).toBeNull();
    });

    it("a promotion keeps its own screen", () => {
      act(() => hooks().setRanked({ rank: 1, stars: 3 }));
      winOnTheBoard();
      expect(screen.queryByTestId("hp-ranked-win")).toBeNull();
      expect(screen.getByTestId("hp-end-done")).toHaveTextContent(
        "See your rank"
      );
      fireEvent.click(screen.getByTestId("hp-end-done"));
      expect(screen.getByTestId("hp-path")).toBeInTheDocument();
    });
  });

  it("a promotion to Sergeant, and the bag brings Brass's Odell next", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => hooks().setRanked({ rank: 2, stars: 3 }));
    fightRanked();
    expect(stored().match).toMatchObject({
      commander: "ratchet",
      ladder: "rattlers",
    });
    // As sharp as a Corporal's opponent, with a Walker to match.
    expect(stored().match.noise).toBe(2.2);
    expect(stored().match.battle.sides.enemy.walkerMax).toBe(13);
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-path-headline")).toHaveAttribute(
      "data-kind",
      "promoted"
    );
    expect(screen.getByTestId("hp-path-title")).toHaveTextContent("Promoted");
    expect(screen.getByTestId("hp-path")).toHaveAttribute("data-at", "rank-3");
    fireEvent.click(screen.getByTestId("hp-path-next"));
    fireEvent.click(screen.getByTestId("hp-entrance-back"));
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    expect(screen.getByTestId("hp-rank-foe")).toHaveTextContent(
      "Sergeant-Major Odell"
    );
    expect(screen.getByTestId("hp-rank-foe-faction")).toHaveTextContent(
      "Brass Legion"
    );
  });

  it("a loss on no stars demotes, soberly", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => hooks().setRanked({ rank: 4, stars: 0, streak: 2 }));
    fightRanked();
    act(() => hooks().loseBattle());
    expect(screen.getByTestId("hp-path-headline")).toHaveAttribute(
      "data-kind",
      "demoted"
    );
    expect(screen.getByTestId("hp-path")).toHaveAttribute(
      "data-at",
      "rank-3-star-3"
    );
    // Sergeant holds 4 stars: one short of full.
    expect(stored().career.ladders.rattlers).toMatchObject({
      rank: 3,
      stars: 3,
      streak: 0,
    });
  });

  it("giving up a ranked battle shows what it cost", () => {
    seenGuide();
    const first = render(<Hardpoint />);
    act(() => hooks().setRanked({ rank: 1, stars: 2 }));
    fightRanked();
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-continue")).toHaveTextContent(
      "Ranked vs Corporal Ratchet"
    );
    fireEvent.click(screen.getByTestId("hp-forfeit"));
    fireEvent.click(screen.getByText("Give up"));
    expect(screen.getByTestId("hp-path-title")).toHaveTextContent("Star lost");
    expect(stored().career.ladders.rattlers.stars).toBe(1);
  });

  it("practice leaves the ladder alone", () => {
    seenGuide();
    render(<Hardpoint />);
    fight("kessra");
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-setup")).toBeInTheDocument();
    expect(stored().career.ladders.rattlers).toMatchObject({
      rank: 0,
      stars: 0,
      streak: 0,
    });
    expect(stored().vs.kessra).toEqual({ won: 1, lost: 0 });
  });
});

describe("starting a battle", () => {
  it("never throws away a battle in progress", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => {
      hooks().startBattle(5, "brix");
    });
    const before = stored().match;
    expect(before.commander).toBe("brix");
    // A picker reached while the battle is on (another tab, a stale screen).
    act(() => hooks().openSetup());
    fireEvent.click(screen.getByTestId("hp-setup-foe-harrow"));
    fireEvent.click(screen.getByTestId("hp-fight"));
    expect(stored().match.commander).toBe("brix");
    expect(stored().match.battle.seed).toBe(before.battle.seed);
    // The battle in progress shows instead.
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-entrance")).toBeNull();
  });
});

describe("Hardpoint after runs", () => {
  it("an old save on the run map says runs are retired and keeps its stats", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(mapSave));
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      "Runs are retired: build your own deck now. Your stats are kept."
    );
    expect(screen.queryByTestId("hp-continue")).toBeNull();
    expect(stored().decks).toHaveLength(3);
  });
});

describe("Hardpoint in two tabs", () => {
  afterEach(() => jest.useRealTimers());

  /** The other tab, alive: it renews its lock. */
  function otherTabBeats() {
    act(() => {
      jest.advanceTimersByTime(HEARTBEAT_MS);
      otherTabLock();
      window.dispatchEvent(new StorageEvent("storage", { key: LOCK_KEY }));
    });
  }

  it("shows 'open in another tab' while another tab plays, and Play here takes over", () => {
    jest.useFakeTimers();
    seenGuide({ stats: { wins: 4, losses: 2, runsStarted: 0, runsWon: 0 } });
    otherTabLock();
    render(<Hardpoint />);
    // Nothing is said until the other tab shows it is alive.
    expect(screen.getByTestId("hp-tab-checking")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-battle-open")).toBeNull();
    otherTabBeats();
    expect(screen.getByTestId("hp-tab-locked")).toHaveTextContent(
      "Hardpoint is open in another tab"
    );
    expect(screen.queryByTestId("hp-battle-open")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-play-here"));
    expect(screen.queryByTestId("hp-tab-locked")).toBeNull();
    expect(screen.getByTestId("hp-battle-open")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(LOCK_KEY)!).id).not.toBe(
      "other-tab"
    );
  });

  it("carries on by itself past a lock its own last life left behind", () => {
    jest.useFakeTimers();
    seenGuide();
    // The page was reloaded under you: its last heartbeat is still fresh.
    otherTabLock();
    render(<Hardpoint />);
    expect(screen.queryByTestId("hp-tab-locked")).toBeNull();
    act(() => {
      jest.advanceTimersByTime(LOCK_CHECK_MS);
    });
    expect(screen.queryByTestId("hp-tab-checking")).toBeNull();
    expect(screen.queryByTestId("hp-tab-locked")).toBeNull();
    expect(screen.getByTestId("hp-battle-open")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(LOCK_KEY)!).id).not.toBe(
      "other-tab"
    );
  });

  it("takes over by itself once the other tab is gone", () => {
    jest.useFakeTimers();
    seenGuide();
    otherTabLock();
    render(<Hardpoint />);
    otherTabBeats();
    expect(screen.getByTestId("hp-tab-locked")).toBeInTheDocument();
    // It closes, or the phone drops it: its heartbeat goes stale.
    act(() => {
      jest.advanceTimersByTime(HEARTBEAT_MS * 4);
    });
    expect(screen.queryByTestId("hp-tab-locked")).toBeNull();
    expect(screen.getByTestId("hp-battle-open")).toBeInTheDocument();
  });

  it("locks itself, without writing, when another tab takes over mid-battle", () => {
    seenGuide();
    render(<Hardpoint />);
    fight();
    const before = localStorage.getItem(SAVE_KEY);
    otherTabLock();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: LOCK_KEY }));
    });
    expect(screen.getByTestId("hp-tab-locked")).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(localStorage.getItem(SAVE_KEY)).toBe(before);
  });

  it("a stale tab adopts newer progress instead of writing over it", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-battle-open"));
    // Another tab moved on: more wins, a renamed deck.
    const newer = {
      ...stored(),
      stats: { wins: 9, losses: 2, runsStarted: 0, runsWon: 0 },
    };
    newer.decks[0] = { ...newer.decks[0], name: "Other tab" };
    localStorage.setItem(SAVE_KEY, JSON.stringify(newer));
    // This tab's next write must not clobber it.
    fireEvent.click(screen.getByTestId("hp-setup-deck-1"));
    expect(stored()).toEqual(newer);
    expect(screen.getByTestId("hp-setup-deck-0")).toHaveTextContent(
      "Other tab"
    );
  });
});

describe("Hardpoint save notices", () => {
  it("says calmly on the title when a save had to start fresh", () => {
    localStorage.setItem(
      SAVE_KEY,
      '{"v":1,"schema":6,"stats":{"wins":4,"losses":2},"decks":[{"na'
    );
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      /couldn't be read, so it started fresh. Your decks were reset/
    );
    expect(screen.getByTestId("hp-title-record")).toHaveTextContent(
      "4 wins · 2 losses"
    );
  });

  it("says so when progress can't be written", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    const setItem = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    fireEvent.click(screen.getByTestId("hp-quick"));
    setItem.mockRestore();
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      /can't be saved right now/
    );
    // A later write that works clears it.
    fireEvent.click(screen.getByTestId("hp-quick"));
    expect(screen.queryByTestId("hp-save-notice")).toBeNull();
  });
});

describe("the update pill", () => {
  it("waits while the How to play guide is open", () => {
    mockUpdateReady = true;
    seenGuide();
    render(<Hardpoint />);
    expect(screen.getByTestId("hardpoint-update")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    fireEvent.click(screen.getByTestId("hp-howto-open"));
    expect(screen.getByTestId("hp-howto")).toBeInTheDocument();
    expect(screen.queryByTestId("hardpoint-update")).toBeNull();
  });

  it("waits during a battle", () => {
    mockUpdateReady = true;
    seenGuide();
    render(<Hardpoint />);
    fight();
    expect(screen.queryByTestId("hardpoint-update")).toBeNull();
  });
});

describe("a ladder per faction (0.15.0)", () => {
  it("reaching Sergeant brings your nemesis to recruit you, once", () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...withFirstFaction(emptySave(), "rattlers", () => 0.1),
        settings: { ...emptySave().settings, seenHowTo: true },
        drills: SKIPPED_DRILLS,
      })
    );
    render(<Hardpoint />);
    act(() => hooks().setRanked({ rank: 2, stars: 3 }));
    fightRanked();
    act(() => hooks().winBattle());
    // The path with the result, then (once the marker lands: at once
    // here, with no animations) the scene over it.
    expect(screen.getByTestId("hp-path")).toBeInTheDocument();
    // 3 for the win and 4 for reaching Sergeant, into the Rattlers' Scrap.
    expect(screen.getByTestId("hp-scrap-tally")).toHaveAttribute(
      "data-gained",
      "7"
    );
    expect(screen.getByTestId("hp-scrap-bonus")).toHaveTextContent(
      "+4 for Sergeant"
    );
    expect(screen.getByTestId("hp-recruit")).toHaveAttribute(
      "data-faction",
      "brass"
    );
    expect(screen.getByTestId("hp-recruit-line")).toHaveAttribute(
      "aria-label",
      "You have earned a place at my table."
    );
    fireEvent.click(screen.getByTestId("hp-recruit-join"));
    expect(screen.queryByTestId("hp-recruit")).toBeNull();
    // Then the part you took (your first win over them, 0.43.0).
    fireEvent.click(screen.getByTestId("hp-trophy-done"));
    expect(screen.queryByTestId("hp-trophy-card")).toBeNull();
    // Then its unlock cards, over the path: Factions, then Seasons.
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "factions"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "seasons"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    fireEvent.click(screen.getByTestId("hp-path-next"));
    fireEvent.click(screen.getByTestId("hp-entrance-back"));
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    expect(stored().career).toMatchObject({
      unlocked: ["rattlers", "brass"],
      recruits: [],
    });
    expect(stored().scrap).toBe(7);
    expect(screen.getByTestId("hp-setup-deck-brass")).toBeInTheDocument();
    // Joining switched you to their starter: Ranked plays Brass next.
    expect(stored().selectedDeck).toBe("brass");
    expect(screen.getByTestId("hp-rank-card")).toHaveAttribute(
      "data-faction",
      "brass"
    );
  });

  it("leaves a battle for the main menu and picks it up again", () => {
    seenGuide();
    render(<Hardpoint />);
    fightRanked();
    const { match } = stored();
    fireEvent.click(screen.getByTestId("hp-pause"));
    fireEvent.click(screen.getByTestId("hp-resume"));
    expect(screen.queryByTestId("hp-pause-menu")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-pause"));
    fireEvent.click(screen.getByTestId("hp-main-menu"));
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
    expect(stored().match).toEqual(match);
    fireEvent.click(screen.getByTestId("hp-continue"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-pause-menu")).toBeNull();
    expect(stored().match).toEqual(match);
  });

  it("the Hangar: no way in before you find your Walker, then name it", () => {
    render(<Hardpoint />);
    expect(screen.queryByTestId("hp-hangar-open")).toBeNull();
    act(() => {
      hooks().pickFaction("brass");
    });
    fireEvent.click(screen.getByTestId("hp-hangar-open"));
    expect(screen.getByTestId("hp-hangar-name")).toHaveTextContent(
      "Old Thunder"
    );
    fireEvent.click(screen.getByTestId("hp-rename-open"));
    fireEvent.change(screen.getByTestId("hp-rename-input"), {
      target: { value: " Big  Bertha " },
    });
    fireEvent.click(screen.getByTestId("hp-rename-save"));
    expect(screen.getByTestId("hp-hangar-name")).toHaveTextContent(
      "Big Bertha"
    );
    expect(stored().walkerName).toBe("Big Bertha");
    fireEvent.click(screen.getByTestId("hp-hangar-you"));
    expect(screen.getByTestId("hp-hangar-rank")).toHaveTextContent(
      "In training"
    );
    fireEvent.click(screen.getByTestId("hp-back"));
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
  });

  it("the opening (0.87.0): told once to a save that found its Walker in the field, again from the Hangar", () => {
    jest.useFakeTimers();
    seenGuide({ origin: 0, pilot: "him" });
    const { unmount } = render(<Hardpoint />);
    const story = screen.getByTestId("hp-field");
    expect(story).toHaveAttribute("data-beat-at", "tune");
    act(() => {
      jest.advanceTimersByTime(400);
    });
    fireEvent.keyDown(window, { key: "Escape" });
    expect(story).toHaveAttribute("data-beat-at", "climb");
    act(() => {
      jest.advanceTimersByTime(400);
    });
    fireEvent.click(screen.getByTestId("hp-field-go"));
    act(() => {
      jest.advanceTimersByTime(3800);
    });
    expect(screen.queryByTestId("hp-field")).toBeNull();
    expect(stored().origin).toBe(ORIGIN_REV);
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
    // The next launch: not again.
    unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.queryByTestId("hp-field")).toBeNull();
    // From the Hangar, whenever you like; it ends back there.
    fireEvent.click(screen.getByTestId("hp-hangar-open"));
    fireEvent.click(screen.getByTestId("hp-origin-open"));
    expect(screen.getByTestId("hp-field")).toHaveAttribute(
      "data-beat-at",
      "tune"
    );
    act(() => {
      jest.advanceTimersByTime(400);
    });
    fireEvent.click(screen.getByTestId("hp-field-skip"));
    act(() => {
      jest.advanceTimersByTime(400);
    });
    fireEvent.click(screen.getByTestId("hp-field-go"));
    act(() => {
      jest.advanceTimersByTime(3800);
    });
    jest.useRealTimers();
    expect(screen.queryByTestId("hp-field")).toBeNull();
    expect(screen.getByTestId("hp-hangar")).toBeInTheDocument();
  });

  it("a first win takes their part: its card, then its mark on the kill board", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => {
      hooks().startBattle(1, "brix");
      hooks().winBattle();
    });
    act(() => {
      hooks().setUnlocksSeen();
      hooks().showTrophy("brix");
    });
    const card = screen.getByTestId("hp-trophy-card");
    expect(card).toHaveTextContent("Magnet arm");
    expect(card).toHaveTextContent("kill board");
    expect(screen.queryByText("Wear it")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-trophy-done"));
    expect(screen.queryByTestId("hp-trophy-card")).toBeNull();
    expect(stored()).not.toHaveProperty("trophy");
    act(() => hooks().openHangar());
    expect(screen.getByTestId("hp-kill-board")).toHaveAttribute(
      "data-beaten",
      "1"
    );
    expect(screen.getByTestId("hp-kill-brix")).toHaveTextContent(
      "Brix, Magnet arm"
    );
    expect(screen.getByTestId("hp-kill-rook")).toHaveAttribute(
      "data-beaten",
      "false"
    );
    expect(screen.getByTestId("hp-kill-rook")).toHaveTextContent(
      "Not beaten yet"
    );
  });

  it("giving up a ranked battle from inside it: a loss, no Scrap", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => hooks().setRanked({ stars: 2 }));
    fightRanked();
    fireEvent.click(screen.getByTestId("hp-pause"));
    fireEvent.click(screen.getByTestId("hp-give-up"));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("no Scrap");
    fireEvent.click(screen.getByText("Keep fighting"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(stored().match).not.toBeNull();
    fireEvent.click(screen.getByTestId("hp-pause"));
    fireEvent.click(screen.getByTestId("hp-give-up"));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(stored().match).toBeNull();
    // A Recruit who never reached Private: no Scrap shown (0.24.0).
    expect(screen.getByTestId("hp-path")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-scrap-tally")).toBeNull();
    const faction = stored().career.first as FactionId;
    expect(stored().career.ladders[faction].stars).toBe(1);
    expect(stored().scrap).toBe(0);
  });

  it("a 0.14.0 player is told where their rank went", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save140));
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      "Your rank went to Red Rattlers, the faction you played most. The Quiet is yours too, from Recruit."
    );
  });
});

describe("Scrap and Upgrades (0.17.0, 0.61.0)", () => {
  /**
   * A Rattlers Recruit who has reached Private once (Scrap opens there,
   * 0.24.0) and seen every unlock card.
   */
  function newRattler() {
    const save = withFirstFaction(emptySave(), "rattlers", () => 0.1);
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...save,
        settings: { ...emptySave().settings, seenHowTo: true },
        drills: SKIPPED_DRILLS,
        unlocksSeen: [...UNLOCK_ORDER],
        career: {
          ...save.career,
          ladders: {
            ...save.career.ladders,
            rattlers: { ...save.career.ladders.rattlers, bestRank: 1 },
          },
        },
      })
    );
    render(<Hardpoint />);
  }

  it("a ranked loss pays 1 Scrap and shows it counting up", () => {
    newRattler();
    fightRanked();
    act(() => hooks().loseBattle());
    expect(screen.getByTestId("hp-scrap-tally")).toHaveAttribute(
      "data-total",
      "1"
    );
    expect(stored().scrap).toBe(1);
  });

  it("buys a special card, then a paint to wear, from the rank screen", () => {
    newRattler();
    act(() => hooks().setScrap(42));
    act(() => hooks().openRanked());
    const row = screen.getByTestId("hp-rank-tree");
    expect(row).toHaveTextContent("Next: Wrecker · 42 of 60 Scrap");
    fireEvent.click(row);
    expect(screen.getByTestId("hp-tree")).toHaveAttribute(
      "data-faction",
      "rattlers"
    );
    expect(screen.getByTestId("hp-tree-earn")).toHaveTextContent(
      "Ranked battles pay Scrap: 3 for a win, 1 for a loss."
    );
    const special = screen.getByTestId("hp-special-wrecker");
    expect(special).toHaveAttribute("data-state", "short");
    expect(special).toHaveTextContent("42 of 60 Scrap");
    expect(screen.queryByTestId("hp-buy-wrecker")).toBeNull();
    act(() => hooks().setScrap(107));
    fireEvent.click(screen.getByTestId("hp-buy-wrecker"));
    fireEvent.click(screen.getByTestId("hp-buy-confirm"));
    expect(stored().scrap).toBe(47);
    expect(special).toHaveAttribute("data-state", "owned");
    expect(special).toHaveTextContent("Yours");
    // A Private: there are no decks to go to yet.
    expect(screen.queryByTestId("hp-special-decks-wrecker")).toBeNull();
    // 47 Scrap: the 40 paint can be bought, the 80 one only shows its price.
    expect(screen.queryByTestId("hp-buy-rattlers-paint-candy")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-buy-rattlers-paint-lime"));
    fireEvent.click(screen.getByTestId("hp-buy-confirm"));
    expect(stored().scrap).toBe(7);
    expect(stored().trees.rattlers).toMatchObject({
      owned: ["wrecker", "rattlers-paint-lime"],
      equipped: { paint: "rattlers-paint-lime" },
    });
    fireEvent.click(screen.getByTestId("hp-wear-rattlers-paint-lime"));
    expect(stored().trees.rattlers.equipped.paint).toBeNull();
    // Back goes to the rank screen.
    fireEvent.click(screen.getByTestId("hp-back"));
    expect(screen.getByTestId("hp-rank")).toBeInTheDocument();
  });
});

describe("decks made obvious (0.61.0)", () => {
  it("buys a card in the builder, saves the deck and plays with it", () => {
    seenGuide({ scrap: 65, selectedDeck: 1 });
    render(<Hardpoint />);
    act(() => hooks().editDeck(0));
    fireEvent.click(screen.getByTestId("hp-pool-wrecker"));
    fireEvent.click(screen.getByTestId("hp-buy-confirm"));
    expect(stored().scrap).toBe(5);
    expect(stored().trees.rattlers.owned).toEqual(["wrecker"]);
    fireEvent.click(screen.getByTestId("hp-deck-card-militia"));
    fireEvent.click(screen.getByTestId("hp-pool-wrecker"));
    fireEvent.click(screen.getByTestId("hp-deck-save-use"));
    expect(screen.getByTestId("hp-decks")).toBeInTheDocument();
    expect(screen.getByTestId("hp-deck-slot-0")).toHaveTextContent("In use");
    expect(stored().selectedDeck).toBe(0);
    expect(stored().decks[0].cards).toContain("wrecker");
    // No cap: it goes straight into a Recruit's ranked battle.
    fireEvent.click(screen.getByTestId("hp-back"));
    fireEvent.click(screen.getByTestId("hp-play"));
    expect(stored().match).toMatchObject({ mode: "ranked", slot: 0 });
    expect(stored().match.decks.player).toContain("wrecker");
  });

  it("plain Save keeps the deck you play with", () => {
    seenGuide({ selectedDeck: 1 });
    render(<Hardpoint />);
    act(() => hooks().editDeck(0));
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    expect(stored().selectedDeck).toBe(1);
  });

  it("copies a starter into an empty slot, only once it is saved", () => {
    const decks = veteranSave().decks.map((d, i) =>
      i === 2 ? { ...d, cards: [] } : d
    );
    seenGuide({ decks });
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-decks-open"));
    fireEvent.click(screen.getByTestId("hp-deck-starter-brass"));
    fireEvent.click(screen.getByTestId("hp-starter-copy"));
    expect(screen.getByTestId("hp-deck-name")).toHaveValue("My Iron Line");
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("20/20");
    // Cancel leaves the slot empty.
    fireEvent.click(screen.getByTestId("hp-back"));
    expect(hooks().getSave().decks[2].cards).toEqual([]);
    fireEvent.click(screen.getByTestId("hp-starter-copy"));
    fireEvent.click(screen.getByTestId("hp-deck-save-use"));
    expect(stored().decks[2]).toMatchObject({
      name: "My Iron Line",
      faction: "brass",
      cards: IRON_LINE.cards,
    });
    expect(stored().selectedDeck).toBe(2);
    // Every slot is taken now: it says so instead.
    fireEvent.click(screen.getByTestId("hp-deck-starter-brass"));
    expect(screen.queryByTestId("hp-starter-copy")).toBeNull();
  });

  it("Upgrades and Decks are one tap apart, and Back still leads out", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-decks-open"));
    fireEvent.click(screen.getByTestId("hp-decks-upgrades"));
    expect(screen.getByTestId("hp-tree")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-back"));
    fireEvent.click(screen.getByTestId("hp-back"));
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
  });

  it("Play never swaps an unfinished deck: it says why, and you pick", () => {
    const decks = veteranSave().decks.map((d, i) =>
      i === 0 ? { ...d, name: "Mine", cards: d.cards.slice(0, 18) } : d
    );
    seenGuide({ decks, selectedDeck: 0 });
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    expect(screen.getByTestId("hp-rank")).toBeInTheDocument();
    expect(stored().match ?? null).toBeNull();
    expect(stored().selectedDeck).toBe(0);
    expect(screen.getByTestId("hp-deck-trouble")).toHaveTextContent(
      "Mine can't play yet. Add 2 more cards. Or pick another deck."
    );
    expect(screen.getByTestId("hp-rank-fight")).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-setup-deck-1"));
    expect(screen.queryByTestId("hp-deck-trouble")).toBeNull();
    expect(screen.getByTestId("hp-rank-deck")).toHaveTextContent(
      `You bring ${decks[1].name}`
    );
    fireEvent.click(screen.getByTestId("hp-rank-fight"));
    expect(stored().match.slot).toBe(1);
  });

  it("pays an older save back once, with one notice", () => {
    const base = veteranSave();
    seenGuide({
      schema: 21,
      scrap: undefined,
      career: { ...base.career, workshop: ["rattlers"] },
      trees: {
        ...base.trees,
        rattlers: {
          ...base.trees.rattlers,
          scrap: 9,
          owned: ["clearance-2", "clearance-3"],
        },
      },
    });
    const first = render(<Hardpoint />);
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      "Clearance and the Workshop are gone. You got 33 Scrap back."
    );
    expect(stored()).toMatchObject({ schema: SAVE_SCHEMA, scrap: 42 });
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.queryByTestId("hp-save-notice")).toBeNull();
    expect(stored().scrap).toBe(42);
  });
});

/** A new player of `faction` who has seen the guide, training to do. */
function trainee(
  faction: FactionId = "brass",
  drills: Partial<DrillProgress> = {}
) {
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({
      ...withFirstFaction(emptySave(), faction, () => 0.1),
      settings: { ...emptySave().settings, seenHowTo: true },
      drills: { ...NO_DRILLS, ...drills },
    })
  );
}

describe("training by salvage (0.49.0)", () => {
  it("the title says where you are in training, and opens it", () => {
    trainee("brass", { cleared: 2 });
    render(<Hardpoint />);
    const row = screen.getByTestId("hp-title-training");
    expect(row).toHaveTextContent("Lesson 3 of 4: The Bluff");
    expect(screen.getByTestId("hp-play")).toHaveAccessibleName(
      "Continue training"
    );
    fireEvent.click(row);
    expect(screen.getByTestId("hp-drills")).toBeInTheDocument();
  });

  it("the battle and its pause menu say it is training", () => {
    trainee("brass");
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    expect(screen.getByTestId("hp-drill-title")).toHaveTextContent("Training");
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    expect(screen.getByTestId("hp-battle-training")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-pause"));
    expect(screen.getByTestId("hp-pause-training")).toHaveTextContent(
      "Lesson 1: The Rush"
    );
  });

  it("Play goes straight into the next lesson, its title card first", () => {
    trainee("brass", { cleared: 2 });
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    expect(screen.getByTestId("hp-drill-title")).toHaveTextContent(
      "Lesson 3: The Bluff"
    );
    expect(stored().match).toMatchObject({
      mode: "drill",
      drill: 2,
      stage: "problem",
    });
    fireEvent.click(screen.getByTestId("hp-entrance-back"));
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
    expect(stored().match).toBeNull();
  });

  it("a whole lesson: lose, salvage, rematch, lose, pick again, win, twist", () => {
    trainee("brass");
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    act(() => hooks().loseBattle());
    // Three cards out of the wreckage, and none is pointed at.
    const offered = () =>
      screen
        .getAllByRole("radio")
        .map((el) => el.getAttribute("data-testid")?.slice(11));
    const cards = offered();
    expect(cards).toHaveLength(3);
    expect(screen.getByTestId("hp-salvage-take")).toBeDisabled();
    const [wrong, right] = cards;
    fireEvent.click(screen.getByTestId(`hp-salvage-${wrong}`));
    fireEvent.click(screen.getByTestId("hp-salvage-take"));
    // Straight into the rematch, two of it in the deck, one in hand.
    expect(screen.getByTestId("hp-drill-title")).toHaveTextContent(
      "The Rush: rematch"
    );
    expect(stored().match).toMatchObject({ drill: 0, stage: "rematch" });
    const deck: string[] = stored().match.decks.player;
    expect(deck.filter((id) => id === wrong).length).toBeGreaterThanOrEqual(2);
    expect(
      stored().match.battle.sides.player.hand.map(
        (c: { unit: string }) => c.unit
      )
    ).toContain(wrong);
    act(() => hooks().loseBattle());
    // Lose, and the wreckage is the same: pick again.
    expect(offered()).toEqual(cards);
    expect(screen.getByTestId(`hp-salvage-${wrong}`)).toHaveTextContent(
      "In your deck now"
    );
    fireEvent.click(screen.getByTestId(`hp-salvage-${right}`));
    fireEvent.click(screen.getByTestId("hp-salvage-take"));
    expect(stored().drills.salvage).toEqual([[wrong, right]]);
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-path-title")).toHaveTextContent(
      "Rematch won"
    );
    expect(screen.getByTestId("hp-path")).toHaveAttribute(
      "data-at",
      "drill-0-twist"
    );
    fireEvent.click(screen.getByTestId("hp-path-next"));
    expect(screen.getByTestId("hp-drill-title")).toHaveTextContent(
      "The Rush: new plan"
    );
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-path-title")).toHaveTextContent(
      "Lesson done"
    );
    expect(stored().drills).toMatchObject({ cleared: 1, stage: "problem" });
    // It counts nowhere else.
    expect(stored().stats).toMatchObject({ wins: 0, losses: 0 });
    expect(stored().career.ladders.brass.record).toEqual({ won: 0, lost: 0 });
  });

  it("winning the first fight skips the rematch, not the salvage", () => {
    trainee("quiet");
    render(<Hardpoint />);
    act(() => hooks().startDrill(0, 1, false));
    act(() => hooks().winBattle());
    fireEvent.click(screen.getAllByRole("radio")[0]);
    fireEvent.click(screen.getByTestId("hp-salvage-take"));
    expect(screen.getByTestId("hp-drill-title")).toHaveTextContent(
      "The Rush: new plan"
    );
  });

  it("the wreckage waits: Main menu, a reload, and Play opens it again", () => {
    trainee("overwatch", { stage: "rematch", isPicking: true });
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    fireEvent.click(screen.getByTestId("hp-salvage-back"));
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-play"));
    expect(screen.getByTestId("hp-salvage")).toBeInTheDocument();
  });

  it("losing the last fight holds the marker and wears their Walker down", () => {
    trainee("brass", { stage: "twist", salvage: [["mortar"]], losses: 1 });
    render(<Hardpoint />);
    act(() => hooks().startDrill(undefined, 1, false));
    const hull = stored().match.battle.sides.enemy.walker;
    act(() => hooks().loseBattle());
    expect(screen.getByTestId("hp-path")).toHaveAttribute(
      "data-at",
      "drill-0-twist"
    );
    expect(screen.getByTestId("hp-path-marker")).toHaveClass("hp-shake");
    expect(screen.getByTestId("hp-worn-hull")).toHaveTextContent(
      `repaired: ${hull - 2} hull`
    );
    fireEvent.click(screen.getByTestId("hp-path-next"));
    expect(stored().match.battle.sides.enemy.walker).toBe(hull - 2);
  });

  /** Plays the end of a lost battle out, up to its card. */
  function loseOnTheBoard() {
    act(() => hooks().gloatScene());
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    // Then the Walker falls; there is nothing to draw on here, so at once.
    expect(screen.getByTestId("hp-fall")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(10);
    });
  }

  it("a lost first fight leads to the wreckage, a lost last one offers Again", () => {
    jest.useFakeTimers();
    trainee("brass");
    render(<Hardpoint />);
    act(() => hooks().startDrill(0, 1, false));
    loseOnTheBoard();
    expect(screen.getByTestId("hp-end-done")).toHaveTextContent(
      "Search the wreckage"
    );
    expect(screen.queryByTestId("hp-end-again")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-end-done"));
    expect(screen.getByTestId("hp-salvage")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("radio")[0]);
    fireEvent.click(screen.getByTestId("hp-salvage-take"));
    act(() => hooks().winBattle());
    act(() => hooks().startDrill(undefined, 1, false));
    loseOnTheBoard();
    fireEvent.click(screen.getByTestId("hp-end-again"));
    expect(stored().match).toMatchObject({ drill: 0, stage: "twist" });
    expect(stored().match.battle.winner).toBeNull();
    expect(stored().drills).toMatchObject({ cleared: 0, losses: 1 });
    jest.useRealTimers();
  });

  it("the gear opens Training, where it can be skipped", () => {
    trainee("rattlers", { cleared: 1, salvage: [["strider"]] });
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    fireEvent.click(screen.getByTestId("hp-training-open"));
    expect(screen.getByTestId("hp-drill-0")).toHaveAttribute(
      "data-state",
      "won"
    );
    expect(screen.getByTestId("hp-drills-deck")).toHaveTextContent("Strider");
    fireEvent.click(screen.getByTestId("hp-drills-skip"));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(screen.getByTestId("hp-rank-open")).toHaveTextContent("Recruit");
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    expect(screen.queryByTestId("hp-training-open")).toBeNull();
  });

  it("Graduation won shows the scene, then the ladder", () => {
    trainee("quiet", { cleared: 4 });
    render(<Hardpoint />);
    act(() => hooks().startDrill(4, 1, false));
    // Your nemesis: the Rattlers counter the Quiet.
    expect(stored().match.commander).toBe("brix");
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-graduated")).toBeInTheDocument();
    expect(stored().drills).toMatchObject({ cleared: 5, skipped: false });
    fireEvent.click(screen.getByTestId("hp-graduated-done"));
    // The path, onto the ladder: Graduation behind, Recruit under you.
    expect(screen.getByTestId("hp-path")).toHaveAttribute(
      "data-stretch",
      "ranked"
    );
    expect(screen.getByTestId("hp-path")).toHaveAttribute("data-at", "rank-0");
    expect(screen.getByTestId("hp-path-landmark-scrap")).toHaveAttribute(
      "data-state",
      "ahead"
    );
    // Your Walker stands (0.29.0), then what opened.
    expect(screen.queryByTestId("hp-unlock-card")).toBeNull();
    expect(screen.getByTestId("hp-rebuilt")).toHaveAttribute(
      "data-stage",
      "standing"
    );
    fireEvent.click(screen.getByTestId("hp-rebuilt-done"));
    expect(screen.queryByTestId("hp-rebuilt")).toBeNull();
    // Ranks opened: its card shows over the path, not later on the title.
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "rank"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    expect(stored().unlocksSeen).toEqual(["rank"]);
    // Next battle: straight into ranked, entrance first.
    fireEvent.click(screen.getByTestId("hp-path-next"));
    expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    expect(stored().match).toMatchObject({ mode: "ranked" });
  });

  it("skipping training shows your rank on Play", () => {
    trainee("overwatch");
    render(<Hardpoint />);
    act(() => hooks().skipDrills());
    expect(screen.getByTestId("hp-rank-open")).toHaveTextContent("Recruit");
    expect(stored().drills.skipped).toBe(true);
  });
});

describe("save notices (0.16.0)", () => {
  it("a migration notice shows once: the migrated save is written", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save140));
    const { unmount } = render(<Hardpoint />);
    expect(screen.getByTestId("hp-save-notice")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-save-notice-dismiss"));
    expect(screen.queryByTestId("hp-save-notice")).toBeNull();
    unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.queryByTestId("hp-save-notice")).toBeNull();
  });
});

describe("seasons and prestige (0.21.0)", () => {
  /** A Rattlers player at `rank`, with `marks` Rattlers marks. */
  function rattler(rank: number, marks = 0, scrap = 0) {
    const save = veteranSave();
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...save,
        selectedDeck: "rattlers",
        settings: { ...save.settings, seenHowTo: true },
        // You have met before: no story line on the way in (0.45.0).
        vs: { ...save.vs, rattle: { won: 1, lost: 0 } },
        career: {
          ...save.career,
          ladders: {
            ...save.career.ladders,
            rattlers: { ...save.career.ladders.rattlers, rank, bestRank: rank },
          },
        },
        seasons: {
          ...save.seasons,
          peaks: { ...save.seasons.peaks, rattlers: rank },
          marks: { ...save.seasons.marks, rattlers: marks },
        },
        scrap,
      })
    );
    render(<Hardpoint />);
  }

  it("shows the season and its days on the title and the rank screen", () => {
    rattler(3);
    expect(screen.getByTestId("hp-title-season")).toHaveTextContent(
      "Season 1 · 41 days left"
    );
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    expect(screen.getByTestId("hp-rank-season")).toHaveTextContent("Season 1");
    fireEvent.click(screen.getByTestId("hp-rank-season"));
    expect(screen.getByTestId("hp-hall-empty")).toBeInTheDocument();
    expect(screen.getByTestId("hp-hall-now-rattlers")).toHaveAttribute(
      "data-peak",
      "3"
    );
    fireEvent.click(screen.getByTestId("hp-hall-back"));
    expect(screen.queryByTestId("hp-hall")).toBeNull();
  });

  it("ends the season at Warlord: a mark, the drop, a scene shown once", () => {
    rattler(9);
    act(() => {
      hooks().endSeason();
    });
    const scene = screen.getByTestId("hp-season-end");
    expect(scene).toHaveAttribute("data-season", "1");
    expect(screen.getByTestId("hp-season-end-rattlers")).toHaveAttribute(
      "data-next",
      "6"
    );
    expect(screen.getByTestId("hp-season-end-mark-rattlers")).toHaveTextContent(
      "Mark I earned"
    );
    expect(stored().career.ladders.rattlers.rank).toBe(6);
    expect(stored().seasons).toMatchObject({
      current: 2,
      seen: 0,
      marks: { rattlers: 1 },
    });
    fireEvent.click(screen.getByTestId("hp-season-end-close"));
    expect(screen.queryByTestId("hp-season-end")).toBeNull();
    expect(stored().seasons.seen).toBe(1);
    // The mark rides on the faction badge and in the Hall.
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    expect(screen.getByTestId("hp-rank-card")).toContainElement(
      screen.getByTestId("hp-prestige-mark")
    );
    fireEvent.click(screen.getByTestId("hp-rank-season"));
    expect(screen.getByTestId("hp-hall-1-rattlers")).toHaveAttribute(
      "data-peak",
      "9"
    );
  });

  it("a leader greets a marked commander as a peer, and the Walker wears it", () => {
    // Major: leaders come in person. The bag puts the Rattlers first.
    rattler(6, 2);
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    fireEvent.click(screen.getByTestId("hp-rank-fight"));
    const line = screen
      .getByTestId("hp-entrance-line")
      .getAttribute("aria-label");
    expect(PEER_LINES.rattle).toContain(line);
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    // A tab on the bar's edge, beside its button.
    expect(
      screen.getByTestId("hp-walker-player").parentElement
    ).toContainElement(screen.getByTestId("hp-prestige-mark"));
    expect(screen.getByTestId("hp-prestige-mark")).toHaveAttribute(
      "data-marks",
      "2"
    );
  });

  it("buys a prestige Colour with a mark and Scrap, and wears it", () => {
    rattler(6, 1, 250);
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    fireEvent.click(screen.getByTestId("hp-rank-tree"));
    // Mark II's paint stays locked.
    expect(
      screen.queryByTestId("hp-prestige-buy-rattlers-prestige-trophy")
    ).toBeNull();
    fireEvent.click(
      screen.getByTestId("hp-prestige-buy-rattlers-prestige-flake")
    );
    fireEvent.click(screen.getByTestId("hp-buy-confirm"));
    expect(stored().scrap).toBe(50);
    expect(stored().prestige.rattlers).toEqual({
      owned: ["rattlers-prestige-flake"],
      worn: { trim: "rattlers-prestige-flake", paint: null },
    });
    expect(
      screen.getByTestId("hp-prestige-rattlers-prestige-flake")
    ).toHaveAttribute("data-worn", "true");
  });
});

describe("a simpler start (0.24.0)", () => {
  /** A Brass player past training at `bestRank`, with these cards seen. */
  function climber(bestRank: number, seen: readonly string[] = UNLOCK_ORDER) {
    const save = withFirstFaction(emptySave(), "brass", () => 0.1);
    const stored: SaveData = {
      ...save,
      settings: { ...save.settings, seenHowTo: true },
      drills: { ...NO_DRILLS, cleared: 5 },
      stats: { ...save.stats, wins: 4 },
      unlocksSeen: seen.filter((id): id is SaveData["unlocksSeen"][number] =>
        (UNLOCK_ORDER as readonly string[]).includes(id)
      ),
      career: {
        ...save.career,
        ladders: {
          ...save.career.ladders,
          brass: { ...save.career.ladders.brass, rank: bestRank, bestRank },
        },
      },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(stored));
  }

  /** Reloads the page: the store reads storage again. */
  function reload(view: { unmount: () => void }) {
    view.unmount();
    resetHardpointSaveStore();
    return render(<Hardpoint />);
  }

  it("a brand-new player sees only Play and the gear", () => {
    render(<Hardpoint />);
    expect(screen.queryByTestId("hp-faction-pick")).toBeNull();
    // It says it is training from the first screen (0.52.0).
    expect(screen.getByTestId("hp-play")).toHaveAccessibleName(
      "Start training"
    );
    expect(screen.getByTestId("hp-title-training")).toHaveTextContent(
      "Training"
    );
    expect(screen.getByTestId("hp-settings-open")).toBeInTheDocument();
    for (const id of [
      "hp-decks-open",
      "hp-battle-open",
      "hp-tree-open",
      "hp-title-season",
      "hp-howto-open",
      "hp-quick",
      "hp-unlock-card",
      "hp-fresh-start",
    ]) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    expect(screen.getByTestId("hp-title")).toHaveTextContent(
      "Mech lane battles."
    );
  });

  it("Play on a fresh save finds your Walker, asks who you fight for, then lesson 1", () => {
    jest.useFakeTimers();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    // Who climbs in (0.63.0): one tap, and on to the field.
    fireEvent.click(screen.getByTestId("hp-pilot-pick-her"));
    expect(stored().pilot).toBe("her");
    // The opening (0.87.0; the late show, 0.88.0): it waits for Tune in,
    // then is told in beats, a tap a line. Skip goes to her, waiting;
    // Climb in lights her eye.
    const story = screen.getByTestId("hp-field");
    expect(story).toHaveAttribute("data-film", "painted");
    expect(story).toHaveAttribute("data-beat-at", "tune");
    expect(screen.getByTestId("hp-field-go")).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-film-tune"));
    expect(story).toHaveAttribute("data-beat-at", "step");
    act(() => {
      jest.advanceTimersByTime(400);
    });
    fireEvent.click(story);
    fireEvent.click(story);
    expect(story).toHaveAttribute("data-beat-at", "fog");
    fireEvent.click(screen.getByTestId("hp-field-skip"));
    expect(story).toHaveAttribute("data-beat-at", "climb");
    // Underground his signal is gone: no words on her.
    expect(screen.queryByTestId("hp-field-line")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-field-go"));
    expect(story).toHaveAttribute("data-lit", "true");
    act(() => {
      jest.advanceTimersByTime(3800);
    });
    jest.useRealTimers();
    expect(screen.queryByTestId("hp-field")).toBeNull();
    // Told: it isn't told again.
    expect(stored().origin).toBe(ORIGIN_REV);
    // Your first decision (0.44.0): nothing is picked for you.
    expect(screen.getByTestId("hp-pick-confirm")).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-pick-quiet"));
    fireEvent.click(screen.getByTestId("hp-pick-confirm"));
    expect(screen.queryByTestId("hp-faction-pick")).toBeNull();
    expect(screen.getByTestId("hp-drill-title")).toHaveTextContent("Lesson 1");
    expect(stored().match).toMatchObject({ mode: "drill", drill: 0 });
    expect(stored().match.battle.sides.player.faction).toBe("quiet");
    expect(stored().career).toMatchObject({
      first: "quiet",
      unlocked: ["quiet"],
    });
    expect(stored().startedRev).toBe(EARLY_GAME_REV);
    // How to play never opens by itself (0.24.1).
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    expect(screen.queryByTestId("hp-howto")).toBeNull();
  });

  it("Play starts the next ranked battle", () => {
    climber(1);
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-rank-open")).toHaveTextContent("Private");
    // One faction: no faction name by your rank.
    expect(screen.getByTestId("hp-rank-open")).not.toHaveTextContent("Brass");
    fireEvent.click(screen.getByTestId("hp-play"));
    expect(screen.queryByTestId("hp-rank")).toBeNull();
    expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    expect(stored().match).toMatchObject({
      mode: "ranked",
      ladder: "brass",
      slot: "brass",
    });
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
  });

  it("your rank opens the rank screen, where a deck is chosen", () => {
    climber(2);
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-rank-open"));
    expect(screen.getByTestId("hp-rank")).toBeInTheDocument();
    expect(screen.getByTestId("hp-setup-deck-brass")).toBeInTheDocument();
    expect(stored().match).toBeNull();
  });

  it("a Recruit's rank screen shows no tree, no deck choice and no season", () => {
    climber(0);
    render(<Hardpoint />);
    act(() => hooks().openRanked());
    expect(screen.getByTestId("hp-rank")).toBeInTheDocument();
    for (const id of [
      "hp-rank-tree",
      "hp-rank-season",
      "hp-setup-edit-decks",
      "hp-setup-deck-brass",
    ]) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    expect(screen.getByTestId("hp-rank-fight")).not.toBeDisabled();
  });

  it("a Recruit's ranked result has no Scrap count-up", () => {
    climber(0);
    render(<Hardpoint />);
    fightRanked();
    act(() => hooks().loseBattle());
    expect(screen.getByTestId("hp-path")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-scrap-tally")).toBeNull();
    // It still pays, for when Upgrades opens.
    expect(stored().scrap).toBe(1);
  });

  it("a Corporal has Upgrades, Practice and Decks, and no season yet", () => {
    climber(2);
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-tree-open")).toBeInTheDocument();
    expect(screen.getByTestId("hp-battle-open")).toBeInTheDocument();
    expect(screen.getByTestId("hp-decks-open")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-title-season")).toBeNull();
    expect(screen.queryByTestId("hp-unlock-card")).toBeNull();
    expect(screen.getByTestId("hp-title")).toHaveTextContent(
      "Build your deck. Climb the ranks."
    );
    fireEvent.click(screen.getByTestId("hp-tree-open"));
    expect(screen.getByTestId("hp-tree")).toHaveAttribute(
      "data-faction",
      "brass"
    );
    fireEvent.click(screen.getByTestId("hp-back"));
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
  });

  it("has Contracts on the title: what is open, a swap, and back", () => {
    climber(2);
    render(<Hardpoint />);
    const row = screen.getByTestId("hp-contracts-open");
    // Dealt on load: the weekly and three dailies.
    expect(row).toHaveAttribute("data-held", "4");
    fireEvent.click(row);
    expect(screen.getByTestId("hp-contracts")).toBeInTheDocument();
    const first = screen
      .getAllByRole("listitem")
      .find((row) => row.dataset.kind === "daily")!;
    fireEvent.click(within(first).getByRole("button", { name: /^Swap/ }));
    expect(stored().contracts.daily).toHaveLength(3);
    expect(first).not.toBeInTheDocument();
    // One swap a day.
    expect(screen.queryByText("Swap")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-contracts-back"));
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
  });

  it("shows each earned unlock's card once, in order", () => {
    climber(2, ["rank"]);
    const view = render(<Hardpoint />);
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "scrap"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    // Contracts open with the Scrap (0.80.0).
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "contracts"
    );
    expect(screen.getByTestId("hp-unlock-card")).toHaveTextContent(
      "Unlocked: Contracts"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    // The Scrapyard opens with the Scrap too (0.90.0).
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "scrapyard"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "decks"
    );
    expect(screen.getByTestId("hp-unlock-card")).toHaveTextContent(
      "Unlocked: Decks"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    expect(screen.getByTestId("hp-unlock-card")).toHaveAttribute(
      "data-unlock",
      "puzzles"
    );
    fireEvent.click(screen.getByTestId("hp-unlock-done"));
    expect(screen.queryByTestId("hp-unlock-card")).toBeNull();
    expect(stored().unlocksSeen).toEqual([
      "rank",
      "scrap",
      "contracts",
      "scrapyard",
      "decks",
      "puzzles",
    ]);
    reload(view);
    expect(screen.queryByTestId("hp-unlock-card")).toBeNull();
  });

  it("offers a save from before 0.24 a fresh start once; Keep sticks", () => {
    climber(2);
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...stored(), startedRev: 0 })
    );
    const view = render(<Hardpoint />);
    expect(screen.getByTestId("hp-fresh-start")).toHaveTextContent(
      "The start of Hardpoint changed. Start over to play it from the beginning?"
    );
    fireEvent.click(screen.getByTestId("hp-fresh-keep"));
    expect(screen.queryByTestId("hp-fresh-start")).toBeNull();
    expect(stored().declinedRev).toBe(EARLY_GAME_REV);
    expect(stored().stats.wins).toBe(4);
    reload(view);
    expect(screen.queryByTestId("hp-fresh-start")).toBeNull();
  });

  it("the fresh-start card's Start over asks first, then starts fresh", () => {
    climber(2);
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...stored(), startedRev: 0 })
    );
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-fresh-start-over"));
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "Your ranks, decks, Scrap and stats are wiped. This can't be undone."
    );
    fireEvent.click(screen.getByText("Keep playing"));
    expect(stored().stats.wins).toBe(4);
    expect(screen.getByTestId("hp-fresh-start")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-fresh-start-over"));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(screen.queryByTestId("hp-fresh-start")).toBeNull();
    expect(stored()).toEqual(emptySave());
  });

  it("Start over in the gear wipes the save, a battle in progress too", () => {
    seenGuide();
    const first = render(<Hardpoint />);
    fight();
    const second = reload(first);
    expect(screen.getByTestId("hp-continue")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    fireEvent.click(screen.getByTestId("hp-start-over"));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Start over?");
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(screen.queryByTestId("hp-settings")).toBeNull();
    expect(screen.queryByTestId("hp-continue")).toBeNull();
    expect(screen.getByTestId("hp-play")).toHaveAccessibleName(
      "Start training"
    );
    expect(stored()).toEqual(emptySave());
    // The old battle never comes back.
    reload(second);
    expect(screen.queryByTestId("hp-continue")).toBeNull();
    expect(stored().match).toBeNull();
  });

  it("Start over never writes over another tab's newer save", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    fireEvent.click(screen.getByTestId("hp-start-over"));
    const newer = {
      ...stored(),
      stats: { wins: 9, losses: 2, runsStarted: 0, runsWon: 0 },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(newer));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(stored()).toEqual(newer);
  });

  it("a save from before 0.24 mid-battle still continues, with no card over it", () => {
    seenGuide();
    const first = render(<Hardpoint />);
    fight("rook");
    const old = stored();
    delete old.startedRev;
    delete old.declinedRev;
    delete old.unlocksSeen;
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...old, schema: 13, stats: { ...old.stats, wins: 3 } })
    );
    reload(first);
    expect(screen.queryByTestId("hp-fresh-start")).toBeNull();
    expect(screen.queryByTestId("hp-unlock-card")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-continue"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(stored().match.commander).toBe("rook");
  });

  it("ending a battle when there is none stays on the title", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-title")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-setup")).toBeNull();
  });

  it("a newer build's save offers no Start over and no fresh start", () => {
    climber(2);
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...stored(), schema: 99, startedRev: 0 })
    );
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      "newer Hardpoint"
    );
    expect(screen.queryByTestId("hp-fresh-start")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    expect(screen.getByTestId("hp-settings")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-start-over")).toBeNull();
  });

  it("a season ending before Sergeant turns over quietly", () => {
    climber(2);
    render(<Hardpoint />);
    act(() => {
      hooks().endSeason();
    });
    expect(screen.queryByTestId("hp-season-end")).toBeNull();
    expect(stored().seasons).toMatchObject({ current: 2, seen: 1 });
    // The ladder dropped; nothing that was open closed.
    expect(stored().career.ladders.brass.rank).toBe(0);
    expect(screen.getByTestId("hp-decks-open")).toBeInTheDocument();
    expect(screen.getByTestId("hp-tree-open")).toBeInTheDocument();
  });
});

describe("your deck at the matchup (0.82.0)", () => {
  it("ranked: shows your deck by Fight, and Change swaps it for this battle", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    expect(screen.getByTestId("hp-entrance-deck-name")).toHaveTextContent(
      RATTLE_RUSH.name
    );
    const seed = stored().match.battle.seed;
    fireEvent.click(screen.getByTestId("hp-entrance-deck"));
    const sheet = screen.getByTestId("hp-deck-sheet");
    // Keep leaves it as it was.
    fireEvent.click(within(sheet).getByTestId("hp-deck-sheet-keep"));
    expect(screen.queryByTestId("hp-deck-sheet")).toBeNull();
    expect(stored().match).toMatchObject({ slot: 0, ladder: "rattlers" });

    fireEvent.click(screen.getByTestId("hp-entrance-deck"));
    fireEvent.click(
      within(screen.getByTestId("hp-deck-sheet")).getByTestId("hp-setup-deck-1")
    );
    expect(screen.queryByTestId("hp-deck-sheet")).toBeNull();
    // Still the matchup, now with Iron Line, on the Brass ladder.
    expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    expect(screen.getByTestId("hp-entrance-deck-name")).toHaveTextContent(
      IRON_LINE.name
    );
    expect(stored().selectedDeck).toBe(1);
    expect(stored().match).toMatchObject({
      mode: "ranked",
      slot: 1,
      ladder: "brass",
    });
    expect(stored().match.battle.seed).toBe(seed);
    expect(stored().match.decks.player).toEqual([...IRON_LINE.cards]);
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    expect(screen.queryByTestId("hp-entrance")).toBeNull();
    expect(hooks().getState()?.sides.player.faction).toBe("brass");
  });

  it("the sheet closes by Back at the top or Escape, focus back on Change", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    const change = screen.getByTestId("hp-entrance-deck");
    fireEvent.click(change);
    const sheet = screen.getByTestId("hp-deck-sheet");
    // Focus starts inside, and Tab from the last stop comes back round.
    expect(sheet).toContainElement(document.activeElement as HTMLElement);
    const stops = sheet.querySelectorAll<HTMLElement>("button:not([disabled])");
    stops[stops.length - 1].focus();
    fireEvent.keyDown(document.activeElement!, { key: "Tab" });
    expect(document.activeElement).toBe(stops[0]);
    fireEvent.click(within(sheet).getByTestId("hp-deck-sheet-back"));
    expect(screen.queryByTestId("hp-deck-sheet")).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId("hp-entrance-deck"));

    fireEvent.click(screen.getByTestId("hp-entrance-deck"));
    fireEvent.keyDown(screen.getByTestId("hp-deck-sheet"), { key: "Escape" });
    expect(screen.queryByTestId("hp-deck-sheet")).toBeNull();
    // The matchup is still up, and nothing changed.
    expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    expect(stored().match).toMatchObject({ slot: 0 });
  });

  it("a change that can't be saved keeps the sheet open and says why", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-play"));
    fireEvent.click(screen.getByTestId("hp-entrance-deck"));
    // Another tab writes the save first.
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...stored(), walkerName: "Elsewhere" })
    );
    fireEvent.click(
      within(screen.getByTestId("hp-deck-sheet")).getByTestId("hp-setup-deck-1")
    );
    expect(screen.getByTestId("hp-deck-sheet-refusal")).toHaveTextContent(
      "open in another tab"
    );
    expect(stored().match).toMatchObject({ slot: 0 });
    expect(stored().walkerName).toBe("Elsewhere");
    expect(screen.getByTestId("hp-entrance-deck-name")).toHaveTextContent(
      RATTLE_RUSH.name
    );
    // Opened again, it starts with nothing to say.
    fireEvent.click(screen.getByTestId("hp-deck-sheet-keep"));
    fireEvent.click(screen.getByTestId("hp-entrance-deck"));
    expect(screen.queryByTestId("hp-deck-sheet-refusal")).toBeNull();
  });

  it("a duel keeps the shared deck and its seed, so the record stays tied", async () => {
    resetDuelStore();
    seenGuide();
    render(<Hardpoint />);
    act(() => hooks().openDuels());
    await waitFor(() => expect(hooks().getDuels().foe).not.toBeNull());
    const foe = hooks().getDuels().foe!;
    act(() => {
      hooks().startDuel(77);
    });
    expect(stored().match.decks.player).toEqual([...RATTLE_RUSH.cards]);
    fireEvent.click(screen.getByTestId("hp-entrance-deck"));
    fireEvent.click(
      within(screen.getByTestId("hp-deck-sheet")).getByTestId("hp-setup-deck-1")
    );
    expect(screen.queryByTestId("hp-deck-sheet")).toBeNull();
    expect(stored().match.battle.seed).toBe(77);
    expect(stored().match.decks).toEqual({
      player: [...IRON_LINE.cards],
      enemy: [...foe.cards],
    });
    const duels = JSON.parse(localStorage.getItem(DUELS_KEY) ?? "null");
    expect(duels.foe.seed).toBe(77);
    // Still the same shared deck: finishing it records against them.
    expect(hooks().getDuels().duels.foe).toEqual({ seed: 77, foe });
    resetDuelStore();
  });

  it("Practice keeps the commander you picked", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-battle-open"));
    fireEvent.click(screen.getByTestId("hp-setup-foe-kessra"));
    fireEvent.click(screen.getByTestId("hp-fight"));
    fireEvent.click(screen.getByTestId("hp-entrance-deck"));
    fireEvent.click(
      within(screen.getByTestId("hp-deck-sheet")).getByTestId(
        "hp-setup-deck-quiet"
      )
    );
    expect(stored().match).toMatchObject({
      mode: "practice",
      commander: "kessra",
      slot: "quiet",
    });
    expect(stored().selectedDeck).toBe("quiet");
  });

  it("training shows no deck: its deck is the lessons' own", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => {
      hooks().startDrill(0);
    });
    expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-entrance-deck")).toBeNull();
  });
});
