import type { Offer } from "@/lib/floodgate/types";
import {
  BoonIcon,
  CREAM,
  DEEP_GLASS,
  FOCUS,
  LEGIBLE,
  LineIcon,
  PersonIcon,
  Press,
  PRESS,
  TYPE,
} from "./kit";
import { BOON_NAMES } from "./names";
import { PLACES } from "./yearWords";

interface PlacesProps {
  offers: readonly Offer[];
  /** The one being looked at. */
  chosen: number | null;
  onChoose: (n: number) => void;
  onBuild: () => void;
  /** The narrator's words say it already. */
  isSaid: boolean;
}

/** Where shall the next ones live? Press one to go and see, then build. */
export default function Places({
  offers,
  chosen,
  onChoose,
  onBuild,
  isSaid,
}: PlacesProps) {
  return (
    <div
      role="group"
      aria-label="Where shall they build?"
      data-testid="places"
      className="fg-rise flex flex-col items-center gap-3 text-[#f4eee0] fg-phone:gap-2"
    >
      {chosen === null ? (
        !isSaid && (
          <p
            className={`flex min-h-12 items-center ${TYPE.words} ${LEGIBLE} fg-phone:min-h-11`}
          >
            Where shall they build?
          </p>
        )
      ) : (
        <Press tone="loud" testId="build-here" isFirst onClick={onBuild}>
          Build here
          <LineIcon is="next" className="size-5" />
        </Press>
      )}
      <div
        className={`pointer-events-auto flex rounded-[1.75rem] p-1.5 fg-phone:rounded-3xl fg-phone:p-1 ${DEEP_GLASS}`}
      >
        {offers.map(({ folk, risk, boon }, n) => (
          <button
            key={`${boon}-${risk}-${n}`}
            type="button"
            data-testid={`place-${n}`}
            data-risk={risk}
            aria-pressed={chosen === n}
            onClick={() => onChoose(n)}
            className={`flex w-48 cursor-pointer flex-col items-center gap-1.5 rounded-3xl px-2 py-3 text-center fg-phone:w-[min(7.4rem,calc((100vw-2.25rem)/3))] fg-phone:gap-1 fg-phone:rounded-[1.25rem] fg-phone:px-1 fg-phone:py-2 ${chosen === n ? CREAM : ""} ${PRESS} ${FOCUS}`}
          >
            <span className={`${TYPE.line} whitespace-nowrap`}>
              {PLACES[risk]}
            </span>
            <span className="flex items-center gap-1 text-2xl leading-none font-bold fg-phone:text-xl">
              +{folk}
              <PersonIcon className="size-5 fg-phone:size-4" />
              <span className="sr-only">move in</span>
            </span>
            <span
              className={`flex items-center gap-1.5 ${TYPE.small} fg-phone:flex-col fg-phone:gap-0.5`}
            >
              <BoonIcon id={boon} className="size-6 shrink-0" />
              {BOON_NAMES[boon]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
