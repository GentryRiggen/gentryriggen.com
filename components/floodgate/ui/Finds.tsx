import { VALLEY_IDS, type FindId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { captionOf } from "@/lib/floodgate/voice/lines";
import { DISPLAY, enamel, FOCUS, Rim } from "./kit";
import Picture from "./Picture";
import { FindIcon } from "./placeIcons";
import { findPicture } from "./pictures";
import Sheet from "./Sheet";

/** "A pharaoh! They were buried with snacks." is its name, then its line. */
export function findWords(id: FindId): { name: string; line: string } {
  const text = captionOf(`find-${id}`);
  const at = text.indexOf("! ");
  return { name: text.slice(0, at), line: text.slice(at + 2) };
}

interface FindsProps {
  found: readonly FindId[];
  onSay: (id: FindId) => void;
  onClose: () => void;
}

/** Everything buried in the four valleys; a tap has it told again. */
export default function Finds({ found, onSay, onClose }: FindsProps) {
  return (
    <Sheet title="Finds" onClose={onClose} testId="finds-page">
      <ul className="mx-auto grid max-w-6xl auto-rows-fr grid-cols-2 gap-3 pb-2 min-[700px]:grid-cols-3 min-[1000px]:grid-cols-4 sm:gap-4 short:!grid-cols-4">
        {VALLEY_IDS.flatMap((valley) =>
          VALLEYS[valley].finds.map(({ id }) => {
            if (!found.includes(id))
              return (
                <li
                  key={id}
                  data-testid={`find-${id}`}
                  data-found="false"
                  className="relative flex flex-col items-center justify-center gap-2 rounded-[14px] bg-[#123a80] px-2 py-5 text-center"
                >
                  <Rim className="inset-1 !opacity-25" />
                  <FindIcon
                    id={id}
                    className="size-20 text-[#05142f] drop-shadow-[0_1px_0_rgba(248,244,231,.3)] sm:size-24 short:size-16"
                  />
                  <span className="text-lg leading-tight text-[#b9d2ee]">
                    <span className="sr-only">Not found yet: </span>
                    {VALLEYS[valley].name}
                  </span>
                </li>
              );
            const { name, line } = findWords(id);
            return (
              <li key={id} data-testid={`find-${id}`} data-found="true">
                <button
                  type="button"
                  onClick={() => onSay(id)}
                  className={`relative flex size-full touch-manipulation flex-col items-stretch gap-2 rounded-[14px] p-3 text-left active:brightness-90 ${enamel("blue")} ${FOCUS}`}
                >
                  <Rim className="inset-1" />
                  <Picture
                    src={findPicture(id)}
                    className="aspect-[4/3] w-full rounded-lg bg-[#071a3d]/60 short:aspect-[2/1]"
                  >
                    <FindIcon
                      id={id}
                      className="absolute inset-0 m-auto size-[62%] text-[#ffd36b]"
                    />
                  </Picture>
                  <span className="px-1.5 pb-1">
                    <span
                      className={`${DISPLAY} block text-2xl leading-none sm:text-3xl`}
                    >
                      {name}
                    </span>
                    <span className="mt-1 block text-base leading-tight sm:text-lg">
                      {line}
                    </span>
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </Sheet>
  );
}
