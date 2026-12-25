import { TEXT_BUTTON } from "../menu/look";

interface WatchBackProps {
  onWatch: () => void;
  /** Its scene hasn't come to its buttons yet: no Tab stop. */
  isHidden?: boolean;
  className?: string;
  testId?: string;
}

/** The result's quiet way back into the battle (0.98.0). */
export default function WatchBack({
  onWatch,
  isHidden = false,
  className = "",
  testId = "hp-watch-back",
}: WatchBackProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      tabIndex={isHidden ? -1 : 0}
      onClick={onWatch}
      className={`${TEXT_BUTTON} min-h-11 text-sm underline decoration-white/25 underline-offset-4 hp-big:min-h-12 hp-big:text-lg ${className}`}
    >
      Watch it back
    </button>
  );
}
