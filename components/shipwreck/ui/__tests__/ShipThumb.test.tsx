import { fireEvent, render, screen } from "@testing-library/react";
import { thumbUrl } from "@/lib/shipwreck/thumbs";
import ShipThumb from "../ShipThumb";

describe("a ship's picture (1.64)", () => {
  it("is her own picture, sized, and loaded when it is near", () => {
    render(<ShipThumb ship="titanic" />);
    const img = screen.getByTestId("shipwreck-thumb-titanic");
    expect(img).toHaveAttribute("src", thumbUrl("titanic"));
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("width");
    expect(img).toHaveAttribute("height");
  });

  it("falls back to the drawn ship when the picture can't load", () => {
    render(<ShipThumb ship="carpathia" />);
    fireEvent.error(screen.getByTestId("shipwreck-thumb-carpathia"));
    expect(screen.queryByTestId("shipwreck-thumb-carpathia")).toBeNull();
    expect(
      screen.getByTestId("shipwreck-ship-picture-carpathia")
    ).toBeInTheDocument();
  });

  it("tries again for another ship after a failure", () => {
    const { rerender } = render(<ShipThumb ship="carpathia" />);
    fireEvent.error(screen.getByTestId("shipwreck-thumb-carpathia"));
    rerender(<ShipThumb ship="vasa" />);
    expect(screen.getByTestId("shipwreck-thumb-vasa")).toBeInTheDocument();
  });
});
