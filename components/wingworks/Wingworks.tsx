"use client";

import { useEffect, useRef, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { installWingworksHooks } from "@/lib/wingworks/testHooks";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";
import SoundProvider from "./audio/SoundProvider";
import { JOBS } from "@/lib/wingworks/jobs/jobs";
import DeliveryBoard from "./board/DeliveryBoard";
import Flight from "./flight/Flight";
import Hangar from "./hangar/Hangar";
import SaveNotice from "./SaveNotice";
import TabLocked from "./TabLocked";
import useWingworksStore from "./useWingworksStore";

export type Screen = "hangar" | "board" | "flight";

/**
 * Where the update card sits: bottom centre, and in flight lifted clear of
 * the clever buttons (72 px over the safe bottom edge, CleverButtons) so it
 * never covers them on a phone or an iPad in portrait.
 */
export const UPDATE_PLACE: Record<Screen, string> = {
  hangar:
    "pointer-events-none fixed inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4",
  board:
    "pointer-events-none fixed inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4",
  flight:
    "pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.5rem)] z-50 flex justify-center px-4",
};

/** Wingworks' root: the hangar, and free flight with the plane built there. */
export default function Wingworks() {
  const [screen, setScreen] = useState<Screen>("hangar");
  const store = useWingworksStore();
  const [hidden, setHidden] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const job = store.job ? (JOBS.find((j) => j.id === store.job) ?? null) : null;
  const { isUpdateReady, update } = useGameUpdate("wingworks", {
    saveNow: store.saveNow,
    version: WINGWORKS_VERSION,
  });
  // Dev and e2e builds only: the one test hook, always reading the latest.
  const live = useRef({ store, screen });
  useEffect(() => {
    live.current = { store, screen };
  });
  useEffect(
    () =>
      installWingworksHooks({
        state: () => {
          const { store: s, screen: sc } = live.current;
          return {
            screen: sc,
            job: s.job,
            stars: { ...s.save.stars },
            found: [...s.save.found],
            planeId: s.design.id,
            name: s.design.name,
            parts: s.design.parts.map((p) => ({
              uid: p.uid,
              part: p.part,
              parent: p.parent,
            })),
            planes: s.save.planes.length,
            sound: s.save.settings.sound,
            mirror: s.save.settings.mirror,
            canUndo: s.history.past.length > 0,
          };
        },
        place: (part, owner, socket) =>
          live.current.store.place(part, owner, socket),
        remove: (uid) => live.current.store.remove(uid),
        undo: () => live.current.store.undo(),
        rename: (name) => {
          const { store: s } = live.current;
          s.renamePlane(s.design.id, name);
        },
        fly: () => {
          live.current.store.saveNow();
          setScreen("flight");
        },
        hangar: () => setScreen("hangar"),
        setJob: (id) => live.current.store.setJob(id),
      }),
    []
  );
  useVisibilityPause({
    onHidden: () => setHidden(true),
    onVisible: () => setHidden(false),
  });

  return (
    <SoundProvider enabled={store.save.settings.sound}>
      <GameShell
        className="bg-[#cfe3f1] font-sans text-slate-800 antialiased"
        testId="wingworks"
      >
        <main data-screen={screen} className="relative h-full w-full">
          {!store.ready ? (
            // The save is read on the device after the first paint: a calm
            // sky until then, so the hangar (and analyse) only ever sees the
            // real plane.
            <div
              data-testid="wingworks-waiting"
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#b9d8ee] to-[#e6eef2]"
            />
          ) : store.locked ? (
            <TabLocked onTakeOver={store.takeOver} />
          ) : screen === "flight" ? (
            <Flight
              design={store.design}
              job={job}
              best={job ? (store.save.stars[job.id] ?? 0) : 0}
              found={store.save.found}
              onRecordJob={store.recordJob}
              onFound={store.recordFound}
              paused={hidden}
              reducedMotion={reducedMotion}
              onBack={() => setScreen("hangar")}
              onBoard={() => setScreen("board")}
            />
          ) : screen === "board" ? (
            <DeliveryBoard
              stars={store.save.stars}
              totalStars={store.totalStars}
              picked={store.job}
              onPick={(id) => {
                store.setJob(id);
                setScreen("hangar");
              }}
              onBack={() => setScreen("hangar")}
            />
          ) : (
            <Hangar
              store={store}
              paused={hidden}
              reducedMotion={reducedMotion}
              onFly={() => {
                store.saveNow();
                setScreen("flight");
              }}
              onBoard={() => setScreen("board")}
            />
          )}
          {store.ready && !store.locked && (
            <SaveNotice show={store.saveFailed} />
          )}
        </main>
        {isUpdateReady && store.ready && !store.locked && (
          <UpdatePill
            onUpdate={update}
            testId="wingworks-update"
            title="Update ready"
            className={UPDATE_PLACE[screen]}
            accentClassName="bg-sky-600 text-white focus-visible:ring-sky-300"
          />
        )}
      </GameShell>
    </SoundProvider>
  );
}
