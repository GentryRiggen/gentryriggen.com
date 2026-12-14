"use client";

import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { apply } from "@/lib/hardpoint/battle/engine";
import { mulberry32, randomSeed } from "@/lib/hardpoint/battle/rng";
import type {
  Action,
  BattleState,
  CardId,
  FactionId,
  Side,
} from "@/lib/hardpoint/battle/types";
import { introLine, type Trigger } from "@/lib/hardpoint/commander/chatter";
import {
  type CommanderId,
  commanderById,
} from "@/lib/hardpoint/commander/commanders";
import {
  type DeckRef,
  choiceOf,
  deckChoices,
  readyChoice,
} from "@/lib/hardpoint/deck/choices";
import { isDeckValid } from "@/lib/hardpoint/deck/rules";
import {
  type Match,
  type MatchFoe,
  type MatchMode,
  matchCommander,
  startMatch,
} from "@/lib/hardpoint/match";
import {
  type Career,
  type CareerOutcome,
  hasWorkshop,
  nextFoe,
} from "@/lib/hardpoint/ranked/career";
import { type ScrapGain, finishMatch } from "@/lib/hardpoint/ranked/finish";
import {
  type RankedState,
  clampRank,
  sharpnessAt,
} from "@/lib/hardpoint/ranked/ranks";
import {
  type DeckSlot,
  type SaveData,
  withFirstFaction,
} from "@/lib/hardpoint/save";
import type { ColourId, ColourKind } from "@/lib/hardpoint/tree/catalog";
import {
  type TreeItemId,
  buyItem,
  equipColour,
} from "@/lib/hardpoint/tree/tree";
import { useHardpointSound } from "./audio/useHardpointSound";
import Battle from "./battle/Battle";
import CommanderEntrance from "./commander/CommanderEntrance";
import PortraitGallery from "./commander/PortraitGallery";
import DeckEditor from "./deck/DeckEditor";
import DeckSlots from "./deck/DeckSlots";
import StarterDeck from "./deck/StarterDeck";
import FactionPick from "./faction/FactionPick";
import FactionRecruit from "./faction/FactionRecruit";
import { hpDisplay } from "./fonts";
import HowToPlay from "./guide/HowToPlay";
import BattleSetup from "./menu/BattleSetup";
import ConfirmDialog from "./menu/ConfirmDialog";
import TitleScreen from "./menu/TitleScreen";
import RankResult from "./ranked/RankResult";
import RankScreen from "./ranked/RankScreen";
import TabLocked from "./TabLocked";
import FactionTree from "./tree/FactionTree";
import { AMBER_BUTTON, HANGAR_BG } from "./styles";
import { currentHardpointSave, useHardpointSave } from "./useHardpointSave";

/**
 * The card gallery (dev and e2e only, opened from the test hooks): its own
 * chunk, never loaded in play.
 */
const CardGallery = lazy(() => import("./faction/CardGallery"));

type Screen =
  | "title"
  | "decks"
  | "edit"
  | "starter"
  | "setup"
  | "ranked"
  | "result"
  | "tree"
  | "battle";

/** Where the deck list's Back goes. */
type DecksBack = "title" | "setup" | "ranked";

/** Where a faction tree's Back goes. */
type TreeBack = "ranked" | "decks";

/** Your selected deck if it can play, else your first one that can. */
function readyDeck(save: SaveData): DeckRef | null {
  return readyChoice(save.decks, save.career, save.selectedDeck)?.ref ?? null;
}

/** The faction you play now: your selected deck's, else your first. */
function activeFaction(save: SaveData): FactionId {
  return (
    readyChoice(save.decks, save.career, save.selectedDeck)?.faction ??
    save.career.first ??
    "brass"
  );
}

/**
 * Your next ranked opponent playing your selected deck: the bag's faction,
 * the commander your rank meets there, as sharp as your rank.
 */
function rankedFoe(save: SaveData): { id: CommanderId; foe: MatchFoe } {
  const faction = activeFaction(save);
  const rank = save.career.ladders[faction].rank;
  const { noise, walkerHull } = sharpnessAt(rank);
  return { id: nextFoe(save.career, faction), foe: { noise, walkerHull } };
}

