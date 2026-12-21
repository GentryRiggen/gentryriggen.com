"use client";

import type { Ref } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Job } from "@/lib/wingworks/jobs/jobs";
import type { Analysis, Gauges } from "@/lib/wingworks/sim/verdict";
import { CARGO_LOOK, ISLAND_LOOK } from "../board/names";
import Icon, { VERDICT_LOOK, type IconName } from "../look/icons";
import { GLASS, GLASS_BUTTON } from "../look/palette";

export type BinState = "idle" | "ready" | "hot";

interface BuildHudProps {
  name: string;
  canUndo: boolean;
  canRedo: boolean;
  mirror: boolean;
  /** Null until the first plane has been looked at. */
  analysis: Analysis | null;
  /**
   * `analysis` is an earlier design's while this one is worked out: shown
   * dimmed, and it never holds Fly back.
   */
  settling?: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onToggleMirror: () => void;
  /** Sound on (the save's setting) and its switch. */
  sound: boolean;
  onToggleSound: () => void;
  onOpenPlanes: () => void;
  onFly: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  /** The bin: idle, "ready" while a part is held, "hot" when over it. */
  bin?: BinState;
  binRef?: Ref<HTMLDivElement>;
  /** Tapping the bin removes the selected part (when one is selected). */
  onBin?: () => void;
  canBin?: boolean;
  /**
   * A part is selected, so on a phone in portrait its bar sits above the
   * tray and Fly and the bin rise above the bar.
   */
  raised?: boolean;
  /** The delivery picked on the board (its chip sits by Fly), if any. */
  job?: Job | null;
  onClearJob?: () => void;
  /** Total stars, shown beside the board button. */
  totalStars?: number;
  onOpenBoard?: () => void;
}

const GAUGES: { key: keyof Gauges; icon: IconName; label: string }[] = [
  { key: "weight", icon: "weight", label: "Weight" },
  { key: "lift", icon: "lift", label: "Lift" },
  { key: "speed", icon: "speed", label: "Speed" },
  { key: "fuel", icon: "fuel", label: "Fuel" },
  { key: "cargo", icon: "cargo", label: "Cargo" },
];

const BAR_WIDTH = [
  "w-0",
  "w-[10%]",
  "w-[20%]",
  "w-[30%]",
  "w-[40%]",
  "w-[50%]",
  "w-[60%]",
  "w-[70%]",
  "w-[80%]",
  "w-[90%]",
  "w-full",
];

function barClass(value: number): string {
  const step = Math.round(Math.max(0, Math.min(1, value)) * 10);
  return value > 0 && step === 0 ? "w-[4%]" : BAR_WIDTH[step];
}

function VerdictChip({
  analysis,
  settling,
}: {
  analysis: Analysis | null;
  settling: boolean;
}) {
  if (!analysis) {
    return (
      <div
        data-testid="verdict-chip"
        className={`${GLASS} h-11 w-40 animate-pulse rounded-full`}
      />
    );
  }
  const { kind, good } = analysis.verdict;
  const look = VERDICT_LOOK[kind];
  return (
    <div
      data-testid="verdict-chip"
      data-verdict={kind}
      data-settling={settling || undefined}
      role="status"
      aria-busy={settling || undefined}
      className={`${GLASS} flex h-11 items-center gap-2.5 rounded-full py-1 pr-5 pl-1.5 transition-opacity duration-200 ${
        settling ? "opacity-55" : ""
      }`}
    >
      <span
        className={`grid size-8 place-items-center rounded-full ${
          good
            ? "bg-emerald-500/15 text-emerald-700"
            : "bg-amber-400/20 text-amber-700"
        }`}
      >
        <Icon name={look.icon} className="size-5" weight={2} />
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-slate-800">
        {look.caption}
      </span>
    </div>
  );
}

