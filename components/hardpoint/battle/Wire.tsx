import { DISPLAY } from "../styles";

interface WireProps {
  testId?: string;
}

/**
 * Your Tripwire, stretched across an enemy lane (0.39.0): only you see it.
 * It lies along the lane's near edge, so it never covers a card's numbers.
 */
export default function Wire({ testId }: WireProps) {
  return (
    <span
      data-testid={testId}
      className="pointer-events-none absolute inset-x-0 -bottom-1 flex items-center"
    >
      <span className="h-px flex-1 bg-white" />
      <span
        className={`${DISPLAY} rounded-[4px] border border-white bg-[#0b1118] px-1.5 py-[2px] text-[12px] leading-none font-semibold text-white sm:text-sm`}
      >
        Wired
      </span>
      <span className="h-px flex-1 bg-white" />
    </span>
  );
}
