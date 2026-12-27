"use client";

import { useEffect } from "react";
import { playback } from "@/lib/shipwreck/playback";
import { ramRun, ramRunOpenings } from "@/lib/shipwreck/ram/ramSpec";
import { SHIP_IDS, WRECK_IDS, specFor } from "@/lib/shipwreck/ships";
import { torpedoHits, whatIfRealIds } from "@/lib/shipwreck/sim/run";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import NightScene from "./NightScene";
import type { SceneRuntime } from "./runtime";
import { sceneLikeStory } from "./sceneParams";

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
 *
 * "Like the …": `&like=1` replays the story's own ship's sinking
 * (`createStoryReplayRunner`), `&like=0` runs her own physics (Surprise!).
 * With neither it does what the game does for a fresh player
 * (`sceneLikeStory`): "Like the …" in another ship's story, so a ship with
 * no wreck of her own (the Icon, the Legend, the Wonder) replays her
 * default story as players see it; a ship in her own story is always
 * physics.
 *
 * `&people=0` shows nobody, `&people=boats` only those in the lifeboats
 * and `&people=splash` some in the water too (the parents' choice); without
 * it everybody jumps in.
 *
 * Ram mode: `&rammer=<id>` in the Hawke crash (`&wreck=olympic`, or the
 * Olympic herself) has that ship bump into her (`&side=port`, `&stopped=1`,
 * `&hit=<compartment id>` as the ram What if; `&livery=<id>` paints the
 * rammer), e.g. `?scene&ship=titanic&wreck=olympic&rammer=fitzgerald`.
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
  const wreck: WreckId | null =
    WRECK_IDS.find((id) => id === askedWreck) ?? null;
  const askedRammer = params?.get("rammer");
  const rammer: ShipId | null =
    SHIP_IDS.find((id) => id === askedRammer) ?? null;
  const side: "port" | "starboard" =
    params?.get("side") === "port" ? "port" : "starboard";
  const stopped = params?.get("stopped") === "1";
  const hit = params?.get("hit") ?? null;
  const rammerLivery = params?.get("livery") ?? null;
  const likeStory = params ? sceneLikeStory(params, ship, wreck) : false;

  useEffect(() => {
    const s = playback.getState();
    if (pinned === "high" || pinned === "medium" || pinned === "low")
      s.setQuality(pinned);
    const spec = specFor(ship, wreck);
    // A ram run (the playback works out her holes): Hawke-crash only.
    const ram = rammer
      ? {
          kind: rammer,
          choice: {
            side,
            ...(stopped ? { stopped: true } : {}),
            ...(hit ? { hitCompartmentId: hit } : {}),
          },
          livery: rammerLivery,
        }
      : null;
    // Her holes are the ram's, as the game starts a ram run.
    const openings = ram
      ? ramRunOpenings(ramRun(ship, ram.kind, ram.choice).target)
      : spec.realNight;
    s.start(spec, openings, {
      torpedoes: torpedoHits(spec, whatIfRealIds(spec)),
      // The playback ignores it in a ram run (always physics).
      likeStory,
      ...(ram ? { ram } : {}),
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
  }, [
    pinned,
    ship,
    wreck,
    rammer,
    side,
    stopped,
    hit,
    rammerLivery,
    likeStory,
  ]);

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
        people={
          params?.get("people") === "0"
            ? "off"
            : params?.get("people") === "boats"
              ? "boats"
              : params?.get("people") === "splash"
                ? "splash"
                : "everyone"
        }
      />
    </div>
  );
}
