import { useEffect, type RefObject } from "react";

const NIGHT = "(prefers-color-scheme: dark)";

/**
 * The strip behind the clock takes the colour of the page, which goes by the
 * child's color and by the time of day. It is given back on the way out, as the
 * grown-up plays this inside their own page.
 */
export function usePageColor(
  page: RefObject<HTMLElement | null>,
  ink: string
): void {
  useEffect(() => {
    const metas = Array.from(
      document.querySelectorAll('meta[name="theme-color"]')
    );
    const before = metas.map((meta) => meta.getAttribute("content"));
    const paint = () => {
      if (!page.current) return;
      const color = getComputedStyle(page.current)
        .getPropertyValue("--color-dunno-paper")
        .trim();
      if (color) metas.forEach((meta) => meta.setAttribute("content", color));
    };
    paint();
    const night = window.matchMedia?.(NIGHT);
    night?.addEventListener?.("change", paint);
    return () => {
      night?.removeEventListener?.("change", paint);
      metas.forEach((meta, i) => {
        const was = before[i];
        if (was !== null) meta.setAttribute("content", was);
      });
    };
  }, [page, ink]);
}
