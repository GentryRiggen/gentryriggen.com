import type { OpeningPlace } from "@/lib/hardpoint/walker/origin";
import { openingArt } from "../../art/art";
import Picture from "../../art/Picture";

interface PlaceProps {
  place: OpeningPlace;
  className?: string;
}

/** One painted place of the opening, tall or wide by the screen. */
export default function Place({ place, className = "" }: PlaceProps) {
  return (
    <>
      <Picture
        src={openingArt(place, false)}
        width={1080}
        height={1920}
        isLazy
        className={`absolute inset-0 h-full w-full object-cover landscape:hidden ${className}`}
      />
      <Picture
        src={openingArt(place, true)}
        width={1920}
        height={1080}
        isLazy
        className={`absolute inset-0 h-full w-full object-cover portrait:hidden ${className}`}
      />
    </>
  );
}
