import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "./styles";
import { HEADING, MUTED } from "./menu/look";

interface TabLockedProps {
  /**
   * Not sure yet the other tab is alive (0.65.2): usually it is this page's
   * own last life, so nothing is said while that is checked.
   */
  isChecking?: boolean;
  onPlayHere: () => void;
}

/** Shown when another tab is playing, so two tabs never save over each other. */
export default function TabLocked({
  isChecking = false,
  onPlayHere,
}: TabLockedProps) {
  if (isChecking)
    return <div data-testid="hp-tab-checking" className="h-full" />;
  return (
    <div
      role="alert"
      data-testid="hp-tab-locked"
      className={`flex h-full flex-col items-center justify-center px-4 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="hp-land flex w-full max-w-md flex-col gap-4">
        <h1 className={`${HEADING} text-5xl md:text-6xl`}>
          Hardpoint is open in another tab
        </h1>
        <p className={`text-base leading-relaxed ${MUTED}`}>
          Only one tab can command your Walker at a time, so your battle never
          gets mixed up.
        </p>
        <button
          type="button"
          data-testid="hp-play-here"
          onClick={onPlayHere}
          className={`${AMBER_BUTTON} ${DISPLAY} mt-4 min-h-14 w-full text-[1.75rem] font-semibold`}
        >
          Play here
        </button>
      </div>
    </div>
  );
}