/**
 * The battle in progress with `winner`'s opponent's Walker at 0 but not yet
 * finished: the end scene plays (test hooks only).
 */
function endedMatch(match: Match, winner: Side): Match {
  const battle = JSON.parse(JSON.stringify(match.battle)) as BattleState;
  const loser = winner === "player" ? "enemy" : "player";
  battle.sides[loser].walker = 0;
  battle.winner = winner;
  return { ...match, battle };
}

interface StartOptions {
  seed?: number;
  /** The deck to fight with (the selected one by default). */
  slot?: DeckRef;
  /** Cards to fight with instead of a slot's (test hooks: any cards). */
  deck?: readonly CardId[];
  /** The faction to fight as with `deck` (the slot's by default). */
  faction?: FactionId;
  mode?: MatchMode;
  /** How a ranked opponent plays (set by your rank). */
  foe?: MatchFoe;
  /** Throw away a battle in progress (test hooks only). */
  isReplacing?: boolean;
}

export default function Hardpoint() {
  useHardpointSound();
  const { save, isLoaded, isLocked, notice, epoch, commit, persist, takeOver } =
    useHardpointSave();
  const { isUpdateReady, update } = useGameUpdate("hardpoint", {
    saveNow: persist,
  });
  const [screen, setScreen] = useState<Screen>("title");
  /** The deck slot open in the editor. */
  const [editing, setEditing] = useState(0);
  const [decksBack, setDecksBack] = useState<DecksBack>("title");
  /** What the last ranked battle did, for the result card. */
  const [outcome, setOutcome] = useState<CareerOutcome | null>(null);
  /** What the last ranked battle paid, for the result card's count-up. */
  const [scrapGain, setScrapGain] = useState<ScrapGain | null>(null);
  /** The faction tree open, and where its Back goes. */
  const [treeFaction, setTreeFaction] = useState<FactionId>("brass");
  const [treeBack, setTreeBack] = useState<TreeBack>("ranked");
  /** The starter deck open read-only. */
  const [viewing, setViewing] = useState<FactionId>("brass");
  /** Who you just fought: picked already when you come back to the picker. */
  const [lastOpponent, setLastOpponent] = useState<CommanderId | null>(null);
  const [isConfirmingForfeit, setIsConfirmingForfeit] = useState(false);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  /** Every portrait in every expression (test hooks only). */
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isCardGalleryOpen, setIsCardGalleryOpen] = useState(false);
  /**
   * The commander is making their entrance: it shows when you tap Fight,
   * not when a battle resumes after a reload.
   */
  const [isEntranceOn, setIsEntranceOn] = useState(false);
  /** Test hooks: a line to say now. */
  const [forcedLine, setForcedLine] = useState<{
    trigger: Trigger;
    n: number;
  } | null>(null);
  /** Bumped when a test hook swaps the battle under the board. */
  const [battleKey, setBattleKey] = useState(0);

  useVisibilityPause({ onPersist: persist });

  const match = save.match;
  const isInBattle = screen === "battle" && match !== null;
  const isEntranceShown = isInBattle && isEntranceOn;
  /** The guide opens by itself once, over the first battle (after the entrance). */
  const isHowToShown =
    isHowToOpen ||
    (isLoaded && isInBattle && !isEntranceShown && !save.settings.seenHowTo);

  const handleCloseHowTo = useCallback(() => {
    setIsHowToOpen(false);
    const current = currentHardpointSave();
    if (!current.settings.seenHowTo) {
      commit({
        ...current,
        settings: { ...current.settings, seenHowTo: true },
      });
    }
  }, [commit]);

  const toggleSetting = useCallback(
    (key: "isQuickEnemy" | "isChatterOn") => {
      const current = currentHardpointSave();
      commit({
        ...current,
        settings: { ...current.settings, [key]: !current.settings[key] },
      });
    },
    [commit]
  );

  /** Opens the practice picker or the rank screen, a ready deck picked. */
  const openPicker = useCallback(
    (to: "setup" | "ranked") => {
      const current = currentHardpointSave();
      const ready = readyDeck(current);
      if (ready !== null && ready !== current.selectedDeck) {
        commit({ ...current, selectedDeck: ready });
      }
      setScreen(to);
    },
    [commit]
  );

  const openSetup = useCallback(() => openPicker("setup"), [openPicker]);
  const openRanked = useCallback(() => openPicker("ranked"), [openPicker]);

  const openDecks = useCallback((back: DecksBack) => {
    setDecksBack(back);
    setScreen("decks");
  }, []);

  const handleSelectDeck = useCallback(
    (ref: DeckRef) => {
      commit({ ...currentHardpointSave(), selectedDeck: ref });
    },
    [commit]
  );

  /** First launch: the faction you picked is yours. */
  const handlePickFaction = useCallback(
    (faction: FactionId) => {
      const current = currentHardpointSave();
      if (current.career.first) return;
      commit(withFirstFaction(current, faction, mulberry32(randomSeed())));
      setScreen("title");
    },
    [commit]
  );

  /** The recruiting scene is done: it never shows again. */
  const handleRecruitDone = useCallback(() => {
    const current = currentHardpointSave();
    commit({
      ...current,
      career: { ...current.career, recruits: current.career.recruits.slice(1) },
    });
  }, [commit]);

  const openTree = useCallback((faction: FactionId, back: TreeBack) => {
    setTreeFaction(faction);
    setTreeBack(back);
    setScreen("tree");
  }, []);

  /** Spends Scrap in a faction's tree (refused when it can't be bought). */
  const handleBuy = useCallback(
    (faction: FactionId, id: TreeItemId) => {
      const current = currentHardpointSave();
      const bought = buyItem(current.career, current.trees, faction, id);
      if (bought) commit({ ...current, ...bought });
    },
    [commit]
  );

  const handleEquip = useCallback(
    (faction: FactionId, kind: ColourKind, id: ColourId | null) => {
      const current = currentHardpointSave();
      commit({
        ...current,
        trees: equipColour(current.trees, faction, kind, id),
      });
    },
    [commit]
  );

  const handleSaveDeck = useCallback(
    (deck: DeckSlot) => {
      const current = currentHardpointSave();
      commit({
        ...current,
        decks: current.decks.map((d, i) => (i === editing ? deck : d)),
      });
      setScreen("decks");
    },
    [commit, editing]
  );

  /**
   * Starts a battle: your selected deck against `commander`, entrance
   * first. Refused while a battle is in progress (a double tap, or a
   * picker left open in another tab): the battle in progress shows instead,
   * so a match is never thrown away. Only the test hooks may replace one.
   */
  const startBattle = useCallback(
    (commander: CommanderId, options: StartOptions = {}) => {
      const {
        seed = randomSeed(),
        slot,
        deck: deckOverride,
        faction: factionOverride,
        mode = "practice",
        foe,
        isReplacing = false,
      } = options;
      const current = currentHardpointSave();
      if (current.match && !isReplacing) {
        setScreen("battle");
        return false;
      }
      const at = slot ?? current.selectedDeck;
      const choice = choiceOf(current.decks, current.career, at);
      const deck = deckOverride ?? choice?.cards;
      const faction = factionOverride ?? choice?.faction ?? "brass";
      if (!deck || (!deckOverride && !isDeckValid(deck, faction))) {
        return false;
      }
      commit({
        ...current,
        selectedDeck: at,
        match: startMatch(seed, commander, at, deck, faction, mode, foe),
      });
      setLastOpponent(commander);
      setBattleKey((k) => k + 1);
      setScreen("battle");
      return true;
    },
    [commit]
  );

  const handleFight = useCallback(
    (commander: CommanderId) => {
      if (startBattle(commander)) setIsEntranceOn(true);
    },
    [startBattle]
  );

  /** Ranked: the next opponent, as sharp as your rank, entrance first. */
  const handleRankedFight = useCallback(() => {
    const { id, foe } = rankedFoe(currentHardpointSave());
    if (startBattle(id, { mode: "ranked", foe })) {
      setIsEntranceOn(true);
    }
  }, [startBattle]);

  /**
   * The battle in progress is over: the result is recorded, then the
   * result card (ranked) or the practice picker.
   */
  const endMatch = useCallback(
    (isWin: boolean) => {
      const current = currentHardpointSave();
      if (!current.match) return;
      setLastOpponent(current.match.commander);
      const finished = finishMatch(current, isWin);
      commit(finished.save);
      setIsEntranceOn(false);
      setOutcome(finished.outcome);
      setScrapGain(finished.scrap);
      return finished.outcome;
    },
    [commit]
  );

  const handleBattleState = useCallback(
    (battle: BattleState) => {
      const current = currentHardpointSave();
      if (!current.match) return;
      commit({ ...current, match: { ...current.match, battle } }, true);
    },
    [commit]
  );

  const handleBattleDone = useCallback(
    (battle: BattleState) => {
      const result = endMatch(battle.winner === "player");
      setScreen(result ? "result" : "setup");
    },
    [endMatch]
  );

  /**
   * Giving up counts as a loss (a battle already won still counts as won);
   * a ranked one shows what it did to your rank.
   */
  const handleForfeit = useCallback(() => {
    setIsConfirmingForfeit(false);
    const current = currentHardpointSave();
    if (!current.match) return;
    const result = endMatch(current.match.battle.winner === "player");
    if (result) setScreen("result");
  }, [endMatch]);

  /** Test hooks: swaps the battle in progress and remounts the board. */
  const replaceMatch = useCallback(
    (next: Match) => {
      setIsEntranceOn(false);
      setBattleKey((k) => k + 1);
      commit({ ...currentHardpointSave(), match: next });
      setScreen("battle");
    },
    [commit]
  );

  useEffect(
    () =>
      createTestHooks("__hardpoint", {
        getSave: () => currentHardpointSave(),
        getState: () => currentHardpointSave().match?.battle ?? null,
        /**
         * Starts a battle from a fixed seed (no entrance): deck slot `slot`
         * (the selected one by default), or `deck` as given (any cards) as
         * `faction` (the slot's by default). Replaces any battle in
         * progress.
         */
        startBattle: (
          seed: number,
          commander: CommanderId = "brix",
          slot?: DeckRef,
          deck?: CardId[],
          faction?: FactionId
        ) => {
          setIsEntranceOn(false);
          return startBattle(commander, {
            seed,
            slot,
            deck,
            faction,
            isReplacing: true,
          });
        },
        /** Plays `actions` for whoever's turn it is, then shows the board. */
        play: (actions: Action[]) => {
          const current = currentHardpointSave().match;
          if (!current) return;
          let battle = current.battle;
          for (const action of actions) battle = apply(battle, action).state;
          replaceMatch({ ...current, battle });
        },
        /**
         * Starts a ranked battle from a fixed seed against your rank's
         * commander (no entrance).
         */
        startRanked: (seed = 1) => {
          setIsEntranceOn(false);
          const { id, foe } = rankedFoe(currentHardpointSave());
          return startBattle(id, {
            seed,
            mode: "ranked",
            foe,
            isReplacing: true,
          });
        },
        /**
         * Ends the battle in progress: the result card (ranked) or the
         * picker (practice).
         */
        winBattle: () => setScreen(endMatch(true) ? "result" : "setup"),
        loseBattle: () => setScreen(endMatch(false) ? "result" : "setup"),
        /**
         * Puts you anywhere on a faction's ladder (the one you play now by
         * default).
         */
        setRanked: (patch: Partial<RankedState>, faction?: FactionId) => {
          const current = currentHardpointSave();
          const f = faction ?? activeFaction(current);
          const ladder = current.career.ladders[f];
          const rank = clampRank(patch.rank ?? ladder.rank);
          commit({
            ...current,
            career: {
              ...current.career,
              ladders: {
                ...current.career.ladders,
                [f]: {
                  ...ladder,
                  ...patch,
                  rank,
                  bestRank: Math.max(ladder.bestRank, rank),
                },
              },
            },
          });
        },
        /** Changes your career (unlocked factions, the bag...). */
        setCareer: (patch: Partial<Career>) => {
          const current = currentHardpointSave();
          commit({ ...current, career: { ...current.career, ...patch } });
        },
        /** First launch: picks `faction` as if tapped. */
        pickFaction: (faction: FactionId) => handlePickFaction(faction),
        /** Opens a faction's starter deck, read-only. */
        viewStarter: (faction: FactionId) => {
          setViewing(faction);
          setScreen("starter");
        },
        openRanked: () => openRanked(),
        /** Opens a faction's tree (your first faction's by default). */
        openTree: (faction?: FactionId) =>
          openTree(
            faction ?? currentHardpointSave().career.first ?? "brass",
            "ranked"
          ),
        /** Sets a faction's Scrap. */
        setScrap: (faction: FactionId, scrap: number) => {
          const current = currentHardpointSave();
          commit({
            ...current,
            trees: {
              ...current.trees,
              [faction]: { ...current.trees[faction], scrap },
            },
          });
        },
        /** The commander's entrance (starting a battle if need be). */
        showEntrance: (commander: CommanderId = "brix") => {
          if (!currentHardpointSave().match) {
            startBattle(commander, { seed: 1 });
          }
          setScreen("battle");
          setIsEntranceOn(true);
        },
        /** The commander says a line for `trigger` now. */
        say: (trigger: Trigger = "idle") =>
          setForcedLine((f) => ({ trigger, n: (f?.n ?? 0) + 1 })),
        /** Their Walker at 0: the blast and the defeat scene. */
        defeatScene: () => {
          const current = currentHardpointSave().match;
          if (current) replaceMatch(endedMatch(current, "player"));
        },
        /** Your Walker at 0: they gloat. */
        gloatScene: () => {
          const current = currentHardpointSave().match;
          if (current) replaceMatch(endedMatch(current, "enemy"));
        },
        openSetup: () => openSetup(),
        openDecks: () => openDecks("title"),
        editDeck: (slot = 0) => {
          setEditing(slot);
          setScreen("edit");
        },
        openHowTo: () => setIsHowToOpen(true),
        showPortraits: () => setIsGalleryOpen(true),
        /** Every card of every faction, its back and its leader. */
        showCardGallery: () => setIsCardGalleryOpen(true),
      }),
    [
      commit,
      endMatch,
      handlePickFaction,
      openDecks,
      openRanked,
      openSetup,
      openTree,
      replaceMatch,
      startBattle,
    ]
  );

  const renderScreen = () => {
    if (isLoaded && !save.career.first && !match) {
      return <FactionPick onPick={handlePickFaction} />;
    }
    if (screen === "battle" && match) {
      const commander = matchCommander(match);
      return (
        <>
          <Battle
            key={`${epoch}-${battleKey}`}
            initial={match.battle}
            enemyName={commander.name}
            commander={commander}
            isChatterOn={save.settings.isChatterOn}
            forcedLine={forcedLine}
            isQuickEnemy={save.settings.isQuickEnemy}
            colours={
              match.battle.sides.player.faction
                ? save.trees[match.battle.sides.player.faction].equipped
                : null
            }
            doneLabel={
              match.mode === "ranked" ? "See your rank" : "Back to battles"
            }
            onDone={handleBattleDone}
            onState={handleBattleState}
            isPaused={isHowToShown || isEntranceShown}
            onHelp={() => setIsHowToOpen(true)}
          />
          {isEntranceShown && (
            <CommanderEntrance
              key={`${match.commander}-${battleKey}`}
              commander={commander}
              line={introLine(commander, match.battle.seed)}
              onDone={() => setIsEntranceOn(false)}
            />
          )}
        </>
      );
    }
    switch (screen) {
      case "decks":
        return (
          <DeckSlots
            decks={save.decks}
            career={save.career}
            onEdit={(slot) => {
              setEditing(slot);
              setScreen("edit");
            }}
            onViewStarter={(faction) => {
              setViewing(faction);
              setScreen("starter");
            }}
            trees={save.trees}
            onOpenTree={(faction) => openTree(faction, "decks")}
            onBack={() =>
              decksBack === "title" ? setScreen("title") : openPicker(decksBack)
            }
          />
        );
      case "edit": {
        const deck = save.decks[editing];
        if (!deck) return null;
        return (
          <DeckEditor
            key={editing}
            deck={deck}
            factions={save.career.unlocked.filter((f) =>
              hasWorkshop(save.career, f)
            )}
            fallbackName={`Deck ${editing + 1}`}
            onSave={handleSaveDeck}
            onCancel={() => setScreen("decks")}
          />
        );
      }
      case "starter":
        return (
          <StarterDeck
            faction={viewing}
            hasWorkshop={hasWorkshop(save.career, viewing)}
            onBack={() => setScreen("decks")}
          />
        );
      case "setup":
        return (
          <BattleSetup
            choices={deckChoices(save.decks, save.career)}
            selectedDeck={save.selectedDeck}
            vs={save.vs}
            lastOpponent={lastOpponent}
            onSelectDeck={handleSelectDeck}
            onFight={handleFight}
            onEditDecks={() => openDecks("setup")}
            onBack={() => setScreen("title")}
          />
        );
      case "ranked":
        return (
          <RankScreen
            career={save.career}
            choices={deckChoices(save.decks, save.career)}
            selectedDeck={save.selectedDeck}
            vs={save.vs}
            onSelectDeck={handleSelectDeck}
            onFight={handleRankedFight}
            onEditDecks={() => openDecks("ranked")}
            trees={save.trees}
            onOpenTree={(faction) => openTree(faction, "ranked")}
            onBack={() => setScreen("title")}
          />
        );
      case "tree":
        return (
          <FactionTree
            faction={
              save.career.unlocked.includes(treeFaction)
                ? treeFaction
                : (save.career.first ?? "brass")
            }
            career={save.career}
            trees={save.trees}
            onPickFaction={setTreeFaction}
            onBuy={handleBuy}
            onEquip={handleEquip}
            onBack={() =>
              treeBack === "decks" ? setScreen("decks") : openRanked()
            }
          />
        );
      case "result":
        return outcome ? (
          <RankResult
            outcome={outcome}
            scrap={scrapGain}
            onContinue={openRanked}
          />
        ) : null;
      default:
        return (
          <TitleScreen
            isLoaded={isLoaded}
            foe={match ? commanderById(match.commander) : null}
            foeMode={match?.mode ?? null}
            ranked={save.career.ladders[activeFaction(save)]}
            faction={activeFaction(save)}
            career={save.career}
            stats={save.stats}
            notice={notice}
            isQuickEnemy={save.settings.isQuickEnemy}
            isChatterOn={save.settings.isChatterOn}
            onRanked={openRanked}
            onPractice={openSetup}
            onDecks={() => openDecks("title")}
            onContinue={() => {
              setIsEntranceOn(false);
              setScreen("battle");
            }}
            onForfeit={() => setIsConfirmingForfeit(true)}
            onHowTo={() => setIsHowToOpen(true)}
            onToggleChatter={() => toggleSetting("isChatterOn")}
            onToggleQuick={() => toggleSetting("isQuickEnemy")}
          />
        );
    }
  };

  return (
    <GameShell
      className={`${hpDisplay.variable} ${HANGAR_BG}`}
      testId="hardpoint-root"
    >
      {isLocked ? <TabLocked onPlayHere={takeOver} /> : renderScreen()}
      {isLoaded &&
        !isLocked &&
        screen !== "battle" &&
        screen !== "result" &&
        save.career.recruits.length > 0 && (
          <FactionRecruit
            key={save.career.recruits[0]}
            faction={save.career.recruits[0]}
            onDone={handleRecruitDone}
          />
        )}
      {isHowToShown && <HowToPlay onClose={handleCloseHowTo} />}
      {isGalleryOpen && (
        <PortraitGallery onClose={() => setIsGalleryOpen(false)} />
      )}
      {isCardGalleryOpen && (
        <Suspense fallback={null}>
          <CardGallery onClose={() => setIsCardGalleryOpen(false)} />
        </Suspense>
      )}
      {isConfirmingForfeit && (
        <ConfirmDialog
          title="Give up this battle?"
          body={
            match?.mode === "ranked"
              ? "It counts as a ranked loss, for you and for your deck."
              : "It counts as a loss, for you and for your deck."
          }
          confirmLabel="Give up"
          cancelLabel="Keep fighting"
          onConfirm={handleForfeit}
          onCancel={() => setIsConfirmingForfeit(false)}
        />
      )}
      {/* Not over a battle (END TURN, the hand) or the guide's buttons. */}
      {isUpdateReady && !isInBattle && !isHowToShown && (
        <UpdatePill
          onUpdate={update}
          testId="hardpoint-update"
          label="New orders arrived — tap to update"
          buttonClassName={`${AMBER_BUTTON} pointer-events-auto min-h-12 px-5 text-base font-bold`}
        />
      )}
    </GameShell>
  );
}
