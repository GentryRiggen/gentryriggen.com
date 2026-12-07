import { render, screen } from "@testing-library/react";
import LiveStats from "../LiveStats";
import Toolbox from "../Toolbox";

describe("LiveStats", () => {
  beforeEach(() => {
    // The live file never arrives in these tests.
    global.fetch = jest.fn(() => new Promise<Response>(() => {}));
  });

  it("shows the build-time numbers on first render, not zeros", () => {
    render(<LiveStats releases={217} games={6} />);
    expect(screen.getByText("217")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });
});

describe("Toolbox", () => {
  it("lists every skill group as visible text", () => {
    render(<Toolbox />);
    expect(screen.getByText("Leadership")).toBeInTheDocument();
    expect(screen.getByText("Claude Code")).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
  });
});
