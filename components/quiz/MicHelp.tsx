import type { MicRefusal } from "@/lib/quiz/client/mic";
import { NO_MIC } from "@/lib/quiz/client/notes";
import Heading from "./Heading";
import { QUIET_BUTTON, READING, SLAB } from "./look";

interface MicHelpProps {
  why: MicRefusal;
  onTryAgain: () => void;
}

/** No microphone. The child can't fix this one alone, so it says so. */
export default function MicHelp({ why, onTryAgain }: MicHelpProps) {
  return (
    <div className="rounded-[2rem] bg-dunno-page p-4 sm:p-6">
      <Heading
        as="h2"
        className={`${SLAB} text-2xl font-bold sm:text-3xl text-dunno-ink`}
      >
        {NO_MIC.title}
      </Heading>
      <p className={`${READING} mt-1 text-lg sm:text-xl text-dunno-ink`}>
        {NO_MIC.detail}
      </p>
      <p className={`${READING} mt-2 text-sm sm:text-base text-dunno-soft`}>
        <b>Grown-ups:</b>{" "}
        {why === "denied"
          ? "close this, open it again and choose Allow. If it doesn’t ask, look in Settings under Apps, Safari, Microphone (on older iPads, Settings, Safari, Microphone)."
          : "this device doesn’t seem to have a microphone, or won’t let a web page use it."}
      </p>
      <button
        type="button"
        onClick={onTryAgain}
        className={`${QUIET_BUTTON} mt-4`}
      >
        Try the microphone again
      </button>
    </div>
  );
}
