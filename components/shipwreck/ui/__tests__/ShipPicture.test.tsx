import { render, screen } from "@testing-library/react";
import { lexington } from "@/lib/shipwreck/ships/lexington";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import ShipPicture from "../ShipPicture";

const COLORS = { hull: "#123456", upper: "#ffffff", funnel: "#654321" };

describe("ShipPicture", () => {
  it("draws a carrier's flat top in her hull's colour, with her long funnel", () => {
    render(<ShipPicture spec={lexington} colors={COLORS} />);
    const svg = screen.getByTestId("shipwreck-ship-picture-lexington");
    const boxes = [...svg.querySelectorAll("rect:not([data-funnel])")];
    // Her hangar and island read as one dark shape with her hull.
    expect(boxes.map((r) => r.getAttribute("fill"))).toEqual([
      COLORS.hull,
      COLORS.hull,
    ]);
    const funnel = svg.querySelector("rect[data-funnel='0']")!;
    expect(Number(funnel.getAttribute("width"))).toBeCloseTo(27 * 0.42);
  });

  it("keeps a liner's superstructure white and her funnels 5 m", () => {
    render(<ShipPicture spec={titanic} colors={COLORS} />);
    const svg = screen.getByTestId("shipwreck-ship-picture-titanic");
    for (const r of svg.querySelectorAll("rect:not([data-funnel])"))
      expect(r.getAttribute("fill")).toBe(COLORS.upper);
    for (const f of svg.querySelectorAll("rect[data-funnel]"))
      expect(Number(f.getAttribute("width"))).toBeCloseTo(5 * 0.42);
  });
});
