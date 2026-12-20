import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon from "./look/icons";
import { GLASS } from "./look/palette";

interface TabLockedProps {
  onTakeOver: () => void;
}

/** Shown when another tab is building, so two tabs never save over each other. */
export default function TabLocked({ onTakeOver }: TabLockedProps) {
  return (
    <div
      role="alert"
      data-testid="tab-locked"
      className={`flex h-full flex-col items-center justify-center bg-gradient-to-b from-[#9cc6ea] to-[#e6eff6] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${GLASS} flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl p-8 text-center`}
      >
        <span className="grid size-16 place-items-center rounded-full bg-[#2f7fd8]/10 text-[#2f7fd8]">
          <Icon name="planes" className="size-8" />
        </span>
        <h1 className="text-xl font-semibold tracking-tight text-slate-800">
          Wingworks is open in another tab
        </h1>
        <p className="text-sm text-slate-600">
          One tab builds at a time, so nothing gets mixed up.
        </p>
        <button
          type="button"
          onClick={onTakeOver}
          className="mt-1 h-12 rounded-full bg-[#2f7fd8] px-7 text-base font-semibold text-white shadow-[0_8px_22px_rgba(47,127,216,0.35)] transition active:scale-95"
        >
          Build here
        </button>
      </div>
    </div>
  );
}
