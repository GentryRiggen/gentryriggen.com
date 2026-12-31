import type { Progress } from "@/lib/floodgate/progress";
import { VALLEY_IDS, type Mode, type ValleyId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { DISPLAY, enamel, FOCUS, Rim, Screw } from "./kit";
import Picture from "./Picture";
import { DamIcon, FindIcon, GoalIcon } from "./placeIcons";
import { valleyPicture } from "./pictures";
import Sheet from "./Sheet";

/** Until its picture is there: its own sky and ground. */
const SCENE: Record<ValleyId, string> = {
  creek:
    "bg-[linear-gradient(180deg,#a9cde0_0_45%,#7d9a4c_45%_70%,#6b4a2f_70%)]",
  canyon:
    "bg-[linear-gradient(180deg,#f0cfa0_0_45%,#c4623a_45%_70%,#94482a_70%)]",
  volcano:
    "bg-[linear-gradient(180deg,#8fb7c4_0_45%,#4a3a34_45%_70%,#e8622a_70%_74%,#33302f_74%)]",
  beach:
    "bg-[linear-gradient(180deg,#a9d8e8_0_45%,#e2c58d_45%_70%,#3f9fb8_70%)]",
};

interface ValleysProps {
  mode: Mode;
  progress: Progress;
  onPick: (valley: ValleyId) => void;
  onClose: () => void;
}

/** Four plates, all open. In Hold it! they say how far you got. */
export default function Valleys({
  mode,
  progress,
  onPick,
  onClose,
}: ValleysProps) {
  return (
    <Sheet
      title={mode === "hold" ? "Hold it!" : "Valleys"}
      onClose={onClose}
      testId="valleys-page"
    >
      <ul className="mx-auto grid h-full max-w-6xl auto-rows-fr grid-cols-1 gap-3 sm:gap-5 min-[700px]:grid-cols-2 short:!grid-cols-4 short:gap-3">
        {VALLEY_IDS.map((id) => {
          const { name, goals, finds } = VALLEYS[id];
          const done = progress.goals[id] ?? [];
          const held = progress.held[id] ?? 0;
          return (
            <li key={id} className="min-h-36 short:min-h-0">
              <button
                type="button"
                data-testid={`valley-${id}`}
                onClick={() => onPick(id)}
                className={`relative flex size-full touch-manipulation flex-col rounded-[14px] p-2.5 text-left active:brightness-90 sm:p-3.5 ${enamel("blue")} ${FOCUS}`}
              >
                <Rim className="inset-1" />
                <Picture
                  src={valleyPicture(id)}
                  className="min-h-0 w-full flex-1 rounded-lg shadow-[inset_0_0_0_2px_rgba(7,26,61,.6)]"
                >
                  <span className={`absolute inset-0 ${SCENE[id]}`} />
                </Picture>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-2 pt-2 pb-0.5 sm:px-4 sm:pt-3 short:px-1 short:pt-1.5">
                  <Screw className="bottom-3 left-2 hidden sm:block short:hidden" />
                  <Screw className="right-2 bottom-3 hidden sm:block short:hidden" />
                  <span
                    className={`${DISPLAY} flex-1 text-3xl leading-none whitespace-nowrap sm:text-[2.6rem] short:basis-full short:text-2xl`}
                  >
                    {name}
                  </span>
                  {mode === "hold" ? (
                    <span
                      className={`${DISPLAY} flex items-center gap-1.5 text-3xl leading-none text-[#ffd36b] sm:text-4xl short:text-2xl`}
                      aria-label={
                        held ? `Best: ${held} floods held` : "Not held yet"
                      }
                    >
                      <DamIcon className="size-8 sm:size-10 short:size-6" />
                      {held || "–"}
                    </span>
                  ) : (
                    <span
                      className="flex items-center gap-1 sm:gap-1.5"
                      role="img"
                      aria-label={`${goals.filter((g) => done.includes(g.id)).length} of ${goals.length} places awake, ${finds.filter((f) => progress.finds.includes(f.id)).length} of ${finds.length} things found`}
                    >
                      {goals.map((g) => (
                        <span
                          key={g.id}
                          className={`grid size-7 place-items-center rounded-full border-2 sm:size-8 short:size-6 ${done.includes(g.id) ? "border-[#f8f4e7] bg-[#2f9fde]" : "border-[#f8f4e7]/45 bg-[#071a3d]/70 opacity-70"}`}
                        >
                          <GoalIcon drawn={g.drawn} className="size-[68%]" />
                        </span>
                      ))}
                      {finds.map((f) => (
                        <FindIcon
                          key={f.id}
                          id={f.id}
                          className={`size-6 sm:size-7 short:size-5 ${progress.finds.includes(f.id) ? "text-[#ffd36b]" : "text-[#061634]"}`}
                        />
                      ))}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
