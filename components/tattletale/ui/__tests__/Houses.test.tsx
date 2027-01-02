import fs from "fs";
import path from "path";
import { fireEvent, render, screen } from "@testing-library/react";
import { HOUSE_IDS } from "@/lib/tattletale/house";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import Houses, { housePicture } from "../Houses";

it("has a picture of every house (scripts/tattletale-pictures.mjs houses)", () => {
  for (const id of HOUSE_IDS)
    expect([
      id,
      fs.existsSync(path.join(process.cwd(), "public", housePicture(id))),
    ]).toEqual([id, true]);
});

it("is one tap, by name, and says which one you are at", () => {
  const onHouse = jest.fn();
  render(<Houses house="gran" onHouse={onHouse} />);
  const button = (id: (typeof HOUSE_IDS)[number]) =>
    screen.getByRole("button", { name: HOUSE_WORDS[id].name });
  expect(button("gran")).toHaveAttribute("aria-pressed", "true");
  expect(button("boat")).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(button("boat"));
  expect(onHouse).toHaveBeenCalledWith("boat");
});
