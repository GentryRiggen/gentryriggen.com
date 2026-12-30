"use client";

import { useEffect, useState } from "react";
import type { Recorder } from "@/lib/quiz/client/recorder";
import { createRound, type RoundStore } from "@/lib/quiz/client/roundStore";

type Options = Omit<Parameters<typeof createRound>[0], "recorder"> & {
  createRecorder: () => Recorder;
};

/**
 * Owns a round while it is on the screen, microphone and all. It goes by what
 * it was given first: another round needs another component.
 */
export function useRound(options: Options): RoundStore | null {
  const [round, setRound] = useState<RoundStore | null>(null);
  const [first] = useState(options);
  useEffect(() => {
    const { createRecorder, ...rest } = first;
    const made = createRound({ ...rest, recorder: createRecorder() });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it holds a microphone, so it can only be made once the screen is really there
    setRound(made);
    return () => made.dispose();
  }, [first]);
  return round;
}
