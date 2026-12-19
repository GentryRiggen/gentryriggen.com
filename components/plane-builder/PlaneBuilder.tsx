"use client";

import { useEffect, useState } from "react";
import { useCloudSave } from "@/components/account/useAccount";
import useWebGLSupport from "@/components/ship-builder/hooks/useWebGLSupport";
import UpdatePill from "@/components/update/UpdatePill";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { PLANE_BUILDER_VERSION } from "@/lib/plane-builder/version";
import {
  PLANE_BUILDER_CLOUD,
  applyPlaneBuilderAdopted,
} from "@/lib/plane-builder/cloudSave";
import { LEVELS } from "@/lib/plane-builder/levels";
import { loadProgress, saveProgress } from "@/lib/plane-builder/persist/local";
import { useDailySync } from "@/lib/plane-builder/state/dailySync";
import { useLeaderboardSync } from "@/lib/plane-builder/state/leaderboardSync";
import { usePlaneBuilderStore } from "@/lib/plane-builder/state/store";
import PlaneMusic from "./audio/PlaneMusic";
import { soundSetting } from "./audio/soundSetting";
import useSoundUnlock from "./audio/useSoundUnlock";
import useServiceWorker from "./hooks/useServiceWorker";
import GameStage from "./scene/GameStage";
import { preloadObstacleModels } from "./scene/obstacleModels";
import { preloadPropModels } from "./scene/propModels";
import { preloadPlaneModels } from "./scene/planeGlbRegistry";
import FlightHud from "./ui/FlightHud";
import FlightRewardModal from "./ui/FlightRewardModal";
import Hangar from "./ui/Hangar";
import LaunchOverlay from "./ui/LaunchOverlay";
import LevelSelect from "./ui/LevelSelect";
import SkyMap from "./ui/SkyMap";
import Steering from "./ui/Steering";
import { focusRingClass } from "./ui/styles";
import WebGLFallback from "./ui/WebGLFallback";

// A game just taken from the account is written before anything reads the
// save or the board's account (the page it replaced may have saved as it went).
applyPlaneBuilderAdopted();

const RECOVERED_NOTICE =
  "Your old save couldn't be read, so we started fresh. A copy was kept.";
const RESET_NOTICE =
  "Plane Builder 1.2 is here! Everyone starts fresh to try the new rings, fuel cans and flags.";

const BACKGROUND =
  "bg-gradient-to-b from-sky-300 to-sky-100 text-slate-900 dark:from-slate-950 dark:to-sky-950 dark:text-slate-100";

const UPDATE_PILL_WRAPPER =
  "pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4";
/** Writes the progress now, so a reload never loses the last flight. */
function saveProgressNow() {
  saveProgress(usePlaneBuilderStore.getState().progress);
}

export default function PlaneBuilder() {
  const hasWebGL = useWebGLSupport();
  const screen = usePlaneBuilderStore((s) => s.screen);
  const levelId = usePlaneBuilderStore((s) => s.levelId);
  const lastFlight = usePlaneBuilderStore((s) => s.lastFlight);
  const [notice, setNotice] = useState<string | null>(null);
  useSoundUnlock(soundSetting.useValue());
  useLeaderboardSync();
  useDailySync();
  useServiceWorker();
  useCloudSave(PLANE_BUILDER_CLOUD);
  const { isUpdateReady, update } = useGameUpdate("plane-builder", {
    saveNow: saveProgressNow,
    version: PLANE_BUILDER_VERSION,
    serviceWorker: true,
  });

  useEffect(() => {
    // Fetch the Blender plane models up front so pieces rarely show stand-ins.
    preloadPlaneModels();
    preloadPropModels();
  }, []);

  useEffect(() => {
    // Only the picked world's obstacles; the rest load if the player goes there.
    preloadObstacleModels(LEVELS[levelId].obstacles, levelId);
  }, [levelId]);

  useEffect(() => {
    const result = loadProgress();
    const store = usePlaneBuilderStore.getState();
    // The store outlives the page, so drop any screen left from a past visit.
    store.resetTransient();
    store.hydrate(result.progress);
    // localStorage is only readable after mount, so this can't be initial state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotice(
      result.reset ? RESET_NOTICE : result.recovered ? RECOVERED_NOTICE : null
    );
    // Subscribe only after hydrating, so the fresh initial progress can never
    // overwrite a real save.
    return usePlaneBuilderStore.subscribe((state, prev) => {
      if (state.progress !== prev.progress) saveProgress(state.progress);
    });
  }, []);

  if (hasWebGL === null) {
    return <div className={`h-[100dvh] w-full ${BACKGROUND}`} />;
  }
  if (!hasWebGL) {
    return (
      <div className={`h-[100dvh] w-full ${BACKGROUND}`}>
        <WebGLFallback />
      </div>
    );
  }

  const isRewardShown =
    screen === "hangar" && lastFlight !== null && !lastFlight.seen;

  return (
    <div className={`relative h-[100dvh] w-full overflow-hidden ${BACKGROUND}`}>
      <PlaneMusic />
      <div className="absolute inset-0">
        <GameStage />
      </div>
      {/* The hangar sheet runs edge to edge and pads itself. */}
      {screen === "hangar" && !isRewardShown ? <Hangar /> : null}
      {/*
       * The 3D scene fills the screen (under the notch on an iPhone home-screen
       * app), but every other control sits inside the safe area. The insets
       * are 0 where nothing covers the screen, so other devices are unchanged.
       */}
      <div
        data-safe-area
        className="pointer-events-none absolute inset-0 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
      >
        <div className="relative h-full w-full">
          {screen === "levels" ? <LevelSelect /> : null}
          {screen === "map" ? <SkyMap /> : null}
          {isRewardShown && lastFlight ? (
            <FlightRewardModal levelId={levelId} flight={lastFlight} />
          ) : null}
          {screen === "launch" ? <LaunchOverlay /> : null}
          {screen === "flight" ? (
            <>
              <Steering />
              <FlightHud />
            </>
          ) : null}
          {/* Never over the steering controls. */}
          {isUpdateReady && screen !== "flight" && screen !== "launch" ? (
            <UpdatePill
              onUpdate={update}
              testId="update-pill"
              className={UPDATE_PILL_WRAPPER}
              accentClassName="bg-amber-400 text-amber-950 hover:bg-amber-300 focus-visible:ring-amber-300"
            />
          ) : null}
          {notice ? (
            <div
              role="status"
              className="pointer-events-auto absolute inset-x-4 top-20 z-20 sm:top-24 mx-auto flex max-w-md items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 shadow dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
            >
              <p className="flex-1">{notice}</p>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className={`min-h-11 shrink-0 rounded-md px-3 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900 ${focusRingClass}`}
              >
                Dismiss
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
