import { Ship } from "lucide-react";
import { PARTS } from "@/lib/tides-out/titanic/parts";

export interface MapMark {
  dock: { x: number; z: number };
  n: number;
  /** About where one of the lost parts is, never quite. */
  hint: { x: number; z: number } | null;
}

interface MapMarksProps {
  mark: MapMark;
  share: (v: number) => string;
}

/** The shipyard on the map, and roughly where to look next. */
export default function MapMarks({ mark, share }: MapMarksProps) {
  const put = (at: { x: number; z: number }) => (el: HTMLElement | null) => {
    el?.style.setProperty("left", share(at.x));
    el?.style.setProperty("top", share(at.z));
  };
  return (
    <>
      {mark.hint && (
        <span
          ref={put(mark.hint)}
          data-testid="part-about"
          role="img"
          aria-label="A part of the Titanic is somewhere about here"
          className="absolute size-[13%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-dashed border-[#fff3dc] bg-[#f2571a]/35 outline-[3px] outline-[#12343b] outline-dashed"
        />
      )}
      <span
        ref={put(mark.dock)}
        data-testid="shipyard"
        role="img"
        aria-label={`The shipyard, ${mark.n} of ${PARTS} parts`}
        className="absolute z-[5] flex -mt-3 -translate-x-1/4 -translate-y-full items-center gap-1 rounded-full border-4 border-[#12343b] bg-[#0b8f8a] px-2 py-0.5 text-base font-extrabold text-white tabular-nums"
      >
        <Ship className="size-5" strokeWidth={2.75} aria-hidden="true" />
        {mark.n}/{PARTS}
      </span>
    </>
  );
}
