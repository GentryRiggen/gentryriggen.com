import { WholeGlyph } from "../../ui/Glyphs";
import { KEY, KEY_WORD } from "../../ui/style";

/** Under Leave, whatever is in the bottom corner. */
const UNDER_LEAVE =
  "max-sm:absolute max-sm:left-1 max-sm:bottom-[calc(100dvh-8rem-env(safe-area-inset-top))]";

interface WholeKeyProps {
  /** What all of it is called: "house", "museum". */
  place: string;
  /** In the room: outside already there is nothing to press. */
  isIn: boolean;
  onOut: () => void;
}

/**
 * Out again, to where all of it is seen. In the bottom left corner whoever you
 * are, above whatever else is there, and under Leave on a phone held upright: as
 * in the house that is cut open (ui/Controls.tsx).
 */
export default function WholeKey({ place, isIn, onOut }: WholeKeyProps) {
  return (
    <button
      type="button"
      data-testid="go-out"
      aria-label={`See the whole ${place}`}
      onClick={onOut}
      className={`${KEY} ${isIn ? "pointer-events-auto" : "invisible"} w-auto! min-w-15 flex-none px-1 ${UNDER_LEAVE}`}
    >
      <WholeGlyph className="size-7" />
      <span className={KEY_WORD}>Whole {place}</span>
    </button>
  );
}
