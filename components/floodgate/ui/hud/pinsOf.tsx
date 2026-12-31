import type { Goal, Session, Valley } from "@/lib/floodgate/types";
import { GoalIcon, LineIcon } from "./kit";
import { goalName } from "./names";
import type { Pin } from "./Pins";

const ICON = "relative size-6";

/** How tall what stands there is, so the pin's foot is on top of it. */
const TALL: Record<Goal["drawn"], number> = {
  wheel: 6,
  fountain: 4,
  pond: 0.5,
  field: 1,
  oasis: 4,
  moat: 5,
  lamp: 10,
  steps: 1,
  rockpool: 0.5,
};

const pinOf = (goal: Goal): Pin => ({
  id: goal.id,
  x: goal.x,
  z: goal.z,
  up: TALL[goal.drawn],
  label: `${goalName(goal)}, thirsty`,
  icon: <GoalIcon drawn={goal.drawn} className={ICON} />,
  part: (s) => {
    const now = s.goals.find((g) => g.goal.id === goal.id);
    // Short of full until it is really awake.
    return !now ? null : now.isDone ? 1 : Math.min(0.97, now.part);
  },
});

/** The thirsty places; or in a dare, only what it is about. */
export function pinsOf(s: Session): readonly Pin[] {
  const { valley, mode, dare } = s;
  if (mode === "play") return valley.goals.map(pinOf);
  if (!dare) return [];
  return [...wanted(valley, s), ...spoiled(s)];
}

function wanted(valley: Valley, s: Session): Pin[] {
  return s.dare!.dare.wants.flatMap((want, i): Pin[] => {
    const part = (now: Session) => now.dare?.parts[i] ?? 0;
    if (want.kind === "goal") {
      const goal = valley.goals.find((g) => g.id === want.id);
      return goal ? [{ ...pinOf(goal), part }] : [];
    }
    const at =
      want.kind === "fill"
        ? want.at
        : want.kind === "carry" && want.to !== "edge"
          ? want.to
          : null;
    if (!at) return [];
    return [
      {
        id: `want-${i}`,
        x: at.x,
        z: at.z,
        up: 1,
        label: want.kind === "fill" ? "Fill this" : "Bring it here",
        icon: (
          <LineIcon
            is={want.kind === "fill" ? "drop" : "down"}
            className={ICON}
          />
        ),
        part,
      },
    ];
  });
}

/** What has to stay dry. */
const spoiled = (s: Session): Pin[] =>
  (s.dare!.dare.mustnt ?? []).flatMap((m, i): Pin[] =>
    m.kind === "wet"
      ? [
          {
            id: `dry-${i}`,
            x: m.at.x,
            z: m.at.z,
            up: 4,
            label:
              m.of === "lava"
                ? `Keep the lava off the ${m.name}`
                : `Keep the ${m.name} dry`,
            icon: <LineIcon is="house" className={ICON} />,
            part: () => null,
          },
        ]
      : []
  );
