import {
  AMBER_BUTTON,
  DISPLAY,
  PANEL,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "./styles";

interface TabLockedProps {
  onPlayHere: () => void;
}

/** Shown when another tab is playing, so two tabs never save over each other. */
export default function TabLocked({ onPlayHere }: TabLockedProps) {
  return (
    <div
      role="alert"
      data-testid="hp-tab-locked"
      className={`flex h-full flex-col items-center justify-center px-4 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${PANEL} hp-pop flex w-full max-w-md flex-col items-center gap-5 p-7 text-center`}
      >
        <span
          aria-hidden="true"
          className="grid h-16 w-24 grid-cols-2 gap-2 rounded-[4px] border border-[#dfe6f2]/50 p-2"
        >
          <span className="rounded-[4px] border border-dashed border-[#dfe6f2]/60" />
          <span className="rounded-[4px] bg-[#ffd400]" />
        </span>
        <h1
          className={`${DISPLAY} text-3xl leading-tight font-bold text-[#ffd400]`}
        >
          Hardpoint is open in another tab
        </h1>
        <p className="text-lg font-semibold text-[#eef2f7]/85">
          Only one tab can command your Walker at a time, so your battle never
          gets mixed up.
        </p>
        <button
          type="button"
          data-testid="hp-play-here"
          onClick={onPlayHere}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-10 text-xl font-bold`}
        >
          Play here
        </button>
      </div>
    </div>
  );
}
