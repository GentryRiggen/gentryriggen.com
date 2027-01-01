import { fireEvent, render, screen } from "@testing-library/react";
import Home from "../page";
import { ThemeProvider } from "@/components/ThemeProvider";

// Mock next/image
jest.mock("next/image", () => ({
  __esModule: true,
  default: ({
    fill: _fill, // eslint-disable-line @typescript-eslint/no-unused-vars
    priority: _priority, // eslint-disable-line @typescript-eslint/no-unused-vars
    ...props
  }: React.ComponentPropsWithoutRef<"img"> & {
    fill?: boolean;
    priority?: boolean;
  }) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

const renderWithTheme = (component: React.ReactElement) => {
  return render(<ThemeProvider>{component}</ThemeProvider>);
};

describe("Home Page", () => {
  it("leads with Gentry and has no terminal", () => {
    renderWithTheme(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Gentry Riggen" })
    ).toBeInTheDocument();
    expect(screen.queryByText(/~\/gentry/)).not.toBeInTheDocument();
  });

  it("sends people to the games page, twice", () => {
    renderWithTheme(<Home />);
    expect(screen.getByRole("link", { name: /Play a game/ })).toHaveAttribute(
      "href",
      "/games"
    );
    expect(screen.getByTestId("games-link")).toHaveAttribute("href", "/games");
  });

  it("renders the footer with copyright", () => {
    renderWithTheme(<Home />);
    const currentYear = new Date().getFullYear();
    expect(
      screen.getByText(`© ${currentYear} Gentry Riggen`)
    ).toBeInTheDocument();
  });

  it("no longer links to the ship builder from the footer", () => {
    renderWithTheme(<Home />);
    expect(
      screen.queryByRole("link", { name: "⚓ Ship Builder" })
    ).not.toBeInTheDocument();
  });

  it("renders the theme menu", () => {
    renderWithTheme(<Home />);
    expect(
      screen.getByRole("button", { name: "Choose theme" })
    ).toBeInTheDocument();
  });
});

describe("Home theme menu", () => {
  it("opens a menu of themes and closes after picking one", () => {
    renderWithTheme(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "Choose theme" }));
    fireEvent.click(screen.getByRole("button", { name: /Gruvbox/ }));
    expect(document.documentElement.getAttribute("data-term-theme")).toBe(
      "gruvbox"
    );
    expect(
      screen.queryByRole("list", { name: "Themes" })
    ).not.toBeInTheDocument();
  });
});
