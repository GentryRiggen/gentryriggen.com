import type { FindId, Goal } from "@/lib/floodgate/types";
import { enamel, FOCUS, Rim } from "./kit";
import { FindIcon, GoalIcon } from "./placeIcons";

const GOAL_NAMES: Record<Goal["drawn"], string> = {
  wheel: "The mill",
  fountain: "The fountain",
  pond: "The pond",
  field: "The field",
  oasis: "The oasis",
  moat: "The moat",
  lamp: "The lighthouse",
  steps: "The steps",
  rockpool: "The rock pool",
};

/** What the beat sees of the goals and the finds, for the signs. */
export interface PlacesView {
  /** `part`: in twentieths, so the signs aren't drawn again every beat. */
  readonly goals: readonly { readonly goal: Goal; readonly part: number }[];
  readonly finds: readonly { readonly id: FindId; readonly isFound: boolean }[];
}

/** A round sign with a picture on it, filling up from below. */
function GoalSign({
  goal,
  part,
  onLook,
}: {
  goal: Goal;
  part: number;
  onLook: () => void;
}) {
  const isDone = part >= 1;
  const top = 48 - part * 48;
  const id = `fg-goal-${goal.id}`;
  return (
    <button
      type="button"
      aria-label={`${GOAL_NAMES[goal.drawn]}, ${isDone ? "awake" : "thirsty"}. Look at it`}
      data-testid={`goal-${goal.id}`}
      data-part={part}
      onClick={onLook}
      className={`pointer-events-auto relative size-13 shrink-0 touch-manipulation overflow-hidden rounded-full active:scale-95 sm:size-16 short:size-13 ${enamel("blue")} ${FOCUS} ${isDone ? "ring-[3px] ring-[#f2bf55]" : ""}`}
    >
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 size-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5cc3f2" />
            <stop offset="1" stopColor="#1f86cf" />
          </linearGradient>
        </defs>
        <path d="M0 0h48v48H0z" fill="#071a3d" opacity=".5" />
        {part > 0 && (
          <path
            d={`M0 ${top}q6-4 12 0t12 0 12 0 12 0V48H0z`}
            fill={`url(#${id})`}
          />
        )}
      </svg>
      <Rim className="inset-0.5" />
      <GoalIcon
        drawn={goal.drawn}
        className="absolute inset-[19%] size-[62%]"
      />
    </button>
  );
}

interface PlacesProps {
  view: PlacesView;
  /** Hold it! has no thirsty places. */
  hasGoals: boolean;
  onLook: (goal: Goal) => void;
  onFinds: () => void;
}

/** What there is to do here: the thirsty places, and what lies buried. */
export default function Places({
  view,
  hasGoals,
  onLook,
  onFinds,
}: PlacesProps) {
  const found = view.finds.filter((f) => f.isFound).length;
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {hasGoals &&
        view.goals.map(({ goal, part }) => (
          <GoalSign
            key={goal.id}
            goal={goal}
            part={part}
            onLook={() => onLook(goal)}
          />
        ))}
      <button
        type="button"
        aria-label={`Buried things: ${found} of ${view.finds.length} found. Open the book`}
        data-testid="open-finds"
        onClick={onFinds}
        className={`pointer-events-auto relative flex h-13 touch-manipulation items-center gap-1 rounded-full px-3 active:scale-95 sm:h-14 sm:gap-1.5 sm:px-4 short:h-13 ${enamel("blue")} ${FOCUS}`}
      >
        <Rim className="inset-0.5" />
        {view.finds.map(({ id, isFound }) => (
          <span
            key={id}
            data-found={isFound}
            className={
              isFound
                ? "text-[#ffd36b]"
                : "text-[#061634] drop-shadow-[0_1px_0_rgba(248,244,231,.35)]"
            }
          >
            <FindIcon id={id} className="size-7 sm:size-8.5 short:size-7" />
          </span>
        ))}
      </button>
    </div>
  );
}
