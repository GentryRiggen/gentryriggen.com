import type { YearsView } from "../views";
import { FOCUS, LEGIBLE, LineIcon, PersonIcon, PRESS, TYPE } from "./kit";
import WantIcon from "./WantIcon";
import { FLOODS, WANTS } from "./yearWords";

interface YearsTopProps {
  name: string;
  years: YearsView;
  onOpen: () => void;
}

/** The town, its year, and the two things to know before the lever: what is
 * coming, and who wants some of it. */
export default function YearsTop({ name, years, onOpen }: YearsTopProps) {
  const { year, folk, flood, wants, stage, homes } = years;
  const isOver = stage === "grow" || stage === "end";
  const { name: coming, icon } = FLOODS[flood];
  const newest = wants.find((want) => want.isNew);
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-testid="valley-sheet-open"
      onClick={onOpen}
      className={`pointer-events-auto flex min-h-11 max-w-[calc(100vw-8.5rem)] cursor-pointer flex-col items-center gap-1 rounded-3xl px-4 text-[#f4eee0] fg-phone:gap-0.5 fg-phone:px-2 ${LEGIBLE} ${PRESS} ${FOCUS}`}
    >
      <span className="flex items-baseline gap-3 fg-phone:gap-2">
        <span className={TYPE.name}>{name}</span>
        {stage !== "end" && (
          <span
            className={`${TYPE.small} whitespace-nowrap`}
            data-testid="year"
          >
            Year {year}
          </span>
        )}
        <span
          className={`flex items-center gap-1 self-center ${TYPE.small}`}
          data-testid="folk"
          data-homes={homes.length}
        >
          <PersonIcon className="size-3.5" />
          {folk}
          <span className="sr-only">live here</span>
          <LineIcon is="next" className="ml-1 size-3.5 rotate-90 opacity-70" />
        </span>
      </span>
      {!isOver && (
        <span
          className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 fg-phone:gap-x-3 ${TYPE.small}`}
        >
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <LineIcon is={icon} className="size-5 fg-phone:size-4" />
            {coming}
          </span>
          <span
            data-testid="year-wants"
            data-n={wants.length}
            className="flex items-center gap-1.5 whitespace-nowrap"
          >
            {wants.map(({ id, isMet }) => (
              <span
                key={id}
                role="img"
                aria-label={`${WANTS[id].ask}${isMet ? ": done" : ""}`}
                data-met={isMet}
                className={
                  isMet ? "text-[#7cc4dc] transition-colors" : undefined
                }
              >
                <WantIcon id={id} className="size-5 fg-phone:size-4" />
              </span>
            ))}
            {newest &&
              wants.length < 4 &&
              stage === "build" &&
              WANTS[newest.id].ask}
          </span>
        </span>
      )}
    </button>
  );
}
