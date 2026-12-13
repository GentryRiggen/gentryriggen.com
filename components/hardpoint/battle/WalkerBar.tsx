import { DISPLAY } from "../styles";
import type { Fx } from "./fx";
import FxLayer from "./FxLayer";
import type { Preview } from "./targeting";

interface WalkerBarProps {
  label: string;
  hull: number;
  max: number;
  isEnemy: boolean;
  /** Glows as a target (bombard, or the gun ready to pick). */
  isTarget: boolean;
  isActive?: boolean;
  isDimmed?: boolean;
  preview: Preview | null;
  fx: Fx[];
  onTap: () => void;
  placeRef: (el: HTMLElement | null) => void;
  testId: string;
}

/** Bar widths in 5% steps, written out so Tailwind keeps every class. */
const WIDTHS = [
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
] as const;

/** The nearest 5% step, never empty while any hull is left. */
export function hullWidth(percent: number): string {
  const step = Math.round(percent / 5);
  return WIDTHS[percent > 0 ? Math.max(1, step) : 0];
}

/** A Command Walker's hull bar. The enemy's is a bombard target. */
export default function WalkerBar({
  label,
  hull,
  max,
  isEnemy,
  isTarget,
  isActive = false,
  isDimmed = false,
  preview,
  fx,
  onTap,
  placeRef,
  testId,
}: WalkerBarProps) {
  const percent = Math.max(0, Math.min(100, (hull / max) * 100));
  const isHit = fx.some((f) => f.kind === "hit");
  const fill =
    percent > 50
      ? isEnemy
        ? "bg-gradient-to-r from-[#b91c1c] to-[#ef4444]"
        : "bg-gradient-to-r from-[#d97706] to-[#ffc145]"
      : percent > 25
        ? "bg-gradient-to-r from-[#c2410c] to-[#f97316]"
        : "bg-gradient-to-r from-[#7f1d1d] to-[#dc2626]";
  return (
    <button
      ref={placeRef}
      type="button"
      data-testid={testId}
      aria-label={`${label}: ${hull} of ${max} hull${isTarget ? ", target" : ""}`}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`relative flex min-h-16 min-w-0 flex-1 touch-manipulation flex-col justify-center gap-1 rounded-xl border-2 bg-[#1a232d] px-3 text-left transition-opacity focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
        isEnemy ? "border-[#7f1d1d]" : "border-[#7c4204]"
      } ${isTarget ? "hp-target" : ""} ${isActive ? "hp-ready" : ""} ${
        isDimmed ? "opacity-50" : ""
      } ${isHit ? "hp-shake" : ""}`}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span
          className={`${DISPLAY} truncate text-xs font-bold tracking-wide uppercase ${
            isEnemy ? "text-[#fca5a5]" : "text-[#ffc145]"
          }`}
        >
          {label}
        </span>
        <span
          className={`${DISPLAY} text-base leading-none font-bold text-[#e6edf0]`}
        >
          {hull}
          <span className="text-xs opacity-60">/{max}</span>
        </span>
      </span>
      <span className="block h-3 overflow-hidden rounded-full bg-[#0b0f14] ring-1 ring-black/60">
        <span
          className={`block h-full rounded-full transition-[width] duration-500 ${fill} ${hullWidth(percent)}`}
        />
      </span>
      {preview && (
        <span className="hp-pop pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-[#0b0f14]/60">
          <span
            className={`${DISPLAY} text-2xl font-bold text-[#fca5a5] drop-shadow-[0_2px_0_#000]`}
          >
            {preview.main}
          </span>
        </span>
      )}
      <FxLayer fx={fx} />
    </button>
  );
}
