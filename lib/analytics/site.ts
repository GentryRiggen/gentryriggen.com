import type { Site } from "./types";

export function normalizePath(path: string): string {
  const trimmed = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return trimmed.slice(0, 200) || "/";
}

/** Which tracked part of the site a path belongs to, or null if untracked. */
export function siteForPath(pathname: string): Site | null {
  const path = normalizePath(pathname);
  if (path === "/") return "home";
  if (path === "/ship-builder" || path.startsWith("/ship-builder/")) {
    return "ship-builder";
  }
  if (path === "/plane-builder" || path.startsWith("/plane-builder/")) {
    return "plane-builder";
  }
  if (path === "/planet-smasher" || path.startsWith("/planet-smasher/")) {
    return "planet-smasher";
  }
  if (path === "/shipwreck" || path.startsWith("/shipwreck/")) {
    return "shipwreck";
  }
  if (path === "/bug-safari" || path.startsWith("/bug-safari/")) {
    return "bug-safari";
  }
  if (path === "/tides-out" || path.startsWith("/tides-out/")) {
    return "tides-out";
  }
  if (path === "/floodgate" || path.startsWith("/floodgate/")) {
    return "floodgate";
  }
  return null;
}
