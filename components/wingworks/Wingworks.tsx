"use client";

import { useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";
import FlightSoon from "./FlightSoon";
import Hangar from "./hangar/Hangar";
import TabLocked from "./TabLocked";
import useWingworksStore from "./useWingworksStore";

export type Screen = "hangar" | "flight";

/** Wingworks' root: the hangar (flight comes in the next build). */
export default function Wingworks() {
  const [screen, setScreen] = useState<Screen>("hangar");
  const store = useWingworksStore();
  const [hidden, setHidden] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const { isUpdateReady, update } = useGameUpdate("wingworks", {
    saveNow: store.saveNow,
    version: WINGWORKS_VERSION,
  });
  useVisibilityPause({
    onHidden: () => setHidden(true),
    onVisible: () => setHidden(false),
  });

  return (
    <GameShell
      className="bg-[#cfe3f1] font-sans text-slate-800 antialiased"
      testId="wingworks"
    >
      <main data-screen={screen} className="relative h-full w-full">
        {store.locked ? (
          <TabLocked onTakeOver={store.takeOver} />
        ) : screen === "flight" ? (
          <FlightSoon onBack={() => setScreen("hangar")} />
        ) : (
          <Hangar
            store={store}
            paused={hidden}
            reducedMotion={reducedMotion}
            onFly={() => {
              store.saveNow();
              setScreen("flight");
            }}
          />
        )}
      </main>
      {isUpdateReady && !store.locked && (
        <UpdatePill
          onUpdate={update}
          testId="wingworks-update"
          title="Update ready"
          className="pointer-events-none fixed inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
          accentClassName="bg-sky-600 text-white focus-visible:ring-sky-300"
        />
      )}
    </GameShell>
  );
}
