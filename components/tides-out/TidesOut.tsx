"use client";

/** A stand-in until the game itself lands. */
import { useCloudSave } from "@/components/account/useAccount";
import GameShell from "@/components/game-kit/GameShell";
import { useGameServiceWorker } from "@/components/game-kit/useGameServiceWorker";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import UpdatePill from "@/components/update/UpdatePill";
import { TIDES_OUT_CLOUD } from "@/lib/tides-out/cloudSave";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";
import { readProgress, reloadProgress, writeProgress } from "./progressStore";

export default function TidesOut() {
  const { isUpdateReady, update } = useGameUpdate("tides-out", {
    saveNow: () => writeProgress(readProgress()),
    version: TIDES_OUT_VERSION,
    serviceWorker: true,
  });
  useCloudSave(TIDES_OUT_CLOUD, { reload: reloadProgress });
  useGameServiceWorker("tides-out");

  return (
    <GameShell>
      <main data-ready="true" className="p-8">
        <h1>Tide&apos;s Out</h1>
      </main>
      {isUpdateReady && (
        <UpdatePill
          onUpdate={update}
          testId="tides-out-update"
          title="Update ready"
          accentClassName="bg-[#f2571a] text-white focus-visible:ring-orange-200"
        />
      )}
    </GameShell>
  );
}
