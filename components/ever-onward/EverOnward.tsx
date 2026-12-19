"use client";

import { useEffect, useState } from "react";
import { hasStartedUniverse } from "@/lib/ever-onward/engine/progress";
import useTitleMusic from "./audio/useTitleMusic";
import GameScreen from "./game/GameScreen";
import { useGame } from "./game/useGame";
import Hub from "./Hub";
import { hubTitleScore } from "./universes";
import StartScreen from "./start/StartScreen";
import UpdatePill from "@/components/update/UpdatePill";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { EVER_ONWARD_VERSION } from "@/lib/ever-onward/version";
import useBlockPinchZoom from "./useBlockPinchZoom";
import scrollToTop from "./scrollToTop";
import { isTester } from "@/lib/ever-onward/test/tester";
import CloudInvite from "@/components/account/CloudInvite";
import { useCloudSave } from "@/components/account/useAccount";
import { EVER_ONWARD_CLOUD } from "@/lib/ever-onward/cloudSave";

export default function EverOnward() {
  useBlockPinchZoom();
  const game = useGame();
  const { isUpdateReady, update } = useGameUpdate("ever-onward", {
    saveNow: game.saveNow,
    version: EVER_ONWARD_VERSION,
  });
  const [isOnStartScreen, setIsOnStartScreen] = useState(true);
  // Read on the client after load (localStorage), so the server render matches.
  const [canTest, setCanTest] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanTest(isTester());
  }, []);
  const { save, def, universe } = game;
  // The account keeps this save; never a newer build's, which this one
  // only reads around.
  useCloudSave(EVER_ONWARD_CLOUD, { isPlaying: !!save && !game.hasNewerSave });
  // Back at the hub, start at the top rather than where the game was scrolled.
  const isInGame = !!def;
  useEffect(() => {
    if (!isInGame) scrollToTop();
  }, [isInGame]);
  // The title theme plays on the start screen and the hub, not in a universe.
  useTitleMusic(
    !!save && !def,
    save && !isOnStartScreen ? hubTitleScore(save) : undefined
  );

  if (!save) {
    return (
      <div
        role="status"
        className="grid min-h-dvh place-items-center bg-slate-950 text-slate-400"
      >
        Loading…
      </div>
    );
  }

  const startedIds = Object.entries(save.universes)
    .filter(([, saved]) => hasStartedUniverse(saved))
    .map(([id]) => id);

  // Only when the player taps: never reload in the middle of play.
  return (
    <>
      {def && universe ? (
        <GameScreen
          key={def.id}
          def={def}
          universe={universe}
          overlay={game.overlay}
          onTap={game.tap}
          onBuy={game.buyUpgrade}
          onAction={game.doAction}
          onGreet={game.greet}
          onChooseLantern={game.chooseLantern}
          onBuyEmber={game.buyEmberUpgrade}
          onDismissEmberTip={game.dismissEmberTip}
          onRestart={game.restart}
          onStartOver={game.startOver}
          onStep={game.stepTo}
          onToggleArtifact={game.toggleArtifact}
          onLeave={game.leave}
          onReplaceSave={game.replaceSave}
          currentSave={save}
          onDismissOverlay={game.dismissOverlay}
          testMode={
            canTest
              ? {
                  speed: game.test?.speed ?? null,
                  isJumping: game.isJumping,
                  onJump: game.jumpTo,
                  onJumpMap: game.jumpToMap,
                  onSpeed: game.setTestSpeed,
                  onExit: game.exitTest,
                }
              : undefined
          }
        />
      ) : isOnStartScreen ? (
        <StartScreen
          hasSave={startedIds.length > 0}
          startedIds={startedIds}
          save={save}
          onStart={() => setIsOnStartScreen(false)}
        />
      ) : (
        <Hub
          save={save}
          isRecovered={game.recovered}
          onPlay={game.open}
          testMode={
            canTest
              ? {
                  isJumping: game.isJumping,
                  onJump: game.jumpTo,
                  onJumpMap: game.jumpToMap,
                }
              : undefined
          }
        />
      )}
      <CloudInvite
        game="ever-onward"
        // Back at the hub after the first universe finished.
        isDue={
          !def &&
          !isOnStartScreen &&
          Object.values(save.universes).some((u) => u.completions > 0)
        }
        message="Sign in to keep your universes safe on any device."
      />
      {(isUpdateReady || game.hasNewerSave) && (
        <UpdatePill
          onUpdate={update}
          testId="eo-update"
          title="Update ready ✨"
          accentClassName="bg-amber-300 text-slate-950 hover:bg-amber-200 focus-visible:ring-amber-300"
        />
      )}
    </>
  );
}
