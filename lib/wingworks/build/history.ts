import type { PlaneDesign } from "./design";

export interface History {
  past: PlaneDesign[];
  present: PlaneDesign;
  future: PlaneDesign[];
}

const MAX_PAST = 100;

export function historyOf(d: PlaneDesign): History {
  return { past: [], present: d, future: [] };
}

export function commit(h: History, next: PlaneDesign): History {
  if (next === h.present) return h;
  const past = [...h.past, h.present];
  return {
    past: past.length > MAX_PAST ? past.slice(past.length - MAX_PAST) : past,
    present: next,
    future: [],
  };
}

export function undo(h: History): History {
  if (h.past.length === 0) return h;
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
  };
}

export function redo(h: History): History {
  if (h.future.length === 0) return h;
  return {
    past: [...h.past, h.present],
    present: h.future[0],
    future: h.future.slice(1),
  };
}
