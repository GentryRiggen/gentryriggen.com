/**
 * Wingworks' colours: a sunny day, a mostly white plane with orange and blue
 * accents, and calm frosted-glass UI. Scene colours are hex numbers or
 * strings for three.js; UI colours are Tailwind class strings.
 */
export const PALETTE = {
  /** Sky straight up, at the horizon, and the warm haze by the low sun. */
  zenith: "#4f95dc",
  horizon: "#cfe3f1",
  sunHaze: "#ffe7c4",
  sun: "#fff1d6",
  sea: "#3f8fc0",
  seaShallow: "#6fc0cf",
  sand: "#e9dcb8",
  grass: "#8fbf6a",
  grassDark: "#6fa356",
  rock: "#a7a299",
  runway: "#6d737b",
  runwayLine: "#f2f2ee",

  /** The plane: white body, orange and blue accents. */
  planeWhite: "#f4f5f7",
  orange: "#ff7a3d",
  blue: "#2f7fd8",
  /** The parachute's canopy and its button. */
  teal: "#1fa6a0",
  charcoal: "#2b2f36",
  tyre: "#24272c",
  metal: "#a9b1ba",
  glass: "#1d3550",

  /** The hangar. */
  floor: "#cdcbc4",
  wall: "#eceae5",
  wallLow: "#c9ccd0",
  steel: "#7b8693",
  trim: "#2f7fd8",

  /** The selected part's rim and halo. */
  select: "#5cb2ff",
  selectWash: "#a8d1ff",

  /** Ghosts while placing. */
  fits: "#3ddc84",
  blocked: "#ff5a4f",
} as const;

/** Frosted glass panel, the base of every UI surface. */
export const GLASS =
  "bg-white/70 backdrop-blur-xl shadow-[0_6px_24px_rgba(20,40,70,0.14)] ring-1 ring-white/70";
/** A round or rounded glass button with a quiet hover and press. */
export const GLASS_BUTTON = `${GLASS} text-slate-700 transition active:scale-95 hover:bg-white/85 disabled:opacity-40 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500`;
/** Small caption text under pictures. */
export const CAPTION = "text-[11px] font-medium tracking-wide text-slate-500";