function GaugePanel({
  gauges,
  settling,
}: {
  gauges: Gauges | null;
  settling: boolean;
}) {
  return (
    <ul
      aria-label="How it flies"
      aria-busy={settling || undefined}
      data-testid="gauges"
      data-settling={settling || undefined}
      className={`${GLASS} pointer-events-auto flex flex-col gap-2.5 rounded-2xl px-3 py-3.5 transition-opacity portrait:flex-row portrait:gap-4 portrait:px-4 portrait:py-2.5 duration-200 ${
        settling ? "opacity-55" : ""
      }`}
    >
      {GAUGES.map((g) => {
        const value = gauges ? gauges[g.key] : 0;
        return (
          <li
            key={g.key}
            className="flex items-center gap-2.5 portrait:flex-col portrait:gap-1.5"
            aria-label={`${g.label} ${Math.round(value * 100)} percent`}
          >
            <Icon name={g.icon} className="size-5 shrink-0 text-slate-600" />
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-900/10 sm:w-20 portrait:w-9">
              <span
                className={`block h-full rounded-full transition-[width] duration-500 ${
                  g.key === "weight" ? "bg-slate-500" : "bg-[#2f7fd8]"
                } ${barClass(value)}`}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function RoundButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`${GLASS_BUTTON} grid size-12 place-items-center rounded-full`}
    >
      <Icon name={icon} className="size-[22px]" />
    </button>
  );
}

/**
 * The hangar's overlay: My Planes and the plane's name, Undo, Redo and
 * Mirror along the top, the verdict chip in the middle, picture gauges on
 * the left, and the camera buttons, the bin and the big Fly button on the
 * right. In portrait the camera buttons move up under the top bar and the
 * bin and Fly sit above the full-width tray, never over it.
 */
export default function BuildHud({
  name,
  canUndo,
  canRedo,
  mirror,
  analysis,
  settling = false,
  onUndo,
  onRedo,
  onToggleMirror,
  sound,
  onToggleSound,
  onOpenPlanes,
  onFly,
  onZoomIn,
  onZoomOut,
  onResetView,
  bin = "idle",
  binRef,
  onBin,
  canBin = false,
  raised = false,
  job = null,
  onClearJob,
  totalStars = 0,
  onOpenBoard,
}: BuildHudProps) {
  // Only this design's own answer holds Fly back: never a stale one, and
  // never the wait for one.
  const flyBlocked = analysis !== null && !settling && !analysis.verdict.canFly;
  const canFly = !flyBlocked;
  const reason = analysis ? VERDICT_LOOK[analysis.verdict.kind].reason : "";
  return (
    <>
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          onClick={onOpenPlanes}
          aria-label={`My planes: ${name}`}
          className={`${GLASS_BUTTON} pointer-events-auto flex h-12 max-w-[45%] min-w-0 sm:max-w-[calc(50%-7.5rem)] items-center gap-2.5 rounded-full pr-5 pl-1.5`}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-900/[0.06]">
            <Icon name="planes" className="size-5" />
          </span>
          <span className="truncate text-[15px] font-semibold tracking-tight text-slate-800">
            {name}
          </span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <RoundButton
            icon="undo"
            label="Undo"
            onClick={onUndo}
            disabled={!canUndo}
          />
          <RoundButton
            icon="redo"
            label="Redo"
            onClick={onRedo}
            disabled={!canRedo}
          />
          <button
            type="button"
            role="switch"
            aria-checked={mirror}
            aria-label="Mirror"
            title="Mirror"
            onClick={onToggleMirror}
            className={`grid size-12 place-items-center rounded-full transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              mirror
                ? "bg-[#2f7fd8] text-white shadow-[0_6px_20px_rgba(47,127,216,0.35)]"
                : `${GLASS} text-slate-500`
            }`}
          >
            <Icon name="mirror" className="size-[22px]" />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={sound}
            aria-label="Sound"
            title="Sound"
            data-testid="sound-toggle"
            onClick={onToggleSound}
            className={`${GLASS_BUTTON} grid size-12 place-items-center rounded-full ${
              sound ? "" : "text-slate-400"
            }`}
          >
            <Icon
              name={sound ? "sound" : "sound-off"}
              className="size-[22px]"
            />
          </button>
        </div>
      </div>

      {onOpenBoard && (
        <div
          className={`pointer-events-none absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] left-0 z-20 ${SAFE_SIDES}`}
        >
          <button
            type="button"
            onClick={onOpenBoard}
            aria-label={`Deliveries, ${totalStars} stars`}
            title="Deliveries"
            data-testid="board-button"
            className={`${GLASS_BUTTON} pointer-events-auto flex h-11 items-center gap-2 rounded-full pr-3.5 pl-3`}
          >
            <Icon name="board" className="size-5" />
            <span className="flex items-center gap-1 text-[15px] font-semibold text-slate-800">
              <Icon name="star" className="size-4 text-amber-400" />
              {totalStars}
            </span>
          </button>
        </div>
      )}

      <div
        className={`pointer-events-none absolute inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] z-20 flex justify-center sm:top-[max(0.75rem,env(safe-area-inset-top))] ${SAFE_SIDES}`}
      >
        <div className="pointer-events-auto portrait:max-sm:mr-14 portrait:max-sm:ml-24">
          <VerdictChip analysis={analysis} settling={settling} />
        </div>
      </div>

      <div
        className={`pointer-events-none absolute top-1/2 left-0 z-10 -translate-y-1/2 portrait:top-[calc(max(0.75rem,env(safe-area-inset-top))+7.25rem)] portrait:translate-y-0 ${SAFE_SIDES}`}
      >
        <GaugePanel
          gauges={analysis?.gauges ?? null}
          settling={settling || analysis === null}
        />
      </div>

      <div
        className={`pointer-events-none absolute top-1/2 right-0 z-10 flex -translate-y-1/2 flex-col gap-2 portrait:top-[calc(max(0.75rem,env(safe-area-inset-top))+4.25rem)] portrait:translate-y-0 ${SAFE_SIDES}`}
      >
        <div className="pointer-events-auto flex flex-col gap-2">
          <RoundButton icon="zoom-in" label="Zoom in" onClick={onZoomIn} />
          <RoundButton icon="zoom-out" label="Zoom out" onClick={onZoomOut} />
          <RoundButton
            icon="reset-view"
            label="Reset view"
            onClick={onResetView}
          />
        </div>
      </div>

      <div
        data-raised={raised || undefined}
        className={`pointer-events-none absolute right-0 bottom-0 z-30 flex flex-col items-end gap-3 ${SAFE_BOTTOM} ${SAFE_SIDES} ${
          // Portrait: the tray takes the full width along the bottom, so
          // the bin and Fly sit above it (and above its selection bar).
          raised
            ? "portrait:pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+15.25rem)]"
            : "portrait:pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+10.75rem)]"
        }`}
      >
        <div
          ref={binRef}
          data-testid="bin"
          data-state={bin}
          className={`pointer-events-auto rounded-2xl transition-transform duration-200 ${
            bin === "hot" ? "scale-110" : ""
          }`}
        >
          <button
            type="button"
            aria-label="Bin"
            title="Bin"
            onClick={onBin}
            disabled={!canBin && bin === "idle"}
            className={`grid size-14 place-items-center rounded-2xl transition ${
              bin === "hot"
                ? "bg-[#ff7a3d] text-white shadow-[0_8px_24px_rgba(255,122,61,0.45)]"
                : bin === "ready"
                  ? `${GLASS} text-[#e0662e] ring-2 ring-[#ff7a3d]/60`
                  : `${GLASS_BUTTON}`
            }`}
          >
            <Icon name="bin" className="size-6" />
          </button>
        </div>
        {job && (
          <div
            data-testid="job-chip"
            aria-label={`Delivery: ${CARGO_LOOK[job.cargo].name} to ${ISLAND_LOOK[job.to].name}`}
            role="group"
            className={`${GLASS} pointer-events-auto flex h-12 items-center gap-1.5 rounded-full pr-1 pl-3`}
          >
            <Icon
              name={CARGO_LOOK[job.cargo].icon}
              className="size-6 text-slate-700"
              weight={1.6}
            />
            <Icon name="arrow" className="size-4 text-slate-400" />
            <Icon
              name={ISLAND_LOOK[job.to].icon}
              className="size-6 text-[#2f7fd8]"
              weight={1.6}
            />
            <button
              type="button"
              aria-label="Clear delivery"
              title="Clear delivery"
              onClick={onClearJob}
              className="ml-0.5 grid size-10 place-items-center rounded-full text-slate-500 transition hover:bg-slate-900/5 active:scale-95 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
            >
              <Icon name="close" className="size-4" weight={2} />
            </button>
          </div>
        )}
        <div className="pointer-events-auto flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={onFly}
            disabled={!canFly}
            aria-describedby={flyBlocked ? "wingworks-fly-reason" : undefined}
            className={`flex h-16 w-32 items-center justify-center gap-2.5 rounded-2xl text-lg font-semibold tracking-tight transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:h-[72px] sm:w-36 ${
              canFly
                ? "bg-[#ff7a3d] text-white shadow-[0_10px_28px_rgba(255,122,61,0.42)] hover:bg-[#ff8a52]"
                : `${GLASS} text-slate-400`
            }`}
          >
            <Icon name="fly" className="size-7" />
            Fly
          </button>
          {flyBlocked && (
            <span
              id="wingworks-fly-reason"
              className="rounded-full bg-white/60 px-2.5 py-0.5 text-xs font-medium text-slate-600 backdrop-blur"
            >
              {reason}
            </span>
          )}
        </div>
      </div>
    </>
  );
}
