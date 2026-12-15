import { DISPLAY } from "../styles";

interface ReticleProps {
  /** How much more the next hit does. */
  amount: number;
  testId?: string;
}

const CORNER = "absolute size-3.5 border-white sm:size-5";

/**
 * Four steady corners round a mech that will be hit harder (a Ranging
 * Shot's mark, Fire Control's light; 0.39.0), and by how much. It sits on
 * a face-down card too. State, never a pulse.
 */
export default function Reticle({ amount, testId }: ReticleProps) {
  return (
    <span
      data-testid={testId}
      className="pointer-events-none absolute inset-1 z-10"
    >
      <span className={`${CORNER} top-0 left-0 border-t-2 border-l-2`} />
      <span className={`${CORNER} top-0 right-0 border-t-2 border-r-2`} />
      <span className={`${CORNER} bottom-0 left-0 border-b-2 border-l-2`} />
      <span className={`${CORNER} right-0 bottom-0 border-r-2 border-b-2`} />
      <span
        className={`${DISPLAY} absolute top-[26%] left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[2px] bg-white px-1.5 py-[3px] text-[13px] leading-none font-bold text-black sm:text-base`}
      >
        +{amount}
      </span>
    </span>
  );
}
