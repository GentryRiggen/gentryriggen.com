import type { MicRefusal } from "@/lib/quiz/client/mic";
import { NO_MIC } from "@/lib/quiz/client/notes";
import Heading from "./Heading";
import { QuietButton } from "./ink/Buttons";
import Drawn from "./ink/Drawn";
import { DISPLAY, READING } from "./look";

interface MicHelpProps {
  why: MicRefusal;
  onTryAgain: () => void;
}

/** No microphone. The child can't fix this one alone, so it says so. */
export default function MicHelp({ why, onTryAgain }: MicHelpProps) {
  return (
    <div className="relative isolate px-5 py-5 text-dunno-ink sm:px-8 sm:py-6">
      <Drawn fill="fill-dunno-page" corner={18} />
      <Heading
        as="h2"
        className={`${DISPLAY} text-2xl font-extrabold sm:text-3xl`}
      >
        {NO_MIC.title}
      </Heading>
      <p className={`${READING} mt-1 text-lg sm:text-xl`}>{NO_MIC.detail}</p>
      <p className={`${READING} mt-2 text-sm text-dunno-soft sm:text-base`}>
        <b>Grown-ups:</b>{" "}
        {why === "denied"
          ? "close this, open it again and choose Allow. If it doesn’t ask, look in Settings under Apps, Safari, Microphone (on older iPads, Settings, Safari, Microphone)."
          : "this device doesn’t seem to have a microphone, or won’t let a web page use it."}
      </p>
      <QuietButton onClick={onTryAgain} className="mt-4 min-h-16">
        Try the microphone again
      </QuietButton>
    </div>
  );
}
