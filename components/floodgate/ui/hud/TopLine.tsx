import { FOCUS, LEGIBLE, LineIcon, PRESS, TYPE } from "./kit";
import TownLine from "./TownLine";

interface TopLineProps {
  name: string;
  /** How many live here: under the name, with the way to the next milestone. */
  folk: number | null;
  /** "Flood 3": quieter, after the name. */
  count: string;
  onOpen: () => void;
}

/** Where you are and how far. Pressed: the one sheet with everything else. */
export default function TopLine({ name, folk, count, onOpen }: TopLineProps) {
  const isTown = folk !== null;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-testid="valley-sheet-open"
      onClick={onOpen}
      className={`pointer-events-auto flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-4 fg-phone:-my-1.5 fg-phone:flex-row fg-phone:gap-1.5 fg-phone:px-3 text-[#f4eee0] ${isTown ? "flex-col gap-1.5" : "gap-2.5"} ${LEGIBLE} ${PRESS} ${FOCUS}`}
    >
      {/* A phone says it once, then leaves the picture to the valley. */}
      <span className={`fg-hello ${TYPE.name}`} key={name}>
        {name}
      </span>
      <span className="flex items-center gap-2.5 fg-phone:gap-1.5">
        {isTown ? (
          <TownLine key={name} folk={folk} />
        ) : (
          <span className={`${TYPE.small} opacity-85`} data-testid="count">
            {count}
          </span>
        )}
        <LineIcon
          is="next"
          className="-ml-1 size-4 rotate-90 opacity-70 fg-phone:size-3.5"
        />
      </span>
    </button>
  );
}
