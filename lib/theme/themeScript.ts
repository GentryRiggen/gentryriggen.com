import { TERMINAL_THEMES, TERM_THEME_KEY } from "./terminalThemes";

export { TERM_THEME_KEY };

/** Named terminal themes as `{ id: [mode, page colour] }`, for THEME_SCRIPT. */
const TERM_THEME_TABLE = JSON.stringify(
  Object.fromEntries(TERMINAL_THEMES.map((t) => [t.id, [t.mode, t.page]]))
);

/** Wingworks' status bar: the sky blue of its home-screen icon. */
export const WINGWORKS_THEME_COLOR = "#9fd6f2";

/** Bug Safari's status bar: the leaf green of its home-screen icon. */
export const BUG_SAFARI_THEME_COLOR = "#7db254";

/** Tide's Out's status bar: the deep sea teal of its poster. */
export const TIDES_OUT_THEME_COLOR = "#0b5f6b";

/** Floodgate's status bar: the blue-black of its studio. */
export const FLOODGATE_THEME_COLOR = "#0d1a24";
/** Tattletale's status bar: the night over Gran's house. */
export const TATTLETALE_THEME_COLOR = "#0b1638";

/** The games console's status bar: its own near-black. */
export const GAMES_THEME_COLOR = "#07090c";

/** Dunno's status bar: the near-white of its pages. */
export const DUNNO_THEME_COLOR = "#f2f5f9";

/** The grown-up's page of Dunno: its own ground, in light and in dark. */
export const DUNNO_PARENT_THEME_COLORS = { light: "#f2f5f9", dark: "#0d131c" };

/** Hardpoint's status bar: the gunmetal black of its icon. */
export const HARDPOINT_THEME_COLOR = "#000000";

/** Shipwreck's status bar: the near-black night blue of its icon. */
export const SHIPWRECK_THEME_COLOR = "#05080f";

/**
 * True on /wingworks and its pages (always its own sky blue). Plain string
 * checks (no regex): the same test is inlined in THEME_SCRIPT, where escapes
 * are easy to lose.
 */
export function isWingworksPath(p: string): boolean {
  return (
    p === "/wingworks" ||
    p === "/wingworks.html" ||
    p.indexOf("/wingworks/") === 0
  );
}

/** True on /tides-out and its pages (always its own sea teal). */
export function isTidesOutPath(p: string): boolean {
  return (
    p === "/tides-out" ||
    p === "/tides-out.html" ||
    p.indexOf("/tides-out/") === 0
  );
}

/** True on /floodgate and its pages (always its own blue-black). */
export function isFloodgatePath(p: string): boolean {
  return (
    p === "/floodgate" ||
    p === "/floodgate.html" ||
    p.indexOf("/floodgate/") === 0
  );
}

/** True on /tattletale and its pages (always its own night blue). */
export function isTattletalePath(p: string): boolean {
  return (
    p === "/tattletale" ||
    p === "/tattletale.html" ||
    p.indexOf("/tattletale/") === 0
  );
}

/** True on /games, the console (always its own near-black). */
export function isGamesPath(p: string): boolean {
  return p === "/games" || p === "/games.html";
}

/** True on /bug-safari and its pages (always its own leaf green). */
export function isBugSafariPath(p: string): boolean {
  return (
    p === "/bug-safari" ||
    p === "/bug-safari.html" ||
    p.indexOf("/bug-safari/") === 0
  );
}

/**
 * True on /dunno, the children's page (always its own mint). The parent's page
 * under it is light or dark: isDunnoParentPath.
 */
export function isDunnoPath(p: string): boolean {
  return p === "/dunno" || p === "/dunno.html";
}

/**
 * True on the grown-up's page of Dunno. It goes light and dark with the phone,
 * whatever the site's own switch says: pinned to a home screen it has no
 * switch, and would stay for good as it was on the evening it was pinned.
 */
export function isDunnoParentPath(p: string): boolean {
  return p === "/dunno/parent" || p === "/dunno/parent.html";
}

/** True on /shipwreck and its pages (always its own night blue). */
export function isShipwreckPath(p: string): boolean {
  return (
    p === "/shipwreck" ||
    p === "/shipwreck.html" ||
    p.indexOf("/shipwreck/") === 0
  );
}

