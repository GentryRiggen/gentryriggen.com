import {
  HARDPOINT_THEME_COLOR,
  SHIPWRECK_THEME_COLOR,
  BUG_SAFARI_THEME_COLOR,
  FLOODGATE_THEME_COLOR,
  TATTLETALE_THEME_COLOR,
  GAMES_THEME_COLOR,
  TIDES_OUT_THEME_COLOR,
  WINGWORKS_THEME_COLOR,
  DUNNO_PARENT_THEME_COLORS,
  DUNNO_THEME_COLOR,
  TERM_THEME_KEY,
  THEME_SCRIPT,
  fixedThemeColor,
} from "../themeScript";
import { TERMINAL_THEMES } from "../terminalThemes";

interface Run {
  themeColor: string | null;
  dark: boolean;
  termTheme?: string;
  droppedTermTheme?: boolean;
}

/** Runs the exact inline script against a fake page at `path`. */
function run(
  path: string,
  saved: string | null = "dark",
  savedTermTheme: string | null = null,
  isPhoneDark = false
): Run {
  const attributes: Record<string, string> = {};
  const removed: string[] = [];
  const meta = { content: "#ffffff" as string | null };
  const classes = new Set<string>();
  const document = {
    documentElement: {
      classList: {
        add: (c: string) => classes.add(c),
        remove: (c: string) => classes.delete(c),
      },
      setAttribute: (name: string, value: string) => {
        attributes[name] = value;
      },
    },
    querySelector: () => ({
      setAttribute: (_name: string, value: string) => {
        meta.content = value;
      },
    }),
  };
  const fn = new Function(
    "localStorage",
    "window",
    "document",
    "location",
    THEME_SCRIPT
  );
  fn(
    {
      getItem: (key: string) =>
        key === TERM_THEME_KEY ? savedTermTheme : saved,
      removeItem: (key: string) => {
        if (key === TERM_THEME_KEY) removed.push(key);
      },
    },
    { matchMedia: () => ({ matches: isPhoneDark }) },
    document,
    { pathname: path }
  );
  const result: Run = { themeColor: meta.content, dark: classes.has("dark") };
  if (removed.length) result.droppedTermTheme = true;
  if (attributes["data-term-theme"]) {
    result.termTheme = attributes["data-term-theme"];
  }
  return result;
}

it("is valid JavaScript", () => {
  expect(() => new Function(THEME_SCRIPT)).not.toThrow();
});

it("sets the theme color on site pages", () => {
  expect(run("/")).toEqual({ themeColor: "#030712", dark: true });
  expect(run("/somewhere")).toEqual({ themeColor: "#030712", dark: true });
  expect(run("/", "light")).toEqual({ themeColor: "#ffffff", dark: false });
});

it("knows the pages with a fixed theme color", () => {
  expect(fixedThemeColor("/shipwreck")).toBe(SHIPWRECK_THEME_COLOR);
  expect(fixedThemeColor("/shipwreckx")).toBeNull();
  expect(fixedThemeColor("/")).toBeNull();
});

