"use client";

import { useCallback, useRef, useState } from "react";
import type { ParentReply } from "@/lib/quiz/client/parentApi";

/** One thing at a time: a second tap while the first is on its way is nothing. */
export function useAct() {
  const isOn = useRef(false);
  const [isBusy, setIsBusy] = useState(false);
  const act = useCallback(
    async <T>(
      send: () => Promise<ParentReply<T>>
    ): Promise<ParentReply<T> | null> => {
      if (isOn.current) return null;
      isOn.current = true;
      setIsBusy(true);
      try {
        return await send();
      } finally {
        isOn.current = false;
        setIsBusy(false);
      }
    },
    []
  );
  return { act, isBusy };
}
