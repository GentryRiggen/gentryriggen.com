"use client";

import { useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import UpdatePill from "@/components/update/UpdatePill";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";

export type Screen = "hangar" | "flight";

/** Wingworks' root. Placeholder hangar for now; later releases fill it in. */
export default function Wingworks() {
  const [screen] = useState<Screen>("hangar");
  const { isUpdateReady, update } = useGameUpdate("wingworks", {
    // Nothing is saved yet.
    saveNow: () => {},
    version: WINGWORKS_VERSION,
  });

  return (
    <GameShell className="bg-sky-200 text-slate-800" testId="wingworks">
      <main
        data-screen={screen}
        className={`grid h-full place-items-center ${SAFE_INSETS}`}
      >
        <h1 className="text-4xl font-semibold tracking-wide">Wingworks</h1>
      </main>
      {isUpdateReady && (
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
