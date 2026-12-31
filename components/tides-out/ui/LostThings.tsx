import { Volume2 } from "lucide-react";
import { SECRETS } from "@/lib/tides-out/garage";
import { SEA_IDS } from "@/lib/tides-out/ids";
import type { Progress } from "@/lib/tides-out/progress";
import type { RegionId } from "@/lib/tides-out/regions";
import { SEAS } from "@/lib/tides-out/seas";
import { secretPicture } from "../pictures";
import TitanicRow from "../titanic/TitanicRow";
import { DISPLAY, FOCUS } from "./kit";

interface LostThingsProps {
  progress: Progress;
  /** Where she is: its things come first. */
  region: RegionId;
  onSay: (text: string) => void;
}

/** What is hidden in each sea: a clue till it's found, a fact after. */
export default function LostThings({
  progress,
  region,
  onSay,
}: LostThingsProps) {
  const seas = SEA_IDS.filter((x) => x === region).concat(
    SEA_IDS.filter((x) => x !== region)
  );
  return (
    <>
      <TitanicRow mending={progress.titanic} onSay={onSay} />
      <p className="mb-4 text-lg leading-snug font-medium sm:text-xl">
        Four things are lost in every sea. They&apos;re never in the same place
        twice. Honk when you think you&apos;re close!
      </p>
      {seas.map((id) => (
        <section key={id} className="mb-6">
          <h3 className={`${DISPLAY} mb-2 text-2xl text-[#0b7f7b]`}>
            {SEAS[id].name}
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {SEAS[id].secrets.map((h) => {
              const isFound = progress.secrets.includes(h.id);
              const { name, fact } = SECRETS[h.id];
              const text = isFound ? fact : h.clue;
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    data-testid={`lost-${h.id}`}
                    data-found={isFound}
                    onClick={() => onSay(isFound ? `${name}. ${text}` : text)}
                    className={`flex w-full touch-manipulation items-center gap-3 rounded-2xl border-4 border-[#12343b] p-3 text-left ${isFound ? "bg-[#ffe3a6]" : "bg-[#fffaf0]"} ${FOCUS}`}
                  >
                    {isFound ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={secretPicture(h.id)}
                        alt=""
                        width={96}
                        height={96}
                        className="size-20 shrink-0"
                      />
                    ) : (
                      <span
                        className={`${DISPLAY} grid size-20 shrink-0 place-items-center rounded-full bg-[#12343b] text-4xl text-[#ffb52e]`}
                      >
                        ?
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-xl leading-tight font-extrabold">
                        {isFound ? name : "Still lost"}
                      </span>
                      <span className="block text-lg leading-snug font-medium">
                        {text}
                      </span>
                    </span>
                    <Volume2
                      className="size-6 shrink-0 text-[#d8430c]"
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
