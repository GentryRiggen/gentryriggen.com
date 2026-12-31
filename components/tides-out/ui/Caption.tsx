import { X } from "lucide-react";
import { FOCUS } from "./kit";

interface CaptionProps {
  text: string;
  isShown: boolean;
  onHide: () => void;
}

/**
 * What is said, written small and out of the way: up in the sky on a tall
 * screen, down on the sand on a wide one. A tap sends it away.
 */
export default function Caption({ text, isShown, onHide }: CaptionProps) {
  const isOn = isShown && text !== "";
  return (
    <div
      className={
        isOn
          ? "relative flex max-w-[21rem] items-center gap-2 rounded-xl bg-[#0c2b34]/75 py-1.5 pr-2 pl-3.5 text-[#fff3dc] sm:max-w-[27rem] sm:portrait:mt-5 landscape:fixed landscape:bottom-[max(1rem,env(safe-area-inset-bottom))] landscape:left-1/2 landscape:-translate-x-1/2 landscape:short:max-w-[23rem]"
          : "sr-only"
      }
    >
      <p
        aria-live="polite"
        data-testid="words"
        className="text-center text-sm leading-snug font-semibold text-balance sm:text-lg short:text-sm"
      >
        {text}
      </p>
      {isOn && (
        <button
          type="button"
          aria-label="Hide these words"
          data-testid="hide-words"
          onClick={onHide}
          // The whole of it can be tapped, and a bit round it.
          className={`pointer-events-auto touch-manipulation before:absolute before:-inset-2 before:content-[''] ${FOCUS}`}
        >
          <X className="size-4 opacity-60" strokeWidth={3} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
