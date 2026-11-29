"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";
import type { roomWaterTargets } from "@/lib/shipwreck/interior";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { walkPlaces, type WalkPlace } from "@/lib/shipwreck/walk";
import {
  requestWalkPlace,
  type SceneRuntime,
} from "@/components/shipwreck/scene/runtime";
import Icon, { type IconName } from "./Icon";
import { entryContextNow } from "./placesContext";
import { FOCUS, PANEL } from "./styles";

/** A place's picture (the data names it; the HUD draws it). */
const PLACE_ICON: Record<WalkPlace["icon"], IconName> = {
  staircase: "staircase",
  bed: "bed",
  bunk: "bunk",
  corridor: "corridor",
  atrium: "atrium-lift",
  stateroom: "stateroom",
  "low-cabin": "low-cabin",
  theatre: "theatre",
  "kids-club": "kids-club",
  bow: "bow",
  stern: "stern",
  lifeboats: "lifeboat",
  pool: "pool",
  deck: "corridor",
  ballroom: "dome",
};

/**
 * Where it sits: above the stick on a tall screen; on a short landscape
 * screen (a phone on its side) beside the stick's buttons instead, so it
 * never reaches the top bar, the clock card or Fly.
 */
const WHERE =
  "left-[max(1rem,env(safe-area-inset-left))] bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+23.75rem)] sm:bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+17.25rem)] sm:[@media(max-height:460px)]:bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+7.5rem)] sm:[@media(max-height:460px)]:left-[calc(max(1rem,env(safe-area-inset-left))+21.5rem)]";

const ROOM = `border-amber-300/40 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25`;
const SPOT = `border-sky-300/40 bg-sky-400/15 text-sky-200 hover:bg-sky-400/25`;

interface PlacesPanelProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  target: ReturnType<typeof roomWaterTargets>;
  onClose: () => void;
  /** A place was picked and requested (the dark wipe starts). */
  onPlaced: () => void;
}

/**
 * The Places panel: a picture button for each room and deck spot she lets
 * you stand in now (words only in the label). The list follows the night
 * while open; a tap checks the place is still open before it stands the
 * walker there (the same `requestWalkPlace` the camera picker's rooms use).
 */
export default function PlacesPanel({
  store,
  runtime,
  spec,
  target,
  onClose,
  onPlaced,
}: PlacesPanelProps) {
  // Redrawn every half minute of the night while open, not every frame.
  const slot = useStore(store, (s) => Math.floor(s.t / 30));
  const track = useStore(store, (s) => s.track);
  const places = useMemo(() => {
    const ctx = entryContextNow(store, spec, target);
    return ctx ? walkPlaces(spec.id, ctx) : [];
    // `slot` and `track` stand for the night's time and run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, spec, target, slot, track]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Nothing to pick (the night moved on): close rather than show it empty.
  useEffect(() => {
    if (places.length === 0) onClose();
  }, [places.length, onClose]);

  const pick = (place: WalkPlace) => {
    onClose();
    // Still open now (the night may have moved on since the panel drew)?
    const ctx = entryContextNow(store, spec, target);
    const now = ctx && walkPlaces(spec.id, ctx).find((p) => p.id === place.id);
    if (!now) return;
    requestWalkPlace(runtime, now.area, now.at[0], now.at[1], now.yaw);
    onPlaced();
  };

  if (places.length === 0) return null;
  return (
    <div
      data-testid="shipwreck-places-panel"
      role="group"
      aria-label="Places"
      className={`pointer-events-auto absolute grid grid-cols-4 gap-2 p-2 sm:[@media(max-height:460px)]:grid-cols-3 ${PANEL} ${WHERE}`}
    >
      {places.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-label={`Go to: ${p.label}`}
          data-testid={`shipwreck-place-${p.id}`}
          data-walk-control
          onClick={() => pick(p)}
          className={`grid size-14 touch-manipulation place-items-center rounded-xl border active:scale-95 ${
            p.inside ? ROOM : SPOT
          } ${FOCUS}`}
        >
          <Icon name={PLACE_ICON[p.icon]} className="size-9" />
        </button>
      ))}
    </div>
  );
}
