"use client";

import { useCallback, useState } from "react";
import { parseViews, VIEW_KEY, type Views } from "@/lib/tattletale/inside/view";

const read = (): Views => {
  try {
    return parseViews(localStorage.getItem(VIEW_KEY));
  } catch {
    return parseViews(null);
  }
};

/** How that role looked at the house last time, and to change it. */
export function useView(
  role: keyof Views
): [Views["hide"], (to: Views["hide"]) => void] {
  const [views, setViews] = useState(read);
  const change = useCallback(
    (to: Views["hide"]) => {
      const now = { ...read(), [role]: to };
      try {
        localStorage.setItem(VIEW_KEY, JSON.stringify(now));
      } catch {
        // It lasts as long as the page.
      }
      setViews(now);
    },
    [role]
  );
  return [views[role], change];
}
