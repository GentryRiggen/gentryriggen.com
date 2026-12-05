"use client";

import { useEffect } from "react";
import { playback } from "@/lib/shipwreck/playback";
import { SHIP_IDS, specFor } from "@/lib/shipwreck/ships";
import { torpedoHits, whatIfRealIds } from "@/lib/shipwreck/sim/run";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import NightScene from "./NightScene";
import type { SceneRuntime } from "./runtime";

interface SceneCheckProps {
  /** The runtime the test hooks read the walker from. */
  runtime?: SceneRuntime;
}

/**
 * The checking entry for the night (`/shipwreck?scene`, dev and e2e builds
 * only): the real night on the playback store, no UI. Drive it with
 * `window.__shipwreck.seek / setCamera / setXray / flyToPlace`. Add
 * `&quality=high|medium|low` to pin a tier (the frame-rate monitor is off),
 * `&ship=lusitania` for her real afternoon, `&ship=fitzgerald` for her
 * storm, `&ship=carpathia` for her summer morning, `&ship=britannic` for
 * hers, `&ship=concordia` for her January night by Giglio, `&ship=poseidon` for her wave night, `&ship=olympic` for the Hawke crash (default the Titanic's night); `&wreck=<id>` puts her in that ship's story (a crossover). A torpedo ship's hits are her real
 * run's (`torpedoHits`), as the game starts them.
 */
export default function SceneCheck({ runtime }: SceneCheckProps) {
  const params =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search);
  const pinned = params?.get("quality") ?? null;
  const asked = params?.get("ship");
  const ship: ShipId = SHIP_IDS.find((id) => id === asked) ?? "titanic";
  const askedWreck = params?.get("wreck");
  const wreck: ShipId | null = SHIP_IDS.find((id) => id === askedWreck) ?? null;

  useEffect(() => {
    const s = playback.getState();
    if (pinned === "high" || pinned === "medium" || pinned === "low")
      s.setQuality(pinned);
    const spec = specFor(ship, wreck);
    s.start(spec, spec.realNight, {
      torpedoes: torpedoHits(spec, whatIfRealIds(spec)),
    });
    s.play();
    // Checking only: compute the night in bigger chunks than the frame loop
    // (software WebGL can run at a frame a second).
    let timer: ReturnType<typeof setTimeout> | undefined;
    const chunk = () => {
      if (playback.getState().done) return;
      playback.getState().pump(40);
      timer = setTimeout(chunk, 0);
    };
    chunk();
    return () => {
      clearTimeout(timer);
      playback.getState().reset();
    };
  }, [pinned, ship, wreck]);

  return (
    <div
      data-testid="shipwreck-scene"
      // safe-area-ok: a full-bleed stage for checking the scene, no controls
      className="fixed inset-0 bg-[#02040a]"
    >
      <NightScene
        store={playback}
        autoQuality={pinned === null}
        runtime={runtime}
      />
    </div>
  );
}
