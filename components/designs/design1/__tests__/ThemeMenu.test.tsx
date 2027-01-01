import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@/components/ThemeProvider";
import ThemeMenu from "../ThemeMenu";
import { TerminalThemeProvider } from "../terminalTheme";

function renderMenu() {
  return render(
    <ThemeProvider>
      <TerminalThemeProvider>
        <ThemeMenu />
      </TerminalThemeProvider>
    </ThemeProvider>
  );
}

function pick(name: RegExp) {
  fireEvent.click(screen.getByRole("button", { name: "Choose theme" }));
  fireEvent.click(screen.getByRole("button", { name }));
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-term-theme");
  document.documentElement.classList.remove("dark");
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
});

it("a named theme is painted, saved and sets the site mode", () => {
  renderMenu();
  pick(/Dracula/);
  expect(document.documentElement.getAttribute("data-term-theme")).toBe(
    "dracula"
  );
  expect(localStorage.getItem("term-theme")).toBe("dracula");
  expect(document.documentElement.classList.contains("dark")).toBe(true);
});

it("Light clears the named theme", () => {
  renderMenu();
  pick(/Nord/);
  expect(document.documentElement.getAttribute("data-term-theme")).toBe("nord");

  pick(/^Light$/);
  expect(document.documentElement.hasAttribute("data-term-theme")).toBe(false);
  expect(localStorage.getItem("term-theme")).toBeNull();
  expect(document.documentElement.classList.contains("dark")).toBe(false);
});

it("marks the current theme", () => {
  renderMenu();
  pick(/Nord/);
  fireEvent.click(screen.getByRole("button", { name: "Choose theme" }));
  expect(screen.getByRole("button", { name: /Nord/ })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});
