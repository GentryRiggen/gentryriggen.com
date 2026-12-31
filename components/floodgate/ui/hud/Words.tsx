import { LEGIBLE, TYPE } from "./kit";

/** What is said, as a film shows it: low in the middle, on nothing. */
export default function Words({
  text,
  isShown,
}: {
  text: string;
  isShown: boolean;
}) {
  return (
    <p
      aria-live="polite"
      data-testid="words"
      className={
        isShown && text
          ? `max-w-[34ch] px-4 fg-phone:max-w-[calc(100%-13rem)] fg-phone:px-0 fg-phone:portrait:mb-15 fg-phone:portrait:max-w-[calc(100%-6.5rem)] text-center text-balance text-[#f4eee0] ${TYPE.words} ${LEGIBLE}`
          : "sr-only"
      }
    >
      {text}
    </p>
  );
}
