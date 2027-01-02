import { KEY, KEY_WORD } from "../../ui/style";
import { WholeSign } from "./signs";

interface WholeKeyProps {
  /** What all of it is called: "room", "museum". */
  place: string;
  /** In the room: outside already there is nothing to press. */
  isIn: boolean;
  onOut: () => void;
}

/**
 * Out again, to where all of it is seen. In the bottom left corner whoever you
 * are, as in the house that is cut open, and it keeps its room when it has
 * gone, so that nothing beside it moves.
 */
export default function WholeKey({ place, isIn, onOut }: WholeKeyProps) {
  return (
    <button
      type="button"
      data-testid="go-out"
      aria-label={`See the whole ${place}`}
      onClick={onOut}
      className={`${KEY} ${isIn ? "pointer-events-auto" : "invisible"} flex-none`}
    >
      <WholeSign className="size-8" />
      <span className={KEY_WORD}>Whole {place}</span>
    </button>
  );
}