it("keeps Shipwreck its own night blue, light or dark", () => {
  for (const path of [
    "/shipwreck",
    "/shipwreck/",
    "/shipwreck.html",
    "/shipwreck/versions",
  ]) {
    expect(run(path).themeColor).toBe(SHIPWRECK_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(SHIPWRECK_THEME_COLOR);
  }
  expect(run("/shipwreckx", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/shipwreck/versions")).toBe(SHIPWRECK_THEME_COLOR);
});

it("applies the saved homepage terminal theme before paint", () => {
  expect(run("/", "dark", "dracula")).toEqual({
    themeColor: "#1e1f29",
    dark: true,
    termTheme: "dracula",
  });
  expect(run("/", "light", "solarized-light").termTheme).toBe(
    "solarized-light"
  );
  expect(run("/", "dark", null).termTheme).toBeUndefined();
});

it("keeps the site colour off the homepage", () => {
  expect(run("/ship-builder", "dark", "dracula").themeColor).toBe("#030712");
});

it("drops a saved terminal theme the light/dark toggle has moved away from", () => {
  expect(run("/", "light", "dracula")).toEqual({
    themeColor: "#ffffff",
    dark: false,
    droppedTermTheme: true,
  });
  expect(run("/", "dark", "not-a-theme").droppedTermTheme).toBe(true);
});

it("keeps Hardpoint its own gunmetal, light or dark", () => {
  for (const path of [
    "/hardpoint",
    "/hardpoint/",
    "/hardpoint.html",
    "/hardpoint/versions",
  ]) {
    expect(run(path).themeColor).toBe(HARDPOINT_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(HARDPOINT_THEME_COLOR);
  }
  expect(run("/hardpointx", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/hardpoint/versions")).toBe(HARDPOINT_THEME_COLOR);
});

it("keeps Wingworks its own sky blue, light or dark", () => {
  for (const path of [
    "/wingworks",
    "/wingworks/",
    "/wingworks.html",
    "/wingworks/versions",
  ]) {
    expect(run(path).themeColor).toBe(WINGWORKS_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(WINGWORKS_THEME_COLOR);
  }
  expect(run("/wingworksx", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/wingworks/versions")).toBe(WINGWORKS_THEME_COLOR);
});

it("keeps Bug Safari its own leaf green, light or dark", () => {
  for (const path of [
    "/bug-safari",
    "/bug-safari/",
    "/bug-safari.html",
    "/bug-safari/versions",
  ]) {
    expect(run(path).themeColor).toBe(BUG_SAFARI_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(BUG_SAFARI_THEME_COLOR);
  }
  expect(run("/bug-safarix", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/bug-safari/versions")).toBe(BUG_SAFARI_THEME_COLOR);
});

it("keeps Tide's Out its own sea teal, light or dark", () => {
  for (const path of [
    "/tides-out",
    "/tides-out/",
    "/tides-out.html",
    "/tides-out/versions",
  ]) {
    expect(run(path).themeColor).toBe(TIDES_OUT_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(TIDES_OUT_THEME_COLOR);
  }
  expect(run("/tides-outx", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/tides-out/versions")).toBe(TIDES_OUT_THEME_COLOR);
});

it("keeps Floodgate its own blue-black, light or dark", () => {
  for (const path of [
    "/floodgate",
    "/floodgate/",
    "/floodgate.html",
    "/floodgate/versions",
  ]) {
    expect(run(path).themeColor).toBe(FLOODGATE_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(FLOODGATE_THEME_COLOR);
  }
  expect(run("/floodgatex", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/floodgate/versions")).toBe(FLOODGATE_THEME_COLOR);
});

it("keeps Tattletale its own night blue, light or dark", () => {
  for (const path of [
    "/tattletale",
    "/tattletale/",
    "/tattletale.html",
    "/tattletale/versions",
  ]) {
    expect(run(path).themeColor).toBe(TATTLETALE_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(TATTLETALE_THEME_COLOR);
  }
  expect(run("/tattletalex", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/tattletale/versions")).toBe(TATTLETALE_THEME_COLOR);
});

it("keeps the children's Dunno page its own color, whatever the site is set to", () => {
  for (const path of ["/dunno", "/dunno.html"]) {
    expect(run(path).themeColor).toBe(DUNNO_THEME_COLOR);
    expect(run(path, "light").themeColor).toBe(DUNNO_THEME_COLOR);
  }
  expect(fixedThemeColor("/dunno/parent")).toBeNull();
});

it("has the grown-up's Dunno page light or dark as the phone is", () => {
  const { light, dark } = DUNNO_PARENT_THEME_COLORS;
  for (const path of ["/dunno/parent", "/dunno/parent.html"]) {
    // Whatever the site's own switch was left at.
    for (const saved of ["light", "dark", null]) {
      expect(run(path, saved)).toEqual({ themeColor: light, dark: false });
      expect(run(path, saved, null, true)).toEqual({
        themeColor: dark,
        dark: true,
      });
    }
  }
  // And it leaves the home page's colours alone.
  const other = TERMINAL_THEMES.find(({ mode }) => mode === "dark")!;
  expect(run("/dunno/parent", "dark", other.id).droppedTermTheme).toBe(
    undefined
  );
});

it("keeps the games console near-black in light and dark", () => {
  for (const mode of ["light", "dark"])
    for (const path of ["/games", "/games.html"])
      expect(run(path, mode).themeColor).toBe(GAMES_THEME_COLOR);
  expect(run("/gamesx", "light").themeColor).toBe("#ffffff");
  expect(fixedThemeColor("/games")).toBe(GAMES_THEME_COLOR);
});
