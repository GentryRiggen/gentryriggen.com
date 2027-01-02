import type { ReactNode } from "react";
import { TEXT } from "../../ui/style";
import type { Exposure } from "../engine/booth";
import Circled from "./Circled";

export interface Snap {
  id: string;
  photo: Exposure;
  words: string;
  /** Beside the words. */
  more?: ReactNode;
}

interface SnapsProps {
  of: readonly Snap[];
  /** The ring is being drawn round whoever it is about. */
  isOn: boolean;
  /** There is more under them than a row of buttons. */
  isOver?: boolean;
}

/** One photo or two, side by side, with a few words on each. */
export default function Snaps({ of, isOn, isOver }: SnapsProps) {
  return (
    <div className="flex items-center justify-center gap-7 portrait:flex-col portrait:gap-4">
      {of.map(({ id, photo, words, more }, i) => (
        <figure
          key={id}
          data-testid={`snap-${id}`}
          className={`w-[min(42vw,calc((100dvh-17rem)*1.2))] bg-[#f6ecd7] p-2 text-[#3a2418] shadow-[0_18px_50px_rgba(0,0,0,.6)] portrait:w-[min(84vw,calc((100dvh-20rem)*.58))] ${isOver ? "short:w-[min(36vw,calc((100dvh-15rem)*1.2))]" : "short:w-[min(36vw,calc((100dvh-11rem)*1.2))]"} ${i ? "rotate-1" : "-rotate-2"}`}
        >
          <div className="relative overflow-hidden bg-[#1b1420]">
            {/* eslint-disable-next-line @next/next/no-img-element -- taken just now, in the game */}
            <img
              src={photo.picture}
              alt=""
              className="block aspect-4/3 w-full"
            />
            <Circled photo={photo} isOn={isOn} />
          </div>
          <figcaption
            className={`flex items-center justify-between gap-2 px-1 pt-2 text-xl leading-tight max-sm:text-lg short:text-base ${TEXT}`}
          >
            {words}
            {more}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
