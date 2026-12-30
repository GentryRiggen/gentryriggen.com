"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Failure, Reply } from "@/lib/quiz/client/api";

export type Trouble = "internet" | "server";

const RETRY_MS = 4_000;

/**
 * Loads something the screen can't do without, and keeps trying while the
 * internet or the function is away. `onRefused` is only for an iPad that isn't
 * paired any more and a child who is gone: waiting won't mend those.
 * `again` loads it afresh and keeps the old one on the screen meanwhile.
 */
export function usePatient<T>(
  load: () => Promise<Reply<T>>,
  onRefused: (failure: Failure) => void
): { value: T | null; trouble: Trouble | null; again: () => void } {
  const [value, setValue] = useState<T | null>(null);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [round, setRound] = useState(0);
  const latest = useRef({ load, onRefused });
  useEffect(() => {
    latest.current = { load, onRefused };
  });

  useEffect(() => {
    let isGone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let asked = 0;
    const go = async () => {
      clearTimeout(timer);
      asked += 1;
      const mine = asked;
      const reply = await latest.current.load();
      // Another has been asked for since, or nobody wants it any more.
      if (isGone || mine !== asked) return;
      if (reply.ok) {
        setTrouble(null);
        setValue(reply.value);
      } else if (reply.why === "sign_in" || reply.why === "no_kid") {
        latest.current.onRefused(reply);
      } else {
        setTrouble(reply.why === "offline" ? "internet" : "server");
        timer = setTimeout(go, RETRY_MS);
      }
    };
    void go();
    window.addEventListener("online", go);
    return () => {
      isGone = true;
      clearTimeout(timer);
      window.removeEventListener("online", go);
    };
  }, [round]);

  const again = useCallback(() => setRound((n) => n + 1), []);
  return { value, trouble, again };
}
