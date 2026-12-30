import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import Dunno from "./Dunno";
import Heading from "./Heading";
import { BIG_BUTTON, DISPLAY, READING } from "./look";
import type { Trouble } from "./usePatient";

interface WaitingProps {
  trouble: Trouble | null;
  onTryNow: () => void;
}

/** Nothing to show yet. Quiet unless something is wrong. */
export default function Waiting({ trouble, onTryNow }: WaitingProps) {
  return (
    <div
      role="status"
      className={`flex h-full flex-col items-center justify-center gap-5 text-center ${SAFE_INSETS}`}
    >
      <Dunno
        pose={trouble === "internet" ? "doze" : trouble ? "think" : "idle"}
        className="w-48"
      />
      {trouble && (
        <>
          <Heading
            className={`${DISPLAY} px-6 text-4xl font-extrabold text-dunno-ink`}
          >
            {trouble === "internet"
              ? "Waiting for the internet"
              : "I’m not quite awake"}
          </Heading>
          <p className={`${READING} px-6 text-2xl text-dunno-ink`}>
            {trouble === "internet"
              ? "I’ll carry on by myself when it’s back."
              : "Give me a moment. I’ll keep trying."}
          </p>
          <button type="button" onClick={onTryNow} className={BIG_BUTTON}>
            Try now
          </button>
        </>
      )}
    </div>
  );
}
