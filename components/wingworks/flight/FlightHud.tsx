"use client";

import { useStore } from "zustand";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { CleverKind } from "@/lib/wingworks/parts/catalog";
import Icon from "../look/icons";
import { GLASS, GLASS_BUTTON } from "../look/palette";
import CleverButtons from "./CleverButtons";
import MiniMap from "./MiniMap";
import type { HudStore } from "./track";

/** Fuel bar widths in steps of 5% (Tailwind needs whole class names). */
const FUEL_WIDTH = [
  "w-0",
  "w-[5%]",
  "w-[10%]",
  "w-[15%]",
  "w-[20%]",
  "w-[25%]",
  "w-[30%]",
  "w-[35%]",
  "w-[40%]",
  "w-[45%]",
  "w-[50%]",
  "w-[55%]",
  "w-[60%]",
  "w-[65%]",
  "w-[70%]",
  "w-[75%]",
  "w-[80%]",
  "w-[85%]",
  "w-[90%]",
  "w-[95%]",
  "w-full",
];

/** Green, then orange under 30%, red under 12%. */
export function fuelColour(fuel: number): string {
  if (fuel < 0.12) return "bg-[#ef4f43]";
  if (fuel < 0.3) return "bg-[#ff9a3d]";
  return "bg-[#3fbf6a]";
}

function fuelWidth(fuel: number): string {
  const f = Math.max(0, Math.min(1, fuel));
  const step = Math.round(f * 20);
  return f > 0 && step === 0 ? FUEL_WIDTH[1] : FUEL_WIDTH[step];
}

function FuelBar({ hud }: { hud: HudStore }) {
  // Five-percent steps, so the bar re-renders only when it visibly moves.
  const fuel = useStore(hud, (s) => Math.round(s.fuel * 20) / 20);
  const low = fuel < 0.12;
  return (
    <div
      data-testid="flight-fuel"
      role="meter"
      aria-label="Fuel"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fuel * 100)}
      className={`${GLASS} flex h-11 items-center gap-2.5 rounded-full pr-4 pl-2.5`}
    >
      <Icon
        name="fuel"
        className={`size-5 ${low ? "text-[#ef4f43]" : "text-slate-600"}`}
        weight={2}
      />
      <span className="h-2.5 w-12 overflow-hidden rounded-full bg-slate-900/10 min-[480px]:w-28 sm:w-40">
        <span
          className={`block h-full rounded-full transition-[width,background-color] duration-300 ${fuelColour(
            fuel
          )} ${fuelWidth(fuel)}`}
        />
      </span>
    </div>
  );
}

interface FlightHudProps {
  hud: HudStore;
  far: boolean;
  /** The end card is up: only the map and fuel stay. */
  ended: boolean;
  /** The plane's clever parts (`cleverKinds`): their buttons. */
  kinds: readonly CleverKind[];
  onClever: (kind: CleverKind) => void;
  onToggleFar: () => void;
  onBack: () => void;
}

function Clever({
  hud,
  kinds,
  onPress,
}: {
  hud: HudStore;
  kinds: readonly CleverKind[];
  onPress: (kind: CleverKind) => void;
}) {
  const state = useStore(hud, (s) => s.clever);
  return <CleverButtons kinds={kinds} state={state} onPress={onPress} />;
}

/**
 * The flight's few controls on frosted glass: back to the hangar (top
 * left), fuel (top centre), the map and the far view (top right), and the
 * clever parts' buttons (bottom right) until the flight ends.
 */
export default function FlightHud({
  hud,
  far,
  ended,
  kinds,
  onClever,
  onToggleFar,
  onBack,
}: FlightHudProps) {
  return (
    <>
      {!ended && <Clever hud={hud} kinds={kinds} onPress={onClever} />}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to hangar"
          className={`${GLASS_BUTTON} pointer-events-auto flex h-12 items-center gap-2 rounded-full pr-5 pl-2 transition-opacity duration-300 ${
            ended ? "invisible opacity-0" : ""
          }`}
        >
          <span className="grid size-9 place-items-center rounded-full bg-slate-900/[0.06]">
            <Icon name="back" className="size-5" weight={2.2} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-slate-800">
            Hangar
          </span>
        </button>
        <div className="absolute inset-x-0 top-0 flex justify-center pt-[max(0.75rem,env(safe-area-inset-top))]">
          <FuelBar hud={hud} />
        </div>
        <div className="flex flex-col items-end gap-2">
          <MiniMap hud={hud} />
          <button
            type="button"
            onClick={onToggleFar}
            aria-pressed={far}
            aria-label={far ? "Close view" : "Far view"}
            className={`${GLASS_BUTTON} pointer-events-auto grid size-12 place-items-center rounded-full transition-opacity duration-300 ${
              ended ? "invisible opacity-0" : ""
            }`}
          >
            <Icon name={far ? "view-near" : "view-far"} className="size-6" />
          </button>
        </div>
      </div>
    </>
  );
}
