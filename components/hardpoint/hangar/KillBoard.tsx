import {
  type CommanderId,
  OPPONENTS,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import type { WinLoss } from "@/lib/hardpoint/match";
import { hasTrophy, TROPHIES } from "@/lib/hardpoint/walker/trophies";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import { MUTED } from "../menu/look";
import { DISPLAY } from "../styles";

interface KillBoardProps {
  vs: Readonly<Record<CommanderId, WinLoss>>;
}

/**
 * The kill board (0.80.0, in place of wearing a trophy): a stencilled plate
 * with a mark for each of the ten commanders. Beat one once and their mark
 * is filled in: their emblem, their name and the part you took. The rest
 * are blank outlines. Read from the records, nothing stored; static.
 */
export default function KillBoard({ vs }: KillBoardProps) {
  const beaten = OPPONENTS.filter((c) => hasTrophy(vs, c.id)).length;
  return (
    <section
      aria-labelledby="hp-kill-board-title"
      data-testid="hp-kill-board"
      data-beaten={beaten}
      className="mt-3 rounded-[4px] border border-white/20 bg-[#0a1017]/60 p-2.5 backdrop-blur-sm hp-big:p-3.5"
    >
      <h3
        id="hp-kill-board-title"
        className={`${DISPLAY} flex items-baseline justify-between text-xs font-semibold tracking-[0.22em] text-[#c3cad4] uppercase hp-big:text-sm`}
      >
        Kill board
        <span className="tracking-normal tabular-nums">
          {beaten}/{OPPONENTS.length}
        </span>
      </h3>
      <ol className="mt-2 grid grid-cols-5 gap-1 hp-big:gap-2">
        {OPPONENTS.map((commander) => {
          const { id, faction } = commander;
          const isBeaten = hasTrophy(vs, id);
          const name = surnameOf(commander);
          const part = TROPHIES[id].name;
          return (
            <li
              key={id}
              data-testid={`hp-kill-${id}`}
              data-beaten={isBeaten}
              className={`flex min-h-[3.6rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-[3px] border px-px py-1 text-center hp-big:min-h-20 ${
                isBeaten
                  ? `${factionStyle(faction).border} bg-white/[0.07]`
                  : "border-dashed border-white/20"
              }`}
            >
              <span className="sr-only">
                {isBeaten ? `${name}, ${part}` : "Not beaten yet"}
              </span>
              {isBeaten && (
                <>
                  <FactionEmblem
                    faction={faction}
                    className="size-4 hp-big:size-5"
                  />
                  <span
                    aria-hidden="true"
                    className={`${DISPLAY} block w-full truncate text-[13px] leading-tight font-semibold text-white hp-big:text-base`}
                  >
                    {name}
                  </span>
                  <span
                    aria-hidden="true"
                    // Two lines, hyphenated, rather than cut short in a 375px column.
                    className={`line-clamp-2 block w-full hyphens-auto break-words text-[10px] leading-tight tracking-tight hp-big:text-xs hp-big:tracking-normal ${MUTED}`}
                  >
                    {part}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
