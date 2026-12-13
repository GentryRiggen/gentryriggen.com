"use client";

import { useCallback, useEffect, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { randomSeed } from "@/lib/hardpoint/battle/rng";
import type { BattleState, Side } from "@/lib/hardpoint/battle/types";
import {
  chooseNode,
  currentNode,
  finishBattle,
  foeAt,
  greedyDepot,
  greedyEventChoice,
  greedyModulePick,
  greedyNode,
  greedyPick,
  isBetterRun,
  leaveEvent,
  newRun,
  recordOf,
  takeDepot,
  takeModule,
  takeReward,
} from "@/lib/hardpoint/run/run";
import { type EventId, chooseEvent } from "@/lib/hardpoint/run/events";
import { isFight, reachableNodes } from "@/lib/hardpoint/run/map";
import type { ModuleId } from "@/lib/hardpoint/run/modules";
import { introLine, type Trigger } from "@/lib/hardpoint/run/chatter";
import type {
  DepotChoice,
  RewardPick as Pick,
  RunState,
} from "@/lib/hardpoint/run/types";
import type { SaveData } from "@/lib/hardpoint/save";
import { useHardpointSound } from "./audio/useHardpointSound";
import Battle from "./battle/Battle";
import CommanderEntrance from "./commander/CommanderEntrance";
import { hpDisplay } from "./fonts";
import PortraitGallery from "./commander/PortraitGallery";
import HowToPlay from "./guide/HowToPlay";
import ConfirmDialog from "./run/ConfirmDialog";
import DeckSheet from "./run/DeckSheet";
import DepotScreen from "./run/DepotScreen";
import EventScreen from "./run/EventScreen";
import ModulePick from "./run/ModulePick";
import RewardPick from "./run/RewardPick";
import RunMap from "./run/RunMap";
import RunSummary from "./run/RunSummary";
import TabLocked from "./TabLocked";
import TitleScreen from "./run/TitleScreen";
import { AMBER_BUTTON, HANGAR_BG } from "./styles";
import { currentHardpointSave, useHardpointSave } from "./useHardpointSave";

/** A run moved on: a finished run also updates the best run and the counts. */
function withRun(save: SaveData, run: RunState | null): SaveData {
  const isEnding =
    run?.phase === "over" && save.run?.phase !== "over" && run.result;
  if (!run || !isEnding) return { ...save, run };
  const record = recordOf(run);
  return {
    ...save,
    run,
    best: isBetterRun(record, save.best) ? record : save.best,
    runsWon: save.runsWon + (record.won ? 1 : 0),
  };
}

/**
 * On the map, takes the first next stop that is a fight (test hooks only):
 * the run in battle, or as it was if no fight is in reach.
 */
function enterFight(run: RunState): RunState {
  if (run.phase !== "map") return run;
  const row = run.map.rows[run.path.length];
  const index = reachableNodes(run.map, run.path).find(
    (i) => row && isFight(row[i].kind)
  );
  return index === undefined ? run : chooseNode(run, index);
}

/**
 * On the map, makes the first next stop `kind` (an event `event`) and
 * takes it (test hooks only, for screenshots of each screen).
 */
function enterAs(
  run: RunState,
  kind: "depot" | "event" | "cache",
  event: EventId = "wreck"
): RunState {
  if (run.phase !== "map") return run;
  const row = run.path.length;
  const index = reachableNodes(run.map, run.path)[0];
  if (index === undefined) return run;
  const rows = run.map.rows.map((r, i) =>
    i === row
      ? r.map((node, j) =>
          j === index
            ? kind === "event"
              ? { kind, next: node.next, event }
              : { kind, next: node.next }
            : node
        )
      : r
  );
  return chooseNode({ ...run, map: { ...run.map, rows } }, index);
}

/**
 * One step of a run played for you (test hooks only): greedy picks, and
 * every fight won.
 */
function autoStep(run: RunState): RunState {
  switch (run.phase) {
    case "map":
      return chooseNode(run, greedyNode(run));
    case "battle":
      return forceEnd(run, "player");
    case "reward":
      return takeReward(run, greedyPick(run));
    case "module": {
      const id = greedyModulePick(run);
      return id ? takeModule(run, id) : { ...run, phase: "map" };
    }
    case "depot":
      return takeDepot(run, greedyDepot(run));
    case "event":
      return leaveEvent(
        run.event?.outcome ? run : chooseEvent(run, greedyEventChoice(run))
      );
    default:
      return run;
  }
}

/**
 * The battle in progress (entered from the map if need be), its loser's
 * Walker at 0 but not yet finished: the end scene plays (test hooks only).
 */
function endedBattle(run: RunState, winner: Side): RunState | null {
  const started = enterFight(run);
  if (started.phase !== "battle" || !started.battle) return null;
  const battle = JSON.parse(JSON.stringify(started.battle)) as BattleState;
  const loser = winner === "player" ? "enemy" : "player";
  battle.sides[loser].walker = 0;
  battle.winner = winner;
  return { ...started, battle };
}

/** The battle in progress, ended for `winner` (test hooks only). */
function forceEnd(run: RunState, winner: Side): RunState {
  const ended = endedBattle(run, winner);
  return ended ? finishBattle(ended) : run;
}

export default function Hardpoint() {
  useHardpointSound();
  const { save, isLoaded, isLocked, notice, epoch, commit, persist, takeOver } =
    useHardpointSave();
  const { isUpdateReady, update } = useGameUpdate("hardpoint", {
    saveNow: persist,
  });
  /** "title", "run", or null: decide from the save (resume a run). */
  const [screen, setScreen] = useState<"title" | "run" | null>(null);
  const [isDeckOpen, setIsDeckOpen] = useState(false);
  const [isConfirmingAbandon, setIsConfirmingAbandon] = useState(false);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  /** Every portrait in every expression (test hooks only). */
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  /**
   * The battle whose commander is making their entrance (it shows when you
   * tap Fight, not when a battle resumes after a reload).
   */
  const [entranceStage, setEntranceStage] = useState<number | null>(null);
  /** Test hooks: a line to say now. */
  const [forcedLine, setForcedLine] = useState<{
    trigger: Trigger;
    n: number;
  } | null>(null);
  /** Bumped when a test hook swaps the battle under the board. */
  const [battleKey, setBattleKey] = useState(0);

  useVisibilityPause({ onPersist: persist });

  const run = save.run;
  const isRunScreen = screen === "run" || (screen === null && !!run);
  /** The update pill would cover END TURN and the hand: it waits. */
  const isInBattle = isRunScreen && run?.phase === "battle";
  const isEntranceShown =
    isInBattle && run !== null && entranceStage === run.stage;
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

  const setRun = useCallback(
    (next: RunState | null) => {
      commit(withRun(currentHardpointSave(), next));
    },
    [commit]
  );

  const handleNewRun = useCallback(() => {
    const current = currentHardpointSave();
    commit({
      ...current,
      runsStarted: current.runsStarted + 1,
      run: newRun(randomSeed()),
    });
    setIsDeckOpen(false);
    setScreen("run");
  }, [commit]);

  const handleBattleState = useCallback(
    (battle: BattleState) => {
      const current = currentHardpointSave();
      if (current.run?.phase !== "battle") return;
      commit({ ...current, run: { ...current.run, battle } }, true);
    },
    [commit]
  );

  const handleBattleDone = useCallback(
    (battle: BattleState) => {
      const current = currentHardpointSave().run;
      if (current?.phase !== "battle") return;
      setRun(finishBattle({ ...current, battle }));
    },
    [setRun]
  );

  const handleTakeReward = useCallback(
    (pick: Pick) => {
      const current = currentHardpointSave().run;
      if (current) setRun(takeReward(current, pick));
    },
    [setRun]
  );

  const handleTakeModule = useCallback(
    (id: ModuleId) => {
      const current = currentHardpointSave().run;
      if (current) setRun(takeModule(current, id));
    },
    [setRun]
  );

  /** Into the next stop: a fight starts with its commander's entrance. */
  const handleGo = useCallback(
    (index: number) => {
      const current = currentHardpointSave().run;
      if (!current) return;
      const next = chooseNode(current, index);
      setRun(next);
      if (next.phase === "battle") setEntranceStage(next.stage);
    },
    [setRun]
  );

  const handleEventChoice = useCallback(
    (index: number) => {
      const current = currentHardpointSave().run;
      if (current) setRun(chooseEvent(current, index));
    },
    [setRun]
  );

  const handleLeaveEvent = useCallback(() => {
    const current = currentHardpointSave().run;
    if (!current) return;
    const next = leaveEvent(current);
    setRun(next);
    if (next.phase === "battle") setEntranceStage(next.stage);
  }, [setRun]);

  const handleDepot = useCallback(
    (choice: DepotChoice) => {
      const current = currentHardpointSave().run;
      if (current) setRun(takeDepot(current, choice));
    },
    [setRun]
  );

  const handleToTitle = useCallback(() => {
    // A finished run is done with once you leave its summary.
    if (currentHardpointSave().run?.phase === "over") setRun(null);
    setIsDeckOpen(false);
    setScreen("title");
  }, [setRun]);

  useEffect(
    () =>
      createTestHooks("__hardpoint", {
        getSave: () => currentHardpointSave(),
        getRun: () => currentHardpointSave().run,
        getState: () => currentHardpointSave().run?.battle ?? null,
        /**
         * Starts a run from a fixed seed, on its map (the starter module
         * pick skipped; `pick` keeps it).
         */
        newRun: (seed: number, pick = false) => {
          const run = newRun(seed);
          commit({
            ...currentHardpointSave(),
            run: pick ? run : { ...run, phase: "map", moduleOffer: null },
          });
          setScreen("run");
        },
        /** Takes next stop `index` on the map. */
        pickNode: (index: number) => {
          const current = currentHardpointSave().run;
          if (current) setRun(chooseNode(current, index));
        },
        /** Plays on for you (greedy, every fight won) until `rows` rows are done. */
        advance: (rows: number) => {
          let current = currentHardpointSave().run;
          for (let guard = 0; current && guard < 60; guard += 1) {
            if (current.phase === "over") break;
            if (current.stage >= rows && current.phase === "map") break;
            current = autoStep(current);
          }
          if (current) setRun(current);
        },
        /** Makes the next stop event `id` and goes there. */
        showEvent: (id: EventId = "wreck") => {
          const current = currentHardpointSave().run;
          if (current) setRun(enterAs(current, "event", id));
        },
        /** Makes the next stop a depot and goes there. */
        showDepot: () => {
          const current = currentHardpointSave().run;
          if (current) setRun(enterAs(current, "depot"));
        },
        /** Makes the next stop a supply cache and opens it. */
        showCache: () => {
          const current = currentHardpointSave().run;
          if (current) setRun(enterAs(current, "cache"));
        },
        /** Takes event choice `index`. */
        eventChoice: (index: number) => {
          const current = currentHardpointSave().run;
          if (current) setRun(chooseEvent(current, index));
        },
        /** Wins the current battle (entering one from the map): reward or victory. */
        winBattle: () => {
          const current = currentHardpointSave().run;
          if (current) setRun(forceEnd(current, "player"));
        },
        loseBattle: () => {
          const current = currentHardpointSave().run;
          if (current) setRun(forceEnd(current, "enemy"));
        },
        /** Takes reward `index` (a recruit takes its first unit). */
        takeReward: (index: number) => {
          const current = currentHardpointSave().run;
          const reward = current?.rewards?.[index];
          if (!current || !reward) return;
          const unit = reward.kind === "recruit" ? reward.units[0] : undefined;
          setRun(takeReward(current, { index, unit }));
        },
        /** Fits module `index` of the pick on offer. */
        takeModule: (index = 0) => {
          const current = currentHardpointSave().run;
          const id = current?.moduleOffer?.[index];
          if (current && id) setRun(takeModule(current, id));
        },
        setRun: (next: RunState | null) => setRun(next),
        /** The current commander's entrance (starting the battle if need be). */
        showEntrance: () => {
          const current = currentHardpointSave().run;
          if (!current) return;
          const started = enterFight(current);
          if (started.phase !== "battle") return;
          setRun(started);
          setEntranceStage(started.stage);
        },
        /** The commander says a line for `trigger` now. */
        say: (trigger: Trigger = "idle") =>
          setForcedLine((f) => ({ trigger, n: (f?.n ?? 0) + 1 })),
        /** Their Walker at 0: the blast and the defeat scene. */
        defeatScene: () => {
          const current = currentHardpointSave().run;
          const ended = current && endedBattle(current, "player");
          if (!ended) return;
          setEntranceStage(null);
          setBattleKey((k) => k + 1);
          setRun(ended);
        },
        /** Your Walker at 0: they gloat. */
        gloatScene: () => {
          const current = currentHardpointSave().run;
          const ended = current && endedBattle(current, "enemy");
          if (!ended) return;
          setEntranceStage(null);
          setBattleKey((k) => k + 1);
          setRun(ended);
        },
        openDeck: () => setIsDeckOpen(true),
        openHowTo: () => setIsHowToOpen(true),
        showPortraits: () => setIsGalleryOpen(true),
      }),
    [commit, setRun]
  );

  const renderRun = (current: RunState) => {
    switch (current.phase) {
      case "map":
        return (
          <RunMap
            key={`${current.seed}-${current.stage}`}
            run={current}
            onGo={handleGo}
            onViewDeck={() => setIsDeckOpen(true)}
            onTitle={handleToTitle}
          />
        );
      case "event":
        return (
          <EventScreen
            key={`${current.seed}-${current.stage}-event`}
            run={current}
            onChoose={handleEventChoice}
            onContinue={handleLeaveEvent}
          />
        );
      case "depot":
        return (
          <DepotScreen
            key={`${current.seed}-${current.stage}-depot`}
            run={current}
            onTake={handleDepot}
          />
        );
      case "battle": {
        const battle = current.battle;
        if (!battle) return null;
        const commander = foeAt(current);
        const isLast = currentNode(current)?.kind === "boss";
        return (
          <>
            <Battle
              key={`${current.seed}-${current.stage}-${epoch}-${battleKey}`}
              initial={battle}
              enemyName={commander.name}
              commander={commander}
              isChatterOn={save.settings.isChatterOn}
              forcedLine={forcedLine}
              modules={current.modules}
              isQuickEnemy={save.settings.isQuickEnemy}
              doneLabel={
                battle.winner === "player"
                  ? isLast
                    ? "Finish the run"
                    : "Pick a reward"
                  : "See your run"
              }
              onDone={handleBattleDone}
              onState={handleBattleState}
              isPaused={isHowToShown || isEntranceShown}
              onHelp={() => setIsHowToOpen(true)}
            />
            {isEntranceShown && (
              <CommanderEntrance
                key={current.stage}
                commander={commander}
                stage={current.stage}
                line={introLine(commander, battle.seed)}
                onDone={() => setEntranceStage(null)}
              />
            )}
          </>
        );
      }
      case "reward":
        return (
          <RewardPick
            key={`${current.seed}-${current.stage}`}
            run={current}
            onTake={handleTakeReward}
          />
        );
      case "module":
        return (
          <ModulePick
            key={`${current.seed}-${current.stage}-module`}
            run={current}
            onTake={handleTakeModule}
          />
        );
      case "over":
        return (
          <RunSummary
            run={current}
            best={save.best}
            onNewRun={handleNewRun}
            onTitle={handleToTitle}
          />
        );
    }
  };

  return (
    <GameShell
      className={`${hpDisplay.variable} ${HANGAR_BG}`}
      testId="hardpoint-root"
    >
      {isLocked ? (
        <TabLocked onPlayHere={takeOver} />
      ) : isRunScreen && run ? (
        renderRun(run)
      ) : (
        <TitleScreen
          isLoaded={isLoaded}
          run={run}
          best={save.best}
          notice={notice}
          isQuickEnemy={save.settings.isQuickEnemy}
          isChatterOn={save.settings.isChatterOn}
          onNewRun={handleNewRun}
          onContinue={() => setScreen("run")}
          onAbandon={() => setIsConfirmingAbandon(true)}
          onHowTo={() => setIsHowToOpen(true)}
          onToggleChatter={() => {
            const current = currentHardpointSave();
            commit({
              ...current,
              settings: {
                ...current.settings,
                isChatterOn: !current.settings.isChatterOn,
              },
            });
          }}
          onToggleQuick={() => {
            const current = currentHardpointSave();
            commit({
              ...current,
              settings: {
                ...current.settings,
                isQuickEnemy: !current.settings.isQuickEnemy,
              },
            });
          }}
        />
      )}
      {isDeckOpen && run && (
        <DeckSheet deck={run.deck} onClose={() => setIsDeckOpen(false)} />
      )}
      {isHowToShown && <HowToPlay onClose={handleCloseHowTo} />}
      {isGalleryOpen && (
        <PortraitGallery onClose={() => setIsGalleryOpen(false)} />
      )}
      {isConfirmingAbandon && (
        <ConfirmDialog
          title="Abandon this run?"
          body="Your Walker, your deck and your place on the map will be gone for good."
          confirmLabel="Abandon run"
          cancelLabel="Keep my run"
          onConfirm={() => {
            setIsConfirmingAbandon(false);
            setRun(null);
          }}
          onCancel={() => setIsConfirmingAbandon(false)}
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
