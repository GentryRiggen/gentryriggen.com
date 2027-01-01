import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { BUG_SAFARI_MENU } from "@/components/bug-safari/menuLook";
import { GAMES } from "@/components/designs/design1/games";
import { FLOODGATE_MENU } from "@/components/floodgate/menuLook";
import { HARDPOINT_MENU } from "@/components/hardpoint/menuLook";
import { PLANE_BUILDER_MENU } from "@/components/plane-builder/menuLook";
import { PLANET_SMASHER_MENU } from "@/components/planet-smasher/menuLook";
import { SHIP_BUILDER_MENU } from "@/components/ship-builder/menuLook";
import { SHIPWRECK_MENU } from "@/components/shipwreck/menuLook";
import { TATTLETALE_MENU } from "@/components/tattletale/menuLook";
import { TIDES_OUT_MENU } from "@/components/tides-out/menuLook";
import { WINGWORKS_MENU } from "@/components/wingworks/menuLook";
import { coverUrl } from "@/lib/game-kit/covers";
import { soundSwitch } from "../channelSwitches";
import GameMenu from "../GameMenu";
import GameVersions from "../GameVersions";

const LOOKS = [
  TATTLETALE_MENU,
  FLOODGATE_MENU,
  TIDES_OUT_MENU,
  BUG_SAFARI_MENU,
  WINGWORKS_MENU,
  HARDPOINT_MENU,
  SHIPWRECK_MENU,
  PLANET_SMASHER_MENU,
  PLANE_BUILDER_MENU,
  SHIP_BUILDER_MENU,
];

it("every game has a look and a clean picture", () => {
  expect(LOOKS.map((l) => l.slug).sort()).toEqual(
    GAMES.map((g) => g.id).sort()
  );
  for (const game of GAMES)
    expect(
      fs.existsSync(path.join(process.cwd(), "public", coverUrl(game.id)))
    ).toBe(true);
});

describe.each(LOOKS.map((look) => [look.slug, look] as const))(
  "%s",
  (slug, look) => {
    it("opens the same menu, with every other game and the way home", () => {
      const toggle = jest.fn();
      const behind = jest.fn();
      render(
        <div onClick={behind}>
          <GameMenu look={look} switches={[soundSwitch(true, toggle)]} />
        </div>
      );
      const button = screen.getByRole("button", { name: "Menu" });
      button.focus();
      fireEvent.click(button);
      const menu = screen.getByRole("dialog");
      expect(within(menu).getByLabelText("Close menu")).toHaveFocus();
      fireEvent.click(within(menu).getByRole("switch", { name: "Sound" }));
      expect(toggle).toHaveBeenCalledTimes(1);
      expect(within(menu).getByTestId("menu-news")).toHaveAttribute(
        "href",
        `/${slug}/versions`
      );
      for (const game of GAMES) {
        const link = within(menu).queryByRole("link", { name: game.name });
        if (game.id === slug) expect(link).toBeNull();
        else expect(link).toHaveAttribute("href", game.href);
      }
      expect(within(menu).getByTestId("menu-home")).toHaveAttribute(
        "href",
        "/"
      );
      // Taps in the menu never reach the game behind it.
      expect(behind).not.toHaveBeenCalled();
      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.getByRole("button", { name: "Menu" })).toHaveFocus();
    });

    it("dresses What's new the same way", () => {
      render(
        <GameVersions
          look={look}
          changelog={[
            {
              version: "9.9.9",
              date: "2026-12-26",
              title: "A title",
              highlights: ["A thing"],
            },
          ]}
        />
      );
      expect(screen.getByRole("link", { name: /^Back to/ })).toHaveAttribute(
        "href",
        `/${slug}`
      );
      expect(screen.getByText("December 26, 2026")).toBeInTheDocument();
    });
  }
);

it("closes on a tap beside it", () => {
  render(<GameMenu look={SHIPWRECK_MENU} switches={[]} />);
  fireEvent.click(screen.getByTestId("game-menu-open"));
  fireEvent.click(screen.getByTestId("game-menu-backdrop"));
  expect(screen.queryByRole("dialog")).toBeNull();
});
