"use client";

import { useCallback, useEffect, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { apply } from "@/lib/hardpoint/battle/engine";
import { randomSeed } from "@/lib/hardpoint/battle/rng";
import type {
  Action,
  BattleState,
  CardId,
  Side,
} from "@/lib/hardpoint/battle/types";
import { introLine, type Trigger } from "@/lib/hardpoint/commander/chatter";
import {
  type CommanderId,
  commanderById,
} from "@/lib/hardpoint/commander/commanders";
import { isDeckValid } from "@/lib/hardpoint/deck/rules";
import { type Match, startMatch, withResult } from "@/lib/hardpoint/match";
import type { DeckSlot, SaveData } from "@/lib/hardpoint/save";
import { useHardpointSound } from "./audio/useHardpointSound";
import Battle from "./battle/Battle";
import CommanderEntrance from "./commander/CommanderEntrance";
import PortraitGallery from "./commander/PortraitGallery";
import DeckEditor from "./deck/DeckEditor";
import DeckSlots from "./deck/DeckSlots";
import { hpDisplay } from "./fonts";
import HowToPlay from "./guide/HowToPlay";
import BattleSetup from "./menu/BattleSetup";
import ConfirmDialog from "./menu/ConfirmDialog";
import TitleScreen from "./menu/TitleScreen";
import TabLocked from "./TabLocked";
import { AMBER_BUTTON, HANGAR_BG } from "./styles";
import { currentHardpointSave, useHardpointSave } from "./useHardpointSave";

type Screen = "title" | "decks" | "edit" | "setup" | "battle";

/**
 * The battle in progress is over: the result goes on your totals, your
 * record against that commander and the deck slot you brought, and the
 * battle is cleared.
 */
function withMatchResult(save: SaveData, isWin: boolean): SaveData {
  const match = save.match;
  if (!match) return save;
  const decks = save.decks.map((deck, i) =>
    i === match.slot
      ? { ...deck, record: withResult(deck.record, isWin) }
      : deck
  );
  return {
    ...save,
    stats: {
      ...save.stats,
      wins: save.stats.wins + (isWin ? 1 : 0),
      losses: save.stats.losses + (isWin ? 0 : 1),
    },
    vs: {
      ...save.vs,
      [match.commander]: withResult(save.vs[match.commander], isWin),
    },
    decks,
    match: null,
  };
}

/** Your selected deck if it can play, else your first one that can. */
function readyDeck(save: SaveData): number | null {
  if (isDeckValid(save.decks[save.selectedDeck]?.cards ?? [])) {
    return save.selectedDeck;
  }
  const index = save.decks.findIndex((d) => isDeckValid(d.cards));
  return index < 0 ? null : index;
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
  /** Where the deck list's Back goes. */
  const [decksBack, setDecksBack] = useState<"title" | "setup">("title");
  /** Who you just fought: picked already when you come back to the picker. */
  const [lastOpponent, setLastOpponent] = useState<CommanderId | null>(null);
  const [isConfirmingForfeit, setIsConfirmingForfeit] = useState(false);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  /** Every portrait in every expression (test hooks only). */
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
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

  const openSetup = useCallback(() => {
    const current = currentHardpointSave();
    const ready = readyDeck(current);
    if (ready !== null && ready !== current.selectedDeck) {
      commit({ ...current, selectedDeck: ready });
    }
    setScreen("setup");
  }, [commit]);

  const openDecks = useCallback((back: "title" | "setup") => {
    setDecksBack(back);
    setScreen("decks");
  }, []);

  const handleSelectDeck = useCallback(
    (slot: number) => {
      commit({ ...currentHardpointSave(), selectedDeck: slot });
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

  /** Starts a battle: your selected deck against `commander`, entrance first. */
  const startBattle = useCallback(
    (
      commander: CommanderId,
      seed = randomSeed(),
      slot?: number,
      deckOverride?: readonly CardId[]
    ) => {
      const current = currentHardpointSave();
      const at = slot ?? current.selectedDeck;
      const deck = deckOverride ?? current.decks[at]?.cards;
      if (!deck || (!deckOverride && !isDeckValid(deck))) return false;
      commit({
        ...current,
        selectedDeck: at,
        match: startMatch(seed, commander, at, deck),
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
      const current = currentHardpointSave();
      if (!current.match) return;
      setLastOpponent(current.match.commander);
      commit(withMatchResult(current, battle.winner === "player"));
      setIsEntranceOn(false);
      setScreen("setup");
    },
    [commit]
  );

  /** Giving up counts as a loss (a battle already won still counts as won). */
  const handleForfeit = useCallback(() => {
    setIsConfirmingForfeit(false);
    const current = currentHardpointSave();
    if (!current.match) return;
    setLastOpponent(current.match.commander);
    commit(withMatchResult(current, current.match.battle.winner === "player"));
  }, [commit]);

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
         * (the selected one by default), or `deck` as given (any cards).
         */
        startBattle: (
          seed: number,
          commander: CommanderId = "brix",
          slot?: number,
          deck?: CardId[]
        ) => {
          setIsEntranceOn(false);
          return startBattle(commander, seed, slot, deck);
        },
        /** Plays `actions` for whoever's turn it is, then shows the board. */
        play: (actions: Action[]) => {
          const current = currentHardpointSave().match;
          if (!current) return;
          let battle = current.battle;
          for (const action of actions) battle = apply(battle, action).state;
          replaceMatch({ ...current, battle });
        },
        /** Ends the battle in progress and goes back to the picker. */
        winBattle: () => {
          const current = currentHardpointSave();
          if (!current.match) return;
          setLastOpponent(current.match.commander);
          commit(withMatchResult(current, true));
          setScreen("setup");
        },
        loseBattle: () => {
          const current = currentHardpointSave();
          if (!current.match) return;
          setLastOpponent(current.match.commander);
          commit(withMatchResult(current, false));
          setScreen("setup");
        },
        /** The commander's entrance (starting a battle if need be). */
        showEntrance: (commander: CommanderId = "brix") => {
          if (!currentHardpointSave().match) startBattle(commander, 1);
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
      }),
    [commit, openDecks, openSetup, replaceMatch, startBattle]
  );

  const renderScreen = () => {
    if (screen === "battle" && match) {
      const commander = commanderById(match.commander);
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
            doneLabel="Back to battles"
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
            onEdit={(slot) => {
              setEditing(slot);
              setScreen("edit");
            }}
            onBack={() =>
              decksBack === "setup" ? openSetup() : setScreen("title")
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
            fallbackName={`Deck ${editing + 1}`}
            onSave={handleSaveDeck}
            onCancel={() => setScreen("decks")}
          />
        );
      }
      case "setup":
        return (
          <BattleSetup
            decks={save.decks}
            selectedDeck={save.selectedDeck}
            vs={save.vs}
            lastOpponent={lastOpponent}
            onSelectDeck={handleSelectDeck}
            onFight={handleFight}
            onEditDecks={() => openDecks("setup")}
            onBack={() => setScreen("title")}
          />
        );
      default:
        return (
          <TitleScreen
            isLoaded={isLoaded}
            foe={match ? commanderById(match.commander) : null}
            stats={save.stats}
            notice={notice}
            isQuickEnemy={save.settings.isQuickEnemy}
            isChatterOn={save.settings.isChatterOn}
            onBattle={openSetup}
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
      {isHowToShown && <HowToPlay onClose={handleCloseHowTo} />}
      {isGalleryOpen && (
        <PortraitGallery onClose={() => setIsGalleryOpen(false)} />
      )}
      {isConfirmingForfeit && (
        <ConfirmDialog
          title="Give up this battle?"
          body="It counts as a loss, for you and for your deck."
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
