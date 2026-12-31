/** Where the head of a pin may be: inside the edges, and off the controls. */
export interface Room {
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Words, and the corners of a phone: with room for half a pin round them. */
  boxes: { left: number; right: number; top: number; bottom: number }[];
}

export const NO_ROOM: Room = {
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
  boxes: [],
};

const grown = (b: DOMRect, by: number) => ({
  left: b.left - by,
  right: b.right + by,
  top: b.top - by,
  bottom: b.bottom + by,
});

/**
 * Read from the page. On an iPad the strips are walls: pins wait beside them.
 * On a phone the controls sit in corners, and only the corners are taken.
 */
export function measureRoom(root: HTMLElement, isPhone: boolean): Room {
  const all = root.getBoundingClientRect();
  const parts = Array.from(
    root.parentElement?.querySelectorAll<HTMLElement>("[data-fades]") ?? []
  ).map((part) => part.getBoundingClientRect());
  // What is said, and the word beside the gate. Only for screen readers it is
  // a dot, and in nobody's way.
  const said = Array.from(
    root.parentElement?.querySelectorAll<HTMLElement>(
      '[data-testid="words"], [data-said="true"]'
    ) ?? []
  )
    .map((node) => node.getBoundingClientRect())
    .filter((b) => b.width > 20);
  if (isPhone) {
    const safe = getComputedStyle(root);
    const half = 16;
    const side = 6 + half;
    const tops = document.querySelectorAll<HTMLElement>(
      '[data-testid="valley-sheet-open"], [data-testid="floodgate"] [aria-label="Menu"]'
    );
    return {
      left: Math.max(side, parseFloat(safe.paddingLeft)),
      right: all.width - Math.max(side, parseFloat(safe.paddingRight)),
      top: Math.max(side, parseFloat(safe.paddingTop)),
      bottom: all.height - Math.max(side, parseFloat(safe.paddingBottom)),
      boxes: [
        ...parts,
        ...said,
        ...Array.from(tops).map((node) => node.getBoundingClientRect()),
      ].map((b) => grown(b, half)),
    };
  }
  const room: Room = {
    left: 30,
    right: all.width - 30,
    top: 74,
    bottom: all.height - 34,
    boxes: said.map((b) => grown(b, 22)),
  };
  for (const b of parts) {
    if (b.left < all.width / 2) room.left = Math.max(room.left, b.right + 32);
    else room.right = Math.min(room.right, b.left - 26);
  }
  return room;
}

export const keepIn = (room: Room, x: number, y: number) => ({
  x: Math.min(room.right, Math.max(room.left, x)),
  y: Math.min(room.bottom, Math.max(room.top, y)),
});

/** The nearest free place: off a control by the shortest way that stays in. */
export function clear(
  room: Room,
  x: number,
  y: number
): { x: number; y: number } {
  let at = keepIn(room, x, y);
  for (const b of room.boxes) {
    if (at.x <= b.left || at.x >= b.right || at.y <= b.top || at.y >= b.bottom)
      continue;
    const ways = [
      { x: b.left, y: at.y },
      { x: b.right, y: at.y },
      { x: at.x, y: b.top },
      { x: at.x, y: b.bottom },
    ].filter(
      (w) =>
        w.x >= room.left &&
        w.x <= room.right &&
        w.y >= room.top &&
        w.y <= room.bottom
    );
    const from = at;
    const far = (w: { x: number; y: number }) =>
      Math.abs(w.x - from.x) + Math.abs(w.y - from.y);
    at = ways.sort((p, q) => far(p) - far(q))[0] ?? at;
  }
  return at;
}
