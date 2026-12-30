"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ParentFailure, ParentReply } from "@/lib/quiz/client/parentApi";

export interface Loaded<T> {
  value: T | null;
  failure: ParentFailure | null;
  isLoading: boolean;
  /** Afresh. What there was stays on the screen meanwhile. */
  again: () => Promise<void>;
  /** The function's newer word for it, from something else it was asked. */
  set: (value: T) => void;
}

/** Loads something once the screen is there, and again when asked. */
export function useLoad<T>(
  load: () => Promise<ParentReply<T>>,
  /** Told of what was loaded, before it is on the screen. */
  onValue?: (value: T) => void
): Loaded<T> {
  const [value, setValue] = useState<T | null>(null);
  const [failure, setFailure] = useState<ParentFailure | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const latest = useRef({ load, onValue });
  // Goes up with everything newer, so a slow old reply is dropped.
  const turn = useRef(0);
  useEffect(() => {
    latest.current = { load, onValue };
  });

  const again = useCallback(async () => {
    turn.current += 1;
    const mine = turn.current;
    setIsLoading(true);
    const reply = await latest.current.load();
    if (mine !== turn.current) return;
    setIsLoading(false);
    if (reply.ok) {
      latest.current.onValue?.(reply.value);
      setValue(reply.value);
    }
    setFailure(reply.ok ? null : reply);
  }, []);

  const set = useCallback((next: T) => {
    turn.current += 1;
    setIsLoading(false);
    setFailure(null);
    setValue(next);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it only says that it is loading, which it already is
    void again();
    const back = () => void again();
    window.addEventListener("online", back);
    return () => {
      turn.current += 1;
      window.removeEventListener("online", back);
    };
  }, [again]);

  return { value, failure, isLoading, again, set };
}
