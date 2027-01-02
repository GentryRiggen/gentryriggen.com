import { KEY, KEY_WORD } from "../../ui/style";
import type { View } from "../engine/Stage";
import { EyeSign, HouseSign } from "./signs";

interface ViewKeyProps {
  view: View;
  onView: (view: View) => void;
}

/**
 * From outside, or through your own eyes: one tap, and always in the same
 * corner, whoever you are. It shows the one you would get.
 */
export default function ViewKey({ view, onView }: ViewKeyProps) {
  const isOut = view === "out";
  const Sign = isOut ? EyeSign : HouseSign;
  return (
    <button
      type="button"
      data-testid="view"
      data-view={view}
      aria-label={isOut ? "Look through your eyes" : "See the whole house"}
      onClick={() => onView(isOut ? "eyes" : "out")}
      className={`${KEY} pointer-events-auto`}
    >
      <Sign className="size-9" />
      <span className={KEY_WORD}>{isOut ? "My eyes" : "House"}</span>
    </button>
  );
}
