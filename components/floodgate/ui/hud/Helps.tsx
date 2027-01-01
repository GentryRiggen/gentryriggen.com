import type { BoonId } from "@/lib/floodgate/types";
import { BoonIcon, DEEP_GLASS, FOCUS, LEGIBLE, PRESS, TYPE } from "./kit";
import { BOON_NAMES } from "./names";

/** Hold it!: what the town sends after a flood. One of the three. */
export default function Helps({
  offer,
  onTake,
}: {
  offer: readonly BoonId[];
  onTake: (id: BoonId) => void;
}) {
  return (
    <div
      role="group"
      aria-label="The town sends help. Pick one"
      data-testid="helps"
      className="fg-rise flex flex-col items-center gap-4 text-[#f4eee0] fg-phone:gap-3"
    >
      <p className={`${TYPE.words} ${LEGIBLE}`}>
        The town sends help. Pick one.
      </p>
      <div className="flex gap-4 fg-phone:gap-2">
        {offer.map((id) => (
          <button
            key={id}
            type="button"
            data-testid={`help-${id}`}
            onClick={() => onTake(id)}
            className={`pointer-events-auto flex h-52 w-40 cursor-pointer flex-col items-center justify-between rounded-[1.75rem] px-3 pt-7 pb-5 fg-phone:h-26 fg-phone:w-[min(6.25rem,calc((100vw-2.5rem)/3))] fg-phone:rounded-2xl fg-phone:px-1.5 fg-phone:pt-3 fg-phone:pb-2.5 ${DEEP_GLASS} ${PRESS} ${FOCUS}`}
          >
            <BoonIcon
              id={id}
              className="size-24 stroke-[1.3] fg-phone:size-12 fg-phone:stroke-[1.7]"
            />
            <span className={`${TYPE.line} text-center text-balance`}>
              {BOON_NAMES[id]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
