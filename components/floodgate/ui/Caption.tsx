import { FOCUS, Mark } from "./kit";

interface CaptionProps {
  text: string;
  isShown: boolean;
  onHide: () => void;
}

/** What is said, written small. A tap anywhere on it sends it away. */
export default function Caption({ text, isShown, onHide }: CaptionProps) {
  const isOn = isShown && text !== "";
  return (
    <div
      className={
        isOn
          ? "relative flex max-w-[20rem] items-center gap-2 rounded-lg bg-[#071a3d]/78 py-1.5 pr-2 pl-3.5 text-[#f8f4e7] sm:max-w-[27rem]"
          : "sr-only"
      }
    >
      <p
        aria-live="polite"
        data-testid="words"
        className="text-center text-base leading-tight text-balance sm:text-xl short:text-base"
      >
        {text}
      </p>
      {isOn && (
        <button
          type="button"
          aria-label="Hide these words"
          data-testid="hide-words"
          onClick={onHide}
          className={`pointer-events-auto touch-manipulation rounded opacity-60 before:absolute before:-inset-2 before:content-[''] ${FOCUS}`}
        >
          <Mark is="close" className="size-4" />
        </button>
      )}
    </div>
  );
}
