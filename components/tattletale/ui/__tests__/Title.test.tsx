import { existsSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { PLACES } from "@/lib/tattletale/inside/places";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { placeOf } from "../../net/place";
import {
  addressOf,
  FRONTS,
  frontFor,
  frontOf,
  sidePicture,
  SIDES,
} from "../fronts";
import Title from "../Title";

jest.mock("../SnowName", () => ({ __esModule: true, default: () => null }));

const isThere = (path: string) =>
  existsSync(join(process.cwd(), "public", path));

it("shows every place there is, each with its pictures and its line", () => {
  const ids = FRONTS.map((f) => f.id);
  expect(ids.slice(0, 3)).toEqual(["house", "gran", "boat"]);
  expect(ids).toEqual(expect.arrayContaining(Object.keys(PLACES)));
  expect(new Set(ids).size).toBe(ids.length);
  for (const f of FRONTS) {
    expect([f.id, isThere(f.picture), isThere(f.back)]).toEqual([
      f.id,
      true,
      true,
    ]);
    expect(SCRIPT[f.said][0]).toBeTruthy();
  }
  for (const { id } of SIDES)
    for (const is of ["tall", "wide"] as const)
      expect(isThere(sidePicture(id, is))).toBe(true);
  for (const id of ["thing", "hiding"])
    expect(isThere(sidePicture(id, "wide"))).toBe(true);
});

it("has somewhere to go for each of the three, wherever you are", () => {
  for (const f of FRONTS) {
    expect(addressOf(f, "seek")).toMatch(/inside\?place=\w+&side=seek$/);
    expect(addressOf(f, "friend")).toMatch(/together\?place=\w+$/);
    expect(addressOf(f, "hide") === null).toBe(!!f.house);
    expect(frontFor(f, "hide")).toBe(f);
  }
  expect(addressOf(FRONTS[0], "seek")).toContain("place=gran");
  // Not everywhere is for two.
  expect(addressOf(frontOf("museum")!, "friend")).toContain("place=gran");
  expect(placeOf("museum")).toBe("gran");
});

it("begins with one tap", () => {
  const onFront = jest.fn();
  const onSide = jest.fn();
  const onAlbum = jest.fn();
  render(
    <Title
      front={FRONTS[0]}
      onFront={onFront}
      onSide={onSide}
      onAlbum={onAlbum}
      lit={null}
      news={0}
    />
  );
  expect(screen.getByTestId("place-house")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  fireEvent.click(screen.getByTestId("place-boat"));
  expect(onFront).toHaveBeenCalledWith(FRONTS[2]);
  fireEvent.click(screen.getByTestId("side-hide"));
  expect(onSide).toHaveBeenCalledWith("hide");
  expect(screen.getByTestId("side-seek")).toHaveAttribute(
    "href",
    "/tattletale/inside?place=gran&side=seek"
  );
});
