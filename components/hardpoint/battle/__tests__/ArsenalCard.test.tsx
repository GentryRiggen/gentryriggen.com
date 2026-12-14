import { render, screen } from "@testing-library/react";
import { ARSENAL, isArsenal } from "@/lib/hardpoint/battle/cards";
import type { CardId } from "@/lib/hardpoint/battle/types";
import CardFace from "../CardFace";
import type { CardSize } from "../MechCard";

const UNIQUE: readonly CardId[] = Object.values(ARSENAL).flat();
const SIZES: readonly CardSize[] = ["hand", "board", "large"];

describe("Arsenal card faces", () => {
  it.each(UNIQUE)("draws %s with its art, foil and mark", (id) => {
    for (const size of SIZES) {
      const { container, unmount } = render(
        <CardFace unit={id} size={size} owner={null} />
      );
      // Its own art: a drawing, not an empty svg.
      const art = container.querySelectorAll("svg[viewBox='0 0 64 48'] *");
      expect(art.length).toBeGreaterThan(10);
      expect(screen.getByTestId("hp-arsenal-mark")).toBeInTheDocument();
      expect(container.querySelector("[data-arsenal]")).not.toBeNull();
      unmount();
    }
  });

  it("leaves ordinary cards plain", () => {
    const plain: readonly CardId[] = ["bulwark", "scout", "emp", "scan"];
    for (const id of plain) {
      expect(isArsenal(id)).toBe(false);
      const { container, unmount } = render(<CardFace unit={id} />);
      expect(screen.queryByTestId("hp-arsenal-mark")).toBeNull();
      expect(container.querySelector("[data-arsenal]")).toBeNull();
      unmount();
    }
  });
});
