import { FOCUS, LEGIBLE, LineIcon, PRESS, TYPE } from "./kit";

interface TopLineProps {
  name: string;
  /** "2 of 5", "Flood 3": quieter, after the name. */
  count: string;
  onOpen: () => void;
}

/** Where you are and how far. Pressed: the one sheet with everything else. */
export default function TopLine({ name, count, onOpen }: TopLineProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-testid="valley-sheet-open"
      onClick={onOpen}
      className={`pointer-events-auto flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-full px-4 fg-phone:-my-1.5 fg-phone:gap-1.5 fg-phone:px-3 text-[#f4eee0] ${LEGIBLE} ${PRESS} ${FOCUS}`}
    >
      {/* A phone says it once, then leaves the picture to the valley. */}
      <span className={`fg-hello ${TYPE.name}`} key={name}>
        {name}
      </span>
      <span className={`${TYPE.small} opacity-85`} data-testid="count">
        {count}
      </span>
      <LineIcon
        is="next"
        className="-ml-1 size-4 rotate-90 opacity-70 fg-phone:size-3.5"
      />
    </button>
  );
}
