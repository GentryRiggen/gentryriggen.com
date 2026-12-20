import { render, screen } from "@testing-library/react";
import { starterPlane } from "@/lib/wingworks/starter";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";
import MyPlanes from "../hangar/MyPlanes";

jest.mock("../look/partThumbs", () => ({
  makePlaneThumbs: jest.fn(),
  planeThumb: () => null,
}));
jest.mock("../look/useThumbs", () => ({ __esModule: true, default: () => 0 }));

const noop = () => {};

describe("MyPlanes", () => {
  it("links quietly to what's new, with the version", () => {
    const plane = starterPlane("starter", 1);
    render(
      <MyPlanes
        planes={[plane]}
        current={plane.id}
        onSelect={noop}
        onNew={noop}
        onCopy={noop}
        onRename={noop}
        onDelete={noop}
        onClose={noop}
      />
    );
    const link = screen.getByRole("link", { name: /what's new/i });
    expect(link).toHaveAttribute("href", "/wingworks/versions");
    expect(link).toHaveTextContent(`v${WINGWORKS_VERSION}`);
  });
});