/** True on /hardpoint and its pages (always its own gunmetal). */
export function isHardpointPath(p: string): boolean {
  return (
    p === "/hardpoint" ||
    p === "/hardpoint.html" ||
    p.indexOf("/hardpoint/") === 0
  );
}

/**
 * The theme-color a page always uses whatever the site theme, or null. iOS
 * tints the top of a home-screen app with it, so a site color there shows
 * as a haze over a dark game.
 */
export function fixedThemeColor(p: string): string | null {
  if (isShipwreckPath(p)) return SHIPWRECK_THEME_COLOR;
  if (isHardpointPath(p)) return HARDPOINT_THEME_COLOR;
  if (isWingworksPath(p)) return WINGWORKS_THEME_COLOR;
  if (isBugSafariPath(p)) return BUG_SAFARI_THEME_COLOR;
  if (isDunnoPath(p)) return DUNNO_THEME_COLOR;
  if (isTidesOutPath(p)) return TIDES_OUT_THEME_COLOR;
  if (isFloodgatePath(p)) return FLOODGATE_THEME_COLOR;
  if (isTattletalePath(p)) return TATTLETALE_THEME_COLOR;
  if (isGamesPath(p)) return GAMES_THEME_COLOR;
  return null;
}

/**
 * Runs before paint on every page (app/layout.tsx): applies the saved or
 * system theme and sets the theme-color for iOS Safari's browser chrome.
 * lib/theme/__tests__/themeScript.test.ts runs this exact string.
 */
export const THEME_SCRIPT = `
(function() {
  var savedTheme = localStorage.getItem('theme');
  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  var p = location.pathname;
  var dp = p === '/dunno/parent' || p === '/dunno/parent.html';
  if (dp) savedTheme = null;
  var theme = savedTheme || (prefersDark ? 'dark' : 'light');
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  // The homepage terminal's colour theme (/theme). It is dropped when the
  // light/dark toggle on another page has moved away from its mode.
  var termThemes = ${TERM_THEME_TABLE};
  var termId = localStorage.getItem('${TERM_THEME_KEY}');
  var termTheme = termId && termThemes.hasOwnProperty(termId) ? termThemes[termId] : null;
  if (termTheme && termTheme[0] === theme) {
    document.documentElement.setAttribute('data-term-theme', termId);
  } else if (termId && !dp) {
    localStorage.removeItem('${TERM_THEME_KEY}');
    termTheme = null;
  }
  var home = p === '/' || p === '/index.html';
  var sw = p === '/shipwreck' || p === '/shipwreck.html' || p.indexOf('/shipwreck/') === 0;
  var hp = p === '/hardpoint' || p === '/hardpoint.html' || p.indexOf('/hardpoint/') === 0;
  var ww = p === '/wingworks' || p === '/wingworks.html' || p.indexOf('/wingworks/') === 0;
  var bs = p === '/bug-safari' || p === '/bug-safari.html' || p.indexOf('/bug-safari/') === 0;
  var du = p === '/dunno' || p === '/dunno.html';
  var to = p === '/tides-out' || p === '/tides-out.html' || p.indexOf('/tides-out/') === 0;
  var fg = p === '/floodgate' || p === '/floodgate.html' || p.indexOf('/floodgate/') === 0;
  var tt = p === '/tattletale' || p === '/tattletale.html' || p.indexOf('/tattletale/') === 0;
  var gc = p === '/games' || p === '/games.html';
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');
  // The root layout's theme-color can come before a page's own (the order is
  // up to the build), and Safari uses the first one, so set it either way.
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', sw ? '${SHIPWRECK_THEME_COLOR}' : hp ? '${HARDPOINT_THEME_COLOR}' : ww ? '${WINGWORKS_THEME_COLOR}' : bs ? '${BUG_SAFARI_THEME_COLOR}' : to ? '${TIDES_OUT_THEME_COLOR}' : fg ? '${FLOODGATE_THEME_COLOR}' : tt ? '${TATTLETALE_THEME_COLOR}' : gc ? '${GAMES_THEME_COLOR}' : du ? '${DUNNO_THEME_COLOR}' : dp ? (theme === 'dark' ? '${DUNNO_PARENT_THEME_COLORS.dark}' : '${DUNNO_PARENT_THEME_COLORS.light}') : home && termTheme ? termTheme[1] : theme === 'dark' ? '#030712' : '#ffffff');
  }
})();
`;
