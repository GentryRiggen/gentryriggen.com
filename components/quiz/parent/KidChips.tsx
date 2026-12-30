import type { ParentKid } from "@/lib/quiz/api";
import { NAME, SIDE_BUTTON } from "./look";
import { KidDot } from "./ui";

/** The children to press, one or more of them on. */
export default function KidChips({
  label,
  kids,
  chosen,
  isOff = false,
  onPress,
}: {
  label: string;
  kids: readonly ParentKid[];
  chosen: readonly string[];
  isOff?: boolean;
  onPress: (kid: ParentKid) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {kids.map((kid) => (
        <button
          key={kid.id}
          type="button"
          aria-pressed={chosen.includes(kid.id)}
          disabled={isOff}
          onClick={() => onPress(kid)}
          className={`${SIDE_BUTTON} pl-1.5! aria-pressed:outline-2 aria-pressed:outline-current`}
        >
          <KidDot
            name={kid.name}
            color={kid.color}
            className="size-8 text-base"
          />
          <span className={NAME}>{kid.name}</span>
        </button>
      ))}
    </div>
  );
}
