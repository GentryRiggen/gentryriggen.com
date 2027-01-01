import { useEffect, useState } from "react";

/** One thing to do in a while. It waits while the game does. */
export interface Later {
  in(ms: number, what: () => void): void;
  drop(): void;
}

export function useLater(isPaused: boolean): Later {
  const [{ later, pause }] = useState(() => {
    let left = 0;
    let since = 0;
    let timer = 0;
    let isWaiting = false;
    let what: (() => void) | null = null;
    const go = () => {
      since = Date.now();
      timer = window.setTimeout(() => {
        const now = what;
        what = null;
        now?.();
      }, left);
    };
    return {
      later: {
        in(ms: number, then: () => void) {
          window.clearTimeout(timer);
          left = ms;
          what = then;
          if (!isWaiting) go();
        },
        drop() {
          window.clearTimeout(timer);
          what = null;
        },
      },
      pause(isOn: boolean) {
        if (isOn === isWaiting) return;
        isWaiting = isOn;
        if (!what) return;
        if (isOn) {
          window.clearTimeout(timer);
          left = Math.max(0, left - (Date.now() - since));
        } else go();
      },
    };
  });
  useEffect(() => pause(isPaused), [isPaused, pause]);
  useEffect(() => () => later.drop(), [later]);
  return later;
}
