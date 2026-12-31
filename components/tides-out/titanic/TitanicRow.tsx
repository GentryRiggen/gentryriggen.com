import type { Mending } from "@/lib/tides-out/titanic/mending";
import {
  PART_IDS,
  PART_KINDS,
  PARTS,
  TITANIC_WORDS,
} from "@/lib/tides-out/titanic/parts";
import { DISPLAY, FOCUS } from "../ui/kit";
import PartIcon from "./PartIcon";

interface TitanicRowProps {
  mending: Mending;
  onSay: (text: string) => void;
}

/** Twelve shapes that fill in as they come home. */
export default function TitanicRow({ mending, onSay }: TitanicRowProps) {
  return (
    <section className="mb-6" data-testid="titanic-row">
      <h3 className={`${DISPLAY} mb-2 text-2xl text-[#0b7f7b]`}>
        Mend the Titanic{" "}
        <span className="tabular-nums">
          {mending.parts.length}/{PARTS}
        </span>
      </h3>
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {PART_IDS.map((id) => {
          const isOn = mending.parts.includes(id);
          const { name, fact } = PART_KINDS[id];
          return (
            <li key={id}>
              <button
                type="button"
                data-testid={`part-${id}`}
                data-found={isOn}
                aria-label={isOn ? name : `${name}, still lost`}
                onClick={() => onSay(isOn ? fact : TITANIC_WORDS.honk)}
                className={`grid aspect-square w-full touch-manipulation place-items-center rounded-2xl border-4 ${isOn ? "border-[#12343b] bg-[#ffb52e] text-[#12343b]" : "border-dashed border-[#12343b]/50 bg-[#fffaf0] text-[#12343b]/25"} ${FOCUS}`}
              >
                <PartIcon id={id} className="size-3/5" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
