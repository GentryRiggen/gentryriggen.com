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
import WantIcon from "./WantIcon";
import { needOf, whoOf } from "./yearWords";

interface PlacesProps {
  offers: readonly Offer[];
  /** The one being looked at. */
  chosen: number | null;
  onChoose: (n: number) => void;
  onBuild: () => void;
  /** The narrator's words say it already. */
  isSaid: boolean;
}

/** Who shall move in? Press one to go and see, then have them build. */
export default function Places({
  offers,
  chosen,
  onChoose,
  onBuild,
  isSaid,
}: PlacesProps) {
  const offer = chosen === null ? null : offers[chosen];
  return (
    <div
      role="group"
      aria-label="Who moves in?"
      data-testid="places"
      className="fg-rise flex flex-col items-center gap-3 text-[#f4eee0] fg-phone:gap-2"
    >
      {!offer ? (
        !isSaid && (
          <p
            className={`flex min-h-12 items-center ${TYPE.words} ${LEGIBLE} fg-phone:min-h-11`}
          >
            Who moves in?
          </p>
        )
      ) : (
        <>
          <p
            data-testid="place-need"
            className={`flex items-center gap-2 ${TYPE.words} ${LEGIBLE}`}
          >
            {needOf(offer)}
            <span className="flex items-center gap-1.5 opacity-85">
              <span aria-hidden="true">+</span>
              <BoonIcon id={offer.boon} className="size-5 shrink-0" />
              {BOON_NAMES[offer.boon]}
            </span>
          </p>
          <Press tone="loud" testId="build-here" isFirst onClick={onBuild}>
            Build here
            <LineIcon is="next" className="size-5" />
          </Press>
        </>
      )}
      <div
        className={`pointer-events-auto flex rounded-[1.75rem] p-1.5 fg-phone:rounded-3xl fg-phone:p-1 ${DEEP_GLASS}`}
      >
        {offers.map((one, n) => (
          <button
            key={`${one.want ?? one.thing}-${n}`}
            type="button"
            data-testid={`place-${n}`}
            data-want={one.want ?? "dry"}
            aria-pressed={chosen === n}
            onClick={() => onChoose(n)}
            className={`flex w-40 cursor-pointer flex-col items-center gap-1 rounded-3xl px-2 py-2.5 text-center fg-phone:w-[min(7.4rem,calc((100vw-2.25rem)/3))] fg-phone:gap-0.5 fg-phone:rounded-[1.25rem] fg-phone:px-1 fg-phone:py-1.5 ${chosen === n ? CREAM : ""} ${PRESS} ${FOCUS}`}
          >
            <WantIcon id={one.want} className="size-7 fg-phone:size-6" />
            <span className={`${TYPE.line} whitespace-nowrap`}>
              {whoOf(one)}
            </span>
            <span
              className={`flex items-center gap-1 ${TYPE.small} leading-none`}
            >
              +{one.folk}
              <PersonIcon className="size-3.5" />
              <span className="sr-only">move in, and bring</span>
              <BoonIcon id={one.boon} className="ml-1.5 size-5 shrink-0" />
              <span className="sr-only">{BOON_NAMES[one.boon]}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
